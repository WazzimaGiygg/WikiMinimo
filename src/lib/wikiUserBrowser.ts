import type { TranslationMessages } from './i18n';
import type {
  TalkMessage,
  UserAccount,
  UserEditRecord,
  WikiPage,
  WikiRoleName,
} from '../types/wiki';

export type UserExplorerTab = 'profile' | 'talk' | 'edits' | 'privacy';

export type UserFsItemKind =
  | 'folder'
  | 'profile-file'
  | 'article-file'
  | 'message-file'
  | 'decision-file'
  | 'composer-file'
  | 'revision-file'
  | 'privacy-config-file'
  | 'privacy-json-file';

export interface UserFileClassification {
  kind: UserFsItemKind;
  typeLabel:
    | 'Pasta'
    | 'Arquivo de perfil'
    | 'Arquivo de artigo'
    | 'Arquivo de mensagem'
    | 'Arquivo de decisão'
    | 'Arquivo de formulário'
    | 'Arquivo de revisão'
    | 'Arquivo de configuração'
    | 'Arquivo JSON';
  mimeType:
    | 'inode/directory'
    | 'text/x-wiki'
    | 'text/x-minimowiki-message'
    | 'application/x-minimowiki-decision'
    | 'text/x-config'
    | 'application/x-minimowiki-revision'
    | 'application/json';
  extension: string;
}

export type UserPrivacyFileKey = 'identity' | 'export' | 'delete';

export interface UserFsItem {
  id: string;
  name: string;
  displayName: string;
  subtitle: string;
  path: string;
  parentPath: string;
  kind: UserFsItemKind;
  classification: UserFileClassification;
  statusLabel: string;
  dateLabel: string;
  sizeBytes: number;
  authoredPage?: WikiPage;
  talkMessage?: TalkMessage;
  editRecord?: UserEditRecord;
  privacyKey?: UserPrivacyFileKey;
}

export interface UserFolderListing {
  path: string;
  folderName: string;
  description: string;
  tab: UserExplorerTab | 'root';
  items: UserFsItem[];
}

export const USER_PROFILE_PATH = '/apresentacao';
export const USER_TALK_PATH = '/discussao';
export const USER_EDITS_PATH = '/historico';
export const USER_PRIVACY_PATH = '/privacidade';

export function classifyUserFolder(): UserFileClassification {
  return {
    kind: 'folder',
    typeLabel: 'Pasta',
    mimeType: 'inode/directory',
    extension: '',
  };
}

export function classifyUserProfileFile(): UserFileClassification {
  return {
    kind: 'profile-file',
    typeLabel: 'Arquivo de perfil',
    mimeType: 'text/x-wiki',
    extension: '.wiki',
  };
}

export function classifyUserArticleFile(): UserFileClassification {
  return {
    kind: 'article-file',
    typeLabel: 'Arquivo de artigo',
    mimeType: 'text/x-wiki',
    extension: '.wiki',
  };
}

export function classifyUserMessageFile(): UserFileClassification {
  return {
    kind: 'message-file',
    typeLabel: 'Arquivo de mensagem',
    mimeType: 'text/x-minimowiki-message',
    extension: '.msg',
  };
}

export function classifyUserDecisionFile(): UserFileClassification {
  return {
    kind: 'decision-file',
    typeLabel: 'Arquivo de decisão',
    mimeType: 'application/x-minimowiki-decision',
    extension: '.dec',
  };
}

export function classifyUserComposerFile(): UserFileClassification {
  return {
    kind: 'composer-file',
    typeLabel: 'Arquivo de formulário',
    mimeType: 'text/x-config',
    extension: '.cfg',
  };
}

export function classifyUserRevisionFile(): UserFileClassification {
  return {
    kind: 'revision-file',
    typeLabel: 'Arquivo de revisão',
    mimeType: 'application/x-minimowiki-revision',
    extension: '.rev',
  };
}

export function classifyUserPrivacyConfigFile(): UserFileClassification {
  return {
    kind: 'privacy-config-file',
    typeLabel: 'Arquivo de configuração',
    mimeType: 'text/x-config',
    extension: '.cfg',
  };
}

export function classifyUserPrivacyJsonFile(): UserFileClassification {
  return {
    kind: 'privacy-json-file',
    typeLabel: 'Arquivo JSON',
    mimeType: 'application/json',
    extension: '.json',
  };
}

export function userTabToPath(
  tab: UserExplorerTab,
  onlyPrivacyMode = false
): string {
  if (onlyPrivacyMode) return USER_PRIVACY_PATH;
  if (tab === 'profile') return USER_PROFILE_PATH;
  if (tab === 'talk') return USER_TALK_PATH;
  if (tab === 'edits') return USER_EDITS_PATH;
  return USER_PRIVACY_PATH;
}

export function userPathToTab(
  rawPath: string,
  onlyPrivacyMode = false
): UserExplorerTab {
  if (onlyPrivacyMode) return 'privacy';
  const norm = normalizeUserExplorerPath(rawPath, false);
  if (norm === USER_TALK_PATH) return 'talk';
  if (norm === USER_EDITS_PATH) return 'edits';
  if (norm === USER_PRIVACY_PATH) return 'privacy';
  return 'profile';
}

export function normalizeUserExplorerPath(
  raw: string,
  onlyPrivacyMode = false
): string {
  if (onlyPrivacyMode) {
    const cleaned = raw
      .trim()
      .replace(/\\/g, '/')
      .replace(/\/+/g, '/')
      .replace(/\/+$/, '')
      .toLowerCase();
    if (cleaned === '/') return '/';
    return USER_PRIVACY_PATH;
  }

  const cleaned = raw
    .trim()
    .replace(/\\/g, '/')
    .replace(/\/+/g, '/')
    .replace(/\/+$/, '')
    .toLowerCase();

  if (!cleaned || cleaned === '/') return '/';
  const norm = cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
  if (
    norm === '/apresentacao' ||
    norm === '/apresentação' ||
    norm === '/perfil' ||
    norm === '/profile'
  ) {
    return USER_PROFILE_PATH;
  }
  if (
    norm === '/discussao' ||
    norm === '/discussão' ||
    norm === '/talk'
  ) {
    return USER_TALK_PATH;
  }
  if (
    norm === '/historico' ||
    norm === '/histórico' ||
    norm === '/edicoes' ||
    norm === '/edições' ||
    norm === '/edits'
  ) {
    return USER_EDITS_PATH;
  }
  if (norm === '/privacidade' || norm === '/privacy' || norm === '/lgpd') {
    return USER_PRIVACY_PATH;
  }
  return USER_PROFILE_PATH;
}

export function getUserExplorerParentPath(
  path: string,
  onlyPrivacyMode = false
): string {
  const norm = normalizeUserExplorerPath(path, onlyPrivacyMode);
  if (norm === '/') return '/';
  return '/';
}

function toSafeSlugBase(raw: string, fallback: string): string {
  const clean = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return clean || fallback;
}

function measureUtf8Bytes(text: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text).length;
  }
  return text.length;
}

function formatTsShort(
  ts: UserAccount['createdAt'] | WikiPage['updatedAt'] | TalkMessage['createdAt'] | UserEditRecord['createdAt'],
  locale: string
): string {
  if (!ts) return '—';
  try {
    return ts.toDate().toLocaleString(locale, {
      dateStyle: 'short',
      timeStyle: 'short',
    });
  } catch {
    return '—';
  }
}

export interface BuildUserBrowserParams {
  onlyPrivacyMode: boolean;
  uid: string;
  displayName: string;
  email: string;
  userRole: WikiRoleName;
  roleLabel: string;
  account: UserAccount | null;
  authoredPages: WikiPage[];
  talkMessages: TalkMessage[];
  combinedHistory: UserEditRecord[];
  locale: string;
  msg: TranslationMessages;
  isBlocked: boolean;
}

export function listUserExplorerFolder(
  rawPath: string,
  params: BuildUserBrowserParams
): UserFolderListing {
  const {
    onlyPrivacyMode,
    uid,
    displayName,
    email,
    userRole,
    roleLabel,
    account,
    authoredPages,
    talkMessages,
    combinedHistory,
    locale,
    msg,
    isBlocked,
  } = params;

  const path = normalizeUserExplorerPath(rawPath, onlyPrivacyMode);
  const folderClass = classifyUserFolder();

  if (path === '/') {
    const privacyFolder: UserFsItem = {
      id: 'dir-privacidade',
      name: 'privacidade',
      displayName: msg.userPrivacyTab,
      subtitle: 'Identidade LGPD, exportação JSON e exclusão de conta',
      path: USER_PRIVACY_PATH,
      parentPath: '/',
      kind: 'folder',
      classification: folderClass,
      statusLabel: '3 arquivos',
      dateLabel: formatTsShort(account?.updatedAt ?? account?.createdAt ?? null, locale),
      sizeBytes: 0,
    };

    if (onlyPrivacyMode) {
      return {
        path: '/',
        folderName: displayName,
        description:
          'Diretório restrito ao módulo de privacidade e conformidade LGPD.',
        tab: 'root',
        items: [privacyFolder],
      };
    }

    const bioLength = (account?.bio ?? '').trim().length;
    const items: UserFsItem[] = [
      {
        id: 'dir-apresentacao',
        name: 'apresentacao',
        displayName: msg.userProfileTab,
        subtitle: `${bioLength > 0 ? 'Biografia configurada' : 'Sem biografia'} · ${authoredPages.length} artigo(s) de autoria`,
        path: USER_PROFILE_PATH,
        parentPath: '/',
        kind: 'folder',
        classification: folderClass,
        statusLabel: `${1 + authoredPages.length} arquivo(s)`,
        dateLabel: formatTsShort(account?.updatedAt ?? account?.createdAt ?? null, locale),
        sizeBytes: 0,
      },
      {
        id: 'dir-discussao',
        name: 'discussao',
        displayName: msg.userTalkTab,
        subtitle: `${talkMessages.length} mensagem(ns) e avisos na sua discussão`,
        path: USER_TALK_PATH,
        parentPath: '/',
        kind: 'folder',
        classification: folderClass,
        statusLabel: `${1 + talkMessages.length} arquivo(s)`,
        dateLabel: formatTsShort(talkMessages[0]?.createdAt ?? null, locale),
        sizeBytes: 0,
      },
      {
        id: 'dir-historico',
        name: 'historico',
        displayName: msg.userEditHistoryTab,
        subtitle: `${combinedHistory.length} edição(ões) e criação(ões) registradas`,
        path: USER_EDITS_PATH,
        parentPath: '/',
        kind: 'folder',
        classification: folderClass,
        statusLabel: `${combinedHistory.length} arquivo(s)`,
        dateLabel: formatTsShort(combinedHistory[0]?.createdAt ?? null, locale),
        sizeBytes: 0,
      },
      privacyFolder,
    ];

    return {
      path: '/',
      folderName: displayName,
      description:
        'Diretório raiz da Página do Usuário: cada aba é organizada como uma pasta com seus respectivos arquivos e configurações.',
      tab: 'root',
      items,
    };
  }

  if (path === USER_PROFILE_PATH && !onlyPrivacyMode) {
    const profileClass = classifyUserProfileFile();
    const articleClass = classifyUserArticleFile();
    const bioText = account?.bio ?? '';
    const hasBio = Boolean(bioText.trim());

    const bioItem: UserFsItem = {
      id: 'user-bio-file',
      name: 'apresentacao-pessoal.wiki',
      displayName: msg.personalPageHeading,
      subtitle: hasBio
        ? `${bioText.trim().slice(0, 96)}${bioText.trim().length > 96 ? '…' : ''}`
        : msg.noBioYet,
      path: `${USER_PROFILE_PATH}/apresentacao-pessoal.wiki`,
      parentPath: USER_PROFILE_PATH,
      kind: 'profile-file',
      classification: profileClass,
      statusLabel: hasBio ? 'Preenchida' : 'Vazia',
      dateLabel: formatTsShort(account?.updatedAt ?? account?.createdAt ?? null, locale),
      sizeBytes: Math.max(64, measureUtf8Bytes(bioText)),
    };

    const pageItems: UserFsItem[] = authoredPages.map((p) => {
      const filename = `${toSafeSlugBase(p.slug, p.id)}.wiki`;
      return {
        id: `authored-${p.id}`,
        name: filename,
        displayName: p.title,
        subtitle: `/${p.slug} · ${(p.language ?? 'PT').toUpperCase()} · v${p.version}`,
        path: `${USER_PROFILE_PATH}/${filename}`,
        parentPath: USER_PROFILE_PATH,
        kind: 'article-file',
        classification: articleClass,
        statusLabel: p.isLocked ? `Protegida · v${p.version}` : `Publicada · v${p.version}`,
        dateLabel: formatTsShort(p.updatedAt ?? p.createdAt ?? null, locale),
        sizeBytes: Math.max(96, measureUtf8Bytes(p.content || p.title)),
        authoredPage: p,
      };
    });

    return {
      path: USER_PROFILE_PATH,
      folderName: 'apresentacao',
      description:
        'Pasta da aba Apresentação pessoal: arquivo editável da sua página pessoal e artigos criados por você.',
      tab: 'profile',
      items: [bioItem, ...pageItems],
    };
  }

  if (path === USER_TALK_PATH && !onlyPrivacyMode) {
    const msgClass = classifyUserMessageFile();
    const decClass = classifyUserDecisionFile();
    const composerClass = classifyUserComposerFile();

    const composerItem: UserFsItem = {
      id: 'talk-composer',
      name: 'novo-topico.cfg',
      displayName: msg.newTalkTopicTitle,
      subtitle: isBlocked
        ? msg.blockedAccountNotice
        : 'Escrever nova mensagem ou citar colaborador na página de discussão',
      path: `${USER_TALK_PATH}/novo-topico.cfg`,
      parentPath: USER_TALK_PATH,
      kind: 'composer-file',
      classification: composerClass,
      statusLabel: isBlocked ? 'Conta bloqueada' : 'Disponível',
      dateLabel: '—',
      sizeBytes: 128,
    };

    const messageItems: UserFsItem[] = talkMessages.map((m) => {
      const isDecision = m.messageType === 'decision';
      const ext = isDecision ? '.dec' : '.msg';
      const filename = `${toSafeSlugBase(m.topic, m.id)}${ext}`;
      return {
        id: `talk-${m.id}`,
        name: filename,
        displayName: m.topic,
        subtitle: `${m.authorName} · ${m.body.replace(/\s+/g, ' ').slice(0, 84)}`,
        path: `${USER_TALK_PATH}/${filename}`,
        parentPath: USER_TALK_PATH,
        kind: isDecision ? 'decision-file' : 'message-file',
        classification: isDecision ? decClass : msgClass,
        statusLabel: isDecision ? msg.officialDecisionLabel : 'Comentário',
        dateLabel: formatTsShort(m.createdAt, locale),
        sizeBytes: Math.max(96, measureUtf8Bytes(`${m.topic}\n${m.body}`)),
        talkMessage: m,
      };
    });

    return {
      path: USER_TALK_PATH,
      folderName: 'discussao',
      description:
        'Pasta da aba Discussão: avisos e comentários classificados como arquivos de mensagem (.msg) e decisões administrativas como arquivos de decisão (.dec).',
      tab: 'talk',
      items: [composerItem, ...messageItems],
    };
  }

  if (path === USER_EDITS_PATH && !onlyPrivacyMode) {
    const revClass = classifyUserRevisionFile();
    const actionText = (action: UserEditRecord['action']): string => {
      if (action === 'create') return msg.actionCreate;
      if (action === 'restore') return msg.actionRestore;
      return msg.actionEdit;
    };

    const revisionItems: UserFsItem[] = combinedHistory.map((item) => {
      const base = toSafeSlugBase(item.pageId, item.id);
      const filename = `${base}_v${item.version}.rev`;
      return {
        id: `rev-${item.id}`,
        name: filename,
        displayName: item.pageTitle,
        subtitle: `${actionText(item.action)} · ${item.language} · ${item.summary || 'Sem resumo'}`,
        path: `${USER_EDITS_PATH}/${filename}`,
        parentPath: USER_EDITS_PATH,
        kind: 'revision-file',
        classification: revClass,
        statusLabel: `v${item.version} · ${actionText(item.action)}`,
        dateLabel: formatTsShort(item.createdAt, locale),
        sizeBytes: Math.max(
          96,
          measureUtf8Bytes(`${item.pageTitle}\n${item.summary}\nv${item.version}`)
        ),
        editRecord: item,
      };
    });

    return {
      path: USER_EDITS_PATH,
      folderName: 'historico',
      description:
        'Pasta da aba Histórico de edições: cada revisão ou criação é classificada como Arquivo de revisão (.rev).',
      tab: 'edits',
      items: revisionItems,
    };
  }

  const cfgClass = classifyUserPrivacyConfigFile();
  const jsonClass = classifyUserPrivacyJsonFile();

  const identityPayload = JSON.stringify({
    uid,
    displayName,
    email,
    role: userRole,
  });

  const privacyItems: UserFsItem[] = [
    {
      id: 'privacy-identity',
      name: 'identidade-lgpd.cfg',
      displayName: msg.userPrivacyHeading,
      subtitle: `${displayName} · ${email || '—'} · ${roleLabel}`,
      path: `${USER_PRIVACY_PATH}/identidade-lgpd.cfg`,
      parentPath: USER_PRIVACY_PATH,
      kind: 'privacy-config-file',
      classification: cfgClass,
      statusLabel: 'Ativo (LGPD / RGPD)',
      dateLabel: formatTsShort(account?.createdAt ?? null, locale),
      sizeBytes: Math.max(128, measureUtf8Bytes(identityPayload)),
      privacyKey: 'identity',
    },
    {
      id: 'privacy-export',
      name: 'exportar-dados-pessoais.json',
      displayName: msg.exportMyDataBtn,
      subtitle: msg.exportMyDataDesc,
      path: `${USER_PRIVACY_PATH}/exportar-dados-pessoais.json`,
      parentPath: USER_PRIVACY_PATH,
      kind: 'privacy-json-file',
      classification: jsonClass,
      statusLabel: 'Pronto para download',
      dateLabel: formatTsShort(account?.updatedAt ?? account?.createdAt ?? null, locale),
      sizeBytes: Math.max(
        512,
        measureUtf8Bytes(identityPayload) +
          authoredPages.length * 256 +
          combinedHistory.length * 160 +
          talkMessages.length * 180
      ),
      privacyKey: 'export',
    },
    {
      id: 'privacy-delete',
      name: 'exclusao-conta-lgpd.cfg',
      displayName: msg.deleteAccountHeading,
      subtitle: msg.deleteAccountDesc,
      path: `${USER_PRIVACY_PATH}/exclusao-conta-lgpd.cfg`,
      parentPath: USER_PRIVACY_PATH,
      kind: 'privacy-config-file',
      classification: cfgClass,
      statusLabel: 'Ação irreversível',
      dateLabel: '—',
      sizeBytes: 256,
      privacyKey: 'delete',
    },
  ];

  return {
    path: USER_PRIVACY_PATH,
    folderName: 'privacidade',
    description:
      'Pasta da aba Privacidade e Dados (LGPD): configurações de conta, exportação JSON e exclusão definitiva.',
    tab: 'privacy',
    items: privacyItems,
  };
}
