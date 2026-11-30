// src/composables/useAuthorization.js
import { useAuthStore } from '@/stores/auth';
import { computed } from 'vue';

export function useAuthorization() {
  const authStore = useAuthStore();

  const isSuperAdmin = computed(() => authStore.isSuperAdmin);
  const abilities = computed(() => authStore.usuario?.abilities ?? []);

  function can(ability) {
    if (!authStore.isAuthenticated) return false;
    if (!ability) return true;
    if (isSuperAdmin.value) return true;
    return abilities.value.includes(ability);
  }

  function canAny(list = []) {
    if (!authStore.isAuthenticated) return false;
    if (!list.length) return true;
    if (isSuperAdmin.value) return true;
    return list.some((ability) => abilities.value.includes(ability));
  }

  return {
    isSuperAdmin,
    abilities,
    can,
    canAny,
  };
}