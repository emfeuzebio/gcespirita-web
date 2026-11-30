import { createPinia } from 'pinia';
import { createApp } from 'vue';
import App from './App.vue';
import router from './router';

import { setOnForbiddenHandler } from '@/api/http'; // ajuste o caminho se seu arquivo http estiver em outro local
import { useAuthStore } from '@/stores/auth';

import Aura from '@primeuix/themes/aura';
import PrimeVue from 'primevue/config';
import ConfirmationService from 'primevue/confirmationservice';
import ToastService from 'primevue/toastservice';

import '@/assets/styles.scss';
import '@/assets/tailwind.css';

const app = createApp(App);
const pinia = createPinia();

// Pinia ANTES do router: o guard usa stores.
app.use(pinia);

const authStore = useAuthStore();
setOnForbiddenHandler(() => {
  if (authStore.isAuthenticated) {
    authStore.refreshAbilities();
  }
});

app.use(router);
app.use(PrimeVue, {
  theme: {
    preset: Aura,
    options: {
      darkModeSelector: '.app-dark',
    },
  },
});
app.use(ToastService);
app.use(ConfirmationService);

app.mount('#app');