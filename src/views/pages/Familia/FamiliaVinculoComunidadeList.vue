<script setup>
import { familiaVinculoComunidadeApi } from '@/api/endpoints/familiaVinculoComunidade';
import { useAuthorization } from '@/composables/useAuthorization';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import { computed, onMounted, ref } from 'vue';
import FamiliaVinculoComunidadeForm from './FamiliaVinculoComunidadeForm.vue';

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

const podeCriar = computed(() => can('fam-vinculos.store'));
const podeEditar = computed(() => can('fam-vinculos.update'));
const podeExcluir = computed(() => can('fam-vinculos.destroy'));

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
    const res = await familiaVinculoComunidadeApi.list();
    itens.value = res.data ?? [];
    first.value = 0;
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: 'Erro ao carregar vínculos',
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
    message: `Deseja realmente excluir o vínculo "${item.descricao}"? Esta ação não poderá ser desfeita.`,
    header: 'Confirmar exclusão',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Excluir',
    rejectLabel: 'Cancelar',
    acceptClass: 'p-button-danger',
    accept: async () => {
      try {
        await familiaVinculoComunidadeApi.remove(item.id);
        toast.add({
          severity: 'success',
          summary: 'Excluído',
          detail: `Vínculo "${item.descricao}" removido com sucesso.`,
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

onMounted(carregar);
</script>

<template>
  <div class="card">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
      <div>
        <h2 class="text-2xl font-medium">Vínculos com a Comunidade</h2>
        <span class="text-sm text-surface-500">
          Classificação do vínculo da família/pessoa com o centro (frequentador, assistido, voluntário)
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
          label="Novo Vínculo"
          icon="pi pi-plus"
          :disabled="!podeCriar"
          @click="novo"
          v-tooltip.top="podeCriar ? 'Cadastrar novo vínculo' : 'Sem autorização para cadastrar vínculos'"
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
          <i class="pi pi-link text-2xl opacity-60" />
          <span>Nenhum vínculo encontrado.</span>
        </div>
      </template>

      <Column field="ordem" header="Ordem" sortable style="width: 6rem">
        <template #body="{ data }">
          <span class="font-mono text-xs text-surface-600 dark:text-surface-300">{{ data.ordem }}</span>
        </template>
      </Column>

      <Column field="codigo" header="Código" sortable style="width: 14rem">
        <template #body="{ data }">
          <span class="font-mono text-xs">{{ data.codigo }}</span>
        </template>
      </Column>

      <Column field="descricao" header="Descrição" sortable />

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
              v-tooltip.top="podeEditar ? 'Editar vínculo' : 'Sem autorização para editar'"
            />

            <Button
              icon="pi pi-trash"
              severity="danger"
              text
              rounded
              size="small"
              :disabled="!podeExcluir"
              @click="confirmarExclusao(data)"
              v-tooltip.top="podeExcluir ? 'Excluir vínculo' : 'Sem autorização para excluir'"
            />
          </div>
        </template>
      </Column>
    </DataTable>

    <FamiliaVinculoComunidadeForm
      v-model:visible="formVisible"
      :vinculo="editando"
      @salvo="onSalvo"
    />

    <ConfirmDialog />
  </div>
</template>