import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  FileText,
  Folder,
  FolderOpen,
  LayoutGrid,
  List,
  MessageSquare,
  Pencil,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  useUnifiedBrowser,
  WikiUnifiedBreadcrumbPrefix,
  WikiUnifiedTreeWrapper,
} from '../context/WikiUnifiedBrowserContext';
import { BLUEPRINT_LIMITS } from '../lib/firebase';
import { getLocaleForLang } from '../lib/i18n';
import { stripSectionPrefix } from '../lib/wikiRootNavigation';
import {
  CHRONUS_DENIED_MESSAGE,
  sanitizeRestrictedLinksInText,
} from '../lib/wikimediaNetwork';
import { formatBytesCompact } from '../lib/wikiDatabaseBrowser';
import {
  deleteUserTalkMessage,
  fetchAllUsersTalkOverview,
  postUserTalkMessage,
  publishStaffDecision,
  subscribeToUserTalkMessages,
} from '../lib/wikiService';
import type {
  AccountCheckRecord,
  AdminUserTalkEntry,
  TalkMessage,
  UserBlockRecord,
  WikiPage,
  WikiRoleName,
  WikiRoleRecord,
} from '../types/wiki';
import { WikiRenderer } from './WikiRenderer';

interface WikiAdminUserTalksProps {
  user: User;
  userRole: WikiRoleName;
  roles: WikiRoleRecord[];
  activeBlocks: UserBlockRecord[];
  accountChecks: AccountCheckRecord[];
  pages: WikiPage[];
  pagesBySlug: Map<string, WikiPage>;
  activeLang: string;
  categoriesEnabled: boolean;
  templatesEnabled: boolean;
  canCreateMissingPages: boolean;
  isBlocked?: boolean;
  initialSelectedUid?: string | null;
  onNavigateSlug: (slug: string, sectionId?: string) => void;
  onCreateMissingPage: (title: string) => void;
  onOpenDiff?: (slug: string, fromVersion: number, toVersion: number) => void;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}

interface DirectoryUser {
  uid: string;
  displayName: string;
  role: WikiRoleName;
}

type TalkFsItemKind = 'folder' | 'message-file' | 'decision-file';
type ViewLayout = 'details' | 'icons';
type SortField = 'name' | 'type' | 'author' | 'size';

interface TalkFsItem {
  id: string;
  name: string;
  displayName: string;
  subtitle: string;
  path: string;
  kind: TalkFsItemKind;
  typeLabel: 'Pasta' | 'Arquivo de mensagem' | 'Arquivo de decisão';
  authorName: string;
  dateLabel: string;
  targetUid: string;
  targetUserName: string;
  targetUserRole: WikiRoleName;
  messageId?: string;
  topic?: string;
  body?: string;
  isDecision?: boolean;
  sizeBytes: number;
}

const ROLE_LABELS: Record<WikiRoleName, string> = {
  editor: 'Editor',
  burocrata: 'Burocrata',
  administrador: 'Administrador',
};

function formatDateTime(
  ts: TalkMessage['createdAt'],
  locale: string
): string {
  if (!ts) return '—';
  try {
    return ts.toDate().toLocaleString(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return '—';
  }
}

function toSafeFilename(raw: string, fallback: string, ext: string): string {
  const slug = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return `${slug || fallback}.${ext}`;
}

export function WikiAdminUserTalks({
  user,
  userRole,
  roles,
  activeBlocks,
  accountChecks,
  pages,
  pagesBySlug,
  activeLang,
  categoriesEnabled,
  templatesEnabled,
  canCreateMissingPages,
  isBlocked = false,
  initialSelectedUid = null,
  onNavigateSlug,
  onCreateMissingPage,
  onOpenDiff,
  onNotify,
  onError,
}: WikiAdminUserTalksProps) {
  const unified = useUnifiedBrowser();
  const sectionPrefix = '/administracao/discussoes';

  const initialPath = initialSelectedUid
    ? `/usuarios/${initialSelectedUid}`
    : '/panorama';

  const [historyStack, setHistoryStack] = useState<string[]>([initialPath]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const currentPath = historyStack[historyIndex] ?? '/panorama';
  const fullDisplayPath = `${sectionPrefix}${currentPath === '/' ? '' : currentPath}`;

  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | WikiRoleName>('all');

  const [messages, setMessages] = useState<TalkMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);

  const [overviewEntries, setOverviewEntries] = useState<AdminUserTalkEntry[]>(
    []
  );
  const [overviewCounts, setOverviewCounts] = useState<Record<string, number>>(
    {}
  );
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewLoaded, setOverviewLoaded] = useState(false);
  const [overviewQuery, setOverviewQuery] = useState('');
  const [overviewTypeFilter, setOverviewTypeFilter] = useState<
    'all' | 'comment' | 'decision'
  >('all');

  const [composeMode, setComposeMode] = useState<'comment' | 'decision'>(
    'comment'
  );
  const [topicDraft, setTopicDraft] = useState('');
  const [bodyDraft, setBodyDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);

  const [selectedFsId, setSelectedFsId] = useState<string | null>(null);
  const [viewLayout, setViewLayout] = useState<ViewLayout>('details');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [editingAddress, setEditingAddress] = useState(false);
  const [addressDraft, setAddressDraft] = useState(
    `${sectionPrefix}${initialPath}`
  );
  const [expandedUsersFolder, setExpandedUsersFolder] = useState(true);

  const locale = getLocaleForLang(activeLang);

  const directoryUsers = useMemo<DirectoryUser[]>(() => {
    const map = new Map<string, DirectoryUser>();
    for (const r of roles) {
      map.set(r.uid, {
        uid: r.uid,
        displayName: r.displayName,
        role: r.role,
      });
    }
    for (const c of accountChecks) {
      if (!map.has(c.uid)) {
        map.set(c.uid, {
          uid: c.uid,
          displayName: c.displayName,
          role: 'editor',
        });
      }
    }
    for (const p of pages) {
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
    return Array.from(map.values()).sort((a, b) =>
      a.displayName.localeCompare(b.displayName, 'pt-BR')
    );
  }, [roles, accountChecks, pages]);

  const blocksByUid = useMemo(() => {
    const map = new Map<string, UserBlockRecord>();
    for (const b of activeBlocks) {
      map.set(b.uid, b);
    }
    return map;
  }, [activeBlocks]);

  const activeUserUid = useMemo(() => {
    if (currentPath.startsWith('/usuarios/')) {
      return currentPath.slice('/usuarios/'.length);
    }
    return null;
  }, [currentPath]);

  const selectedUser = useMemo(
    () => directoryUsers.find((u) => u.uid === activeUserUid) ?? null,
    [directoryUsers, activeUserUid]
  );

  const navigateToPath = useCallback(
    (rawTarget: string) => {
      const cleaned = rawTarget.trim().replace(/\\/g, '/').replace(/\/+/g, '/');
      let next = '/panorama';
      if (cleaned === '/') next = '/';
      else if (cleaned === '/panorama') next = '/panorama';
      else if (cleaned === '/usuarios') next = '/usuarios';
      else if (cleaned.startsWith('/usuarios/')) next = cleaned;
      if (next === currentPath) return;
      setHistoryStack((prev) => [...prev.slice(0, historyIndex + 1), next]);
      setHistoryIndex((idx) => idx + 1);
    },
    [currentPath, historyIndex]
  );

  useEffect(() => {
    const pendingSub = unified.consumePendingSubPath('admin', 'user-talks');
    if (pendingSub !== null) {
      navigateToPath(pendingSub);
    }
  }, [unified, navigateToPath]);

  useEffect(() => {
    if (initialSelectedUid) {
      navigateToPath(`/usuarios/${initialSelectedUid}`);
    }
  }, [initialSelectedUid, navigateToPath]);

  const filteredDirectory = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return directoryUsers.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q) ||
        ROLE_LABELS[u.role].toLowerCase().includes(q)
      );
    });
  }, [directoryUsers, userSearch, roleFilter]);

  useEffect(() => {
    if (!activeUserUid) {
      setMessages([]);
      return;
    }
    setMessagesLoading(true);
    const unsubscribe = subscribeToUserTalkMessages(
      activeUserUid,
      (items) => {
        setMessages(items);
        setMessagesLoading(false);
      },
      (err) => {
        onError(err.message);
        setMessagesLoading(false);
      }
    );
    return () => unsubscribe();
  }, [activeUserUid, onError]);

  const loadOverview = useCallback(async () => {
    if (directoryUsers.length === 0) {
      setOverviewEntries([]);
      setOverviewCounts({});
      setOverviewLoaded(true);
      return;
    }
    setOverviewLoading(true);
    onError('');
    try {
      const result = await fetchAllUsersTalkOverview(directoryUsers);
      setOverviewEntries(result.entries);
      setOverviewCounts(result.countByUser);
      setOverviewLoaded(true);
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar o panorama das discussões.'
      );
    } finally {
      setOverviewLoading(false);
    }
  }, [directoryUsers, onError]);

  useEffect(() => {
    if (
      currentPath === '/panorama' &&
      !overviewLoaded &&
      directoryUsers.length > 0
    ) {
      void loadOverview();
    }
  }, [currentPath, overviewLoaded, directoryUsers.length, loadOverview]);

  const overviewStats = useMemo(() => {
    const usersWithMessages = Object.values(overviewCounts).filter(
      (count) => count > 0
    ).length;
    const decisions = overviewEntries.filter(
      (e) => e.messageType === 'decision'
    ).length;
    const comments = overviewEntries.length - decisions;
    return {
      usersChecked: Math.min(directoryUsers.length, 60),
      usersWithMessages,
      totalMessages: overviewEntries.length,
      decisions,
      comments,
    };
  }, [directoryUsers.length, overviewCounts, overviewEntries]);

  const fsItems = useMemo<TalkFsItem[]>(() => {
    const q = overviewQuery.trim().toLowerCase();

    if (currentPath === '/') {
      return [
        {
          id: 'dir-panorama',
          name: 'panorama',
          displayName: 'Visão geral (todas as mensagens e decisões)',
          subtitle: `${overviewEntries.length} registro(s) carregado(s)`,
          path: '/panorama',
          kind: 'folder',
          typeLabel: 'Pasta',
          authorName: 'Sistema',
          dateLabel: '—',
          targetUid: '',
          targetUserName: '',
          targetUserRole: 'editor',
          sizeBytes: 0,
        },
        {
          id: 'dir-usuarios',
          name: 'usuarios',
          displayName: 'Pastas individuais por colaborador',
          subtitle: `${directoryUsers.length} usuário(s) no diretório`,
          path: '/usuarios',
          kind: 'folder',
          typeLabel: 'Pasta',
          authorName: 'Sistema',
          dateLabel: '—',
          targetUid: '',
          targetUserName: '',
          targetUserRole: 'editor',
          sizeBytes: 0,
        },
      ];
    }

    if (currentPath === '/usuarios') {
      return filteredDirectory.map((u) => {
        const blockInfo = blocksByUid.get(u.uid);
        const count = overviewCounts[u.uid];
        return {
          id: `dir-user-${u.uid}`,
          name: toSafeFilename(u.displayName, u.uid.slice(0, 8), 'pasta').replace(
            /\.pasta$/,
            ''
          ),
          displayName: u.displayName,
          subtitle: `${ROLE_LABELS[u.role]}${blockInfo ? ' · Bloqueado' : ''}${
            count !== undefined ? ` · ${count} msg` : ''
          }`,
          path: `/usuarios/${u.uid}`,
          kind: 'folder',
          typeLabel: 'Pasta',
          authorName: ROLE_LABELS[u.role],
          dateLabel: blockInfo ? `Bloqueado (${blockInfo.durationLabel})` : 'Ativo',
          targetUid: u.uid,
          targetUserName: u.displayName,
          targetUserRole: u.role,
          sizeBytes: 0,
        };
      });
    }

    if (activeUserUid && selectedUser) {
      return messages
        .filter((m) => {
          const isDec = m.messageType === 'decision';
          if (overviewTypeFilter === 'comment' && isDec) return false;
          if (overviewTypeFilter === 'decision' && !isDec) return false;
          if (!q) return true;
          return (
            m.topic.toLowerCase().includes(q) ||
            m.body.toLowerCase().includes(q) ||
            m.authorName.toLowerCase().includes(q)
          );
        })
        .map((m) => {
          const isDecision = m.messageType === 'decision';
          const ext = isDecision ? 'dec' : 'msg';
          const filename = toSafeFilename(m.topic, m.id.slice(0, 6), ext);
          return {
            id: `msg-${selectedUser.uid}-${m.id}`,
            name: filename,
            displayName: m.topic,
            subtitle: `${m.authorName} · ${formatDateTime(m.createdAt, locale)}`,
            path: `/usuarios/${selectedUser.uid}/${filename}`,
            kind: isDecision ? 'decision-file' : 'message-file',
            typeLabel: isDecision
              ? 'Arquivo de decisão'
              : 'Arquivo de mensagem',
            authorName: m.authorName,
            dateLabel: formatDateTime(m.createdAt, locale),
            targetUid: selectedUser.uid,
            targetUserName: selectedUser.displayName,
            targetUserRole: selectedUser.role,
            messageId: m.id,
            topic: m.topic,
            body: m.body,
            isDecision,
            sizeBytes: Math.max(64, new Blob([`${m.topic}\n${m.body}`]).size),
          };
        });
    }

    // /panorama
    return overviewEntries
      .filter((entry) => {
        const entryType = entry.messageType === 'decision' ? 'decision' : 'comment';
        if (overviewTypeFilter !== 'all' && entryType !== overviewTypeFilter) {
          return false;
        }
        if (!q) return true;
        return (
          entry.targetUserName.toLowerCase().includes(q) ||
          entry.authorName.toLowerCase().includes(q) ||
          entry.topic.toLowerCase().includes(q) ||
          entry.body.toLowerCase().includes(q)
        );
      })
      .map((entry) => {
        const isDecision = entry.messageType === 'decision';
        const ext = isDecision ? 'dec' : 'msg';
        const filename = toSafeFilename(
          `${entry.targetUserName}_${entry.topic}`,
          entry.id.slice(0, 6),
          ext
        );
        return {
          id: `ov-${entry.targetUserId}:${entry.id}`,
          name: filename,
          displayName: entry.topic,
          subtitle: `Discussão de ${entry.targetUserName} · por ${entry.authorName}`,
          path: `/panorama/${filename}`,
          kind: isDecision ? 'decision-file' : 'message-file',
          typeLabel: isDecision ? 'Arquivo de decisão' : 'Arquivo de mensagem',
          authorName: entry.authorName,
          dateLabel: formatDateTime(entry.createdAt, locale),
          targetUid: entry.targetUserId,
          targetUserName: entry.targetUserName,
          targetUserRole: entry.targetUserRole,
          messageId: entry.id,
          topic: entry.topic,
          body: entry.body,
          isDecision,
          sizeBytes: Math.max(
            64,
            new Blob([`${entry.topic}\n${entry.body}`]).size
          ),
        };
      });
  }, [
    currentPath,
    overviewEntries,
    directoryUsers.length,
    filteredDirectory,
    blocksByUid,
    overviewCounts,
    activeUserUid,
    selectedUser,
    messages,
    overviewTypeFilter,
    overviewQuery,
    locale,
  ]);

  const sortedFsItems = useMemo(() => {
    return [...fsItems].sort((a, b) => {
      if (a.kind === 'folder' && b.kind !== 'folder') return -1;
      if (a.kind !== 'folder' && b.kind === 'folder') return 1;
      let cmp = 0;
      if (sortField === 'name') cmp = a.name.localeCompare(b.name, 'pt-BR');
      else if (sortField === 'type')
        cmp = a.typeLabel.localeCompare(b.typeLabel, 'pt-BR');
      else if (sortField === 'author')
        cmp = a.authorName.localeCompare(b.authorName, 'pt-BR');
      else if (sortField === 'size') cmp = a.sizeBytes - b.sizeBytes;
      return sortAsc ? cmp : -cmp;
    });
  }, [fsItems, sortField, sortAsc]);

  useEffect(() => {
    setAddressDraft(fullDisplayPath);
    if (currentPath === '/') {
      setSelectedFsId(null);
      return;
    }
    setSelectedFsId((prev) => {
      if (prev && sortedFsItems.some((item) => item.id === prev)) {
        return prev;
      }
      return sortedFsItems[0]?.id ?? null;
    });
  }, [currentPath, fullDisplayPath, sortedFsItems]);

  const selectedFsItem = useMemo(
    () => sortedFsItems.find((i) => i.id === selectedFsId) ?? null,
    [sortedFsItems, selectedFsId]
  );

  const restrictedLinkCount = useMemo(
    () =>
      composeMode === 'comment'
        ? sanitizeRestrictedLinksInText(topicDraft).foundCount +
          sanitizeRestrictedLinksInText(bodyDraft).foundCount
        : 0,
    [composeMode, topicDraft, bodyDraft]
  );

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    onError('');
    if (!topicDraft.trim() || !bodyDraft.trim()) {
      onError('Preencha o assunto e o texto antes de publicar.');
      return;
    }

    setSubmitting(true);
    try {
      if (composeMode === 'decision') {
        await publishStaffDecision(
          user,
          userRole,
          selectedUser.uid,
          topicDraft,
          bodyDraft
        );
        onNotify(
          `Decisão oficial publicada permanentemente na discussão de ${selectedUser.displayName}.`
        );
      } else {
        const { sanitized: safeTopic } = sanitizeRestrictedLinksInText(topicDraft);
        const { sanitized: safeBody } = sanitizeRestrictedLinksInText(bodyDraft);
        let citedNames: string[] = [];
        await postUserTalkMessage(user, selectedUser.uid, safeTopic, safeBody, {
          userDirectory: directoryUsers.map((u) => ({
            uid: u.uid,
            displayName: u.displayName,
            role: u.role,
          })),
          onUsersCited: (names) => {
            citedNames = names;
          },
        });
        const citeNote =
          citedNames.length > 0
            ? ` Usuários notificados via citação: ${citedNames.join(', ')}.`
            : '';
        onNotify(
          `Mensagem publicada na página de discussão de ${selectedUser.displayName}.${citeNote}`
        );
      }
      setTopicDraft('');
      setBodyDraft('');
      setOverviewLoaded(false);
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Não foi possível publicar na página de discussão.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMessage = async (
    targetUserId: string,
    messageId: string
  ) => {
    const key = `${targetUserId}:${messageId}`;
    setDeletingKey(key);
    onError('');
    try {
      await deleteUserTalkMessage(targetUserId, messageId);
      setOverviewEntries((prev) =>
        prev.filter(
          (item) => !(item.targetUserId === targetUserId && item.id === messageId)
        )
      );
      setOverviewCounts((prev) => ({
        ...prev,
        [targetUserId]: Math.max(0, (prev[targetUserId] ?? 1) - 1),
      }));
      onNotify('Mensagem removida da página de discussão.');
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Não foi possível remover a mensagem.'
      );
    } finally {
      setDeletingKey(null);
    }
  };

  const handleGoBack = () => {
    if (historyIndex <= 0) return;
    setHistoryIndex((idx) => idx - 1);
  };

  const handleGoForward = () => {
    if (historyIndex >= historyStack.length - 1) return;
    setHistoryIndex((idx) => idx + 1);
  };

  const handleGoUp = () => {
    if (currentPath === '/') {
      if (unified.isAvailable) {
        unified.openAdminSection('overview', '/');
      }
      return;
    }
    if (currentPath.startsWith('/usuarios/')) {
      navigateToPath('/usuarios');
      return;
    }
    navigateToPath('/');
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const sortIndicator = (field: SortField) => {
    if (sortField !== field) return null;
    return sortAsc ? ' ▲' : ' ▼';
  };

  const pathSegments = useMemo(() => {
    if (currentPath === '/') return [];
    const parts = currentPath.split('/').filter(Boolean);
    return parts.map((seg, idx) => {
      let label = seg;
      if (idx === 1 && parts[0] === 'usuarios') {
        label =
          directoryUsers.find((u) => u.uid === seg)?.displayName ?? seg.slice(0, 8);
      }
      return {
        label,
        path: `/${parts.slice(0, idx + 1).join('/')}`,
      };
    });
  }, [currentPath, directoryUsers]);

  const handleOpenFsItem = (item: TalkFsItem) => {
    if (item.kind === 'folder') {
      navigateToPath(item.path);
      return;
    }
    if (item.targetUid && currentPath === '/panorama') {
      navigateToPath(`/usuarios/${item.targetUid}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--wiki-border)] pb-3">
        <div>
          <h2 className="font-serif text-[1.45rem] font-normal text-[var(--wiki-text)]">
            Navegador de arquivos — Discussões dos usuários
          </h2>
          <p className="text-xs text-[var(--wiki-text-muted)] mt-1">
            Pastas individuais por colaborador e panorama geral com mensagens classificadas como <strong className="text-[var(--wiki-text)]">Arquivo de mensagem</strong> (<code className="font-mono text-[11px]">.msg</code>) e decisões oficiais como <strong className="text-[var(--wiki-text)]">Arquivo de decisão</strong> (<code className="font-mono text-[11px]">.dec</code>).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={overviewLoading}
            onClick={() => void loadOverview()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-alt)] disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${overviewLoading ? 'animate-spin' : ''}`}
            />
            <span>{overviewLoading ? 'Atualizando...' : 'Atualizar panorama'}</span>
          </button>
        </div>
      </div>

      {/* Preserved KPI Overview Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4">
          <p className="text-xs text-[var(--wiki-text-muted)]">
            Usuários verificados
          </p>
          <p className="font-serif text-2xl text-[var(--wiki-text)] mt-1 tabular-nums">
            {overviewStats.usersChecked}
          </p>
        </div>
        <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4">
          <p className="text-xs text-[var(--wiki-text-muted)]">
            Com discussões ativas
          </p>
          <p className="font-serif text-2xl text-[var(--wiki-text)] mt-1 tabular-nums">
            {overviewStats.usersWithMessages}
          </p>
        </div>
        <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4">
          <p className="text-xs text-[var(--wiki-text-muted)]">Comentários</p>
          <p className="font-serif text-2xl text-[var(--wiki-text)] mt-1 tabular-nums">
            {overviewStats.comments}
          </p>
        </div>
        <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4">
          <p className="text-xs text-[var(--wiki-text-muted)]">
            Decisões permanentes
          </p>
          <p className="font-serif text-2xl text-[var(--wiki-text)] mt-1 tabular-nums">
            {overviewStats.decisions}
          </p>
        </div>
      </section>

      {/* OS File Explorer */}
      <div className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] shadow-sm overflow-hidden">
        <div className="bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border-strong)] px-3 py-2 flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleGoBack}
              disabled={historyIndex <= 0}
              title="Voltar"
              aria-label="Voltar"
              className="p-1.5 border border-[var(--wiki-border)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] disabled:opacity-40 cursor-pointer disabled:cursor-default"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleGoForward}
              disabled={historyIndex >= historyStack.length - 1}
              title="Avançar"
              aria-label="Avançar"
              className="p-1.5 border border-[var(--wiki-border)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] disabled:opacity-40 cursor-pointer disabled:cursor-default"
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleGoUp}
              disabled={!unified.isAvailable && currentPath === '/'}
              title={
                currentPath === '/' && unified.isAvailable
                  ? 'Subir para /administracao'
                  : 'Subir um nível'
              }
              aria-label="Subir um nível"
              className="p-1.5 border border-[var(--wiki-border)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] disabled:opacity-40 cursor-pointer disabled:cursor-default"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 min-w-[180px]">
            {editingAddress ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setEditingAddress(false);
                  if (unified.navigateUnifiedPath(addressDraft)) return;
                  navigateToPath(stripSectionPrefix(addressDraft, sectionPrefix));
                }}
              >
                <input
                  type="text"
                  value={addressDraft}
                  onChange={(e) => setAddressDraft(e.target.value)}
                  onBlur={() => setEditingAddress(false)}
                  autoFocus
                  aria-label="Caminho nas discussões"
                  className="w-full border border-[var(--wiki-accent)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs font-mono text-[var(--wiki-text)] focus:outline-none"
                />
              </form>
            ) : (
              <div className="flex items-center justify-between border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs">
                <div className="flex items-center gap-1 flex-wrap overflow-hidden">
                  <WikiUnifiedBreadcrumbPrefix
                    sectionSlug="administracao"
                    adminSubSlug="discussoes"
                    onResetLocalRoot={() => navigateToPath('/')}
                  />
                  {pathSegments.map((seg) => (
                    <span
                      key={seg.path}
                      className="flex items-center gap-1 min-w-0"
                    >
                      <ChevronRight className="w-3 h-3 text-[var(--wiki-text-muted)] shrink-0" />
                      <button
                        type="button"
                        onClick={() => navigateToPath(seg.path)}
                        className="text-[var(--wiki-text)] hover:text-[var(--wiki-accent)] hover:underline font-mono truncate cursor-pointer"
                      >
                        {seg.label}
                      </button>
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAddressDraft(fullDisplayPath);
                    setEditingAddress(true);
                  }}
                  title="Editar caminho"
                  aria-label="Editar caminho"
                  className="text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] p-0.5 cursor-pointer shrink-0 ml-2"
                >
                  <Pencil className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {currentPath === '/usuarios' ? (
              <select
                value={roleFilter}
                onChange={(e) =>
                  setRoleFilter(e.target.value as 'all' | WikiRoleName)
                }
                aria-label="Filtrar colaboradores por cargo"
                className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
              >
                <option value="all">Todos os cargos</option>
                <option value="editor">Editor</option>
                <option value="burocrata">Burocrata</option>
                <option value="administrador">Administrador</option>
              </select>
            ) : (
              <select
                value={overviewTypeFilter}
                onChange={(e) =>
                  setOverviewTypeFilter(
                    e.target.value as 'all' | 'comment' | 'decision'
                  )
                }
                aria-label="Filtrar por tipo de arquivo"
                className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
              >
                <option value="all">Todos os registros</option>
                <option value="comment">Apenas comentários</option>
                <option value="decision">Apenas decisões oficiais</option>
              </select>
            )}

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--wiki-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={currentPath === '/usuarios' ? userSearch : overviewQuery}
                onChange={(e) =>
                  currentPath === '/usuarios'
                    ? setUserSearch(e.target.value)
                    : setOverviewQuery(e.target.value)
                }
                placeholder={
                  currentPath === '/usuarios'
                    ? 'Buscar colaborador...'
                    : 'Filtrar mensagens...'
                }
                aria-label="Filtrar discussões"
                className="w-40 border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] pl-8 pr-2.5 py-1 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
              />
            </div>

            <div className="flex border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)]">
              <button
                type="button"
                onClick={() => setViewLayout('details')}
                title="Lista com detalhes"
                aria-label="Visualização em detalhes"
                className={`p-1.5 cursor-pointer ${
                  viewLayout === 'details'
                    ? 'bg-[var(--wiki-accent-btn)] text-white'
                    : 'text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewLayout('icons')}
                title="Ícones grandes"
                aria-label="Visualização em ícones"
                className={`p-1.5 border-l border-[var(--wiki-border-strong)] cursor-pointer ${
                  viewLayout === 'icons'
                    ? 'bg-[var(--wiki-accent-btn)] text-white'
                    : 'text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* 3-Pane Explorer Body */}
        <div className="grid grid-cols-1 lg:grid-cols-[245px_minmax(0,1fr)_410px] min-h-[450px]">
          {/* Left Tree */}
          <aside className="border-b lg:border-b-0 lg:border-r border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-2.5 text-xs space-y-1 overflow-y-auto max-h-[580px]">
            <WikiUnifiedTreeWrapper
              activeSection="admin"
              activeAdminTab="user-talks"
            >
            <button
              type="button"
              onClick={() => navigateToPath('/')}
              className={`w-full flex items-center gap-1.5 px-2 py-1 text-left cursor-pointer ${
                currentPath === '/'
                  ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                  : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Discussões</span>
            </button>

            <div className="pl-2.5 space-y-0.5">
              <button
                type="button"
                onClick={() => navigateToPath('/panorama')}
                className={`w-full flex items-center justify-between gap-2 px-2 py-1 text-left cursor-pointer ${
                  currentPath === '/panorama'
                    ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                    : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <Folder className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate font-mono">panorama</span>
                </span>
                <span className="text-[11px] font-mono opacity-80">
                  {overviewEntries.length}
                </span>
              </button>

              <div>
                <div className="flex items-center">
                  <button
                    type="button"
                    onClick={() => setExpandedUsersFolder((p) => !p)}
                    aria-label="Expandir pasta de usuários"
                    className="p-0.5 text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] cursor-pointer"
                  >
                    {expandedUsersFolder ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateToPath('/usuarios')}
                    className={`flex-1 flex items-center justify-between gap-2 px-1.5 py-1 text-left cursor-pointer ${
                      currentPath === '/usuarios'
                        ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                        : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Folder className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate font-mono">usuarios</span>
                    </span>
                    <span className="text-[11px] font-mono opacity-80">
                      {directoryUsers.length}
                    </span>
                  </button>
                </div>

                {expandedUsersFolder && (
                  <div className="pl-4 space-y-0.5 mt-0.5 max-h-[340px] overflow-y-auto">
                    {directoryUsers.map((u) => {
                      const targetPath = `/usuarios/${u.uid}`;
                      const isActive = currentPath === targetPath;
                      const knownCount = overviewCounts[u.uid];
                      return (
                        <button
                          key={u.uid}
                          type="button"
                          onClick={() => navigateToPath(targetPath)}
                          className={`w-full flex items-center justify-between gap-1.5 px-2 py-1 text-left cursor-pointer ${
                            isActive
                              ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                              : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                          }`}
                        >
                          <span className="flex items-center gap-1.5 min-w-0">
                            <Folder className="w-3 h-3 shrink-0" />
                            <span className="truncate">{u.displayName}</span>
                          </span>
                          {knownCount !== undefined && (
                            <span className="text-[10px] font-mono opacity-80 shrink-0">
                              {knownCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
            </WikiUnifiedTreeWrapper>
          </aside>

          {/* Center File List */}
          <div className="border-b lg:border-b-0 lg:border-r border-[var(--wiki-border)] bg-[var(--wiki-surface)] overflow-auto max-h-[580px]">
            {(currentPath === '/panorama' && overviewLoading && !overviewLoaded) ||
            (activeUserUid && messagesLoading) ? (
              <div className="p-8 text-center text-sm text-[var(--wiki-text-muted)]">
                Carregando arquivos da discussão...
              </div>
            ) : sortedFsItems.length === 0 ? (
              <div className="p-8 text-center text-sm text-[var(--wiki-text-muted)]">
                Nenhum arquivo ou pasta encontrado neste diretório.
              </div>
            ) : viewLayout === 'details' ? (
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border-strong)] z-10">
                  <tr className="text-[var(--wiki-text-muted)] font-semibold">
                    <th className="py-2 px-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('name')}
                        className="hover:text-[var(--wiki-text)] cursor-pointer"
                      >
                        Nome{sortIndicator('name')}
                      </button>
                    </th>
                    <th className="py-2 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleSort('type')}
                        className="hover:text-[var(--wiki-text)] cursor-pointer"
                      >
                        Tipo{sortIndicator('type')}
                      </button>
                    </th>
                    <th className="py-2 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleSort('author')}
                        className="hover:text-[var(--wiki-text)] cursor-pointer"
                      >
                        Autor / Cargo{sortIndicator('author')}
                      </button>
                    </th>
                    <th className="py-2 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleSort('size')}
                        className="hover:text-[var(--wiki-text)] cursor-pointer"
                      >
                        Tamanho{sortIndicator('size')}
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--wiki-border)]">
                  {sortedFsItems.map((item) => {
                    const isSelected = selectedFsId === item.id;
                    return (
                      <tr
                        key={item.id}
                        onClick={() => setSelectedFsId(item.id)}
                        onDoubleClick={() => handleOpenFsItem(item)}
                        className={`cursor-pointer select-none ${
                          isSelected
                            ? 'bg-[var(--wiki-accent-btn)] text-white'
                            : 'hover:bg-[var(--wiki-surface-alt)] text-[var(--wiki-text)]'
                        }`}
                      >
                        <td className="py-2 px-3">
                          <div className="flex items-center gap-2 min-w-0">
                            {item.kind === 'folder' ? (
                              <Folder
                                className={`w-4 h-4 shrink-0 ${
                                  isSelected
                                    ? 'text-white'
                                    : 'text-[var(--wiki-accent)]'
                                }`}
                              />
                            ) : item.kind === 'decision-file' ? (
                              <ShieldCheck
                                className={`w-4 h-4 shrink-0 ${
                                  isSelected
                                    ? 'text-white'
                                    : 'text-[var(--wiki-accent)]'
                                }`}
                              />
                            ) : (
                              <MessageSquare
                                className={`w-4 h-4 shrink-0 ${
                                  isSelected
                                    ? 'text-white'
                                    : 'text-[var(--wiki-text-muted)]'
                                }`}
                              />
                            )}
                            <div className="min-w-0">
                              <div className="font-mono font-medium truncate">
                                {item.name}
                              </div>
                              <div
                                className={`text-[11px] truncate ${
                                  isSelected
                                    ? 'text-white/85'
                                    : 'text-[var(--wiki-text-muted)]'
                                }`}
                              >
                                {item.displayName} — {item.subtitle}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td
                          className={`py-2 px-3 whitespace-nowrap ${
                            isSelected
                              ? 'text-white/90'
                              : 'text-[var(--wiki-text-muted)]'
                          }`}
                        >
                          {item.typeLabel}
                        </td>
                        <td
                          className={`py-2 px-3 whitespace-nowrap ${
                            isSelected
                              ? 'text-white/90'
                              : 'text-[var(--wiki-text-muted)]'
                          }`}
                        >
                          {item.authorName}
                        </td>
                        <td
                          className={`py-2 px-3 text-right font-mono tabular-nums whitespace-nowrap ${
                            isSelected
                              ? 'text-white/90'
                              : 'text-[var(--wiki-text-muted)]'
                          }`}
                        >
                          {item.kind === 'folder'
                            ? '—'
                            : formatBytesCompact(item.sizeBytes)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="p-3 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {sortedFsItems.map((item) => {
                  const isSelected = selectedFsId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedFsId(item.id)}
                      onDoubleClick={() => handleOpenFsItem(item)}
                      className={`flex flex-col items-center text-center p-3 border transition-colors cursor-pointer select-none ${
                        isSelected
                          ? 'bg-[var(--wiki-accent-btn)] text-white border-[var(--wiki-accent)]'
                          : 'bg-[var(--wiki-surface)] text-[var(--wiki-text)] border-[var(--wiki-border)] hover:bg-[var(--wiki-surface-alt)]'
                      }`}
                    >
                      {item.kind === 'folder' ? (
                        <Folder
                          className={`w-8 h-8 mb-1.5 ${
                            isSelected ? 'text-white' : 'text-[var(--wiki-accent)]'
                          }`}
                        />
                      ) : item.kind === 'decision-file' ? (
                        <ShieldCheck
                          className={`w-8 h-8 mb-1.5 ${
                            isSelected ? 'text-white' : 'text-[var(--wiki-accent)]'
                          }`}
                        />
                      ) : (
                        <FileText
                          className={`w-8 h-8 mb-1.5 ${
                            isSelected
                              ? 'text-white'
                              : 'text-[var(--wiki-text-muted)]'
                          }`}
                        />
                      )}
                      <span className="font-mono text-xs font-medium break-all line-clamp-1">
                        {item.name}
                      </span>
                      <span
                        className={`text-[10px] mt-0.5 line-clamp-1 ${
                          isSelected
                            ? 'text-white/85'
                            : 'text-[var(--wiki-text-muted)]'
                        }`}
                      >
                        {item.typeLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Inspector Pane */}
          <aside className="bg-[var(--wiki-surface-alt)] p-3.5 text-xs flex flex-col justify-between gap-4 overflow-y-auto max-h-[580px]">
            {!selectedFsItem ? (
              <div className="space-y-2 text-[var(--wiki-text-muted)]">
                <p className="font-semibold text-[var(--wiki-text)]">
                  Leitor da Discussão
                </p>
                <p>
                  Selecione uma pasta de usuário ou um arquivo de mensagem/decisão para visualizar o conteúdo formatado em Wiki.
                </p>
              </div>
            ) : selectedFsItem.kind === 'folder' ? (
              <div className="space-y-3">
                <div className="flex items-start gap-2.5 border-b border-[var(--wiki-border)] pb-3">
                  <Folder className="w-6 h-6 text-[var(--wiki-accent)] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="font-mono font-semibold text-sm text-[var(--wiki-text)] break-all">
                      {selectedFsItem.displayName}
                    </div>
                    <div className="text-[var(--wiki-text-muted)]">
                      Tipo: Pasta
                    </div>
                  </div>
                </div>
                <p className="text-[var(--wiki-text-muted)]">
                  {selectedFsItem.subtitle}
                </p>
                <button
                  type="button"
                  onClick={() => navigateToPath(selectedFsItem.path)}
                  className="w-full px-3 py-2 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] cursor-pointer"
                >
                  Abrir pasta
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-start gap-2.5 border-b border-[var(--wiki-border)] pb-2.5">
                  {selectedFsItem.isDecision ? (
                    <ShieldCheck className="w-6 h-6 text-[var(--wiki-accent)] shrink-0 mt-0.5" />
                  ) : (
                    <MessageSquare className="w-6 h-6 text-[var(--wiki-accent)] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="font-serif text-base text-[var(--wiki-text)]">
                      {selectedFsItem.topic}
                    </div>
                    <div className="text-[11px] text-[var(--wiki-text-muted)] mt-0.5">
                      Tipo: <strong>{selectedFsItem.typeLabel}</strong> ·{' '}
                      {formatBytesCompact(selectedFsItem.sizeBytes)}
                    </div>
                    <div className="text-[11px] text-[var(--wiki-text-muted)]">
                      Discussão de{' '}
                      <strong className="text-[var(--wiki-text)]">
                        {selectedFsItem.targetUserName}
                      </strong>{' '}
                      · Autor: {selectedFsItem.authorName} ·{' '}
                      {selectedFsItem.dateLabel}
                    </div>
                  </div>
                </div>

                <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-3 max-h-[280px] overflow-y-auto">
                  <WikiRenderer
                    content={selectedFsItem.body || ''}
                    pagesBySlug={pagesBySlug}
                    currentLang={activeLang}
                    categoriesEnabled={categoriesEnabled}
                    templatesEnabled={templatesEnabled}
                    canCreateMissingPages={canCreateMissingPages}
                    onNavigateSlug={onNavigateSlug}
                    onCreateMissingPage={onCreateMissingPage}
                    onOpenDiff={onOpenDiff}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  {selectedFsItem.targetUid &&
                    currentPath !== `/usuarios/${selectedFsItem.targetUid}` && (
                      <button
                        type="button"
                        onClick={() =>
                          navigateToPath(`/usuarios/${selectedFsItem.targetUid}`)
                        }
                        className="px-3 py-1.5 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] cursor-pointer"
                      >
                        Abrir pasta do usuário
                      </button>
                    )}

                  {!isBlocked &&
                    !selectedFsItem.isDecision &&
                    selectedFsItem.messageId && (
                      <button
                        type="button"
                        disabled={
                          deletingKey ===
                          `${selectedFsItem.targetUid}:${selectedFsItem.messageId}`
                        }
                        onClick={() =>
                          selectedFsItem.messageId &&
                          void handleDeleteMessage(
                            selectedFsItem.targetUid,
                            selectedFsItem.messageId
                          )
                        }
                        className="px-3 py-1.5 text-xs font-medium border border-[var(--wiki-alert-border)] bg-[var(--wiki-surface)] text-[var(--wiki-red-link)] hover:bg-[var(--wiki-alert-bg)] disabled:opacity-50 cursor-pointer"
                      >
                        {deletingKey ===
                        `${selectedFsItem.targetUid}:${selectedFsItem.messageId}`
                          ? 'Removendo...'
                          : 'Remover mensagem'}
                      </button>
                    )}
                </div>
              </div>
            )}

            <div className="border-t border-[var(--wiki-border)] pt-2 text-[11px] text-[var(--wiki-text-muted)]">
              Pasta atual: <code className="font-mono">{fullDisplayPath}</code>
            </div>
          </aside>
        </div>

        <div className="border-t border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] px-3 py-1.5 text-[11px] text-[var(--wiki-text-muted)] flex flex-wrap items-center justify-between gap-2 tabular-nums">
          <span>
            {sortedFsItems.length}{' '}
            {sortedFsItems.length === 1 ? 'item' : 'itens'} em {fullDisplayPath}
          </span>
          <span>
            {selectedFsItem
              ? `Selecionado: ${selectedFsItem.name} (${selectedFsItem.typeLabel})`
              : 'Nenhum item selecionado'}
          </span>
        </div>
      </div>

      {/* Preserved Normal Comment & Permanent Decision Composer when inspecting a user's folder */}
      {selectedUser && (
        <section className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="font-serif text-lg font-normal text-[var(--wiki-text)]">
                Publicar na discussão de {selectedUser.displayName}
              </h4>
              <p className="text-xs text-[var(--wiki-text-muted)] tabular-nums">
                {ROLE_LABELS[selectedUser.role]} · UID:{' '}
                <span className="font-mono">{selectedUser.uid}</span>
                {blocksByUid.get(selectedUser.uid)
                  ? ` · Bloqueado (${blocksByUid.get(selectedUser.uid)?.durationLabel})`
                  : ''}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setComposeMode('comment')}
                className={`px-3 py-1 text-xs border transition-colors cursor-pointer ${
                  composeMode === 'comment'
                    ? 'border-[var(--wiki-accent)] bg-[var(--wiki-accent-btn)] text-white font-medium'
                    : 'border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)]'
                }`}
              >
                Comentário
              </button>
              <button
                type="button"
                onClick={() => setComposeMode('decision')}
                className={`px-3 py-1 text-xs border transition-colors cursor-pointer ${
                  composeMode === 'decision'
                    ? 'border-[var(--wiki-accent)] bg-[var(--wiki-accent-btn)] text-white font-medium'
                    : 'border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)]'
                }`}
              >
                Decisão permanente
              </button>
            </div>
          </div>

          {isBlocked ? (
            <p className="text-sm text-[var(--wiki-alert-text)]">
              Sua conta está bloqueada temporariamente e não pode publicar mensagens.
            </p>
          ) : (
            <form onSubmit={(e) => void handlePublish(e)} className="space-y-3">
              {restrictedLinkCount > 0 && (
                <div
                  role="alert"
                  className="border border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] text-[var(--wiki-alert-text)] px-3.5 py-2 text-xs font-mono"
                >
                  {CHRONUS_DENIED_MESSAGE}
                </div>
              )}
              <input
                type="text"
                value={topicDraft}
                maxLength={BLUEPRINT_LIMITS.TALK_TOPIC_MAX}
                onChange={(e) => setTopicDraft(e.target.value)}
                placeholder={
                  composeMode === 'decision'
                    ? 'Título da decisão administrativa...'
                    : 'Assunto da mensagem...'
                }
                className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3.5 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] focus:ring-1 focus:ring-[var(--wiki-accent)]"
              />
              <textarea
                value={bodyDraft}
                maxLength={BLUEPRINT_LIMITS.TALK_BODY_MAX}
                onChange={(e) => setBodyDraft(e.target.value)}
                rows={4}
                placeholder={
                  composeMode === 'decision'
                    ? 'Descreva a decisão administrativa (não poderá ser removida)...'
                    : 'Escreva uma mensagem ou orientação usando sintaxe Wiki...'
                }
                className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] p-3.5 font-mono text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] focus:ring-1 focus:ring-[var(--wiki-accent)]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                {submitting
                  ? 'Publicando...'
                  : composeMode === 'decision'
                    ? 'Publicar decisão permanente'
                    : 'Publicar mensagem'}
              </button>
            </form>
          )}
        </section>
      )}
    </div>
  );
}
