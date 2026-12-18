import { http } from '@/api/http';

export const ocupacaoApi = {
  /** GET /api/v1/ocupacoes?descricao=&codigo= */
  list(params = {}) {
    return http.get('/ocupacoes', { params });
  },

  /** GET /api/v1/ocupacoes/{id} */
  get(id) {
    return http.get(`/ocupacoes/${id}`);
  },

  /** PUT /api/v1/ocupacoes/{id} */
  update(id, payload) {
    return http.put(`/ocupacoes/${id}`, payload);
  },
};