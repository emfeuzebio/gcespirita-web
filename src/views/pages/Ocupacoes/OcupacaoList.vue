<script setup>
import { ocupacaoApi } from '@/api/endpoints/ocupacao';
import { useAuthorization } from '@/composables/useAuthorization';
import { useToast } from 'primevue/usetoast';
import { computed, onMounted, ref } from 'vue';

const toast = useToast();
const { can } = useAuthorization();

const itens = ref([]);
const loading = ref(false);
const atualizandoIds = ref(new Set());

const first = ref(0);
const rows = ref(10);
const rowsPerPageOptions = [5, 10, 25, 50, 100];

const filtroAtivo = ref(null);
const busca = ref('');

const podeEditar = computed(() => can('fam-ocupacoes.update'));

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
    if (filtroAtivo.value !== null) params.ativo = filtroAtivo.value;
    if (busca.value.trim()) params.q = busca.value.trim();

    const res = await ocupacaoApi.list(params);
    itens.value = res.data ?? [];
    first.value = 0;
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: 'Erro ao carregar ocupações',
      detail: err.message,
      life: 4000,
    });
  } finally {
    loading.value = false;
  }
}

async function alternarAtivo(item, novoValor) {
  if (!podeEditar.value || !item || atualizandoIds.value.has(item.id)) return;

  const statusAnterior = item.ativo;
  const novoStatus = novoValor ? 'SIM' : 'NAO';

  item.ativo = novoStatus;
  atualizandoIds.value.add(item.id);

  try {
    await ocupacaoApi.update(item.id, { ativo: novoStatus });
    toast.add({
      severity: 'success',
      summary: 'Status atualizado',
      detail: `Ocupação "${item.codigo}" marcada como ${novoStatus === 'SIM' ? 'ativa' : 'inativa'}.`,
      life: 2500,
    });
  } catch (err) {
    item.ativo = statusAnterior;
    toast.add({
      severity: 'error',
      summary: 'Erro ao atualizar status',
      detail: err.message,
      life: 4000,
    });
  } finally {
    atualizandoIds.value.delete(item.id);
  }
}

function limparFiltros() {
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
        <h2 class="text-2xl font-medium">Ocupações</h2>
        <span class="text-sm text-surface-500">
          Classificação Brasileira de Ocupações (eSocial, RAIS, CAGED e IBGE) - para uso em cadastros de pessoas.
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
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
      <InputText
        v-model="busca"
        placeholder="Buscar por código ou descrição..."
        class="w-full"
        @keyup.enter="carregar"
      />
      <Select
        v-model="filtroAtivo"
        :options="[
          { label: 'Ativos', value: 'SIM' },
          { label: 'Inativos', value: 'NAO' },
        ]"
        optionLabel="label"
        optionValue="value"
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
          <i class="pi pi-briefcase text-2xl opacity-60" />
          <span>Nenhuma ocupação encontrada para os filtros atuais.</span>
        </div>
      </template>

      <Column field="id" header="ID" sortable style="width: 6rem">
        <template #body="{ data }">
          <span class="font-mono text-xs text-surface-600 dark:text-surface-300">#{{ data.id }}</span>
        </template>
      </Column>

      <Column field="codigo" header="Código" sortable style="width: 9rem">
        <template #body="{ data }">
          <span class="font-mono text-xs">{{ data.codigo }}</span>
        </template>
      </Column>

      <Column field="descricao" header="Descrição" sortable>
        <template #body="{ data }">
          <span class="block truncate max-w-xl" v-tooltip.top="data.descricao">
            {{ data.descricao }}
          </span>
        </template>
      </Column>

      <Column field="ativo" header="Ativo" sortable style="width: 9rem">
        <template #body="{ data }">
          <div
            class="flex items-center gap-2"
            v-tooltip.top="!podeEditar ? 'Sem autorização para alterar status' : (data.ativo === 'SIM' ? 'Desativar ocupação' : 'Ativar ocupação')"
          >
            <ToggleSwitch
              :modelValue="data.ativo === 'SIM'"
              :disabled="!podeEditar || atualizandoIds.has(data.id)"
              @update:modelValue="(val) => alternarAtivo(data, val)"
            />
            <span
              class="text-xs font-medium"
              :class="data.ativo === 'SIM' ? 'text-green-600 dark:text-green-400' : 'text-surface-400'"
            >
              {{ data.ativo }}
            </span>
          </div>
        </template>
      </Column>
    </DataTable>
  </div>
</template>