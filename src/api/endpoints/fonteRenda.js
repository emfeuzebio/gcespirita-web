import { http } from '@/api/http';

export const fonteRendaApi = {
  /** GET /api/v1/fam-fontes-renda?descricao=&ativo=&considera_para_renda=&tipo_valor= */
  list(params = {}) {
    return http.get('/fam-fontes-renda', { params });
  },

  /** GET /api/v1/fam-fontes-renda/{id} */
  get(id) {
    return http.get(`/fam-fontes-renda/${id}`);
  },

  /** POST /api/v1/fam-fontes-renda  { codigo, descricao, conceito, tipo_valor, valor_referencia, valor_minimo, valor_maximo, permite_acrescimo, parametro_origem, considera_para_renda, ativo } */
  create(payload) {
    return http.post('/fam-fontes-renda', payload);
  },

  /** PUT /api/v1/fam-fontes-renda/{id} */
  update(id, payload) {
    return http.put(`/fam-fontes-renda/${id}`, payload);
  },

  /** DELETE /api/v1/fam-fontes-renda/{id} */
  remove(id) {
    return http.delete(`/fam-fontes-renda/${id}`);
  },
};