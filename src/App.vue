<script setup>
import { useAuthStore } from '@/stores/auth';
import { onBeforeUnmount, onMounted } from 'vue';

const authStore = useAuthStore();

function handleVisibilityChange() {
  if (typeof document === 'undefined' || document.hidden) return;
  if (!authStore.isAuthenticated) return;
  authStore.refreshAbilities();
}

onMounted(() => {
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }
});

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') {
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  }
  authStore.stopAbilitiesPolling();
});
</script>

<template>
  <router-view />
</template>

<style scoped></style>