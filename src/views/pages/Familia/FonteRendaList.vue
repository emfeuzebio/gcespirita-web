<script setup>
import { fonteRendaApi } from '@/api/endpoints/fonteRenda';
import { useAuthorization } from '@/composables/useAuthorization';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import { computed, onMounted, ref } from 'vue';
import FonteRendaForm from './FonteRendaForm.vue';

const toast = useToast();
const confirm = useConfirm();
const { can } = useAuthorization();

const itens = ref([]);
const loading = ref(false);
const formVisible = ref(false);
const editando = ref(null);

const first = ref(0);
const rows = ref(10);
const rowsPerPageOptions = [5, 10, 25, 50, 100];

const podeCriar = computed(() => can('fam-fontes-renda.store'));
const podeEditar = computed(() => can('fam-fontes-renda.update'));
const podeExcluir = computed(() => can('fam-fontes-renda.destroy'));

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
    const res = await fonteRendaApi.list();
    itens.value = res.data ?? [];
    first.value = 0;
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: 'Erro ao carregar fontes de renda',
      detail: err.message,
      life: 4000,
    });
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
  if (!podeEditar.value || !item) return;
  editando.value = { ...item };
  formVisible.value = true;
}

function confirmarExclusao(item) {
  if (!podeExcluir.value || !item) return;

  confirm.require({
    message: `Deseja realmente excluir a fonte "${item.descricao}"? Esta ação não poderá ser desfeita.`,
    header: 'Confirmar exclusão',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Excluir',
    rejectLabel: 'Cancelar',
    acceptClass: 'p-button-danger',
    accept: async () => {
      try {
        await fonteRendaApi.remove(item.id);
        toast.add({
          severity: 'success',
          summary: 'Excluído',
          detail: `Fonte "${item.descricao}" removida com sucesso.`,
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

function formatarMoeda(valor) {
  if (valor === null || valor === undefined) return '—';
  return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

onMounted(carregar);
</script>

<template>
  <div class="card">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
      <div>
        <h2 class="text-2xl font-medium">Fontes de Renda</h2>
        <span class="text-sm text-surface-500">
          Catálogo de fontes de renda (individuais) usadas no cálculo da renda familiar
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
          label="Nova Fonte"
          icon="pi pi-plus"
          :disabled="!podeCriar"
          @click="novo"
          v-tooltip.top="podeCriar ? 'Cadastrar nova fonte de renda' : 'Sem autorização para cadastrar fontes'"
        />
      </div>
    </div>

    <DataTable
      :value="itens"
      :loading="loading"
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

      <template #empty>
        <div class="flex flex-col items-center justify-center py-8 text-muted-color gap-2">
          <i class="pi pi-dollar text-2xl opacity-60" />
          <span>Nenhuma fonte de renda encontrada.</span>
        </div>
      </template>

      <Column field="id" header="ID" sortable style="width: 5rem">
        <template #body="{ data }">
          <span class="font-mono text-xs text-surface-600 dark:text-surface-300">#{{ data.id }}</span>
        </template>
      </Column>

      <Column field="codigo" header="Código" sortable style="width: 8rem">
        <template #body="{ data }">
          <span class="font-mono text-xs">{{ data.codigo }}</span>
        </template>
      </Column>

      <Column field="descricao" header="Descrição" sortable>
        <template #body="{ data }">
          <span
            class="block truncate max-w-xl cursor-help"
            v-tooltip.top="{
              value: data.conceito || data.descricao,
              pt: { text: { style: 'max-width: 400px; white-space: normal;' } }
            }"
          >
            {{ data.descricao }}
          </span>
        </template>
      </Column>

      <Column field="tipo_valor" header="Tipo" sortable style="width: 8rem">
        <template #body="{ data }">
          <Tag
            :value="data.tipo_valor"
            :severity="data.tipo_valor === 'FIXO' ? 'info' : data.tipo_valor === 'VARIAVEL' ? 'warn' : 'secondary'"
          />
        </template>
      </Column>

      <Column field="considera_para_renda" header="Renda" sortable style="width: 8rem">
        <template #body="{ data }">
          <Tag
            :severity="data.considera_para_renda === 'SIM' ? 'success' : 'danger'"
            :value="data.considera_para_renda"
            v-tooltip.top="data.considera_para_renda === 'SIM' ? 'Entra no cálculo da renda familiar' : 'Não entra no cálculo (ex.: Bolsa Família)'"
          />
        </template>
      </Column>

      <Column field="ativo" header="Ativo" sortable style="width: 8rem">
        <template #body="{ data }">
          <Tag
            :severity="data.ativo === 'SIM' ? 'success' : 'danger'"
            :value="data.ativo"
          />
        </template>
      </Column>

      <Column header="Ações" style="width: 7rem" :exportable="false">
        <template #body="{ data }">
          <div class="flex items-center gap-1" @click.stop>
            <Button
              icon="pi pi-pencil"
              severity="secondary"
              text
              rounded
              size="small"
              :disabled="!podeEditar"
              @click="editar(data)"
              v-tooltip.top="podeEditar ? 'Editar fonte' : 'Sem autorização para editar'"
            />

            <Button
              icon="pi pi-trash"
              severity="danger"
              text
              rounded
              size="small"
              :disabled="!podeExcluir"
              @click="confirmarExclusao(data)"
              v-tooltip.top="podeExcluir ? 'Excluir fonte' : 'Sem autorização para excluir'"
            />
          </div>
        </template>
      </Column>
    </DataTable>

    <FonteRendaForm
      v-model:visible="formVisible"
      :fonte="editando"
      @salvo="onSalvo"
    />

    <ConfirmDialog />
  </div>
</template>