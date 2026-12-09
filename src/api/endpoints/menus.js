import { http } from '@/api/http';

export const menusApi = {
  /** GET /api/v1/acl/menus — retorna árvore (nós com children) */
  list() {
    return http.get('/acl/menus');
  },

  /** GET /api/v1/acl/menus/{id} */
  get(id) {
    return http.get(`/acl/menus/${id}`);
  },

  /** POST /api/v1/acl/menus  { modulo_id, parent_id, ordem, titulo, icone, rota, tipo, ativo } */
  create(payload) {
    return http.post('/acl/menus', payload);
  },

  /** PUT /api/v1/acl/menus/{id}  { modulo_id, parent_id, ordem, titulo, icone, rota, tipo, ativo } */
  update(id, payload) {
    return http.put(`/acl/menus/${id}`, payload);
  },

  /** DELETE /api/v1/acl/menus/{id} */
  remove(id) {
    return http.delete(`/acl/menus/${id}`);
  },

  // ─────────────────────────────────────────────────────────────
  // Vínculo Menu × Perfil (aba "Permissões por Perfil")
  // ─────────────────────────────────────────────────────────────

  getPerfis(menuId) {
    return http.get(`/acl/menus/${menuId}/perfis`);
  },

  vincularPerfil(menuId, perfilId) {
    return http.post(`/acl/menus/${menuId}/perfis`, {
      perfil_id: perfilId,
      ativo: 'SIM',
    });
  },

  desvincularPerfil(menuId, perfilId) {
    return http.post(`/acl/menus/${menuId}/perfis`, {
      perfil_id: perfilId,
      ativo: 'NAO',
    });
  },

  // ─────────────────────────────────────────────────────────────
  // Vínculo Menu × Organização (aba "Menus por Organização")
  // ─────────────────────────────────────────────────────────────

  getPorOrganizacao(orgId) {
    return http.get(`/acl/organizacoes/${orgId}/menus`);
  },

  setAtivoOrganizacao(orgId, menuId, ativo) {
    return http.put(`/acl/organizacoes/${orgId}/menus/${menuId}`, { ativo });
  },
};