<script setup>
import { familiaStatusApi } from '@/api/endpoints/familiaStatus';
import { useToast } from 'primevue/usetoast';
import { nextTick, ref, watch } from 'vue';

const props = defineProps({
  visible: { type: Boolean, default: false },
  status: { type: Object, default: null },
});
const emit = defineEmits(['update:visible', 'salvo']);

const toast = useToast();

const CORES = [
  { label: 'Sucesso', value: 'success' },
  { label: 'Atenção', value: 'warn' },
  { label: 'Perigo', value: 'danger' },
  { label: 'Secundário', value: 'secondary' },
  { label: 'Informação', value: 'info' },
];

const form = ref({
  codigo: '',
  descricao: '',
  cor: 'secondary',
  ordem: 0,
  permite_manual: true,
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
      form.value = props.status
        ? {
            codigo: props.status.codigo ?? '',
            descricao: props.status.descricao ?? '',
            cor: props.status.cor ?? 'secondary',
            ordem: props.status.ordem ?? 0,
            permite_manual: props.status.permite_manual === 'SIM',
            ativo: props.status.ativo === 'SIM',
          }
        : {
            codigo: '',
            descricao: '',
            cor: 'secondary',
            ordem: 0,
            permite_manual: true,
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
      cor: form.value.cor,
      ordem: Number(form.value.ordem ?? 0),
      permite_manual: form.value.permite_manual ? 'SIM' : 'NAO',
      ativo: form.value.ativo ? 'SIM' : 'NAO',
    };

    if (props.status?.id) {
      await familiaStatusApi.update(props.status.id, payload);
      toast.add({ severity: 'success', summary: 'Atualizado', detail: 'Status atualizado com sucesso.', life: 3000 });
    } else {
      await familiaStatusApi.create(payload);
      toast.add({ severity: 'success', summary: 'Criado', detail: 'Status criado com sucesso.', life: 3000 });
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
    :header="status?.id ? 'Editar Status' : 'Novo Status'"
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
          placeholder="Ex: ATIVA, SUSPENSA"
          class="w-full font-mono"
          :disabled="saving"
          :invalid="!!errors.codigo"
          maxlength="30"
          v-tooltip.top="'Código único em maiúsculas, usado em regras de negócio'"
          @input="limparErroCampo('codigo')"
        />
        <small v-if="errors.codigo" class="text-red-500 block mt-1">{{ errors.codigo.join(' ') }}</small>
      </div>

      <div>
        <label for="descricao" class="block text-sm font-medium mb-2">Descrição *</label>
        <InputText
          id="descricao"
          v-model="form.descricao"
          placeholder="Ex: Ativa, Suspensa"
          class="w-full"
          :disabled="saving"
          :invalid="!!errors.descricao"
          maxlength="100"
          @input="limparErroCampo('descricao')"
        />
        <small v-if="errors.descricao" class="text-red-500 block mt-1">{{ errors.descricao.join(' ') }}</small>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label for="cor" class="block text-sm font-medium mb-2">Cor *</label>
          <Select
            id="cor"
            v-model="form.cor"
            :options="CORES"
            optionLabel="label"
            optionValue="value"
            placeholder="Selecione a cor"
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.cor"
            @change="limparErroCampo('cor')"
          />
          <small v-if="errors.cor" class="text-red-500 block mt-1">{{ errors.cor.join(' ') }}</small>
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
      </div>

      <div class="flex flex-col gap-3 pt-2">
        <div class="flex items-center gap-3">
          <ToggleSwitch
            v-model="form.permite_manual"
            id="permite_manual"
            :disabled="saving"
            v-tooltip.top="'Se o usuário pode atribuir este status manualmente'"
            @update:modelValue="limparErroCampo('permite_manual')"
          />
          <label for="permite_manual" class="font-medium cursor-pointer">Permite atribuição manual</label>
        </div>
        <small v-if="errors.permite_manual" class="text-red-500 block">{{ errors.permite_manual.join(' ') }}</small>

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