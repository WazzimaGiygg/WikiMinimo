import {
  WIKI_BOTS,
  type WikiBotDefinition,
  type WikiBotRuleId,
} from './wikiBots';
import {
  classifyExtensionAsEditableApp,
  classifyExtensionDirectory,
  EXTENSIONS_FOLDER_PATH,
  EXTENSIONS_PARENT_PATH,
  SYSTEM_MAIN_PATH,
  WIKI_EXTENSION_METADATA,
  type WikiExtensionMeta,
} from './wikiExtensionsBrowser';
import type { WikiExtensionKey, WikiExtensionsConfig } from '../types/wiki';

export type BotFsItemKind = 'folder' | 'executable-app' | 'editable-app';

export interface BotFsClassification {
  kind: BotFsItemKind;
  typeLabel:
    | 'Pasta'
    | 'Aplicativo executável'
    | 'Arquivo de aplicação editável';
  mimeType:
    | 'inode/directory'
    | 'application/x-executable'
    | 'application/x-minimowiki-app';
  extension: string;
}

export type BotRunnerMode = 'recent' | 'all' | 'rule';

export interface BotFsItem {
  id: string;
  name: string;
  subtitle: string;
  path: string;
  parentPath: string;
  kind: BotFsItemKind;
  classification: BotFsClassification;
  runnerMode?: BotRunnerMode;
  botRuleId?: WikiBotRuleId;
  botDef?: WikiBotDefinition;
  extensionMeta?: WikiExtensionMeta;
  enabled?: boolean;
  sizeBytes: number;
}

export interface BotFolderListing {
  path: string;
  folderName: string;
  description: string;
  items: BotFsItem[];
}

export const BOTS_FOLDER_PATH = '/sistema/bots';

export function classifyBotAsExecutable(): BotFsClassification {
  return {
    kind: 'executable-app',
    typeLabel: 'Aplicativo executável',
    mimeType: 'application/x-executable',
    extension: '.exe',
  };
}

export function normalizeBotExplorerPath(raw: string): string {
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
  if (cleaned === '/sistema/bots' || cleaned === 'sistema/bots') {
    return BOTS_FOLDER_PATH;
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
  return BOTS_FOLDER_PATH;
}

export function getBotExplorerParentPath(path: string): string {
  const norm = normalizeBotExplorerPath(path);
  if (norm === '/') return '/';
  if (norm === SYSTEM_MAIN_PATH) return '/';
  if (norm === BOTS_FOLDER_PATH) return SYSTEM_MAIN_PATH;
  if (norm === EXTENSIONS_PARENT_PATH) return SYSTEM_MAIN_PATH;
  if (norm === EXTENSIONS_FOLDER_PATH) return EXTENSIONS_PARENT_PATH;
  return SYSTEM_MAIN_PATH;
}

function toSafeExeName(raw: string): string {
  const slug = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]/g, '');
  return `${slug || 'Bot'}.exe`;
}

export function listBotExplorerFolder(
  rawPath: string,
  selectedBotIds: WikiBotRuleId[],
  extensionsConfig?: WikiExtensionsConfig
): BotFolderListing {
  const path = normalizeBotExplorerPath(rawPath);

  if (path === '/') {
    return {
      path: '/',
      folderName: 'Sistema de Arquivos',
      description: 'Diretório raiz contendo a pasta principal "sistema".',
      items: [
        {
          id: 'dir-sistema',
          name: 'sistema',
          subtitle: 'Pasta principal do MinimoWiki',
          path: SYSTEM_MAIN_PATH,
          parentPath: '/',
          kind: 'folder',
          classification: {
            kind: 'folder',
            typeLabel: 'Pasta',
            mimeType: 'inode/directory',
            extension: '',
          },
          sizeBytes: 0,
        },
      ],
    };
  }

  if (path === SYSTEM_MAIN_PATH) {
    return {
      path: SYSTEM_MAIN_PATH,
      folderName: 'sistema',
      description:
        'Pasta principal "sistema" com as pastas de verificadores de bots e de extensões.',
      items: [
        {
          id: 'dir-bots',
          name: 'bots',
          subtitle:
            'Aplicativos executáveis dos verificadores de bots (recentes, todos e regras)',
          path: BOTS_FOLDER_PATH,
          parentPath: SYSTEM_MAIN_PATH,
          kind: 'folder',
          classification: {
            kind: 'folder',
            typeLabel: 'Pasta',
            mimeType: 'inode/directory',
            extension: '',
          },
          sizeBytes: 0,
        },
        {
          id: 'dir-extensoes-parent',
          name: 'extensões',
          subtitle: 'Pasta de extensões dentro da pasta principal "sistema"',
          path: EXTENSIONS_PARENT_PATH,
          parentPath: SYSTEM_MAIN_PATH,
          kind: 'folder',
          classification: {
            kind: 'folder',
            typeLabel: 'Pasta',
            mimeType: 'inode/directory',
            extension: '',
          },
          sizeBytes: 0,
        },
      ],
    };
  }

  if (path === EXTENSIONS_PARENT_PATH) {
    const extDir = classifyExtensionDirectory();
    return {
      path: EXTENSIONS_PARENT_PATH,
      folderName: 'extensões',
      description:
        'Pasta de extensões dentro de /sistema, contendo a pasta das extensões.',
      items: [
        {
          id: 'dir-extensoes-leaf',
          name: 'extensões',
          subtitle: `Pasta das extensões (${WIKI_EXTENSION_METADATA.length} arquivos de aplicação editável)`,
          path: EXTENSIONS_FOLDER_PATH,
          parentPath: EXTENSIONS_PARENT_PATH,
          kind: 'folder',
          classification: {
            kind: 'folder',
            typeLabel: extDir.typeLabel,
            mimeType: extDir.mimeType,
            extension: '',
          },
          sizeBytes: 0,
        },
      ],
    };
  }

  if (path === EXTENSIONS_FOLDER_PATH) {
    const appClass = classifyExtensionAsEditableApp();
    return {
      path: EXTENSIONS_FOLDER_PATH,
      folderName: 'extensões',
      description:
        'Pasta das extensões (/sistema/extensões/extensões): todas as extensões são Arquivo de aplicação editável.',
      items: WIKI_EXTENSION_METADATA.map((meta) => {
        const key: WikiExtensionKey = meta.key;
        const enabled = extensionsConfig ? Boolean(extensionsConfig[key]) : true;
        return {
          id: `ext-${meta.key}`,
          name: meta.filename,
          subtitle: meta.label,
          path: `${EXTENSIONS_FOLDER_PATH}/${meta.filename}`,
          parentPath: EXTENSIONS_FOLDER_PATH,
          kind: 'editable-app',
          classification: {
            kind: 'editable-app',
            typeLabel: appClass.typeLabel,
            mimeType: appClass.mimeType,
            extension: appClass.extension,
          },
          extensionMeta: meta,
          enabled,
          sizeBytes: 240,
        };
      }),
    };
  }

  const execClass = classifyBotAsExecutable();
  const runnerItems: BotFsItem[] = [
    {
      id: 'runner-recentes',
      name: 'VerificarRecentesBot.exe',
      subtitle: 'Bot verificador de artigos recentes (novos criados)',
      path: `${BOTS_FOLDER_PATH}/VerificarRecentesBot.exe`,
      parentPath: BOTS_FOLDER_PATH,
      kind: 'executable-app',
      classification: execClass,
      runnerMode: 'recent',
      enabled: true,
      sizeBytes: 65536,
    },
    {
      id: 'runner-todos',
      name: 'VerificarTodosBot.exe',
      subtitle: 'Bot verificador de todos os artigos da wiki',
      path: `${BOTS_FOLDER_PATH}/VerificarTodosBot.exe`,
      parentPath: BOTS_FOLDER_PATH,
      kind: 'executable-app',
      classification: execClass,
      runnerMode: 'all',
      enabled: true,
      sizeBytes: 98304,
    },
  ];

  const ruleItems: BotFsItem[] = WIKI_BOTS.map((bot, idx) => {
    const exeName = toSafeExeName(bot.botName);
    return {
      id: `bot-${bot.id}`,
      name: exeName,
      subtitle: `${bot.labelPt} (${bot.templateLabel})`,
      path: `${BOTS_FOLDER_PATH}/${exeName}`,
      parentPath: BOTS_FOLDER_PATH,
      kind: 'executable-app',
      classification: execClass,
      runnerMode: 'rule',
      botRuleId: bot.id,
      botDef: bot,
      enabled: selectedBotIds.includes(bot.id),
      sizeBytes: 24576 + idx * 1024,
    };
  });

  return {
    path: BOTS_FOLDER_PATH,
    folderName: 'bots',
    description:
      'Todos os verificadores de bots classificados como Aplicativo executável (inclui verificador de recentes, de todos e cada bot especialista).',
    items: [...runnerItems, ...ruleItems],
  };
}
