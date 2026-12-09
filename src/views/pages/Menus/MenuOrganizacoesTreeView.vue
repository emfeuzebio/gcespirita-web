<script setup>
import { menusApi } from '@/api/endpoints/menus';
import { organizacoesApi } from '@/api/endpoints/organizacoes';
import { useAuthStore } from '@/stores/auth';
import { useMenusAdminStore } from '@/stores/menus-admin';
import { faToPi } from '@/utils/faToPi';
import { useToast } from 'primevue/usetoast';
import { computed, onMounted, ref, watch } from 'vue';

const toast = useToast();
const authStore = useAuthStore();
const menusStore = useMenusAdminStore();

// ─── Estado ────────────────────────────────────────────────────────────
const organizacoes = ref([]);
const organizacaoSelecionada = ref(null);
const moduloSelecionado = ref(null);
const buscaTexto = ref('');

const ativosSet = ref(new Set());
const expandedKeys = ref({});

const loadingOrgs = ref(false);
const carregandoMenus = ref(false);
const salvandoMenuId = ref(null);

// ─── Auxiliares de árvore recursiva ────────────────────────────────────
function clonarArvoreComKey(nos = []) {
  return (nos ?? []).map((n) => ({
    ...n,
    key: n.id,
    children: clonarArvoreComKey(n.children ?? []),
  }));
}

function filtrarPorModuloRecursivo(nos = [], moduloId) {
  const resultado = [];
  for (const n of nos ?? []) {
    const childrenFiltrados = filtrarPorModuloRecursivo(n.children ?? [], moduloId);
    const pertenceAoModulo = n.modulo_id === moduloId;

    if (pertenceAoModulo) {
      resultado.push({
        ...n,
        key: n.id,
        children: clonarArvoreComKey(n.children ?? []),
      });
    } else if (childrenFiltrados.length > 0) {
      resultado.push({
        ...n,
        key: n.id,
        children: childrenFiltrados,
      });
    }
  }
  return resultado;
}

function filtrarPorBuscaRecursivo(nos = [], termo) {
  const limpo = (termo ?? '').trim().toLowerCase();
  if (!limpo) return nos;

  const resultado = [];
  for (const n of nos ?? []) {
    const childrenFiltrados = filtrarPorBuscaRecursivo(n.children ?? [], limpo);
    const bateTitulo = (n.titulo ?? '').toLowerCase().includes(limpo);
    const bateRota = (n.rota ?? '').toLowerCase().includes(limpo);

    if (bateTitulo || bateRota || childrenFiltrados.length > 0) {
      resultado.push({
        ...n,
        key: n.id,
        children: childrenFiltrados,
      });
    }
  }
  return resultado;
}

function coletarChavesExpandidas(nos = [], mapa = {}) {
  for (const n of nos ?? []) {
    if (n.children?.length) {
      mapa[n.key] = true;
      coletarChavesExpandidas(n.children, mapa);
    }
  }
  return mapa;
}

// ─── Computeds ─────────────────────────────────────────────────────────
const modulosDisponiveis = computed(() => {
  const mapa = new Map();
  const coletar = (nos) => {
    for (const n of nos ?? []) {
      if (n.modulo && !mapa.has(n.modulo.id)) {
        mapa.set(n.modulo.id, n.modulo);
      }
      coletar(n.children);
    }
  };
  coletar(menusStore.arvore);
  return Array.from(mapa.values()).sort((a, b) => (a.nome ?? '').localeCompare(b.nome ?? ''));
});

const arvoreModulo = computed(() => {
  const modId = moduloSelecionado.value?.id;
  if (!modId) return [];
  return filtrarPorModuloRecursivo(menusStore.arvore, modId);
});

/**
 * Injeta o estado `ativo_no_tenant` do Set carregado por endpoint.
 * A estrutura (títulos, rotas, ordem) vem do store.
 */
const arvoreComEstadoTenant = computed(() => {
  const marcar = (nos) =>
    nos.map((n) => ({
      ...n,
      ativo_global: n.ativo,
      ativo_no_tenant: ativosSet.value.has(n.id),
      children: marcar(n.children ?? []),
    }));
  return marcar(arvoreModulo.value);
});

const arvoreVisivel = computed(() =>
  filtrarPorBuscaRecursivo(arvoreComEstadoTenant.value, buscaTexto.value)
);

const podeEditar = computed(
  () => !!organizacaoSelecionada.value && !!moduloSelecionado.value
);

// ─── Carregamento ──────────────────────────────────────────────────────
async function carregarOrganizacoes() {
  loadingOrgs.value = true;
  try {
    const res = await organizacoesApi.list();
    organizacoes.value = (res.data ?? []).filter((o) => o.ativo !== 'NAO');
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: err.message ?? 'Não foi possível carregar as organizações.',
      life: 4000,
    });
  } finally {
    loadingOrgs.value = false;
  }
}

async function carregarEstadoDaOrganizacao(orgId) {
  if (!orgId) {
    ativosSet.value = new Set();
    return;
  }

  carregandoMenus.value = true;
  try {
    const res = await menusApi.getPorOrganizacao(orgId);
    const lista = res.data ?? [];

    const novoSet = new Set();
    for (const item of lista) {
      if (item.ativo_no_tenant === true || item.ativo_no_tenant === 'SIM') {
        novoSet.add(item.id);
      }
    }
    ativosSet.value = novoSet;

    if (
      moduloSelecionado.value &&
      !lista.some((m) => m.modulo?.id === moduloSelecionado.value.id)
    ) {
      moduloSelecionado.value = null;
    }
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: err.message ?? 'Não foi possível carregar o estado da organização.',
      life: 4000,
    });
  } finally {
    carregandoMenus.value = false;
  }
}

// ─── Toggle otimista + rollback ────────────────────────────────────────
async function toggleAtivoOrganizacao(node) {
  const orgId = organizacaoSelecionada.value?.id;
  const menuId = node?.id;
  if (!orgId || !menuId || salvandoMenuId.value === menuId) return;

  const proximoSet = new Set(ativosSet.value);
  const ativando = !proximoSet.has(menuId);
  const proximoStatus = ativando ? 'SIM' : 'NAO';

  if (ativando) proximoSet.add(menuId);
  else proximoSet.delete(menuId);
  ativosSet.value = proximoSet;

  salvandoMenuId.value = menuId;
  try {
    await menusApi.setAtivoOrganizacao(orgId, menuId, proximoStatus);

    toast.add({
      severity: 'success',
      summary: ativando ? 'Ativado no tenant' : 'Desativado no tenant',
      detail: `${node.titulo}: ${proximoStatus}`,
      life: 1600,
    });

    await authStore.refreshAbilities({ force: true });
  } catch (err) {
    const revertido = new Set(ativosSet.value);
    if (ativando) revertido.delete(menuId);
    else revertido.add(menuId);
    ativosSet.value = revertido;

    toast.add({
      severity: 'error',
      summary: 'Erro ao salvar',
      detail: err.message ?? 'Não foi possível atualizar o menu na organização.',
      life: 4000,
    });
  } finally {
    salvandoMenuId.value = null;
  }
}

function expandirTodos() {
  expandedKeys.value = coletarChavesExpandidas(arvoreVisivel.value, {});
}

function recolherTodos() {
  expandedKeys.value = {};
}

// ─── Watchers ──────────────────────────────────────────────────────────
watch(
  () => organizacaoSelecionada.value?.id,
  async (novoOrgId) => {
    buscaTexto.value = '';
    expandedKeys.value = {};
    await carregarEstadoDaOrganizacao(novoOrgId);
  }
);

watch(arvoreVisivel, (novaArvore) => {
  if ((buscaTexto.value ?? '').trim() !== '') {
    expandedKeys.value = coletarChavesExpandidas(novaArvore, {});
  }
});

// Reage a mudanças na estrutura global (aba 1 editou)
watch(
  () => menusStore.menusRaw,
  async () => {
    const orgId = organizacaoSelecionada.value?.id;
    if (orgId) {
      await carregarEstadoDaOrganizacao(orgId);
    }
  }
);

onMounted(async () => {
  await Promise.all([menusStore.carregar(), carregarOrganizacoes()]);
});
</script>

<template>
  <div class="card">
    <div class="flex flex-col md:flex-row md:items-center justify-between mb-4 gap-3">
      <div>
        <h2 class="text-2xl font-medium">Menus por Organização</h2>
        <span class="text-sm text-surface-500">
          Ative ou desative menus (pais, filhos e netos) por organização no modelo opt-in
        </span>
      </div>

      <div v-if="podeEditar" class="flex items-center gap-2">
        <Button
          label="Expandir tudo"
          icon="pi pi-plus-circle"
          severity="secondary"
          text
          size="small"
          @click="expandirTodos"
        />
        <Button
          label="Recolher"
          icon="pi pi-minus-circle"
          severity="secondary"
          text
          size="small"
          @click="recolherTodos"
        />
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
      <div>
        <label class="block text-xs font-semibold text-surface-500 mb-1">
          Organização <span class="text-red-500">*</span>
        </label>
        <Select
          v-model="organizacaoSelecionada"
          :options="organizacoes"
          optionLabel="nome"
          placeholder="Selecione uma organização"
          filter
          class="w-full"
          :loading="loadingOrgs"
        >
          <template #option="slotProps">
            <div class="flex items-center justify-between gap-2">
              <span>{{ slotProps.option.nome }}</span>
              <Tag v-if="slotProps.option.sigla" :value="slotProps.option.sigla" severity="secondary" />
            </div>
          </template>
        </Select>
      </div>

      <div>
        <label class="block text-xs font-semibold text-surface-500 mb-1">
          Módulo <span class="text-red-500">*</span>
        </label>
        <Select
          v-model="moduloSelecionado"
          :options="modulosDisponiveis"
          optionLabel="nome"
          placeholder="Selecione um módulo"
          filter
          class="w-full"
          :disabled="!organizacaoSelecionada"
          :loading="carregandoMenus"
        />
      </div>

      <div>
        <label class="block text-xs font-semibold text-surface-500 mb-1">Buscar</label>
        <InputText
          v-model="buscaTexto"
          placeholder="Filtrar por título ou rota..."
          class="w-full"
          :disabled="!podeEditar"
        />
      </div>
    </div>

    <div
      v-if="!podeEditar"
      class="flex flex-col items-center justify-center py-12 text-surface-400"
    >
      <i class="pi pi-building text-4xl mb-3"></i>
      <p class="text-sm">
        Selecione uma <strong>organização</strong> e um <strong>módulo</strong> para gerenciar os menus.
      </p>
    </div>

    <div v-else-if="carregandoMenus" class="flex justify-center py-12">
      <ProgressSpinner style="width: 45px; height: 45px;" />
    </div>

    <TreeTable
      v-else
      v-model:expandedKeys="expandedKeys"
      :value="arvoreVisivel"
      dataKey="key"
      responsiveLayout="scroll"
      :rowHover="true"
    >
      <template #empty>
        <div class="text-center py-8 text-surface-400 italic">
          Nenhum menu encontrado para este módulo e filtro.
        </div>
      </template>

      <Column field="titulo" header="Título" :expander="true" style="width: 36%">
        <template #body="{ node }">
          <span class="inline-flex items-center gap-2">
            <i v-if="node.icone" :class="faToPi(node.icone)"></i>
            <span>{{ node.titulo }}</span>
          </span>
        </template>
      </Column>

      <Column field="tipo" header="Tipo" style="width: 9rem">
        <template #body="{ node }">
          <Tag
            :value="node.tipo"
            :severity="
              node.tipo === 'separador'
                ? 'secondary'
                : node.tipo === 'grupo'
                  ? 'info'
                  : 'success'
            "
          />
        </template>
      </Column>

      <Column field="rota" header="Rota" style="width: 18rem">
        <template #body="{ node }">
          <span v-if="node.rota" class="font-mono text-xs">{{ node.rota }}</span>
          <span v-else class="text-muted-color">—</span>
        </template>
      </Column>

      <Column field="ativo_global" header="Global" style="width: 8rem">
        <template #body="{ node }">
          <Tag
            :value="node.ativo_global"
            :severity="node.ativo_global === 'SIM' ? 'success' : 'danger'"
          />
        </template>
      </Column>

      <Column header="Na Organização" style="width: 12rem" class="text-center">
        <template #body="{ node }">
          <div class="flex items-center justify-center gap-2">
            <span
              class="text-xs font-bold"
              :class="ativosSet.has(node.id) ? 'text-green-600' : 'text-red-500'"
            >
              {{ ativosSet.has(node.id) ? 'SIM' : 'NÃO' }}
            </span>
            <ToggleSwitch
              :modelValue="ativosSet.has(node.id)"
              :disabled="salvandoMenuId === node.id || node.ativo_global !== 'SIM'"
              @update:modelValue="() => toggleAtivoOrganizacao(node)"
              v-tooltip.top="
                node.ativo_global !== 'SIM'
                  ? 'Menu inativo globalmente no sistema'
                  : salvandoMenuId === node.id
                    ? 'Salvando...'
                    : ativosSet.has(node.id)
                      ? 'Desativar nesta organização'
                      : 'Ativar nesta organização'
              "
            />
          </div>
        </template>
      </Column>
    </TreeTable>
  </div>
</template>