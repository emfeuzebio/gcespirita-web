<script setup>
import { familiaTipoApi } from '@/api/endpoints/familiaTipo';
import { useToast } from 'primevue/usetoast';
import { nextTick, ref, watch } from 'vue';

const props = defineProps({
  visible: { type: Boolean, default: false },
  tipo: { type: Object, default: null },
});
const emit = defineEmits(['update:visible', 'salvo']);

const toast = useToast();

const form = ref({
  codigo: '',
  descricao: '',
  ordem: 0,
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
      form.value = props.tipo
        ? {
            codigo: props.tipo.codigo ?? '',
            descricao: props.tipo.descricao ?? '',
            ordem: props.tipo.ordem ?? 0,
            ativo: props.tipo.ativo === 'SIM',
          }
        : {
            codigo: '',
            descricao: '',
            ordem: 0,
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
      ordem: Number(form.value.ordem ?? 0),
      ativo: form.value.ativo ? 'SIM' : 'NAO',
    };

    if (props.tipo?.id) {
      await familiaTipoApi.update(props.tipo.id, payload);
      toast.add({ severity: 'success', summary: 'Atualizado', detail: 'Tipo atualizado com sucesso.', life: 3000 });
    } else {
      await familiaTipoApi.create(payload);
      toast.add({ severity: 'success', summary: 'Criado', detail: 'Tipo criado com sucesso.', life: 3000 });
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
    :header="tipo?.id ? 'Editar Tipo de Família' : 'Novo Tipo de Família'"
    :modal="true"
    :closable="!saving"
    :closeOnEscape="!saving"
    :style="{ width: '520px' }"
    @hide="close"
  >
    <form class="flex flex-col gap-4" @submit.prevent="salvar">
      <div>
        <label for="codigo" class="block text-sm font-medium mb-2">Código *</label>
        <InputText
          ref="codigoInput"
          id="codigo"
          v-model="form.codigo"
          placeholder="Ex: UNIPESSOAL, CASAL_COM_FILHOS"
          class="w-full font-mono"
          :disabled="saving"
          :invalid="!!errors.codigo"
          maxlength="40"
          v-tooltip.top="'Código único em maiúsculas, alinhado ao CadÚnico'"
          @input="limparErroCampo('codigo')"
        />
        <small v-if="errors.codigo" class="text-red-500 block mt-1">{{ errors.codigo.join(' ') }}</small>
      </div>

      <div>
        <label for="descricao" class="block text-sm font-medium mb-2">Descrição *</label>
        <InputText
          id="descricao"
          v-model="form.descricao"
          placeholder="Ex: Unipessoal (1 pessoa)"
          class="w-full"
          :disabled="saving"
          :invalid="!!errors.descricao"
          maxlength="100"
          @input="limparErroCampo('descricao')"
        />
        <small v-if="errors.descricao" class="text-red-500 block mt-1">{{ errors.descricao.join(' ') }}</small>
      </div>

      <div>
        <label for="ordem" class="block text-sm font-medium mb-2">Ordem *</label>
        <InputNumber
          id="ordem"
          v-model="form.ordem"
          :min="0"
          :max="9999"
          showButtons
          class="w-full"
          :disabled="saving"
          :invalid="!!errors.ordem"
          v-tooltip.top="'Ordem de exibição (menor primeiro)'"
          @input="limparErroCampo('ordem')"
        />
        <small v-if="errors.ordem" class="text-red-500 block mt-1">{{ errors.ordem.join(' ') }}</small>
      </div>

      <div class="flex items-center gap-3 pt-2">
        <ToggleSwitch
          v-model="form.ativo"
          id="ativo"
          :disabled="saving"
          @update:modelValue="limparErroCampo('ativo')"
        />
        <label for="ativo" class="font-medium cursor-pointer">Ativo</label>
      </div>
      <small v-if="errors.ativo" class="text-red-500 block">{{ errors.ativo.join(' ') }}</small>
    </form>

    <template #footer>
      <Button label="Cancelar" severity="secondary" text @click="close" :disabled="saving" />
      <Button label="Salvar" icon="pi pi-check" @click="salvar" :loading="saving" />
    </template>
  </Dialog>
</template>