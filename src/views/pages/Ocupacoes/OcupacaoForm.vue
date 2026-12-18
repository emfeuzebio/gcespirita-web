<script setup>
import { ocupacaoApi } from '@/api/endpoints/ocupacao';
import { useToast } from 'primevue/usetoast';
import { nextTick, ref, watch } from 'vue';

const props = defineProps({
  visible: { type: Boolean, default: false },
  ocupacao: { type: Object, default: null },
});
const emit = defineEmits(['update:visible', 'salvo']);

const toast = useToast();

const form = ref({
  codigo: '',
  descricao: '',
  grande_grupo: '',
  subgrupo: '',
  sinonimo: '',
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
      form.value = props.ocupacao
        ? {
            codigo: props.ocupacao.codigo ?? '',
            descricao: props.ocupacao.descricao ?? '',
            grande_grupo: props.ocupacao.grande_grupo ?? '',
            subgrupo: props.ocupacao.subgrupo ?? '',
            sinonimo: props.ocupacao.sinonimo ?? '',
            ativo: props.ocupacao.ativo === 'SIM',
          }
        : {
            codigo: '',
            descricao: '',
            grande_grupo: '',
            subgrupo: '',
            sinonimo: '',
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
      codigo: String(form.value.codigo ?? '').trim(),
      descricao: String(form.value.descricao ?? '').trim(),
      grande_grupo: String(form.value.grande_grupo ?? '').trim() || null,
      subgrupo: String(form.value.subgrupo ?? '').trim() || null,
      sinonimo: String(form.value.sinonimo ?? '').trim() || null,
      ativo: form.value.ativo ? 'SIM' : 'NAO',
    };

    if (props.ocupacao?.id) {
      await ocupacaoApi.update(props.ocupacao.id, payload);
      toast.add({ severity: 'success', summary: 'Atualizado', detail: 'Ocupação atualizada com sucesso.', life: 3000 });
    } else {
      await ocupacaoApi.create(payload);
      toast.add({ severity: 'success', summary: 'Criado', detail: 'Ocupação criada com sucesso.', life: 3000 });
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
    :header="ocupacao?.id ? 'Editar Ocupação' : 'Nova Ocupação'"
    :modal="true"
    :closable="!saving"
    :closeOnEscape="!saving"
    :style="{ width: '600px' }"
    @hide="close"
  >
    <form class="flex flex-col gap-4" @submit.prevent="salvar">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label for="codigo" class="block text-sm font-medium mb-2">Código *</label>
          <InputText
            id="codigo"
            v-model="form.codigo"
            placeholder="Ex: 5142-25"
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.codigo"
            maxlength="10"
            v-tooltip.top="'Código da ocupação (máx. 10 caracteres)'"
            @input="limparErroCampo('codigo')"
          />
          <small v-if="errors.codigo" class="text-red-500 block mt-1">{{ errors.codigo.join(' ') }}</small>
        </div>

        <div>
          <label for="grande_grupo" class="block text-sm font-medium mb-2">Grande Grupo</label>
          <InputText
            id="grande_grupo"
            v-model="form.grande_grupo"
            placeholder="Ex: 5"
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.grande_grupo"
            maxlength="2"
            v-tooltip.top="'Grande grupo (máx. 2 caracteres)'"
            @input="limparErroCampo('grande_grupo')"
          />
          <small v-if="errors.grande_grupo" class="text-red-500 block mt-1">{{ errors.grande_grupo.join(' ') }}</small>
        </div>

        <div>
          <label for="subgrupo" class="block text-sm font-medium mb-2">Subgrupo</label>
          <InputText
            id="subgrupo"
            v-model="form.subgrupo"
            placeholder="Ex: 5142"
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.subgrupo"
            maxlength="4"
            v-tooltip.top="'Subgrupo (máx. 4 caracteres)'"
            @input="limparErroCampo('subgrupo')"
          />
          <small v-if="errors.subgrupo" class="text-red-500 block mt-1">{{ errors.subgrupo.join(' ') }}</small>
        </div>
      </div>

      <div>
        <label for="descricao" class="block text-sm font-medium mb-2">Descrição *</label>
        <InputText
          ref="descricaoInput"
          id="descricao"
          v-model="form.descricao"
          placeholder="Ex: Trabalhador de serviços de limpeza e conservação"
          class="w-full"
          :disabled="saving"
          :invalid="!!errors.descricao"
          maxlength="150"
          @input="limparErroCampo('descricao')"
        />
        <small v-if="errors.descricao" class="text-red-500 block mt-1">{{ errors.descricao.join(' ') }}</small>
      </div>

      <div>
        <label for="sinonimo" class="block text-sm font-medium mb-2">Sinônimo</label>
        <InputText
          id="sinonimo"
          v-model="form.sinonimo"
          placeholder="Ex: Auxiliar de limpeza, Faxineiro"
          class="w-full"
          :disabled="saving"
          :invalid="!!errors.sinonimo"
          maxlength="150"
          @input="limparErroCampo('sinonimo')"
        />
        <small v-if="errors.sinonimo" class="text-red-500 block mt-1">{{ errors.sinonimo.join(' ') }}</small>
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