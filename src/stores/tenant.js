// store/tenant.js
import { resetTenant, setTenantId } from '@/api/tenant-context';
import { useAuthStore } from '@/stores/auth';
import { defineStore } from 'pinia';

/**
 * @typedef {Object} Organizacao
 * @property {number} id
 * @property {number} organizacao_id
 * @property {string} nome
 * @property {string} sigla
 * @property {string} subdominio
 */

export const useTenantStore = defineStore('tenant', {
  state: () => ({
    /** @type {Organizacao|null} Tenant atualmente selecionado */
    ativo: null,
    /** @type {Organizacao[]} Organizações acessíveis ao usuário logado */
    lista: [],
  }),

  getters: {
    temAtivo: (s) => !!s.ativo?.id,
    ativoId: (s) => s.ativo?.id ?? null,
    opcoes: (s) =>
      s.lista.map((o) => ({
        label: `${o.nome} (${o.sigla})`,
        value: o.id,
      })),
  },

  actions: {
    /** @param {Organizacao[]} lista */
    setLista(lista) {
      this.lista = Array.isArray(lista) ? lista : [];
    },

    /** @param {Organizacao|null} organizacao */
    setAtivo(organizacao) {
      this.ativo = organizacao ?? null;
      const id = this.ativo?.id ?? null;

      setTenantId(id);

      // Persiste no sessionStorage para o reload não sobrescrever com o default
      if (id) {
        sessionStorage.setItem('@gcespirita:tenant_ativo', String(id));
      } else {
        sessionStorage.removeItem('@gcespirita:tenant_ativo');
      }
    },

    /**
     * @param {number} id
     * @returns {Promise<boolean>}
     */
    async trocarPorId(id) {
      const encontrada = this.lista.find((o) => o.id === id);
      if (!encontrada) return false;
      this.setAtivo(encontrada);

      const authStore = useAuthStore();
      if (authStore.isAuthenticated) {
        await authStore.refreshAbilities({ force: true });
      }
      return true;
    },

    reset() {
      this.ativo = null;
      this.lista = [];
      sessionStorage.removeItem('@gcespirita:tenant_ativo');
      resetTenant();
    },

    /**
     * Inicializa o tenant a partir do payload de login ou /auth/me,
     * respeitando o que estiver salvo no sessionStorage se ainda for acessível.
     * @param {Object} data - Objeto data retornado pela API
     */
    initFromAuth(data) {
      const listaOrg = data?.organizacoes_acessiveis ?? [];
      this.setLista(listaOrg);

      // Verifica se há um tenant salvo anteriormente no sessionStorage
      const savedTenantId = sessionStorage.getItem('@gcespirita:tenant_ativo');
      let orgSelecionada = null;

      if (savedTenantId) {
        orgSelecionada = listaOrg.find((o) => o.id === Number(savedTenantId));
      }

      // Se não houver salvo ou não for mais válido, cai no default do backend ou na primeira da lista
      if (!orgSelecionada) {
        orgSelecionada = data?.organizacao ?? listaOrg[0] ?? null;
      }

      this.setAtivo(orgSelecionada);
    },

    /**
     * Adiciona (ou atualiza) uma organização na lista local, sem recarregar do backend.
     * @param {Organizacao} organizacao
     */
    adicionarOrganizacao(organizacao) {
      if (!organizacao?.id) return;

      const index = this.lista.findIndex((o) => o.id === organizacao.id);
      if (index >= 0) {
        this.lista.splice(index, 1, { ...this.lista[index], ...organizacao });
      } else {
        this.lista.push(organizacao);
      }

      // Se não há tenant ativo, ativa a nova org
      if (!this.ativo) {
        this.setAtivo(organizacao);
      }
    },
  },
});