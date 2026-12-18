<script setup>
import { municipiosApi } from '@/api/endpoints/municipios';
import { ocupacaoApi } from '@/api/endpoints/ocupacao';
import { pessoasApi } from '@/api/endpoints/pessoa';
import { useAuthorization } from '@/composables/useAuthorization';
import { useListasStore } from '@/stores/listas';
import { useToast } from 'primevue/usetoast';
import { computed, nextTick, ref, watch } from 'vue';

const props = defineProps({
  visible: { type: Boolean, default: false },
  pessoa: { type: Object, default: null },
  statusOptions: { type: Array, default: () => [] },
  parentescoOptions: { type: Array, default: () => [] },
});
const emit = defineEmits(['update:visible', 'salvo']);

const toast = useToast();
const { can } = useAuthorization();
const listasStore = useListasStore();

const ESTADOS_CIVIS = [
  { label: 'Solteiro', value: 'SOLTEIRO' },
  { label: 'Casado', value: 'CASADO' },
  { label: 'Divorciado', value: 'DIVORCIADO' },
  { label: 'Viúvo', value: 'VIUVO' },
  { label: 'Separado', value: 'SEPARADO' },
  { label: 'União Estável', value: 'UNIAO_ESTAVEL' },
];

const SEXOS = [
  { label: 'Masculino', value: 'M' },
  { label: 'Feminino', value: 'F' },
  { label: 'Indeterminado', value: 'I' },
];

const CORES_RACA = [
  { label: 'Branca', value: 'BRANCA' },
  { label: 'Preta', value: 'PRETA' },
  { label: 'Parda', value: 'PARDA' },
  { label: 'Amarela', value: 'AMARELA' },
  { label: 'Indígena', value: 'INDIGENA' },
  { label: 'Não declarado', value: 'NAO_DECLARADO' },
];

const form = ref({
  familia_id: null,
  parentesco_id: 14,
  status_id: null,
  is_responsavel_familiar: false,
  nome: '',
  nome_mae: '',
  sexo: 'I',
  data_nascimento: null,
  estado_civil: 'SOLTEIRO',
  escolaridade_id: null,
  ocupacao_id: null,
  naturalidade_municipio_id: null,
  naturalidade: '',
  municipio_nascimento_id: null,
  data_ingresso: null,
  tamanho_calca: '',
  tamanho_calcado: '',
  tamanho_camisa: '',
  cpf: '',
  documento: '',
  telefone_principal: '',
  telefone_secundario: '',
  observacoes: '',
  cor_raca: null,
  possui_deficiencia: false,
  tipo_deficiencia: '',
  autorizacao_terceiro: false,
  autorizacao_sair_sala: false,
  autorizacao_desacompanhado: false,
  autorizacao_imagem: false,
  autorizacao_evangelizacao: false,
  autorizacao_propria_imagem: false,
});

const errors = ref({});
const saving = ref(false);
const loading = ref(false);
const nomeInput = ref(null);

const escolaridadeOptions = ref([]);
const ocupacaoSugestoes = ref([]);
const municipioSugestoes = ref([]);

const podeDadosRestritos = ref(false);

const telefonePrincipal = computed({
  get: () => form.value.telefone_principal,
  set: (v) => { form.value.telefone_principal = formatarTelefone(v); },
});

const telefoneSecundario = computed({
  get: () => form.value.telefone_secundario,
  set: (v) => { form.value.telefone_secundario = formatarTelefone(v); },
});

function formatarTelefone(valor) {
  const digitos = String(valor ?? '').replace(/\D/g, '').slice(0, 11);

  if (digitos.length === 0) return '';
  if (digitos.length <= 2) return `(${digitos}`;
  if (digitos.length <= 6) return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
  if (digitos.length <= 10) return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;

  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
}

function limparErroCampo(campo) {
  if (errors.value?.[campo]) {
    const copia = { ...errors.value };
    delete copia[campo];
    errors.value = copia;
  }
}

function formNovo(familiaId = null) {
  return {
    familia_id: familiaId,
    parentesco_id: 14,
    status_id: props.statusOptions.find((s) => s.label === 'Ativa')?.value ?? null,
    is_responsavel_familiar: false,
    nome: '',
    nome_mae: '',
    sexo: 'I',
    data_nascimento: null,
    estado_civil: 'SOLTEIRO',
    escolaridade_id: null,
    ocupacao_id: null,
    naturalidade_municipio_id: null,
    naturalidade: '',
    municipio_nascimento_id: null,
    data_ingresso: null,
    tamanho_calca: '',
    tamanho_calcado: '',
    tamanho_camisa: '',
    cpf: '',
    documento: '',
    telefone_principal: '',
    telefone_secundario: '',
    observacoes: '',
    cor_raca: null,
    possui_deficiencia: false,
    tipo_deficiencia: '',
    autorizacao_terceiro: false,
    autorizacao_sair_sala: false,
    autorizacao_desacompanhado: false,
    autorizacao_imagem: false,
    autorizacao_evangelizacao: false,
    autorizacao_propria_imagem: false,
  };
}

async function carregarPessoa(id) {
  loading.value = true;
  try {
    const res = await pessoasApi.get(id);
    const p = res.data ?? {};

    form.value = {
      familia_id: p.familia_id ?? null,
      parentesco_id: p.parentesco?.id ?? 14,
      status_id: p.status?.id ?? null,
      is_responsavel_familiar: p.is_responsavel_familiar === 'SIM',
      nome: p.nome ?? '',
      nome_mae: p.nome_mae ?? '',
      sexo: p.sexo ?? 'I',
      data_nascimento: p.data_nascimento ?? null,
      estado_civil: p.estado_civil ?? 'SOLTEIRO',
      escolaridade_id: p.escolaridade?.id ?? null,
      ocupacao_id: p.ocupacao
        ? { label: `${p.ocupacao.descricao}`, value: p.ocupacao.id }
        : null,
      naturalidade_municipio_id: p.naturalidade_municipio
        ? { label: `${p.naturalidade_municipio.nome} (${p.naturalidade_municipio.uf})`, value: p.naturalidade_municipio.id }
        : null,
      naturalidade: p.naturalidade ?? '',
      municipio_nascimento_id: p.municipio_nascimento
        ? { label: `${p.municipio_nascimento.nome} (${p.municipio_nascimento.uf})`, value: p.municipio_nascimento.id }
        : null,
      data_ingresso: p.data_ingresso ?? null,
      tamanho_calca: p.tamanho_calca ?? '',
      tamanho_calcado: p.tamanho_calcado ?? '',
      tamanho_camisa: p.tamanho_camisa ?? '',
      cpf: p.cpf ?? '',
      documento: p.documento ?? '',
      telefone_principal: p.telefone_principal ?? '',
      telefone_secundario: p.telefone_secundario ?? '',
      observacoes: p.observacoes ?? '',
      cor_raca: p.cor_raca ?? null,
      possui_deficiencia: p.possui_deficiencia === 'SIM',
      tipo_deficiencia: p.tipo_deficiencia ?? '',
      autorizacao_terceiro: p.autorizacao_terceiro === 'SIM',
      autorizacao_sair_sala: p.autorizacao_sair_sala === 'SIM',
      autorizacao_desacompanhado: p.autorizacao_desacompanhado === 'SIM',
      autorizacao_imagem: p.autorizacao_imagem === 'SIM',
      autorizacao_evangelizacao: p.autorizacao_evangelizacao === 'SIM',
      autorizacao_propria_imagem: p.autorizacao_propria_imagem === 'SIM',
    };
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: 'Erro ao carregar pessoa',
      detail: err.message,
      life: 4000,
    });
  } finally {
    loading.value = false;
  }
}

async function buscarOcupacoes(event) {
  try {
    const res = await ocupacaoApi.list({ q: event.query });
    ocupacaoSugestoes.value = (res.data ?? []).map((o) => ({
      label: `${o.codigo} - ${o.descricao}`,
      value: o.id,
    }));
  } catch {
    ocupacaoSugestoes.value = [];
  }
}

async function buscarMunicipios(event) {
  try {
    const res = await municipiosApi.list({ q: event.query });
    municipioSugestoes.value = (res.data ?? []).map((m) => ({
      label: `${m.nome} (${m.uf})`,
      value: m.id,
    }));
  } catch {
    municipioSugestoes.value = [];
  }
}

watch(
  () => props.visible,
  async (v) => {
    if (v) {
      errors.value = {};
      podeDadosRestritos.value = can('fam-pessoa.dadosrestritos.update');

      try {
        escolaridadeOptions.value = await listasStore.carregarEscolaridade();
      } catch (err) {
        toast.add({
          severity: 'error',
          summary: 'Erro ao carregar listas',
          detail: err.message,
          life: 4000,
        });
      }

      if (props.pessoa?.id) {
        await carregarPessoa(props.pessoa.id);
      } else {
        form.value = formNovo(props.pessoa?.familia_id ?? null);
      }

      await nextTick();
      nomeInput.value?.$el?.focus?.();
    }
  },
);

function close() {
  if (saving.value) return;
  emit('update:visible', false);
}

function extrairId(valor) {
  if (valor && typeof valor === 'object') {
    return valor.value ?? null;
  }
  return valor ?? null;
}

async function salvar() {
  if (saving.value) return;
  saving.value = true;
  errors.value = {};
  try {
    const ocupacaoId = extrairId(form.value.ocupacao_id);
    const naturalidadeMunicipioId = extrairId(form.value.naturalidade_municipio_id);
    const municipioNascimentoId = extrairId(form.value.municipio_nascimento_id);

    const payload = {
      familia_id: form.value.familia_id,
      parentesco_id: form.value.parentesco_id,
      status_id: form.value.status_id,
      is_responsavel_familiar: form.value.is_responsavel_familiar ? 'SIM' : 'NAO',
      nome: String(form.value.nome ?? '').trim(),
      sexo: form.value.sexo,
      data_nascimento: form.value.data_nascimento,
      estado_civil: form.value.estado_civil,
      data_ingresso: form.value.data_ingresso || null,
      possui_deficiencia: form.value.possui_deficiencia ? 'SIM' : 'NAO',
      escolaridade_id: form.value.escolaridade_id,
    };

    if (podeDadosRestritos.value) {
      Object.assign(payload, {
        nome_mae: form.value.nome_mae || null,
        ocupacao_id: ocupacaoId,
        naturalidade_municipio_id: naturalidadeMunicipioId,
        naturalidade: form.value.naturalidade || null,
        municipio_nascimento_id: municipioNascimentoId,
        tamanho_calca: form.value.tamanho_calca || null,
        tamanho_calcado: form.value.tamanho_calcado || null,
        tamanho_camisa: form.value.tamanho_camisa || null,
        cpf: form.value.cpf || null,
        documento: form.value.documento || null,
        telefone_principal: form.value.telefone_principal || null,
        telefone_secundario: form.value.telefone_secundario || null,
        observacoes: form.value.observacoes || null,
        cor_raca: form.value.cor_raca,
        tipo_deficiencia: form.value.tipo_deficiencia || null,
        autorizacao_terceiro: form.value.autorizacao_terceiro ? 'SIM' : 'NAO',
        autorizacao_sair_sala: form.value.autorizacao_sair_sala ? 'SIM' : 'NAO',
        autorizacao_desacompanhado: form.value.autorizacao_desacompanhado ? 'SIM' : 'NAO',
        autorizacao_imagem: form.value.autorizacao_imagem ? 'SIM' : 'NAO',
        autorizacao_evangelizacao: form.value.autorizacao_evangelizacao ? 'SIM' : 'NAO',
        autorizacao_propria_imagem: form.value.autorizacao_propria_imagem ? 'SIM' : 'NAO',
      });
    }

    if (props.pessoa?.id) {
      await pessoasApi.update(props.pessoa.id, payload);
      toast.add({ severity: 'success', summary: 'Atualizado', detail: 'Pessoa atualizada com sucesso.', life: 3000 });
    } else {
      await pessoasApi.create(payload);
      toast.add({ severity: 'success', summary: 'Criado', detail: 'Pessoa criada com sucesso.', life: 3000 });
    }
    emit('salvo');
  } catch (err) {
    errors.value = err.errors || {};
    if (err.status === 422) {
      toast.add({ severity: 'warn', summary: 'Verifique os campos', detail: err.message, life: 4000 });
    } else {
      toast.add({ severity: 'error', summary: 'Erro', detail: err.message, life: 4000 });
    }
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <Dialog
    :visible="visible"
    @update:visible="(val) => { if (!saving) emit('update:visible', val); }"
    :header="pessoa?.id ? 'Editar Pessoa' : 'Nova Pessoa'"
    :modal="true"
    :closable="!saving"
    :closeOnEscape="!saving"
    :style="{ width: '900px' }"
    :pt="{ content: { style: 'min-height: 400px' } }"
    @hide="close"
  >
    <div v-if="loading" class="flex justify-center items-center" style="min-height: 400px">
      <i class="pi pi-spinner pi-spin text-2xl text-surface-400" />
    </div>

    <form v-else class="flex flex-col gap-4" @submit.prevent="salvar">
      <div class="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div class="sm:col-span-2">
          <label for="nome" class="block text-sm font-medium mb-2">Nome Completo *</label>
          <InputText
            ref="nomeInput"
            id="nome"
            v-model="form.nome"
            placeholder="Nome completo"
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.nome"
            maxlength="100"
            @input="limparErroCampo('nome')"
          />
          <small v-if="errors.nome" class="text-red-500 block mt-1">{{ errors.nome.join(' ') }}</small>
        </div>

        <div>
          <label for="status_id" class="block text-sm font-medium mb-2">Status *</label>
          <Select
            id="status_id"
            v-model="form.status_id"
            :options="statusOptions"
            optionLabel="label"
            optionValue="value"
            placeholder="Status"
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.status_id"
            @change="limparErroCampo('status_id')"
          />
          <small v-if="errors.status_id" class="text-red-500 block mt-1">{{ errors.status_id.join(' ') }}</small>
        </div>

        <div>
          <label for="parentesco_id" class="block text-sm font-medium mb-2">Parentesco *</label>
          <Select
            id="parentesco_id"
            v-model="form.parentesco_id"
            :options="parentescoOptions"
            optionLabel="label"
            optionValue="value"
            placeholder="Parentesco"
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.parentesco_id"
            @change="limparErroCampo('parentesco_id')"
          />
          <small v-if="errors.parentesco_id" class="text-red-500 block mt-1">{{ errors.parentesco_id.join(' ') }}</small>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div>
          <label for="sexo" class="block text-sm font-medium mb-2">Sexo *</label>
          <Select
            id="sexo"
            v-model="form.sexo"
            :options="SEXOS"
            optionLabel="label"
            optionValue="value"
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.sexo"
            @change="limparErroCampo('sexo')"
          />
          <small v-if="errors.sexo" class="text-red-500 block mt-1">{{ errors.sexo.join(' ') }}</small>
        </div>

        <div>
          <label for="data_nascimento" class="block text-sm font-medium mb-2">Data de Nascimento *</label>
          <InputText
            id="data_nascimento"
            v-model="form.data_nascimento"
            type="date"
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.data_nascimento"
            @input="limparErroCampo('data_nascimento')"
          />
          <small v-if="errors.data_nascimento" class="text-red-500 block mt-1">{{ errors.data_nascimento.join(' ') }}</small>
        </div>

        <div>
          <label for="estado_civil" class="block text-sm font-medium mb-2">Estado Civil *</label>
          <Select
            id="estado_civil"
            v-model="form.estado_civil"
            :options="ESTADOS_CIVIS"
            optionLabel="label"
            optionValue="value"
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.estado_civil"
            @change="limparErroCampo('estado_civil')"
          />
          <small v-if="errors.estado_civil" class="text-red-500 block mt-1">{{ errors.estado_civil.join(' ') }}</small>
        </div>

        <div>
          <label for="data_ingresso" class="block text-sm font-medium mb-2">Data de Ingresso</label>
          <InputText
            id="data_ingresso"
            v-model="form.data_ingresso"
            type="date"
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.data_ingresso"
            @input="limparErroCampo('data_ingresso')"
          />
          <small v-if="errors.data_ingresso" class="text-red-500 block mt-1">{{ errors.data_ingresso.join(' ') }}</small>
        </div>
      </div>

      <div class="flex items-center gap-3">
        <ToggleSwitch
          v-model="form.is_responsavel_familiar"
          id="is_responsavel_familiar"
          :disabled="saving"
        />
        <label for="is_responsavel_familiar" class="font-medium cursor-pointer">Responsável Familiar (RF)</label>
      </div>
      <small v-if="errors.is_responsavel_familiar" class="text-red-500 block">{{ errors.is_responsavel_familiar.join(' ') }}</small>

      <div class="border-t pt-4">
        <div class="flex items-center gap-2 mb-3">
          <i class="pi pi-lock text-sm text-surface-500" />
          <span class="text-sm font-medium text-surface-700 dark:text-surface-200">
            Dados restritos (LGPD)
          </span>
          <span v-if="!podeDadosRestritos" class="text-xs text-surface-400">
            — sem autorização para ver/editar
          </span>
        </div>

        <div class="flex flex-col gap-4">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label for="escolaridade_id" class="block text-sm font-medium mb-2">Escolaridade</label>
              <Select
                id="escolaridade_id"
                v-model="form.escolaridade_id"
                :options="escolaridadeOptions"
                optionLabel="label"
                optionValue="value"
                placeholder="Escolaridade"
                showClear
                class="w-full"
                :disabled="saving || !podeDadosRestritos"
                :invalid="!!errors.escolaridade_id"
                @change="limparErroCampo('escolaridade_id')"
              />
              <small v-if="errors.escolaridade_id" class="text-red-500 block mt-1">{{ errors.escolaridade_id.join(' ') }}</small>
            </div>

            <div>
              <label for="ocupacao_id" class="block text-sm font-medium mb-2">Ocupação (CBO)</label>
              <AutoComplete
                id="ocupacao_id"
                v-model="form.ocupacao_id"
                :suggestions="ocupacaoSugestoes"
                optionLabel="label"
                @complete="buscarOcupacoes"
                placeholder="Digite para buscar..."
                showClear
                fluid
                inputClass="w-full"                
                class="w-full"
                :pt="{ root: { class: 'w-full' }, input: { class: 'w-full' } }"
                :disabled="saving || !podeDadosRestritos"
                :invalid="!!errors.ocupacao_id"
                @input="limparErroCampo('ocupacao_id')"
              />
              <small v-if="errors.ocupacao_id" class="text-red-500 block mt-1">{{ errors.ocupacao_id.join(' ') }}</small>
            </div>

            <div>
              <label for="naturalidade" class="block text-sm font-medium mb-2">Naturalidade</label>
              <InputText
                id="naturalidade"
                v-model="form.naturalidade"
                class="w-full"
                :disabled="saving || !podeDadosRestritos"
                :invalid="!!errors.naturalidade"
                maxlength="100"
                @input="limparErroCampo('naturalidade')"
              />
              <small v-if="errors.naturalidade" class="text-red-500 block mt-1">{{ errors.naturalidade.join(' ') }}</small>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label for="naturalidade_municipio_id" class="block text-sm font-medium mb-2">Município de Naturalidade</label>
              <AutoComplete
                id="naturalidade_municipio_id"
                v-model="form.naturalidade_municipio_id"
                :suggestions="municipioSugestoes"
                optionLabel="label"
                @complete="buscarMunicipios"
                placeholder="Digite para buscar..."
                showClear
                fluid
                inputClass="w-full"
                class="w-full"
                :pt="{ root: { class: 'w-full' }, input: { class: 'w-full' } }"
                :disabled="saving || !podeDadosRestritos"
                :invalid="!!errors.naturalidade_municipio_id"
                @input="limparErroCampo('naturalidade_municipio_id')"
              />
              <small v-if="errors.naturalidade_municipio_id" class="text-red-500 block mt-1">{{ errors.naturalidade_municipio_id.join(' ') }}</small>
            </div>

            <div>
              <label for="municipio_nascimento_id" class="block text-sm font-medium mb-2">Município de Nascimento</label>
              <AutoComplete
                id="municipio_nascimento_id"
                v-model="form.municipio_nascimento_id"
                :suggestions="municipioSugestoes"
                optionLabel="label"
                @complete="buscarMunicipios"
                placeholder="Digite para buscar..."
                showClear
                fluid
                inputClass="w-full"
                class="w-full"
                :pt="{ root: { class: 'w-full' }, input: { class: 'w-full' } }"
                :disabled="saving || !podeDadosRestritos"
                :invalid="!!errors.municipio_nascimento_id"
                @input="limparErroCampo('municipio_nascimento_id')"
              />
              <small v-if="errors.municipio_nascimento_id" class="text-red-500 block mt-1">{{ errors.municipio_nascimento_id.join(' ') }}</small>
            </div>

            <div>
              <label for="nome_mae" class="block text-sm font-medium mb-2">Nome da Mãe</label>
              <InputText
                id="nome_mae"
                v-model="form.nome_mae"
                class="w-full"
                :disabled="saving || !podeDadosRestritos"
                :invalid="!!errors.nome_mae"
                maxlength="100"
                @input="limparErroCampo('nome_mae')"
              />
              <small v-if="errors.nome_mae" class="text-red-500 block mt-1">{{ errors.nome_mae.join(' ') }}</small>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label for="cpf" class="block text-sm font-medium mb-2">CPF</label>
              <InputText
                id="cpf"
                v-model="form.cpf"
                class="w-full"
                :disabled="saving || !podeDadosRestritos"
                :invalid="!!errors.cpf"
                maxlength="14"
                @input="limparErroCampo('cpf')"
              />
              <small v-if="errors.cpf" class="text-red-500 block mt-1">{{ errors.cpf.join(' ') }}</small>
            </div>

            <div>
              <label for="documento" class="block text-sm font-medium mb-2">Documento (RG)</label>
              <InputText
                id="documento"
                v-model="form.documento"
                class="w-full"
                :disabled="saving || !podeDadosRestritos"
                :invalid="!!errors.documento"
                maxlength="20"
                @input="limparErroCampo('documento')"
              />
              <small v-if="errors.documento" class="text-red-500 block mt-1">{{ errors.documento.join(' ') }}</small>
            </div>

            <div>
              <label for="cor_raca" class="block text-sm font-medium mb-2">Cor/Raça</label>
              <Select
                id="cor_raca"
                v-model="form.cor_raca"
                :options="CORES_RACA"
                optionLabel="label"
                optionValue="value"
                placeholder="Cor/Raça"
                showClear
                class="w-full"
                :disabled="saving || !podeDadosRestritos"
                :invalid="!!errors.cor_raca"
                @change="limparErroCampo('cor_raca')"
              />
              <small v-if="errors.cor_raca" class="text-red-500 block mt-1">{{ errors.cor_raca.join(' ') }}</small>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="telefone_principal" class="block text-sm font-medium mb-2">Telefone Principal</label>
              <InputText
                id="telefone_principal"
                v-model="form.telefone_principal"
                class="w-full"
                :disabled="saving || !podeDadosRestritos"
                :invalid="!!errors.telefone_principal"
                maxlength="15"
                @input.capture="(e) => { e.target.value = formatarTelefone(e.target.value); }"
                @input="limparErroCampo('telefone_principal')"  
              />
              <small v-if="errors.telefone_principal" class="text-red-500 block mt-1">{{ errors.telefone_principal.join(' ') }}</small>
            </div>

            <div>
              <label for="telefone_secundario" class="block text-sm font-medium mb-2">Telefone Secundário</label>
              <InputText
                id="telefone_secundario"
                v-model="form.telefone_secundario"
                class="w-full"
                :disabled="saving || !podeDadosRestritos"
                :invalid="!!errors.telefone_secundario"
                maxlength="15"
                @input.capture="(e) => { e.target.value = formatarTelefone(e.target.value); }"
                @input="limparErroCampo('telefone_secundario')"
              />
              <small v-if="errors.telefone_secundario" class="text-red-500 block mt-1">{{ errors.telefone_secundario.join(' ') }}</small>
            </div>            
          </div>

          <div class="flex items-center gap-3">
            <ToggleSwitch
              v-model="form.possui_deficiencia"
              id="possui_deficiencia"
              :disabled="saving || !podeDadosRestritos"
            />
            <label for="possui_deficiencia" class="font-medium cursor-pointer">Possui deficiência</label>
          </div>
          <small v-if="errors.possui_deficiencia" class="text-red-500 block">{{ errors.possui_deficiencia.join(' ') }}</small>

          <div v-if="form.possui_deficiencia">
            <label for="tipo_deficiencia" class="block text-sm font-medium mb-2">Tipo de Deficiência</label>
            <InputText
              id="tipo_deficiencia"
              v-model="form.tipo_deficiencia"
              class="w-full"
              :disabled="saving || !podeDadosRestritos"
              :invalid="!!errors.tipo_deficiencia"
              maxlength="100"
              @input="limparErroCampo('tipo_deficiencia')"
            />
            <small v-if="errors.tipo_deficiencia" class="text-red-500 block mt-1">{{ errors.tipo_deficiencia.join(' ') }}</small>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label for="tamanho_calca" class="block text-sm font-medium mb-2">Tamanho Calça</label>
              <InputText
                id="tamanho_calca"
                v-model="form.tamanho_calca"
                class="w-full"
                :disabled="saving || !podeDadosRestritos"
                :invalid="!!errors.tamanho_calca"
                maxlength="3"
                @input="limparErroCampo('tamanho_calca')"
              />
              <small v-if="errors.tamanho_calca" class="text-red-500 block mt-1">{{ errors.tamanho_calca.join(' ') }}</small>
            </div>

            <div>
              <label for="tamanho_calcado" class="block text-sm font-medium mb-2">Tamanho Calçado</label>
              <InputText
                id="tamanho_calcado"
                v-model="form.tamanho_calcado"
                class="w-full"
                :disabled="saving || !podeDadosRestritos"
                :invalid="!!errors.tamanho_calcado"
                maxlength="3"
                @input="limparErroCampo('tamanho_calcado')"
              />
              <small v-if="errors.tamanho_calcado" class="text-red-500 block mt-1">{{ errors.tamanho_calcado.join(' ') }}</small>
            </div>

            <div>
              <label for="tamanho_camisa" class="block text-sm font-medium mb-2">Tamanho Camisa</label>
              <InputText
                id="tamanho_camisa"
                v-model="form.tamanho_camisa"
                class="w-full"
                :disabled="saving || !podeDadosRestritos"
                :invalid="!!errors.tamanho_camisa"
                maxlength="3"
                @input="limparErroCampo('tamanho_camisa')"
              />
              <small v-if="errors.tamanho_camisa" class="text-red-500 block mt-1">{{ errors.tamanho_camisa.join(' ') }}</small>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="flex items-center gap-3">
              <ToggleSwitch
                v-model="form.autorizacao_terceiro"
                id="autorizacao_terceiro"
                :disabled="saving || !podeDadosRestritos"
              />
              <label for="autorizacao_terceiro" class="cursor-pointer text-sm">Autorização com terceiro</label>
            </div>

            <div class="flex items-center gap-3">
              <ToggleSwitch
                v-model="form.autorizacao_sair_sala"
                id="autorizacao_sair_sala"
                :disabled="saving || !podeDadosRestritos"
              />
              <label for="autorizacao_sair_sala" class="cursor-pointer text-sm">Autorização sair da sala (menor 12)</label>
            </div>

            <div class="flex items-center gap-3">
              <ToggleSwitch
                v-model="form.autorizacao_desacompanhado"
                id="autorizacao_desacompanhado"
                :disabled="saving || !podeDadosRestritos"
              />
              <label for="autorizacao_desacompanhado" class="cursor-pointer text-sm">Autorização desacompanhado (maior 12)</label>
            </div>

            <div class="flex items-center gap-3">
              <ToggleSwitch
                v-model="form.autorizacao_imagem"
                id="autorizacao_imagem"
                :disabled="saving || !podeDadosRestritos"
              />
              <label for="autorizacao_imagem" class="cursor-pointer text-sm">Autorização uso de imagem (menor)</label>
            </div>

            <div class="flex items-center gap-3">
              <ToggleSwitch
                v-model="form.autorizacao_evangelizacao"
                id="autorizacao_evangelizacao"
                :disabled="saving || !podeDadosRestritos"
              />
              <label for="autorizacao_evangelizacao" class="cursor-pointer text-sm">Autorização evangelização</label>
            </div>

            <div class="flex items-center gap-3">
              <ToggleSwitch
                v-model="form.autorizacao_propria_imagem"
                id="autorizacao_propria_imagem"
                :disabled="saving || !podeDadosRestritos"
              />
              <label for="autorizacao_propria_imagem" class="cursor-pointer text-sm">Autorização própria imagem</label>
            </div>
          </div>

          <div>
            <label for="observacoes" class="block text-sm font-medium mb-2">Observações</label>
            <Textarea
              id="observacoes"
              v-model="form.observacoes"
              rows="2"
              autoResize
              class="w-full"
              :disabled="saving || !podeDadosRestritos"
              :invalid="!!errors.observacoes"
              @input="limparErroCampo('observacoes')"
            />
            <small v-if="errors.observacoes" class="text-red-500 block mt-1">{{ errors.observacoes.join(' ') }}</small>
          </div>
        </div>
      </div>
    </form>

    <template #footer>
      <Button label="Cancelar" severity="secondary" text @click="close" :disabled="saving" />
      <Button label="Salvar" icon="pi pi-check" @click="salvar" :loading="saving" />
    </template>
  </Dialog>
</template>