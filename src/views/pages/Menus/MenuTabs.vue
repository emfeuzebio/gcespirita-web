<script setup>
import MenuGeralTreeView from './MenuGeralTreeView.vue';
import MenuOrganizacoesTreeView from './MenuOrganizacoesTreeView.vue';
import MenuPerfilTreeView from './MenuPerfilTreeView.vue';
</script>

<template>
  <TabView>
    <TabPanel header="Menu Geral">
      <MenuGeralTreeView />
    </TabPanel>

    <TabPanel header="Menus por Perfil">
      <MenuPerfilTreeView />
    </TabPanel>

    <TabPanel header="Menus por Organização">
      <MenuOrganizacoesTreeView />
    </TabPanel>
  </TabView>
</template>