<script setup>
import { municipiosApi } from '@/api/endpoints/municipios';
import { useAuthorization } from '@/composables/useAuthorization';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import { computed, onMounted, ref } from 'vue';
import MunicipioForm from './MunicipioForm.vue';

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

const filtroUf = ref(null);
const filtroAtivo = ref(null);
const busca = ref('');

const UFS = [
  'AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
  'MG', 'MS', 'MT', 'PA', 'PB', 'PE', 'PI', 'PR', 'RJ', 'RN',
  'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO',
];

const podeCriar = computed(() => can('municipios.store'));
const podeEditar = computed(() => can('municipios.update'));
const podeExcluir = computed(() => can('municipios.destroy'));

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
    const params = {};
    if (filtroUf.value) params.uf = filtroUf.value;
    if (filtroAtivo.value !== null) params.ativo = filtroAtivo.value === true ? 'SIM' : 'NAO';
    if (busca.value.trim()) params.q = busca.value.trim();

    const res = await municipiosApi.list(params);
    itens.value = res.data ?? [];
    first.value = 0;
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: 'Erro ao carregar municípios',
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
    message: `Deseja realmente excluir o município "${item.nome} (${item.uf})"? Esta ação não poderá ser desfeita.`,
    header: 'Confirmar exclusão',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Excluir',
    rejectLabel: 'Cancelar',
    acceptClass: 'p-button-danger',
    accept: async () => {
      try {
        await municipiosApi.remove(item.id);
        toast.add({
          severity: 'success',
          summary: 'Excluído',
          detail: `Município "${item.nome}" removido com sucesso.`,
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

function limparFiltros() {
  filtroUf.value = null;
  filtroAtivo.value = null;
  busca.value = '';
  carregar();
}

onMounted(carregar);
</script>

<template>
  <div class="card">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
      <div>
        <h2 class="text-2xl font-medium">Municípios</h2>
        <span class="text-sm text-surface-500">
          Catálogo de municípios brasileiros (fonte: IBGE) para uso em pessoas e voluntários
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
          label="Novo Município"
          icon="pi pi-plus"
          :disabled="!podeCriar"
          @click="novo"
          v-tooltip.top="podeCriar ? 'Cadastrar novo município' : 'Sem autorização para cadastrar municípios'"
        />
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-4">
      <Select
        v-model="filtroUf"
        :options="UFS"
        placeholder="UF"
        showClear
        class="w-full"
        @change="carregar"
      />
      <InputText
        v-model="busca"
        placeholder="Buscar por nome..."
        class="w-full"
        @keyup.enter="carregar"
      />
      <Select
        v-model="filtroAtivo"
        :options="[{ label: 'Ativos', value: true }, { label: 'Inativos', value: false }]"
        optionLabel="label"
        placeholder="Status"
        showClear
        class="w-full"
        @change="carregar"
      />
      <Button
        label="Limpar filtros"
        icon="pi pi-filter-slash"
        severity="secondary"
        outlined
        @click="limparFiltros"
      />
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
          <i class="pi pi-map-marker text-2xl opacity-60" />
          <span>Nenhum município encontrado para os filtros atuais.</span>
        </div>
      </template>

      <Column field="id" header="ID" sortable style="width: 6rem">
        <template #body="{ data }">
          <span class="font-mono text-xs text-surface-600 dark:text-surface-300">#{{ data.id }}</span>
        </template>
      </Column>

      <Column field="codigo_ibge" header="Cód. IBGE" sortable style="width: 9rem">
        <template #body="{ data }">
          <span class="font-mono text-xs">{{ data.codigo_ibge }}</span>
        </template>
      </Column>

      <Column field="nome" header="Nome" sortable>
        <template #body="{ data }">
          <span class="block truncate max-w-xl" v-tooltip.top="data.nome">
            {{ data.nome }}
          </span>
        </template>
      </Column>

      <Column field="uf" header="UF" sortable style="width: 6rem">
        <template #body="{ data }">
          <Tag :value="data.uf" severity="secondary" />
        </template>
      </Column>

      <Column field="categoria" header="Categoria" sortable style="width: 10rem">
        <template #body="{ data }">
          <span v-if="data.categoria" class="text-sm">{{ data.categoria }}</span>
          <span v-else class="text-muted-color">—</span>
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

      <Column header="Ações" style="width: 8.5rem" :exportable="false">
        <template #body="{ data }">
          <div class="flex items-center gap-1" @click.stop>
            <Button
            icon="pi pi-map"
            severity="info"
            text
            rounded
            size="small"
            as="a"
            :href="`https://www.google.com/maps?q=${data.latitude},${data.longitude}`"
            target="_blank"
            rel="noopener noreferrer"
            v-tooltip.top="'Abrir no Google Maps'"
            />

            <Button
              icon="pi pi-pencil"
              severity="secondary"
              text
              rounded
              size="small"
              :disabled="!podeEditar"
              @click="editar(data)"
              v-tooltip.top="podeEditar ? 'Editar município' : 'Sem autorização para editar'"
            />

            <Button
              icon="pi pi-trash"
              severity="danger"
              text
              rounded
              size="small"
              :disabled="!podeExcluir"
              @click="confirmarExclusao(data)"
              v-tooltip.top="podeExcluir ? 'Excluir município' : 'Sem autorização para excluir'"
            />
          </div>
        </template>
      </Column>
    </DataTable>

    <MunicipioForm
      v-model:visible="formVisible"
      :municipio="editando"
      @salvo="onSalvo"
    />

    <ConfirmDialog />
  </div>
</template>