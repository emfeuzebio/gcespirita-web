<script setup>
import { auditApi } from '@/api/endpoints/audit';
import { entidadesApi } from '@/api/endpoints/entidades';
import { getTenantId } from '@/api/tenant-context';
import { useToast } from 'primevue/usetoast';
import { computed, onMounted, ref, watch } from 'vue';
import AuditDetalheModal from './AuditDetalheModal.vue';

const TIMEZONE = 'America/Recife';

const toast = useToast();

const itens = ref([]);
const loading = ref(false);
const entidadesMap = ref({});

const detalheVisible = ref(false);
const registroSelecionado = ref(null);

const first = ref(0);
const rows = ref(5);
const rowsPerPageOptions = [5, 10, 25, 50, 100, 999999];

const filtroAcao = ref(null);
const filtroUsuarioId = ref(null);
const filtroEntidade = ref(null);
const dataInicio = ref(null);
const dataFim = ref(null);

const opcoesAcao = [
  { label: 'Todas as ações', value: null },
  { label: 'Criou', value: 'criou' },
  { label: 'Atualizou', value: 'atualizou' },
  { label: 'Deletou', value: 'deletou' },
  { label: 'Restaurou', value: 'restaurou' },
  { label: 'Concedeu', value: 'concedeu' },
  { label: 'Revogou', value: 'revogou' },
  { label: 'Login', value: 'login' },
  { label: 'Login falhou', value: 'login_falhou' },
  { label: 'Logout', value: 'logout' },
  { label: 'Trocou senha', value: 'trocou_senha' },
  { label: 'Definiu senha', value: 'definiu_senha' },
  { label: 'Solicitou reset', value: 'solicitou_reset' },
  { label: 'Resetou senha', value: 'resetou_senha' },
  { label: 'Reenviou convite', value: 'reenviou_convite' },
  { label: 'Acesso negado', value: 'acesso_negado' },
  { label: 'Rate limit excedido', value: 'rate_limit_excedido' },
];

const opcoesEntidade = computed(() => {
  const entidadesPresentes = Array.from(
    new Set([
      ...Object.keys(entidadesMap.value),
      ...itens.value.map((i) => i.entidade).filter(Boolean),
    ]),
  );

  return [
    { label: 'Todas as entidades', value: null },
    ...entidadesPresentes.map((entidade) => ({
      label: formatarEntidade(entidade),
      value: entidade,
    })),
  ];
});

const filters = ref({
  global: { value: null, matchMode: 'contains' },
});

const globalFilterFields = [
  'id',
  'acao',
  'entidade',
  'registro_id',
  'usuario_nome',
  'usuario.nome',
  'usuario_id',
  'ip',
  'dados_novos.acao_solicitada',
  'dados_novos.rota',
  'dados_novos.motivo',
];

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

function formatarData(valor) {
  if (!valor) return '-';
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return String(valor);
  return data.toLocaleString('pt-BR', { timeZone: TIMEZONE });
}

function formatarEntidade(entidade) {
  if (!entidade) return '-';
  const partes = String(entidade).split('\\');
  return partes[partes.length - 1] || entidade;
}

function formatarNomeCurto(nomeCompleto) {
  if (!nomeCompleto) return 'Sistema';

  const partes = String(nomeCompleto).trim().split(/\s+/);
  if (partes.length <= 1) return partes[0];

  return `${partes[0]} ${partes[partes.length - 1]}`;
}

function nomeUsuario(item) {
  const nome =
    item?.usuario_nome ??
    item?.usuario?.nome ??
    (item?.usuario_id ? `Usuário #${item.usuario_id}` : 'Sistema');

  return formatarNomeCurto(nome);
}

function nomeUsuarioCompleto(item) {
  return (
    item?.usuario_nome ??
    item?.usuario?.nome ??
    (item?.usuario_id ? `Usuário #${item.usuario_id}` : 'Sistema')
  );
}

function severidadeAcao(acao) {
  switch (String(acao).toLowerCase()) {
    case 'criou':
      return 'success';
    case 'atualizou':
      return 'info';
    case 'deletou':
      return 'danger';
    case 'restaurou':
      return 'success';
    case 'concedeu':
      return 'success';
    case 'revogou':
      return 'danger';
    case 'login':
      return 'secondary';
    case 'login_falhou':
      return 'warn';
    case 'logout':
      return 'secondary';
    case 'trocou_senha':
    case 'definiu_senha':
    case 'resetou_senha':
      return 'info';
    case 'solicitou_reset':
    case 'reenviou_convite':
      return 'secondary';
    case 'acesso_negado':
      return 'danger';
    case 'rate_limit_excedido':
      return 'warn';
    default:
      return 'contrast';
  }
}

function resumoAcessoNegado(dadosNovos) {
  const acaoSolicitada = dadosNovos?.acao_solicitada ? String(dadosNovos.acao_solicitada).trim() : '';
  const motivo = dadosNovos?.motivo ? String(dadosNovos.motivo).trim() : '';

  if (acaoSolicitada && motivo) {
    return `${acaoSolicitada} (${motivo})`;
  }
  if (acaoSolicitada) {
    return acaoSolicitada;
  }
  if (motivo) {
    return `Acesso negado (${motivo})`;
  }
  return 'Acesso negado';
}

function resumoAlteracao(item) {
  const acao = String(item?.acao ?? '').toLowerCase();

  switch (acao) {
    case 'login':
      return 'Acesso autenticado';
    case 'login_falhou':
      return item?.dados_novos?.motivo
        ? `Falha no login (${item.dados_novos.motivo})`
        : 'Falha no login';
    case 'logout':
      return 'Sessão encerrada';
    case 'trocou_senha':
      return 'Senha alterada pelo usuário';
    case 'definiu_senha':
      return 'Senha definida (primeiro acesso)';
    case 'solicitou_reset':
      return 'Solicitou recuperação de senha';
    case 'resetou_senha':
      return 'Senha redefinida via link';
    case 'reenviou_convite':
      return 'Convite reenviado';
    case 'acesso_negado':
      return resumoAcessoNegado(item?.dados_novos);
    case 'rate_limit_excedido':
      return item?.dados_novos?.acao_solicitada
        ? `Limite excedido em ${item.dados_novos.acao_solicitada}`
        : 'Limite de requisições excedido';
    case 'criou':
      return 'Novo registro';
    case 'deletou':
      return 'Registro removido';
    case 'restaurou':
      return 'Registro restaurado';
    case 'concedeu':
      return 'Permissão concedida';
    case 'revogou':
      return 'Permissão revogada';
    case 'atualizou': {
      const antigos = item?.dados_antigos ?? {};
      const novos = item?.dados_novos ?? {};
      const chaves = Array.from(new Set([...Object.keys(antigos), ...Object.keys(novos)])).filter(
        (k) => k !== 'updated_at' && k !== 'created_at',
      );

      const alterados = chaves.filter((campo) => {
        const a = antigos[campo];
        const n = novos[campo];
        return JSON.stringify(a) !== JSON.stringify(n);
      });

      if (alterados.length === 0) return 'Sem diff de campos';
      return alterados.length === 1
        ? `Campo: ${alterados[0]}`
        : `${alterados.length} campos: ${alterados.slice(0, 2).join(', ')}${alterados.length > 2 ? '…' : ''}`;
    }
    default:
      return '-';
  }
}

async function carregarEntidades() {
  try {
    const res = await entidadesApi.list();
    const mapa = {};
    (res.data ?? []).forEach((e) => {
      if (e.model) {
        mapa[e.model] = e.descricao ?? e.model;
      }
    });
    entidadesMap.value = mapa;
  } catch {
    // silencioso: o fallback de `formatarEntidade` cobre
  }
}

async function carregar() {
  loading.value = true;
  try {
    const params = {};
    if (filtroAcao.value) params.acao = filtroAcao.value;
    if (filtroEntidade.value) params.entidade = filtroEntidade.value;
    if (filtroUsuarioId.value) params.usuario_id = Number(filtroUsuarioId.value);
    if (dataInicio.value) params.data_inicio = dataInicio.value;
    if (dataFim.value) params.data_fim = dataFim.value;

    const tenantId = getTenantId();
    if (tenantId) {
      params.organizacao_id = tenantId;
    }

    const res = await auditApi.list(params);
    itens.value = res.data ?? [];
    first.value = 0;
  } catch (err) {
    toast.add({ severity: 'error', summary: 'Erro', detail: err.message, life: 4000 });
  } finally {
    loading.value = false;
  }
}

function limparFiltros() {
  filtroAcao.value = null;
  filtroEntidade.value = null;
  filtroUsuarioId.value = null;
  dataInicio.value = null;
  dataFim.value = null;
  filters.value.global.value = null;
  carregar();
}

function verDetalhe(item) {
  registroSelecionado.value = item;
  detalheVisible.value = true;
}

function onRowDblClick(event) {
  if (!event?.data) return;
  verDetalhe(event.data);
}

onMounted(async () => {
  await carregarEntidades();
  await carregar();
});
</script>

<template>
  <div class="card">
    <div class="flex flex-col gap-4 mb-5">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 class="text-2xl font-medium">Auditoria do Sistema</h2>
          <span class="text-sm text-surface-500">
            Consulta de histórico de alterações e acessos (somente leitura)
          </span>
        </div>
      </div>

      <!-- Barra de filtros em 2 linhas bem espaçadas -->
      <div class="flex flex-col gap-3 p-3.5 rounded-xl bg-surface-50 dark:bg-surface-900/40 border border-surface-200 dark:border-surface-800">
        <!-- Linha 1: Usuário, Entidade e Ação -->
        <div class="flex flex-wrap items-end gap-4">
          <div class="flex flex-col gap-1 w-32">
            <label class="text-xs font-medium text-surface-500">ID Usuário</label>
            <InputNumber
              v-model="filtroUsuarioId"
              :useGrouping="false"
              :min="1"
              placeholder="Ex: 1"
              class="w-full"
              inputClass="w-full"
              @keydown.enter="carregar"
              v-tooltip.top="'Filtrar por ID do usuário e pressionar Enter'"
            />
          </div>

          <div class="flex flex-col gap-1 w-52">
            <label class="text-xs font-medium text-surface-500">Entidade</label>
            <Select
              v-model="filtroEntidade"
              :options="opcoesEntidade"
              optionLabel="label"
              optionValue="value"
              placeholder="Todas as entidades"
              class="w-full"
              filter
              @update:modelValue="carregar"
              v-tooltip.top="'Filtrar por entidade'"
            />
          </div>

          <div class="flex flex-col gap-1 w-52">
            <label class="text-xs font-medium text-surface-500">Ação</label>
            <Select
              v-model="filtroAcao"
              :options="opcoesAcao"
              optionLabel="label"
              optionValue="value"
              placeholder="Todas as ações"
              class="w-full"
              filter
              @update:modelValue="carregar"
              v-tooltip.top="'Filtrar por tipo de ação'"
            />
          </div>
        </div>

        <!-- Linha 2: Data inicial, Data final e Ações -->
        <div class="flex flex-wrap items-end justify-between gap-3 pt-1 border-t border-surface-200/70 dark:border-surface-800/70">
          <div class="flex flex-wrap items-end gap-3">
            <div class="flex flex-col gap-1">
              <label class="text-xs font-medium text-surface-500">Data inicial (UTC-3)</label>
              <InputText
                v-model="dataInicio"
                type="date"
                class="w-44"
                @change="carregar"
              />
            </div>

            <div class="flex flex-col gap-1">
              <label class="text-xs font-medium text-surface-500">Data final (UTC-3)</label>
              <InputText
                v-model="dataFim"
                type="date"
                class="w-44"
                @change="carregar"
              />
            </div>
          </div>

          <div class="flex items-center gap-2">
            <Button
              label="Limpar"
              icon="pi pi-filter-slash"
              severity="secondary"
              outlined
              size="small"
              @click="limparFiltros"
              v-tooltip.top="'Limpar todos os filtros'"
            />

            <Button
              label="Atualizar"
              icon="pi pi-refresh"
              severity="secondary"
              outlined
              size="small"
              @click="carregar"
              :loading="loading"
              v-tooltip.top="'Recarregar dados'"
            />
          </div>
        </div>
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
      responsiveLayout="scroll"
      @row-dblclick="onRowDblClick"
      :pt="{
        bodyRow: { class: 'cursor-pointer' }
      }"
    >
      <template #paginatorstart>
        <span class="text-sm text-surface-500">
          Mostrando de
          <span class="font-semibold">{{ contadorPaginacao.inicio }}</span>
          até
          <span class="font-semibold">{{ contadorPaginacao.fim }}</span>
          de
          <span class="font-semibold">{{ contadorPaginacao.total }}</span>
          registros
        </span>
      </template>

      <template #header>
        <div class="flex justify-end">
          <InputText v-model="filters['global'].value" placeholder="Pesquisar..." class="w-full sm:w-64" />
        </div>
      </template>

      <template #empty>
        <div class="text-center py-6 text-muted-color">Nenhum registro de auditoria encontrado.</div>
      </template>

      <Column field="created_at" header="Data/Hora" sortable style="width: 12.4rem">
        <template #body="{ data }">
          <span class="truncate text-md">{{ formatarData(data.created_at) }}</span>
        </template>
      </Column>

      <Column field="usuario_nome" header="Usuário" sortable style="width: 12rem">
        <template #body="{ data }">
          <span
            v-tooltip.top="
              data.usuario_id
                ? `${nomeUsuarioCompleto(data)} (ID: ${data.usuario_id})`
                : nomeUsuarioCompleto(data)
            "
          >
            {{ nomeUsuario(data) }}
          </span>
        </template>
      </Column>

      <Column field="acao" header="Ação" sortable style="width: 8rem">
        <template #body="{ data }">
          <Tag :severity="severidadeAcao(data.acao)" :value="String(data.acao ?? '').toUpperCase()" />
        </template>
      </Column>

      <Column field="entidade" header="Entidade" sortable style="width: 8rem">
        <template #body="{ data }">
          <span v-tooltip.top="data.entidade">{{ formatarEntidade(data.entidade) }}</span>
        </template>
      </Column>

      <Column header="Resumo" style="width: 14rem">
        <template #body="{ data }">
          <span class="text-xs text-surface-600 dark:text-surface-300">{{ resumoAlteracao(data) }}</span>
        </template>
      </Column>

      <Column field="ip" header="IP" sortable style="width: 7rem">
        <template #body="{ data }">
          <span
            v-if="data.ip"
            class="block w-[7rem] max-w-[7rem] truncate font-mono text-xs"
            v-tooltip.top="data.ip"
          >
            {{ data.ip }}
          </span>
          <span v-else class="text-muted-color">-</span>
        </template>
      </Column>

      <Column header="Ver" style="width: 2rem" :exportable="false">
        <template #body="{ data }">
          <Button
            icon="pi pi-eye"
            severity="info"
            text
            rounded
            @click.stop="verDetalhe(data)"
            v-tooltip.top="'Ver Detalhes'"
          />
        </template>
      </Column>
    </DataTable>

    <AuditDetalheModal
      v-model:visible="detalheVisible"
      :registro="registroSelecionado"
    />
  </div>
</template>