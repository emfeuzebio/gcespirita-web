<script setup>
import { motivoDesligamentoApi } from '@/api/endpoints/motivoDesligamento';
import { useToast } from 'primevue/usetoast';
import { nextTick, ref, watch } from 'vue';

const props = defineProps({
  visible: { type: Boolean, default: false },
  motivo: { type: Object, default: null },
});
const emit = defineEmits(['update:visible', 'salvo']);

const toast = useToast();

const form = ref({
  codigo: '',
  descricao: '',
  terminal: false,
  permite_transferencia: true,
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
      form.value = props.motivo
        ? {
            codigo: props.motivo.codigo ?? '',
            descricao: props.motivo.descricao ?? '',
            terminal: props.motivo.terminal === 'SIM',
            permite_transferencia: props.motivo.permite_transferencia === 'SIM',
            ordem: props.motivo.ordem ?? 0,
            ativo: props.motivo.ativo === 'SIM',
          }
        : {
            codigo: '',
            descricao: '',
            terminal: false,
            permite_transferencia: true,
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
      terminal: form.value.terminal ? 'SIM' : 'NAO',
      permite_transferencia: form.value.permite_transferencia ? 'SIM' : 'NAO',
      ordem: Number(form.value.ordem ?? 0),
      ativo: form.value.ativo ? 'SIM' : 'NAO',
    };

    if (props.motivo?.id) {
      await motivoDesligamentoApi.update(props.motivo.id, payload);
      toast.add({ severity: 'success', summary: 'Atualizado', detail: 'Motivo atualizado com sucesso.', life: 3000 });
    } else {
      await motivoDesligamentoApi.create(payload);
      toast.add({ severity: 'success', summary: 'Criado', detail: 'Motivo criado com sucesso.', life: 3000 });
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
    :header="motivo?.id ? 'Editar Motivo de Desligamento' : 'Novo Motivo de Desligamento'"
    :modal="true"
    :closable="!saving"
    :closeOnEscape="!saving"
    :style="{ width: '560px' }"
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
            placeholder="Ex: FALECIMENTO"
            class="w-full font-mono"
            :disabled="saving"
            :invalid="!!errors.codigo"
            maxlength="40"
            @input="limparErroCampo('codigo')"
          />
          <small v-if="errors.codigo" class="text-red-500 block mt-1">{{ errors.codigo.join(' ') }}</small>
        </div>

        <div class="sm:col-span-2">
          <label for="descricao" class="block text-sm font-medium mb-2">Descrição *</label>
          <InputText
            id="descricao"
            v-model="form.descricao"
            placeholder="Ex: Falecimento"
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

      <div class="flex flex-col gap-3 pt-2">
        <div class="flex items-center gap-3">
          <ToggleSwitch
            v-model="form.terminal"
            id="terminal"
            :disabled="saving"
            v-tooltip.top="'Se marcado, bloqueia reativação e transferência (ex.: falecimento)'"
            @update:modelValue="limparErroCampo('terminal')"
          />
          <label for="terminal" class="font-medium cursor-pointer">Terminal (bloqueia reativação)</label>
        </div>
        <small v-if="errors.terminal" class="text-red-500 block">{{ errors.terminal.join(' ') }}</small>

        <div class="flex items-center gap-3">
          <ToggleSwitch
            v-model="form.permite_transferencia"
            id="permite_transferencia"
            :disabled="saving"
            v-tooltip.top="'Se permite transferir a pessoa para outra família'"
            @update:modelValue="limparErroCampo('permite_transferencia')"
          />
          <label for="permite_transferencia" class="font-medium cursor-pointer">Permite transferência</label>
        </div>
        <small v-if="errors.permite_transferencia" class="text-red-500 block">{{ errors.permite_transferencia.join(' ') }}</small>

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