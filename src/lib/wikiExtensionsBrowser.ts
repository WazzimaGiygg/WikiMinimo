import type { WikiExtensionKey, WikiThemeId } from '../types/wiki';

export type ExtensionFsItemKind = 'folder' | 'editable-app';

export interface ExtensionFileClassification {
  kind: ExtensionFsItemKind;
  typeLabel: 'Pasta' | 'Arquivo de aplicação editável';
  mimeType: 'inode/directory' | 'application/x-minimowiki-app';
  extension: string;
}

export interface WikiExtensionMeta {
  key: WikiExtensionKey;
  filename: string;
  label: string;
  description: string;
  note?: string;
}

export interface ExtensionFsItem {
  id: string;
  name: string;
  subtitle: string;
  path: string;
  parentPath: string;
  kind: ExtensionFsItemKind;
  classification: ExtensionFileClassification;
  extensionKey?: WikiExtensionKey;
  meta?: WikiExtensionMeta;
  enabled?: boolean;
  sizeBytes: number;
}

export interface ExtensionFolderListing {
  path: string;
  folderName: string;
  description: string;
  items: ExtensionFsItem[];
}

export const SYSTEM_MAIN_PATH = '/sistema';
export const EXTENSIONS_PARENT_PATH = '/sistema/extensões';
export const EXTENSIONS_FOLDER_PATH = '/sistema/extensões/extensões';

export const WIKI_EXTENSION_METADATA: WikiExtensionMeta[] = [
  {
    key: 'categories',
    filename: 'categorias.app',
    label: 'Categorias',
    description:
      'Ativa o sistema completo de categorias nos artigos, no editor, no rodapé do site e nas páginas de listagem por categoria.',
  },
  {
    key: 'newPageLink',
    filename: 'nova-pagina.app',
    label: 'Link "Nova Página"',
    description:
      'Ativa os links e botões "Nova Página", "Criar primeira página" e criação por links vermelhos.',
  },
  {
    key: 'randomArticleLink',
    filename: 'artigo-aleatorio.app',
    label: 'Link "Artigo Aleatório"',
    description:
      'Ativa o link "Artigo Aleatório" no cabeçalho e no menu lateral para sortear páginas publicadas.',
  },
  {
    key: 'recentArticlesLink',
    filename: 'artigos-recentes.app',
    label: 'Link "Artigos recentes"',
    description:
      'Ativa o link e a listagem cronológica de "Artigos recentes".',
  },
  {
    key: 'userPageLink',
    filename: 'pagina-usuario.app',
    label: 'Página do usuário (exceto para o burocrata)',
    description:
      'Ativa o link e as abas editoriais da "Página do usuário" (apresentação pessoal, discussão e histórico de edições) para editores comuns.',
    note: 'Para burocratas permanece sempre ativa. Os recursos LGPD nunca são desativados.',
  },
  {
    key: 'sidebarCategoriesList',
    filename: 'categorias-menu.app',
    label: 'Lista das categorias no menu esquerdo',
    description:
      'Exibe a lista de categorias na barra lateral esquerda (depende também da extensão "Categorias" ativa).',
  },
  {
    key: 'sidebarPagesList',
    filename: 'paginas-menu.app',
    label: 'Lista de páginas no menu esquerdo',
    description:
      'Exibe a lista de páginas publicadas na barra lateral esquerda.',
  },
  {
    key: 'sidebarLanguagesList',
    filename: 'idiomas-menu.app',
    label: 'Lista de idiomas no menu esquerdo',
    description:
      'Exibe o seletor "Idioma na URL" (PT, EN, ES, FR, DE, IT e Todos) na barra lateral esquerda.',
  },
  {
    key: 'navigationMenu',
    filename: 'menu-navegacao.app',
    label: 'Menu de navegação',
    description:
      'Exibe os menus de navegação no cabeçalho superior e na seção "Navegação" do menu lateral esquerdo.',
    note: 'O acesso administrativo da equipe e o portal LGPD permanecem disponíveis mesmo com o menu desativado.',
  },
  {
    key: 'searchBox',
    filename: 'caixa-busca.app',
    label: 'Caixa de busca',
    description:
      'Exibe o campo de pesquisa na barra lateral esquerda para filtrar artigos.',
  },
  {
    key: 'templates',
    filename: 'predefinicoes.app',
    label: 'Predefinições',
    description:
      'Ativa o sistema de predefinições estilo Wikipédia ({{Info}}, {{Esboço}}, {{Carece de fontes}}, {{Citação}}, {{Navbox}}, transclusão de Predefinição:... e o botão {{ }} no editor).',
    note: 'Quando desativada, o seletor de predefinições é ocultado no editor e chamadas {{...}} são exibidas apenas como texto.',
  },
  {
    key: 'botVerification',
    filename: 'verificacao-bots.app',
    label: 'Bots de verificação automática',
    description:
      'Ativa os bots automáticos (FonteBot, EsbocoBot, EstiloBot e SegurancaBot) na criação de artigos e a aba "Verificação por Bots" na administração.',
    note: 'Quando desativada, novos artigos não recebem verificação automática nem notificações na discussão do criador.',
  },
  {
    key: 'themes',
    filename: 'temas.app',
    label: 'Temas visuais do Wiki-site',
    description:
      'Ativa o tema global configurado exclusivamente nesta tela administrativa (Editoriais, Windows Clássico e Jogos & Universos) para todos os usuários pelas extensões carregadas.',
    note: 'Quando desativada, todos os usuários permanecem no tema Branco Editorial padrão.',
  },
];

export function classifyExtensionAsEditableApp(): ExtensionFileClassification {
  return {
    kind: 'editable-app',
    typeLabel: 'Arquivo de aplicação editável',
    mimeType: 'application/x-minimowiki-app',
    extension: '.app',
  };
}

export function classifyExtensionDirectory(): ExtensionFileClassification {
  return {
    kind: 'folder',
    typeLabel: 'Pasta',
    mimeType: 'inode/directory',
    extension: '',
  };
}

export function normalizeExtensionExplorerPath(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/\\/g, '/')
    .replace(/\/+/g, '/')
    .replace(/\/+$/, '')
    .toLowerCase();

  if (!cleaned || cleaned === '/') return '/';
  if (cleaned === '/sistema' || cleaned === 'sistema') {
    return SYSTEM_MAIN_PATH;
  }
  if (
    cleaned === '/sistema/extensoes' ||
    cleaned === '/sistema/extensões' ||
    cleaned === 'sistema/extensoes' ||
    cleaned === 'sistema/extensões'
  ) {
    return EXTENSIONS_PARENT_PATH;
  }
  if (
    cleaned === '/sistema/extensoes/extensoes' ||
    cleaned === '/sistema/extensões/extensões' ||
    cleaned === '/sistema/extensões/extensoes' ||
    cleaned === '/sistema/extensoes/extensões' ||
    cleaned === 'sistema/extensoes/extensoes' ||
    cleaned === 'sistema/extensões/extensões'
  ) {
    return EXTENSIONS_FOLDER_PATH;
  }
  return EXTENSIONS_FOLDER_PATH;
}

export function getExtensionParentPath(path: string): string {
  const norm = normalizeExtensionExplorerPath(path);
  if (norm === '/') return '/';
  if (norm === SYSTEM_MAIN_PATH) return '/';
  if (norm === EXTENSIONS_PARENT_PATH) return SYSTEM_MAIN_PATH;
  if (norm === EXTENSIONS_FOLDER_PATH) return EXTENSIONS_PARENT_PATH;
  return SYSTEM_MAIN_PATH;
}

export function buildExtensionConfigSource(
  meta: WikiExtensionMeta,
  enabled: boolean,
  defaultTheme: WikiThemeId
): string {
  const payload: Record<string, unknown> = {
    key: meta.key,
    nome: meta.label,
    tipo: 'Arquivo de aplicação editável',
    caminho: `${EXTENSIONS_FOLDER_PATH}/${meta.filename}`,
    ativa: enabled,
  };
  if (meta.key === 'themes') {
    payload.defaultTheme = defaultTheme;
  }
  return JSON.stringify(payload, null, 2);
}

export function listExtensionExplorerFolder(
  rawPath: string,
  draft: Record<WikiExtensionKey, boolean>,
  defaultTheme: WikiThemeId
): ExtensionFolderListing {
  const path = normalizeExtensionExplorerPath(rawPath);

  if (path === '/') {
    const sysJsonSize = 256;
    return {
      path: '/',
      folderName: 'Raiz do Sistema',
      description: 'Diretório raiz contendo a pasta principal "sistema".',
      items: [
        {
          id: 'folder-sistema',
          name: 'sistema',
          subtitle: 'Pasta principal do sistema do MinimoWiki',
          path: SYSTEM_MAIN_PATH,
          parentPath: '/',
          kind: 'folder',
          classification: classifyExtensionDirectory(),
          sizeBytes: sysJsonSize,
        },
      ],
    };
  }

  if (path === SYSTEM_MAIN_PATH) {
    return {
      path: SYSTEM_MAIN_PATH,
      folderName: 'sistema',
      description: 'Pasta principal chamada "sistema", onde fica a pasta de extensões.',
      items: [
        {
          id: 'folder-sistema-extensoes',
          name: 'extensões',
          subtitle: 'Pasta de extensões dentro da pasta principal "sistema"',
          path: EXTENSIONS_PARENT_PATH,
          parentPath: SYSTEM_MAIN_PATH,
          kind: 'folder',
          classification: classifyExtensionDirectory(),
          sizeBytes: 512,
        },
      ],
    };
  }

  if (path === EXTENSIONS_PARENT_PATH) {
    return {
      path: EXTENSIONS_PARENT_PATH,
      folderName: 'extensões',
      description:
        'Pasta de extensões dentro de /sistema, contendo a pasta das extensões.',
      items: [
        {
          id: 'folder-sistema-extensoes-extensoes',
          name: 'extensões',
          subtitle: 'Pasta das extensões (13 arquivos de aplicação editável)',
          path: EXTENSIONS_FOLDER_PATH,
          parentPath: EXTENSIONS_PARENT_PATH,
          kind: 'folder',
          classification: classifyExtensionDirectory(),
          sizeBytes: WIKI_EXTENSION_METADATA.length * 240,
        },
      ],
    };
  }

  const items: ExtensionFsItem[] = WIKI_EXTENSION_METADATA.map((meta) => {
    const isEnabled = Boolean(draft[meta.key]);
    const source = buildExtensionConfigSource(meta, isEnabled, defaultTheme);
    return {
      id: `ext-${meta.key}`,
      name: meta.filename,
      subtitle: meta.label,
      path: `${EXTENSIONS_FOLDER_PATH}/${meta.filename}`,
      parentPath: EXTENSIONS_FOLDER_PATH,
      kind: 'editable-app',
      classification: classifyExtensionAsEditableApp(),
      extensionKey: meta.key,
      meta,
      enabled: isEnabled,
      sizeBytes: new TextEncoder().encode(source).length,
    };
  });

  return {
    path: EXTENSIONS_FOLDER_PATH,
    folderName: 'extensões',
    description:
      'Pasta das extensões (/sistema/extensões/extensões). Todas as extensões são classificadas como Arquivo de aplicação editável.',
    items,
  };
}
