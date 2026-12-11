<script setup>
import { entidadesApi } from '@/api/endpoints/entidades';
import { useToast } from 'primevue/usetoast';
import { nextTick, ref, watch } from 'vue';

const props = defineProps({
  visible: { type: Boolean, default: false },
  entidade: { type: Object, default: null },
});
const emit = defineEmits(['update:visible', 'salvo']);

const toast = useToast();

const form = ref({
  model: '',
  rota: '',
  descricao: '',
  ativo: true,
});

const errors = ref({});
const saving = ref(false);
const modelInput = ref(null);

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
      form.value = props.entidade
        ? {
            model: props.entidade.model ?? '',
            rota: props.entidade.rota ?? '',
            descricao: props.entidade.descricao ?? '',
            ativo: props.entidade.ativo === 'SIM',
          }
        : {
            model: 'App\\Models\\',
            rota: '',
            descricao: '',
            ativo: true,
          };
      errors.value = {};
      await nextTick();
      modelInput.value?.$el?.focus?.();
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
      ...form.value,
      ativo: form.value.ativo ? 'SIM' : 'NAO',
    };

    if (props.entidade?.id) {
      await entidadesApi.update(props.entidade.id, payload);
      toast.add({ severity: 'success', summary: 'Atualizado', detail: 'Entidade atualizada com sucesso.', life: 3000 });
    } else {
      await entidadesApi.create(payload);
      toast.add({ severity: 'success', summary: 'Criado', detail: 'Entidade criada com sucesso.', life: 3000 });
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
    :header="entidade?.id ? 'Editar Entidade' : 'Nova Entidade'"
    :modal="true"
    :closable="!saving"
    :closeOnEscape="!saving"
    :style="{ width: '550px' }"
    @hide="close"
  >
    <form class="flex flex-col gap-4" @submit.prevent="salvar">
      <div>
        <label for="model" class="block text-sm font-medium mb-2">Model (Namespace) *</label>
        <InputText
          ref="modelInput"
          id="model"
          v-model="form.model"
          placeholder="Ex: App\Models\Usuario"
          class="w-full font-mono"
          :disabled="saving"
          :invalid="!!errors.model"
          v-tooltip.top="'Caminho completo do namespace do Model no Laravel'"
          @input="limparErroCampo('model')"
        />
        <small v-if="errors.model" class="text-red-500 block mt-1">{{ errors.model.join(' ') }}</small>
      </div>

      <div>
        <label for="rota" class="block text-sm font-medium mb-2">Rota *</label>
        <InputText
          id="rota"
          v-model="form.rota"
          placeholder="Ex: usuarios, acl.perfis, parentescos"
          class="w-full font-mono"
          :disabled="saving"
          :invalid="!!errors.rota"
          maxlength="100"
          v-tooltip.top="'Prefixo da rota usado nas permissões ACL (ex.: parentescos gera parentescos.index)'"
          @input="limparErroCampo('rota')"
        />
        <small v-if="errors.rota" class="text-red-500 block mt-1">{{ errors.rota.join(' ') }}</small>
      </div>

      <div>
        <label for="descricao" class="block text-sm font-medium mb-2">Descrição *</label>
        <InputText
          id="descricao"
          v-model="form.descricao"
          placeholder="Ex: Usuários do sistema"
          class="w-full"
          :disabled="saving"
          :invalid="!!errors.descricao"
          v-tooltip.top="'Nome descritivo da entidade para exibição e controle'"
          @input="limparErroCampo('descricao')"
        />
        <small v-if="errors.descricao" class="text-red-500 block mt-1">{{ errors.descricao.join(' ') }}</small>
      </div>

      <div class="flex items-center gap-3 pt-2">
        <ToggleSwitch
          v-model="form.ativo"
          id="ativo"
          :disabled="saving"
          v-tooltip.top="'Define se esta entidade está ativa no controle de ACL'"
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