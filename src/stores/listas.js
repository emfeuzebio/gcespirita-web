import { escolaridadesApi } from '@/api/endpoints/escolaridades';
import { familiasApi } from '@/api/endpoints/familia';
import { familiaStatusApi } from '@/api/endpoints/familiaStatus';
import { familiaTipoApi } from '@/api/endpoints/familiaTipo';
import { familiaVinculoComunidadeApi } from '@/api/endpoints/familiaVinculoComunidade';
import { motivoDesligamentoApi } from '@/api/endpoints/motivoDesligamento';
import { municipiosApi } from '@/api/endpoints/municipios';
import { ocupacaoApi } from '@/api/endpoints/ocupacao';
import { parentescosApi } from '@/api/endpoints/parentescos';
import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useListasStore = defineStore('listas', () => {
  const status = ref([]);
  const tipo = ref([]);
  const vinculo = ref([]);
  const motivo = ref([]);
  const parentesco = ref([]);
  const escolaridade = ref([]);
  const ocupacao = ref([]);
  const municipios = ref([]);
  const familias = ref([]);

  const carregado = ref({
    status: false,
    tipo: false,
    vinculo: false,
    motivo: false,
    parentesco: false,
    escolaridade: false,
    ocupacao: false,
    municipios: false,
    familias: false,
  });

  async function carregarStatus() {
    if (carregado.value.status) return status.value;
    const res = await familiaStatusApi.list({ ativo: 'SIM' });
    status.value = (res.data ?? []).map((s) => ({ label: s.descricao, value: s.id }));
    carregado.value.status = true;
    return status.value;
  }

  async function carregarTipo() {
    if (carregado.value.tipo) return tipo.value;
    const res = await familiaTipoApi.list({ ativo: 'SIM' });
    tipo.value = (res.data ?? []).map((t) => ({ label: t.descricao, value: t.id }));
    carregado.value.tipo = true;
    return tipo.value;
  }

  async function carregarVinculo() {
    if (carregado.value.vinculo) return vinculo.value;
    const res = await familiaVinculoComunidadeApi.list({ ativo: 'SIM' });
    vinculo.value = (res.data ?? []).map((v) => ({ label: v.descricao, value: v.id }));
    carregado.value.vinculo = true;
    return vinculo.value;
  }

  async function carregarMotivo() {
    if (carregado.value.motivo) return motivo.value;
    const res = await motivoDesligamentoApi.list({ ativo: 'SIM' });
    motivo.value = (res.data ?? []).map((m) => ({ label: m.descricao, value: m.id }));
    carregado.value.motivo = true;
    return motivo.value;
  }

  async function carregarParentesco() {
    if (carregado.value.parentesco) return parentesco.value;
    const res = await parentescosApi.list({ ativo: 'SIM' });
    parentesco.value = (res.data ?? []).map((p) => ({ label: p.descricao, value: p.id }));
    carregado.value.parentesco = true;
    return parentesco.value;
  }

  async function carregarEscolaridade() {
    if (carregado.value.escolaridade) return escolaridade.value;
    const res = await escolaridadesApi.list({ ativo: 'SIM' });
    escolaridade.value = (res.data ?? []).map((e) => ({ label: e.descricao, value: e.id }));
    carregado.value.escolaridade = true;
    return escolaridade.value;
  }

  async function carregarOcupacao() {
    if (carregado.value.ocupacao) return ocupacao.value;
    const res = await ocupacaoApi.list();
    ocupacao.value = (res.data ?? []).map((o) => ({ label: o.descricao, value: o.id }));
    carregado.value.ocupacao = true;
    return ocupacao.value;
  }

  async function carregarMunicipios() {
    if (carregado.value.municipios) return municipios.value;
    const res = await municipiosApi.list();
    municipios.value = (res.data ?? []).map((m) => ({ label: `${m.nome} (${m.uf})`, value: m.id }));
    carregado.value.municipios = true;
    return municipios.value;
  }

  async function carregarFamilias() {
    if (carregado.value.familias) return familias.value;
    const res = await familiasApi.tree();
    familias.value = (res.data ?? [])
      .map((f) => ({ label: f.nome_familia, value: f.id }))
      .sort((a, b) => (a.label ?? '').localeCompare(b.label ?? '', 'pt-BR'));
    carregado.value.familias = true;
    return familias.value;
  }

  function invalidar() {
    carregado.value = {
      status: false,
      tipo: false,
      vinculo: false,
      motivo: false,
      parentesco: false,
      escolaridade: false,
      ocupacao: false,
      municipios: false,
      familias: false,
    };
  }

  return {
    status,
    tipo,
    vinculo,
    motivo,
    parentesco,
    escolaridade,
    ocupacao,
    municipios,
    familias,
    carregarStatus,
    carregarTipo,
    carregarVinculo,
    carregarMotivo,
    carregarParentesco,
    carregarEscolaridade,
    carregarOcupacao,
    carregarMunicipios,
    carregarFamilias,
    invalidar,
  };
});