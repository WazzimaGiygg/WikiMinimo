import {
  ArrowLeft,
  ArrowUp,
  FileText,
  Folder,
  FolderOpen,
  LayoutGrid,
  List,
  Search,
  Tag,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  useUnifiedBrowser,
  WikiUnifiedSidebarExtras,
} from '../context/WikiUnifiedBrowserContext';
import type { TranslationMessages } from '../lib/i18n';
import { extractCategories } from '../lib/wikiParser';
import { WikiUnifiedAddressBar } from './WikiUnifiedAddressBar';

type ViewLayout = 'details' | 'icons';
type TypeFilter = 'all' | 'article' | 'category' | 'nav';

interface SearchResultFsItem {
  id: string;
  kind: 'article' | 'category' | 'nav';
  name: string;
  title: string;
  typeLabel: string;
  excerpt: string;
  statusLabel: string;
  targetPath: string;
  score: number;
  slug?: string;
  categoryName?: string;
}

interface WikiSearchExplorerProps {
  query: string;
  msg: TranslationMessages;
}

export function WikiSearchExplorer({ query, msg }: WikiSearchExplorerProps) {
  const unified = useUnifiedBrowser();
  const [localFilter, setLocalFilter] = useState(query);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [viewLayout, setViewLayout] = useState<ViewLayout>('details');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    setLocalFilter(query);
  }, [query]);

  const effectiveQuery = localFilter.trim().toLowerCase();

  const allMatches = useMemo<SearchResultFsItem[]>(() => {
    const items: SearchResultFsItem[] = [];

    for (const p of unified.pages) {
      const cats = extractCategories(p.content);
      const q = effectiveQuery;
      let score = 1;
      if (q) {
        const titleL = p.title.toLowerCase();
        const slugL = p.slug.toLowerCase();
        const contentL = p.content.toLowerCase();
        const authorL = p.authorName.toLowerCase();
        const catMatch = cats.some((c) => c.toLowerCase().includes(q));
        score = 0;
        if (titleL === q) score += 100;
        else if (titleL.startsWith(q)) score += 60;
        else if (titleL.includes(q)) score += 40;
        if (slugL.includes(q)) score += 25;
        if (catMatch) score += 20;
        if (authorL.includes(q)) score += 15;
        if (contentL.includes(q)) score += 10;
        if (score === 0) continue;
      }

      items.push({
        id: `article:${p.slug}`,
        kind: 'article',
        name: `${p.slug}.wiki`,
        title: p.title,
        typeLabel: 'Artigo enciclopédico',
        excerpt: unified.extractExcerpt(p.content),
        statusLabel: `${p.language ?? 'PT'} · v${p.version} · ${p.lastEditorName}`,
        targetPath: `/pagina-principal/indice`,
        score,
        slug: p.slug,
      });
    }

    for (const cat of unified.categories) {
      if (
        effectiveQuery &&
        !cat.name.toLowerCase().includes(effectiveQuery) &&
        !cat.slug.toLowerCase().includes(effectiveQuery)
      ) {
        continue;
      }
      items.push({
        id: `cat:${cat.slug}`,
        kind: 'category',
        name: cat.slug,
        title: `${msg.categoryPrefix}:${cat.name}`,
        typeLabel: 'Pasta de categoria',
        excerpt: `Categoria contendo ${cat.count} artigo(s) publicado(s) no MinimoWiki.`,
        statusLabel: `${cat.count} artigo(s)`,
        targetPath: `/pagina-principal/por-categoria/${cat.slug}`,
        score: effectiveQuery && cat.name.toLowerCase().includes(effectiveQuery) ? 45 : 1,
        categoryName: cat.name,
      });
    }

    for (const nav of unified.rootItems) {
      if (
        effectiveQuery &&
        !nav.name.toLowerCase().includes(effectiveQuery) &&
        !nav.label.toLowerCase().includes(effectiveQuery) &&
        !nav.description.toLowerCase().includes(effectiveQuery)
      ) {
        continue;
      }
      items.push({
        id: `nav:${nav.id}`,
        kind: 'nav',
        name: nav.name,
        title: nav.label,
        typeLabel: nav.typeLabel,
        excerpt: nav.description,
        statusLabel: nav.statusLabel,
        targetPath: nav.path,
        score: 20,
      });
    }

    for (const mod of unified.adminFolders) {
      if (
        effectiveQuery &&
        !mod.name.toLowerCase().includes(effectiveQuery) &&
        !mod.label.toLowerCase().includes(effectiveQuery) &&
        !mod.description.toLowerCase().includes(effectiveQuery)
      ) {
        continue;
      }
      items.push({
        id: `admin:${mod.id}`,
        kind: 'nav',
        name: mod.name,
        title: mod.label,
        typeLabel: 'Pasta de administração',
        excerpt: mod.description,
        statusLabel: mod.path,
        targetPath: mod.path,
        score: 18,
      });
    }

    return items.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, 'pt-BR'));
  }, [unified, effectiveQuery, msg.categoryPrefix]);

  const displayedItems = useMemo(
    () =>
      typeFilter === 'all'
        ? allMatches
        : allMatches.filter((item) => item.kind === typeFilter),
    [allMatches, typeFilter]
  );

  useEffect(() => {
    setSelectedId((prev) => {
      if (prev && displayedItems.some((i) => i.id === prev)) return prev;
      return displayedItems[0]?.id ?? null;
    });
  }, [displayedItems]);

  const selectedItem = useMemo(
    () => displayedItems.find((i) => i.id === selectedId) ?? null,
    [displayedItems, selectedId]
  );

  const openMatch = (item: SearchResultFsItem) => {
    if (item.kind === 'article' && item.slug) {
      unified.onNavigateSlug(item.slug);
      return;
    }
    if (item.kind === 'category' && item.categoryName) {
      unified.onOpenCategory(item.categoryName);
      return;
    }
    unified.navigateUnifiedPath(item.targetPath);
  };

  const renderIcon = (item: SearchResultFsItem, selected: boolean, lg = false) => {
    const cls = `${lg ? 'w-8 h-8 mb-1.5' : 'w-4 h-4 shrink-0'} ${
      selected ? 'text-white' : 'text-[var(--wiki-accent)]'
    }`;
    if (item.kind === 'article') return <FileText className={cls} />;
    if (item.kind === 'category') return <Tag className={cls} />;
    return <Folder className={cls} />;
  };

  const counts = useMemo(
    () => ({
      all: allMatches.length,
      article: allMatches.filter((i) => i.kind === 'article').length,
      category: allMatches.filter((i) => i.kind === 'category').length,
      nav: allMatches.filter((i) => i.kind === 'nav').length,
    }),
    [allMatches]
  );

  return (
    <div className="w-full lg:flex-1 lg:min-h-0 flex flex-col gap-2">
      <div className="shrink-0 border-b border-[var(--wiki-border-strong)] pb-1 flex flex-wrap items-baseline justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 min-w-0">
          <h1 className="font-serif text-[1.4rem] leading-tight font-normal text-[var(--wiki-text)] whitespace-nowrap">
            Pesquisa no MinimoWiki
            {effectiveQuery ? ` — "${localFilter.trim()}"` : ''}
          </h1>
          <p className="text-xs text-[var(--wiki-text-muted)] tabular-nums truncate">
            {counts.all} resultado(s) encontrado(s) em artigos, categorias e diretórios do navegador.
          </p>
        </div>
      </div>

      <div className="lg:flex-1 lg:min-h-0 flex flex-col border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] shadow-sm overflow-visible">
        {/* Toolbar */}
        <div className="shrink-0 bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border-strong)] px-3 py-1.5 flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => unified.navigateBackFromRoot()}
              disabled={!unified.canNavigateBackHistory}
              title="Voltar"
              aria-label="Voltar"
              className="p-1.5 border border-[var(--wiki-border)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] disabled:opacity-40 cursor-pointer disabled:cursor-default"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => unified.openRootDirectory()}
              title="Subir para a raiz (/)"
              aria-label="Subir para raiz"
              className="p-1.5 border border-[var(--wiki-border)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>

          <WikiUnifiedAddressBar
            sectionSlug="search"
            customSectionLabel={`pesquisa${effectiveQuery ? ` / ${localFilter.trim()}` : ''}`}
            fullDisplayPath={
              effectiveQuery ? `/pesquisa/${localFilter.trim()}` : '/pesquisa'
            }
          />

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--wiki-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={localFilter}
                onChange={(e) => setLocalFilter(e.target.value)}
                placeholder="Refinar pesquisa..."
                aria-label="Refinar pesquisa no MinimoWiki"
                className="w-48 border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] pl-8 pr-2.5 py-1 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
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

        {/* Sub-filter tabs */}
        <div className="shrink-0 border-b border-[var(--wiki-border)] bg-[var(--wiki-surface)] px-3 py-1 flex flex-wrap items-center gap-1.5 text-xs">
          {(
            [
              { id: 'all', label: `Todos (${counts.all})` },
              { id: 'article', label: `Artigos (${counts.article})` },
              { id: 'category', label: `Categorias (${counts.category})` },
              { id: 'nav', label: `Seções / Pastas (${counts.nav})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setTypeFilter(f.id)}
              className={`px-2.5 py-0.5 border text-[11px] tabular-nums cursor-pointer ${
                typeFilter === f.id
                  ? 'border-[var(--wiki-accent)] bg-[var(--wiki-accent-btn)] text-white font-medium'
                  : 'border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Full-screen 3-Pane Explorer Body */}
        <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)_400px] min-h-[320px] lg:min-h-0 lg:flex-1">
          <aside className="border-b lg:border-b-0 lg:border-r border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-2.5 text-xs space-y-1 overflow-y-auto min-h-0">
            <button
              type="button"
              onClick={() => unified.openRootDirectory()}
              className="w-full flex items-center gap-1.5 px-2 py-1 text-left text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer font-semibold"
            >
              <FolderOpen className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0" />
              <span className="truncate">Raiz (Navegação)</span>
            </button>
            <div className="pl-3 space-y-0.5 border-l border-[var(--wiki-border)] ml-2">
              {unified.rootItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => unified.navigateUnifiedPath(item.path)}
                  className="w-full flex items-center gap-1.5 px-2 py-1 text-left text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer"
                >
                  {item.kind === 'shortcut' ? (
                    <Zap className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0" />
                  ) : (
                    <Folder className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0" />
                  )}
                  <span className="truncate font-mono">{item.name}</span>
                </button>
              ))}
            </div>
            <WikiUnifiedSidebarExtras />
          </aside>

          <div className="border-b lg:border-b-0 lg:border-r border-[var(--wiki-border)] bg-[var(--wiki-surface)] overflow-auto min-h-0">
            {displayedItems.length === 0 ? (
              <div className="p-8 text-center text-sm text-[var(--wiki-text-muted)]">
                Nenhum resultado encontrado para "{localFilter.trim()}".
              </div>
            ) : viewLayout === 'details' ? (
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border-strong)] z-10">
                  <tr className="text-[var(--wiki-text-muted)] font-semibold">
                    <th className="py-2 px-3">Nome / Título</th>
                    <th className="py-2 px-3 whitespace-nowrap">Tipo</th>
                    <th className="py-2 px-3 whitespace-nowrap">Detalhes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--wiki-border)]">
                  {displayedItems.map((item) => {
                    const isSelected = selectedId === item.id;
                    return (
                      <tr
                        key={item.id}
                        onClick={() => setSelectedId(item.id)}
                        onDoubleClick={() => openMatch(item)}
                        className={`cursor-pointer select-none ${
                          isSelected
                            ? 'bg-[var(--wiki-accent-btn)] text-white'
                            : 'hover:bg-[var(--wiki-surface-alt)] text-[var(--wiki-text)]'
                        }`}
                      >
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2 min-w-0">
                            {renderIcon(item, isSelected, false)}
                            <div className="min-w-0">
                              <div className="font-medium truncate">
                                {item.title}
                              </div>
                              <div
                                className={`text-[11px] truncate ${
                                  isSelected
                                    ? 'text-white/85'
                                    : 'text-[var(--wiki-text-muted)]'
                                }`}
                              >
                                {item.excerpt}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td
                          className={`py-2.5 px-3 whitespace-nowrap ${
                            isSelected
                              ? 'text-white/90'
                              : 'text-[var(--wiki-text-muted)]'
                          }`}
                        >
                          {item.typeLabel}
                        </td>
                        <td
                          className={`py-2.5 px-3 whitespace-nowrap tabular-nums ${
                            isSelected
                              ? 'text-white font-medium'
                              : 'text-[var(--wiki-text-muted)]'
                          }`}
                        >
                          {item.statusLabel}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="p-3 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2.5">
                {displayedItems.map((item) => {
                  const isSelected = selectedId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      onDoubleClick={() => openMatch(item)}
                      className={`flex flex-col items-center text-center p-3 border transition-colors cursor-pointer select-none ${
                        isSelected
                          ? 'bg-[var(--wiki-accent-btn)] text-white border-[var(--wiki-accent)]'
                          : 'bg-[var(--wiki-surface)] text-[var(--wiki-text)] border-[var(--wiki-border)] hover:bg-[var(--wiki-surface-alt)]'
                      }`}
                    >
                      {renderIcon(item, isSelected, true)}
                      <span className="text-xs font-medium line-clamp-2">
                        {item.title}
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

          <aside className="bg-[var(--wiki-surface-alt)] p-4 text-xs flex flex-col justify-between gap-4 overflow-y-auto min-h-0">
            {!selectedItem ? (
              <div className="text-[var(--wiki-text-muted)] space-y-2">
                <p className="font-semibold text-[var(--wiki-text)]">
                  Pesquisa unificada
                </p>
                <p>
                  Selecione um item para visualizar detalhes ou dê duplo clique para abrir diretamente.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                <div className="flex items-start gap-2.5 border-b border-[var(--wiki-border)] pb-2.5">
                  {renderIcon(selectedItem, false, false)}
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-[var(--wiki-text)]">
                      {selectedItem.title}
                    </div>
                    <div className="text-[11px] text-[var(--wiki-text-muted)]">
                      {selectedItem.typeLabel}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-[var(--wiki-text)] leading-relaxed">
                  {selectedItem.excerpt}
                </p>

                <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-2.5 space-y-1.5">
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--wiki-text-muted)]">Identificador:</span>
                    <span className="font-mono text-[var(--wiki-text)] truncate">
                      {selectedItem.name}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--wiki-text-muted)]">Estado:</span>
                    <span className="tabular-nums text-[var(--wiki-text)]">
                      {selectedItem.statusLabel}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openMatch(selectedItem)}
                  className="w-full px-3 py-2 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] transition-colors cursor-pointer"
                >
                  Abrir {selectedItem.title}
                </button>
              </div>
            )}
          </aside>
        </div>

        <div className="shrink-0 border-t border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] px-3 py-1 text-[11px] text-[var(--wiki-text-muted)] flex flex-wrap items-center justify-between gap-2 tabular-nums">
          <span>{displayedItems.length} resultado(s) exibido(s)</span>
          <span>
            {selectedItem
              ? `Selecionado: ${selectedItem.title}`
              : 'Pronto'}
          </span>
        </div>
      </div>
    </div>
  );
}
