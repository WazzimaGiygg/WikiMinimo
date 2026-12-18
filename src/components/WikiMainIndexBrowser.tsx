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
  Pencil,
  Search,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  useUnifiedBrowser,
  WikiUnifiedBreadcrumbPrefix,
  WikiUnifiedTreeWrapper,
} from '../context/WikiUnifiedBrowserContext';
import type { TranslationMessages } from '../lib/i18n';
import { formatBytesCompact } from '../lib/wikiDatabaseBrowser';
import { stripSectionPrefix } from '../lib/wikiRootNavigation';
import {
  getMainIndexCategoryBuckets,
  getMainIndexLanguageBuckets,
  getMainIndexParentPath,
  INDEX_ALL_PATH,
  INDEX_CATEGORIES_PATH,
  INDEX_LANGUAGES_PATH,
  INDEX_PROTECTED_PATH,
  listMainIndexExplorerFolder,
  normalizeMainIndexExplorerPath,
  type MainIndexFsItem,
} from '../lib/wikiMainIndexBrowser';
import type { WikiPage } from '../types/wiki';

type ViewLayout = 'details' | 'icons';
type SortField = 'name' | 'type' | 'status' | 'date' | 'size';

interface WikiMainIndexBrowserProps {
  pages: WikiPage[];
  categoriesEnabled: boolean;
  urlLang: string;
  hasExplicitUrlLang: boolean;
  locale: string;
  msg: TranslationMessages;
  extractExcerpt: (content: string) => string;
  onNavigateSlug: (slug: string) => void;
  onOpenCategory?: (categoryName: string) => void;
}

export function WikiMainIndexBrowser({
  pages,
  categoriesEnabled,
  urlLang,
  hasExplicitUrlLang,
  locale,
  msg,
  extractExcerpt,
  onNavigateSlug,
  onOpenCategory,
}: WikiMainIndexBrowserProps) {
  const unified = useUnifiedBrowser();
  const sectionPrefix = '/pagina-principal';

  const [historyStack, setHistoryStack] = useState<string[]>([INDEX_ALL_PATH]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const currentPath = normalizeMainIndexExplorerPath(
    historyStack[historyIndex] ?? INDEX_ALL_PATH
  );
  const fullDisplayPath = `${sectionPrefix}${currentPath === '/' ? '' : currentPath}`;

  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [viewLayout, setViewLayout] = useState<ViewLayout>('details');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingAddress, setEditingAddress] = useState(false);
  const [addressDraft, setAddressDraft] = useState(
    `${sectionPrefix}${INDEX_ALL_PATH}`
  );
  const [expandedCatTree, setExpandedCatTree] = useState(false);
  const [expandedLangTree, setExpandedLangTree] = useState(false);

  useEffect(() => {
    const pendingSub = unified.consumePendingSubPath('home');
    if (pendingSub !== null) {
      const normalized = normalizeMainIndexExplorerPath(pendingSub);
      setHistoryStack([normalized]);
      setHistoryIndex(0);
      setSelectedItemId(null);
    }
  }, [unified]);

  const lockedCount = useMemo(
    () => pages.filter((p) => p.isLocked).length,
    [pages]
  );
  const categoryBuckets = useMemo(
    () => (categoriesEnabled ? getMainIndexCategoryBuckets(pages) : []),
    [categoriesEnabled, pages]
  );
  const langBuckets = useMemo(
    () => getMainIndexLanguageBuckets(pages),
    [pages]
  );

  const listing = useMemo(
    () =>
      listMainIndexExplorerFolder(currentPath, {
        pages,
        categoriesEnabled,
        locale,
        msg,
        extractExcerpt,
      }),
    [currentPath, pages, categoriesEnabled, locale, msg, extractExcerpt]
  );

  const displayedItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = listing.items.filter((item) => {
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.displayName.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.excerpt.toLowerCase().includes(q) ||
        item.statusLabel.toLowerCase().includes(q) ||
        item.classification.typeLabel.toLowerCase().includes(q)
      );
    });

    if (currentPath === '/') {
      return filtered;
    }

    return [...filtered].sort((a, b) => {
      if (a.kind !== b.kind) {
        if (a.kind === 'folder') return -1;
        if (b.kind === 'folder') return 1;
      }
      let cmp = 0;
      if (sortField === 'name') {
        cmp = a.displayName.localeCompare(b.displayName, locale);
      } else if (sortField === 'type') {
        cmp = a.classification.typeLabel.localeCompare(
          b.classification.typeLabel,
          locale
        );
      } else if (sortField === 'status') {
        cmp = a.statusLabel.localeCompare(b.statusLabel, locale);
      } else if (sortField === 'date') {
        cmp = a.updatedAtMs - b.updatedAtMs;
      } else if (sortField === 'size') {
        cmp = a.sizeBytes - b.sizeBytes;
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [listing.items, searchQuery, sortField, sortAsc, currentPath, locale]);

  useEffect(() => {
    setAddressDraft(fullDisplayPath);
    setSelectedItemId((prev) => {
      if (prev && displayedItems.some((item) => item.id === prev)) {
        return prev;
      }
      return displayedItems[0]?.id ?? null;
    });
  }, [fullDisplayPath, displayedItems]);

  const selectedItem = useMemo(
    () =>
      displayedItems.find((item) => item.id === selectedItemId) ??
      listing.items.find((item) => item.id === selectedItemId) ??
      null,
    [displayedItems, listing.items, selectedItemId]
  );

  const navigateToPath = (rawTarget: string) => {
    const next = normalizeMainIndexExplorerPath(rawTarget);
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
        unified.openRootDirectory();
      }
      return;
    }
    navigateToPath(getMainIndexParentPath(currentPath));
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
      setSortAsc(field === 'date' ? false : true);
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

  const handleOpenItem = (item: MainIndexFsItem) => {
    if (item.kind === 'folder') {
      navigateToPath(item.path);
      return;
    }
    if (item.wikiPage) {
      onNavigateSlug(item.wikiPage.slug);
    }
  };

  const renderItemIcon = (item: MainIndexFsItem, selected: boolean, lg = false) => {
    const cls = `${lg ? 'w-8 h-8 mb-1.5' : 'w-4 h-4 shrink-0'} ${
      selected
        ? 'text-white'
        : item.kind === 'folder'
          ? 'text-[var(--wiki-accent)]'
          : 'text-[var(--wiki-text-muted)]'
    }`;
    if (item.kind === 'folder') return <Folder className={cls} />;
    return <FileText className={cls} />;
  };

  return (
    <section className="space-y-3">
      <div className="border-b border-[var(--wiki-border)] pb-1 flex flex-wrap items-baseline justify-between gap-4">
        <div className="space-y-0.5">
          <h2 className="font-serif text-xl font-normal text-[var(--wiki-text)]">
            {msg.articleIndex}
          </h2>
          <p className="text-xs text-[var(--wiki-text-muted)]">
            {listing.description}
          </p>
        </div>
        {hasExplicitUrlLang && (
          <span className="text-xs text-[var(--wiki-text-muted)] font-mono">
            idioma:{urlLang}
          </span>
        )}
      </div>

      <div className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] shadow-sm overflow-hidden">
        {/* OS Explorer Toolbar */}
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
              <form onSubmit={handleAddressSubmit}>
                <input
                  type="text"
                  value={addressDraft}
                  onChange={(e) => setAddressDraft(e.target.value)}
                  onBlur={() => setEditingAddress(false)}
                  autoFocus
                  aria-label="Caminho no Índice de artigos"
                  className="w-full border border-[var(--wiki-accent)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs font-mono text-[var(--wiki-text)] focus:outline-none"
                />
              </form>
            ) : (
              <div className="flex items-center justify-between border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs">
                <div className="flex items-center gap-1 flex-wrap overflow-hidden">
                  <WikiUnifiedBreadcrumbPrefix
                    sectionSlug="pagina-principal"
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
                aria-label="Filtrar índice de artigos"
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
            Clique para visualizar resumo e detalhes; duplo clique para abrir pasta ou artigo.
          </span>
        </div>

        {/* 3-Pane Explorer Body */}
        <div className="grid grid-cols-1 lg:grid-cols-[235px_minmax(0,1fr)_390px] min-h-[450px]">
          {/* Left Folder Tree */}
          <aside className="border-b lg:border-b-0 lg:border-r border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-2.5 text-xs space-y-1 overflow-y-auto max-h-[580px]">
            <WikiUnifiedTreeWrapper activeSection="home">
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
              <span className="truncate">{msg.articleIndex}</span>
            </button>

            <div className="pl-3 space-y-0.5">
              <button
                type="button"
                onClick={() => navigateToPath(INDEX_ALL_PATH)}
                className={`w-full flex items-center justify-between gap-2 px-2 py-1 text-left cursor-pointer ${
                  currentPath === INDEX_ALL_PATH
                    ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                    : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <Folder className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate font-mono">indice</span>
                </span>
                <span className="text-[11px] font-mono tabular-nums opacity-80">
                  {pages.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigateToPath(INDEX_PROTECTED_PATH)}
                className={`w-full flex items-center justify-between gap-2 px-2 py-1 text-left cursor-pointer ${
                  currentPath === INDEX_PROTECTED_PATH
                    ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                    : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <Folder className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate font-mono">protegidos</span>
                </span>
                <span className="text-[11px] font-mono tabular-nums opacity-80">
                  {lockedCount}
                </span>
              </button>

              {categoriesEnabled && (
                <div>
                  <div className="flex items-center">
                    <button
                      type="button"
                      onClick={() => setExpandedCatTree((p) => !p)}
                      aria-label="Expandir categorias"
                      className="p-0.5 text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] cursor-pointer"
                    >
                      {expandedCatTree ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateToPath(INDEX_CATEGORIES_PATH)}
                      className={`flex-1 flex items-center justify-between gap-2 px-1.5 py-1 text-left cursor-pointer ${
                        currentPath === INDEX_CATEGORIES_PATH
                          ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                          : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <Folder className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate font-mono">por-categoria</span>
                      </span>
                      <span className="text-[11px] font-mono tabular-nums opacity-80">
                        {categoryBuckets.length}
                      </span>
                    </button>
                  </div>

                  {expandedCatTree && categoryBuckets.length > 0 && (
                    <div className="pl-5 space-y-0.5 mt-0.5">
                      {categoryBuckets.map((cat) => {
                        const catPath = `${INDEX_CATEGORIES_PATH}/${cat.slug}`;
                        return (
                          <button
                            key={cat.slug}
                            type="button"
                            onClick={() => navigateToPath(catPath)}
                            className={`w-full flex items-center justify-between gap-2 px-2 py-1 text-left cursor-pointer ${
                              currentPath === catPath
                                ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                                : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                            }`}
                          >
                            <span className="flex items-center gap-1.5 min-w-0">
                              <Folder className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate font-mono">{cat.name}</span>
                            </span>
                            <span className="text-[11px] font-mono tabular-nums opacity-80">
                              {cat.pages.length}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <div>
                <div className="flex items-center">
                  <button
                    type="button"
                    onClick={() => setExpandedLangTree((p) => !p)}
                    aria-label="Expandir idiomas"
                    className="p-0.5 text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] cursor-pointer"
                  >
                    {expandedLangTree ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateToPath(INDEX_LANGUAGES_PATH)}
                    className={`flex-1 flex items-center justify-between gap-2 px-1.5 py-1 text-left cursor-pointer ${
                      currentPath === INDEX_LANGUAGES_PATH
                        ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                        : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Folder className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate font-mono">por-idioma</span>
                    </span>
                    <span className="text-[11px] font-mono tabular-nums opacity-80">
                      {langBuckets.length}
                    </span>
                  </button>
                </div>

                {expandedLangTree && langBuckets.length > 0 && (
                  <div className="pl-5 space-y-0.5 mt-0.5">
                    {langBuckets.map((b) => {
                      const langPath = `${INDEX_LANGUAGES_PATH}/${b.lang}`;
                      return (
                        <button
                          key={b.lang}
                          type="button"
                          onClick={() => navigateToPath(langPath)}
                          className={`w-full flex items-center justify-between gap-2 px-2 py-1 text-left cursor-pointer ${
                            currentPath === langPath
                              ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                              : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                          }`}
                        >
                          <span className="flex items-center gap-1.5 min-w-0">
                            <Folder className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate font-mono">{b.lang}</span>
                          </span>
                          <span className="text-[11px] font-mono tabular-nums opacity-80">
                            {b.pages.length}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
            </WikiUnifiedTreeWrapper>
          </aside>

          {/* Center File / Folder List */}
          <div className="border-b lg:border-b-0 lg:border-r border-[var(--wiki-border)] bg-[var(--wiki-surface)] overflow-auto max-h-[580px]">
            {displayedItems.length === 0 ? (
              <div className="p-8 text-center text-sm text-[var(--wiki-text-muted)]">
                Nenhum artigo ou pasta encontrado nesta visualização.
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
                    <th className="py-2 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleSort('date')}
                        className="hover:text-[var(--wiki-text)] cursor-pointer"
                      >
                        Atualizado{sortIndicator('date')}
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
                          className={`py-2 px-3 font-mono tabular-nums whitespace-nowrap ${
                            isSelected
                              ? 'text-white font-medium'
                              : 'text-[var(--wiki-text-muted)]'
                          }`}
                        >
                          {item.statusLabel}
                        </td>
                        <td
                          className={`py-2 px-3 tabular-nums whitespace-nowrap ${
                            isSelected
                              ? 'text-white/90'
                              : 'text-[var(--wiki-text-muted)]'
                          }`}
                        >
                          {item.dateLabel}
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
                        {item.displayName}
                      </span>
                      <span
                        className={`text-[10px] mt-0.5 font-mono line-clamp-1 ${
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

          {/* Right Inspector Pane (All normal metadata, excerpt & article link preserved) */}
          <aside className="bg-[var(--wiki-surface-alt)] p-4 text-xs flex flex-col justify-between gap-4 overflow-y-auto max-h-[580px]">
            {!selectedItem ? (
              <div className="space-y-2 text-[var(--wiki-text-muted)]">
                <p className="font-semibold text-[var(--wiki-text)]">
                  Propriedades do item
                </p>
                <p>
                  Selecione uma pasta ou arquivo de artigo para consultar resumo, editor, idioma, versão e abrir a leitura completa.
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
            ) : selectedItem.wikiPage ? (
              (() => {
                const p = selectedItem.wikiPage;
                return (
                  <div className="space-y-3.5">
                    <div className="flex items-start gap-2.5 border-b border-[var(--wiki-border)] pb-2.5">
                      <FileText className="w-5 h-5 text-[var(--wiki-accent)] shrink-0 mt-0.5" />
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

                    <div>
                      <h3 className="font-serif text-lg font-normal">
                        <button
                          type="button"
                          onClick={() => onNavigateSlug(p.slug)}
                          className="text-[var(--wiki-accent)] hover:text-[var(--wiki-accent-hover)] hover:underline text-left cursor-pointer"
                        >
                          {p.title}
                        </button>
                      </h3>
                    </div>

                    <p className="text-xs text-[var(--wiki-text)] leading-relaxed text-justify border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-3">
                      {selectedItem.excerpt}
                    </p>

                    <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-2.5 space-y-1.5">
                      <div className="flex justify-between gap-2">
                        <span className="text-[var(--wiki-text-muted)]">
                          Editor:
                        </span>
                        <span className="text-[var(--wiki-text)] text-right">
                          {msg.byLabel} {p.lastEditorName}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[var(--wiki-text-muted)]">
                          Atualização:
                        </span>
                        <span className="tabular-nums text-[var(--wiki-text)] text-right">
                          {msg.updatedOn} {selectedItem.dateLabel}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[var(--wiki-text-muted)]">
                          Idioma / Versão:
                        </span>
                        <span className="font-mono tabular-nums text-[var(--wiki-text)]">
                          {p.language ?? 'PT'} · v{p.version}
                        </span>
                      </div>
                      {p.isLocked && (
                        <div className="flex justify-between gap-2">
                          <span className="text-[var(--wiki-text-muted)]">
                            Proteção:
                          </span>
                          <span className="text-[var(--wiki-text)] font-medium">
                            {msg.protectedPage}
                          </span>
                        </div>
                      )}
                      {selectedItem.categories.length > 0 && (
                        <div className="pt-1 border-t border-[var(--wiki-border)] space-y-1">
                          <span className="text-[var(--wiki-text-muted)] block">
                            {msg.categoriesLabel}:
                          </span>
                          <div className="flex flex-wrap gap-x-2 gap-y-1">
                            {selectedItem.categories.map((cat) =>
                              onOpenCategory ? (
                                <button
                                  key={cat}
                                  type="button"
                                  onClick={() => onOpenCategory(cat)}
                                  className="text-[var(--wiki-accent)] hover:underline cursor-pointer"
                                >
                                  {cat}
                                </button>
                              ) : (
                                <span key={cat} className="text-[var(--wiki-text)]">
                                  {cat}
                                </span>
                              )
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onNavigateSlug(p.slug)}
                      className="w-full px-3 py-2 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] transition-colors cursor-pointer"
                    >
                      Abrir artigo
                    </button>
                  </div>
                );
              })()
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
  );
}
