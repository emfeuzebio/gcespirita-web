<script setup>
import { parentescosApi } from '@/api/endpoints/parentescos';
import { useToast } from 'primevue/usetoast';
import { nextTick, ref, watch } from 'vue';

const props = defineProps({
  visible: { type: Boolean, default: false },
  parentesco: { type: Object, default: null },
});
const emit = defineEmits(['update:visible', 'salvo']);

const toast = useToast();

const form = ref({
  descricao: '',
  ativo: true,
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
      form.value = props.parentesco
        ? {
            descricao: props.parentesco.descricao ?? '',
            ativo: props.parentesco.ativo === 'SIM',
          }
        : {
            descricao: '',
            ativo: true,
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
    const payload = {
      descricao: String(form.value.descricao ?? '').trim(),
      ativo: form.value.ativo ? 'SIM' : 'NAO',
    };

    if (props.parentesco?.id) {
      await parentescosApi.update(props.parentesco.id, payload);
      toast.add({ severity: 'success', summary: 'Atualizado', detail: 'Parentesco atualizado com sucesso.', life: 3000 });
    } else {
      await parentescosApi.create(payload);
      toast.add({ severity: 'success', summary: 'Criado', detail: 'Parentesco criado com sucesso.', life: 3000 });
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
    :header="parentesco?.id ? 'Editar Parentesco' : 'Novo Parentesco'"
    :modal="true"
    :closable="!saving"
    :closeOnEscape="!saving"
    :style="{ width: '480px' }"
    @hide="close"
  >
    <form class="flex flex-col gap-4" @submit.prevent="salvar">
      <div>
        <label for="descricao" class="block text-sm font-medium mb-2">Descrição *</label>
        <InputText
          ref="descricaoInput"
          id="descricao"
          v-model="form.descricao"
          placeholder="Ex: Pai, Mãe, Filho(a)"
          class="w-full"
          :disabled="saving"
          :invalid="!!errors.descricao"
          maxlength="50"
          @input="limparErroCampo('descricao')"
        />
        <small v-if="errors.descricao" class="text-red-500 block mt-1">{{ errors.descricao.join(' ') }}</small>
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