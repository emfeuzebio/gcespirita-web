import { http } from '@/api/http';

export const motivoDesligamentoApi = {
  /** GET /api/v1/fam-motivos-desligamento?descricao=&ativo=&terminal= */
  list(params = {}) {
    return http.get('/fam-motivos-desligamento', { params });
  },

  /** GET /api/v1/fam-motivos-desligamento/{id} */
  get(id) {
    return http.get(`/fam-motivos-desligamento/${id}`);
  },

  /** POST /api/v1/fam-motivos-desligamento  { codigo, descricao, terminal, permite_transferencia, ordem, ativo } */
  create(payload) {
    return http.post('/fam-motivos-desligamento', payload);
  },

  /** PUT /api/v1/fam-motivos-desligamento/{id} */
  update(id, payload) {
    return http.put(`/fam-motivos-desligamento/${id}`, payload);
  },

  /** DELETE /api/v1/fam-motivos-desligamento/{id} */
  remove(id) {
    return http.delete(`/fam-motivos-desligamento/${id}`);
  },
};