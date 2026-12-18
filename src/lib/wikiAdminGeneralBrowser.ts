import type {
  UserBlockRecord,
  WikiPage,
  WikiRoleName,
  WikiRoleRecord,
} from '../types/wiki';

export type GeneralFsItemKind =
  | 'folder'
  | 'config-file'
  | 'user-file'
  | 'article-file';

export interface GeneralFileClassification {
  kind: GeneralFsItemKind;
  typeLabel:
    | 'Pasta'
    | 'Arquivo de configuração'
    | 'Arquivo de usuário'
    | 'Arquivo de artigo';
  mimeType:
    | 'inode/directory'
    | 'text/x-config'
    | 'application/x-minimowiki-user'
    | 'text/x-wiki';
  extension: string;
}

export type GeneralConfigFieldKey =
  | 'siteSubtitle'
  | 'welcomeNotice'
  | 'restrictEditsToStaff';

export interface GeneralFsItem {
  id: string;
  name: string;
  displayName: string;
  subtitle: string;
  path: string;
  parentPath: string;
  kind: GeneralFsItemKind;
  classification: GeneralFileClassification;
  statusLabel: string;
  configKey?: GeneralConfigFieldKey;
  roleRecord?: WikiRoleRecord;
  activeBlock?: UserBlockRecord | null;
  wikiPage?: WikiPage;
  sizeBytes: number;
}

export interface GeneralFolderListing {
  path: string;
  folderName: string;
  description: string;
  items: GeneralFsItem[];
}

export const GENERAL_CONFIG_PATH = '/configuracoes';
export const GENERAL_USERS_PATH = '/usuarios';
export const GENERAL_USERS_BLOCKED_PATH = '/usuarios/bloqueados';
export const GENERAL_PAGES_PATH = '/artigos';
export const GENERAL_PAGES_LOCKED_PATH = '/artigos/protegidos';

const ROLE_LABELS: Record<WikiRoleName, string> = {
  editor: 'Editor',
  burocrata: 'Burocrata',
  administrador: 'Administrador',
};

export function classifyGeneralFolder(): GeneralFileClassification {
  return {
    kind: 'folder',
    typeLabel: 'Pasta',
    mimeType: 'inode/directory',
    extension: '',
  };
}

export function classifyGeneralConfigFile(): GeneralFileClassification {
  return {
    kind: 'config-file',
    typeLabel: 'Arquivo de configuração',
    mimeType: 'text/x-config',
    extension: '.cfg',
  };
}

export function classifyGeneralUserFile(): GeneralFileClassification {
  return {
    kind: 'user-file',
    typeLabel: 'Arquivo de usuário',
    mimeType: 'application/x-minimowiki-user',
    extension: '.usr',
  };
}

export function classifyGeneralArticleFile(): GeneralFileClassification {
  return {
    kind: 'article-file',
    typeLabel: 'Arquivo de artigo',
    mimeType: 'text/x-wiki',
    extension: '.wiki',
  };
}

export function normalizeGeneralExplorerPath(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/\\/g, '/')
    .replace(/\/+/g, '/')
    .replace(/\/+$/, '')
    .toLowerCase();

  if (!cleaned || cleaned === '/') return '/';
  const norm = cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
  if (norm === '/configuracoes' || norm === '/configurações') {
    return GENERAL_CONFIG_PATH;
  }
  if (norm === '/usuarios' || norm === '/usuários') {
    return GENERAL_USERS_PATH;
  }
  if (norm === '/usuarios/bloqueados' || norm === '/usuários/bloqueados') {
    return GENERAL_USERS_BLOCKED_PATH;
  }
  if (norm === '/artigos') return GENERAL_PAGES_PATH;
  if (norm === '/artigos/protegidos') return GENERAL_PAGES_LOCKED_PATH;
  return GENERAL_CONFIG_PATH;
}

export function getGeneralExplorerParentPath(path: string): string {
  const norm = normalizeGeneralExplorerPath(path);
  if (norm === '/') return '/';
  if (norm === GENERAL_USERS_BLOCKED_PATH) return GENERAL_USERS_PATH;
  if (norm === GENERAL_PAGES_LOCKED_PATH) return GENERAL_PAGES_PATH;
  return '/';
}

function toSafeSlugBase(raw: string, fallback: string): string {
  const clean = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return clean || fallback;
}

export interface BuildGeneralBrowserParams {
  siteSubtitle: string;
  welcomeNotice: string;
  restrictEditsToStaff: boolean;
  roles: WikiRoleRecord[];
  blocksByUid: Map<string, UserBlockRecord>;
  pages: WikiPage[];
}

export function listGeneralExplorerFolder(
  rawPath: string,
  params: BuildGeneralBrowserParams
): GeneralFolderListing {
  const path = normalizeGeneralExplorerPath(rawPath);
  const {
    siteSubtitle,
    welcomeNotice,
    restrictEditsToStaff,
    roles,
    blocksByUid,
    pages,
  } = params;

  const blockedRoles = roles.filter((r) => blocksByUid.has(r.uid));
  const lockedPages = pages.filter((p) => p.isLocked);

  if (path === '/') {
    const folderClass = classifyGeneralFolder();
    return {
      path: '/',
      folderName: 'Gestão Geral do Wiki',
      description:
        'Diretório raiz das configurações gerais, usuários e cargos, e moderação de artigos.',
      items: [
        {
          id: 'dir-configuracoes',
          name: 'configuracoes',
          displayName: 'Configurações gerais do Wiki',
          subtitle: '3 arquivos de configuração institucional',
          path: GENERAL_CONFIG_PATH,
          parentPath: '/',
          kind: 'folder',
          classification: folderClass,
          statusLabel: '3 arquivos',
          sizeBytes: 0,
        },
        {
          id: 'dir-usuarios',
          name: 'usuarios',
          displayName: 'Gestão de usuários e cargos',
          subtitle: `${roles.length} usuário(s) · ${blockedRoles.length} bloqueado(s)`,
          path: GENERAL_USERS_PATH,
          parentPath: '/',
          kind: 'folder',
          classification: folderClass,
          statusLabel: `${roles.length} usuários`,
          sizeBytes: 0,
        },
        {
          id: 'dir-artigos',
          name: 'artigos',
          displayName: 'Moderação e proteção de artigos',
          subtitle: `${pages.length} artigo(s) · ${lockedPages.length} protegida(s)`,
          path: GENERAL_PAGES_PATH,
          parentPath: '/',
          kind: 'folder',
          classification: folderClass,
          statusLabel: `${pages.length} artigos`,
          sizeBytes: 0,
        },
      ],
    };
  }

  if (path === GENERAL_CONFIG_PATH) {
    const cfgClass = classifyGeneralConfigFile();
    return {
      path: GENERAL_CONFIG_PATH,
      folderName: 'configuracoes',
      description:
        'Configurações gerais do Wiki classificadas como Arquivo de configuração (.cfg).',
      items: [
        {
          id: 'cfg-subtitle',
          name: 'subtitulo-institucional.cfg',
          displayName: 'Subtítulo institucional',
          subtitle: siteSubtitle.trim() || '(vazio)',
          path: `${GENERAL_CONFIG_PATH}/subtitulo-institucional.cfg`,
          parentPath: GENERAL_CONFIG_PATH,
          kind: 'config-file',
          classification: cfgClass,
          statusLabel: siteSubtitle.trim() ? 'Definido' : 'Vazio',
          configKey: 'siteSubtitle',
          sizeBytes: Math.max(64, new Blob([siteSubtitle]).size + 42),
        },
        {
          id: 'cfg-notice',
          name: 'aviso-editorial-principal.cfg',
          displayName: 'Aviso editorial na página principal',
          subtitle:
            welcomeNotice.trim() || 'Nenhum aviso exibido na página principal',
          path: `${GENERAL_CONFIG_PATH}/aviso-editorial-principal.cfg`,
          parentPath: GENERAL_CONFIG_PATH,
          kind: 'config-file',
          classification: cfgClass,
          statusLabel: welcomeNotice.trim() ? 'Ativo' : 'Opcional (vazio)',
          configKey: 'welcomeNotice',
          sizeBytes: Math.max(64, new Blob([welcomeNotice]).size + 48),
        },
        {
          id: 'cfg-restrict',
          name: 'restricao-edicao-equipe.cfg',
          displayName: 'Restringir criação e edição à equipe',
          subtitle: restrictEditsToStaff
            ? 'Somente administradores e burocratas podem criar/editar'
            : 'Editores comuns podem criar e editar normalmente',
          path: `${GENERAL_CONFIG_PATH}/restricao-edicao-equipe.cfg`,
          parentPath: GENERAL_CONFIG_PATH,
          kind: 'config-file',
          classification: cfgClass,
          statusLabel: restrictEditsToStaff ? 'Restrito à equipe' : 'Aberto',
          configKey: 'restrictEditsToStaff',
          sizeBytes: 96,
        },
      ],
    };
  }

  if (path === GENERAL_USERS_PATH || path === GENERAL_USERS_BLOCKED_PATH) {
    const userClass = classifyGeneralUserFile();
    const folderClass = classifyGeneralFolder();
    const isBlockedView = path === GENERAL_USERS_BLOCKED_PATH;
    const targetRoles = isBlockedView ? blockedRoles : roles;

    const folderItems: GeneralFsItem[] = isBlockedView
      ? []
      : [
          {
            id: 'dir-usuarios-bloqueados',
            name: 'bloqueados',
            displayName: 'Usuários com bloqueio ativo',
            subtitle: `${blockedRoles.length} colaborador(es) bloqueado(s)`,
            path: GENERAL_USERS_BLOCKED_PATH,
            parentPath: GENERAL_USERS_PATH,
            kind: 'folder',
            classification: folderClass,
            statusLabel: `${blockedRoles.length} itens`,
            sizeBytes: 0,
          },
        ];

    const userItems: GeneralFsItem[] = targetRoles.map((r) => {
      const block = blocksByUid.get(r.uid) ?? null;
      const filename = `${toSafeSlugBase(r.displayName, r.uid.slice(0, 8))}.usr`;
      const sizeBytes = Math.max(
        128,
        JSON.stringify({
          uid: r.uid,
          displayName: r.displayName,
          role: r.role,
          blocked: Boolean(block),
        }).length
      );
      return {
        id: `usr-${r.uid}`,
        name: filename,
        displayName: r.displayName,
        subtitle: `${ROLE_LABELS[r.role]} · ${r.uid.slice(0, 12)}…`,
        path: `${path}/${filename}`,
        parentPath: path,
        kind: 'user-file',
        classification: userClass,
        statusLabel: block
          ? `Bloqueado (${block.durationLabel})`
          : `${ROLE_LABELS[r.role]} · Ativo`,
        roleRecord: r,
        activeBlock: block,
        sizeBytes,
      };
    });

    return {
      path,
      folderName: isBlockedView ? 'bloqueados' : 'usuarios',
      description: isBlockedView
        ? 'Contas atualmente bloqueadas temporariamente, classificadas como Arquivo de usuário (.usr).'
        : 'Colaboradores registrados e seus cargos/bloqueios, classificados como Arquivo de usuário (.usr).',
      items: [...folderItems, ...userItems],
    };
  }

  const isLockedView = path === GENERAL_PAGES_LOCKED_PATH;
  const targetPages = isLockedView ? lockedPages : pages;
  const articleClass = classifyGeneralArticleFile();
  const folderClass = classifyGeneralFolder();

  const pageFolders: GeneralFsItem[] = isLockedView
    ? []
    : [
        {
          id: 'dir-artigos-protegidos',
          name: 'protegidos',
          displayName: 'Páginas protegidas',
          subtitle: `${lockedPages.length} página(s) protegida(s) contra edição comum`,
          path: GENERAL_PAGES_LOCKED_PATH,
          parentPath: GENERAL_PAGES_PATH,
          kind: 'folder',
          classification: folderClass,
          statusLabel: `${lockedPages.length} itens`,
          sizeBytes: 0,
        },
      ];

  const pageItems: GeneralFsItem[] = targetPages.map((p) => {
    const filename = `${toSafeSlugBase(p.slug, p.id)}.wiki`;
    return {
      id: `page-${p.id}`,
      name: filename,
      displayName: p.title,
      subtitle: `Autor: ${p.authorName} · /${p.slug}`,
      path: `${path}/${filename}`,
      parentPath: path,
      kind: 'article-file',
      classification: articleClass,
      statusLabel: `${p.isLocked ? 'Protegida' : 'Aberta'} · v${p.version}`,
      wikiPage: p,
      sizeBytes: Math.max(96, new Blob([p.content || p.title]).size),
    };
  });

  return {
    path,
    folderName: isLockedView ? 'protegidos' : 'artigos',
    description: isLockedView
      ? 'Artigos protegidos do MinimoWiki classificados como Arquivo de artigo (.wiki).'
      : 'Todos os artigos publicados para proteção, ER ou exclusão, classificados como Arquivo de artigo (.wiki).',
    items: [...pageFolders, ...pageItems],
  };
}
