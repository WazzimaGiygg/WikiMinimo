import type { User } from 'firebase/auth';
import {
  AppWindow,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  LayoutGrid,
  List,
  Lock,
  Pencil,
  Search,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  useUnifiedBrowser,
  WikiUnifiedBreadcrumbPrefix,
  WikiUnifiedTreeWrapper,
} from '../context/WikiUnifiedBrowserContext';
import { formatBytesCompact } from '../lib/wikiDatabaseBrowser';
import { stripSectionPrefix } from '../lib/wikiRootNavigation';
import {
  buildExtensionConfigSource,
  EXTENSIONS_FOLDER_PATH,
  EXTENSIONS_PARENT_PATH,
  getExtensionParentPath,
  listExtensionExplorerFolder,
  normalizeExtensionExplorerPath,
  SYSTEM_MAIN_PATH,
  WIKI_EXTENSION_METADATA,
  type ExtensionFsItem,
} from '../lib/wikiExtensionsBrowser';
import { normalizeWikiThemeId, saveWikiExtensions } from '../lib/wikiService';
import type {
  WikiExtensionKey,
  WikiExtensionsConfig,
  WikiRoleName,
  WikiThemeId,
} from '../types/wiki';

interface WikiExtensionsPanelProps {
  user: User;
  userRole: WikiRoleName;
  extensionsConfig: WikiExtensionsConfig;
  onNotify: (message: string) => void;
  onError: (message: string) => void;
}

type ViewLayout = 'details' | 'icons';
type SortField = 'name' | 'type' | 'status' | 'size';

const EDITORIAL_THEME_OPTIONS: { id: WikiThemeId; label: string }[] = [
  { id: 'editorial', label: 'Branco Editorial (padrão)' },
  { id: 'archival', label: 'Papel Arquivístico (creme)' },
  { id: 'slate', label: 'Ardósia Clássica (cinza frio)' },
  { id: 'dark', label: 'Noturno / Tinta (escuro)' },
];

const WINDOWS_THEME_OPTIONS: { id: WikiThemeId; label: string }[] = [
  { id: 'win1', label: 'Windows 1.0 (1985)' },
  { id: 'win31', label: 'Windows 3.1 (1992)' },
  { id: 'win95', label: 'Windows 95' },
  { id: 'win98', label: 'Windows 98' },
  { id: 'winme', label: 'Windows Me' },
  { id: 'win2k', label: 'Windows 2000' },
];

const GAME_THEME_OPTIONS: { id: WikiThemeId; label: string }[] = [
  { id: 'stardew', label: 'Stardew Valley (Pelican Town)' },
  { id: 'genshin', label: 'Genshin Impact (Teyvat)' },
  { id: 'repo', label: 'R.E.P.O. (Semibot Terminal)' },
  { id: 'halflife', label: 'Half-Life (Black Mesa HEV)' },
  { id: 'mario', label: 'Super Mario World (Dinosaur Land)' },
];

const NON_DISABLEABLE_LGPD_ITEMS = [
  {
    id: 'lgpd-export',
    label: 'Exportar meus dados (JSON)',
    description:
      'Direito de portabilidade e acesso aos dados pessoais (Art. 18 LGPD / Art. 20 RGPD).',
  },
  {
    id: 'lgpd-delete',
    label: 'Pedido de exclusão de perfil e conta',
    description:
      'Direito ao apagamento dos dados privados cadastrais e encerramento da conta (Art. 18, VI LGPD / Art. 17 RGPD).',
  },
  {
    id: 'lgpd-legal',
    label: 'Política de Privacidade, Termos (Marco Civil) e Preferências',
    description:
      'Informações legais obrigatórias, transparência sobre armazenamento essencial e canal oficial de suporte.',
  },
  {
    id: 'wayback-guard',
    label:
      'Blindagem anti-rastreamento, Wayback Machine, Wikimedia/MediaWiki, redes sociais e comunicação pessoal',
    description:
      'Camadas ativas no servidor e no cliente antes das extensões: bloqueio de faixas IPv4/IPv6 da Wikimedia Foundation (AS14907/AS43821) e do Internet Archive / Wayback Machine (AS7941), cabeçalhos Memento/CDX e X-Robots-Tag explícitos, sondas e cabeçalhos do MediaWiki (/w/api.php, RESTBase, Parsoid, Toolforge, X-Wikimedia-Debug), mecanismos de comunicação pessoal (WhatsApp, Telegram, Discord, Slack, Signal, Messenger, Teams, Skype, Zoom, Webmail, WebViews In-App e esquemas mailto:/tel:/whatsapp:/tg:), redes sociais (Reddit, Quora, Meta, X, LinkedIn, TikTok), arquivadores (Wayback Machine, pywb, Browsertrix, archive.today, CCBot, GPTBot), limpeza de parâmetros de rastreio, firewall em fetch/XMLHttpRequest/sendBeacon e neutralização de links restritos com "Dont\' play fool Chronus. Denied acess.".',
  },
];

export function WikiExtensionsPanel({
  user,
  userRole,
  extensionsConfig,
  onNotify,
  onError,
}: WikiExtensionsPanelProps) {
  const unified = useUnifiedBrowser();
  const sectionPrefix = '/administracao/extensoes';

  const [draft, setDraft] = useState<Record<WikiExtensionKey, boolean>>({
    categories: extensionsConfig.categories,
    newPageLink: extensionsConfig.newPageLink,
    randomArticleLink: extensionsConfig.randomArticleLink,
    recentArticlesLink: extensionsConfig.recentArticlesLink,
    userPageLink: extensionsConfig.userPageLink,
    sidebarCategoriesList: extensionsConfig.sidebarCategoriesList,
    sidebarPagesList: extensionsConfig.sidebarPagesList,
    sidebarLanguagesList: extensionsConfig.sidebarLanguagesList,
    navigationMenu: extensionsConfig.navigationMenu,
    searchBox: extensionsConfig.searchBox,
    templates: extensionsConfig.templates,
    botVerification: extensionsConfig.botVerification,
    themes: extensionsConfig.themes,
  });
  const [defaultTheme, setDefaultTheme] = useState<WikiThemeId>(
    normalizeWikiThemeId(extensionsConfig.defaultTheme)
  );
  const [saving, setSaving] = useState(false);

  const [historyStack, setHistoryStack] = useState<string[]>([
    EXTENSIONS_FOLDER_PATH,
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const currentPath = historyStack[historyIndex] ?? EXTENSIONS_FOLDER_PATH;
  const fullDisplayPath = `${sectionPrefix}${currentPath === '/' ? '' : currentPath}`;

  const [selectedItemId, setSelectedItemId] = useState<string | null>(
    `ext-${WIKI_EXTENSION_METADATA[0].key}`
  );
  const [viewLayout, setViewLayout] = useState<ViewLayout>('details');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingAddress, setEditingAddress] = useState(false);
  const [addressDraft, setAddressDraft] = useState(
    `${sectionPrefix}${EXTENSIONS_FOLDER_PATH}`
  );

  useEffect(() => {
    const pendingSub = unified.consumePendingSubPath('admin', 'extensions');
    if (pendingSub !== null) {
      const normalized = normalizeExtensionExplorerPath(pendingSub);
      setHistoryStack([normalized]);
      setHistoryIndex(0);
    }
  }, [unified]);

  const [expandedSystem, setExpandedSystem] = useState(true);
  const [expandedExtensionsParent, setExpandedExtensionsParent] =
    useState(true);

  const [editingAppSource, setEditingAppSource] = useState(false);
  const [appSourceDraft, setAppSourceDraft] = useState('');
  const [appSourceError, setAppSourceError] = useState<string | null>(null);
  const [appliedFlash, setAppliedFlash] = useState(false);

  useEffect(() => {
    setDraft({
      categories: extensionsConfig.categories,
      newPageLink: extensionsConfig.newPageLink,
      randomArticleLink: extensionsConfig.randomArticleLink,
      recentArticlesLink: extensionsConfig.recentArticlesLink,
      userPageLink: extensionsConfig.userPageLink,
      sidebarCategoriesList: extensionsConfig.sidebarCategoriesList,
      sidebarPagesList: extensionsConfig.sidebarPagesList,
      sidebarLanguagesList: extensionsConfig.sidebarLanguagesList,
      navigationMenu: extensionsConfig.navigationMenu,
      searchBox: extensionsConfig.searchBox,
      templates: extensionsConfig.templates,
      botVerification: extensionsConfig.botVerification,
      themes: extensionsConfig.themes,
    });
    setDefaultTheme(normalizeWikiThemeId(extensionsConfig.defaultTheme));
  }, [extensionsConfig]);

  useEffect(() => {
    setAddressDraft(fullDisplayPath);
    setEditingAppSource(false);
    setAppSourceError(null);
    if (currentPath === EXTENSIONS_FOLDER_PATH) {
      setSelectedItemId((prev) =>
        prev && prev.startsWith('ext-')
          ? prev
          : `ext-${WIKI_EXTENSION_METADATA[0].key}`
      );
    } else {
      setSelectedItemId(null);
    }
  }, [fullDisplayPath, currentPath]);

  const listing = useMemo(
    () => listExtensionExplorerFolder(currentPath, draft, defaultTheme),
    [currentPath, draft, defaultTheme]
  );

  const displayedItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = listing.items.filter((item) => {
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.classification.typeLabel.toLowerCase().includes(q) ||
        (item.meta?.description ?? '').toLowerCase().includes(q)
      );
    });

    const sorted = [...filtered].sort((a, b) => {
      if (a.kind !== b.kind) {
        return a.kind === 'folder' ? -1 : 1;
      }
      let cmp = 0;
      switch (sortField) {
        case 'name':
          cmp = a.name.localeCompare(b.name, 'pt-BR');
          break;
        case 'type':
          cmp = a.classification.typeLabel.localeCompare(
            b.classification.typeLabel,
            'pt-BR'
          );
          break;
        case 'status': {
          const sa = a.kind === 'folder' ? '' : a.enabled ? 'ativa' : 'desativada';
          const sb = b.kind === 'folder' ? '' : b.enabled ? 'ativa' : 'desativada';
          cmp = sa.localeCompare(sb, 'pt-BR');
          break;
        }
        case 'size':
          cmp = a.sizeBytes - b.sizeBytes;
          break;
      }
      return sortAsc ? cmp : -cmp;
    });

    return sorted;
  }, [listing.items, searchQuery, sortField, sortAsc]);

  const selectedItem = useMemo<ExtensionFsItem | null>(() => {
    if (!selectedItemId) return null;
    return (
      listing.items.find((item) => item.id === selectedItemId) ??
      displayedItems.find((item) => item.id === selectedItemId) ??
      null
    );
  }, [listing.items, displayedItems, selectedItemId]);

  const activeCount = WIKI_EXTENSION_METADATA.filter(
    (item) => draft[item.key]
  ).length;
  const folderCount = displayedItems.filter((i) => i.kind === 'folder').length;
  const editableAppCount = displayedItems.filter(
    (i) => i.kind === 'editable-app'
  ).length;

  const navigateToPath = (rawTarget: string) => {
    const next = normalizeExtensionExplorerPath(rawTarget);
    if (next === currentPath) return;
    setHistoryStack((prev) => [...prev.slice(0, historyIndex + 1), next]);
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
    navigateToPath(getExtensionParentPath(currentPath));
  };

  const handleAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setEditingAddress(false);
    if (unified.navigateUnifiedPath(addressDraft)) return;
    navigateToPath(stripSectionPrefix(addressDraft, sectionPrefix));
  };

  const handleToggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const handleToggleExtension = (key: WikiExtensionKey) => {
    setDraft((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleEnableAll = () => {
    setDraft({
      categories: true,
      newPageLink: true,
      randomArticleLink: true,
      recentArticlesLink: true,
      userPageLink: true,
      sidebarCategoriesList: true,
      sidebarPagesList: true,
      sidebarLanguagesList: true,
      navigationMenu: true,
      searchBox: true,
      templates: true,
      botVerification: true,
      themes: true,
    });
  };

  const openAppSourceEditor = (item: ExtensionFsItem) => {
    if (!item.meta) return;
    setAppSourceError(null);
    setAppSourceDraft(
      buildExtensionConfigSource(
        item.meta,
        Boolean(draft[item.meta.key]),
        defaultTheme
      )
    );
    setEditingAppSource(true);
  };

  const handleApplyAppSource = () => {
    if (!selectedItem?.meta) return;
    try {
      const parsed = JSON.parse(appSourceDraft) as Record<string, unknown>;
      if (typeof parsed !== 'object' || !parsed || Array.isArray(parsed)) {
        throw new Error(
          'O arquivo de aplicação editável deve conter um objeto JSON válido.'
        );
      }
      if (typeof parsed.ativa === 'boolean') {
        setDraft((prev) => ({
          ...prev,
          [selectedItem.meta!.key]: parsed.ativa as boolean,
        }));
      }
      if (
        selectedItem.meta.key === 'themes' &&
        typeof parsed.defaultTheme === 'string'
      ) {
        setDefaultTheme(normalizeWikiThemeId(parsed.defaultTheme));
      }
      setAppSourceError(null);
      setEditingAppSource(false);
      setAppliedFlash(true);
      window.setTimeout(() => setAppliedFlash(false), 1800);
    } catch (err) {
      setAppSourceError(
        err instanceof Error
          ? err.message
          : 'Erro de sintaxe ao interpretar a configuração da aplicação.'
      );
    }
  };

  const handleSave = async () => {
    onError('');
    setSaving(true);
    try {
      await saveWikiExtensions(user, userRole, draft, defaultTheme);
      onNotify(
        'Extensões do MinimoWiki atualizadas. Todos os usuários e visitantes passam a visualizar o tema e os arquivos de aplicação configurados.'
      );
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar as configurações de extensões.'
      );
    } finally {
      setSaving(false);
    }
  };

  const pathSegments = useMemo(() => {
    if (currentPath === '/') return [];
    const parts = currentPath.split('/').filter(Boolean);
    const out: { label: string; path: string }[] = [];
    for (let i = 0; i < parts.length; i += 1) {
      out.push({
        label: parts[i],
        path: `/${parts.slice(0, i + 1).join('/')}`,
      });
    }
    return out;
  }, [currentPath]);

  const sortIndicator = (field: SortField) => {
    if (sortField !== field) return null;
    return sortAsc ? ' ▲' : ' ▼';
  };

  return (
    <div className="space-y-8">
      <div className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] px-4 py-3 text-xs text-[var(--wiki-text)] space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold">
            Gerenciador de Arquivos do Sistema — Extensões ({activeCount}/
            {WIKI_EXTENSION_METADATA.length} ativas)
          </p>
          <span className="font-mono text-[11px] text-[var(--wiki-text-muted)]">
            {EXTENSIONS_FOLDER_PATH}
          </span>
        </div>
        <p className="text-[var(--wiki-text-muted)] leading-relaxed">
          Estrutura hierárquica em sistema de arquivos: a pasta{' '}
          <strong className="text-[var(--wiki-text)]">sistema</strong> contém{' '}
          <strong className="text-[var(--wiki-text)]">extensões</strong>, que
          abriga a pasta das extensões (
          <code className="font-mono text-[11px]">
            /sistema/extensões/extensões
          </code>
          ), onde todas as extensões são classificadas como{' '}
          <strong className="text-[var(--wiki-text)]">
            Arquivo de aplicação editável
          </strong>
          .
        </p>
        {extensionsConfig.updatedByName && (
          <p className="text-[var(--wiki-text-muted)] pt-0.5 tabular-nums">
            Última alteração por{' '}
            <strong>{extensionsConfig.updatedByName}</strong>
            {extensionsConfig.updatedAt
              ? ` em ${extensionsConfig.updatedAt.toDate().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}`
              : ''}
            .
          </p>
        )}
      </div>

      {/* OS-Style File Explorer Window */}
      <div className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] shadow-sm overflow-hidden">
        {/* Top OS Toolbar & Address Bar */}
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

          {/* Clickable OS Breadcrumb / Path Bar */}
          <div className="flex-1 min-w-[220px]">
            {editingAddress ? (
              <form onSubmit={handleAddressSubmit} className="flex gap-1">
                <input
                  type="text"
                  value={addressDraft}
                  onChange={(e) => setAddressDraft(e.target.value)}
                  onBlur={() => setEditingAddress(false)}
                  autoFocus
                  aria-label="Caminho do sistema"
                  className="w-full border border-[var(--wiki-accent)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs font-mono text-[var(--wiki-text)] focus:outline-none"
                />
              </form>
            ) : (
              <div className="flex items-center justify-between border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs">
                <div className="flex items-center gap-1 flex-wrap overflow-hidden">
                  <WikiUnifiedBreadcrumbPrefix
                    sectionSlug="administracao"
                    adminSubSlug="extensoes"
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

          {/* Search & Layout View Switcher */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--wiki-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filtrar pasta atual..."
                aria-label="Filtrar extensões na pasta atual"
                className="w-44 border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] pl-8 pr-2.5 py-1 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
              />
            </div>

            <div className="flex border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)]">
              <button
                type="button"
                onClick={() => setViewLayout('details')}
                title="Exibir em lista com detalhes"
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
                title="Exibir ícones grandes"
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

        {/* Sub-Toolbar Actions */}
        <div className="border-b border-[var(--wiki-border)] bg-[var(--wiki-surface)] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[var(--wiki-text-muted)]">
              {listing.description}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleEnableAll}
              className="px-2.5 py-1 text-xs border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer whitespace-nowrap"
            >
              Ativar todas
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="px-3 py-1 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {saving ? 'Salvando extensões...' : 'Salvar extensões'}
            </button>
          </div>
        </div>

        {/* 3-Pane Explorer Workspace: Tree Sidebar + File Pane + Application Editor/Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-[235px_minmax(0,1fr)_360px] min-h-[470px]">
          {/* Left Tree Pane */}
          <aside className="border-b lg:border-b-0 lg:border-r border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-2.5 text-xs space-y-1 overflow-y-auto max-h-[580px]">
            <WikiUnifiedTreeWrapper
              activeSection="admin"
              activeAdminTab="extensions"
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
              <span className="truncate">Sistema de Arquivos</span>
            </button>

            <div className="pl-2 space-y-0.5">
              {/* Pasta principal: sistema */}
              <div>
                <div className="flex items-center">
                  <button
                    type="button"
                    onClick={() => setExpandedSystem((p) => !p)}
                    aria-label="Expandir pasta sistema"
                    className="p-0.5 text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] cursor-pointer"
                  >
                    {expandedSystem ? (
                      <ChevronDown className="w-3 h-3" />
                    ) : (
                      <ChevronRight className="w-3 h-3" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateToPath(SYSTEM_MAIN_PATH)}
                    className={`flex-1 flex items-center gap-1.5 px-1.5 py-1 text-left font-mono truncate cursor-pointer ${
                      currentPath === SYSTEM_MAIN_PATH
                        ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                        : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                    }`}
                  >
                    <Folder className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">sistema</span>
                  </button>
                </div>

                {expandedSystem && (
                  <div className="pl-4 space-y-0.5">
                    {/* Pasta de extensões */}
                    <div className="flex items-center">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedExtensionsParent((p) => !p)
                        }
                        aria-label="Expandir pasta extensões"
                        className="p-0.5 text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] cursor-pointer"
                      >
                        {expandedExtensionsParent ? (
                          <ChevronDown className="w-3 h-3" />
                        ) : (
                          <ChevronRight className="w-3 h-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateToPath(EXTENSIONS_PARENT_PATH)}
                        className={`flex-1 flex items-center gap-1.5 px-1.5 py-1 text-left font-mono truncate cursor-pointer ${
                          currentPath === EXTENSIONS_PARENT_PATH
                            ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                            : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                        }`}
                      >
                        <Folder className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">extensões</span>
                      </button>
                    </div>

                    {expandedExtensionsParent && (
                      <div className="pl-5 space-y-0.5">
                        {/* Pasta das extensões */}
                        <button
                          type="button"
                          onClick={() => navigateToPath(EXTENSIONS_FOLDER_PATH)}
                          className={`w-full flex items-center gap-1.5 px-1.5 py-1 text-left font-mono truncate cursor-pointer ${
                            currentPath === EXTENSIONS_FOLDER_PATH
                              ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                              : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                          }`}
                        >
                          <FolderOpen className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">extensões</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="pt-3 mt-3 border-t border-[var(--wiki-border)] space-y-1 text-[11px] text-[var(--wiki-text-muted)] px-1">
              <p className="font-semibold text-[var(--wiki-text)]">
                Classificação
              </p>
              <p>Pastas: sistema → extensões → extensões</p>
              <p>Extensões: Arquivo de aplicação editável</p>
            </div>
            </WikiUnifiedTreeWrapper>
          </aside>

          {/* Center File List / Icons Grid */}
          <div className="border-b lg:border-b-0 lg:border-r border-[var(--wiki-border)] overflow-auto max-h-[580px]">
            {displayedItems.length === 0 ? (
              <div className="p-8 text-center text-xs text-[var(--wiki-text-muted)]">
                Nenhum item corresponde ao filtro nesta pasta.
              </div>
            ) : viewLayout === 'details' ? (
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border-strong)] text-[11px] font-semibold text-[var(--wiki-text-muted)] z-10">
                  <tr>
                    <th className="py-2 px-3">
                      <button
                        type="button"
                        onClick={() => handleToggleSort('name')}
                        className="hover:text-[var(--wiki-text)] cursor-pointer"
                      >
                        Nome{sortIndicator('name')}
                      </button>
                    </th>
                    <th className="py-2 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleToggleSort('type')}
                        className="hover:text-[var(--wiki-text)] cursor-pointer"
                      >
                        Tipo{sortIndicator('type')}
                      </button>
                    </th>
                    <th className="py-2 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleToggleSort('status')}
                        className="hover:text-[var(--wiki-text)] cursor-pointer"
                      >
                        Estado{sortIndicator('status')}
                      </button>
                    </th>
                    <th className="py-2 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleToggleSort('size')}
                        className="hover:text-[var(--wiki-text)] cursor-pointer"
                      >
                        Tamanho{sortIndicator('size')}
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--wiki-border)]">
                  {displayedItems.map((item) => {
                    const isSelected = selectedItem?.id === item.id;
                    return (
                      <tr
                        key={item.id}
                        onClick={() => {
                          setSelectedItemId(item.id);
                          setEditingAppSource(false);
                          setAppSourceError(null);
                        }}
                        onDoubleClick={() => {
                          if (item.kind === 'folder') {
                            navigateToPath(item.path);
                          } else if (item.extensionKey) {
                            handleToggleExtension(item.extensionKey);
                          }
                        }}
                        className={`cursor-pointer select-none ${
                          isSelected
                            ? 'bg-[var(--wiki-surface-alt)] outline outline-1 -outline-offset-1 outline-[var(--wiki-accent)]'
                            : 'hover:bg-[var(--wiki-surface-alt)]'
                        }`}
                      >
                        <td className="py-2 px-3">
                          <div className="flex items-center gap-2 min-w-0">
                            {item.kind === 'folder' ? (
                              <Folder className="w-4 h-4 text-[var(--wiki-accent)] shrink-0" />
                            ) : (
                              <AppWindow className="w-4 h-4 text-[var(--wiki-text)] shrink-0" />
                            )}
                            <div className="min-w-0">
                              <div className="font-mono text-[var(--wiki-text)] font-medium truncate">
                                {item.name}
                              </div>
                              <div className="text-[11px] text-[var(--wiki-text-muted)] truncate max-w-[260px]">
                                {item.subtitle}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap text-[var(--wiki-text-muted)]">
                          {item.classification.typeLabel}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          {item.kind === 'folder' ? (
                            <span className="text-[var(--wiki-text-muted)]">
                              Diretório
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedItemId(item.id);
                                if (item.extensionKey) {
                                  handleToggleExtension(item.extensionKey);
                                }
                              }}
                              className={`text-xs font-medium hover:underline cursor-pointer ${
                                item.enabled
                                  ? 'text-[var(--wiki-success-text)]'
                                  : 'text-[var(--wiki-red-link)]'
                              }`}
                            >
                              {item.enabled ? 'Ativa' : 'Desativada'}
                            </button>
                          )}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums whitespace-nowrap text-[var(--wiki-text-muted)]">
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
              <div className="p-3 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {displayedItems.map((item) => {
                  const isSelected = selectedItem?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedItemId(item.id);
                        setEditingAppSource(false);
                        setAppSourceError(null);
                      }}
                      onDoubleClick={() => {
                        if (item.kind === 'folder') {
                          navigateToPath(item.path);
                        } else if (item.extensionKey) {
                          handleToggleExtension(item.extensionKey);
                        }
                      }}
                      className={`p-3 border text-left flex flex-col gap-1.5 cursor-pointer transition-colors ${
                        isSelected
                          ? 'border-[var(--wiki-accent)] bg-[var(--wiki-surface-alt)]'
                          : 'border-[var(--wiki-border)] bg-[var(--wiki-surface)] hover:bg-[var(--wiki-surface-alt)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        {item.kind === 'folder' ? (
                          <Folder className="w-6 h-6 text-[var(--wiki-accent)]" />
                        ) : (
                          <AppWindow className="w-6 h-6 text-[var(--wiki-text)]" />
                        )}
                        <span className="text-[10px] text-[var(--wiki-text-muted)] font-mono">
                          {item.kind === 'folder'
                            ? 'DIR'
                            : item.enabled
                              ? 'ATIVA'
                              : 'INATIVA'}
                        </span>
                      </div>
                      <span className="font-mono text-xs font-medium text-[var(--wiki-text)] truncate">
                        {item.name}
                      </span>
                      <span className="text-[11px] text-[var(--wiki-text-muted)] truncate">
                        {item.subtitle}
                      </span>
                      <span className="text-[10px] text-[var(--wiki-accent)] truncate">
                        {item.classification.typeLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Pane: Application Inspector & Editable Config */}
          <aside className="bg-[var(--wiki-surface-alt)] p-3.5 flex flex-col justify-between gap-3 max-h-[580px] overflow-y-auto">
            {!selectedItem ? (
              <div className="space-y-3 text-xs text-[var(--wiki-text-muted)] my-auto py-8">
                <p className="font-medium text-[var(--wiki-text)]">
                  Pasta selecionada: {listing.folderName}
                </p>
                <p>Caminho: {listing.path}</p>
                <p>
                  Dê um duplo clique em uma pasta para abri-la até{' '}
                  <code className="font-mono">/sistema/extensões/extensões</code>{' '}
                  ou selecione uma extensão para editar.
                </p>
              </div>
            ) : selectedItem.kind === 'folder' ? (
              <div className="space-y-4 text-xs">
                <div className="flex items-start gap-2.5 border-b border-[var(--wiki-border)] pb-3">
                  <Folder className="w-6 h-6 text-[var(--wiki-accent)] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <h3 className="font-mono text-sm font-semibold text-[var(--wiki-text)] break-words">
                      {selectedItem.name}
                    </h3>
                    <p className="text-[var(--wiki-text-muted)] mt-0.5">
                      Tipo: {selectedItem.classification.typeLabel} (
                      {selectedItem.classification.mimeType})
                    </p>
                  </div>
                </div>
                <dl className="space-y-1.5 text-[11px]">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--wiki-text-muted)]">Caminho</dt>
                    <dd className="font-mono text-[var(--wiki-text)] truncate">
                      {selectedItem.path}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--wiki-text-muted)]">Descrição</dt>
                    <dd className="text-right text-[var(--wiki-text)]">
                      {selectedItem.subtitle}
                    </dd>
                  </div>
                </dl>
                <button
                  type="button"
                  onClick={() => navigateToPath(selectedItem.path)}
                  className="px-3 py-1.5 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] cursor-pointer"
                >
                  Abrir pasta
                </button>
              </div>
            ) : (
              <div className="space-y-3.5 text-xs">
                <div className="flex items-start justify-between gap-2 border-b border-[var(--wiki-border)] pb-2.5">
                  <div className="flex items-start gap-2 min-w-0">
                    <AppWindow className="w-5 h-5 text-[var(--wiki-text)] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <h3 className="font-mono text-sm font-semibold text-[var(--wiki-text)] break-words">
                        {selectedItem.name}
                      </h3>
                      <p className="text-[11px] text-[var(--wiki-accent)]">
                        {selectedItem.classification.typeLabel}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (editingAppSource) {
                        setEditingAppSource(false);
                        setAppSourceError(null);
                      } else {
                        openAppSourceEditor(selectedItem);
                      }
                    }}
                    className="px-2 py-1 text-[11px] border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] shrink-0 cursor-pointer"
                  >
                    {editingAppSource ? 'Editor visual' : 'Editar código'}
                  </button>
                </div>

                <dl className="grid grid-cols-[90px_minmax(0,1fr)] gap-y-1 text-[11px]">
                  <dt className="text-[var(--wiki-text-muted)]">Extensão</dt>
                  <dd className="text-[var(--wiki-text)] font-medium">
                    {selectedItem.subtitle}
                  </dd>
                  <dt className="text-[var(--wiki-text-muted)]">Caminho</dt>
                  <dd className="font-mono text-[var(--wiki-text)] truncate">
                    {selectedItem.path}
                  </dd>
                  <dt className="text-[var(--wiki-text-muted)]">MIME</dt>
                  <dd className="font-mono text-[var(--wiki-text-muted)]">
                    {selectedItem.classification.mimeType}
                  </dd>
                </dl>

                {editingAppSource ? (
                  <div className="space-y-2">
                    <label
                      htmlFor="ext-app-source-editor"
                      className="block text-[11px] font-semibold text-[var(--wiki-text-muted)]"
                    >
                      Definição editável da aplicação ({selectedItem.name})
                    </label>
                    <textarea
                      id="ext-app-source-editor"
                      value={appSourceDraft}
                      onChange={(e) => setAppSourceDraft(e.target.value)}
                      rows={9}
                      spellCheck={false}
                      className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] p-2.5 font-mono text-[11px] leading-relaxed text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                    />
                    {appSourceError && (
                      <p className="text-[11px] text-[var(--wiki-red-link)]">
                        {appSourceError}
                      </p>
                    )}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleApplyAppSource}
                        className="px-3 py-1.5 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] cursor-pointer"
                      >
                        Aplicar alteração
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAppSource(false);
                          setAppSourceError(null);
                        }}
                        className="px-3 py-1.5 text-xs border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 border-t border-[var(--wiki-border)] pt-3">
                    <p className="text-xs text-[var(--wiki-text)] leading-relaxed">
                      {selectedItem.meta?.description}
                    </p>
                    {selectedItem.meta?.note && (
                      <p className="text-[11px] text-[var(--wiki-accent)] leading-relaxed">
                        {selectedItem.meta.note}
                      </p>
                    )}

                    {selectedItem.extensionKey && (
                      <label className="flex items-center justify-between gap-3 border border-[var(--wiki-border)] bg-[var(--wiki-surface)] px-3 py-2.5 cursor-pointer">
                        <div>
                          <div className="text-xs font-medium text-[var(--wiki-text)]">
                            Estado de execução
                          </div>
                          <div
                            className={`text-[11px] font-medium ${
                              draft[selectedItem.extensionKey]
                                ? 'text-[var(--wiki-success-text)]'
                                : 'text-[var(--wiki-red-link)]'
                            }`}
                          >
                            {draft[selectedItem.extensionKey]
                              ? 'Ativa no carregamento do site'
                              : 'Desativada'}
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={draft[selectedItem.extensionKey]}
                          onChange={() =>
                            handleToggleExtension(selectedItem.extensionKey!)
                          }
                          className="h-4 w-4 accent-[var(--wiki-accent)] cursor-pointer"
                        />
                      </label>
                    )}

                    {selectedItem.extensionKey === 'themes' && (
                      <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-3 space-y-1.5">
                        <label
                          htmlFor="ext-inspector-theme"
                          className="block text-[11px] font-semibold text-[var(--wiki-text)]"
                        >
                          Tema global configurado em temas.app
                        </label>
                        <select
                          id="ext-inspector-theme"
                          value={defaultTheme}
                          disabled={!draft.themes}
                          onChange={(e) =>
                            setDefaultTheme(normalizeWikiThemeId(e.target.value))
                          }
                          className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] px-2.5 py-1.5 text-xs disabled:opacity-50 focus:outline-none focus:border-[var(--wiki-accent)]"
                        >
                          <optgroup label="Editoriais">
                            {EDITORIAL_THEME_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </optgroup>
                          <optgroup label="Windows Clássico">
                            {WINDOWS_THEME_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </optgroup>
                          <optgroup label="Jogos & Universos">
                            {GAME_THEME_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </optgroup>
                        </select>
                      </div>
                    )}

                    {appliedFlash && (
                      <p className="text-[11px] text-[var(--wiki-success-text)] flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" />
                        Alteração aplicada ao rascunho. Clique em "Salvar extensões" para publicar.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="border-t border-[var(--wiki-border)] pt-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="ext-default-theme"
                  className="text-[11px] font-semibold text-[var(--wiki-text-muted)]"
                >
                  Tema global rápido:
                </label>
                <select
                  id="ext-default-theme"
                  value={defaultTheme}
                  disabled={!draft.themes}
                  onChange={(e) =>
                    setDefaultTheme(normalizeWikiThemeId(e.target.value))
                  }
                  className="max-w-[195px] border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] px-2 py-1 text-[11px] disabled:opacity-50 focus:outline-none focus:border-[var(--wiki-accent)]"
                >
                  <optgroup label="Editoriais">
                    {EDITORIAL_THEME_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Windows Clássico">
                    {WINDOWS_THEME_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Jogos & Universos">
                    {GAME_THEME_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>
            </div>
          </aside>
        </div>

        {/* Bottom OS Status Bar */}
        <div className="border-t border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] px-3 py-1.5 text-[11px] text-[var(--wiki-text-muted)] flex flex-wrap items-center justify-between gap-2 tabular-nums">
          <span>
            {displayedItems.length} item(ns) neste diretório · {folderCount}{' '}
            Pasta(s) · {editableAppCount} Arquivo(s) de aplicação editável
          </span>
          <span>
            {selectedItem
              ? `Selecionado: ${selectedItem.name} (${selectedItem.classification.typeLabel})`
              : `Caminho atual: ${fullDisplayPath}`}
          </span>
        </div>
      </div>

      <section className="space-y-3">
        <div className="border-b border-[var(--wiki-border)] pb-1">
          <h2 className="font-serif text-[1.35rem] font-normal text-[var(--wiki-text)]">
            Recursos obrigatórios de privacidade e LGPD (não desativáveis)
          </h2>
          <p className="text-xs text-[var(--wiki-text-muted)] mt-0.5">
            Em conformidade com a LGPD, o Marco Civil da Internet e o RGPD europeu, os recursos abaixo permanecem permanentemente ativos para todos os usuários.
          </p>
        </div>

        <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] divide-y divide-[var(--wiki-border)]">
          {NON_DISABLEABLE_LGPD_ITEMS.map((item) => (
            <div
              key={item.id}
              className="flex items-start justify-between gap-4 px-4 py-3.5"
            >
              <div className="space-y-1 max-w-2xl">
                <div className="flex items-center gap-2">
                  <Lock
                    className="w-3.5 h-3.5 text-[var(--wiki-text-muted)] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="text-sm font-medium text-[var(--wiki-text)]">
                    {item.label}
                  </span>
                  <span className="text-xs text-[var(--wiki-success-text)] font-medium">
                    Sempre ativa
                  </span>
                </div>
                <p className="text-xs text-[var(--wiki-text-muted)] leading-relaxed">
                  {item.description}
                </p>
              </div>
              <input
                type="checkbox"
                checked
                disabled
                aria-label={`${item.label} (obrigatório pela LGPD)`}
                className="mt-1 h-4 w-4 accent-[var(--wiki-accent)] shrink-0 opacity-60 cursor-not-allowed"
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
