import { http } from '@/api/http';

export const pessoasApi = {
  /** GET /api/v1/fam-pessoas?familia_id=&nome=&status_id=&parentesco_id=&is_responsavel_familiar= */
  list(params = {}) {
    return http.get('/fam-pessoas', { params });
  },

  /** GET /api/v1/fam-pessoas/{id} */
  get(id) {
    return http.get(`/fam-pessoas/${id}`);
  },

  /** POST /api/v1/fam-pessoas */
  create(payload) {
    return http.post('/fam-pessoas', payload);
  },

  /** PUT /api/v1/fam-pessoas/{id} */
  update(id, payload) {
    return http.put(`/fam-pessoas/${id}`, payload);
  },

  /** DELETE /api/v1/fam-pessoas/{id} */
  remove(id) {
    return http.delete(`/fam-pessoas/${id}`);
  },

  /** GET /api/v1/fam-familias/{id}/membros */
  membros(familiaId) {
    return http.get(`/fam-familias/${familiaId}/membros`);
  },
};