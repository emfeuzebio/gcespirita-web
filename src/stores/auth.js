import { authApi } from '@/api/endpoints/auth';
import { defineStore } from 'pinia';
import { useTenantStore } from './tenant';

const ABILITIES_POLL_INTERVAL_MS = 30000;
const ABILITIES_MIN_GAP_MS = 4000;

let _abilitiesTimerId = null;
let _refreshingAbilities = false;
let _lastAbilitiesSyncAt = 0;

function _normalizarAbilities(lista) {
  if (!Array.isArray(lista)) return [];
  return [...new Set(lista.filter((item) => typeof item === 'string' && item.trim() !== ''))];
}

function _abilitiesDiferentes(atuais, novas) {
  if (atuais.length !== novas.length) return true;
  const a = [...atuais].sort();
  const b = [...novas].sort();
  return a.some((val, idx) => val !== b[idx]);
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    usuario: null,
    organizacao: null,
    organizacoesAcessiveis: [],
    loaded: false,
  }),

  getters: {
    isAuthenticated: (s) => !!s.usuario,
    isSuperAdmin: (s) => s.usuario?.id === 1,
    precisaTrocarSenha: (s) => s.usuario?.precisa_trocar_senha === 'SIM',
  },

  actions: {
    _applySession(data) {
      const rawUsuario = data?.usuario ?? null;
      this.usuario = rawUsuario
        ? {
            ...rawUsuario,
            abilities: _normalizarAbilities(rawUsuario.abilities),
          }
        : null;
      this.organizacao = data?.organizacao ?? null;
      this.organizacoesAcessiveis = data?.organizacoes_acessiveis ?? [];

      // Delega para o tenantStore gerenciar a lista e respeitar o sessionStorage no reload
      const tenant = useTenantStore();
      tenant.initFromAuth(data);

      this.loaded = true;
    },

    async refreshAbilities({ force = false } = {}) {
      if (!this.isAuthenticated || !this.usuario) return;
      if (_refreshingAbilities) return;

      const agora = Date.now();
      if (!force && agora - _lastAbilitiesSyncAt < ABILITIES_MIN_GAP_MS) {
        return;
      }

      _refreshingAbilities = true;
      try {
        const res = await authApi.me();
        const rawAbilities = res.data?.usuario?.abilities;

        // Só atualiza se o payload realmente trouxer um array de abilities válido
        if (!Array.isArray(rawAbilities)) return;

        const novasAbilities = _normalizarAbilities(rawAbilities);
        const atuais = _normalizarAbilities(this.usuario.abilities);

        if (_abilitiesDiferentes(atuais, novasAbilities) && this.usuario) {
          this.usuario = {
            ...this.usuario,
            abilities: novasAbilities,
          };
        }

        _lastAbilitiesSyncAt = Date.now();
      } catch {
        // Atualização silenciosa em segundo plano: mantém o estado atual sem perturbar a UX
      } finally {
        _refreshingAbilities = false;
      }
    },

    startAbilitiesPolling(intervalMs = ABILITIES_POLL_INTERVAL_MS) {
      this.stopAbilitiesPolling();

      _abilitiesTimerId = setInterval(() => {
        if (typeof document !== 'undefined' && document.hidden) return;
        if (!this.isAuthenticated) return;
        this.refreshAbilities();
      }, intervalMs);
    },

    stopAbilitiesPolling() {
      if (_abilitiesTimerId !== null) {
        clearInterval(_abilitiesTimerId);
        _abilitiesTimerId = null;
      }
    },

    async login({ email, senha }) {
      const res = await authApi.login({ email, senha });
      const data = res.data ?? {};
      const usuario = data.usuario ?? null;
      if (!usuario) {
        throw { status: 500, message: 'Resposta de login sem usuário.', errors: null };
      }
      if (usuario.ativo === 'NAO') {
        throw { status: 403, message: 'Usuário inativo. Procure o administrador.', errors: null };
      }
      this._applySession(data);
      this.startAbilitiesPolling();
      return this.usuario;
    },

    async fetchMe() {
      const res = await authApi.me();
      this._applySession(res.data ?? {});
      if (this.isAuthenticated) {
        this.startAbilitiesPolling();
      }
      return this.usuario;
    },

    async logout() {
      this.stopAbilitiesPolling();
      try {
        await authApi.logout();
      } finally {
        this.usuario = null;
        this.organizacao = null;
        this.organizacoesAcessiveis = [];
        this.loaded = true;
        const tenant = useTenantStore();
        tenant.reset();
      }
    },
  },
});