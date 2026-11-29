<script setup>
import { authApi } from '@/api/endpoints/auth';
import FloatingConfigurator from '@/components/FloatingConfigurator.vue';
import { ref } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();

const email = ref('');
const loading = ref(false);
const errorMessage = ref('');
const successMessage = ref('');
const fieldErrors = ref({});

async function onSubmit() {
    loading.value = true;
    errorMessage.value = '';
    successMessage.value = '';
    fieldErrors.value = {};

    try {
        await authApi.esqueciSenha(email.value);
        successMessage.value = 'Se o e-mail estiver cadastrado, enviaremos um link para redefinir sua senha. Verifique sua caixa de entrada.';
    } catch (err) {
        errorMessage.value = err.message || 'Não foi possível solicitar a recuperação.';
        fieldErrors.value = err.errors || {};
    } finally {
        loading.value = false;
    }
}
</script>

<template>
    <FloatingConfigurator />
    <div class="bg-surface-50 dark:bg-surface-950 flex items-center justify-center min-h-screen min-w-[100vw] overflow-hidden">
        <div class="flex flex-col items-center justify-center">
            <div style="border-radius: 56px; padding: 0.3rem; background: linear-gradient(180deg, var(--primary-color) 10%, rgba(33, 150, 243, 0) 30%)">
                <div class="w-full bg-surface-0 dark:bg-surface-900 py-20 px-8 sm:px-20" style="border-radius: 53px">
                    <div class="text-center mb-8">
                        <div class="text-surface-900 dark:text-surface-0 text-3xl font-medium mb-4">Esqueceu a senha?</div>
                        <span class="text-muted-color font-medium">Informe seu e-mail para receber o link de recuperação</span>
                    </div>

                    <form @submit.prevent="onSubmit">
                        <div v-if="errorMessage" class="mb-4 p-3 rounded bg-red-100 text-red-700 text-sm">{{ errorMessage }}</div>
                        <div v-if="successMessage" class="mb-4 p-3 rounded bg-green-100 text-green-700 text-sm">{{ successMessage }}</div>

                        <label for="email" class="block text-surface-900 dark:text-surface-0 text-xl font-medium mb-2">E-mail</label>
                        <InputText id="email" type="email" v-model="email" placeholder="Endereço de e-mail" class="w-full md:w-[30rem] mb-1" autocomplete="username" />
                        <small v-if="fieldErrors.email" class="text-red-500 block mb-4">{{ fieldErrors.email.join(' ') }}</small>
                        <div v-else class="mb-8"></div>

                        <Button type="submit" label="Enviar link de recuperação" class="w-full" :loading="loading"></Button>

                        <div class="text-center mt-6">
                            <span class="font-medium no-underline cursor-pointer text-primary" @click="router.push({ name: 'login' })">Voltar ao login</span>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    </div>
</template>