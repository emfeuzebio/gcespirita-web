// src/stores/menus-admin.js
import { menusApi } from '@/api/endpoints/menus';
import { modulosApi } from '@/api/endpoints/modulos';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

/**
 * Store de gestão de menus (telas administrativas).
 * Fonte: GET /acl/menus (lista plana) + GET /acl/modulos.
 *
 * NÃO confundir com `useMenuStore` (navegação lateral, fonte GET /me/menus).
 */
export const useMenusAdminStore = defineStore('menus-admin', () => {
  const menusRaw = ref([]);
  const modulos = ref([]);
  const carregado = ref(false);
  const carregando = ref(false);

  function construirArvore(itens = []) {
    const porPai = new Map();

    for (const item of itens) {
      if (!item) continue;
      const paiKey = item.parent_id ?? 'root';
      if (!porPai.has(paiKey)) porPai.set(paiKey, []);
      porPai.get(paiKey).push(item);
    }

    const ordenar = (lista) =>
      [...lista].sort((a, b) => {
        const cmp = (a.ordem ?? 0) - (b.ordem ?? 0);
        return cmp !== 0 ? cmp : (a.id ?? 0) - (b.id ?? 0);
      });

    const montar = (paiKey) => {
      const filhos = ordenar(porPai.get(paiKey) ?? []);
      return filhos.map((item) => ({
        ...item,
        key: item.id,
        children: montar(item.id),
      }));
    };

    return montar('root');
  }

  const arvore = computed(() => construirArvore(menusRaw.value));

  const modulosMap = computed(() => {
    const map = {};
    for (const m of modulos.value) map[m.id] = m.nome;
    return map;
  });

  async function carregar(forcar = false) {
    if (carregado.value && !forcar) return;
    carregando.value = true;
    try {
      const [resMenus, resModulos] = await Promise.all([
        menusApi.list(),
        modulosApi.list(),
      ]);
      menusRaw.value = resMenus.data ?? [];
      modulos.value = resModulos.data ?? [];
      carregado.value = true;
    } finally {
      carregando.value = false;
    }
  }

  function recarregar() {
    carregado.value = false;
    return carregar(true);
  }

  /** Chamar após criar/editar/excluir menu. */
  async function invalidar() {
    await recarregar();
  }

  return {
    menusRaw,
    modulos,
    arvore,
    modulosMap,
    carregando,
    carregado,
    carregar,
    recarregar,
    invalidar,
  };
});