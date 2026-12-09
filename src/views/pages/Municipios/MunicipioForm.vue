<script setup>
import { municipiosApi } from '@/api/endpoints/municipios';
import { useToast } from 'primevue/usetoast';
import { nextTick, ref, watch } from 'vue';

const props = defineProps({
  visible: { type: Boolean, default: false },
  municipio: { type: Object, default: null },
});
const emit = defineEmits(['update:visible', 'salvo']);

const toast = useToast();

const UFS = [
  'AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
  'MG', 'MS', 'MT', 'PA', 'PB', 'PE', 'PI', 'PR', 'RJ', 'RN',
  'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO',
];

const form = ref({
  codigo_ibge: '',
  nome: '',
  uf: null,
  latitude: null,
  longitude: null,
  categoria: '',
  ativo: true,
});

const errors = ref({});
const saving = ref(false);
const nomeInput = ref(null);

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
      form.value = props.municipio
        ? {
            codigo_ibge: props.municipio.codigo_ibge ?? '',
            nome: props.municipio.nome ?? '',
            uf: props.municipio.uf ?? null,
            latitude: props.municipio.latitude ?? null,
            longitude: props.municipio.longitude ?? null,
            categoria: props.municipio.categoria ?? '',
            ativo: props.municipio.ativo === 'SIM',
          }
        : {
            codigo_ibge: '',
            nome: '',
            uf: null,
            latitude: null,
            longitude: null,
            categoria: '',
            ativo: true,
          };
      errors.value = {};
      await nextTick();
      nomeInput.value?.$el?.focus?.();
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
      codigo_ibge: String(form.value.codigo_ibge ?? '').trim(),
      nome: form.value.nome,
      uf: form.value.uf,
      latitude: form.value.latitude,
      longitude: form.value.longitude,
      categoria: form.value.categoria || null,
      ativo: form.value.ativo ? 'SIM' : 'NAO',
    };

    if (props.municipio?.id) {
      await municipiosApi.update(props.municipio.id, payload);
      toast.add({ severity: 'success', summary: 'Atualizado', detail: 'Município atualizado com sucesso.', life: 3000 });
    } else {
      await municipiosApi.create(payload);
      toast.add({ severity: 'success', summary: 'Criado', detail: 'Município criado com sucesso.', life: 3000 });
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
    :header="municipio?.id ? 'Editar Município' : 'Novo Município'"
    :modal="true"
    :closable="!saving"
    :closeOnEscape="!saving"
    :style="{ width: '600px' }"
    @hide="close"
  >
    <form class="flex flex-col gap-4" @submit.prevent="salvar">
      <div>
        <label for="codigo_ibge" class="block text-sm font-medium mb-2">Código IBGE *</label>
        <InputText
          id="codigo_ibge"
          v-model="form.codigo_ibge"
          placeholder="Ex: 3550308"
          class="w-full"
          :disabled="saving"
          :invalid="!!errors.codigo_ibge"
          maxlength="7"
          v-tooltip.top="'Código oficial do IBGE (7 dígitos)'"
          @input="limparErroCampo('codigo_ibge')"
        />
        <small v-if="errors.codigo_ibge" class="text-red-500 block mt-1">{{ errors.codigo_ibge.join(' ') }}</small>
      </div>

      <div>
        <label for="nome" class="block text-sm font-medium mb-2">Nome *</label>
        <InputText
          ref="nomeInput"
          id="nome"
          v-model="form.nome"
          placeholder="Ex: São Paulo"
          class="w-full"
          :disabled="saving"
          :invalid="!!errors.nome"
          maxlength="100"
          @input="limparErroCampo('nome')"
        />
        <small v-if="errors.nome" class="text-red-500 block mt-1">{{ errors.nome.join(' ') }}</small>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label for="uf" class="block text-sm font-medium mb-2">UF *</label>
          <Select
            id="uf"
            v-model="form.uf"
            :options="UFS"
            placeholder="UF"
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.uf"
            filter
            @change="limparErroCampo('uf')"
          />
          <small v-if="errors.uf" class="text-red-500 block mt-1">{{ errors.uf.join(' ') }}</small>
        </div>

        <div>
          <label for="latitude" class="block text-sm font-medium mb-2">Latitude</label>
          <InputNumber
            id="latitude"
            v-model="form.latitude"
            :minFractionDigits="0"
            :maxFractionDigits="7"
            :min="-90"
            :max="90"
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.latitude"
            @input="limparErroCampo('latitude')"
          />
          <small v-if="errors.latitude" class="text-red-500 block mt-1">{{ errors.latitude.join(' ') }}</small>
        </div>

        <div>
          <label for="longitude" class="block text-sm font-medium mb-2">Longitude</label>
          <InputNumber
            id="longitude"
            v-model="form.longitude"
            :minFractionDigits="0"
            :maxFractionDigits="7"
            :min="-180"
            :max="180"
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.longitude"
            @input="limparErroCampo('longitude')"
          />
          <small v-if="errors.longitude" class="text-red-500 block mt-1">{{ errors.longitude.join(' ') }}</small>
        </div>
      </div>

      <div>
        <label for="categoria" class="block text-sm font-medium mb-2">Categoria</label>
        <InputText
          id="categoria"
          v-model="form.categoria"
          placeholder="Ex: capital, interior"
          class="w-full"
          :disabled="saving"
          :invalid="!!errors.categoria"
          maxlength="30"
          @input="limparErroCampo('categoria')"
        />
        <small v-if="errors.categoria" class="text-red-500 block mt-1">{{ errors.categoria.join(' ') }}</small>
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