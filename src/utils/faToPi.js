/**
 * Conversão de ícones legados (Font Awesome) para PrimeIcons (Sakai).
 * O banco legado grava fa-*; o padrão novo é pi pi-*.
 */

const FALLBACK = 'pi pi-question-circle';

/** Mapa fa-* → pi pi-* (só os que o legado usa). */
const MAP_FA = {
  'fa-cog': 'pi pi-cog',
  'fa-cogs': 'pi pi-cog',
  'fa-file': 'pi pi-file',
  'fa-pencil': 'pi pi-pencil',
  'fa-pencil-square-o': 'pi pi-pencil',
  'fa-lock': 'pi pi-lock',
  'fa-users': 'pi pi-users',
  'fa-user': 'pi pi-user',
  'fa-user-circle': 'pi pi-user',
  'fa-address-card': 'pi pi-id-card',
  'fa-id-card-o': 'pi pi-id-card',
  'fa-map-o': 'pi pi-map',
  'fa-map-marker': 'pi pi-map-marker',
  'fa-thermometer': 'pi pi-chart-line',
  'fa-barcode': 'pi pi-barcode',
  'fa-qrcode': 'pi pi-qrcode',
  'fa-camera': 'pi pi-camera',
  'fa-calendar': 'pi pi-calendar',
  'fa-calendar-o': 'pi pi-calendar',
  'fa-print': 'pi pi-print',
  'fa-comments': 'pi pi-comments',
  'fa-upload': 'pi pi-upload',
  'fa-university': 'pi pi-building-columns',
  'fa-graduation-cap': 'pi pi-graduation-cap',
  'fa-gavel': 'pi pi-briefcase',
  'fa-building': 'pi pi-building',
  'fa-heartbeat': 'pi pi-heart',
  'fa-handshake-o': 'pi pi-users',
  'fa-arrow-circle-up': 'pi pi-arrow-up',
  'fa-arrow-circle-down': 'pi pi-arrow-down',
  'fa-cubes': 'pi pi-box',
  'fa-archive': 'pi pi-box',
  'fa-truck': 'pi pi-truck',
  'fa-cutlery': 'pi pi-heart',
  'fa-money': 'pi pi-money-bill',
  'fa-dollar': 'pi pi-dollar',
  'fa-credit-card': 'pi pi-credit-card',
  'fa-tags': 'pi pi-tags',
};

/**
 * Lista ampla de PrimeIcons disponíveis (curada, com labels pt-BR).
 * Fonte: https://primevue.org/icons/ (v6+). pi-fw foi removido na v6.
 */
const PRIME_ICONS = [
  // Ações / navegação
  ['pi pi-home', 'Início'],
  ['pi pi-search', 'Buscar'],
  ['pi pi-plus', 'Adicionar'],
  ['pi pi-minus', 'Remover'],
  ['pi pi-pencil', 'Editar'],
  ['pi pi-trash', 'Excluir'],
  ['pi pi-check', 'Confirmar'],
  ['pi pi-times', 'Cancelar'],
  ['pi pi-save', 'Salvar'],
  ['pi pi-download', 'Baixar'],
  ['pi pi-upload', 'Enviar'],
  ['pi pi-refresh', 'Atualizar'],
  ['pi pi-sync', 'Sincronizar'],
  ['pi pi-filter', 'Filtrar'],
  ['pi pi-sort', 'Ordenar'],
  ['pi pi-print', 'Imprimir'],
  ['pi pi-file-export', 'Exportar'],
  ['pi pi-file-import', 'Importar'],
  ['pi pi-eye', 'Visualizar'],
  ['pi pi-eye-slash', 'Ocultar'],
  ['pi pi-lock', 'Bloquear'],
  ['pi pi-unlock', 'Desbloquear'],
  ['pi pi-sign-in', 'Entrar'],
  ['pi pi-sign-out', 'Sair'],
  ['pi pi-power-off', 'Desligar'],

  // Pessoas / organizações
  ['pi pi-user', 'Usuário'],
  ['pi pi-users', 'Usuários'],
  ['pi pi-user-plus', 'Adicionar usuário'],
  ['pi pi-user-minus', 'Remover usuário'],
  ['pi pi-user-edit', 'Editar usuário'],
  ['pi pi-id-card', 'Crachá'],
  ['pi pi-shield', 'Segurança'],
  ['pi pi-building', 'Edifício'],
  ['pi pi-building-columns', 'Instituição'],
  ['pi pi-briefcase', 'Trabalho'],
  ['pi pi-sitemap', 'Organograma'],

  // Arquivos / dados
  ['pi pi-file', 'Arquivo'],
  ['pi pi-file-edit', 'Editar arquivo'],
  ['pi pi-file-pdf', 'PDF'],
  ['pi pi-file-excel', 'Excel'],
  ['pi pi-folder', 'Pasta'],
  ['pi pi-folder-open', 'Pasta aberta'],
  ['pi pi-database', 'Banco de dados'],
  ['pi pi-table', 'Tabela'],
  ['pi pi-list', 'Lista'],
  ['pi pi-box', 'Caixa'],
  ['pi pi-tags', 'Etiquetas'],
  ['pi pi-tag', 'Etiqueta'],
  ['pi pi-clipboard', 'Prancheta'],
  ['pi pi-book', 'Livro'],
  ['pi pi-bookmark', 'Marcador'],

  // Comunicação
  ['pi pi-envelope', 'E-mail'],
  ['pi pi-inbox', 'Caixa de entrada'],
  ['pi pi-send', 'Enviar'],
  ['pi pi-comments', 'Comentários'],
  ['pi pi-comment', 'Comentário'],
  ['pi pi-phone', 'Telefone'],
  ['pi pi-megaphone', 'Anúncio'],
  ['pi pi-bell', 'Notificação'],

  // Tempo / calendário
  ['pi pi-calendar', 'Calendário'],
  ['pi pi-calendar-plus', 'Novo evento'],
  ['pi pi-calendar-times', 'Evento cancelado'],
  ['pi pi-clock', 'Relógio'],
  ['pi pi-history', 'Histórico'],

  // Localização / mapa
  ['pi pi-map', 'Mapa'],
  ['pi pi-map-marker', 'Localização'],
  ['pi pi-compass', 'Bússola'],
  ['pi pi-globe', 'Global'],

  // Status / alertas
  ['pi pi-info-circle', 'Informação'],
  ['pi pi-question-circle', 'Ajuda'],
  ['pi pi-exclamation-circle', 'Atenção'],
  ['pi pi-exclamation-triangle', 'Alerta'],
  ['pi pi-check-circle', 'Sucesso'],
  ['pi pi-times-circle', 'Erro'],
  ['pi pi-ban', 'Proibido'],
  ['pi pi-star', 'Favorito'],
  ['pi pi-star-fill', 'Favorito (preenchido)'],
  ['pi pi-heart', 'Coração'],
  ['pi pi-heart-fill', 'Coração (preenchido)'],
  ['pi pi-flag', 'Sinalizar'],

  // Mídia
  ['pi pi-image', 'Imagem'],
  ['pi pi-images', 'Imagens'],
  ['pi pi-camera', 'Câmera'],
  ['pi pi-video', 'Vídeo'],
  ['pi pi-play', 'Reproduzir'],
  ['pi pi-pause', 'Pausar'],
  ['pi pi-microphone', 'Microfone'],

  // Financeiro
  ['pi pi-dollar', 'Dólar'],
  ['pi pi-euro', 'Euro'],
  ['pi pi-money-bill', 'Dinheiro'],
  ['pi pi-credit-card', 'Cartão'],
  ['pi pi-wallet', 'Carteira'],
  ['pi pi-chart-line', 'Gráfico (linha)'],
  ['pi pi-chart-bar', 'Gráfico (barra)'],
  ['pi pi-chart-pie', 'Gráfico (pizza)'],

  // Tecnologia
  ['pi pi-cog', 'Configuração'],
  ['pi pi-wrench', 'Ferramenta'],
  ['pi pi-server', 'Servidor'],
  ['pi pi-cloud', 'Nuvem'],
  ['pi pi-cloud-upload', 'Upload nuvem'],
  ['pi pi-cloud-download', 'Download nuvem'],
  ['pi pi-desktop', 'Desktop'],
  ['pi pi-mobile', 'Celular'],
  ['pi pi-tablet', 'Tablet'],
  ['pi pi-wifi', 'Wi-Fi'],
  ['pi pi-link', 'Link'],
  ['pi pi-qrcode', 'QR Code'],
  ['pi pi-barcode', 'Código de barras'],

  // Transporte
  ['pi pi-truck', 'Caminhão'],
  ['pi pi-car', 'Carro'],
  ['pi pi-shopping-cart', 'Carrinho'],

  // Diversos
  ['pi pi-th-large', 'Grade'],
  ['pi pi-thumbs-up', 'Positivo'],
  ['pi pi-thumbs-down', 'Negativo'],
  ['pi pi-share-alt', 'Compartilhar'],
  ['pi pi-external-link', 'Link externo'],
  ['pi pi-arrow-up', 'Seta cima'],
  ['pi pi-arrow-down', 'Seta baixo'],
  ['pi pi-arrow-left', 'Seta esquerda'],
  ['pi pi-arrow-right', 'Seta direita'],
  ['pi pi-angle-up', 'Ângulo cima'],
  ['pi pi-angle-down', 'Ângulo baixo'],
  ['pi pi-bars', 'Menu'],
  ['pi pi-circle', 'Círculo'],
  ['pi pi-circle-fill', 'Círculo preenchido'],
  ['pi pi-check-square', 'Caixa marcada'],
  ['pi pi-align-left', 'Alinhar esquerda'],
  ['pi pi-prime', 'Prime'],
  ['pi pi-github', 'GitHub'],
];

/**
 * @param {string|null|undefined} icone
 * @returns {string|null}
 */
export function faToPi(icone) {
  if (!icone) return null;
  const limpo = String(icone).trim();
  if (!limpo) return null;

  // Remove pi-fw obsoleto (não existe na v6)
  const normalizado = limpo.replace(/\bpi-fw\b/g, '').replace(/\s+/g, ' ').trim();

  if (normalizado.startsWith('pi ')) return normalizado;
  if (normalizado.startsWith('pi-')) return `pi ${normalizado}`;

  return MAP_FA[normalizado] ?? FALLBACK;
}

/**
 * Opções para o Select do formulário.
 * label = nome legível; value = classe PrimeIcons.
 * Ordenado alfabeticamente pelo label.
 */
export const ICONES_OPTIONS = PRIME_ICONS
  .map(([value, label]) => ({ value, label }))
  .sort((a, b) => a.label.localeCompare(b.label));