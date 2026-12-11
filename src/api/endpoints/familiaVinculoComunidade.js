import { http } from '@/api/http';

export const familiaVinculoComunidadeApi = {
  /** GET /api/v1/fam-vinculos?descricao=&ativo= */
  list(params = {}) {
    return http.get('/fam-vinculos', { params });
  },

  /** GET /api/v1/fam-vinculos/{id} */
  get(id) {
    return http.get(`/fam-vinculos/${id}`);
  },

  /** POST /api/v1/fam-vinculos  { codigo, descricao, ordem, ativo } */
  create(payload) {
    return http.post('/fam-vinculos', payload);
  },

  /** PUT /api/v1/fam-vinculos/{id} */
  update(id, payload) {
    return http.put(`/fam-vinculos/${id}`, payload);
  },

  /** DELETE /api/v1/fam-vinculos/{id} */
  remove(id) {
    return http.delete(`/fam-vinculos/${id}`);
  },
};