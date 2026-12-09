<script setup>
import { menusApi } from '@/api/endpoints/menus';
import { useAuthStore } from '@/stores/auth';
import { useMenusAdminStore } from '@/stores/menus-admin';
import { faToPi } from '@/utils/faToPi';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import { computed, onMounted, ref, watch } from 'vue';
import MenuForm from './MenuForm.vue';

const toast = useToast();
const confirm = useConfirm();
const authStore = useAuthStore();
const menusStore = useMenusAdminStore();

const expandedKeys = ref({});
const formVisible = ref(false);
const editando = ref(null);
const buscaTexto = ref('');

const arvore = computed(() => menusStore.arvore);
const modulosMap = computed(() => menusStore.modulosMap);
const loading = computed(() => menusStore.carregando);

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

const arvoreVisivel = computed(() =>
  filtrarPorBuscaRecursivo(arvore.value, buscaTexto.value)
);

function coletarChavesExpandidas(nos = [], mapa = {}) {
  for (const n of nos ?? []) {
    if (n.children?.length) {
      mapa[n.key] = true;
      coletarChavesExpandidas(n.children, mapa);
    }
  }
  return mapa;
}

function recolherTodos() {
  expandedKeys.value = {};
}

function novo() {
  editando.value = null;
  formVisible.value = true;
}

function editar(node) {
  if (!node) return;
  const { children, key, ...dadosMenu } = node;
  editando.value = { ...dadosMenu };
  formVisible.value = true;
}

function confirmarExclusao(node) {
  if (!node) return;
  confirm.require({
    message: `Excluir o menu "${node.titulo}"?`,
    header: 'Confirmar exclusão',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Excluir',
    rejectLabel: 'Cancelar',
    acceptClass: 'p-button-danger',
    accept: async () => {
      try {
        await menusApi.remove(node.id);
        toast.add({ severity: 'success', summary: 'Excluído', detail: 'Menu removido.', life: 3000 });
        await Promise.all([
          menusStore.invalidar(),
          authStore.refreshAbilities({ force: true }),
        ]);
      } catch (err) {
        toast.add({ severity: 'error', summary: 'Erro', detail: err.message, life: 5000 });
      }
    },
  });
}

async function onSalvo() {
  formVisible.value = false;
  editando.value = null;
  await Promise.all([
    menusStore.invalidar(),
    authStore.refreshAbilities({ force: true }),
  ]);
}

watch(arvoreVisivel, (novaArvore) => {
  if ((buscaTexto.value ?? '').trim() !== '') {
    expandedKeys.value = coletarChavesExpandidas(novaArvore, {});
  }
});

onMounted(() => menusStore.carregar());
</script>

<template>
  <div class="card">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-3">
      <div>
        <h2 class="text-2xl font-medium">Menu Geral do Sistema</h2>
        <span class="text-sm text-surface-500">
          Estrutura geral de menus (pais, filhos e netos) de navegação do sistema
        </span>
      </div>

      <div class="flex items-center gap-2">
        <InputText
          v-model="buscaTexto"
          placeholder="Filtrar por título ou rota..."
          class="w-64"
        />
        <Button
          label="Recolher"
          icon="pi pi-minus-circle"
          severity="secondary"
          text
          size="small"
          @click="recolherTodos"
        />
        <Button
          label="Novo Menu"
          icon="pi pi-plus"
          @click="novo"
        />
      </div>
    </div>

    <TreeTable
      v-model:expandedKeys="expandedKeys"
      :value="arvoreVisivel"
      :loading="loading"
      dataKey="key"
      :rowHover="true"
    >
      <template #empty>
        <div class="text-center py-6 text-muted-color">
          {{ buscaTexto.trim() ? 'Nenhum menu corresponde ao filtro.' : 'Nenhum menu cadastrado.' }}
        </div>
      </template>

      <Column field="titulo" header="Título" :expander="true" style="min-width: 14rem">
        <template #body="{ node }">
          <span class="inline-flex items-center gap-2">
            <i v-if="node.icone" :class="faToPi(node.icone)"></i>
            <span>{{ node.titulo }}</span>
          </span>
        </template>
      </Column>

      <Column field="tipo" header="Tipo" style="width: 7.5rem">
        <template #body="{ node }">
          <Tag
            :value="node.tipo"
            :severity="node.tipo === 'separador' ? 'secondary' : node.tipo === 'grupo' ? 'info' : 'success'"
          />
        </template>
      </Column>

      <Column field="rota" header="Rota" style="min-width: 10rem">
        <template #body="{ node }">
          <span v-if="node.rota" class="font-mono text-sm">{{ node.rota }}</span>
          <span v-else class="text-muted-color">—</span>
        </template>
      </Column>

      <Column field="modulo_id" header="Módulo" style="width: 11rem">
        <template #body="{ node }">
          {{ modulosMap[node.modulo_id] ?? '—' }}
        </template>
      </Column>

      <Column field="ordem" header="Ordem" style="width: 5.5rem" />

      <Column field="ativo" header="Ativo" style="width: 6rem">
        <template #body="{ node }">
          <Tag
            :value="node.ativo"
            :severity="node.ativo === 'SIM' ? 'success' : 'danger'"
          />
        </template>
      </Column>

      <Column header="Ações" style="width: 8rem; min-width: 8rem">
        <template #body="{ node }">
          <div class="flex items-center gap-1 whitespace-nowrap">
            <Button
              type="button"
              icon="pi pi-pencil"
              severity="secondary"
              text
              rounded
              aria-label="Editar menu"
              @click.stop="editar(node)"
            />
            <Button
              type="button"
              icon="pi pi-trash"
              severity="danger"
              text
              rounded
              aria-label="Excluir menu"
              @click.stop="confirmarExclusao(node)"
            />
          </div>
        </template>
      </Column>
    </TreeTable>

    <MenuForm
      v-if="formVisible"
      :key="editando?.id ?? 'novo'"
      v-model:visible="formVisible"
      :menu="editando"
      :arvore="arvore"
      @salvo="onSalvo"
    />
    <ConfirmDialog />
  </div>
</template>