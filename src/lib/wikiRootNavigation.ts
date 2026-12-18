import type { TranslationMessages } from './i18n';

export type UnifiedNavSectionId =
  | 'home'
  | 'create'
  | 'import-en'
  | 'random'
  | 'recent'
  | 'user'
  | 'admin';

export type AdminSubSectionId =
  | 'overview'
  | 'general'
  | 'extensions'
  | 'user-talks'
  | 'account-check'
  | 'bot-check'
  | 'import-en'
  | 'db-browser';

export interface UnifiedNavItem {
  id: UnifiedNavSectionId;
  name: string;
  label: string;
  description: string;
  path: string;
  kind: 'folder' | 'shortcut';
  typeLabel: 'Pasta de navegação' | 'Atalho de aplicativo';
  mimeType: 'inode/directory' | 'application/x-minimowiki-shortcut';
  statusLabel: string;
}

export interface UnifiedAdminFolderItem {
  id: Exclude<AdminSubSectionId, 'overview'>;
  name: string;
  label: string;
  description: string;
  path: string;
}

export interface BuildRootNavParams {
  navigationMenuEnabled: boolean;
  canCreatePages: boolean;
  randomArticleEnabled: boolean;
  recentArticlesEnabled: boolean;
  userPageFullEnabled: boolean;
  isStaff: boolean;
  botVerificationEnabled: boolean;
  totalPagesCount: number;
  recentPagesCount: number;
  msg: TranslationMessages;
}

export function buildUnifiedRootNavItems(
  params: BuildRootNavParams
): UnifiedNavItem[] {
  const {
    navigationMenuEnabled,
    canCreatePages,
    randomArticleEnabled,
    recentArticlesEnabled,
    userPageFullEnabled,
    isStaff,
    totalPagesCount,
    recentPagesCount,
    msg,
  } = params;

  const items: UnifiedNavItem[] = [];

  if (navigationMenuEnabled) {
    items.push({
      id: 'home',
      name: 'pagina-principal',
      label: msg.homePage,
      description:
        'Página principal e navegador do Índice de artigos publicados do Wiki.',
      path: '/pagina-principal',
      kind: 'folder',
      typeLabel: 'Pasta de navegação',
      mimeType: 'inode/directory',
      statusLabel: `${totalPagesCount} artigo(s)`,
    });

    if (canCreatePages) {
      items.push({
        id: 'create',
        name: 'criar-pagina',
        label: msg.newPage,
        description: 'Editor para criação de um novo artigo enciclopédico.',
        path: '/criar-pagina',
        kind: 'shortcut',
        typeLabel: 'Atalho de aplicativo',
        mimeType: 'application/x-minimowiki-shortcut',
        statusLabel: 'Editor ativo',
      });

      items.push({
        id: 'import-en',
        name: 'importar-artigos',
        label: msg.importEnArticles,
        description:
          'Importador ao vivo, enciclopédia popular e conversor por URL.',
        path: '/importar-artigos',
        kind: 'folder',
        typeLabel: 'Pasta de navegação',
        mimeType: 'inode/directory',
        statusLabel: '3 subpastas',
      });
    }

    if (randomArticleEnabled) {
      items.push({
        id: 'random',
        name: 'artigo-aleatorio',
        label: msg.randomArticle,
        description:
          'Seleciona e abre imediatamente um artigo publicado aleatório.',
        path: '/artigo-aleatorio',
        kind: 'shortcut',
        typeLabel: 'Atalho de aplicativo',
        mimeType: 'application/x-minimowiki-shortcut',
        statusLabel: `${totalPagesCount} elegível(is)`,
      });
    }

    if (recentArticlesEnabled) {
      items.push({
        id: 'recent',
        name: 'artigos-recentes',
        label: msg.recentArticles,
        description:
          'Navegador de artigos ordenados das alterações e criações mais recentes.',
        path: '/artigos-recentes',
        kind: 'folder',
        typeLabel: 'Pasta de navegação',
        mimeType: 'inode/directory',
        statusLabel: `${recentPagesCount} artigo(s)`,
      });
    }
  }

  items.push({
    id: 'user',
    name: 'pagina-do-usuario',
    label: userPageFullEnabled ? msg.userPage : msg.privacyDataLgpdLink,
    description: userPageFullEnabled
      ? 'Apresentação pessoal, página de discussão, histórico de edições e privacidade LGPD.'
      : 'Central de privacidade, exportação JSON e exclusão de conta em conformidade LGPD.',
    path: '/pagina-do-usuario',
    kind: 'folder',
    typeLabel: 'Pasta de navegação',
    mimeType: 'inode/directory',
    statusLabel: userPageFullEnabled ? '4 subpastas' : 'Modo Privacidade',
  });

  if (isStaff) {
    items.push({
      id: 'admin',
      name: 'administracao',
      label: msg.wikiAdmin,
      description:
        'Gestão geral, extensões do sistema, discussões, contas fantoches, bots, importação e banco de dados.',
      path: '/administracao',
      kind: 'folder',
      typeLabel: 'Pasta de navegação',
      mimeType: 'inode/directory',
      statusLabel: params.botVerificationEnabled ? '7 módulos' : '6 módulos',
    });
  }

  return items;
}

export function buildAdminRootFolders(
  botVerificationEnabled: boolean
): UnifiedAdminFolderItem[] {
  const items: UnifiedAdminFolderItem[] = [
    {
      id: 'general',
      name: 'gestao-geral',
      label: 'Gestão Geral',
      description: 'Configurações institucionais, cargos de usuários, bloqueios e moderação de artigos.',
      path: '/administracao/gestao-geral',
    },
    {
      id: 'extensions',
      name: 'extensoes',
      label: 'Extensões',
      description: 'Aplicações editáveis em /sistema/extensões, bots e temas visuais.',
      path: '/administracao/extensoes',
    },
    {
      id: 'user-talks',
      name: 'discussoes',
      label: 'Discussões dos usuários',
      description: 'Panorama e pastas individuais de mensagens e decisões permanentes.',
      path: '/administracao/discussoes',
    },
    {
      id: 'account-check',
      name: 'verificacao-contas',
      label: 'Verificação de Contas (Fantoches)',
      description: 'Arquivos de avaliação técnica, comparador par a par e pareceres.',
      path: '/administracao/verificacao-contas',
    },
  ];

  if (botVerificationEnabled) {
    items.push({
      id: 'bot-check',
      name: 'verificacao-bots',
      label: 'Verificação por Bots',
      description: 'Aplicativos executáveis (.exe) em /sistema/bots para revisão automatizada.',
      path: '/administracao/verificacao-bots',
    });
  }

  items.push(
    {
      id: 'import-en',
      name: 'importar-artigos',
      label: 'Importar Artigos',
      description: 'Tendências ao vivo, enciclopédia popular e importação direta por URL.',
      path: '/administracao/importar-artigos',
    },
    {
      id: 'db-browser',
      name: 'banco-de-dados',
      label: 'Banco de Dados',
      description: 'Coleções do Firestore em pastas e documentos JSON classificados como arquivo texto.',
      path: '/administracao/banco-de-dados',
    }
  );

  return items;
}

export function adminTabToSlug(tab: AdminSubSectionId): string {
  switch (tab) {
    case 'overview':
      return '';
    case 'general':
      return 'gestao-geral';
    case 'extensions':
      return 'extensoes';
    case 'user-talks':
      return 'discussoes';
    case 'account-check':
      return 'verificacao-contas';
    case 'bot-check':
      return 'verificacao-bots';
    case 'import-en':
      return 'importar-artigos';
    case 'db-browser':
      return 'banco-de-dados';
  }
}

export function adminSlugToTab(slug: string): AdminSubSectionId | null {
  const clean = slug.trim().toLowerCase();
  if (!clean) return 'overview';
  if (clean === 'gestao-geral' || clean === 'geral' || clean === 'general') {
    return 'general';
  }
  if (clean === 'extensoes' || clean === 'extensões' || clean === 'extensions') {
    return 'extensions';
  }
  if (clean === 'discussoes' || clean === 'discussões' || clean === 'user-talks') {
    return 'user-talks';
  }
  if (
    clean === 'verificacao-contas' ||
    clean === 'fantoches' ||
    clean === 'account-check'
  ) {
    return 'account-check';
  }
  if (
    clean === 'verificacao-bots' ||
    clean === 'bots' ||
    clean === 'bot-check'
  ) {
    return 'bot-check';
  }
  if (clean === 'importar-artigos' || clean === 'import-en') {
    return 'import-en';
  }
  if (clean === 'banco-de-dados' || clean === 'db-browser' || clean === 'database') {
    return 'db-browser';
  }
  return null;
}

export interface ResolvedUnifiedPath {
  target: 'root' | 'search' | UnifiedNavSectionId;
  adminTab?: AdminSubSectionId;
  subPath: string;
}

export function resolveUnifiedPath(
  rawPath: string,
  options: {
    canCreatePages: boolean;
    randomArticleEnabled: boolean;
    recentArticlesEnabled: boolean;
    isStaff: boolean;
    botVerificationEnabled: boolean;
  }
): ResolvedUnifiedPath | null {
  const cleaned = rawPath
    .trim()
    .replace(/\\/g, '/')
    .replace(/\/+/g, '/')
    .replace(/\/+$/, '');

  if (!cleaned || cleaned === '/') {
    return { target: 'root', subPath: '/' };
  }

  const withSlash = cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
  const parts = withSlash.slice(1).split('/').filter(Boolean);
  const head = (parts[0] ?? '').toLowerCase();
  const rest = parts.length > 1 ? `/${parts.slice(1).join('/')}` : '/';

  if (head === 'pesquisa' || head === 'buscar' || head === 'search') {
    const queryPart = parts.slice(1).join(' ');
    return { target: 'search', subPath: decodeURIComponent(queryPart) };
  }
  if (
    head === 'pagina-principal' ||
    head === 'página-principal' ||
    head === 'home'
  ) {
    return { target: 'home', subPath: rest };
  }
  if (
    (head === 'criar-pagina' || head === 'nova-pagina') &&
    options.canCreatePages
  ) {
    return { target: 'create', subPath: '' };
  }
  if (head === 'importar-artigos' && options.canCreatePages) {
    return { target: 'import-en', subPath: rest };
  }
  if (head === 'artigo-aleatorio' && options.randomArticleEnabled) {
    return { target: 'random', subPath: '' };
  }
  if (head === 'artigos-recentes' && options.recentArticlesEnabled) {
    return { target: 'recent', subPath: rest };
  }
  if (head === 'pagina-do-usuario' || head === 'usuario' || head === 'usuário') {
    return { target: 'user', subPath: rest };
  }
  if ((head === 'administracao' || head === 'administração' || head === 'admin') && options.isStaff) {
    if (parts.length === 1) {
      return { target: 'admin', adminTab: 'overview', subPath: '/' };
    }
    const adminTab = adminSlugToTab(parts[1]);
    if (adminTab) {
      if (adminTab === 'bot-check' && !options.botVerificationEnabled) {
        return { target: 'admin', adminTab: 'overview', subPath: '/' };
      }
      const subRest = parts.length > 2 ? `/${parts.slice(2).join('/')}` : '/';
      return { target: 'admin', adminTab, subPath: subRest };
    }
    return { target: 'admin', adminTab: 'overview', subPath: '/' };
  }

  return null;
}

export function stripSectionPrefix(
  rawInput: string,
  sectionPrefix: string
): string {
  const cleaned = rawInput
    .trim()
    .replace(/\\/g, '/')
    .replace(/\/+/g, '/')
    .replace(/\/+$/, '');
  if (!cleaned || cleaned === '/') return '/';
  const norm = cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
  const lowerNorm = norm.toLowerCase();
  const lowerPrefix = sectionPrefix.toLowerCase();
  if (lowerNorm === lowerPrefix) return '/';
  if (lowerNorm.startsWith(`${lowerPrefix}/`)) {
    return norm.slice(sectionPrefix.length) || '/';
  }
  return norm;
}
