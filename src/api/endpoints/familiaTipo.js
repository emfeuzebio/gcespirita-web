import { http } from '@/api/http';

export const familiaTipoApi = {
  /** GET /api/v1/fam-tipos?descricao=&ativo= */
  list(params = {}) {
    return http.get('/fam-tipos', { params });
  },

  /** GET /api/v1/fam-tipos/{id} */
  get(id) {
    return http.get(`/fam-tipos/${id}`);
  },

  /** POST /api/v1/fam-tipos  { codigo, descricao, ordem, ativo } */
  create(payload) {
    return http.post('/fam-tipos', payload);
  },

  /** PUT /api/v1/fam-tipos/{id} */
  update(id, payload) {
    return http.put(`/fam-tipos/${id}`, payload);
  },

  /** DELETE /api/v1/fam-tipos/{id} */
  remove(id) {
    return http.delete(`/fam-tipos/${id}`);
  },
};