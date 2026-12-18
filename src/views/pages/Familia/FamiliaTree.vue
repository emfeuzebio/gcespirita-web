<script setup>
import { familiasApi } from '@/api/endpoints/familia';
import { familiaStatusApi } from '@/api/endpoints/familiaStatus';
import { familiaTipoApi } from '@/api/endpoints/familiaTipo';
import { familiaVinculoComunidadeApi } from '@/api/endpoints/familiaVinculoComunidade';
import { motivoDesligamentoApi } from '@/api/endpoints/motivoDesligamento';
import { useAuthorization } from '@/composables/useAuthorization';
import { useConfirm } from 'primevue/useconfirm';
import { useToast } from 'primevue/usetoast';
import { computed, onMounted, ref, watch } from 'vue';
import FamiliaForm from './FamiliaForm.vue';

const toast = useToast();
const confirm = useConfirm();
const { can } = useAuthorization();

const arvore = ref([]);
const expandedKeys = ref({});
const loading = ref(false);
const buscaTexto = ref('');
const filtroStatus = ref(null);
const filtroTipo = ref(null);
const filtroVinculo = ref(null);

const formVisible = ref(false);
const editando = ref(null);

const first = ref(0);
const rows = ref(10);
const rowsPerPageOptions = [5, 10, 25, 50, 100];

const statusOptions = ref([]);
const tipoOptions = ref([]);
const vinculoOptions = ref([]);
const motivoOptions = ref([]);

const podeCriar = computed(() => can('fam-familias.store'));
const podeEditar = computed(() => can('fam-familias.update'));
const podeExcluir = computed(() => can('fam-familias.destroy'));
const podeMudarStatus = computed(() => can('fam-familias.mudar-status'));
const podeAdicionarMembro = computed(() => can('fam-pessoas.store'));

const arvoreFiltrada = computed(() => {
  const termo = (buscaTexto.value ?? '').trim().toLowerCase();
  if (!termo) return arvore.value;

  return arvore.value.filter((n) =>
    (n.data?.nome_familia ?? '').toLowerCase().includes(termo),
  );
});

const itensPaginados = computed(() =>
  arvoreFiltrada.value.slice(first.value, first.value + rows.value),
);

const contadorPaginacao = computed(() => {
  const total = arvoreFiltrada.value.length;

  if (total <= 0) {
    return { inicio: 0, fim: 0, total: 0 };
  }

  const inicio = Math.min(first.value + 1, total);
  const fim = Math.min(first.value + rows.value, total);

  return { inicio, fim, total };
});

const totalPaginas = computed(() =>
  Math.max(1, Math.ceil(arvoreFiltrada.value.length / rows.value)),
);

const paginaAtual = computed(() =>
  Math.floor(first.value / rows.value) + 1,
);

watch([buscaTexto, filtroStatus, filtroTipo, filtroVinculo], () => {
  first.value = 0;
  carregar();
});

watch(rows, () => {
  first.value = 0;
});

function recolherTodos() {
  expandedKeys.value = {};
}

function limparFiltros() {
  buscaTexto.value = '';
  filtroStatus.value = null;
  filtroTipo.value = null;
  filtroVinculo.value = null;
}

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

const MEMBROS_SIMULADOS = 3;

async function carregarOpcoes() {
  try {
    const [statusRes, tipoRes, vinculoRes, motivoRes] = await Promise.all([
      familiaStatusApi.list({ ativo: 'SIM' }),
      familiaTipoApi.list({ ativo: 'SIM' }),
      familiaVinculoComunidadeApi.list({ ativo: 'SIM' }),
      motivoDesligamentoApi.list({ ativo: 'SIM' }),
    ]);

    statusOptions.value = (statusRes.data ?? []).map((s) => ({ label: s.descricao, value: s.id }));
    tipoOptions.value = (tipoRes.data ?? []).map((t) => ({ label: t.descricao, value: t.id }));
    vinculoOptions.value = (vinculoRes.data ?? []).map((v) => ({ label: v.descricao, value: v.id }));
    motivoOptions.value = (motivoRes.data ?? []).map((m) => ({ label: m.descricao, value: m.id }));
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
    if (buscaTexto.value.trim()) params.nome_familia = buscaTexto.value.trim();
    if (filtroStatus.value) params.status_id = filtroStatus.value;
    if (filtroTipo.value) params.tipo_familia_id = filtroTipo.value;
    if (filtroVinculo.value) params.vinculo_id = filtroVinculo.value;

    const res = await familiasApi.tree(params);
    arvore.value = (res.data ?? []).map((f) => ({
      key: `f-${f.id}`,
      data: f,
      leaf: false,
      type: 'familia',
      children: [],
    }));
    first.value = 0;
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: 'Erro ao carregar famílias',
      detail: err.message,
      life: 4000,
    });
  } finally {
    loading.value = false;
  }
}

async function onExpand(node) {
  if (node.children && node.children.length > 0) return;
  if (node.data.qtd_pessoas === 0) return;

  try {
    const res = await familiasApi.membros(node.data.id);
    const membros = (res.data ?? []).map((p) => ({
      key: `p-${p.id}`,
      data: p,
      leaf: true,
      type: 'pessoa',
    }));

    node.children = membros.length > 0
      ? membros
      : [{ key: `empty-${node.data.id}`, data: { vazio: true }, leaf: true, type: 'empty' }];
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: 'Erro ao carregar membros',
      detail: err.message,
      life: 4000,
    });
  }
}

function novo() {
  if (!podeCriar.value) return;
  editando.value = null;
  formVisible.value = true;
}

function editarFamilia(node) {
  if (!podeEditar.value || !node?.data?.id) return;
  editando.value = { id: node.data.id };
  formVisible.value = true;
}

function confirmarExclusao(node) {
  if (!podeExcluir.value || !node?.data?.id) return;

  confirm.require({
    message: `Deseja realmente excluir a família "${node.data.nome_familia}"? Esta ação não poderá ser desfeita.`,
    header: 'Confirmar exclusão',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'Excluir',
    rejectLabel: 'Cancelar',
    acceptClass: 'p-button-danger',
    accept: async () => {
      try {
        await familiasApi.remove(node.data.id);
        toast.add({
          severity: 'success',
          summary: 'Excluído',
          detail: `Família "${node.data.nome_familia}" removida com sucesso.`,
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

function irParaPagina(pagina) {
  first.value = (pagina - 1) * rows.value;
}

onMounted(async () => {
  await carregarOpcoes();
  await carregar();
});
</script>

<template>
  <div class="card">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-3">
      <div>
        <h2 class="text-2xl font-medium">Famílias</h2>
        <span class="text-sm text-surface-500">
          Gestão de famílias e seus membros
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
          label="Nova Família"
          icon="pi pi-plus"
          :disabled="!podeCriar"
          @click="novo"
          v-tooltip.top="podeCriar ? 'Cadastrar nova família' : 'Sem autorização para cadastrar famílias'"
        />
      </div>
    </div>

    <!-- Linha 1: filtros -->
    <div class="flex flex-col sm:flex-row sm:items-center gap-2 mb-2">
      <InputText
        v-model="buscaTexto"
        placeholder="Filtrar por nome da família..."
        class="w-full sm:w-72"
      />

      <Select
        v-model="filtroStatus"
        :options="statusOptions"
        optionLabel="label"
        optionValue="value"
        placeholder="Status"
        showClear
        class="w-full sm:w-44"
      />

      <Select
        v-model="filtroTipo"
        :options="tipoOptions"
        optionLabel="label"
        optionValue="value"
        placeholder="Tipo de Família"
        showClear
        class="w-full sm:w-48"
      />

      <Select
        v-model="filtroVinculo"
        :options="vinculoOptions"
        optionLabel="label"
        optionValue="value"
        placeholder="Vínculo"
        showClear
        class="w-full sm:w-48"
      />

      <Button
        label="Limpar filtros"
        icon="pi pi-filter-slash"
        severity="secondary"
        text
        size="small"
        @click="limparFiltros"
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

    <!-- Linha 2: contador de registros -->
    <div class="flex items-center justify-between mb-2">
      <span class="text-sm text-surface-500">
        Mostrando de
        <span class="font-semibold text-surface-700 dark:text-surface-200">{{ contadorPaginacao.inicio }}</span>
        até
        <span class="font-semibold text-surface-700 dark:text-surface-200">{{ contadorPaginacao.fim }}</span>
        de
        <span class="font-semibold text-surface-700 dark:text-surface-200">{{ contadorPaginacao.total }}</span>
        registros
      </span>
    </div>

    <TreeTable
      v-model:expandedKeys="expandedKeys"
      :value="itensPaginados"
      :loading="loading"
      dataKey="key"
      :rowHover="true"
      @nodeExpand="onExpand"
    >
      <template #empty>
        <div class="text-center py-6 text-muted-color">
          {{ buscaTexto.trim() || filtroStatus || filtroTipo || filtroVinculo
            ? 'Nenhuma família corresponde aos filtros.'
            : 'Nenhuma família cadastrada.' }}
        </div>
      </template>

      <Column field="nome_familia" header="Nome da Família" :expander="true" style="min-width: 16rem">
        <template #body="{ node }">
          <span v-if="node.type === 'familia'" class="font-medium">
            {{ node.data.nome_familia || '—' }}
          </span>
          <span v-else-if="node.type === 'pessoa'" class="text-sm">
            {{ node.data.nome || '—' }}
          </span>
          <span v-else class="text-sm text-surface-400 italic">
            Nenhum membro cadastrado.
          </span>
        </template>
      </Column>

      <Column header="Membros" style="width: 9rem">
        <template #body="{ node }">
          <div v-if="node.type === 'familia'" class="flex items-center">
            <div class="flex -space-x-2">
              <div
                v-for="i in MEMBROS_SIMULADOS"
                :key="i"
                class="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-semibold border-2 border-white dark:border-surface-900"
                :style="{ backgroundColor: corAvatar(node.data.nome_familia + i) }"
                v-tooltip.top="`Membro ${i}`"
              >
                {{ iniciais(node.data.nome_familia) }}
              </div>
            </div>
            <span class="ml-2 text-xs text-surface-500">{{ MEMBROS_SIMULADOS }}</span>
          </div>
        </template>
      </Column>

      <Column header="Status" style="width: 9rem">
        <template #body="{ node }">
          <Tag
            v-if="node.data.status"
            :value="node.data.status.descricao"
            :severity="node.data.status.cor"
          />
        </template>
      </Column>

      <Column header="Tipo de Família" style="width: 12rem">
        <template #body="{ node }">
          <Tag
            v-if="node.data.tipo_familia"
            :value="node.data.tipo_familia.descricao"
            severity="secondary"
          />
          <span v-else-if="node.type === 'familia'" class="text-muted-color">—</span>
        </template>
      </Column>

      <Column header="Vínculo" style="width: 12rem">
        <template #body="{ node }">
          <Tag
            v-if="node.data.vinculo"
            :value="node.data.vinculo.descricao"
            severity="info"
          />
          <span v-else-if="node.type === 'familia'" class="text-muted-color">—</span>
        </template>
      </Column>

      <Column header="Vulnerabilidade" style="width: 10rem">
        <template #body="{ node }">
          <Tag
            v-if="node.data.nivel_vulnerabilidade"
            :value="node.data.nivel_vulnerabilidade"
            :severity="node.data.nivel_vulnerabilidade === 'ALTA' ? 'danger' : node.data.nivel_vulnerabilidade === 'MEDIA' ? 'warn' : 'secondary'"
          />
        </template>
      </Column>

      <Column header="Ações" style="width: 9rem" :exportable="false">
        <template #body="{ node }">
          <div v-if="node.type === 'familia'" class="flex items-center gap-1" @click.stop>
            <Button
              icon="pi pi-plus"
              severity="success"
              text
              rounded
              size="small"
              :disabled="!podeAdicionarMembro"
              v-tooltip.top="podeAdicionarMembro ? 'Adicionar membro' : 'Disponível após cadastro de pessoas'"
            />

            <Button
              icon="pi pi-sync"
              severity="info"
              text
              rounded
              size="small"
              :disabled="!podeMudarStatus"
              v-tooltip.top="podeMudarStatus ? 'Mudar status' : 'Disponível após implementação do histórico de status'"
            />

            <Button
              icon="pi pi-pencil"
              severity="secondary"
              text
              rounded
              size="small"
              :disabled="!podeEditar"
              @click="editarFamilia(node)"
              v-tooltip.top="podeEditar ? 'Editar família' : 'Sem autorização para editar'"
            />

            <Button
              icon="pi pi-trash"
              severity="danger"
              text
              rounded
              size="small"
              :disabled="!podeExcluir"
              @click="confirmarExclusao(node)"
              v-tooltip.top="podeExcluir ? 'Excluir família' : 'Sem autorização para excluir'"
            />
          </div>

          <div v-else-if="node.type === 'pessoa'" class="flex items-center gap-1" @click.stop>
            <Button
              icon="pi pi-pencil"
              severity="secondary"
              text
              rounded
              size="small"
              disabled
              v-tooltip.top="'Disponível após cadastro de pessoas'"
            />
          </div>
        </template>
      </Column>
    </TreeTable>

    <!-- Paginação (rodapé) -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-3">
      <span class="text-sm text-surface-500">
        Página {{ paginaAtual }} de {{ totalPaginas }}
      </span>

      <div class="flex items-center gap-2">
        <Select
          v-model="rows"
          :options="rowsPerPageOptions"
          class="w-24"
          v-tooltip.top="'Linhas por página'"
        />

        <Button
          icon="pi pi-angle-double-left"
          severity="secondary"
          text
          rounded
          size="small"
          :disabled="paginaAtual <= 1"
          @click="irParaPagina(1)"
          v-tooltip.top="'Primeira página'"
        />

        <Button
          icon="pi pi-angle-left"
          severity="secondary"
          text
          rounded
          size="small"
          :disabled="paginaAtual <= 1"
          @click="irParaPagina(paginaAtual - 1)"
          v-tooltip.top="'Página anterior'"
        />

        <Button
          icon="pi pi-angle-right"
          severity="secondary"
          text
          rounded
          size="small"
          :disabled="paginaAtual >= totalPaginas"
          @click="irParaPagina(paginaAtual + 1)"
          v-tooltip.top="'Próxima página'"
        />

        <Button
          icon="pi pi-angle-double-right"
          severity="secondary"
          text
          rounded
          size="small"
          :disabled="paginaAtual >= totalPaginas"
          @click="irParaPagina(totalPaginas)"
          v-tooltip.top="'Última página'"
        />
      </div>
    </div>

    <FamiliaForm
      v-model:visible="formVisible"
      :familia="editando"
      :status-options="statusOptions"
      :tipo-options="tipoOptions"
      :vinculo-options="vinculoOptions"
      :motivo-options="motivoOptions"
      @salvo="onSalvo"
    />

    <ConfirmDialog />
  </div>
</template>