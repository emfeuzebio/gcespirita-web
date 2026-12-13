<script setup>
import { fonteRendaApi } from '@/api/endpoints/fonteRenda';
import { useToast } from 'primevue/usetoast';
import { nextTick, ref, watch } from 'vue';

const props = defineProps({
  visible: { type: Boolean, default: false },
  fonte: { type: Object, default: null },
});
const emit = defineEmits(['update:visible', 'salvo']);

const toast = useToast();

const TIPOS_VALOR = [
  { label: 'Fixo', value: 'FIXO' },
  { label: 'Variável', value: 'VARIAVEL' },
  { label: 'Composto', value: 'COMPOSTO' },
];

const form = ref({
  codigo: '',
  descricao: '',
  conceito: '',
  tipo_valor: 'VARIAVEL',
  valor_referencia: null,
  valor_minimo: null,
  valor_maximo: null,
  permite_acrescimo: false,
  parametro_origem: '',
  considera_para_renda: true,
  ativo: true,
});

const errors = ref({});
const saving = ref(false);
const codigoInput = ref(null);

function limparErroCampo(campo) {
  if (errors.value?.[campo]) {
    const copia = { ...errors.value };
    delete copia[campo];
    errors.value = copia;
  }
}

watch(
  () => props.visible,
  async (v) => {
    if (v) {
      form.value = props.fonte
        ? {
            codigo: props.fonte.codigo ?? '',
            descricao: props.fonte.descricao ?? '',
            conceito: props.fonte.conceito ?? '',
            tipo_valor: props.fonte.tipo_valor ?? 'VARIAVEL',
            valor_referencia: props.fonte.valor_referencia ?? null,
            valor_minimo: props.fonte.valor_minimo ?? null,
            valor_maximo: props.fonte.valor_maximo ?? null,
            permite_acrescimo: props.fonte.permite_acrescimo === 'SIM',
            parametro_origem: props.fonte.parametro_origem ?? '',
            considera_para_renda: props.fonte.considera_para_renda === 'SIM',
            ativo: props.fonte.ativo === 'SIM',
          }
        : {
            codigo: '',
            descricao: '',
            conceito: '',
            tipo_valor: 'VARIAVEL',
            valor_referencia: null,
            valor_minimo: null,
            valor_maximo: null,
            permite_acrescimo: false,
            parametro_origem: '',
            considera_para_renda: true,
            ativo: true,
          };
      errors.value = {};
      await nextTick();
      codigoInput.value?.$el?.focus?.();
    }
  },
);

function close() {
  if (saving.value) return;
  emit('update:visible', false);
}

async function salvar() {
  if (saving.value) return;
  saving.value = true;
  errors.value = {};
  try {
    const payload = {
      codigo: String(form.value.codigo ?? '').trim().toUpperCase(),
      descricao: String(form.value.descricao ?? '').trim(),
      conceito: String(form.value.conceito ?? '').trim(),
      tipo_valor: form.value.tipo_valor,
      valor_referencia: form.value.valor_referencia,
      valor_minimo: form.value.valor_minimo,
      valor_maximo: form.value.valor_maximo,
      permite_acrescimo: form.value.permite_acrescimo ? 'SIM' : 'NAO',
      parametro_origem: form.value.parametro_origem ? String(form.value.parametro_origem).trim() : null,
      considera_para_renda: form.value.considera_para_renda ? 'SIM' : 'NAO',
      ativo: form.value.ativo ? 'SIM' : 'NAO',
    };

    if (props.fonte?.id) {
      await fonteRendaApi.update(props.fonte.id, payload);
      toast.add({ severity: 'success', summary: 'Atualizado', detail: 'Fonte de renda atualizada com sucesso.', life: 3000 });
    } else {
      await fonteRendaApi.create(payload);
      toast.add({ severity: 'success', summary: 'Criado', detail: 'Fonte de renda criada com sucesso.', life: 3000 });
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
    :header="fonte?.id ? 'Editar Fonte de Renda' : 'Nova Fonte de Renda'"
    :modal="true"
    :closable="!saving"
    :closeOnEscape="!saving"
    :style="{ width: '640px' }"
    @hide="close"
  >
    <form class="flex flex-col gap-4" @submit.prevent="salvar">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label for="codigo" class="block text-sm font-medium mb-2">Código *</label>
          <InputText
            ref="codigoInput"
            id="codigo"
            v-model="form.codigo"
            placeholder="Ex: APS, BPC"
            class="w-full font-mono"
            :disabled="saving"
            :invalid="!!errors.codigo"
            maxlength="20"
            v-tooltip.top="'Código único em maiúsculas'"
            @input="limparErroCampo('codigo')"
          />
          <small v-if="errors.codigo" class="text-red-500 block mt-1">{{ errors.codigo.join(' ') }}</small>
        </div>

        <div class="sm:col-span-2">
          <label for="descricao" class="block text-sm font-medium mb-2">Descrição *</label>
          <InputText
            id="descricao"
            v-model="form.descricao"
            placeholder="Ex: Aposentadoria INSS"
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.descricao"
            maxlength="100"
            @input="limparErroCampo('descricao')"
          />
          <small v-if="errors.descricao" class="text-red-500 block mt-1">{{ errors.descricao.join(' ') }}</small>
        </div>
      </div>

      <div>
        <label for="conceito" class="block text-sm font-medium mb-2">Conceito / Regra *</label>
        <Textarea
          id="conceito"
          v-model="form.conceito"
          rows="3"
          autoResize
          class="w-full"
          :disabled="saving"
          :invalid="!!errors.conceito"
          v-tooltip.top="'Explicação do conceito, regra ou aplicação desta fonte de renda'"
          @input="limparErroCampo('conceito')"
        />
        <small v-if="errors.conceito" class="text-red-500 block mt-1">{{ errors.conceito.join(' ') }}</small>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label for="tipo_valor" class="block text-sm font-medium mb-2">Tipo de Valor *</label>
          <Select
            id="tipo_valor"
            v-model="form.tipo_valor"
            :options="TIPOS_VALOR"
            optionLabel="label"
            optionValue="value"
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.tipo_valor"
            @change="limparErroCampo('tipo_valor')"
          />
          <small v-if="errors.tipo_valor" class="text-red-500 block mt-1">{{ errors.tipo_valor.join(' ') }}</small>
        </div>

        <div>
          <label for="parametro_origem" class="block text-sm font-medium mb-2">Parâmetro de Origem</label>
          <InputText
            id="parametro_origem"
            v-model="form.parametro_origem"
            placeholder="Ex: salario_minimo"
            class="w-full font-mono"
            :disabled="saving"
            :invalid="!!errors.parametro_origem"
            maxlength="50"
            v-tooltip.top="'Parâmetro do sistema que define o valor (ex.: salario_minimo)'"
            @input="limparErroCampo('parametro_origem')"
          />
          <small v-if="errors.parametro_origem" class="text-red-500 block mt-1">{{ errors.parametro_origem.join(' ') }}</small>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label for="valor_referencia" class="block text-sm font-medium mb-2">Valor Referência</label>
          <InputNumber
            id="valor_referencia"
            v-model="form.valor_referencia"
            mode="currency"
            currency="BRL"
            locale="pt-BR"
            :min="0"
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.valor_referencia"
            @input="limparErroCampo('valor_referencia')"
          />
          <small v-if="errors.valor_referencia" class="text-red-500 block mt-1">{{ errors.valor_referencia.join(' ') }}</small>
        </div>

        <div>
          <label for="valor_minimo" class="block text-sm font-medium mb-2">Valor Mínimo</label>
          <InputNumber
            id="valor_minimo"
            v-model="form.valor_minimo"
            mode="currency"
            currency="BRL"
            locale="pt-BR"
            :min="0"
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.valor_minimo"
            @input="limparErroCampo('valor_minimo')"
          />
          <small v-if="errors.valor_minimo" class="text-red-500 block mt-1">{{ errors.valor_minimo.join(' ') }}</small>
        </div>

        <div>
          <label for="valor_maximo" class="block text-sm font-medium mb-2">Valor Máximo</label>
          <InputNumber
            id="valor_maximo"
            v-model="form.valor_maximo"
            mode="currency"
            currency="BRL"
            locale="pt-BR"
            :min="0"
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.valor_maximo"
            @input="limparErroCampo('valor_maximo')"
          />
          <small v-if="errors.valor_maximo" class="text-red-500 block mt-1">{{ errors.valor_maximo.join(' ') }}</small>
        </div>
      </div>

      <div class="flex flex-col gap-3 pt-2">
        <div class="flex items-center gap-3">
          <ToggleSwitch
            v-model="form.permite_acrescimo"
            id="permite_acrescimo"
            :disabled="saving"
            v-tooltip.top="'Se a fonte permite acréscimos (ex.: Bolsa Família)'"
            @update:modelValue="limparErroCampo('permite_acrescimo')"
          />
          <label for="permite_acrescimo" class="font-medium cursor-pointer">Permite acréscimo</label>
        </div>
        <small v-if="errors.permite_acrescimo" class="text-red-500 block">{{ errors.permite_acrescimo.join(' ') }}</small>

        <div class="flex items-center gap-3">
          <ToggleSwitch
            v-model="form.considera_para_renda"
            id="considera_para_renda"
            :disabled="saving"
            v-tooltip.top="'Se esta fonte entra no cálculo da renda familiar'"
            @update:modelValue="limparErroCampo('considera_para_renda')"
          />
          <label for="considera_para_renda" class="font-medium cursor-pointer">Considera para renda familiar</label>
        </div>
        <small v-if="errors.considera_para_renda" class="text-red-500 block">{{ errors.considera_para_renda.join(' ') }}</small>

        <div class="flex items-center gap-3">
          <ToggleSwitch
            v-model="form.ativo"
            id="ativo"
            :disabled="saving"
            @update:modelValue="limparErroCampo('ativo')"
          />
          <label for="ativo" class="font-medium cursor-pointer">Ativo</label>
        </div>
        <small v-if="errors.ativo" class="text-red-500 block">{{ errors.ativo.join(' ') }}</small>
      </div>
    </form>

    <template #footer>
      <Button label="Cancelar" severity="secondary" text @click="close" :disabled="saving" />
      <Button label="Salvar" icon="pi pi-check" @click="salvar" :loading="saving" />
    </template>
  </Dialog>
</template>