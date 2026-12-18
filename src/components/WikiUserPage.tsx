import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronRight,
  Download,
  ExternalLink,
  FileCheck2,
  FileCode2,
  FileJson,
  FileText,
  Folder,
  FolderOpen,
  History,
  LayoutGrid,
  List,
  MessageSquare,
  Pencil,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  useUnifiedBrowser,
  WikiUnifiedBreadcrumbPrefix,
  WikiUnifiedTreeWrapper,
} from '../context/WikiUnifiedBrowserContext';
import { BLUEPRINT_LIMITS } from '../lib/firebase';
import { getLocaleForLang, type TranslationMessages } from '../lib/i18n';
import { formatBytesCompact } from '../lib/wikiDatabaseBrowser';
import { stripSectionPrefix } from '../lib/wikiRootNavigation';
import {
  CHRONUS_DENIED_MESSAGE,
  sanitizeRestrictedLinksInText,
} from '../lib/wikimediaNetwork';
import {
  deletePersonalAccountData,
  deleteUserTalkMessage,
  postUserTalkMessage,
  subscribeToUserAccount,
  subscribeToUserEdits,
  subscribeToUserTalkMessages,
  updateUserBio,
} from '../lib/wikiService';
import {
  getUserExplorerParentPath,
  listUserExplorerFolder,
  normalizeUserExplorerPath,
  USER_EDITS_PATH,
  USER_PRIVACY_PATH,
  USER_PROFILE_PATH,
  USER_TALK_PATH,
  userPathToTab,
  userTabToPath,
  type UserFsItem,
} from '../lib/wikiUserBrowser';
import type { LegalTab } from './WikiLegalSection';
import type {
  TalkMessage,
  UserAccount,
  UserEditRecord,
  WikiPage,
  WikiRoleName,
  WikiUserDirectoryEntry,
} from '../types/wiki';
import { WikiRenderer } from './WikiRenderer';

export type UserTab = 'profile' | 'talk' | 'edits' | 'privacy';

type ViewLayout = 'details' | 'icons';
type SortField = 'name' | 'type' | 'status' | 'size';

interface WikiUserPageProps {
  user: User;
  userRole: WikiRoleName;
  isBlocked?: boolean;
  onlyPrivacyMode?: boolean;
  requestedTab?: UserTab;
  categoriesEnabled?: boolean;
  templatesEnabled?: boolean;
  canCreateMissingPages?: boolean;
  activeLang: string;
  msg: TranslationMessages;
  pages: WikiPage[];
  pagesBySlug: Map<string, WikiPage>;
  userDirectory?: WikiUserDirectoryEntry[];
  onNavigateSlug: (slug: string, sectionId?: string) => void;
  onCreateMissingPage: (title: string) => void;
  onOpenAdmin: () => void;
  onOpenLegal?: (tab: LegalTab) => void;
  buildDiffHref?: (slug: string, fromVersion: number, toVersion: number) => string;
  onOpenDiff?: (slug: string, fromVersion: number, toVersion: number) => void;
  onMentionClick?: (userName: string) => void;
}

function formatDate(
  ts: UserAccount['createdAt'] | WikiPage['updatedAt'],
  locale: string
): string {
  if (!ts) return '—';
  try {
    return ts.toDate().toLocaleDateString(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

function formatDateTime(
  ts: UserEditRecord['createdAt'] | TalkMessage['createdAt'],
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

export function WikiUserPage({
  user,
  userRole,
  isBlocked = false,
  onlyPrivacyMode = false,
  requestedTab,
  categoriesEnabled = true,
  templatesEnabled = true,
  canCreateMissingPages = true,
  activeLang,
  msg,
  pages,
  pagesBySlug,
  userDirectory = [],
  onNavigateSlug,
  onCreateMissingPage,
  onOpenAdmin,
  onOpenLegal,
  buildDiffHref,
  onOpenDiff,
  onMentionClick,
}: WikiUserPageProps) {
  const unified = useUnifiedBrowser();
  const sectionPrefix = '/pagina-do-usuario';

  const initialTab: UserTab = onlyPrivacyMode
    ? 'privacy'
    : (requestedTab ?? 'profile');
  const initialPath = userTabToPath(initialTab, onlyPrivacyMode);

  const [activeTab, setActiveTab] = useState<UserTab>(initialTab);
  const [historyStack, setHistoryStack] = useState<string[]>([initialPath]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const currentPath = normalizeUserExplorerPath(
    historyStack[historyIndex] ?? initialPath,
    onlyPrivacyMode
  );
  const fullDisplayPath = `${sectionPrefix}${currentPath === '/' ? '' : currentPath}`;

  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [viewLayout, setViewLayout] = useState<ViewLayout>('details');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingAddress, setEditingAddress] = useState(false);
  const [addressDraft, setAddressDraft] = useState(`${sectionPrefix}${initialPath}`);

  const [account, setAccount] = useState<UserAccount | null>(null);
  const [userEdits, setUserEdits] = useState<UserEditRecord[]>([]);
  const [editsLoaded, setEditsLoaded] = useState(false);

  const [talkMessages, setTalkMessages] = useState<TalkMessage[]>([]);
  const [talkLoaded, setTalkLoaded] = useState(false);
  const [talkTopic, setTalkTopic] = useState('');
  const [talkBody, setTalkBody] = useState('');
  const [postingTalk, setPostingTalk] = useState(false);
  const [talkError, setTalkError] = useState<string | null>(null);
  const [talkNotice, setTalkNotice] = useState<string | null>(null);
  const [deletingTalkId, setDeletingTalkId] = useState<string | null>(null);
  const [showMentionPicker, setShowMentionPicker] = useState(false);
  const [mentionSearch, setMentionSearch] = useState('');
  const talkTopicRef = useRef<HTMLInputElement | null>(null);
  const talkBodyRef = useRef<HTMLTextAreaElement | null>(null);

  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState('');
  const [savingBio, setSavingBio] = useState(false);
  const [bioSavedNotice, setBioSavedNotice] = useState(false);
  const [confirmingEraseAccount, setConfirmingEraseAccount] = useState(false);
  const [erasingAccount, setErasingAccount] = useState(false);
  const [eraseError, setEraseError] = useState<string | null>(null);

  const locale = getLocaleForLang(activeLang);

  const navigateToPath = (rawTarget: string) => {
    const next = normalizeUserExplorerPath(rawTarget, onlyPrivacyMode);
    if (next !== '/') {
      setActiveTab(userPathToTab(next, onlyPrivacyMode));
    }
    if (next === currentPath) return;
    setHistoryStack((prev) => {
      const sliced = prev.slice(0, historyIndex + 1);
      return [...sliced, next];
    });
    setHistoryIndex((idx) => idx + 1);
  };

  const selectTabAndFolder = (tab: UserTab) => {
    const targetTab = onlyPrivacyMode ? 'privacy' : tab;
    setActiveTab(targetTab);
    navigateToPath(userTabToPath(targetTab, onlyPrivacyMode));
  };

  const prevRequestedRef = useRef<{
    onlyPrivacyMode: boolean;
    requestedTab: UserTab | undefined;
  }>({ onlyPrivacyMode, requestedTab });

  useEffect(() => {
    const pendingSub = unified.consumePendingSubPath('user');
    if (pendingSub !== null) {
      prevRequestedRef.current = { onlyPrivacyMode, requestedTab };
      const normalized = normalizeUserExplorerPath(pendingSub, onlyPrivacyMode);
      if (normalized !== '/') {
        setActiveTab(userPathToTab(normalized, onlyPrivacyMode));
      } else if (onlyPrivacyMode) {
        setActiveTab('privacy');
      } else {
        setActiveTab(requestedTab ?? 'profile');
      }
      setHistoryStack([normalized]);
      setHistoryIndex(0);
      setSelectedItemId(null);
      return;
    }

    if (
      prevRequestedRef.current.onlyPrivacyMode !== onlyPrivacyMode ||
      prevRequestedRef.current.requestedTab !== requestedTab
    ) {
      prevRequestedRef.current = { onlyPrivacyMode, requestedTab };
      const targetTab: UserTab = onlyPrivacyMode
        ? 'privacy'
        : (requestedTab ?? 'profile');
      setActiveTab(targetTab);
      const targetPath = userTabToPath(targetTab, onlyPrivacyMode);
      setHistoryStack([targetPath]);
      setHistoryIndex(0);
      setSelectedItemId(null);
    }
  }, [onlyPrivacyMode, requestedTab, unified]);

  useEffect(() => {
    const unsubAcc = subscribeToUserAccount(user.uid, (acc) => {
      setAccount(acc);
      if (!editingBio) {
        setBioDraft(acc?.bio ?? '');
      }
    });
    return () => unsubAcc();
  }, [user.uid, editingBio]);

  useEffect(() => {
    setEditsLoaded(false);
    const unsubEdits = subscribeToUserEdits(user.uid, (items) => {
      setUserEdits(items);
      setEditsLoaded(true);
    });
    return () => unsubEdits();
  }, [user.uid]);

  useEffect(() => {
    setTalkLoaded(false);
    const unsubTalk = subscribeToUserTalkMessages(user.uid, (items) => {
      setTalkMessages(items);
      setTalkLoaded(true);
    });
    return () => unsubTalk();
  }, [user.uid]);

  const roleLabels: Record<WikiRoleName, string> = {
    editor: msg.roleEditor,
    burocrata: msg.roleBureaucrat,
    administrador: msg.roleAdmin,
  };

  const authoredPages = useMemo(
    () => pages.filter((p) => p.authorId === user.uid),
    [pages, user.uid]
  );

  // Combine atomic edit log with any legacy page records authored/edited before edit log existed
  const combinedHistory = useMemo(() => {
    const seenKeys = new Set(
      userEdits.map((e) => `${e.pageId}_v${e.version}`)
    );
    const merged: UserEditRecord[] = [...userEdits];

    for (const p of pages) {
      if (p.authorId === user.uid || p.lastEditorId === user.uid) {
        const key = `${p.slug}_v${p.version}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          merged.push({
            id: key,
            uid: user.uid,
            pageId: p.slug,
            pageTitle: p.title,
            version: p.version,
            summary: p.summary,
            action: p.version === 1 ? 'create' : 'edit',
            language: (p.language ?? 'PT').toUpperCase(),
            createdAt: p.updatedAt,
          });
        }
      }
    }

    merged.sort((a, b) => {
      const tA = a.createdAt ? a.createdAt.toMillis() : 0;
      const tB = b.createdAt ? b.createdAt.toMillis() : 0;
      return tB - tA;
    });
    return merged;
  }, [userEdits, pages, user.uid]);

  const displayName =
    account?.displayName || user.displayName || user.email || 'Colaborador';
  const isStaff = userRole === 'administrador' || userRole === 'burocrata';

  const listing = useMemo(
    () =>
      listUserExplorerFolder(currentPath, {
        onlyPrivacyMode,
        uid: user.uid,
        displayName,
        email: account?.email || user.email || '',
        userRole,
        roleLabel: roleLabels[userRole],
        account,
        authoredPages,
        talkMessages,
        combinedHistory,
        locale,
        msg,
        isBlocked,
      }),
    [
      currentPath,
      onlyPrivacyMode,
      user.uid,
      displayName,
      account,
      user.email,
      userRole,
      authoredPages,
      talkMessages,
      combinedHistory,
      locale,
      msg,
      isBlocked,
    ]
  );

  const displayedItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = listing.items.filter((item) => {
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.displayName.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.classification.typeLabel.toLowerCase().includes(q) ||
        item.statusLabel.toLowerCase().includes(q)
      );
    });

    if (currentPath === '/' || currentPath === USER_PRIVACY_PATH) {
      return filtered;
    }

    return [...filtered].sort((a, b) => {
      if (a.kind === 'composer-file') return -1;
      if (b.kind === 'composer-file') return 1;
      if (a.kind === 'profile-file') return -1;
      if (b.kind === 'profile-file') return 1;

      let cmp = 0;
      if (sortField === 'name') {
        cmp = a.name.localeCompare(b.name, locale);
      } else if (sortField === 'type') {
        cmp = a.classification.typeLabel.localeCompare(
          b.classification.typeLabel,
          locale
        );
      } else if (sortField === 'status') {
        cmp = a.statusLabel.localeCompare(b.statusLabel, locale);
      } else if (sortField === 'size') {
        cmp = a.sizeBytes - b.sizeBytes;
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [listing.items, searchQuery, sortField, sortAsc, currentPath, locale]);

  useEffect(() => {
    setAddressDraft(currentPath);
    if (currentPath !== '/') {
      const nextTab = userPathToTab(currentPath, onlyPrivacyMode);
      setActiveTab(nextTab);
    }
    setSelectedItemId((prev) => {
      if (prev && displayedItems.some((item) => item.id === prev)) {
        return prev;
      }
      return displayedItems[0]?.id ?? null;
    });
  }, [currentPath, displayedItems, onlyPrivacyMode]);

  const selectedItem = useMemo(
    () =>
      displayedItems.find((item) => item.id === selectedItemId) ??
      listing.items.find((item) => item.id === selectedItemId) ??
      null,
    [displayedItems, listing.items, selectedItemId]
  );

  const pathSegments = useMemo(() => {
    if (currentPath === '/') return [];
    const parts = currentPath.split('/').filter(Boolean);
    return parts.map((label, idx) => ({
      label,
      path: `/${parts.slice(0, idx + 1).join('/')}`,
    }));
  }, [currentPath]);

  const handleGoBack = () => {
    if (historyIndex <= 0) return;
    setHistoryIndex((idx) => idx - 1);
  };

  const handleGoForward = () => {
    if (historyIndex >= historyStack.length - 1) return;
    setHistoryIndex((idx) => idx + 1);
  };

  const handleGoUp = () => {
    if (currentPath === '/') return;
    navigateToPath(getUserExplorerParentPath(currentPath, onlyPrivacyMode));
  };

  const handleAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setEditingAddress(false);
    navigateToPath(addressDraft);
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

  const bioRestrictedCount = useMemo(
    () => sanitizeRestrictedLinksInText(bioDraft).foundCount,
    [bioDraft]
  );

  const talkRestrictedCount = useMemo(
    () =>
      sanitizeRestrictedLinksInText(talkTopic).foundCount +
      sanitizeRestrictedLinksInText(talkBody).foundCount,
    [talkTopic, talkBody]
  );

  const mentionCandidates = useMemo(() => {
    const map = new Map<string, WikiUserDirectoryEntry>();
    for (const entry of userDirectory) {
      if (entry.uid && entry.displayName && entry.uid !== user.uid) {
        map.set(entry.uid, entry);
      }
    }
    for (const p of pages) {
      if (
        p.authorId &&
        p.authorName &&
        p.authorId !== user.uid &&
        !map.has(p.authorId)
      ) {
        map.set(p.authorId, { uid: p.authorId, displayName: p.authorName });
      }
      if (
        p.lastEditorId &&
        p.lastEditorName &&
        p.lastEditorId !== user.uid &&
        !map.has(p.lastEditorId)
      ) {
        map.set(p.lastEditorId, {
          uid: p.lastEditorId,
          displayName: p.lastEditorName,
        });
      }
    }
    const q = mentionSearch.trim().toLowerCase();
    return Array.from(map.values())
      .filter((entry) => !q || entry.displayName.toLowerCase().includes(q))
      .sort((a, b) => a.displayName.localeCompare(b.displayName, locale));
  }, [userDirectory, pages, user.uid, mentionSearch, locale]);

  const insertTalkMention = (targetName: string, syntax: 'at' | 'ping') => {
    const snippet =
      syntax === 'ping'
        ? `{{Ping|${targetName}}}`
        : /\s/.test(targetName)
          ? `@"${targetName}"`
          : `@${targetName}`;
    const el = talkBodyRef.current;
    if (!el) {
      setTalkBody((prev) => (prev ? `${prev} ${snippet}` : snippet));
      setShowMentionPicker(false);
      return;
    }
    const start = el.selectionStart ?? talkBody.length;
    const end = el.selectionEnd ?? talkBody.length;
    const next = `${talkBody.slice(0, start)}${snippet} ${talkBody.slice(end)}`;
    setTalkBody(next);
    setShowMentionPicker(false);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length + 1;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleSaveBio = async (e: React.FormEvent) => {
    e.preventDefault();
    const { sanitized, foundCount } = sanitizeRestrictedLinksInText(bioDraft);
    if (foundCount > 0) {
      setBioDraft(sanitized);
    }
    setSavingBio(true);
    setBioSavedNotice(false);
    try {
      await updateUserBio(user, sanitized);
      setEditingBio(false);
      setBioSavedNotice(true);
    } finally {
      setSavingBio(false);
    }
  };

  const handlePostTalk = async (e: React.FormEvent) => {
    e.preventDefault();
    setTalkError(null);
    setTalkNotice(null);
    if (!talkTopic.trim() || !talkBody.trim()) {
      setTalkError('Preencha o assunto e o texto da mensagem.');
      return;
    }
    const { sanitized: safeTopic } = sanitizeRestrictedLinksInText(talkTopic);
    const { sanitized: safeBody } = sanitizeRestrictedLinksInText(talkBody);
    setPostingTalk(true);
    try {
      let citedNames: string[] = [];
      await postUserTalkMessage(user, user.uid, safeTopic, safeBody, {
        userDirectory,
        onUsersCited: (names) => {
          citedNames = names;
        },
      });
      setTalkTopic('');
      setTalkBody('');
      if (citedNames.length > 0) {
        setTalkNotice(
          `Notificação de citação enviada para: ${citedNames.join(', ')}.`
        );
      }
    } catch (err) {
      setTalkError(
        err instanceof Error ? err.message : 'Erro ao publicar mensagem.'
      );
    } finally {
      setPostingTalk(false);
    }
  };

  const handleDeleteTalk = async (messageId: string) => {
    setDeletingTalkId(messageId);
    try {
      await deleteUserTalkMessage(user.uid, messageId);
    } finally {
      setDeletingTalkId(null);
    }
  };

  const actionLabel = (action: UserEditRecord['action']): string => {
    if (action === 'create') return msg.actionCreate;
    if (action === 'restore') return msg.actionRestore;
    return msg.actionEdit;
  };

  const handleExportPersonalData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      platform: 'MinimoWiki (Ecossistema WazzimaGiygg)',
      complianceFrameworks: [
        'LGPD (Lei nº 13.709/2018)',
        'Marco Civil da Internet (Lei nº 12.965/2014)',
        'EU GDPR (Regulation (EU) 2016/679)',
      ],
      account: {
        uid: user.uid,
        displayName,
        email: account?.email || user.email || '',
        bio: account?.bio ?? '',
        role: userRole,
        createdAt: account?.createdAt
          ? account.createdAt.toDate().toISOString()
          : null,
        updatedAt: account?.updatedAt
          ? account.updatedAt.toDate().toISOString()
          : null,
      },
      authoredPages: authoredPages.map((p) => ({
        slug: p.slug,
        title: p.title,
        language: p.language ?? 'PT',
        version: p.version,
        createdAt: p.createdAt ? p.createdAt.toDate().toISOString() : null,
        updatedAt: p.updatedAt ? p.updatedAt.toDate().toISOString() : null,
      })),
      editHistory: combinedHistory.map((item) => ({
        pageId: item.pageId,
        pageTitle: item.pageTitle,
        action: item.action,
        version: item.version,
        language: item.language,
        summary: item.summary,
        createdAt: item.createdAt ? item.createdAt.toDate().toISOString() : null,
      })),
      talkMessages: talkMessages.map((m) => ({
        id: m.id,
        authorName: m.authorName,
        topic: m.topic,
        body: m.body,
        messageType: m.messageType ?? 'comment',
        createdAt: m.createdAt ? m.createdAt.toDate().toISOString() : null,
      })),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `minimowiki-dados-pessoais-${user.uid}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleConfirmDeleteAccount = async () => {
    setEraseError(null);
    setErasingAccount(true);
    try {
      await deletePersonalAccountData(user);
    } catch (err) {
      setEraseError(
        err instanceof Error
          ? err.message
          : 'Não foi possível excluir os dados pessoais no momento.'
      );
      setErasingAccount(false);
    }
  };

  const handleOpenItem = (item: UserFsItem) => {
    if (item.kind === 'folder') {
      navigateToPath(item.path);
      return;
    }
    if (item.kind === 'profile-file') {
      if (!isBlocked) {
        setBioDraft(account?.bio ?? '');
        setBioSavedNotice(false);
        setEditingBio(true);
      }
      return;
    }
    if (item.kind === 'article-file' && item.authoredPage) {
      onNavigateSlug(item.authoredPage.slug);
      return;
    }
    if (item.kind === 'composer-file') {
      talkTopicRef.current?.focus();
      return;
    }
    if (item.kind === 'revision-file' && item.editRecord) {
      const rec = item.editRecord;
      if (pagesBySlug.has(rec.pageId)) {
        if (onOpenDiff && rec.version >= 1) {
          onOpenDiff(rec.pageId, rec.version > 1 ? rec.version - 1 : 0, rec.version);
        } else {
          onNavigateSlug(rec.pageId);
        }
      }
      return;
    }
    if (item.kind === 'privacy-json-file') {
      handleExportPersonalData();
    }
  };

  const renderItemIcon = (item: UserFsItem, selected: boolean, lg = false) => {
    const cls = `${lg ? 'w-8 h-8 mb-1.5' : 'w-4 h-4 shrink-0'} ${
      selected
        ? 'text-white'
        : item.kind === 'folder' ||
            item.kind === 'profile-file' ||
            item.kind === 'privacy-config-file' ||
            item.kind === 'privacy-json-file' ||
            item.kind === 'composer-file'
          ? 'text-[var(--wiki-accent)]'
          : item.kind === 'decision-file'
            ? 'text-[var(--wiki-red-link)]'
            : 'text-[var(--wiki-text-muted)]'
    }`;

    if (item.kind === 'folder') return <Folder className={cls} />;
    if (item.kind === 'profile-file') return <UserIcon className={cls} />;
    if (item.kind === 'decision-file') return <ShieldCheck className={cls} />;
    if (item.kind === 'message-file') return <MessageSquare className={cls} />;
    if (item.kind === 'composer-file') return <Settings className={cls} />;
    if (item.kind === 'revision-file') return <History className={cls} />;
    if (item.kind === 'privacy-json-file') return <FileJson className={cls} />;
    if (item.kind === 'privacy-config-file') return <FileCode2 className={cls} />;
    return <FileText className={cls} />;
  };

  const isLoadingCenterPane =
    (currentPath === USER_TALK_PATH && !talkLoaded) ||
    (currentPath === USER_EDITS_PATH && !editsLoaded);

  return (
    <div className="max-w-[1380px] space-y-6">
      <header className="space-y-3">
        <div className="border-b border-[var(--wiki-border-strong)] pb-1.5 flex flex-wrap items-baseline justify-between gap-4">
          <h1 className="font-serif text-[2rem] leading-tight font-normal text-[var(--wiki-text)]">
            {onlyPrivacyMode
              ? msg.userPrivacyHeading
              : activeTab === 'talk'
                ? `${msg.userPrefix} ${msg.userTalkTab}: ${displayName}`
                : `${msg.userPrefix}: ${displayName}`}
          </h1>
          {isStaff && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="px-4 py-2 text-sm font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {msg.wikiAdmin}
            </button>
          )}
        </div>

        <div className="flex items-center gap-6 border-b border-[var(--wiki-border)] text-sm overflow-x-auto">
          {!onlyPrivacyMode && (
            <>
              <button
                type="button"
                onClick={() => selectTabAndFolder('profile')}
                className={`pb-2 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'profile'
                    ? 'border-[var(--wiki-accent)] font-medium text-[var(--wiki-text)]'
                    : 'border-transparent text-[var(--wiki-accent)] hover:border-[var(--wiki-border-strong)]'
                }`}
              >
                {msg.userProfileTab}
              </button>
              <button
                type="button"
                onClick={() => selectTabAndFolder('talk')}
                className={`pb-2 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'talk'
                    ? 'border-[var(--wiki-accent)] font-medium text-[var(--wiki-text)]'
                    : 'border-transparent text-[var(--wiki-accent)] hover:border-[var(--wiki-border-strong)]'
                }`}
              >
                {msg.userTalkTab}
              </button>
              <button
                type="button"
                onClick={() => selectTabAndFolder('edits')}
                className={`pb-2 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'edits'
                    ? 'border-[var(--wiki-accent)] font-medium text-[var(--wiki-text)]'
                    : 'border-transparent text-[var(--wiki-accent)] hover:border-[var(--wiki-border-strong)]'
                }`}
              >
                {msg.userEditHistoryTab}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => selectTabAndFolder('privacy')}
            className={`pb-2 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'privacy'
                ? 'border-[var(--wiki-accent)] font-medium text-[var(--wiki-text)]'
                : 'border-transparent text-[var(--wiki-accent)] hover:border-[var(--wiki-border-strong)]'
            }`}
          >
            {msg.userPrivacyTab}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--wiki-text-muted)] tabular-nums">
          <span>
            {msg.groupLabel}: {roleLabels[userRole]}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {msg.memberSince} {formatDate(account?.createdAt ?? null, locale)}
          </span>
          {!onlyPrivacyMode && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                {authoredPages.length} {msg.pagesCreatedCount}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {combinedHistory.length} {msg.editsRecordedCount}
              </span>
            </>
          )}
        </div>
      </header>

      {onlyPrivacyMode && (
        <div className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] px-4 py-3 text-xs text-[var(--wiki-text-muted)] leading-relaxed">
          A extensão de Página do usuário está desativada no momento (ativa apenas para burocratas). Em conformidade com a LGPD, o Marco Civil da Internet e o RGPD europeu, seus recursos de exportação JSON, exclusão de conta e informações legais permanecem disponíveis.
        </div>
      )}

      {/* OS-Style File Explorer for All User Page Tabs */}
      <section className="space-y-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <p className="text-xs text-[var(--wiki-text-muted)]">
            {listing.description}
          </p>
          {currentPath === USER_TALK_PATH && !onlyPrivacyMode && (
            <button
              type="button"
              onClick={() => {
                setSelectedItemId('talk-composer');
                setTimeout(() => talkTopicRef.current?.focus(), 0);
              }}
              className="px-3 py-1 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {msg.newTalkTopicTitle}
            </button>
          )}
        </div>

        <div className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] shadow-sm overflow-hidden">
          {/* OS Toolbar */}
          <div className="bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border-strong)] px-3 py-2 flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleGoBack}
                disabled={historyIndex <= 0}
                title="Voltar"
                aria-label="Voltar para pasta anterior"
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
                onClick={() => {
                  if (currentPath === '/') {
                    if (unified.isAvailable) {
                      unified.openRootDirectory();
                    }
                    return;
                  }
                  handleGoUp();
                }}
                disabled={!unified.isAvailable && currentPath === '/'}
                title={
                  currentPath === '/' && unified.isAvailable
                    ? 'Subir para a raiz de navegação (/)'
                    : 'Subir um nível'
                }
                aria-label="Subir um nível"
                className="p-1.5 border border-[var(--wiki-border)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] disabled:opacity-40 cursor-pointer disabled:cursor-default"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex-1 min-w-[200px]">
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
                    aria-label="Caminho na Página do Usuário"
                    className="w-full border border-[var(--wiki-accent)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs font-mono text-[var(--wiki-text)] focus:outline-none"
                  />
                </form>
              ) : (
                <div className="flex items-center justify-between border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs">
                  <div className="flex items-center gap-1 flex-wrap overflow-hidden">
                    <WikiUnifiedBreadcrumbPrefix
                      sectionSlug="pagina-do-usuario"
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
                    title="Editar caminho manualmente"
                    aria-label="Editar caminho"
                    className="text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] p-0.5 cursor-pointer shrink-0 ml-2"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--wiki-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filtrar pasta..."
                  aria-label="Filtrar itens da página do usuário"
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

          <div className="border-b border-[var(--wiki-border)] bg-[var(--wiki-surface)] px-3 py-1.5 text-xs text-[var(--wiki-text-muted)] flex flex-wrap items-center justify-between gap-2">
            <span>
              Pasta atual: <span className="font-mono text-[var(--wiki-text)]">{fullDisplayPath}</span>
            </span>
            <span className="text-[11px]">
              Clique para inspecionar ou configurar; duplo clique para abrir pasta, artigo ou editar.
            </span>
          </div>

          {/* 3-Pane Explorer Body */}
          <div className="grid grid-cols-1 lg:grid-cols-[235px_minmax(0,1fr)_430px] min-h-[480px]">
            {/* Left Folder Tree (All User Tabs) */}
            <aside className="border-b lg:border-b-0 lg:border-r border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-2.5 text-xs space-y-1 overflow-y-auto max-h-[640px]">
              <WikiUnifiedTreeWrapper activeSection="user">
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
                <span className="truncate">{displayName}</span>
              </button>

              <div className="pl-3 space-y-0.5">
                {!onlyPrivacyMode && (
                  <>
                    <button
                      type="button"
                      onClick={() => navigateToPath(USER_PROFILE_PATH)}
                      className={`w-full flex items-center justify-between gap-2 px-2 py-1 text-left cursor-pointer ${
                        currentPath === USER_PROFILE_PATH
                          ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                          : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <Folder className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate font-mono">apresentacao</span>
                      </span>
                      <span className="text-[11px] font-mono tabular-nums opacity-80">
                        {1 + authoredPages.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateToPath(USER_TALK_PATH)}
                      className={`w-full flex items-center justify-between gap-2 px-2 py-1 text-left cursor-pointer ${
                        currentPath === USER_TALK_PATH
                          ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                          : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <Folder className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate font-mono">discussao</span>
                      </span>
                      <span className="text-[11px] font-mono tabular-nums opacity-80">
                        {talkMessages.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateToPath(USER_EDITS_PATH)}
                      className={`w-full flex items-center justify-between gap-2 px-2 py-1 text-left cursor-pointer ${
                        currentPath === USER_EDITS_PATH
                          ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                          : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <Folder className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate font-mono">historico</span>
                      </span>
                      <span className="text-[11px] font-mono tabular-nums opacity-80">
                        {combinedHistory.length}
                      </span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => navigateToPath(USER_PRIVACY_PATH)}
                  className={`w-full flex items-center justify-between gap-2 px-2 py-1 text-left cursor-pointer ${
                    currentPath === USER_PRIVACY_PATH
                      ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                      : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <Folder className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate font-mono">privacidade</span>
                  </span>
                  <span className="text-[11px] font-mono tabular-nums opacity-80">
                    3
                  </span>
                </button>
              </div>
              </WikiUnifiedTreeWrapper>
            </aside>

            {/* Center File / Folder List */}
            <div className="border-b lg:border-b-0 lg:border-r border-[var(--wiki-border)] bg-[var(--wiki-surface)] overflow-auto max-h-[640px]">
              {isLoadingCenterPane ? (
                <div className="p-8 text-center text-sm text-[var(--wiki-text-muted)]">
                  {msg.loading}
                </div>
              ) : displayedItems.length === 0 ? (
                <div className="p-8 text-center text-sm text-[var(--wiki-text-muted)]">
                  {currentPath === USER_EDITS_PATH && combinedHistory.length === 0
                    ? msg.noUserEdits
                    : 'Nenhum arquivo ou pasta encontrado nesta visualização.'}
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
                          onClick={() => toggleSort('status')}
                          className="hover:text-[var(--wiki-text)] cursor-pointer"
                        >
                          Estado{sortIndicator('status')}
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
                    {displayedItems.map((item) => {
                      const isSelected = selectedItemId === item.id;
                      return (
                        <tr
                          key={item.id}
                          onClick={() => setSelectedItemId(item.id)}
                          onDoubleClick={() => handleOpenItem(item)}
                          className={`cursor-pointer select-none ${
                            isSelected
                              ? 'bg-[var(--wiki-accent-btn)] text-white'
                              : 'hover:bg-[var(--wiki-surface-alt)] text-[var(--wiki-text)]'
                          }`}
                        >
                          <td className="py-2 px-3">
                            <div className="flex items-center gap-2 min-w-0">
                              {renderItemIcon(item, isSelected, false)}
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
                            {item.classification.typeLabel}
                          </td>
                          <td
                            className={`py-2 px-3 whitespace-nowrap ${
                              isSelected
                                ? 'text-white font-medium'
                                : item.kind === 'decision-file'
                                  ? 'text-[var(--wiki-red-link)] font-medium'
                                  : 'text-[var(--wiki-text-muted)]'
                            }`}
                          >
                            {item.statusLabel}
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
                  {displayedItems.map((item) => {
                    const isSelected = selectedItemId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedItemId(item.id)}
                        onDoubleClick={() => handleOpenItem(item)}
                        className={`flex flex-col items-center text-center p-3 border transition-colors cursor-pointer select-none ${
                          isSelected
                            ? 'bg-[var(--wiki-accent-btn)] text-white border-[var(--wiki-accent)]'
                            : 'bg-[var(--wiki-surface)] text-[var(--wiki-text)] border-[var(--wiki-border)] hover:bg-[var(--wiki-surface-alt)]'
                        }`}
                      >
                        {renderItemIcon(item, isSelected, true)}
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
                          {item.classification.typeLabel}
                        </span>
                        <span
                          className={`text-[10px] mt-0.5 line-clamp-1 ${
                            isSelected
                              ? 'text-white/95'
                              : 'text-[var(--wiki-text-muted)]'
                          }`}
                        >
                          {item.statusLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Inspector Pane (All normal user settings & actions preserved) */}
            <aside className="bg-[var(--wiki-surface-alt)] p-4 text-xs flex flex-col justify-between gap-4 overflow-y-auto max-h-[640px]">
              {!selectedItem ? (
                <div className="space-y-2 text-[var(--wiki-text-muted)]">
                  <p className="font-semibold text-[var(--wiki-text)]">
                    Propriedades do item
                  </p>
                  <p>
                    Selecione uma pasta ou arquivo ao lado para visualizar ou editar suas informações normalmente.
                  </p>
                </div>
              ) : selectedItem.kind === 'folder' ? (
                <div className="space-y-3">
                  <div className="flex items-start gap-2.5 border-b border-[var(--wiki-border)] pb-3">
                    <Folder className="w-6 h-6 text-[var(--wiki-accent)] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="font-mono font-semibold text-sm text-[var(--wiki-text)]">
                        {selectedItem.name}
                      </div>
                      <div className="text-[var(--wiki-text-muted)]">
                        Tipo: <strong>Pasta</strong> · {selectedItem.displayName}
                      </div>
                    </div>
                  </div>
                  <p className="text-[var(--wiki-text-muted)] leading-relaxed">
                    {selectedItem.subtitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateToPath(selectedItem.path)}
                    className="w-full px-3 py-2 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] cursor-pointer"
                  >
                    Abrir pasta
                  </button>
                </div>
              ) : selectedItem.kind === 'profile-file' ? (
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-2 border-b border-[var(--wiki-border)] pb-2.5">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <UserIcon className="w-5 h-5 text-[var(--wiki-accent)] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="font-mono font-semibold text-sm text-[var(--wiki-text)] break-all">
                          {selectedItem.name}
                        </div>
                        <div className="text-[11px] text-[var(--wiki-text-muted)]">
                          Tipo: <strong>{selectedItem.classification.typeLabel}</strong> ·{' '}
                          {msg.personalPageHeading}
                        </div>
                      </div>
                    </div>
                    {!editingBio && !isBlocked && (
                      <button
                        type="button"
                        onClick={() => {
                          setBioDraft(account?.bio ?? '');
                          setBioSavedNotice(false);
                          setEditingBio(true);
                        }}
                        className="text-xs text-[var(--wiki-accent)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {account?.bio ? msg.editBio : msg.createBio}
                      </button>
                    )}
                  </div>

                  {bioSavedNotice && (
                    <p className="text-xs text-[var(--wiki-success-text)]">
                      {msg.bioSaved}
                    </p>
                  )}

                  {editingBio ? (
                    <form
                      onSubmit={(e) => void handleSaveBio(e)}
                      className="space-y-3"
                    >
                      {bioRestrictedCount > 0 && (
                        <div
                          role="alert"
                          className="border border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] text-[var(--wiki-alert-text)] px-3 py-2 text-xs font-mono"
                        >
                          {CHRONUS_DENIED_MESSAGE}
                        </div>
                      )}
                      <textarea
                        value={bioDraft}
                        maxLength={BLUEPRINT_LIMITS.BIO_MAX}
                        onChange={(e) => setBioDraft(e.target.value)}
                        rows={8}
                        placeholder={msg.bioPlaceholder}
                        className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] p-3 font-mono text-xs leading-relaxed text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] focus:ring-1 focus:ring-[var(--wiki-accent)]"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <button
                            type="submit"
                            disabled={savingBio}
                            className="px-3 py-1.5 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {savingBio ? msg.saving : msg.saveUserPage}
                          </button>
                          <button
                            type="button"
                            disabled={savingBio}
                            onClick={() => setEditingBio(false)}
                            className="px-3 py-1.5 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {msg.cancel}
                          </button>
                        </div>
                        <span className="text-[11px] text-[var(--wiki-text-muted)] tabular-nums">
                          {bioDraft.length.toLocaleString(locale)} /{' '}
                          {BLUEPRINT_LIMITS.BIO_MAX.toLocaleString(locale)}
                        </span>
                      </div>
                    </form>
                  ) : account?.bio && account.bio.trim() ? (
                    <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-3.5 text-sm">
                      <WikiRenderer
                        content={account.bio}
                        pagesBySlug={pagesBySlug}
                        currentLang={activeLang}
                        categoriesEnabled={categoriesEnabled}
                        templatesEnabled={templatesEnabled}
                        canCreateMissingPages={canCreateMissingPages}
                        onNavigateSlug={onNavigateSlug}
                        onCreateMissingPage={onCreateMissingPage}
                      />
                    </div>
                  ) : (
                    <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-4 text-xs text-[var(--wiki-text-muted)]">
                      {msg.noBioYet}
                    </div>
                  )}
                </div>
              ) : selectedItem.kind === 'article-file' &&
                selectedItem.authoredPage ? (
                (() => {
                  const p = selectedItem.authoredPage;
                  return (
                    <div className="space-y-3.5">
                      <div className="flex items-start gap-2.5 border-b border-[var(--wiki-border)] pb-2.5">
                        <FileText className="w-5 h-5 text-[var(--wiki-accent)] shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <div className="font-mono font-semibold text-sm text-[var(--wiki-text)] break-all">
                            {selectedItem.name}
                          </div>
                          <div className="text-[11px] text-[var(--wiki-text-muted)]">
                            Tipo: <strong>{selectedItem.classification.typeLabel}</strong> · v{p.version}
                          </div>
                        </div>
                      </div>
                      <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-2.5 space-y-1.5">
                        <div className="flex justify-between gap-2">
                          <span className="text-[var(--wiki-text-muted)]">Título:</span>
                          <span className="font-medium text-[var(--wiki-text)] text-right">
                            {p.title}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-[var(--wiki-text-muted)]">Slug:</span>
                          <span className="font-mono text-[var(--wiki-text)]">/{p.slug}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-[var(--wiki-text-muted)]">Idioma:</span>
                          <span className="font-mono text-[var(--wiki-text)]">
                            {(p.language ?? 'PT').toUpperCase()}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-[var(--wiki-text-muted)]">Atualizado:</span>
                          <span className="tabular-nums text-[var(--wiki-text)]">
                            {selectedItem.dateLabel}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigateSlug(p.slug)}
                        className="w-full px-3 py-2 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] cursor-pointer"
                      >
                        Abrir artigo no Wiki
                      </button>
                    </div>
                  );
                })()
              ) : selectedItem.kind === 'composer-file' ? (
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-2 border-b border-[var(--wiki-border)] pb-2.5">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Settings className="w-5 h-5 text-[var(--wiki-accent)] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="font-mono font-semibold text-sm text-[var(--wiki-text)]">
                          {selectedItem.name}
                        </div>
                        <div className="text-[11px] text-[var(--wiki-text-muted)]">
                          {msg.newTalkTopicTitle} ·{' '}
                          <strong>{selectedItem.classification.typeLabel}</strong>
                        </div>
                      </div>
                    </div>
                    {!isBlocked && (
                      <button
                        type="button"
                        onClick={() => setShowMentionPicker((v) => !v)}
                        className="px-2 py-1 text-xs border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:border-[var(--wiki-accent)] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {msg.mentionBtn}
                      </button>
                    )}
                  </div>

                  {isBlocked ? (
                    <p className="text-xs text-[var(--wiki-alert-text)] leading-relaxed">
                      {msg.blockedAccountNotice}
                    </p>
                  ) : (
                    <>
                      {talkNotice && (
                        <div
                          role="status"
                          className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] px-3 py-2 text-xs"
                        >
                          {talkNotice}
                        </div>
                      )}

                      {talkError && (
                        <div
                          role="alert"
                          className="border border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] text-[var(--wiki-alert-text)] px-3 py-2 text-xs"
                        >
                          {talkError}
                        </div>
                      )}

                      {talkRestrictedCount > 0 && (
                        <div
                          role="alert"
                          className="border border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] text-[var(--wiki-alert-text)] px-3 py-2 text-xs font-mono"
                        >
                          {CHRONUS_DENIED_MESSAGE}
                        </div>
                      )}

                      {showMentionPicker && (
                        <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-2.5 space-y-2">
                          <input
                            type="search"
                            value={mentionSearch}
                            onChange={(e) => setMentionSearch(e.target.value)}
                            placeholder="Buscar colaborador para notificar via citação..."
                            className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] px-2.5 py-1 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                          />
                          {mentionCandidates.length === 0 ? (
                            <p className="text-xs text-[var(--wiki-text-muted)]">
                              Nenhum colaborador encontrado para citar.
                            </p>
                          ) : (
                            <div className="max-h-32 overflow-y-auto divide-y divide-[var(--wiki-border)] border border-[var(--wiki-border)]">
                              {mentionCandidates.slice(0, 12).map((u) => (
                                <div
                                  key={u.uid}
                                  className="flex items-center justify-between gap-2 px-2 py-1 text-xs"
                                >
                                  <span className="truncate font-medium text-[var(--wiki-text)]">
                                    {u.displayName}
                                  </span>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => insertTalkMention(u.displayName, 'at')}
                                      className="text-[var(--wiki-accent)] hover:underline font-mono cursor-pointer"
                                    >
                                      @Citar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        insertTalkMention(u.displayName, 'ping')
                                      }
                                      className="text-[var(--wiki-accent)] hover:underline font-mono cursor-pointer"
                                    >
                                      {'{{Ping}}'}
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      <form
                        onSubmit={(e) => void handlePostTalk(e)}
                        className="space-y-2.5"
                      >
                        <input
                          ref={talkTopicRef}
                          type="text"
                          value={talkTopic}
                          maxLength={BLUEPRINT_LIMITS.TALK_TOPIC_MAX}
                          onChange={(e) => setTalkTopic(e.target.value)}
                          placeholder={msg.talkTopicPlaceholder}
                          className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-1.5 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] focus:ring-1 focus:ring-[var(--wiki-accent)]"
                        />
                        <textarea
                          ref={talkBodyRef}
                          value={talkBody}
                          maxLength={BLUEPRINT_LIMITS.TALK_BODY_MAX}
                          onChange={(e) => setTalkBody(e.target.value)}
                          rows={6}
                          placeholder={msg.talkBodyPlaceholder}
                          className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] p-3 font-mono text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] focus:ring-1 focus:ring-[var(--wiki-accent)]"
                        />
                        <button
                          type="submit"
                          disabled={postingTalk}
                          className="w-full px-3 py-2 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 transition-colors cursor-pointer"
                        >
                          {postingTalk ? msg.postingMessage : msg.postMessage}
                        </button>
                      </form>
                    </>
                  )}
                </div>
              ) : (selectedItem.kind === 'message-file' ||
                  selectedItem.kind === 'decision-file') &&
                selectedItem.talkMessage ? (
                (() => {
                  const m = selectedItem.talkMessage;
                  const isDecision = m.messageType === 'decision';
                  const canDelete =
                    !isBlocked &&
                    !isDecision &&
                    (m.authorId === user.uid ||
                      m.targetUserId === user.uid ||
                      isStaff);
                  return (
                    <div className="space-y-3.5">
                      <div className="flex items-start gap-2.5 border-b border-[var(--wiki-border)] pb-2.5">
                        {isDecision ? (
                          <ShieldCheck className="w-5 h-5 text-[var(--wiki-red-link)] shrink-0 mt-0.5" />
                        ) : (
                          <MessageSquare className="w-5 h-5 text-[var(--wiki-accent)] shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <div className="font-mono font-semibold text-sm text-[var(--wiki-text)] break-all">
                            {selectedItem.name}
                          </div>
                          <div className="text-[11px] text-[var(--wiki-text-muted)]">
                            Tipo: <strong>{selectedItem.classification.typeLabel}</strong> ·{' '}
                            {formatBytesCompact(selectedItem.sizeBytes)}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <h3 className="font-serif text-base font-normal text-[var(--wiki-text)]">
                          {m.topic}
                        </h3>
                        <div className="text-[11px] text-[var(--wiki-text-muted)] tabular-nums flex flex-wrap items-center gap-1.5">
                          {isDecision && (
                            <>
                              <span className="font-semibold text-[var(--wiki-text)]">
                                {msg.officialDecisionLabel}
                              </span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          <span>{m.authorName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatDateTime(m.createdAt, locale)}</span>
                          {isDecision && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{msg.permanentRecordNote}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-3 text-sm">
                        <WikiRenderer
                          content={m.body}
                          pagesBySlug={pagesBySlug}
                          currentLang={activeLang}
                          categoriesEnabled={categoriesEnabled}
                          templatesEnabled={templatesEnabled}
                          canCreateMissingPages={canCreateMissingPages}
                          onNavigateSlug={onNavigateSlug}
                          onCreateMissingPage={onCreateMissingPage}
                          onOpenDiff={onOpenDiff}
                          onMentionClick={onMentionClick}
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedItemId('talk-composer');
                            setTimeout(() => talkTopicRef.current?.focus(), 0);
                          }}
                          className="px-3 py-1.5 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:border-[var(--wiki-accent)] cursor-pointer"
                        >
                          {msg.newTalkTopicTitle}
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            disabled={deletingTalkId === m.id}
                            onClick={() => void handleDeleteTalk(m.id)}
                            className="px-3 py-1.5 text-xs text-[var(--wiki-red-link)] border border-[var(--wiki-alert-border)] bg-[var(--wiki-surface)] hover:bg-[var(--wiki-alert-bg)] disabled:opacity-50 cursor-pointer"
                          >
                            {msg.deleteMessage}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()
              ) : selectedItem.kind === 'revision-file' &&
                selectedItem.editRecord ? (
                (() => {
                  const rec = selectedItem.editRecord;
                  const pageExists = pagesBySlug.has(rec.pageId);
                  const fromVer = rec.version > 1 ? rec.version - 1 : 0;
                  return (
                    <div className="space-y-3.5">
                      <div className="flex items-start gap-2.5 border-b border-[var(--wiki-border)] pb-2.5">
                        <History className="w-5 h-5 text-[var(--wiki-accent)] shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <div className="font-mono font-semibold text-sm text-[var(--wiki-text)] break-all">
                            {selectedItem.name}
                          </div>
                          <div className="text-[11px] text-[var(--wiki-text-muted)]">
                            Tipo: <strong>{selectedItem.classification.typeLabel}</strong> · v
                            {rec.version}
                          </div>
                        </div>
                      </div>

                      <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-3 space-y-2">
                        <div className="flex justify-between gap-2">
                          <span className="text-[var(--wiki-text-muted)]">
                            {msg.columnArticle}:
                          </span>
                          {pageExists ? (
                            <button
                              type="button"
                              onClick={() => onNavigateSlug(rec.pageId)}
                              className="text-[var(--wiki-accent)] hover:underline text-right font-medium cursor-pointer"
                            >
                              {rec.pageTitle}
                            </button>
                          ) : (
                            <span className="text-[var(--wiki-text-muted)] text-right">
                              {rec.pageTitle}
                            </span>
                          )}
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-[var(--wiki-text-muted)]">
                            {msg.columnDate}:
                          </span>
                          <span className="tabular-nums text-[var(--wiki-text)]">
                            {formatDateTime(rec.createdAt, locale)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-[var(--wiki-text-muted)]">
                            {msg.columnAction}:
                          </span>
                          <span className="text-[var(--wiki-text)] font-medium">
                            {actionLabel(rec.action)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-[var(--wiki-text-muted)]">
                            {msg.columnVersion}:
                          </span>
                          <span className="font-mono tabular-nums text-[var(--wiki-text)]">
                            v{rec.version}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-[var(--wiki-text-muted)]">
                            {msg.columnLanguage}:
                          </span>
                          <span className="font-mono text-[var(--wiki-text)]">
                            {rec.language}
                          </span>
                        </div>
                        <div className="pt-1 border-t border-[var(--wiki-border)] space-y-1">
                          <span className="text-[var(--wiki-text-muted)] block">
                            {msg.columnSummary}:
                          </span>
                          <p className="text-[var(--wiki-text)] leading-relaxed">
                            {rec.summary || '—'}
                          </p>
                        </div>
                      </div>

                      {pageExists && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => onNavigateSlug(rec.pageId)}
                            className="flex-1 px-3 py-2 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] cursor-pointer"
                          >
                            Abrir artigo
                          </button>
                          {rec.version >= 1 && onOpenDiff && (
                            <a
                              href={
                                buildDiffHref
                                  ? buildDiffHref(rec.pageId, fromVer, rec.version)
                                  : `#/pagina/${encodeURIComponent(rec.pageId)}/diff/${fromVer}/${rec.version}`
                              }
                              onClick={(e) => {
                                e.preventDefault();
                                onOpenDiff(rec.pageId, fromVer, rec.version);
                              }}
                              className="px-3 py-2 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:border-[var(--wiki-accent)] inline-flex items-center gap-1"
                            >
                              <FileCheck2 className="w-3.5 h-3.5" />
                              <span>Ver (diff)</span>
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()
              ) : selectedItem.kind === 'privacy-config-file' ||
                selectedItem.kind === 'privacy-json-file' ? (
                <div className="space-y-4">
                  <div className="flex items-start gap-2.5 border-b border-[var(--wiki-border)] pb-2.5">
                    {selectedItem.privacyKey === 'export' ? (
                      <FileJson className="w-5 h-5 text-[var(--wiki-accent)] shrink-0 mt-0.5" />
                    ) : selectedItem.privacyKey === 'delete' ? (
                      <Trash2 className="w-5 h-5 text-[var(--wiki-red-link)] shrink-0 mt-0.5" />
                    ) : (
                      <FileCode2 className="w-5 h-5 text-[var(--wiki-accent)] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div className="font-mono font-semibold text-sm text-[var(--wiki-text)] break-all">
                        {selectedItem.name}
                      </div>
                      <div className="text-[11px] text-[var(--wiki-text-muted)]">
                        Tipo: <strong>{selectedItem.classification.typeLabel}</strong> ·{' '}
                        {formatBytesCompact(selectedItem.sizeBytes)}
                      </div>
                    </div>
                  </div>

                  {selectedItem.privacyKey === 'identity' && (
                    <div className="space-y-3">
                      <p className="text-xs text-[var(--wiki-text-muted)] leading-relaxed">
                        {msg.userPrivacyIntro}
                      </p>
                      <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-3 space-y-2 text-xs text-[var(--wiki-text)]">
                        <div>
                          <strong>UID:</strong> <span className="font-mono">{user.uid}</span>
                        </div>
                        <div>
                          <strong>Nome:</strong> {displayName}
                        </div>
                        <div>
                          <strong>E-mail:</strong> {account?.email || user.email || '—'}
                        </div>
                        <div>
                          <strong>{msg.groupLabel}:</strong> {roleLabels[userRole]}
                        </div>
                        <div className="pt-2 border-t border-[var(--wiki-border)] flex flex-wrap gap-3">
                          {onOpenLegal && (
                            <>
                              <button
                                type="button"
                                onClick={() => onOpenLegal('privacy')}
                                className="text-[var(--wiki-accent)] hover:underline cursor-pointer"
                              >
                                {msg.openPrivacyPolicyBtn}
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenLegal('terms')}
                                className="text-[var(--wiki-accent)] hover:underline cursor-pointer"
                              >
                                {msg.openTermsBtn}
                              </button>
                            </>
                          )}
                          <a
                            href="https://support.wazzimagiygg.com/"
                            target="_blank"
                            rel="noopener noreferrer"
                            referrerPolicy="no-referrer"
                            className="inline-flex items-center gap-1 text-[var(--wiki-accent)] hover:underline"
                          >
                            <span>https://support.wazzimagiygg.com/</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedItem.privacyKey === 'export' && (
                    <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-3.5 space-y-3">
                      <h3 className="font-serif text-base font-normal text-[var(--wiki-text)]">
                        {msg.exportMyDataBtn}
                      </h3>
                      <p className="text-xs text-[var(--wiki-text-muted)] leading-relaxed">
                        {msg.exportMyDataDesc}
                      </p>
                      <button
                        type="button"
                        onClick={handleExportPersonalData}
                        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{msg.exportMyDataBtn}</span>
                      </button>
                    </div>
                  )}

                  {selectedItem.privacyKey === 'delete' && (
                    <div className="border border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] p-3.5 space-y-3">
                      <h3 className="font-serif text-base font-normal text-[var(--wiki-alert-text)]">
                        {msg.deleteAccountHeading}
                      </h3>
                      <p className="text-xs text-[var(--wiki-text)] leading-relaxed">
                        {msg.deleteAccountDesc}
                      </p>
                      {eraseError && (
                        <p role="alert" className="text-xs text-[var(--wiki-red-link)]">
                          {eraseError}
                        </p>
                      )}
                      {!confirmingEraseAccount ? (
                        <button
                          type="button"
                          onClick={() => setConfirmingEraseAccount(true)}
                          className="px-3 py-2 text-xs font-medium border border-[var(--wiki-alert-border)] text-[var(--wiki-red-link)] bg-[var(--wiki-surface)] hover:bg-[var(--wiki-alert-bg)] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {msg.deleteAccountBtn}
                        </button>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={erasingAccount}
                            onClick={() => void handleConfirmDeleteAccount()}
                            className="px-3 py-2 text-xs font-medium bg-[var(--wiki-danger-btn)] text-white hover:bg-[var(--wiki-danger-btn-hover)] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                          >
                            {erasingAccount
                              ? msg.deletingAccount
                              : msg.confirmDeleteAccountBtn}
                          </button>
                          <button
                            type="button"
                            disabled={erasingAccount}
                            onClick={() => setConfirmingEraseAccount(false)}
                            className="px-3 py-2 text-xs border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] transition-colors whitespace-nowrap cursor-pointer"
                          >
                            {msg.cancel}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : null}

              {selectedItem && (
                <div className="border-t border-[var(--wiki-border)] pt-2.5 text-[11px] text-[var(--wiki-text-muted)] space-y-1">
                  <div className="flex justify-between gap-2">
                    <span>Classificação:</span>
                    <span className="font-medium text-[var(--wiki-text)]">
                      {selectedItem.classification.typeLabel}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>MIME:</span>
                    <span className="font-mono text-[var(--wiki-text)]">
                      {selectedItem.classification.mimeType}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>Caminho:</span>
                    <span className="font-mono text-[var(--wiki-text)] truncate">
                      {selectedItem.path}
                    </span>
                  </div>
                </div>
              )}
            </aside>
          </div>

          {/* Bottom OS Explorer Status Bar */}
          <div className="border-t border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] px-3 py-1.5 text-[11px] text-[var(--wiki-text-muted)] flex flex-wrap items-center justify-between gap-2 tabular-nums">
            <div className="flex items-center gap-3">
              <span>{displayedItems.length} item(ns) na pasta</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{fullDisplayPath}</span>
            </div>
            <div>
              {selectedItem ? (
                <span>
                  Selecionado: <strong className="text-[var(--wiki-text)]">{selectedItem.name}</strong> ({selectedItem.classification.typeLabel})
                </span>
              ) : (
                <span>Pronto</span>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
