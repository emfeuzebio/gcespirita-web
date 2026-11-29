import { http } from '@/api/http';

export const authApi = {
  login({ email, senha }) {
    return http.post('/auth/login', { email, senha });
  },
  logout() {
    return http.post('/auth/logout');
  },
  me() {
    return http.get('/auth/me');
  },
  definirSenha(email, token, novaSenha, confirmacao) {
    return http.post('/auth/definir-senha', {
      email,
      token,
      nova_senha: novaSenha,
      nova_senha_confirmation: confirmacao,
    });
  },
  esqueciSenha(email) {
    return http.post('/auth/esqueci-senha', { email });
  },
  resetarSenha(email, token, novaSenha, confirmacao) {
    return http.post('/auth/resetar-senha', {
      email,
      token,
      nova_senha: novaSenha,
      nova_senha_confirmation: confirmacao,
    });
  },
};