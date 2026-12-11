<script setup>
import { entidadesApi } from '@/api/endpoints/entidades';
import { useAuthorization } from '@/composables/useAuthorization';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import { computed, onMounted, ref } from 'vue';
import EntidadeAcoesModal from './EntidadeAcoesModal.vue';
import EntidadeForm from './EntidadeForm.vue';

const toast = useToast();
const confirm = useConfirm();
const { can } = useAuthorization();

const podeCriar = computed(() => can('entidades.store'));
const podeEditar = computed(() => can('entidades.update'));
const podeExcluir = computed(() => can('entidades.destroy'));
const podeGerenciarAcoes = computed(() => can('entidades.acoes'));

const itens = ref([]);
const loading = ref(false);
const formVisible = ref(false);
const editando = ref(null);

const acoesModalVisible = ref(false);
const entidadeSelecionadaAcoes = ref(null);

const first = ref(0);
const rows = ref(10);
const rowsPerPageOptions = [5, 10, 25, 50, 100];

const filters = ref({
  global: { value: null, matchMode: 'contains' },
});

const globalFilterFields = ['id', 'model', 'rota', 'descricao', 'ativo'];

const contadorPaginacao = computed(() => {
  const total = itens.value.length;

  if (total <= 0) {
    return { inicio: 0, fim: 0, total: 0 };
  }

  const inicio = Math.min(first.value + 1, total);
  const fim = Math.min(first.value + rows.value, total);

  return { inicio, fim, total };
});

async function carregar() {
  loading.value = true;
  try {
    const res = await entidadesApi.list();
    itens.value = res.data ?? [];
    first.value = 0;
  } catch (err) {
    toast.add({ severity: 'error', summary: 'Erro', detail: err.message, life: 4000 });
  } finally {
    loading.value = false;
  }
}

function novo() {
  if (!podeCriar.value) return;
  editando.value = null;
  formVisible.value = true;
}

function editar(item) {
  if (!podeEditar.value) return;
  editando.value = { ...item };
  formVisible.value = true;
}

function abrirAcoes(item) {
  if (!podeGerenciarAcoes.value) return;
  entidadeSelecionadaAcoes.value = { ...item };
  acoesModalVisible.value = true;
}

function confirmarExclusao(item) {
  if (!podeExcluir.value) return;
  confirm.require({
    message: `Excluir a entidade "${item.model}"?`,
    header: 'Confirmar exclusão',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Excluir',
    rejectLabel: 'Cancelar',
    acceptClass: 'p-button-danger',
    accept: async () => {
      try {
        await entidadesApi.remove(item.id);
        toast.add({ severity: 'success', summary: 'Excluído', detail: 'Entidade removida com sucesso.', life: 3000 });
        await carregar();
      } catch (err) {
        toast.add({ severity: 'error', summary: 'Erro', detail: err.message, life: 4000 });
      }
    },
  });
}

function onSalvo() {
  formVisible.value = false;
  carregar();
}

onMounted(carregar);
</script>

<template>
  <div class="card">
    <div class="flex items-center justify-between mb-4">
      <div>
        <h2 class="text-2xl font-medium">Entidades (ACL)</h2>
        <span class="text-sm text-surface-500">Catálogo de models controlados pelo sistema de permissões</span>
      </div>
      <div class="flex items-center gap-2">
        <Button
          icon="pi pi-refresh"
          severity="secondary"
          outlined
          @click="carregar"
          :loading="loading"
          v-tooltip.top="'Recarregar dados'"
        />
        <Button
          label="Nova Entidade"
          icon="pi pi-plus"
          :disabled="!podeCriar"
          @click="novo"
          v-tooltip.top="podeCriar ? 'Inserir Novo Registro' : 'Sem autorização para inserir entidades'"
        />
      </div>
    </div>

    <DataTable
      :value="itens"
      :loading="loading"
      v-model:filters="filters"
      :globalFilterFields="globalFilterFields"
      dataKey="id"
      paginator
      v-model:first="first"
      v-model:rows="rows"
      :rowsPerPageOptions="rowsPerPageOptions"
      paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
      currentPageReportTemplate="Página {currentPage} de {totalPages}"
      responsiveLayout="scroll"
    >
      <template #paginatorstart>
        <span class="text-sm text-surface-500">
          Mostrando de
          <span class="font-semibold text-surface-700 dark:text-surface-200">{{ contadorPaginacao.inicio }}</span>
          até
          <span class="font-semibold text-surface-700 dark:text-surface-200">{{ contadorPaginacao.fim }}</span>
          de
          <span class="font-semibold text-surface-700 dark:text-surface-200">{{ contadorPaginacao.total }}</span>
          registros
        </span>
      </template>

      <template #header>
        <div class="flex justify-end">
          <InputText v-model="filters['global'].value" placeholder="Pesquisar..." />
        </div>
      </template>

      <template #empty>
        <div class="text-center py-6 text-muted-color">Nenhuma entidade encontrada.</div>
      </template>

      <Column field="id" header="ID" sortable style="width: 1rem" />
      <Column field="model" header="Model" sortable>
        <template #body="{ data }">
          <span class="font-mono text-sm">{{ data.model }}</span>
        </template>
      </Column>
      <Column field="rota" header="Rota" sortable style="width: 12rem">
        <template #body="{ data }">
          <span class="font-mono text-xs text-surface-600 dark:text-surface-300" v-tooltip.top="data.rota">
            {{ data.rota }}
          </span>
        </template>
      </Column>
      <Column field="descricao" header="Descrição" sortable />
      <Column field="ativo" header="Ativo" sortable style="width: 4rem">
        <template #body="{ data }">
          <Tag
            :severity="data.ativo === 'SIM' ? 'success' : 'danger'"
            :value="data.ativo === 'NAO' ? 'NÃO' : data.ativo"
          />
        </template>
      </Column>
      <Column header="Ações" style="width: 10rem" :exportable="false">
        <template #body="{ data }">
          <Button
            icon="pi pi-pencil"
            severity="secondary"
            text
            rounded
            :disabled="!podeEditar"
            @click="editar(data)"
            v-tooltip.top="podeEditar ? 'Editar o Registro' : 'Sem autorização para editar'"
          />
          <Button
            icon="pi pi-key"
            severity="info"
            text
            rounded
            :disabled="!podeGerenciarAcoes"
            @click="abrirAcoes(data)"
            v-tooltip.top="podeGerenciarAcoes ? 'Gerenciar Ações da Entidade' : 'Sem autorização para gerenciar ações'"
          />
          <Button
            icon="pi pi-trash"
            severity="danger"
            text
            rounded
            :disabled="!podeExcluir"
            @click="confirmarExclusao(data)"
            v-tooltip.top="podeExcluir ? 'Excluir o Registro' : 'Sem autorização para excluir'"
          />
        </template>
      </Column>
    </DataTable>

    <EntidadeForm v-model:visible="formVisible" :entidade="editando" @salvo="onSalvo" />
    <EntidadeAcoesModal v-model:visible="acoesModalVisible" :entidade="entidadeSelecionadaAcoes" />
    <ConfirmDialog />
  </div>
</template>