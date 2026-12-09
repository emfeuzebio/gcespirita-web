<script setup>
import { anoExerciciosApi } from '@/api/endpoints/anoExercicios';
import { useToast } from 'primevue/usetoast';
import { nextTick, ref, watch } from 'vue';

const props = defineProps({
  visible: { type: Boolean, default: false },
  anoExercicio: { type: Object, default: null },
});
const emit = defineEmits(['update:visible', 'salvo']);

const toast = useToast();

const form = ref({ ano: new Date().getFullYear() });
const errors = ref({});
const saving = ref(false);
const anoInput = ref(null);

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
      form.value = props.anoExercicio
        ? { ano: props.anoExercicio.ano ?? new Date().getFullYear() }
        : { ano: new Date().getFullYear() };
      errors.value = {};
      await nextTick();
      const inputEl = anoInput.value?.$el?.querySelector?.('input') ?? anoInput.value?.$el;
      inputEl?.focus?.();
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
    const payload = { ano: Number(form.value.ano) };
    if (props.anoExercicio?.id) {
      await anoExerciciosApi.update(props.anoExercicio.id, payload);
      toast.add({ severity: 'success', summary: 'Atualizado', detail: 'Ano de exercício atualizado com sucesso.', life: 3000 });
    } else {
      await anoExerciciosApi.create(payload);
      toast.add({ severity: 'success', summary: 'Criado', detail: 'Ano de exercício criado com sucesso.', life: 3000 });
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
    :header="anoExercicio?.id ? 'Editar Ano de Exercício' : 'Novo Ano de Exercício'"
    :modal="true"
    :closable="!saving"
    :closeOnEscape="!saving"
    :style="{ width: '400px' }"
    @hide="close"
  >
    <form class="flex flex-col gap-4" @submit.prevent="salvar">
      <div>
        <label for="ano" class="block text-sm font-medium mb-2">Ano *</label>
        <InputNumber
          ref="anoInput"
          id="ano"
          v-model="form.ano"
          :useGrouping="false"
          class="w-full"
          :disabled="saving"
          :invalid="!!errors.ano"
          v-tooltip.top="'Ano de exercício (4 dígitos, ex: 2026)'"
          @update:modelValue="limparErroCampo('ano')"
        />
        <small v-if="errors.ano" class="text-red-500 block mt-1">{{ errors.ano.join(' ') }}</small>
      </div>
    </form>

    <template #footer>
      <Button label="Cancelar" severity="secondary" text @click="close" :disabled="saving" v-tooltip.top="'Cancelar operação'" />
      <Button label="Salvar" icon="pi pi-check" @click="salvar" :loading="saving" v-tooltip.top="'Salvar registro'" />
    </template>
  </Dialog>
</template>