import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  FileCode2,
  FileText,
  Folder,
  FolderOpen,
  LayoutGrid,
  List,
  Pencil,
  Search,
  Settings,
  User as UserIcon,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  useUnifiedBrowser,
  WikiUnifiedBreadcrumbPrefix,
  WikiUnifiedTreeWrapper,
} from '../context/WikiUnifiedBrowserContext';
import { BLUEPRINT_LIMITS } from '../lib/firebase';
import { stripSectionPrefix } from '../lib/wikiRootNavigation';
import {
  GENERAL_CONFIG_PATH,
  GENERAL_PAGES_LOCKED_PATH,
  GENERAL_PAGES_PATH,
  GENERAL_USERS_BLOCKED_PATH,
  GENERAL_USERS_PATH,
  getGeneralExplorerParentPath,
  listGeneralExplorerFolder,
  normalizeGeneralExplorerPath,
  type GeneralFsItem,
} from '../lib/wikiAdminGeneralBrowser';
import { formatBytesCompact } from '../lib/wikiDatabaseBrowser';
import type {
  UserBlockRecord,
  WikiPage,
  WikiRoleName,
  WikiRoleRecord,
} from '../types/wiki';

interface WikiAdminGeneralBrowserProps {
  user: User;
  userRole: WikiRoleName;
  pages: WikiPage[];
  roles: WikiRoleRecord[];
  rolesLoading: boolean;
  blocksByUid: Map<string, UserBlockRecord>;
  activeBlocksCount: number;
  siteSubtitle: string;
  welcomeNotice: string;
  restrictEditsToStaff: boolean;
  savingConfig: boolean;
  configSaved: boolean;
  updatingRoleUid: string | null;
  unblockingUid: string | null;
  lockingSlug: string | null;
  confirmDeleteSlug: string | null;
  deletingSlug: string | null;
  decisionTarget: WikiRoleRecord | null;
  decisionTopic: string;
  decisionBody: string;
  publishingDecision: boolean;
  blockTarget: WikiRoleRecord | null;
  blockPreset: '1h' | '24h' | '3d' | '7d' | '30d' | 'custom';
  customAmount: string;
  customUnit: 'hours' | 'days';
  blockReason: string;
  applyingBlock: boolean;
  speedyTarget: WikiPage | null;
  speedyRule: string;
  speedyReason: string;
  applyingSpeedy: boolean;
  onChangeSiteSubtitle: (value: string) => void;
  onChangeWelcomeNotice: (value: string) => void;
  onChangeRestrictEditsToStaff: (value: boolean) => void;
  onSaveConfig: (e: React.FormEvent) => void;
  onRoleChange: (target: WikiRoleRecord, newRole: WikiRoleName) => void;
  onOpenUserTalk: (uid: string) => void;
  onOpenDecisionForm: (target: WikiRoleRecord | null) => void;
  onChangeDecisionTopic: (value: string) => void;
  onChangeDecisionBody: (value: string) => void;
  onPublishDecision: (e: React.FormEvent) => void;
  onOpenBlockForm: (target: WikiRoleRecord | null, activeReason: string) => void;
  onChangeBlockPreset: (
    value: '1h' | '24h' | '3d' | '7d' | '30d' | 'custom'
  ) => void;
  onChangeCustomAmount: (value: string) => void;
  onChangeCustomUnit: (value: 'hours' | 'days') => void;
  onChangeBlockReason: (value: string) => void;
  onApplyBlock: (e: React.FormEvent) => void;
  onUnblockUser: (target: WikiRoleRecord) => void;
  onNavigateSlug: (slug: string) => void;
  onToggleLock: (page: WikiPage) => void;
  onOpenSpeedyForm: (target: WikiPage | null) => void;
  onChangeSpeedyRule: (value: string) => void;
  onChangeSpeedyReason: (value: string) => void;
  onApplySpeedyDeletion: (e: React.FormEvent) => void;
  onSetConfirmDeleteSlug: (slug: string | null) => void;
  onDeletePage: (page: WikiPage) => void;
}

type ViewLayout = 'details' | 'icons';
type SortField = 'name' | 'type' | 'status' | 'size';

const ROLE_LABELS: Record<WikiRoleName, string> = {
  editor: 'Editor',
  burocrata: 'Burocrata',
  administrador: 'Administrador',
};

export function WikiAdminGeneralBrowser({
  user,
  userRole,
  pages,
  roles,
  rolesLoading,
  blocksByUid,
  activeBlocksCount,
  siteSubtitle,
  welcomeNotice,
  restrictEditsToStaff,
  savingConfig,
  configSaved,
  updatingRoleUid,
  unblockingUid,
  lockingSlug,
  confirmDeleteSlug,
  deletingSlug,
  decisionTarget,
  decisionTopic,
  decisionBody,
  publishingDecision,
  blockTarget,
  blockPreset,
  customAmount,
  customUnit,
  blockReason,
  applyingBlock,
  speedyTarget,
  speedyRule,
  speedyReason,
  applyingSpeedy,
  onChangeSiteSubtitle,
  onChangeWelcomeNotice,
  onChangeRestrictEditsToStaff,
  onSaveConfig,
  onRoleChange,
  onOpenUserTalk,
  onOpenDecisionForm,
  onChangeDecisionTopic,
  onChangeDecisionBody,
  onPublishDecision,
  onOpenBlockForm,
  onChangeBlockPreset,
  onChangeCustomAmount,
  onChangeCustomUnit,
  onChangeBlockReason,
  onApplyBlock,
  onUnblockUser,
  onNavigateSlug,
  onToggleLock,
  onOpenSpeedyForm,
  onChangeSpeedyRule,
  onChangeSpeedyReason,
  onApplySpeedyDeletion,
  onSetConfirmDeleteSlug,
  onDeletePage,
}: WikiAdminGeneralBrowserProps) {
  const unified = useUnifiedBrowser();
  const sectionPrefix = '/administracao/gestao-geral';

  const isAdmin = userRole === 'administrador';
  const lockedPagesCount = pages.filter((p) => p.isLocked).length;

  const [historyStack, setHistoryStack] = useState<string[]>([
    GENERAL_CONFIG_PATH,
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const currentPath = historyStack[historyIndex] ?? GENERAL_CONFIG_PATH;
  const fullDisplayPath = `${sectionPrefix}${currentPath === '/' ? '' : currentPath}`;

  const [selectedItemId, setSelectedItemId] = useState<string | null>(
    'cfg-subtitle'
  );
  const [viewLayout, setViewLayout] = useState<ViewLayout>('details');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingAddress, setEditingAddress] = useState(false);
  const [addressDraft, setAddressDraft] = useState(
    `${sectionPrefix}${GENERAL_CONFIG_PATH}`
  );

  useEffect(() => {
    const pendingSub = unified.consumePendingSubPath('admin', 'general');
    if (pendingSub !== null) {
      const normalized = normalizeGeneralExplorerPath(pendingSub);
      setHistoryStack([normalized]);
      setHistoryIndex(0);
      setSelectedItemId(null);
    }
  }, [unified]);

  const [expandedUsersTree, setExpandedUsersTree] = useState(true);
  const [expandedPagesTree, setExpandedPagesTree] = useState(true);

  const actionFormRef = useRef<HTMLDivElement | null>(null);
  const subtitleInputRef = useRef<HTMLInputElement | null>(null);
  const noticeInputRef = useRef<HTMLTextAreaElement | null>(null);
  const restrictInputRef = useRef<HTMLInputElement | null>(null);

  const listing = useMemo(
    () =>
      listGeneralExplorerFolder(currentPath, {
        siteSubtitle,
        welcomeNotice,
        restrictEditsToStaff,
        roles,
        blocksByUid,
        pages,
      }),
    [
      currentPath,
      siteSubtitle,
      welcomeNotice,
      restrictEditsToStaff,
      roles,
      blocksByUid,
      pages,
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

    return [...filtered].sort((a, b) => {
      if (a.kind !== b.kind) {
        if (a.kind === 'folder') return -1;
        if (b.kind === 'folder') return 1;
      }
      let cmp = 0;
      if (sortField === 'name') {
        cmp = a.name.localeCompare(b.name, 'pt-BR');
      } else if (sortField === 'type') {
        cmp = a.classification.typeLabel.localeCompare(
          b.classification.typeLabel,
          'pt-BR'
        );
      } else if (sortField === 'status') {
        cmp = a.statusLabel.localeCompare(b.statusLabel, 'pt-BR');
      } else if (sortField === 'size') {
        cmp = a.sizeBytes - b.sizeBytes;
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [listing.items, searchQuery, sortField, sortAsc]);

  useEffect(() => {
    setAddressDraft(fullDisplayPath);
    if (currentPath === '/') {
      setSelectedItemId(null);
      return;
    }
    setSelectedItemId((prev) => {
      if (prev && displayedItems.some((item) => item.id === prev)) {
        return prev;
      }
      return displayedItems[0]?.id ?? null;
    });
  }, [fullDisplayPath, currentPath, displayedItems]);

  const selectedItem = useMemo(
    () =>
      displayedItems.find((item) => item.id === selectedItemId) ??
      listing.items.find((item) => item.id === selectedItemId) ??
      null,
    [displayedItems, listing.items, selectedItemId]
  );

  const navigateToPath = (rawTarget: string) => {
    const next = normalizeGeneralExplorerPath(rawTarget);
    if (next === currentPath) return;
    setHistoryStack((prev) => {
      const sliced = prev.slice(0, historyIndex + 1);
      return [...sliced, next];
    });
    setHistoryIndex((idx) => idx + 1);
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
    navigateToPath(getGeneralExplorerParentPath(currentPath));
  };

  const handleAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setEditingAddress(false);
    if (unified.navigateUnifiedPath(addressDraft)) return;
    navigateToPath(stripSectionPrefix(addressDraft, sectionPrefix));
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
    return parts.map((label, idx) => ({
      label,
      path: `/${parts.slice(0, idx + 1).join('/')}`,
    }));
  }, [currentPath]);

  const handleOpenItem = (item: GeneralFsItem) => {
    if (item.kind === 'folder') {
      navigateToPath(item.path);
      return;
    }
    if (item.kind === 'article-file' && item.wikiPage) {
      onNavigateSlug(item.wikiPage.slug);
      return;
    }
    if (item.kind === 'config-file') {
      if (item.configKey === 'siteSubtitle') subtitleInputRef.current?.focus();
      if (item.configKey === 'welcomeNotice') noticeInputRef.current?.focus();
      if (item.configKey === 'restrictEditsToStaff') {
        restrictInputRef.current?.focus();
      }
      return;
    }
    if (item.kind === 'user-file' && item.roleRecord) {
      onOpenUserTalk(item.roleRecord.uid);
    }
  };

  const renderItemIcon = (item: GeneralFsItem, selected: boolean, lg = false) => {
    const cls = `${lg ? 'w-8 h-8 mb-1.5' : 'w-4 h-4 shrink-0'} ${
      selected
        ? 'text-white'
        : item.kind === 'folder'
          ? 'text-[var(--wiki-accent)]'
          : item.kind === 'config-file'
            ? 'text-[var(--wiki-accent)]'
            : 'text-[var(--wiki-text-muted)]'
    }`;
    if (item.kind === 'folder') return <Folder className={cls} />;
    if (item.kind === 'config-file') return <Settings className={cls} />;
    if (item.kind === 'user-file') return <UserIcon className={cls} />;
    return <FileText className={cls} />;
  };

  const blockedUsersCount = roles.filter((r) => blocksByUid.has(r.uid)).length;

  return (
    <div className="space-y-8">
      {/* Preserved KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4">
          <p className="text-xs text-[var(--wiki-text-muted)]">
            Artigos publicados
          </p>
          <p className="font-serif text-2xl text-[var(--wiki-text)] mt-1 tabular-nums">
            {pages.length}
          </p>
        </div>
        <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4">
          <p className="text-xs text-[var(--wiki-text-muted)]">
            Páginas protegidas
          </p>
          <p className="font-serif text-2xl text-[var(--wiki-text)] mt-1 tabular-nums">
            {lockedPagesCount}
          </p>
        </div>
        <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4">
          <p className="text-xs text-[var(--wiki-text-muted)]">
            Usuários registrados
          </p>
          <p className="font-serif text-2xl text-[var(--wiki-text)] mt-1 tabular-nums">
            {roles.length}
          </p>
        </div>
        <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4">
          <p className="text-xs text-[var(--wiki-text-muted)]">Bloqueios ativos</p>
          <p className="font-serif text-2xl text-[var(--wiki-text)] mt-1 tabular-nums">
            {activeBlocksCount}
          </p>
        </div>
      </section>

      {/* OS File Explorer for General Categories & Settings */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[var(--wiki-border)] pb-2">
          <div>
            <h2 className="font-serif text-[1.45rem] font-normal text-[var(--wiki-text)]">
              Navegador de arquivos — Gestão Geral e Configurações
            </h2>
            <p className="text-xs text-[var(--wiki-text-muted)] mt-1">
              As configurações institucionais, colaboradores e artigos são organizados em pastas e classificados como arquivos editáveis, mantendo todas as opções normais no painel de propriedades.
            </p>
          </div>
          <span className="text-xs text-[var(--wiki-text-muted)]">
            Pastas: configurações, usuários e artigos
          </span>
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

            <div className="flex-1 min-w-[200px]">
              {editingAddress ? (
                <form onSubmit={handleAddressSubmit}>
                  <input
                    type="text"
                    value={addressDraft}
                    onChange={(e) => setAddressDraft(e.target.value)}
                    onBlur={() => setEditingAddress(false)}
                    autoFocus
                    aria-label="Caminho em Gestão Geral"
                    className="w-full border border-[var(--wiki-accent)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs font-mono text-[var(--wiki-text)] focus:outline-none"
                  />
                </form>
              ) : (
                <div className="flex items-center justify-between border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs">
                  <div className="flex items-center gap-1 flex-wrap overflow-hidden">
                    <WikiUnifiedBreadcrumbPrefix
                      sectionSlug="administracao"
                      adminSubSlug="gestao-geral"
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
                  aria-label="Filtrar itens da Gestão Geral"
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
            <span>{listing.description}</span>
            <span className="text-[11px]">
              Duplo clique em pasta para abrir, artigo para ler ou usuário para discussão.
            </span>
          </div>

          {/* 3-Pane Explorer Body */}
          <div className="grid grid-cols-1 lg:grid-cols-[235px_minmax(0,1fr)_390px] min-h-[450px]">
            {/* Left Folder Tree */}
            <aside className="border-b lg:border-b-0 lg:border-r border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-2.5 text-xs space-y-1 overflow-y-auto max-h-[580px]">
              <WikiUnifiedTreeWrapper
                activeSection="admin"
                activeAdminTab="general"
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
                <span className="truncate">Gestão Geral</span>
              </button>

              <div className="pl-3 space-y-0.5">
                <button
                  type="button"
                  onClick={() => navigateToPath(GENERAL_CONFIG_PATH)}
                  className={`w-full flex items-center justify-between gap-2 px-2 py-1 text-left cursor-pointer ${
                    currentPath === GENERAL_CONFIG_PATH
                      ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                      : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <Folder className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate font-mono">configuracoes</span>
                  </span>
                  <span className="text-[11px] font-mono opacity-80">3</span>
                </button>

                <div>
                  <div className="flex items-center">
                    <button
                      type="button"
                      onClick={() => setExpandedUsersTree((p) => !p)}
                      aria-label="Expandir usuarios"
                      className="p-0.5 text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] cursor-pointer"
                    >
                      {expandedUsersTree ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateToPath(GENERAL_USERS_PATH)}
                      className={`flex-1 flex items-center justify-between gap-2 px-1.5 py-1 text-left cursor-pointer ${
                        currentPath === GENERAL_USERS_PATH
                          ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                          : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <Folder className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate font-mono">usuarios</span>
                      </span>
                      <span className="text-[11px] font-mono opacity-80">
                        {roles.length}
                      </span>
                    </button>
                  </div>

                  {expandedUsersTree && (
                    <div className="pl-5 space-y-0.5 mt-0.5">
                      <button
                        type="button"
                        onClick={() => navigateToPath(GENERAL_USERS_BLOCKED_PATH)}
                        className={`w-full flex items-center justify-between gap-2 px-2 py-1 text-left cursor-pointer ${
                          currentPath === GENERAL_USERS_BLOCKED_PATH
                            ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                            : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          <Folder className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate font-mono">bloqueados</span>
                        </span>
                        <span className="text-[11px] font-mono opacity-80">
                          {blockedUsersCount}
                        </span>
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex items-center">
                    <button
                      type="button"
                      onClick={() => setExpandedPagesTree((p) => !p)}
                      aria-label="Expandir artigos"
                      className="p-0.5 text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] cursor-pointer"
                    >
                      {expandedPagesTree ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateToPath(GENERAL_PAGES_PATH)}
                      className={`flex-1 flex items-center justify-between gap-2 px-1.5 py-1 text-left cursor-pointer ${
                        currentPath === GENERAL_PAGES_PATH
                          ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                          : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <Folder className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate font-mono">artigos</span>
                      </span>
                      <span className="text-[11px] font-mono opacity-80">
                        {pages.length}
                      </span>
                    </button>
                  </div>

                  {expandedPagesTree && (
                    <div className="pl-5 space-y-0.5 mt-0.5">
                      <button
                        type="button"
                        onClick={() => navigateToPath(GENERAL_PAGES_LOCKED_PATH)}
                        className={`w-full flex items-center justify-between gap-2 px-2 py-1 text-left cursor-pointer ${
                          currentPath === GENERAL_PAGES_LOCKED_PATH
                            ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                            : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          <Folder className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate font-mono">protegidos</span>
                        </span>
                        <span className="text-[11px] font-mono opacity-80">
                          {lockedPagesCount}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
              </WikiUnifiedTreeWrapper>
            </aside>

            {/* Center File / Folder List */}
            <div className="border-b lg:border-b-0 lg:border-r border-[var(--wiki-border)] bg-[var(--wiki-surface)] overflow-auto max-h-[580px]">
              {rolesLoading &&
              (currentPath === GENERAL_USERS_PATH ||
                currentPath === GENERAL_USERS_BLOCKED_PATH) ? (
                <div className="p-8 text-center text-sm text-[var(--wiki-text-muted)]">
                  Carregando arquivos de usuários...
                </div>
              ) : displayedItems.length === 0 ? (
                <div className="p-8 text-center text-sm text-[var(--wiki-text-muted)]">
                  Nenhum arquivo ou pasta encontrado nesta visualização.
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
                          Estado / Valor{sortIndicator('status')}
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
                                : item.activeBlock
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

            {/* Right Inspector Pane (Keeps ALL normal settings & actions!) */}
            <aside className="bg-[var(--wiki-surface-alt)] p-3.5 text-xs flex flex-col justify-between gap-4 overflow-y-auto max-h-[580px]">
              {currentPath === GENERAL_CONFIG_PATH ||
              selectedItem?.kind === 'config-file' ? (
                <form
                  onSubmit={onSaveConfig}
                  className="space-y-3.5"
                >
                  <div className="flex items-start gap-2.5 border-b border-[var(--wiki-border)] pb-2.5">
                    <FileCode2 className="w-5 h-5 text-[var(--wiki-accent)] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="font-mono font-semibold text-sm text-[var(--wiki-text)]">
                        {selectedItem?.name ?? 'configuracoes.cfg'}
                      </div>
                      <div className="text-[11px] text-[var(--wiki-text-muted)]">
                        Tipo: <strong>Arquivo de configuração</strong> · Configurações gerais do Wiki
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="admin-subtitle"
                      className="block text-xs font-semibold text-[var(--wiki-text-muted)]"
                    >
                      Subtítulo institucional
                    </label>
                    <input
                      ref={subtitleInputRef}
                      id="admin-subtitle"
                      type="text"
                      value={siteSubtitle}
                      maxLength={BLUEPRINT_LIMITS.SITE_SUBTITLE_MAX}
                      onChange={(e) => onChangeSiteSubtitle(e.target.value)}
                      className={`w-full border bg-[var(--wiki-surface)] px-3 py-1.5 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] ${
                        selectedItem?.configKey === 'siteSubtitle'
                          ? 'border-[var(--wiki-accent)] ring-1 ring-[var(--wiki-accent)]'
                          : 'border-[var(--wiki-border-strong)]'
                      }`}
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="admin-notice"
                      className="block text-xs font-semibold text-[var(--wiki-text-muted)]"
                    >
                      Aviso editorial na página principal (opcional)
                    </label>
                    <textarea
                      ref={noticeInputRef}
                      id="admin-notice"
                      value={welcomeNotice}
                      maxLength={BLUEPRINT_LIMITS.WELCOME_NOTICE_MAX}
                      onChange={(e) => onChangeWelcomeNotice(e.target.value)}
                      rows={3}
                      placeholder="Mensagem exibida no topo da página principal para todos os usuários autenticados..."
                      className={`w-full border bg-[var(--wiki-surface)] px-3 py-1.5 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] ${
                        selectedItem?.configKey === 'welcomeNotice'
                          ? 'border-[var(--wiki-accent)] ring-1 ring-[var(--wiki-accent)]'
                          : 'border-[var(--wiki-border-strong)]'
                      }`}
                    />
                  </div>

                  <label
                    className={`flex items-start gap-2 text-xs text-[var(--wiki-text)] cursor-pointer p-2 border ${
                      selectedItem?.configKey === 'restrictEditsToStaff'
                        ? 'border-[var(--wiki-accent)] bg-[var(--wiki-surface)]'
                        : 'border-transparent'
                    }`}
                  >
                    <input
                      ref={restrictInputRef}
                      type="checkbox"
                      checked={restrictEditsToStaff}
                      onChange={(e) =>
                        onChangeRestrictEditsToStaff(e.target.checked)
                      }
                      className="mt-0.5 accent-[var(--wiki-accent)]"
                    />
                    <span>
                      Restringir criação e edição de artigos apenas a administradores e burocratas
                    </span>
                  </label>

                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={savingConfig}
                      className="px-3.5 py-1.5 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      {savingConfig ? 'Salvando...' : 'Salvar configurações'}
                    </button>
                    {configSaved && (
                      <span className="text-xs text-[var(--wiki-success-text)]">
                        Configurações atualizadas.
                      </span>
                    )}
                  </div>
                </form>
              ) : !selectedItem ? (
                <div className="space-y-2 text-[var(--wiki-text-muted)]">
                  <p className="font-semibold text-[var(--wiki-text)]">
                    Propriedades do item
                  </p>
                  <p>
                    Selecione uma pasta ou arquivo para visualizar suas configurações e ações administrativas.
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
                        Tipo: Pasta · {selectedItem.displayName}
                      </div>
                    </div>
                  </div>
                  <p className="text-[var(--wiki-text-muted)]">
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
              ) : selectedItem.kind === 'user-file' &&
                selectedItem.roleRecord ? (
                (() => {
                  const r = selectedItem.roleRecord;
                  const activeBlock = blocksByUid.get(r.uid) ?? null;
                  const isSelf = r.uid === user.uid;
                  const canManageTarget =
                    !isSelf && (isAdmin || r.role !== 'administrador');
                  const canBlockTarget =
                    !isSelf &&
                    (isAdmin
                      ? r.role !== 'administrador'
                      : r.role === 'editor');

                  return (
                    <div className="space-y-3.5">
                      <div className="flex items-start gap-2.5 border-b border-[var(--wiki-border)] pb-2.5">
                        <UserIcon className="w-6 h-6 text-[var(--wiki-accent)] shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <div className="font-mono font-semibold text-sm text-[var(--wiki-text)] break-all">
                            {selectedItem.name}
                          </div>
                          <div className="text-[var(--wiki-text)] font-medium">
                            {r.displayName}
                            {isSelf ? ' (você)' : ''}
                          </div>
                          <div className="text-[11px] text-[var(--wiki-text-muted)]">
                            Tipo: <strong>{selectedItem.classification.typeLabel}</strong> ·{' '}
                            {formatBytesCompact(selectedItem.sizeBytes)}
                          </div>
                        </div>
                      </div>

                      <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-2.5 space-y-1.5">
                        <div className="flex justify-between gap-2">
                          <span className="text-[var(--wiki-text-muted)]">UID:</span>
                          <span className="font-mono text-[11px] text-[var(--wiki-text)] truncate">
                            {r.uid}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-[var(--wiki-text-muted)]">Cargo atual:</span>
                          <span className="text-[var(--wiki-text)] font-medium">
                            {ROLE_LABELS[r.role]}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-[var(--wiki-text-muted)]">Bloqueio:</span>
                          {activeBlock ? (
                            <span className="font-medium text-[var(--wiki-red-link)] text-right">
                              Bloqueado ({activeBlock.durationLabel})
                            </span>
                          ) : (
                            <span className="text-[var(--wiki-text)]">Ativo</span>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="inspector-role-select"
                          className="block text-[11px] font-semibold text-[var(--wiki-text-muted)]"
                        >
                          Atribuir cargo
                        </label>
                        {canManageTarget ? (
                          <select
                            id="inspector-role-select"
                            aria-label={`Cargo de ${r.displayName}`}
                            value={r.role}
                            disabled={updatingRoleUid === r.uid}
                            onChange={(e) =>
                              onRoleChange(r, e.target.value as WikiRoleName)
                            }
                            className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1.5 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                          >
                            <option value="editor">Editor</option>
                            <option value="burocrata">Burocrata</option>
                            {isAdmin && (
                              <option value="administrador">
                                Administrador
                              </option>
                            )}
                          </select>
                        ) : (
                          <div className="text-xs text-[var(--wiki-text-muted)]">
                            {isSelf ? 'Conta atual' : 'Protegido'}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenUserTalk(r.uid)}
                          className="w-full px-3 py-1.5 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer text-left"
                        >
                          Ver discussão de {r.displayName}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onOpenBlockForm(null, '');
                            onOpenDecisionForm(r);
                            actionFormRef.current?.scrollIntoView({
                              behavior: 'smooth',
                              block: 'nearest',
                            });
                          }}
                          className="w-full px-3 py-1.5 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer text-left"
                        >
                          Registrar decisão permanente
                        </button>
                        {canBlockTarget && (
                          <button
                            type="button"
                            onClick={() => {
                              onOpenDecisionForm(null);
                              onOpenBlockForm(r, activeBlock?.reason ?? '');
                              actionFormRef.current?.scrollIntoView({
                                behavior: 'smooth',
                                block: 'nearest',
                              });
                            }}
                            className="w-full px-3 py-1.5 text-xs font-medium border border-[var(--wiki-alert-border)] bg-[var(--wiki-surface)] text-[var(--wiki-red-link)] hover:bg-[var(--wiki-alert-bg)] cursor-pointer text-left"
                          >
                            {activeBlock ? 'Alterar bloqueio' : 'Bloquear colaborador'}
                          </button>
                        )}
                        {canBlockTarget && activeBlock && (
                          <button
                            type="button"
                            disabled={unblockingUid === r.uid}
                            onClick={() => onUnblockUser(r)}
                            className="w-full px-3 py-1.5 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface-hover)] disabled:opacity-50 cursor-pointer text-left"
                          >
                            {unblockingUid === r.uid
                              ? 'Removendo...'
                              : 'Desbloquear colaborador'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()
              ) : selectedItem.kind === 'article-file' &&
                selectedItem.wikiPage ? (
                (() => {
                  const p = selectedItem.wikiPage;
                  return (
                    <div className="space-y-3.5">
                      <div className="flex items-start gap-2.5 border-b border-[var(--wiki-border)] pb-2.5">
                        <FileText className="w-6 h-6 text-[var(--wiki-accent)] shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <div className="font-mono font-semibold text-sm text-[var(--wiki-text)] break-all">
                            {selectedItem.name}
                          </div>
                          <div className="text-[var(--wiki-text)] font-medium">
                            {p.title}
                          </div>
                          <div className="text-[11px] text-[var(--wiki-text-muted)]">
                            Tipo: <strong>{selectedItem.classification.typeLabel}</strong> ·{' '}
                            {formatBytesCompact(selectedItem.sizeBytes)}
                          </div>
                        </div>
                      </div>

                      <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-2.5 space-y-1.5">
                        <div className="flex justify-between gap-2">
                          <span className="text-[var(--wiki-text-muted)]">Autor:</span>
                          <span className="text-[var(--wiki-text)]">
                            {p.authorName}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-[var(--wiki-text-muted)]">Estado:</span>
                          <span className="text-[var(--wiki-text)]">
                            {p.isLocked ? 'Protegida' : 'Aberta'} · v{p.version}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-[var(--wiki-text-muted)]">Slug:</span>
                          <span className="font-mono text-[11px] text-[var(--wiki-text)] truncate">
                            /{p.slug}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <button
                          type="button"
                          onClick={() => onNavigateSlug(p.slug)}
                          className="w-full px-3 py-1.5 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] cursor-pointer text-left"
                        >
                          Abrir artigo
                        </button>
                        <button
                          type="button"
                          disabled={lockingSlug === p.slug}
                          onClick={() => onToggleLock(p)}
                          className="w-full px-3 py-1.5 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] disabled:opacity-50 cursor-pointer text-left"
                        >
                          {lockingSlug === p.slug
                            ? 'Atualizando...'
                            : p.isLocked
                              ? 'Desproteger artigo'
                              : 'Proteger artigo'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSetConfirmDeleteSlug(null);
                            onOpenSpeedyForm(p);
                            actionFormRef.current?.scrollIntoView({
                              behavior: 'smooth',
                              block: 'nearest',
                            });
                          }}
                          className="w-full px-3 py-1.5 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer text-left"
                        >
                          Propor ER (Eliminação Rápida)
                        </button>

                        {confirmDeleteSlug === p.slug ? (
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              disabled={deletingSlug === p.slug}
                              onClick={() => onDeletePage(p)}
                              className="flex-1 px-3 py-1.5 text-xs font-medium bg-[var(--wiki-danger-btn)] text-white hover:bg-[var(--wiki-danger-btn-hover)] disabled:opacity-50 cursor-pointer"
                            >
                              {deletingSlug === p.slug
                                ? 'Excluindo...'
                                : 'Confirmar exclusão'}
                            </button>
                            <button
                              type="button"
                              disabled={deletingSlug === p.slug}
                              onClick={() => onSetConfirmDeleteSlug(null)}
                              className="px-3 py-1.5 text-xs border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onSetConfirmDeleteSlug(p.slug)}
                            className="w-full px-3 py-1.5 text-xs font-medium border border-[var(--wiki-alert-border)] bg-[var(--wiki-surface)] text-[var(--wiki-red-link)] hover:bg-[var(--wiki-alert-bg)] cursor-pointer text-left"
                          >
                            Excluir artigo
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()
              ) : null}

              <div className="border-t border-[var(--wiki-border)] pt-2 text-[11px] text-[var(--wiki-text-muted)]">
                Pasta atual: <code className="font-mono">{fullDisplayPath}</code>
              </div>
            </aside>
          </div>

          {/* OS Status Bar */}
          <div className="border-t border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] px-3 py-1.5 text-[11px] text-[var(--wiki-text-muted)] flex flex-wrap items-center justify-between gap-2 tabular-nums">
            <span>
              {displayedItems.length}{' '}
              {displayedItems.length === 1 ? 'item' : 'itens'} em {fullDisplayPath}
            </span>
            <span>
              {selectedItem
                ? `Selecionado: ${selectedItem.name} (${selectedItem.classification.typeLabel})`
                : 'Nenhum item selecionado'}
            </span>
          </div>
        </div>
      </section>

      {/* Preserved Administrative Action Forms (Decision, Block, Speedy Deletion) */}
      <div ref={actionFormRef} className="space-y-4">
        {decisionTarget && (
          <form
            onSubmit={onPublishDecision}
            className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] p-5 max-w-2xl space-y-3"
          >
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="font-serif text-lg font-normal text-[var(--wiki-text)]">
                Decisão administrativa para {decisionTarget.displayName}
              </h3>
              <span className="text-xs text-[var(--wiki-text-muted)]">
                Publicação permanente na discussão
              </span>
            </div>
            <input
              type="text"
              value={decisionTopic}
              maxLength={BLUEPRINT_LIMITS.TALK_TOPIC_MAX}
              onChange={(e) => onChangeDecisionTopic(e.target.value)}
              placeholder="Título da decisão (ex.: Advertência editorial, Aprovação de revisão)"
              className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3.5 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] focus:ring-1 focus:ring-[var(--wiki-accent)]"
            />
            <textarea
              value={decisionBody}
              maxLength={BLUEPRINT_LIMITS.TALK_BODY_MAX}
              onChange={(e) => onChangeDecisionBody(e.target.value)}
              rows={4}
              placeholder="Descreva os termos da decisão (este registro não poderá ser removido pelo usuário ou pela moderação)..."
              className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] p-3.5 font-mono text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] focus:ring-1 focus:ring-[var(--wiki-accent)]"
            />
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={publishingDecision}
                className="px-4 py-2 text-sm font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {publishingDecision
                  ? 'Publicando...'
                  : 'Publicar decisão permanente'}
              </button>
              <button
                type="button"
                disabled={publishingDecision}
                onClick={() => onOpenDecisionForm(null)}
                className="px-4 py-2 text-sm font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        {blockTarget && (
          <form
            onSubmit={onApplyBlock}
            className="border border-[var(--wiki-alert-border)] bg-[var(--wiki-surface-alt)] p-5 max-w-2xl space-y-4"
          >
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="font-serif text-lg font-normal text-[var(--wiki-text)]">
                Bloqueio temporário para {blockTarget.displayName}
              </h3>
              <span className="text-xs text-[var(--wiki-text-muted)]">
                Impede edições e comentários até expirar
              </span>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="block-duration-select"
                className="block text-xs font-semibold text-[var(--wiki-text-muted)]"
              >
                Duração do bloqueio
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  id="block-duration-select"
                  value={blockPreset}
                  onChange={(e) =>
                    onChangeBlockPreset(
                      e.target.value as
                        | '1h'
                        | '24h'
                        | '3d'
                        | '7d'
                        | '30d'
                        | 'custom'
                    )
                  }
                  className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                >
                  <option value="1h">1 hora</option>
                  <option value="24h">24 horas</option>
                  <option value="3d">3 dias</option>
                  <option value="7d">7 dias</option>
                  <option value="30d">30 dias</option>
                  <option value="custom">Duração personalizada</option>
                </select>

                {blockPreset === 'custom' && (
                  <>
                    <input
                      type="number"
                      min={1}
                      max={3650}
                      value={customAmount}
                      onChange={(e) => onChangeCustomAmount(e.target.value)}
                      aria-label="Quantidade de tempo"
                      className="w-24 border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                    />
                    <select
                      value={customUnit}
                      onChange={(e) =>
                        onChangeCustomUnit(e.target.value as 'hours' | 'days')
                      }
                      aria-label="Unidade de tempo"
                      className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                    >
                      <option value="hours">horas</option>
                      <option value="days">dias</option>
                    </select>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="block-reason-input"
                className="block text-xs font-semibold text-[var(--wiki-text-muted)]"
              >
                Motivo do bloqueio
              </label>
              <textarea
                id="block-reason-input"
                value={blockReason}
                maxLength={BLUEPRINT_LIMITS.BLOCK_REASON_MAX}
                onChange={(e) => onChangeBlockReason(e.target.value)}
                rows={3}
                placeholder="Descreva o motivo do bloqueio (será exibido ao usuário e registrado permanentemente na discussão)..."
                className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] p-3 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] focus:ring-1 focus:ring-[var(--wiki-accent)]"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={applyingBlock}
                className="px-4 py-2 text-sm font-medium bg-[var(--wiki-danger-btn)] text-white hover:bg-[var(--wiki-danger-btn-hover)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {applyingBlock ? 'Aplicando...' : 'Aplicar bloqueio temporário'}
              </button>
              <button
                type="button"
                disabled={applyingBlock}
                onClick={() => onOpenBlockForm(null, '')}
                className="px-4 py-2 text-sm font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        {speedyTarget && (
          <form
            onSubmit={onApplySpeedyDeletion}
            className="border border-[var(--wiki-alert-border)] bg-[var(--wiki-surface-alt)] p-5 max-w-2xl space-y-3"
          >
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="font-serif text-lg font-normal text-[var(--wiki-text)]">
                Propor Eliminação Rápida: {speedyTarget.title}
              </h3>
              <span className="text-xs text-[var(--wiki-text-muted)]">
                Notifica a discussão de {speedyTarget.authorName}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="speedy-rule-input"
                  className="block text-xs font-semibold text-[var(--wiki-text-muted)]"
                >
                  Regra de ER
                </label>
                <input
                  id="speedy-rule-input"
                  type="text"
                  value={speedyRule}
                  onChange={(e) => onChangeSpeedyRule(e.target.value)}
                  placeholder="ER-1, ER-20..."
                  className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label
                  htmlFor="speedy-reason-input"
                  className="block text-xs font-semibold text-[var(--wiki-text-muted)]"
                >
                  Motivo administrativo
                </label>
                <input
                  id="speedy-reason-input"
                  type="text"
                  value={speedyReason}
                  onChange={(e) => onChangeSpeedyReason(e.target.value)}
                  placeholder="Explique o motivo da marcação de eliminação rápida..."
                  className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={applyingSpeedy}
                className="px-4 py-2 text-sm font-medium bg-[var(--wiki-danger-btn)] text-white hover:bg-[var(--wiki-danger-btn-hover)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {applyingSpeedy ? 'Aplicando ER...' : 'Aplicar ER e notificar criador'}
              </button>
              <button
                type="button"
                disabled={applyingSpeedy}
                onClick={() => onOpenSpeedyForm(null)}
                className="px-4 py-2 text-sm font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
