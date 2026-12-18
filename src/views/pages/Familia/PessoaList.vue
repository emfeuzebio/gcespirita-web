<script setup>
import { pessoasApi } from '@/api/endpoints/pessoa';
import { useAuthorization } from '@/composables/useAuthorization';
import { useListasStore } from '@/stores/listas';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import { computed, onMounted, ref, watch } from 'vue';
import PessoaForm from './PessoaForm.vue';

const toast = useToast();
const confirm = useConfirm();
const { can } = useAuthorization();
const listasStore = useListasStore();

const itens = ref([]);
const loading = ref(false);
const formVisible = ref(false);
const editando = ref(null);

const first = ref(0);
const rows = ref(10);
const rowsPerPageOptions = [5, 10, 25, 50, 100];

const buscaNome = ref('');
const filtroStatus = ref(null);
const filtroParentesco = ref(null);
const filtroRf = ref(null);
const filtroFamilia = ref(null);

const familiaOptions = ref([]);
const statusOptions = ref([]);
const parentescoOptions = ref([]);

function iniciais(nome) {
  if (!nome) return '?';
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '?';
  if (partes.length === 1) return partes[0].substring(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

function corAvatar(nome) {
  const cores = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#ef4444'];
  let hash = 0;
  for (let i = 0; i < (nome?.length ?? 0); i++) {
    hash = nome.charCodeAt(i) + ((hash << 5) - hash);
  }
  return cores[Math.abs(hash) % cores.length];
}  


const RF_OPTIONS = [
  { label: 'Sim', value: 'SIM' },
  { label: 'Não', value: 'NAO' },
];

const podeCriar = computed(() => can('fam-pessoas.store'));
const podeEditar = computed(() => can('fam-pessoas.update'));
const podeExcluir = computed(() => can('fam-pessoas.destroy'));

const contadorPaginacao = computed(() => {
  const total = itens.value.length;

  if (total <= 0) {
    return { inicio: 0, fim: 0, total: 0 };
  }

  const inicio = Math.min(first.value + 1, total);
  const fim = Math.min(first.value + rows.value, total);

  return { inicio, fim, total };
});

watch([buscaNome, filtroStatus, filtroParentesco, filtroRf, filtroFamilia], () => {
  first.value = 0;
  carregar();
});

function formatarData(data) {
  if (!data) return '—';
  const [ano, mes, dia] = String(data).split('-');
  if (!ano || !mes || !dia) return data;
  return `${dia}/${mes}/${ano}`;
}

async function carregarOpcoes() {
  try {
    statusOptions.value = await listasStore.carregarStatus();
    parentescoOptions.value = await listasStore.carregarParentesco();
    familiaOptions.value = await listasStore.carregarFamilias();
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: 'Erro ao carregar opções',
      detail: err.message,
      life: 4000,
    });
  }
}

async function carregar() {
  loading.value = true;
  try {
    const params = {};
    if (filtroFamilia.value) params.familia_id = filtroFamilia.value;
    if (buscaNome.value.trim()) params.nome = buscaNome.value.trim();
    if (filtroStatus.value) params.status_id = filtroStatus.value;
    if (filtroParentesco.value) params.parentesco_id = filtroParentesco.value;
    if (filtroRf.value) params.is_responsavel_familiar = filtroRf.value;

    const res = await pessoasApi.list(params);
    itens.value = res.data ?? [];
    first.value = 0;
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: 'Erro ao carregar pessoas',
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
    message: `Deseja realmente excluir a pessoa "${item.nome}"? Esta ação não poderá ser desfeita.`,
    header: 'Confirmar exclusão',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Excluir',
    rejectLabel: 'Cancelar',
    acceptClass: 'p-button-danger',
    accept: async () => {
      try {
        await pessoasApi.remove(item.id);
        toast.add({
          severity: 'success',
          summary: 'Excluído',
          detail: `Pessoa "${item.nome}" removida com sucesso.`,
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
  buscaNome.value = '';
  filtroStatus.value = statusOptions.value.find((s) => s.label === 'Ativa')?.value ?? null;
  filtroParentesco.value = null;
  filtroRf.value = null;
  filtroFamilia.value = null;
}

onMounted(async () => {
  await carregarOpcoes();
  filtroStatus.value = statusOptions.value.find((s) => s.label === 'Ativa')?.value ?? null;
  await carregar();
});
</script>

<template>
  <div class="card">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
      <div>
        <h2 class="text-2xl font-medium">Pessoas</h2>
        <span class="text-sm text-surface-500">
          Gestão das pessoas vinculadas às famílias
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
          label="Nova Pessoa"
          icon="pi pi-plus"
          :disabled="!podeCriar"
          @click="novo"
          v-tooltip.top="podeCriar ? 'Cadastrar nova pessoa' : 'Sem autorização para cadastrar pessoas'"
        />
      </div>
    </div>

    <div class="flex flex-col sm:flex-row sm:items-center gap-2 mb-4">
      <Select
        v-model="filtroFamilia"
        :options="familiaOptions"
        optionLabel="label"
        optionValue="value"
        placeholder="Família de ..."
        showClear
        filter
        class="w-full sm:w-52"
      />      

      <InputText
        v-model="buscaNome"
        placeholder="Filtrar por nome..."
        class="w-full sm:w-60"
      />

      <Select
        v-model="filtroStatus"
        :options="statusOptions"
        optionLabel="label"
        optionValue="value"
        placeholder="Status"
        showClear
        class="w-full sm:w-36"
      />

      <Select
        v-model="filtroParentesco"
        :options="parentescoOptions"
        optionLabel="label"
        optionValue="value"
        placeholder="Parentesco"
        showClear
        filter
        class="w-full sm:w-46"
      />

      <Select
        v-model="filtroRf"
        :options="RF_OPTIONS"
        optionLabel="label"
        optionValue="value"
        placeholder="Resp. Familiar"
        showClear
        class="w-full sm:w-52"
      />

      <Button
        icon="pi pi-filter-slash"
        severity="secondary"
        outlined
        @click="limparFiltros"
        v-tooltip.top="'Limpar filtros'"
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
          <i class="pi pi-user text-2xl opacity-60" />
          <span>Nenhuma pessoa encontrada.</span>
        </div>
      </template>

      <Column field="id" header="ID" sortable style="width: 1rem">
        <template #body="{ data }">
          <span class="font-mono text-xs text-surface-600 dark:text-surface-300">{{ data.id }}</span>
        </template>
      </Column>

      <Column field="nome" header="Nome" sortable>
        <template #body="{ data }">
          <div class="flex items-center gap-3">
            <div
              class="w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-semibold shrink-0"
              :style="{ backgroundColor: corAvatar(data.nome) }"
              v-tooltip.top="'Foto (em breve)'"
            >
              {{ iniciais(data.nome) }}
            </div>

            <div class="flex items-start gap-2">
              <Tag
                :value="data.is_responsavel_familiar === 'SIM' ? 'RF' : 'Dp'"
                :severity="data.is_responsavel_familiar === 'SIM' ? 'info' : 'warn'"
                class="text-xs mt-0.5"
                v-tooltip.top="data.is_responsavel_familiar === 'SIM' ? 'Responsável Familiar' : 'Membro Dependente'"
              />

              <div class="flex flex-col">
                <div class="flex items-center gap-2">
                  <span class="font-medium truncate max-w-xl" v-tooltip.top="data.nome">
                    {{ data.nome }}
                  </span>
                  <span v-if="data.idade !== undefined && data.idade !== null" class="text-sm text-surface-500">
                    {{ data.idade }} anos
                  </span>
                </div>
                <span class="text-xs text-surface-400" v-tooltip.top="'Admitido em: ' + formatarData(data.data_ingresso)">
                  Admitido em: {{ formatarData(data.data_ingresso) }}
                </span>
              </div>
            </div>
          </div>
        </template>
      </Column>
      
      <Column field="status.descricao" header="Status" sortable style="width: 3rem">
        <template #body="{ data }">
          <Tag
            v-if="data.status"
            :value="data.status.descricao"
            :severity="data.status.cor"
          />
        </template>
      </Column>

      <Column header="Parentesco / Família" style="width: 14rem">
        <template #body="{ data }">
          <div class="flex flex-col">
            <span class="text-sm">{{ data.parentesco?.descricao ?? '—' }}</span>
            <span class="text-sm text-surface-500">
              {{ data.familia_nome ?? '—' }}
            </span>
          </div>
        </template>
      </Column>

      <Column header="Ações" style="width: 6rem" :exportable="false">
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
              v-tooltip.top="podeEditar ? 'Editar pessoa' : 'Sem autorização para editar'"
            />

            <Button
              icon="pi pi-trash"
              severity="danger"
              text
              rounded
              size="small"
              :disabled="!podeExcluir"
              @click="confirmarExclusao(data)"
              v-tooltip.top="podeExcluir ? 'Excluir pessoa' : 'Sem autorização para excluir'"
            />
          </div>
        </template>
      </Column>
    </DataTable>

    <PessoaForm
      v-model:visible="formVisible"
      :pessoa="editando"
      :status-options="statusOptions"
      :parentesco-options="parentescoOptions"
      @salvo="onSalvo"
    />

    <ConfirmDialog />
  </div>
</template>