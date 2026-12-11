import { http } from '@/api/http';

export const familiaStatusApi = {
  /** GET /api/v1/fam-status?descricao=&ativo= */
  list(params = {}) {
    return http.get('/fam-status', { params });
  },

  /** GET /api/v1/fam-status/{id} */
  get(id) {
    return http.get(`/fam-status/${id}`);
  },

  /** POST /api/v1/fam-status  { codigo, descricao, cor, ordem, permite_manual, ativo } */
  create(payload) {
    return http.post('/fam-status', payload);
  },

  /** PUT /api/v1/fam-status/{id} */
  update(id, payload) {
    return http.put(`/fam-status/${id}`, payload);
  },

  /** DELETE /api/v1/fam-status/{id} */
  remove(id) {
    return http.delete(`/fam-status/${id}`);
  },
};