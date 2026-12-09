<script setup>
import { menusApi } from '@/api/endpoints/menus';
import { perfisApi } from '@/api/endpoints/perfis';
import { useAuthStore } from '@/stores/auth';
import { useMenusAdminStore } from '@/stores/menus-admin';
import { faToPi } from '@/utils/faToPi';
import { useToast } from 'primevue/usetoast';
import { computed, onMounted, ref, watch } from 'vue';

const toast = useToast();
const authStore = useAuthStore();
const menusStore = useMenusAdminStore();

// ─── Estado ────────────────────────────────────────────────────────────
const perfis = ref([]);
const moduloSelecionado = ref(null);
const perfilSelecionado = ref(null);

const permissoes = ref(new Map());
const expandedKeys = ref({});

const carregandoPerfis = ref(false);
const carregandoPermissoes = ref(false);
const salvandoMenuId = ref(null);
const buscaTexto = ref('');

// ─── Auxiliares de árvore ──────────────────────────────────────────────
function comKeyRecursivo(nos = []) {
  return (nos ?? []).map((n) => ({
    ...n,
    key: n.id,
    children: comKeyRecursivo(n.children ?? []),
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
        children: comKeyRecursivo(n.children ?? []),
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

function coletarIdsArvore(nos = [], ids = []) {
  for (const n of nos ?? []) {
    if (n.id != null) ids.push(n.id);
    if (n.children?.length) coletarIdsArvore(n.children, ids);
  }
  return ids;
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

const arvoreFiltrada = computed(() => {
  const moduloId = moduloSelecionado.value?.id;
  if (!moduloId) return [];
  return filtrarPorModuloRecursivo(menusStore.arvore, moduloId);
});

const arvoreVisivel = computed(() =>
  filtrarPorBuscaRecursivo(arvoreFiltrada.value, buscaTexto.value)
);

const podeEditar = computed(
  () => !!moduloSelecionado.value && !!perfilSelecionado.value
);

const perfisVinculados = computed(() => {
  const perfilId = perfilSelecionado.value?.id;
  if (!perfilId) return new Set();
  return permissoes.value.get(perfilId) ?? new Set();
});

const loading = computed(() => menusStore.carregando || carregandoPerfis.value);

// ─── Carregamento ──────────────────────────────────────────────────────
async function carregarPerfis() {
  carregandoPerfis.value = true;
  try {
    const res = await perfisApi.list();
    perfis.value = (res.data ?? []).filter((p) => p.ativo === 'SIM');
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: err.message ?? 'Não foi possível carregar os perfis.',
      life: 4000,
    });
  } finally {
    carregandoPerfis.value = false;
  }
}

async function carregarPermissoesDoPerfil(perfilId) {
  const menus = arvoreFiltrada.value;
  if (!perfilId || menus.length === 0) return;

  carregandoPermissoes.value = true;
  try {
    const ids = coletarIdsArvore(menus, []);

    const respostas = await Promise.all(
      ids.map((id) => menusApi.getPerfis(id).catch(() => ({ data: [] })))
    );

    const vinculados = new Set(permissoes.value.get(perfilId) ?? []);
    for (const id of ids) {
      vinculados.delete(id);
    }

    respostas.forEach((res, i) => {
      const menuId = ids[i];
      const perfisDoMenu = res.data ?? [];
      const temAtivo = perfisDoMenu.some(
        (p) => p.id === perfilId && p.ativo === 'SIM'
      );
      if (temAtivo) vinculados.add(menuId);
    });

    permissoes.value = new Map(permissoes.value).set(perfilId, vinculados);
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: err.message ?? 'Não foi possível carregar as permissões.',
      life: 4000,
    });
  } finally {
    carregandoPermissoes.value = false;
  }
}

// ─── Toggle otimista + rollback ────────────────────────────────────────
async function togglePermissao(menuId) {
  if (!podeEditar.value || salvandoMenuId.value === menuId) return;

  const perfilId = perfilSelecionado.value.id;
  const vinculados = new Set(permissoes.value.get(perfilId) ?? []);
  const ativando = !vinculados.has(menuId);

  if (ativando) vinculados.add(menuId);
  else vinculados.delete(menuId);
  permissoes.value = new Map(permissoes.value).set(perfilId, vinculados);

  salvandoMenuId.value = menuId;
  try {
    if (ativando) {
      await menusApi.vincularPerfil(menuId, perfilId);
    } else {
      await menusApi.desvincularPerfil(menuId, perfilId);
    }

    toast.add({
      severity: 'success',
      summary: ativando ? 'Concedido' : 'Revogado',
      detail: ativando ? 'Menu concedido ao perfil.' : 'Menu revogado do perfil.',
      life: 1500,
    });

    await authStore.refreshAbilities({ force: true });
  } catch (err) {
    const revertido = new Set(permissoes.value.get(perfilId) ?? []);
    if (ativando) revertido.delete(menuId);
    else revertido.add(menuId);
    permissoes.value = new Map(permissoes.value).set(perfilId, revertido);

    toast.add({
      severity: 'error',
      summary: 'Erro',
      detail: err.message ?? 'Não foi possível salvar a permissão.',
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
  () => perfilSelecionado.value?.id,
  async (perfilId) => {
    if (perfilId && moduloSelecionado.value) {
      await carregarPermissoesDoPerfil(perfilId);
    }
  }
);

watch(
  () => moduloSelecionado.value?.id,
  async () => {
    buscaTexto.value = '';
    expandedKeys.value = {};
    const perfilId = perfilSelecionado.value?.id;
    if (perfilId && moduloSelecionado.value) {
      await carregarPermissoesDoPerfil(perfilId);
    }
  }
);

watch(arvoreVisivel, (novaArvore) => {
  if ((buscaTexto.value ?? '').trim() !== '') {
    expandedKeys.value = coletarChavesExpandidas(novaArvore, {});
  }
});

// Reage a mudanças na estrutura global (aba 1 editou) — recarrega permissões
watch(
  () => menusStore.menusRaw,
  async () => {
    const perfilId = perfilSelecionado.value?.id;
    if (perfilId && moduloSelecionado.value) {
      await carregarPermissoesDoPerfil(perfilId);
    }
  }
);

onMounted(async () => {
  await Promise.all([menusStore.carregar(), carregarPerfis()]);
});
</script>

<template>
  <div class="card">
    <div class="flex flex-col md:flex-row md:items-center justify-between mb-4 gap-3">
      <div>
        <h2 class="text-2xl font-medium">Menus por Perfil</h2>
        <span class="text-sm text-surface-500">
          Defina quais itens de menu (pais, filhos e netos) cada perfil enxerga no app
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

    <div class="flex flex-col sm:flex-row gap-3 mb-4">
      <div class="w-full sm:w-72">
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
          :loading="loading"
        />
      </div>

      <div class="w-full sm:w-72">
        <label class="block text-xs font-semibold text-surface-500 mb-1">
          Perfil <span class="text-red-500">*</span>
        </label>
        <Select
          v-model="perfilSelecionado"
          :options="perfis"
          optionLabel="descricao"
          placeholder="Selecione um perfil"
          filter
          class="w-full"
          :loading="loading"
        >
          <template #option="slotProps">
            <div class="flex items-center gap-2">
              <span class="font-semibold">{{ slotProps.option.sigla }}</span>
              <span class="text-surface-500 text-sm">{{ slotProps.option.descricao }}</span>
            </div>
          </template>
        </Select>
      </div>

      <div class="flex-1 w-full">
        <label class="block text-xs font-semibold text-surface-500 mb-1">Buscar</label>
        <InputText
          v-model="buscaTexto"
          placeholder="Filtrar por título ou rota do menu..."
          class="w-full"
          :disabled="!moduloSelecionado"
        />
      </div>
    </div>

    <div
      v-if="!podeEditar"
      class="flex flex-col items-center justify-center py-12 text-surface-400"
    >
      <i class="pi pi-info-circle text-4xl mb-3"></i>
      <p class="text-sm">
        Selecione um <strong>módulo</strong> e um <strong>perfil</strong> para gerenciar as permissões.
      </p>
    </div>

    <div v-else-if="carregandoPermissoes" class="flex justify-center py-12">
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
          Nenhum menu encontrado para este módulo.
        </div>
      </template>

      <Column field="titulo" header="Título" :expander="true" style="width: 35%">
        <template #body="{ node }">
          <span class="inline-flex items-center gap-2">
            <i v-if="node.icone" :class="faToPi(node.icone)"></i>
            <span>{{ node.titulo }}</span>
          </span>
        </template>
      </Column>

      <Column field="tipo" header="Tipo" style="width: 10rem">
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

      <Column field="ativo" header="Ativo (global)" style="width: 10rem">
        <template #body="{ node }">
          <Tag
            :value="node.ativo"
            :severity="node.ativo === 'SIM' ? 'success' : 'danger'"
          />
        </template>
      </Column>

      <Column header="Permissão" style="width: 12rem" class="text-center">
        <template #body="{ node }">
          <div class="flex items-center justify-center gap-2">
            <span
              class="text-xs font-bold"
              :class="
                perfisVinculados.has(node.id) ? 'text-green-600' : 'text-red-500'
              "
            >
              {{ perfisVinculados.has(node.id) ? 'SIM' : 'NÃO' }}
            </span>
            <ToggleSwitch
              :modelValue="perfisVinculados.has(node.id)"
              :disabled="salvandoMenuId === node.id"
              @update:modelValue="() => togglePermissao(node.id)"
              v-tooltip.top="
                salvandoMenuId === node.id
                  ? 'Salvando...'
                  : perfisVinculados.has(node.id)
                    ? 'Clique para revogar este menu do perfil.'
                    : 'Clique para conceder este menu ao perfil.'
              "
            />
          </div>
        </template>
      </Column>
    </TreeTable>
  </div>
</template>