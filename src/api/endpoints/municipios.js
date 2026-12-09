import { http } from '@/api/http';

export const municipiosApi = {
  /** GET /api/v1/municipios?uf=&q=&ativo= */
  list(params = {}) {
    return http.get('/municipios', { params });
  },

  /** GET /api/v1/municipios/{id} */
  get(id) {
    return http.get(`/municipios/${id}`);
  },

  /** POST /api/v1/municipios  { codigo_ibge, nome, uf, latitude, longitude, categoria, ativo } */
  create(payload) {
    return http.post('/municipios', payload);
  },

  /** PUT /api/v1/municipios/{id} */
  update(id, payload) {
    return http.put(`/municipios/${id}`, payload);
  },

  /** DELETE /api/v1/municipios/{id} */
  remove(id) {
    return http.delete(`/municipios/${id}`);
  },
};