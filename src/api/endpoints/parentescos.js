import { http } from '@/api/http';

export const parentescosApi = {
  /** GET /api/v1/parentescos?descricao=&ativo= */
  list(params = {}) {
    return http.get('/parentescos', { params });
  },

  /** GET /api/v1/parentescos/{id} */
  get(id) {
    return http.get(`/parentescos/${id}`);
  },

  /** POST /api/v1/parentescos  { descricao, ativo } */
  create(payload) {
    return http.post('/parentescos', payload);
  },

  /** PUT /api/v1/parentescos/{id} */
  update(id, payload) {
    return http.put(`/parentescos/${id}`, payload);
  },

  /** DELETE /api/v1/parentescos/{id} */
  remove(id) {
    return http.delete(`/parentescos/${id}`);
  },
};