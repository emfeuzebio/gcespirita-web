<script setup>
import { servicosApi } from '@/api/endpoints/servicos';
import { useToast } from 'primevue/usetoast';
import { ref, watch } from 'vue';

const props = defineProps({
  visible: { type: Boolean, default: false },
  servico: { type: Object, default: null },
});
const emit = defineEmits(['update:visible', 'salvo']);

const toast = useToast();

const form = ref({
  nome: '',
  descricao: '',
  periodicidade: '',
  ativo: true,
});

const errors = ref({});
const saving = ref(false);

watch(
  () => props.visible,
  (v) => {
    if (v) {
      form.value = props.servico
        ? {
            nome: props.servico.nome ?? '',
            descricao: props.servico.descricao ?? '',
            periodicidade: props.servico.periodicidade ?? '',
            ativo: props.servico.ativo === 'SIM',
          }
        : {
            nome: '',
            descricao: '',
            periodicidade: '',
            ativo: true,
          };
      errors.value = {};
    }
  }
);

function close() {
  emit('update:visible', false);
}

async function salvar() {
  saving.value = true;
  errors.value = {};
  try {
    const payload = {
      nome: form.value.nome,
      descricao: form.value.descricao,
      periodicidade: form.value.periodicidade,
      ativo: form.value.ativo ? 'SIM' : 'NAO',
    };

    if (props.servico?.id) {
      await servicosApi.update(props.servico.id, payload);
      toast.add({ severity: 'success', summary: 'Atualizado', detail: 'Serviço atualizado com sucesso.', life: 3000 });
    } else {
      await servicosApi.create(payload);
      toast.add({ severity: 'success', summary: 'Criado', detail: 'Serviço criado com sucesso.', life: 3000 });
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
    @update:visible="emit('update:visible', $event)"
    :header="servico?.id ? 'Editar Serviço' : 'Novo Serviço'"
    :modal="true"
    :style="{ width: '550px' }"
    @hide="close"
  >
    <div class="flex flex-col gap-4">
      <div>
        <label for="nome" class="block text-sm font-medium mb-2">Nome *</label>
        <InputText
          id="nome"
          v-model="form.nome"
          placeholder="Ex: Atendimento Fraterno"
          class="w-full"
          :invalid="!!errors.nome"
          autofocus
          v-tooltip.top="'Nome do serviço (6 a 100 caracteres)'"
        />
        <small v-if="errors.nome" class="text-red-500 block mt-1">{{ errors.nome.join(' ') }}</small>
      </div>

      <div>
        <label for="descricao" class="block text-sm font-medium mb-2">Descrição *</label>
        <Textarea
          id="descricao"
          v-model="form.descricao"
          rows="3"
          placeholder="Descrição detalhada do serviço"
          class="w-full"
          :invalid="!!errors.descricao"
          v-tooltip.top="'Descrição do serviço (6 a 500 caracteres)'"
        />
        <small v-if="errors.descricao" class="text-red-500 block mt-1">{{ errors.descricao.join(' ') }}</small>
      </div>

      <div>
        <label for="periodicidade" class="block text-sm font-medium mb-2">Periodicidade *</label>
        <InputText
          id="periodicidade"
          v-model="form.periodicidade"
          placeholder="Ex: Sábados matutino / Semanal"
          class="w-full"
          :invalid="!!errors.periodicidade"
          v-tooltip.top="'Frequência ou dia/horário de realização (6 a 200 caracteres)'"
        />
        <small v-if="errors.periodicidade" class="text-red-500 block mt-1">{{ errors.periodicidade.join(' ') }}</small>
      </div>

      <div class="flex items-center gap-3 pt-2">
        <ToggleSwitch
          v-model="form.ativo"
          id="ativo"
          v-tooltip.top="'Define se o serviço está ativo na organização'"
        />
        <label for="ativo" class="font-medium cursor-pointer">Ativo</label>
      </div>
    </div>

    <template #footer>
      <Button label="Cancelar" severity="secondary" text @click="close" :disabled="saving" v-tooltip.top="'Cancelar operação'" />
      <Button label="Salvar" icon="pi pi-check" @click="salvar" :loading="saving" v-tooltip.top="'Salvar registro'" />
    </template>
  </Dialog>
</template>