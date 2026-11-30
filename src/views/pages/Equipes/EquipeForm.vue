<script setup>
import { equipesApi } from '@/api/endpoints/equipes';
import { useToast } from 'primevue/usetoast';
import { nextTick, ref, watch } from 'vue';

const props = defineProps({
  visible: { type: Boolean, default: false },
  equipe: { type: Object, default: null },
});
const emit = defineEmits(['update:visible', 'salvo']);

const toast = useToast();

const form = ref({
  sigla: '',
  descricao: '',
  ativo: true,
});

const errors = ref({});
const saving = ref(false);
const siglaInput = ref(null);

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
      form.value = props.equipe
        ? {
            sigla: props.equipe.sigla ?? '',
            descricao: props.equipe.descricao ?? '',
            ativo: props.equipe.ativo === 'SIM',
          }
        : {
            sigla: '',
            descricao: '',
            ativo: true,
          };
      errors.value = {};
      await nextTick();
      siglaInput.value?.$el?.focus?.();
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
      sigla: form.value.sigla,
      descricao: form.value.descricao,
      ativo: form.value.ativo ? 'SIM' : 'NAO',
    };

    if (props.equipe?.id) {
      await equipesApi.update(props.equipe.id, payload);
      toast.add({ severity: 'success', summary: 'Atualizado', detail: 'Equipe atualizada com sucesso.', life: 3000 });
    } else {
      await equipesApi.create(payload);
      toast.add({ severity: 'success', summary: 'Criado', detail: 'Equipe criada com sucesso.', life: 3000 });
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
    :header="equipe?.id ? 'Editar Equipe' : 'Nova Equipe'"
    :modal="true"
    :closable="!saving"
    :closeOnEscape="!saving"
    :style="{ width: '500px' }"
    @hide="close"
  >
    <form class="flex flex-col gap-4" @submit.prevent="salvar">
      <div>
        <label for="sigla" class="block text-sm font-medium mb-2">Sigla *</label>
        <InputText
          ref="siglaInput"
          id="sigla"
          v-model="form.sigla"
          placeholder="Ex: FRAT"
          class="w-full"
          :disabled="saving"
          :invalid="!!errors.sigla"
          maxlength="20"
          v-tooltip.top="'Sigla curta da equipe (até 20 caracteres)'"
          @input="limparErroCampo('sigla')"
        />
        <small v-if="errors.sigla" class="text-red-500 block mt-1">{{ errors.sigla.join(' ') }}</small>
      </div>

      <div>
        <label for="descricao" class="block text-sm font-medium mb-2">Descrição *</label>
        <InputText
          id="descricao"
          v-model="form.descricao"
          placeholder="Ex: Atendimento Fraterno"
          class="w-full"
          :disabled="saving"
          :invalid="!!errors.descricao"
          maxlength="100"
          v-tooltip.top="'Descrição da equipe (até 100 caracteres)'"
          @input="limparErroCampo('descricao')"
        />
        <small v-if="errors.descricao" class="text-red-500 block mt-1">{{ errors.descricao.join(' ') }}</small>
      </div>

      <div class="flex items-center gap-3 pt-2">
        <ToggleSwitch
          v-model="form.ativo"
          id="ativo"
          :disabled="saving"
          v-tooltip.top="'Define se a equipe está ativa na organização'"
          @update:modelValue="limparErroCampo('ativo')"
        />
        <label for="ativo" class="font-medium cursor-pointer">Ativo</label>
      </div>
      <small v-if="errors.ativo" class="text-red-500 block">{{ errors.ativo.join(' ') }}</small>
    </form>

    <template #footer>
      <Button label="Cancelar" severity="secondary" text @click="close" :disabled="saving" v-tooltip.top="'Cancelar operação'" />
      <Button label="Salvar" icon="pi pi-check" @click="salvar" :loading="saving" v-tooltip.top="'Salvar registro'" />
    </template>
  </Dialog>
</template>