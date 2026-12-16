import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  Timestamp,
  where,
} from 'firebase/firestore';
import { BLUEPRINT_LIMITS, db, handleFirestoreError, OperationType } from './firebase';
import {
  createWikiPage,
  DEFAULT_WIKI_CONFIG,
  DEFAULT_WIKI_EXTENSIONS,
  deleteSockpuppetCase,
  deleteUserTalkMessage,
  deleteWikiPage,
  normalizeLanguageCode,
  normalizeWikiThemeId,
  postUserTalkMessage,
  publishStaffDecision,
  saveWikiConfig,
  saveWikiExtensions,
  unblockUser,
  updateWikiPage,
  WIKI_THEME_IDS,
} from './wikiService';
import type {
  AccountCheckRecord,
  UserBlockRecord,
  WikiExtensionKey,
  WikiPage,
  WikiRevision,
  WikiRoleName,
  WikiRoleRecord,
} from '../types/wiki';

export type DatabaseFsItemKind = 'folder' | 'text-file';

export type DatabaseCollectionName =
  | 'pages'
  | 'revisions'
  | 'roles'
  | 'user_blocks'
  | 'account_checks'
  | 'sockpuppet_cases'
  | 'user_talks'
  | 'messages'
  | 'wiki_config'
  | 'wiki_extensions'
  | 'users'
  | 'edits';

export interface FileClassificationInfo {
  kind: DatabaseFsItemKind;
  typeLabel: 'Pasta' | 'Arquivo de texto';
  mimeType: 'inode/directory' | 'text/plain';
  extension: string;
  isJsonClassifiedAsText: boolean;
}

export interface DatabaseFsItem {
  id: string;
  name: string;
  displaySubtitle?: string;
  path: string;
  parentPath: string;
  kind: DatabaseFsItemKind;
  classification: FileClassificationInfo;
  collectionName: DatabaseCollectionName;
  docId?: string;
  targetUid?: string;
  pageSlug?: string;
  sizeBytes: number;
  lineCount: number;
  modifiedAtMs: number;
  modifiedLabel: string;
  rawTextContent?: string;
  rawData?: Record<string, unknown>;
  editableAsText: boolean;
  deletable: boolean;
  openArticleSlug?: string;
}

export interface DatabaseFolderListing {
  path: string;
  title: string;
  description: string;
  items: DatabaseFsItem[];
  canCreateHere: boolean;
  createHint?: string;
  readOnlyNotice?: string;
}

export interface DatabaseBrowserContext {
  user: User;
  userRole: WikiRoleName;
  pages: WikiPage[];
  roles: WikiRoleRecord[];
  accountChecks: AccountCheckRecord[];
  activeBlocks: UserBlockRecord[];
}

export const ROOT_DATABASE_COLLECTIONS: {
  name: DatabaseCollectionName;
  label: string;
  description: string;
}[] = [
  {
    name: 'pages',
    label: 'pages',
    description: 'Artigos publicados do Wiki (.json como arquivo de texto) e pastas de revisões históricas.',
  },
  {
    name: 'roles',
    label: 'roles',
    description: 'Atribuições de cargos e permissões dos colaboradores.',
  },
  {
    name: 'user_talks',
    label: 'user_talks',
    description: 'Pastas individuais com mensagens e decisões das páginas de discussão.',
  },
  {
    name: 'user_blocks',
    label: 'user_blocks',
    description: 'Registros de bloqueios temporários de moderação.',
  },
  {
    name: 'account_checks',
    label: 'account_checks',
    description: 'Sinais técnicos pseudonimizados para verificação de contas.',
  },
  {
    name: 'sockpuppet_cases',
    label: 'sockpuppet_cases',
    description: 'Casos e pareceres administrativos de investigação de contas.',
  },
  {
    name: 'wiki_config',
    label: 'wiki_config',
    description: 'Configurações globais de subtítulo, aviso inicial e restrição de edição.',
  },
  {
    name: 'wiki_extensions',
    label: 'wiki_extensions',
    description: 'Estado global das extensões e tema visual padrão do Wiki.',
  },
  {
    name: 'users',
    label: 'users',
    description: 'Perfis de usuário e subpasta de histórico pessoal de edições.',
  },
];

export function classifyCollectionAsFolder(): FileClassificationInfo {
  return {
    kind: 'folder',
    typeLabel: 'Pasta',
    mimeType: 'inode/directory',
    extension: '',
    isJsonClassifiedAsText: false,
  };
}

export function classifyJsonAsTextFile(filename = ''): FileClassificationInfo {
  const cleanName = filename.trim().toLowerCase();
  const extMatch = /(\.[a-z0-9]+)$/i.exec(cleanName);
  const extension = extMatch ? extMatch[1] : '.json';
  const isJson = extension === '.json' || cleanName === '' || !extMatch;
  return {
    kind: 'text-file',
    typeLabel: 'Arquivo de texto',
    mimeType: 'text/plain',
    extension: isJson ? '.json' : extension,
    isJsonClassifiedAsText: isJson || extension === '.txt',
  };
}

export function formatBytesCompact(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace('.', ',')} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
}

function normalizeFirestoreValue(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (value instanceof Timestamp) {
    try {
      return value.toDate().toISOString();
    } catch {
      return null;
    }
  }
  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as { toDate?: unknown }).toDate === 'function'
  ) {
    try {
      return (value as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return null;
    }
  }
  if (Array.isArray(value)) {
    return value.map(normalizeFirestoreValue);
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = normalizeFirestoreValue(v);
    }
    return out;
  }
  return value;
}

function extractTimestampMs(data: Record<string, unknown>): number {
  const candidates = [
    data.updatedAt,
    data.lastSeenAt,
    data.createdAt,
    data.accountCreatedAt,
    data.blockedUntil,
  ];
  for (const cand of candidates) {
    if (!cand) continue;
    if (cand instanceof Timestamp) {
      return cand.toMillis();
    }
    if (
      typeof cand === 'object' &&
      'toMillis' in cand &&
      typeof (cand as { toMillis?: unknown }).toMillis === 'function'
    ) {
      try {
        return (cand as { toMillis: () => number }).toMillis();
      } catch {
        continue;
      }
    }
    if (typeof cand === 'string') {
      const parsed = Date.parse(cand);
      if (!Number.isNaN(parsed)) return parsed;
    }
  }
  return 0;
}

function formatDateTimeShort(ms: number): string {
  if (!ms) return '—';
  try {
    return new Date(ms).toLocaleString('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short',
    });
  } catch {
    return '—';
  }
}

function measureTextBytes(text: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text).length;
  }
  return text.length;
}

function createTextFileItem(params: {
  id: string;
  fileName: string;
  parentPath: string;
  collectionName: DatabaseCollectionName;
  docId: string;
  rawDocData: Record<string, unknown>;
  displaySubtitle?: string;
  targetUid?: string;
  pageSlug?: string;
  editableAsText: boolean;
  deletable: boolean;
  openArticleSlug?: string;
}): DatabaseFsItem {
  const normalized = normalizeFirestoreValue(params.rawDocData) as Record<string, unknown>;
  const rawTextContent = JSON.stringify(normalized, null, 2);
  const modifiedAtMs = extractTimestampMs(params.rawDocData);
  const cleanParent = params.parentPath === '/' ? '' : params.parentPath;
  return {
    id: params.id,
    name: params.fileName,
    displaySubtitle: params.displaySubtitle,
    path: `${cleanParent}/${params.fileName}`,
    parentPath: params.parentPath,
    kind: 'text-file',
    classification: classifyJsonAsTextFile(params.fileName),
    collectionName: params.collectionName,
    docId: params.docId,
    targetUid: params.targetUid,
    pageSlug: params.pageSlug,
    sizeBytes: measureTextBytes(rawTextContent),
    lineCount: rawTextContent.split('\n').length,
    modifiedAtMs,
    modifiedLabel: formatDateTimeShort(modifiedAtMs),
    rawTextContent,
    rawData: normalized,
    editableAsText: params.editableAsText,
    deletable: params.deletable,
    openArticleSlug: params.openArticleSlug,
  };
}

function createFolderItem(params: {
  id: string;
  name: string;
  path: string;
  parentPath: string;
  collectionName: DatabaseCollectionName;
  displaySubtitle?: string;
  modifiedAtMs?: number;
  targetUid?: string;
  pageSlug?: string;
}): DatabaseFsItem {
  const modifiedAtMs = params.modifiedAtMs ?? 0;
  return {
    id: params.id,
    name: params.name,
    displaySubtitle: params.displaySubtitle,
    path: params.path,
    parentPath: params.parentPath,
    kind: 'folder',
    classification: classifyCollectionAsFolder(),
    collectionName: params.collectionName,
    targetUid: params.targetUid,
    pageSlug: params.pageSlug,
    sizeBytes: 0,
    lineCount: 0,
    modifiedAtMs,
    modifiedLabel: formatDateTimeShort(modifiedAtMs),
    editableAsText: false,
    deletable: false,
  };
}

export function normalizeExplorerPath(rawPath: string): string {
  const trimmed = rawPath.trim();
  if (!trimmed || trimmed === '/') return '/';
  const cleaned = trimmed
    .replace(/\\/g, '/')
    .replace(/\/+/g, '/')
    .replace(/^\/+|\/+$/g, '');
  return cleaned ? `/${cleaned}` : '/';
}

export function getParentExplorerPath(path: string): string {
  const norm = normalizeExplorerPath(path);
  if (norm === '/') return '/';
  const parts = norm.slice(1).split('/').filter(Boolean);
  if (parts.length <= 1) return '/';
  if (parts[0] === 'pages' && parts.length === 3 && parts[2] === 'revisions') {
    return '/pages';
  }
  if (parts[0] === 'user_talks' && parts.length === 3 && parts[2] === 'messages') {
    return '/user_talks';
  }
  if (parts[0] === 'users' && parts.length === 3 && parts[2] === 'edits') {
    return '/users';
  }
  return `/${parts.slice(0, -1).join('/')}`;
}

function collectKnownDirectoryUsers(ctx: DatabaseBrowserContext): {
  uid: string;
  displayName: string;
  role: WikiRoleName;
}[] {
  const map = new Map<
    string,
    { uid: string; displayName: string; role: WikiRoleName }
  >();
  for (const r of ctx.roles) {
    if (r.uid) {
      map.set(r.uid, {
        uid: r.uid,
        displayName: r.displayName || 'Colaborador',
        role: r.role,
      });
    }
  }
  for (const c of ctx.accountChecks) {
    if (c.uid && !map.has(c.uid)) {
      map.set(c.uid, {
        uid: c.uid,
        displayName: c.displayName || 'Colaborador',
        role: 'editor',
      });
    }
  }
  for (const p of ctx.pages) {
    if (p.authorId && !map.has(p.authorId)) {
      map.set(p.authorId, {
        uid: p.authorId,
        displayName: p.authorName || 'Colaborador',
        role: 'editor',
      });
    }
    if (p.lastEditorId && !map.has(p.lastEditorId)) {
      map.set(p.lastEditorId, {
        uid: p.lastEditorId,
        displayName: p.lastEditorName || 'Colaborador',
        role: 'editor',
      });
    }
  }
  if (!map.has(ctx.user.uid)) {
    map.set(ctx.user.uid, {
      uid: ctx.user.uid,
      displayName: ctx.user.displayName || ctx.user.email || 'Administrador',
      role: ctx.userRole,
    });
  }
  return Array.from(map.values()).sort((a, b) =>
    a.displayName.localeCompare(b.displayName, 'pt-BR')
  );
}

export async function listDatabaseFolder(
  rawPath: string,
  ctx: DatabaseBrowserContext
): Promise<DatabaseFolderListing> {
  const normPath = normalizeExplorerPath(rawPath);
  const parts = normPath === '/' ? [] : normPath.slice(1).split('/');
  const isAdmin = ctx.userRole === 'administrador';
  const knownUsers = collectKnownDirectoryUsers(ctx);
  const rolesByUid = new Map(ctx.roles.map((r) => [r.uid, r]));

  if (parts.length === 0) {
    return {
      path: '/',
      title: 'Banco de Dados (Firestore)',
      description:
        'Cada coleção do Firebase é exibida como uma pasta e todos os documentos JSON são classificados como arquivos de texto.',
      items: ROOT_DATABASE_COLLECTIONS.map((col) =>
        createFolderItem({
          id: `root-${col.name}`,
          name: col.label,
          path: `/${col.name}`,
          parentPath: '/',
          collectionName: col.name,
          displaySubtitle: col.description,
        })
      ),
      canCreateHere: false,
    };
  }

  const rootCol = parts[0];

  if (rootCol === 'pages' && parts.length === 1) {
    try {
      const snap = await getDocs(
        query(collection(db, 'pages'), where('isPublished', '==', true), limit(100))
      );
      const folders: DatabaseFsItem[] = [];
      const files: DatabaseFsItem[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        const title = String(data.title ?? docSnap.id);
        const modMs = extractTimestampMs(data);
        folders.push(
          createFolderItem({
            id: `folder-rev-${docSnap.id}`,
            name: `${docSnap.id} (revisions)`,
            path: `/pages/${docSnap.id}/revisions`,
            parentPath: '/pages',
            collectionName: 'revisions',
            displaySubtitle: `Histórico de versões de "${title}"`,
            modifiedAtMs: modMs,
            pageSlug: docSnap.id,
          })
        );
        files.push(
          createTextFileItem({
            id: `doc-page-${docSnap.id}`,
            fileName: `${docSnap.id}.json`,
            parentPath: '/pages',
            collectionName: 'pages',
            docId: docSnap.id,
            rawDocData: data,
            displaySubtitle: `${title} · v${String(data.version ?? 1)} · ${String(data.language ?? 'PT')}`,
            pageSlug: docSnap.id,
            editableAsText: true,
            deletable: true,
            openArticleSlug: docSnap.id,
          })
        );
      });
      return {
        path: '/pages',
        title: 'pages',
        description:
          'Artigos do Wiki (arquivos de texto JSON) e suas subpastas de revisões.',
        items: [...folders, ...files],
        canCreateHere: true,
        createHint: 'Novo artigo (.json)',
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'pages');
    }
  }

  if (rootCol === 'pages' && parts.length === 3 && parts[2] === 'revisions') {
    const slug = parts[1];
    const firestorePath = `pages/${slug}/revisions`;
    try {
      const snap = await getDocs(
        query(
          collection(db, 'pages', slug, 'revisions'),
          where('isPublished', '==', true),
          limit(100)
        )
      );
      const items: DatabaseFsItem[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        items.push(
          createTextFileItem({
            id: `doc-rev-${slug}-${docSnap.id}`,
            fileName: `${docSnap.id}.json`,
            parentPath: `/pages/${slug}/revisions`,
            collectionName: 'revisions',
            docId: docSnap.id,
            rawDocData: data,
            displaySubtitle: `${String(data.title ?? slug)} · por ${String(data.editorName ?? 'Colaborador')}`,
            pageSlug: slug,
            editableAsText: false,
            deletable: false,
            openArticleSlug: slug,
          })
        );
      });
      items.sort((a, b) => b.modifiedAtMs - a.modifiedAtMs);
      return {
        path: `/pages/${slug}/revisions`,
        title: `${slug} / revisions`,
        description:
          'Snapshots históricos imutáveis das revisões deste artigo.',
        items,
        canCreateHere: false,
        readOnlyNotice:
          'Revisões históricas são registros imutáveis protegidos pelas regras de segurança.',
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, firestorePath);
    }
  }

  if (rootCol === 'roles' && parts.length === 1) {
    try {
      const snap = await getDocs(
        query(
          collection(db, 'roles'),
          where('role', 'in', ['editor', 'burocrata', 'administrador']),
          limit(100)
        )
      );
      const items: DatabaseFsItem[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        items.push(
          createTextFileItem({
            id: `doc-role-${docSnap.id}`,
            fileName: `${docSnap.id}.json`,
            parentPath: '/roles',
            collectionName: 'roles',
            docId: docSnap.id,
            rawDocData: data,
            displaySubtitle: `${String(data.displayName ?? docSnap.id)} · ${String(data.role ?? 'editor')}`,
            targetUid: docSnap.id,
            editableAsText: false,
            deletable: false,
          })
        );
      });
      return {
        path: '/roles',
        title: 'roles',
        description: 'Documentos JSON de atribuição de cargos (RBAC).',
        items,
        canCreateHere: false,
        readOnlyNotice:
          'Use a aba Gestão Geral para promover ou rebaixar cargos com registro automático na discussão do usuário.',
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'roles');
    }
  }

  if (rootCol === 'user_blocks' && parts.length === 1) {
    try {
      const snap = await getDocs(
        query(
          collection(db, 'user_blocks'),
          where('blockedUntil', '>', Timestamp.fromDate(new Date(2020, 0, 1))),
          limit(100)
        )
      );
      const items: DatabaseFsItem[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        const targetRole = rolesByUid.get(docSnap.id)?.role ?? 'editor';
        const canUnblock =
          docSnap.id !== ctx.user.uid &&
          (isAdmin
            ? targetRole !== 'administrador'
            : targetRole === 'editor');
        items.push(
          createTextFileItem({
            id: `doc-block-${docSnap.id}`,
            fileName: `${docSnap.id}.json`,
            parentPath: '/user_blocks',
            collectionName: 'user_blocks',
            docId: docSnap.id,
            rawDocData: data,
            displaySubtitle: `${String(data.displayName ?? docSnap.id)} · ${String(data.durationLabel ?? '')}`,
            targetUid: docSnap.id,
            editableAsText: false,
            deletable: canUnblock,
          })
        );
      });
      return {
        path: '/user_blocks',
        title: 'user_blocks',
        description: 'Documentos JSON de bloqueios aplicados no Wiki.',
        items,
        canCreateHere: false,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'user_blocks');
    }
  }

  if (rootCol === 'account_checks' && parts.length === 1) {
    try {
      const snap = await getDocs(
        query(
          collection(db, 'account_checks'),
          where('checkStatus', '==', 'active'),
          limit(100)
        )
      );
      const items: DatabaseFsItem[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        items.push(
          createTextFileItem({
            id: `doc-check-${docSnap.id}`,
            fileName: `${docSnap.id}.json`,
            parentPath: '/account_checks',
            collectionName: 'account_checks',
            docId: docSnap.id,
            rawDocData: data,
            displaySubtitle: `${String(data.displayName ?? docSnap.id)} · ${String(data.userAgentSummary ?? '')}`,
            targetUid: docSnap.id,
            editableAsText: false,
            deletable: isAdmin,
          })
        );
      });
      return {
        path: '/account_checks',
        title: 'account_checks',
        description: 'Registros técnicos pseudonimizados de verificação de contas.',
        items,
        canCreateHere: false,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'account_checks');
    }
  }

  if (rootCol === 'sockpuppet_cases' && parts.length === 1) {
    try {
      const snap = await getDocs(
        query(
          collection(db, 'sockpuppet_cases'),
          where('verdict', 'in', [
            'investigating',
            'confirmed',
            'inconclusive',
            'unrelated',
          ]),
          limit(100)
        )
      );
      const items: DatabaseFsItem[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        items.push(
          createTextFileItem({
            id: `doc-case-${docSnap.id}`,
            fileName: `${docSnap.id}.json`,
            parentPath: '/sockpuppet_cases',
            collectionName: 'sockpuppet_cases',
            docId: docSnap.id,
            rawDocData: data,
            displaySubtitle: `${String(data.primaryName ?? '')} × ${String(data.suspectedName ?? '')} · ${String(data.verdict ?? '')}`,
            editableAsText: false,
            deletable: isAdmin,
          })
        );
      });
      return {
        path: '/sockpuppet_cases',
        title: 'sockpuppet_cases',
        description: 'Dossiês JSON de investigação e pareceres administrativos.',
        items,
        canCreateHere: false,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'sockpuppet_cases');
    }
  }

  if (rootCol === 'user_talks' && parts.length === 1) {
    return {
      path: '/user_talks',
      title: 'user_talks',
      description:
        'Selecione a pasta de um colaborador para abrir a subcoleção de mensagens da discussão.',
      items: knownUsers.map((u) =>
        createFolderItem({
          id: `folder-talk-${u.uid}`,
          name: `${u.displayName} (${u.uid.slice(0, 8)}…)`,
          path: `/user_talks/${u.uid}/messages`,
          parentPath: '/user_talks',
          collectionName: 'messages',
          displaySubtitle: `Pasta de mensagens · UID ${u.uid}`,
          targetUid: u.uid,
        })
      ),
      canCreateHere: false,
    };
  }

  if (rootCol === 'user_talks' && parts.length >= 2) {
    const uid = parts[1];
    const firestorePath = `user_talks/${uid}/messages`;
    try {
      const snap = await getDocs(
        query(
          collection(db, 'user_talks', uid, 'messages'),
          where('isVisible', '==', true),
          limit(100)
        )
      );
      const items: DatabaseFsItem[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        const isDecision = data.messageType === 'decision';
        items.push(
          createTextFileItem({
            id: `doc-talk-${uid}-${docSnap.id}`,
            fileName: `${docSnap.id}.json`,
            parentPath: `/user_talks/${uid}/messages`,
            collectionName: 'messages',
            docId: docSnap.id,
            rawDocData: data,
            displaySubtitle: `${String(data.topic ?? docSnap.id)} · ${isDecision ? 'Decisão permanente' : 'Comentário'}`,
            targetUid: uid,
            editableAsText: false,
            deletable: !isDecision,
          })
        );
      });
      items.sort((a, b) => b.modifiedAtMs - a.modifiedAtMs);
      const ownerUser = knownUsers.find((u) => u.uid === uid);
      return {
        path: `/user_talks/${uid}/messages`,
        title: `user_talks / ${ownerUser?.displayName ?? uid} / messages`,
        description:
          'Mensagens em arquivo texto JSON na página de discussão deste usuário.',
        items,
        canCreateHere: true,
        createHint: 'Nova mensagem (.json)',
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, firestorePath);
    }
  }

  if (rootCol === 'wiki_config' && parts.length === 1) {
    const path = 'wiki_config/settings';
    try {
      const snap = await getDoc(doc(db, 'wiki_config', 'settings'));
      const data = snap.exists()
        ? (snap.data() as Record<string, unknown>)
        : { ...DEFAULT_WIKI_CONFIG };
      return {
        path: '/wiki_config',
        title: 'wiki_config',
        description:
          'Arquivo de texto JSON com as configurações globais do site (editável no painel ao lado).',
        items: [
          createTextFileItem({
            id: 'doc-wiki-config-settings',
            fileName: 'settings.json',
            parentPath: '/wiki_config',
            collectionName: 'wiki_config',
            docId: 'settings',
            rawDocData: data,
            displaySubtitle: String(data.siteSubtitle ?? 'Configuração global'),
            editableAsText: true,
            deletable: false,
          }),
        ],
        canCreateHere: false,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }

  if (rootCol === 'wiki_extensions' && parts.length === 1) {
    const path = 'wiki_extensions/settings';
    try {
      const snap = await getDoc(doc(db, 'wiki_extensions', 'settings'));
      const data = snap.exists()
        ? (snap.data() as Record<string, unknown>)
        : { ...DEFAULT_WIKI_EXTENSIONS };
      return {
        path: '/wiki_extensions',
        title: 'wiki_extensions',
        description:
          'Arquivo de texto JSON com os interruptores globais de extensões e tema padrão.',
        items: [
          createTextFileItem({
            id: 'doc-wiki-ext-settings',
            fileName: 'settings.json',
            parentPath: '/wiki_extensions',
            collectionName: 'wiki_extensions',
            docId: 'settings',
            rawDocData: data,
            displaySubtitle: `Tema padrão: ${String(data.defaultTheme ?? 'editorial')}`,
            editableAsText: true,
            deletable: false,
          }),
        ],
        canCreateHere: false,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }

  if (rootCol === 'users' && parts.length === 1) {
    const targetUsers = isAdmin
      ? knownUsers.slice(0, 40)
      : knownUsers.filter((u) => u.uid === ctx.user.uid);
    const results = await Promise.allSettled(
      targetUsers.map(async (u) => {
        const snap = await getDoc(doc(db, 'users', u.uid));
        return { u, snap };
      })
    );
    const items: DatabaseFsItem[] = [
      createFolderItem({
        id: `folder-user-edits-${ctx.user.uid}`,
        name: `${ctx.user.uid} (edits)`,
        path: `/users/${ctx.user.uid}/edits`,
        parentPath: '/users',
        collectionName: 'edits',
        displaySubtitle: 'Seu registro pessoal de edições (users/{uid}/edits)',
        targetUid: ctx.user.uid,
      }),
    ];
    for (const res of results) {
      if (res.status === 'fulfilled' && res.value.snap.exists()) {
        const { u, snap } = res.value;
        const data = snap.data() as Record<string, unknown>;
        items.push(
          createTextFileItem({
            id: `doc-user-${u.uid}`,
            fileName: `${u.uid}.json`,
            parentPath: '/users',
            collectionName: 'users',
            docId: u.uid,
            rawDocData: data,
            displaySubtitle: `${String(data.displayName ?? u.displayName)}`,
            targetUid: u.uid,
            editableAsText: false,
            deletable: isAdmin,
          })
        );
      }
    }
    return {
      path: '/users',
      title: 'users',
      description: isAdmin
        ? 'Contas de usuários acessíveis individualmente pelo administrador e sua pasta pessoal de edições.'
        : 'Por privacidade (LGPD) e regras do Firestore, apenas seu próprio perfil e histórico de edições ficam disponíveis aqui.',
      items,
      canCreateHere: false,
      readOnlyNotice: !isAdmin
        ? 'Apenas administradores possuem permissão de leitura individual dos demais registros em /users.'
        : undefined,
    };
  }

  if (rootCol === 'users' && parts.length === 3 && parts[2] === 'edits') {
    const uid = parts[1];
    if (uid !== ctx.user.uid) {
      return {
        path: `/users/${uid}/edits`,
        title: `users / ${uid} / edits`,
        description: 'Histórico pessoal de edições.',
        items: [],
        canCreateHere: false,
        readOnlyNotice:
          'As regras do Firebase limitam a listagem de users/{uid}/edits ao titular da conta.',
      };
    }
    const firestorePath = `users/${uid}/edits`;
    try {
      const snap = await getDocs(
        query(
          collection(db, 'users', uid, 'edits'),
          where('uid', '==', uid),
          limit(100)
        )
      );
      const items: DatabaseFsItem[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        items.push(
          createTextFileItem({
            id: `doc-edit-${uid}-${docSnap.id}`,
            fileName: `${docSnap.id}.json`,
            parentPath: `/users/${uid}/edits`,
            collectionName: 'edits',
            docId: docSnap.id,
            rawDocData: data,
            displaySubtitle: `${String(data.pageTitle ?? '')} · v${String(data.version ?? 1)} (${String(data.action ?? 'edit')})`,
            targetUid: uid,
            editableAsText: false,
            deletable: false,
            openArticleSlug:
              typeof data.pageId === 'string' ? data.pageId : undefined,
          })
        );
      });
      items.sort((a, b) => b.modifiedAtMs - a.modifiedAtMs);
      return {
        path: `/users/${uid}/edits`,
        title: `users / ${uid} / edits`,
        description: 'Registro cronológico em arquivo texto JSON das suas edições.',
        items,
        canCreateHere: false,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, firestorePath);
    }
  }

  throw new Error(`Caminho não encontrado no banco de dados: ${normPath}`);
}

export async function saveDatabaseJsonTextDocument(
  item: DatabaseFsItem,
  rawJsonText: string,
  ctx: DatabaseBrowserContext
): Promise<string> {
  if (!item.editableAsText || !item.docId) {
    throw new Error('Este arquivo de texto é somente leitura pelas regras do banco.');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJsonText);
  } catch {
    throw new Error('O conteúdo editado não possui sintaxe JSON válida.');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('O documento JSON deve ser um objeto { ... }.');
  }
  const obj = parsed as Record<string, unknown>;

  if (item.collectionName === 'wiki_config' && item.docId === 'settings') {
    const siteSubtitle = String(obj.siteSubtitle ?? '').trim();
    const welcomeNotice = String(obj.welcomeNotice ?? '');
    const restrictEditsToStaff = Boolean(obj.restrictEditsToStaff);
    if (!siteSubtitle) {
      throw new Error('O campo "siteSubtitle" é obrigatório.');
    }
    await saveWikiConfig(ctx.user, siteSubtitle, welcomeNotice, restrictEditsToStaff);
    return 'Configurações em /wiki_config/settings.json salvas com sucesso.';
  }

  if (item.collectionName === 'wiki_extensions' && item.docId === 'settings') {
    const flags: Record<WikiExtensionKey, boolean> = {
      categories: typeof obj.categories === 'boolean' ? obj.categories : DEFAULT_WIKI_EXTENSIONS.categories,
      newPageLink: typeof obj.newPageLink === 'boolean' ? obj.newPageLink : DEFAULT_WIKI_EXTENSIONS.newPageLink,
      randomArticleLink: typeof obj.randomArticleLink === 'boolean' ? obj.randomArticleLink : DEFAULT_WIKI_EXTENSIONS.randomArticleLink,
      recentArticlesLink: typeof obj.recentArticlesLink === 'boolean' ? obj.recentArticlesLink : DEFAULT_WIKI_EXTENSIONS.recentArticlesLink,
      userPageLink: typeof obj.userPageLink === 'boolean' ? obj.userPageLink : DEFAULT_WIKI_EXTENSIONS.userPageLink,
      sidebarCategoriesList: typeof obj.sidebarCategoriesList === 'boolean' ? obj.sidebarCategoriesList : DEFAULT_WIKI_EXTENSIONS.sidebarCategoriesList,
      sidebarPagesList: typeof obj.sidebarPagesList === 'boolean' ? obj.sidebarPagesList : DEFAULT_WIKI_EXTENSIONS.sidebarPagesList,
      sidebarLanguagesList: typeof obj.sidebarLanguagesList === 'boolean' ? obj.sidebarLanguagesList : DEFAULT_WIKI_EXTENSIONS.sidebarLanguagesList,
      navigationMenu: typeof obj.navigationMenu === 'boolean' ? obj.navigationMenu : DEFAULT_WIKI_EXTENSIONS.navigationMenu,
      searchBox: typeof obj.searchBox === 'boolean' ? obj.searchBox : DEFAULT_WIKI_EXTENSIONS.searchBox,
      templates: typeof obj.templates === 'boolean' ? obj.templates : DEFAULT_WIKI_EXTENSIONS.templates,
      botVerification: typeof obj.botVerification === 'boolean' ? obj.botVerification : DEFAULT_WIKI_EXTENSIONS.botVerification,
      themes: typeof obj.themes === 'boolean' ? obj.themes : DEFAULT_WIKI_EXTENSIONS.themes,
    };
    const rawTheme = String(obj.defaultTheme ?? 'editorial');
    if (!(WIKI_THEME_IDS as readonly string[]).includes(rawTheme)) {
      throw new Error(`Tema inválido em "defaultTheme": ${rawTheme}.`);
    }
    await saveWikiExtensions(
      ctx.user,
      ctx.userRole,
      flags,
      normalizeWikiThemeId(rawTheme)
    );
    return 'Extensões em /wiki_extensions/settings.json salvas com sucesso.';
  }

  if (item.collectionName === 'pages' && item.docId) {
    const existingPage = ctx.pages.find((p) => p.slug === item.docId);
    if (!existingPage) {
      throw new Error('Artigo não encontrado em memória. Atualize a pasta antes de salvar.');
    }
    const title = String(obj.title ?? existingPage.title).trim();
    const content = String(obj.content ?? existingPage.content).trim();
    const summary = String(obj.summary ?? 'Edição via navegador de banco de dados').slice(
      0,
      BLUEPRINT_LIMITS.SUMMARY_MAX
    );
    const language = normalizeLanguageCode(
      typeof obj.language === 'string' ? obj.language : existingPage.language
    );
    if (!title || !content) {
      throw new Error('Os campos "title" e "content" são obrigatórios no arquivo JSON do artigo.');
    }
    await updateWikiPage(ctx.user, existingPage, title, content, summary, language, 'edit');
    return `Artigo /pages/${item.docId}.json atualizado (nova revisão v${existingPage.version + 1} gravada).`;
  }

  throw new Error('Edição direta via texto não suportada para esta coleção.');
}

export async function createDatabaseTextDocument(
  folderPath: string,
  rawJsonText: string,
  ctx: DatabaseBrowserContext
): Promise<string> {
  const norm = normalizeExplorerPath(folderPath);
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJsonText);
  } catch {
    throw new Error('O novo arquivo precisa conter JSON válido.');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('O conteúdo JSON deve ser um objeto { ... }.');
  }
  const obj = parsed as Record<string, unknown>;

  if (norm === '/pages') {
    const title = String(obj.title ?? '').trim();
    const content = String(obj.content ?? '').trim();
    const summary = String(obj.summary ?? 'Criado pelo gerenciador de banco');
    const language = normalizeLanguageCode(
      typeof obj.language === 'string' ? obj.language : 'PT'
    );
    if (!title || !content) {
      throw new Error('Informe "title" e "content" válidos no JSON do artigo.');
    }
    const slug = await createWikiPage(ctx.user, title, content, summary, language, {
      skipAutoBotCheck: true,
    });
    return `Arquivo /pages/${slug}.json criado com revisão inicial v1.`;
  }

  const talkMatch = /^\/user_talks\/([^/]+)\/messages$/.exec(norm);
  if (talkMatch) {
    const targetUid = talkMatch[1];
    const topic = String(obj.topic ?? '').trim();
    const body = String(obj.body ?? '').trim();
    const messageType = obj.messageType === 'decision' ? 'decision' : 'comment';
    if (!topic || !body) {
      throw new Error('Informe "topic" e "body" válidos no JSON da mensagem.');
    }
    if (messageType === 'decision') {
      await publishStaffDecision(ctx.user, ctx.userRole, targetUid, topic, body);
      return `Decisão permanente criada em /user_talks/${targetUid}/messages.`;
    }
    await postUserTalkMessage(ctx.user, targetUid, topic, body);
    return `Mensagem criada em /user_talks/${targetUid}/messages.`;
  }

  throw new Error(`Criação direta não habilitada para a pasta ${norm}.`);
}

export async function deleteDatabaseTextDocument(
  item: DatabaseFsItem,
  ctx: DatabaseBrowserContext
): Promise<string> {
  if (!item.deletable || !item.docId) {
    throw new Error('Este arquivo não pode ser removido por esta conta ou regra de segurança.');
  }

  if (item.collectionName === 'pages') {
    const targetPage = ctx.pages.find((p) => p.slug === item.docId);
    if (!targetPage) {
      throw new Error('Artigo não encontrado para exclusão.');
    }
    const revSnap = await getDocs(
      query(
        collection(db, 'pages', targetPage.slug, 'revisions'),
        where('isPublished', '==', true),
        limit(200)
      )
    );
    const revisions: WikiRevision[] = [];
    revSnap.forEach((docSnap) => {
      const data = docSnap.data();
      revisions.push({
        id: docSnap.id,
        pageId: String(data.pageId ?? targetPage.slug),
        version: Number(data.version ?? 1),
        title: String(data.title ?? ''),
        content: String(data.content ?? ''),
        summary: String(data.summary ?? ''),
        editorId: String(data.editorId ?? ''),
        editorName: String(data.editorName ?? ''),
        isPublished: data.isPublished !== false,
        createdAt: data.createdAt ?? null,
      });
    });
    await deleteWikiPage(targetPage, revisions, {
      actor: ctx.user,
      actorRole: ctx.userRole,
    });
    return `Arquivo /pages/${targetPage.slug}.json e suas revisões foram removidos.`;
  }

  if (item.collectionName === 'messages' && item.targetUid) {
    await deleteUserTalkMessage(item.targetUid, item.docId);
    return `Mensagem ${item.name} removida.`;
  }

  if (item.collectionName === 'user_blocks') {
    const roleRecord: WikiRoleRecord =
      ctx.roles.find((r) => r.uid === item.docId) ?? {
        uid: item.docId,
        displayName: String(item.rawData?.displayName ?? item.docId),
        role: 'editor',
        assignedBy: '',
        updatedAt: null,
      };
    await unblockUser(ctx.user, ctx.userRole, roleRecord);
    return `Bloqueio ${item.name} removido e usuário notificado.`;
  }

  if (item.collectionName === 'sockpuppet_cases') {
    await deleteSockpuppetCase(item.docId);
    return `Caso ${item.name} removido.`;
  }

  if (item.collectionName === 'account_checks') {
    const path = `account_checks/${item.docId}`;
    try {
      await deleteDoc(doc(db, 'account_checks', item.docId));
      return `Registro ${item.name} removido.`;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  if (item.collectionName === 'users') {
    const path = `users/${item.docId}`;
    try {
      await deleteDoc(doc(db, 'users', item.docId));
      return `Perfil ${item.name} removido.`;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  throw new Error('Operação de exclusão não suportada para este tipo de documento.');
}
