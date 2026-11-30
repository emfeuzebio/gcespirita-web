import { http } from '@/api/http';

export const servicosApi = {
  list(params) {
    return http.get('/servicos', { params });
  },
  get(id) {
    return http.get(`/servicos/${id}`);
  },
  create(payload) {
    return http.post('/servicos', payload);
  },
  update(id, payload) {
    return http.put(`/servicos/${id}`, payload);
  },
  remove(id) {
    return http.delete(`/servicos/${id}`);
  },
};