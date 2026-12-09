// src/utils/menuNormalizer.js

const FA_TO_PI_MAP = {
  'fa-user': 'pi pi-user',
  'fa-address-card': 'pi pi-id-card',
  'fa-id-card-o': 'pi pi-id-card',
  'fa-map-o': 'pi pi-map',
  'fa-map-marker': 'pi pi-map-marker',
  'fa-cog': 'pi pi-cog',
  'fa-users': 'pi pi-users',
  'fa-lock': 'pi pi-lock',
  'fa-file': 'pi pi-file',
  'fa-pencil': 'pi pi-pencil',
  'fa-briefcase': 'pi pi-briefcase',
};

export function normalizeMenuIcon(icone, tipo = 'item') {
  if (typeof icone === 'string' && icone.trim() !== '') {
    const clean = icone.trim();
    if (clean.startsWith('pi ')) {
      return clean;
    }

    const token = clean
      .replace(/^(fa-solid|fa-regular|fa-brands|fas|far|fal|fab|fa)\s+/i, '')
      .trim();

    if (FA_TO_PI_MAP[token]) {
      return FA_TO_PI_MAP[token];
    }
  }

  return tipo === 'grupo' ? 'pi pi-folder' : 'pi pi-circle';
}

export function normalizeMenuRoute(rota) {
  if (typeof rota !== 'string') {
    return null;
  }

  const clean = rota.trim();
  if (!clean || clean === '#') {
    return null;
  }

  return clean.startsWith('/') ? clean : `/${clean}`;
}

export function normalizeMenuTree(nodes = []) {
  if (!Array.isArray(nodes)) {
    return [];
  }

  return nodes.map((node) => {
    const tipo = node.tipo || 'item';
    const children = normalizeMenuTree(node.children || []);
    const rota = normalizeMenuRoute(node.rota);
    const hasChildren = children.length > 0;
    const isGroup = tipo === 'grupo' || (hasChildren && !rota);

    return {
      id: node.id,
      moduloId: node.modulo_id ?? null,
      parentId: node.parent_id ?? null,
      ordem: node.ordem ?? 0,
      titulo: node.titulo ?? '',
      icone: normalizeMenuIcon(node.icone, isGroup ? 'grupo' : 'item'),
      rota: isGroup ? null : rota,
      tipo: isGroup ? 'grupo' : 'item',
      navegavel: !isGroup && Boolean(rota),
      children,
    };
  });
}