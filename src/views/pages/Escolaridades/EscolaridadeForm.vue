<script setup>
import { escolaridadesApi } from '@/api/endpoints/escolaridades';
import { useToast } from 'primevue/usetoast';
import { nextTick, ref, watch } from 'vue';

const props = defineProps({
  visible: { type: Boolean, default: false },
  escolaridade: { type: Object, default: null },
});
const emit = defineEmits(['update:visible', 'salvo']);

const toast = useToast();

const form = ref({
  descricao: '',
  sigla: '',
});

const errors = ref({});
const saving = ref(false);
const descricaoInput = ref(null);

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
      form.value = props.escolaridade
        ? {
            descricao: props.escolaridade.descricao ?? '',
            sigla: props.escolaridade.sigla ?? '',
          }
        : {
            descricao: '',
            sigla: '',
          };
      errors.value = {};
      await nextTick();
      descricaoInput.value?.$el?.focus?.();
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
    if (props.escolaridade?.id) {
      await escolaridadesApi.update(props.escolaridade.id, form.value);
      toast.add({ severity: 'success', summary: 'Atualizado', detail: 'Escolaridade atualizada.', life: 3000 });
    } else {
      await escolaridadesApi.create(form.value);
      toast.add({ severity: 'success', summary: 'Criado', detail: 'Escolaridade criada.', life: 3000 });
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
    :header="escolaridade?.id ? 'Editar escolaridade' : 'Nova escolaridade'"
    :modal="true"
    :closable="!saving"
    :closeOnEscape="!saving"
    :style="{ width: '500px' }"
    @hide="close"
  >
    <form class="flex flex-col gap-4" @submit.prevent="salvar">
      <div>
        <label for="descricao" class="block text-sm font-medium mb-2">Descrição *</label>
        <InputText
          ref="descricaoInput"
          id="descricao"
          v-model="form.descricao"
          placeholder="Ex: Ensino Superior Completo"
          class="w-full"
          :disabled="saving"
          :invalid="!!errors.descricao"
          maxlength="50"
          v-tooltip.top="'Descrição da escolaridade (até 50 caracteres)'"
          @input="limparErroCampo('descricao')"
        />
        <small v-if="errors.descricao" class="text-red-500 block mt-1">{{ errors.descricao.join(' ') }}</small>
      </div>

      <div>
        <label for="sigla" class="block text-sm font-medium mb-2">Sigla</label>
        <InputText
          id="sigla"
          v-model="form.sigla"
          placeholder="Ex: SUP"
          class="w-full"
          :disabled="saving"
          :invalid="!!errors.sigla"
          maxlength="10"
          v-tooltip.top="'Sigla opcional da escolaridade (até 10 caracteres)'"
          @input="limparErroCampo('sigla')"
        />
        <small v-if="errors.sigla" class="text-red-500 block mt-1">{{ errors.sigla.join(' ') }}</small>
      </div>
    </form>

    <template #footer>
      <Button label="Cancelar" severity="secondary" text @click="close" :disabled="saving" v-tooltip.top="'Cancelar operação'" />
      <Button label="Salvar" icon="pi pi-check" @click="salvar" :loading="saving" v-tooltip.top="'Salvar registro'" />
    </template>
  </Dialog>
</template>