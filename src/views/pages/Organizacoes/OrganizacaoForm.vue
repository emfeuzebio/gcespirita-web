<!-- src/views/organizacoes/OrganizacaoForm.vue -->
<script setup>
import { organizacoesApi } from '@/api/endpoints/organizacoes';
import { useToast } from 'primevue/usetoast';
import { computed, nextTick, ref, watch } from 'vue';

const props = defineProps({
  visible: { type: Boolean, default: false },
  organizacao: { type: Object, default: null },
  todasOrganizacoes: { type: Array, default: () => [] },
});
const emit = defineEmits(['update:visible', 'salvo']);

const toast = useToast();

const isCriacao = computed(() => !props.organizacao?.id);

const form = ref({
  nome: '',
  sigla: '',
  subdominio: '',
  cnpj: '',
  tipo: 'MATRIZ',
  organizacao_pai_id: null,
  ativo: true,
  admin_nome: '',
  admin_email: '',
});

const errors = ref({});
const saving = ref(false);
const nomeInput = ref(null);
const formRef = ref(null);

const tipoOptions = [
  { label: 'Matriz', value: 'MATRIZ' },
  { label: 'Filial', value: 'FILIAL' },
];

// Lista apenas as organizações que podem ser matrizes (excluindo a própria se for edição)
const matrizesDisponiveis = computed(() => {
  return props.todasOrganizacoes.filter((o) => {
    if (props.organizacao?.id && o.id === props.organizacao.id) return false;
    return o.tipo === 'MATRIZ' || !o.organizacao_pai_id;
  });
});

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
      form.value = props.organizacao
        ? {
            nome: props.organizacao.nome ?? '',
            sigla: props.organizacao.sigla ?? '',
            subdominio: props.organizacao.subdominio ?? '',
            cnpj: props.organizacao.cnpj ?? '',
            tipo: props.organizacao.tipo ?? 'MATRIZ',
            organizacao_pai_id: props.organizacao.organizacao_pai_id ?? null,
            ativo: props.organizacao.ativo === 'SIM',
            admin_nome: '',
            admin_email: '',
          }
        : {
            nome: '',
            sigla: '',
            subdominio: '',
            cnpj: '',
            tipo: 'MATRIZ',
            organizacao_pai_id: null,
            ativo: true,
            admin_nome: '',
            admin_email: '',
          };
      errors.value = {};
      await nextTick();
      nomeInput.value?.$el?.focus?.();
    }
  },
);

// Se mudar para MATRIZ, limpa automaticamente o organizacao_pai_id
watch(
  () => form.value.tipo,
  (novoTipo) => {
    if (novoTipo === 'MATRIZ') {
      form.value.organizacao_pai_id = null;
      limparErroCampo('organizacao_pai_id');
    }
  },
);

function fecharModal() {
  if (saving.value || !props.visible) return;
  emit('update:visible', false);
}

function submeterFormulario() {
  if (saving.value) return;
  formRef.value?.requestSubmit?.() ?? salvar();
}

async function salvar() {
  if (saving.value) return;
  saving.value = true;
  errors.value = {};
  try {
    const cnpjLimpo = String(form.value.cnpj ?? '').replace(/\D+/g, '');
    const payload = {
      nome: String(form.value.nome ?? '').trim(),
      sigla: String(form.value.sigla ?? '').trim(),
      subdominio: String(form.value.subdominio ?? '').trim(),
      cnpj: cnpjLimpo || null,
      tipo: form.value.tipo,
      organizacao_pai_id: form.value.tipo === 'FILIAL' ? form.value.organizacao_pai_id : null,
      ativo: form.value.ativo ? 'SIM' : 'NAO',
    };

    if (props.organizacao?.id) {
      await organizacoesApi.update(props.organizacao.id, payload);
      toast.add({ severity: 'success', summary: 'Atualizado', detail: 'Organização atualizada com sucesso.', life: 3000 });
    } else {
      payload.admin_nome = String(form.value.admin_nome ?? '').trim();
      payload.admin_email = String(form.value.admin_email ?? '').trim().toLowerCase();

      await organizacoesApi.create(payload);
      toast.add({ severity: 'success', summary: 'Criado', detail: 'Organização e responsável inicial criados com sucesso.', life: 3000 });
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
    :header="organizacao?.id ? 'Editar Organização' : 'Nova Organização'"
    :modal="true"
    :closable="!saving"
    :closeOnEscape="!saving"
    :style="{ width: '600px' }"
    @hide="fecharModal"
  >
    <form ref="formRef" class="flex flex-col gap-4" @submit.prevent="salvar">
      <div>
        <label for="nome" class="block text-sm font-medium mb-2">Nome *</label>
        <InputText
          ref="nomeInput"
          id="nome"
          v-model="form.nome"
          placeholder="Ex: Centro Espírita Irmão do Caminho"
          class="w-full"
          :disabled="saving"
          :invalid="!!errors.nome"
          v-tooltip.top="'Nome oficial da organização'"
          @input="limparErroCampo('nome')"
        />
        <small v-if="errors.nome" class="text-red-500 block mt-1">{{ errors.nome.join(' ') }}</small>
      </div>

      <div class="grid grid-cols-2 gap-4">
        <div>
          <label for="sigla" class="block text-sm font-medium mb-2">Sigla *</label>
          <InputText
            id="sigla"
            v-model="form.sigla"
            placeholder="Ex: CEIC"
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.sigla"
            v-tooltip.top="'Sigla de identificação da organização'"
            @input="limparErroCampo('sigla')"
          />
          <small v-if="errors.sigla" class="text-red-500 block mt-1">{{ errors.sigla.join(' ') }}</small>
        </div>
        <div>
          <label for="subdominio" class="block text-sm font-medium mb-2">Subdomínio *</label>
          <InputText
            id="subdominio"
            v-model="form.subdominio"
            placeholder="Ex: ceic"
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.subdominio"
            v-tooltip.top="'Identificador de subdomínio/tenant da organização'"
            @input="limparErroCampo('subdominio')"
          />
          <small v-if="errors.subdominio" class="text-red-500 block mt-1">{{ errors.subdominio.join(' ') }}</small>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-4">
        <div>
          <label for="tipo" class="block text-sm font-medium mb-2">Tipo *</label>
          <Select
            id="tipo"
            v-model="form.tipo"
            :options="tipoOptions"
            optionLabel="label"
            optionValue="value"
            class="w-full"
            :disabled="saving"
            :invalid="!!errors.tipo"
            v-tooltip.top="'Define se a organização é Matriz ou Filial'"
            @update:modelValue="limparErroCampo('tipo')"
          />
          <small v-if="errors.tipo" class="text-red-500 block mt-1">{{ errors.tipo.join(' ') }}</small>
        </div>
        <div>
          <label for="cnpj" class="block text-sm font-medium mb-2">CNPJ</label>
          <InputText
            id="cnpj"
            v-model="form.cnpj"
            class="w-full"
            placeholder="00.000.000/0001-00"
            :disabled="saving"
            :invalid="!!errors.cnpj"
            v-tooltip.top="'CNPJ da organização (opcional)'"
            @input="limparErroCampo('cnpj')"
          />
          <small v-if="errors.cnpj" class="text-red-500 block mt-1">{{ errors.cnpj.join(' ') }}</small>
        </div>
      </div>

      <div v-if="form.tipo === 'FILIAL'">
        <label for="organizacao_pai_id" class="block text-sm font-medium mb-2">Organização Matriz (Pai) *</label>
        <Select
          id="organizacao_pai_id"
          v-model="form.organizacao_pai_id"
          :options="matrizesDisponiveis"
          optionLabel="nome"
          optionValue="id"
          placeholder="Selecione a Matriz"
          class="w-full"
          :disabled="saving"
          :invalid="!!errors.organizacao_pai_id"
          v-tooltip.top="'Organização matriz vinculada a esta filial'"
          @update:modelValue="limparErroCampo('organizacao_pai_id')"
        />
        <small v-if="errors.organizacao_pai_id" class="text-red-500 block mt-1">{{ errors.organizacao_pai_id.join(' ') }}</small>
      </div>

      <template v-if="isCriacao">
        <div class="border-t border-surface-200 dark:border-surface-700 pt-3">
          <p class="text-sm font-medium mb-3">Usuário Responsável Inicial (Admin do Tenant)</p>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label for="admin_nome" class="block text-sm font-medium mb-2">Nome do Responsável *</label>
              <InputText
                id="admin_nome"
                v-model="form.admin_nome"
                placeholder="Nome completo do responsável"
                class="w-full"
                :disabled="saving"
                :invalid="!!errors.admin_nome"
                v-tooltip.top="'Nome do administrador inicial da organização'"
                @input="limparErroCampo('admin_nome')"
              />
              <small v-if="errors.admin_nome" class="text-red-500 block mt-1">{{ errors.admin_nome.join(' ') }}</small>
            </div>
            <div>
              <label for="admin_email" class="block text-sm font-medium mb-2">E-mail do Responsável *</label>
              <InputText
                id="admin_email"
                v-model="form.admin_email"
                type="email"
                placeholder="responsavel@organizacao.org.br"
                class="w-full"
                :disabled="saving"
                :invalid="!!errors.admin_email"
                v-tooltip.top="'E-mail do administrador inicial da organização'"
                @input="limparErroCampo('admin_email')"
              />
              <small v-if="errors.admin_email" class="text-red-500 block mt-1">{{ errors.admin_email.join(' ') }}</small>
            </div>
          </div>
        </div>
      </template>

      <div class="flex items-center gap-3 pt-2">
        <ToggleSwitch
          v-model="form.ativo"
          id="ativo"
          :disabled="saving"
          v-tooltip.top="'Define se a organização está ativa no sistema'"
          @update:modelValue="limparErroCampo('ativo')"
        />
        <label for="ativo" class="font-medium cursor-pointer">Ativo</label>
      </div>
      <small v-if="errors.ativo" class="text-red-500 block">{{ errors.ativo.join(' ') }}</small>
    </form>

    <template #footer>
      <Button label="Cancelar" severity="secondary" text @click="fecharModal" :disabled="saving" v-tooltip.top="'Cancelar operação'" />
      <Button label="Salvar" icon="pi pi-check" @click="submeterFormulario" :loading="saving" v-tooltip.top="'Salvar registro'" />
    </template>
  </Dialog>
</template>