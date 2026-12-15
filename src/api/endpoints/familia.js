import { http } from '@/api/http';

export const familiasApi = {
  /** GET /api/v1/fam-familias?nome_familia=&status_id=&nivel_vulnerabilidade=&municipio_id= */
  list(params = {}) {
    return http.get('/fam-familias', { params });
  },

  /** GET /api/v1/fam-familias/tree?todas=1 */
  tree(params = {}) {
    return http.get('/fam-familias/tree', { params });
  },

  /** GET /api/v1/fam-familias/{id}/membros */
  membros(id) {
    return http.get(`/fam-familias/${id}/membros`);
  },

  /** GET /api/v1/fam-familias/{id} */
  get(id) {
    return http.get(`/fam-familias/${id}`);
  },

  /** POST /api/v1/fam-familias */
  create(payload) {
    return http.post('/fam-familias', payload);
  },

  /** PUT /api/v1/fam-familias/{id} */
  update(id, payload) {
    return http.put(`/fam-familias/${id}`, payload);
  },

  /** DELETE /api/v1/fam-familias/{id} */
  remove(id) {
    return http.delete(`/fam-familias/${id}`);
  },
};