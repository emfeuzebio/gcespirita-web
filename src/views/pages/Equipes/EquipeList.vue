<script setup>
import { equipesApi } from '@/api/endpoints/equipes';
import { useAuthorization } from '@/composables/useAuthorization';
import { useTenantStore } from '@/stores/tenant';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import { computed, onMounted, ref, watch } from 'vue';
import EquipeForm from './EquipeForm.vue';

const toast = useToast();
const confirm = useConfirm();
const tenantStore = useTenantStore();
const { can, canAny } = useAuthorization();

const itens = ref([]);
const loading = ref(false);
const formVisible = ref(false);
const editando = ref(null);

const first = ref(0);
const rows = ref(10);
const rowsPerPageOptions = [5, 10, 25, 50, 100];

const filters = ref({
  global: { value: null, matchMode: 'contains' },
});

const globalFilterFields = ['id', 'sigla', 'descricao', 'ativo'];

const podeCriar = computed(() => can('equipes.store'));
const podeEditar = computed(() => can('equipes.update'));
const podeExcluir = computed(() => can('equipes.destroy'));
const podeVerAcoes = computed(() => canAny(['equipes.update', 'equipes.destroy']));

function obterValorPorCaminho(objeto, caminho) {
  return caminho.split('.').reduce((acc, chave) => acc?.[chave], objeto);
}

const totalRegistros = computed(() => {
  const termo = String(filters.value?.global?.value ?? '').trim().toLowerCase();

  if (!termo) {
    return itens.value.length;
  }

  return itens.value.filter((item) =>
    globalFilterFields.some((campo) =>
      String(obterValorPorCaminho(item, campo) ?? '').toLowerCase().includes(termo),
    ),
  ).length;
});

const contadorPaginacao = computed(() => {
  const total = totalRegistros.value;

  if (total <= 0) {
    return { inicio: 0, fim: 0, total: 0 };
  }

  const inicio = Math.min(first.value + 1, total);
  const fim = Math.min(first.value + rows.value, total);

  return { inicio, fim, total };
});

watch(
  () => filters.value?.global?.value,
  () => {
    first.value = 0;
  },
);

async function carregar() {
  loading.value = true;
  try {
    const res = await equipesApi.list();
    itens.value = res.data ?? [];
    first.value = 0;
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: 'Erro ao carregar equipes',
      detail: err.message,
      life: 4000,
    });
  } finally {
    loading.value = false;
  }
}

// Recarrega automaticamente se o usuário trocar o tenant ativo no Topbar
watch(
  () => tenantStore.ativoId,
  () => {
    carregar();
  },
);

function novo() {
  if (!podeCriar.value) return;
  editando.value = null;
  formVisible.value = true;
}

function editar(item) {
  if (!podeEditar.value || !item) return;
  editando.value = { ...item };
  formVisible.value = true;
}

function confirmarExclusao(item) {
  if (!podeExcluir.value || !item) return;

  confirm.require({
    message: `Deseja realmente excluir a equipe "${item.descricao} (${item.sigla})"? Esta ação não poderá ser desfeita.`,
    header: 'Confirmar exclusão',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Excluir',
    rejectLabel: 'Cancelar',
    acceptClass: 'p-button-danger',
    accept: async () => {
      try {
        await equipesApi.remove(item.id);
        toast.add({
          severity: 'success',
          summary: 'Excluído',
          detail: `Equipe "${item.sigla}" removida com sucesso.`,
          life: 3000,
        });
        await carregar();
      } catch (err) {
        toast.add({
          severity: 'error',
          summary: 'Erro ao excluir',
          detail: err.message,
          life: 4000,
        });
      }
    },
  });
}

function onSalvo() {
  formVisible.value = false;
  carregar();
}

function onRowDblClick(event) {
  if (!podeEditar.value || !event?.data) return;
  editar(event.data);
}

function limparBuscaGlobal() {
  filters.value.global.value = null;
  first.value = 0;
}

onMounted(carregar);
</script>

<template>
  <div class="card">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
      <div>
        <h2 class="text-2xl font-medium">Equipes</h2>
        <span class="text-sm text-surface-500">
          Gerenciamento de equipes operacionais da organização
        </span>
      </div>

      <div class="flex items-center gap-2">
        <Button
          icon="pi pi-refresh"
          severity="secondary"
          outlined
          :loading="loading"
          @click="carregar"
          v-tooltip.top="'Recarregar dados'"
        />

        <Button
          v-if="podeCriar"
          label="Nova Equipe"
          icon="pi pi-plus"
          @click="novo"
          v-tooltip.top="'Cadastrar nova equipe'"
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
      @row-dblclick="onRowDblClick"
      :pt="{
        bodyRow: {
          class: podeEditar ? 'cursor-pointer hover:bg-surface-50 dark:hover:bg-surface-800/40' : ''
        }
      }"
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
          <div class="flex items-center gap-2 w-full sm:w-auto">
            <IconField iconPosition="left" class="w-full sm:w-64">
              <InputIcon class="pi pi-search" />
              <InputText
                v-model="filters['global'].value"
                placeholder="Pesquisar..."
                class="w-full"
                v-tooltip.top="'Pesquisa rápida na tabela'"
              />
            </IconField>

            <Button
              v-if="filters['global'].value"
              icon="pi pi-times"
              severity="secondary"
              text
              rounded
              @click="limparBuscaGlobal"
              v-tooltip.top="'Limpar pesquisa'"
            />
          </div>
        </div>
      </template>

      <template #empty>
        <div class="flex flex-col items-center justify-center py-8 text-muted-color gap-2">
          <i class="pi pi-users text-2xl opacity-60" />
          <span>Nenhuma equipe encontrada para esta organização.</span>
        </div>
      </template>

      <Column field="id" header="ID" sortable style="width: 6rem">
        <template #body="{ data }">
          <span class="font-mono text-xs text-surface-600 dark:text-surface-300">#{{ data.id }}</span>
        </template>
      </Column>

      <Column field="sigla" header="Sigla" sortable style="width: 10rem">
        <template #body="{ data }">
          <span class="font-semibold text-surface-800 dark:text-surface-100" v-tooltip.top="`Sigla: ${data.sigla}`">
            {{ data.sigla }}
          </span>
        </template>
      </Column>

      <Column field="descricao" header="Descrição" sortable>
        <template #body="{ data }">
          <span class="block truncate max-w-xl" v-tooltip.top="data.descricao">
            {{ data.descricao }}
          </span>
        </template>
      </Column>

      <Column field="ativo" header="Ativo" sortable style="width: 8rem">
        <template #body="{ data }">
          <Tag
            :severity="data.ativo === 'SIM' ? 'success' : 'danger'"
            :value="data.ativo"
            v-tooltip.top="data.ativo === 'SIM' ? 'Equipe ativa' : 'Equipe inativa'"
          />
        </template>
      </Column>

      <Column v-if="podeVerAcoes" header="Ações" style="width: 8.5rem" :exportable="false">
        <template #body="{ data }">
          <div class="flex items-center gap-1" @click.stop>
            <Button
              v-if="podeEditar"
              icon="pi pi-pencil"
              severity="secondary"
              text
              rounded
              size="small"
              @click="editar(data)"
              v-tooltip.top="'Editar equipe'"
            />

            <Button
              v-if="podeExcluir"
              icon="pi pi-trash"
              severity="danger"
              text
              rounded
              size="small"
              @click="confirmarExclusao(data)"
              v-tooltip.top="'Excluir equipe'"
            />
          </div>
        </template>
      </Column>
    </DataTable>

    <EquipeForm
      v-model:visible="formVisible"
      :equipe="editando"
      @salvo="onSalvo"
    />

    <ConfirmDialog />
  </div>
</template>