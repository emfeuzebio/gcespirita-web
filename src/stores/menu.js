// src/stores/menu.js
import { defineStore } from 'pinia';

const ICON_MAP = {
  'fa-home': 'pi pi-home',
  'fa-users': 'pi pi-users',
  'fa-user': 'pi pi-user',
  'fa-cog': 'pi pi-cog',
  'fa-cogs': 'pi pi-cog',
  'fa-shield': 'pi pi-shield',
  'fa-lock': 'pi pi-lock',
  'fa-list': 'pi pi-list',
  'fa-calendar': 'pi pi-calendar',
  'fa-building': 'pi pi-building',
  'fa-chart-bar': 'pi pi-chart-bar',
  'fa-file-alt': 'pi pi-file',
  'fa-folder': 'pi pi-folder',
  'fa-sign-out': 'pi pi-sign-out',
  'fa-address-card': 'pi pi-id-card',
  'fa-id-card-o': 'pi pi-id-card',
  'fa-map-o': 'pi pi-map',
  'fa-map-marker': 'pi pi-map-marker',
};

function normalizarIcone(icone) {
  if (!icone || typeof icone !== 'string') return null;
  const limpo = icone.trim();
  if (!limpo) return null;

  if (limpo.startsWith('pi ')) {
    return limpo.includes('pi-fw') ? limpo : `${limpo} pi-fw`;
  }
  if (limpo.startsWith('pi-')) {
    return `pi ${limpo} pi-fw`;
  }

  const faKey = limpo
    .replace(/^fa-(solid|regular|brands)\s+/, '')
    .trim();

  if (ICON_MAP[faKey]) {
    return `${ICON_MAP[faKey]} pi-fw`;
  }

  if (faKey.startsWith('fa-')) {
    return `pi pi-${faKey.replace(/^fa-/, '')} pi-fw`;
  }

  return limpo;
}

function normalizarRota(rota) {
  if (!rota || typeof rota !== 'string') return null;
  const limpo = rota.trim();
  if (!limpo) return null;
  return limpo.startsWith('/') ? limpo : `/${limpo}`;
}

/**
 * Converte a árvore genérica do backend (titulo, icone, rota, tipo, children)
 * para a estrutura esperada pelo AppMenu.vue / AppMenuItem.vue do Sakai,
 * preservando recursivamente todos os níveis (pais, filhos, netos, etc.).
 */
export function adaptarArvoreSakai(nos = [], caminhoPai = 'root', ancestrais = new Set()) {
  if (!Array.isArray(nos)) return [];

  const resultado = [];

  nos.forEach((no, indice) => {
    if (!no || typeof no !== 'object') return;

    if (no.tipo === 'separador') {
      resultado.push({ separator: true });
      return;
    }

    const baseId = no.id != null ? String(no.id) : `${indice}`;
    if (no.id != null && ancestrais.has(baseId)) {
      return;
    }

    const proximoAncestrais = new Set(ancestrais);
    if (no.id != null) {
      proximoAncestrais.add(baseId);
    }

    const identificador = caminhoPai === 'root' ? baseId : `${caminhoPai}_${baseId}`;
    const childrenOriginais = Array.isArray(no.children) ? no.children : [];
    const items =
      childrenOriginais.length > 0
        ? adaptarArvoreSakai(childrenOriginais, identificador, proximoAncestrais)
        : [];

    const icon = normalizarIcone(no.icone);
    const to = normalizarRota(no.rota);
    const label = no.titulo ?? '';

    if (no.tipo === 'grupo' || items.length > 0) {
      if (items.length === 0 && !to) {
        return;
      }

      resultado.push({
        label,
        path: to ?? `/_menu_grp_${identificador}`,
        ...(icon ? { icon } : {}),
        ...(items.length > 0 ? { items } : {}),
        ...(to ? { to } : {}),
      });
      return;
    }

    if (!to) {
      return;
    }

    resultado.push({
      label,
      ...(icon ? { icon } : {}),
      to,
    });
  });

  return resultado;
}

function _menusDiferentes(atual, novo) {
  return JSON.stringify(atual ?? []) !== JSON.stringify(novo ?? []);
}

export const useMenuStore = defineStore('menu', {
  state: () => ({
    rawMenus: [],
    loaded: false,
  }),

  getters: {
    model: (state) => adaptarArvoreSakai(state.rawMenus),
  },

  actions: {
    setMenusFromPayload(menus) {
      const lista = Array.isArray(menus) ? menus : [];
      if (_menusDiferentes(this.rawMenus, lista)) {
        this.rawMenus = lista;
      }
      this.loaded = true;
    },

    reset() {
      this.rawMenus = [];
      this.loaded = false;
    },
  },
});