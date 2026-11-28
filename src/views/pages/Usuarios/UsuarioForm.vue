<script setup>
import { usuariosApi } from '@/api/endpoints/usuarios';
import { useTenantStore } from '@/stores/tenant';
import { useToast } from 'primevue/usetoast';
import { computed, ref, watch } from 'vue';

const props = defineProps({
  visible: { type: Boolean, default: false },
  usuario: { type: Object, default: null },
});

const emit = defineEmits(['update:visible', 'salvo']);

const toast = useToast();
const tenantStore = useTenantStore();

const isEdicao = computed(() => Boolean(props.usuario?.id));

const form = ref({
  nome: '',
  email: '',
  organizacao_id: null,
  ativo: true,
  precisa_trocar_senha: true,
});

const errors = ref({});
const saving = ref(false);

const organizacaoContexto = computed(() => {
  if (isEdicao.value) {
    const idUsuario = Number(props.usuario?.organizacao_id ?? 0);
    return (
      props.usuario?.organizacao ??
      tenantStore.lista.find((o) => Number(o.id) === idUsuario) ??
      (idUsuario ? { id: idUsuario, sigla: `Org #${idUsuario}`, nome: '' } : null)
    );
  }

  return tenantStore.ativo ?? tenantStore.lista[0] ?? null;
});

watch(
  () => props.visible,
  (v) => {
    if (v) {
      const org = organizacaoContexto.value;

      form.value = isEdicao.value
        ? {
            nome: props.usuario.nome ?? '',
            email: props.usuario.email ?? '',
            organizacao_id: org?.id ? Number(org.id) : null,
            ativo: props.usuario.ativo === 'SIM',
            precisa_trocar_senha: props.usuario.precisa_trocar_senha === 'SIM',
          }
        : {
            nome: '',
            email: '',
            organizacao_id: org?.id ? Number(org.id) : null,
            ativo: true,
            precisa_trocar_senha: true,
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
      email: form.value.email,
      organizacao_id: form.value.organizacao_id ? Number(form.value.organizacao_id) : null,
      ativo: form.value.ativo ? 'SIM' : 'NAO',
      precisa_trocar_senha: isEdicao.value
        ? (form.value.precisa_trocar_senha ? 'SIM' : 'NAO')
        : 'SIM',
    };

    if (isEdicao.value) {
      await usuariosApi.update(props.usuario.id, payload);
      toast.add({
        severity: 'success',
        summary: 'Atualizado',
        detail: 'Usuário atualizado com sucesso.',
        life: 3000,
      });
    } else {
      await usuariosApi.create(payload);
      toast.add({
        severity: 'success',
        summary: 'Criado',
        detail: 'Usuário criado com sucesso. Um convite foi enviado por e-mail.',
        life: 3500,
      });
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
    :header="isEdicao ? 'Editar Usuário' : 'Novo Usuário'"
    :modal="true"
    :style="{ width: '620px' }"
    @hide="close"
  >
    <div class="flex flex-col gap-4">
      <!-- Contexto fixo da Organização -->
      <div class="p-3 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800/60 flex items-start gap-3">
        <i class="pi pi-building text-primary mt-0.5"></i>
        <div class="text-sm">
          <div class="font-semibold text-surface-900 dark:text-surface-0">
            Organização:
            <span v-if="organizacaoContexto" class="text-primary">
              {{ organizacaoContexto.sigla }}
              <template v-if="organizacaoContexto.nome"> - {{ organizacaoContexto.nome }}</template>
            </span>
            <span v-else class="text-red-500">Nenhuma organização selecionada</span>
          </div>
          <p class="text-xs text-surface-500 mt-0.5 mb-0">
            <template v-if="!isEdicao">
              Você está criando este usuário na organização ativa selecionada na barra superior. <br/>Para cadastrar em outra, altere o seletor no topo antes de abrir este formulário.
            </template>
            <template v-else>
              Organização vinculada ao cadastro deste usuário.
            </template>
          </p>
          <small v-if="errors.organizacao_id" class="text-red-500 block mt-1">
            {{ errors.organizacao_id.join(' ') }}
          </small>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label for="nome" class="block text-sm font-medium mb-2">Nome *</label>
          <InputText
            id="nome"
            v-model="form.nome"
            class="w-full"
            :invalid="!!errors.nome"
            autofocus
            v-tooltip.top="'Digite o nome completo do usuário'"
          />
          <small v-if="errors.nome" class="text-red-500 block mt-1">{{ errors.nome.join(' ') }}</small>
        </div>

        <div>
          <label for="email" class="block text-sm font-medium mb-2">E-mail *</label>
          <InputText
            id="email"
            v-model="form.email"
            type="email"
            class="w-full"
            :invalid="!!errors.email"
            v-tooltip.top="'Endereço de e-mail utilizado para login e recebimento do convite'"
          />
          <small v-if="errors.email" class="text-red-500 block mt-1">{{ errors.email.join(' ') }}</small>
        </div>
      </div>

      <!-- Opções de Status -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
        <div class="flex items-center gap-3">
          <ToggleSwitch
            v-model="form.ativo"
            id="ativo"
            v-tooltip.top="'Define se o usuário pode acessar o sistema'"
          />
          <label for="ativo" class="font-medium cursor-pointer">Ativo</label>
        </div>

        <div v-if="isEdicao" class="flex items-center gap-3">
          <ToggleSwitch
            v-model="form.precisa_trocar_senha"
            id="precisa_trocar_senha"
            v-tooltip.top="'Exige que o usuário redefina a senha no próximo login'"
          />
          <label for="precisa_trocar_senha" class="font-medium cursor-pointer">Trocar Senha no Próximo Acesso</label>
        </div>

        <div v-else class="flex items-center gap-2 text-xs text-surface-500">
          <i class="pi pi-lock text-primary"></i>
          <span>Troca de senha obrigatória no primeiro acesso (enviada por e-mail).</span>
        </div>
      </div>
    </div>

    <template #footer>
      <Button label="Cancelar" severity="secondary" text @click="close" :disabled="saving" v-tooltip.top="'Cancelar operação'" />
      <Button
        label="Salvar"
        icon="pi pi-check"
        @click="salvar"
        :loading="saving"
        :disabled="!form.organizacao_id"
        v-tooltip.top="'Salvar registro'"
      />
    </template>
  </Dialog>
</template>