<script setup>
import { familiasApi } from '@/api/endpoints/familia';
import { familiaStatusApi } from '@/api/endpoints/familiaStatus';
import { familiaTipoApi } from '@/api/endpoints/familiaTipo';
import { familiaVinculoComunidadeApi } from '@/api/endpoints/familiaVinculoComunidade';
import { motivoDesligamentoApi } from '@/api/endpoints/motivoDesligamento';
import { useAuthorization } from '@/composables/useAuthorization';
import { useToast } from 'primevue/usetoast';
import { nextTick, ref, watch } from 'vue';

const props = defineProps({
  visible: { type: Boolean, default: false },
  familia: { type: Object, default: null },
});
const emit = defineEmits(['update:visible', 'salvo']);

const toast = useToast();
const { can } = useAuthorization();

const NIVEIS_VULNERABILIDADE = [
  { label: 'Habitual', value: 'HABITUAL' },
  { label: 'Baixa', value: 'BAIXA' },
  { label: 'Média', value: 'MEDIA' },
  { label: 'Alta', value: 'ALTA' },
];

const form = ref({
  nome_familia: '',
  status_id: null,
  motivo_desligamento_id: null,
  data_desligamento: null,
  tipo_familia_id: null,
  vinculo_id: null,
  nivel_vulnerabilidade: 'HABITUAL',
  observacoes_vulnerabilidade: '',
  endereco: '',
  bairro: '',
  cep: '',
  cidade: '',
  uf: '',
  municipio_id: null,
  ponto_referencia: '',
  latitude: null,
  longitude: null,
  observacoes: '',
  data_ingresso: null,
  derivacao_automatica: true,
});

const errors = ref({});
const saving = ref(false);
const loading = ref(false);
const nomeInput = ref(null);

const statusOptions = ref([]);
const tipoOptions = ref([]);
const vinculoOptions = ref([]);
const motivoOptions = ref([]);

const podeDadosRestritos = ref(false);

const UFS = [
  'AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
  'MG', 'MS', 'MT', 'PA', 'PB', 'PE', 'PI', 'PR', 'RJ', 'RN',
  'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO',
];

function limparErroCampo(campo) {
  if (errors.value?.[campo]) {
    const copia = { ...errors.value };
    delete copia[campo];
    errors.value = copia;
  }
}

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

async function carregarFamilia(id) {
  loading.value = true;
  try {
    const res = await familiasApi.get(id);
    const f = res.data ?? {};

    form.value = {
      nome_familia: f.nome_familia ?? '',
      status_id: f.status?.id ?? null,
      motivo_desligamento_id: f.motivo_desligamento?.id ?? null,
      data_desligamento: f.data_desligamento ?? null,
      tipo_familia_id: f.tipo_familia?.id ?? null,
      vinculo_id: f.vinculo?.id ?? null,
      nivel_vulnerabilidade: f.nivel_vulnerabilidade ?? 'HABITUAL',
      observacoes_vulnerabilidade: f.observacoes_vulnerabilidade ?? '',
      endereco: f.endereco ?? '',
      bairro: f.bairro ?? '',
      cep: f.cep ?? '',
      cidade: f.cidade ?? '',
      uf: f.uf ?? '',
      municipio_id: f.municipio_id ?? null,
      ponto_referencia: f.ponto_referencia ?? '',
      latitude: f.latitude ?? null,
      longitude: f.longitude ?? null,
      observacoes: f.observacoes ?? '',
      data_ingresso: f.data_ingresso ?? null,
      derivacao_automatica: f.derivacao_automatica !== 'NÃO',
    };
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: 'Erro ao carregar família',
      detail: err.message,
      life: 4000,
    });
  } finally {
    loading.value = false;
  }
}

watch(
  () => props.visible,
  async (v) => {
    if (v) {
      errors.value = {};
      await carregarOpcoes();
      podeDadosRestritos.value = can('fam.dadosrestritos.update');

      if (props.familia?.id) {
        await carregarFamilia(props.familia.id);
      } else {
        form.value = {
          nome_familia: '',
          status_id: statusOptions.value.find((s) => s.label === 'Ativa')?.value ?? null,
          motivo_desligamento_id: null,
          data_desligamento: null,
          tipo_familia_id: null,
          vinculo_id: null,
          nivel_vulnerabilidade: 'HABITUAL',
          observacoes_vulnerabilidade: '',
          endereco: '',
          bairro: '',
          cep: '',
          cidade: '',
          uf: '',
          municipio_id: null,
          ponto_referencia: '',
          latitude: null,
          longitude: null,
          observacoes: '',
          data_ingresso: null,
          derivacao_automatica: true,
        };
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

function statusSelecionadoEhDesligada() {
  const status = statusOptions.value.find((s) => s.value === form.value.status_id);
  return status?.label?.toLowerCase() === 'desligada';
}

async function salvar() {
  if (saving.value) return;
  saving.value = true;
  errors.value = {};
  try {
    const payload = {
      nome_familia: String(form.value.nome_familia ?? '').trim(),
      status_id: form.value.status_id,
      tipo_familia_id: form.value.tipo_familia_id,
      vinculo_id: form.value.vinculo_id,
      motivo_desligamento_id: form.value.motivo_desligamento_id,
      data_desligamento: form.value.data_desligamento || null,
      nivel_vulnerabilidade: form.value.nivel_vulnerabilidade,
      data_ingresso: form.value.data_ingresso || null,
      derivacao_automatica: form.value.derivacao_automatica ? 'SIM' : 'NAO',
    };

    if (podeDadosRestritos.value) {
      Object.assign(payload, {
        observacoes_vulnerabilidade: form.value.observacoes_vulnerabilidade || null,
        endereco: form.value.endereco || null,
        bairro: form.value.bairro || null,
        cep: form.value.cep || null,
        cidade: form.value.cidade || null,
        uf: form.value.uf || null,
        municipio_id: form.value.municipio_id,
        ponto_referencia: form.value.ponto_referencia || null,
        latitude: form.value.latitude,
        longitude: form.value.longitude,
        observacoes: form.value.observacoes || null,
      });
    }

    if (props.familia?.id) {
      await familiasApi.update(props.familia.id, payload);
      toast.add({ severity: 'success', summary: 'Atualizado', detail: 'Família atualizada com sucesso.', life: 3000 });
    } else {
      await familiasApi.create(payload);
      toast.add({ severity: 'success', summary: 'Criado', detail: 'Família criada com sucesso.', life: 3000 });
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
    :header="familia?.id ? 'Editar Família' : 'Nova Família'"
    :modal="true"
    :closable="!saving"
    :closeOnEscape="!saving"
    :style="{ width: '820px' }"
    @hide="close"
  >
    <div v-if="loading" class="flex justify-center py-8">
      <i class="pi pi-spinner pi-spin text-2xl text-surface-400" />
    </div>

    <form v-else class="flex flex-col gap-4" @submit.prevent="salvar">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="sm:col-span-2">
          <label for="nome_familia" class="block text-sm font-medium mb-2">Nome da Família *</label>
          <InputText
            ref="nomeInput"
            id="nome_familia"
            v-model="form.nome_familia"
            placeholder="Ex: Família Silva"
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.nome_familia"
            maxlength="100"
            @input="limparErroCampo('nome_familia')"
          />
          <small v-if="errors.nome_familia" class="text-red-500 block mt-1">{{ errors.nome_familia.join(' ') }}</small>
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
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label for="tipo_familia_id" class="block text-sm font-medium mb-2">Tipo de Família</label>
          <Select
            id="tipo_familia_id"
            v-model="form.tipo_familia_id"
            :options="tipoOptions"
            optionLabel="label"
            optionValue="value"
            placeholder="Tipo"
            showClear
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.tipo_familia_id"
            @change="limparErroCampo('tipo_familia_id')"
          />
          <small v-if="errors.tipo_familia_id" class="text-red-500 block mt-1">{{ errors.tipo_familia_id.join(' ') }}</small>
        </div>

        <div>
          <label for="vinculo_id" class="block text-sm font-medium mb-2">Vínculo com a Comunidade</label>
          <Select
            id="vinculo_id"
            v-model="form.vinculo_id"
            :options="vinculoOptions"
            optionLabel="label"
            optionValue="value"
            placeholder="Vínculo"
            showClear
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.vinculo_id"
            @change="limparErroCampo('vinculo_id')"
          />
          <small v-if="errors.vinculo_id" class="text-red-500 block mt-1">{{ errors.vinculo_id.join(' ') }}</small>
        </div>

        <div>
          <label for="nivel_vulnerabilidade" class="block text-sm font-medium mb-2">Nível de Vulnerabilidade *</label>
          <Select
            id="nivel_vulnerabilidade"
            v-model="form.nivel_vulnerabilidade"
            :options="NIVEIS_VULNERABILIDADE"
            optionLabel="label"
            optionValue="value"
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.nivel_vulnerabilidade"
            @change="limparErroCampo('nivel_vulnerabilidade')"
          />
          <small v-if="errors.nivel_vulnerabilidade" class="text-red-500 block mt-1">{{ errors.nivel_vulnerabilidade.join(' ') }}</small>
        </div>
      </div>

      <div v-if="statusSelecionadoEhDesligada()" class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label for="motivo_desligamento_id" class="block text-sm font-medium mb-2">Motivo de Desligamento</label>
          <Select
            id="motivo_desligamento_id"
            v-model="form.motivo_desligamento_id"
            :options="motivoOptions"
            optionLabel="label"
            optionValue="value"
            placeholder="Motivo"
            showClear
            class="w-full"
            :disabled="saving"
            @change="limparErroCampo('motivo_desligamento_id')"
          />
          <small v-if="errors.motivo_desligamento_id" class="text-red-500 block mt-1">{{ errors.motivo_desligamento_id.join(' ') }}</small>
        </div>

        <div>
          <label for="data_desligamento" class="block text-sm font-medium mb-2">Data de Desligamento</label>
          <InputText
            id="data_desligamento"
            v-model="form.data_desligamento"
            type="date"
            class="w-full"
            :disabled="saving"
            @input="limparErroCampo('data_desligamento')"
          />
          <small v-if="errors.data_desligamento" class="text-red-500 block mt-1">{{ errors.data_desligamento.join(' ') }}</small>
        </div>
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

      <!-- Dados restritos (LGPD) -->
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
          <div>
            <label for="observacoes_vulnerabilidade" class="block text-sm font-medium mb-2">Observações de Vulnerabilidade</label>
            <Textarea
              id="observacoes_vulnerabilidade"
              v-model="form.observacoes_vulnerabilidade"
              rows="2"
              autoResize
              class="w-full"
              :disabled="saving || !podeDadosRestritos"
            />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div class="sm:col-span-3">
              <label for="endereco" class="block text-sm font-medium mb-2">Endereço</label>
              <InputText
                id="endereco"
                v-model="form.endereco"
                placeholder="Rua, número, quadra, lote"
                class="w-full"
                :disabled="saving || !podeDadosRestritos"
                maxlength="100"
              />
            </div>

            <div>
              <label for="cep" class="block text-sm font-medium mb-2">CEP</label>
              <InputText
                id="cep"
                v-model="form.cep"
                placeholder="00000-000"
                class="w-full"
                :disabled="saving || !podeDadosRestritos"
                maxlength="9"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label for="bairro" class="block text-sm font-medium mb-2">Bairro</label>
              <InputText
                id="bairro"
                v-model="form.bairro"
                class="w-full"
                :disabled="saving || !podeDadosRestritos"
                maxlength="50"
              />
            </div>

            <div>
              <label for="cidade" class="block text-sm font-medium mb-2">Cidade</label>
              <InputText
                id="cidade"
                v-model="form.cidade"
                class="w-full"
                :disabled="saving || !podeDadosRestritos"
                maxlength="50"
              />
            </div>

            <div>
              <label for="uf" class="block text-sm font-medium mb-2">UF</label>
              <Select
                id="uf"
                v-model="form.uf"
                :options="UFS"
                placeholder="UF"
                showClear
                class="w-full"
                :disabled="saving || !podeDadosRestritos"
              />
            </div>

            <div>
              <label for="ponto_referencia" class="block text-sm font-medium mb-2">Ponto de Referência</label>
              <InputText
                id="ponto_referencia"
                v-model="form.ponto_referencia"
                class="w-full"
                :disabled="saving || !podeDadosRestritos"
                maxlength="50"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="latitude" class="block text-sm font-medium mb-2">Latitude</label>
              <InputNumber
                id="latitude"
                v-model="form.latitude"
                :minFractionDigits="0"
                :maxFractionDigits="7"
                :min="-90"
                :max="90"
                class="w-full"
                :disabled="saving || !podeDadosRestritos"
              />
            </div>

            <div>
              <label for="longitude" class="block text-sm font-medium mb-2">Longitude</label>
              <InputNumber
                id="longitude"
                v-model="form.longitude"
                :minFractionDigits="0"
                :maxFractionDigits="7"
                :min="-180"
                :max="180"
                class="w-full"
                :disabled="saving || !podeDadosRestritos"
              />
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
            />
          </div>
        </div>
      </div>

      <div class="flex items-center gap-3 pt-2">
        <ToggleSwitch
          v-model="form.derivacao_automatica"
          id="derivacao_automatica"
          :disabled="saving"
          v-tooltip.top="'Se o status da família é derivado automaticamente das pessoas'"
        />
        <label for="derivacao_automatica" class="font-medium cursor-pointer">Derivação automática de status</label>
      </div>
    </form>

    <template #footer>
      <Button label="Cancelar" severity="secondary" text @click="close" :disabled="saving" />
      <Button label="Salvar" icon="pi pi-check" @click="salvar" :loading="saving" />
    </template>
  </Dialog>
</template>