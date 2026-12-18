import {
  ChevronRight,
  FileText,
  Folder,
  FolderOpen,
  Search,
  Tag,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  useUnifiedBrowser,
  WikiUnifiedBreadcrumbPrefix,
} from '../context/WikiUnifiedBrowserContext';
import { extractCategories } from '../lib/wikiParser';
import { stripSectionPrefix } from '../lib/wikiRootNavigation';

export interface AddressBreadcrumbSegment {
  label: string;
  path: string;
}

export interface WikiUnifiedAddressBarProps {
  /** 'root' | 'search' | section slug e.g. 'pagina-principal', 'administracao', etc. */
  sectionSlug: string;
  /** Optional custom section label when sectionSlug is not a literal prefix (e.g. reading an article) */
  customSectionLabel?: string;
  adminSubSlug?: string;
  pathSegments?: AddressBreadcrumbSegment[];
  fullDisplayPath: string;
  sectionPrefix?: string;
  onResetLocalRoot?: () => void;
  onSelectLocalSegment?: (path: string) => void;
  onSubmitLocalPath?: (subPath: string) => void;
  ariaLabel?: string;
}

interface OmniboxResult {
  id: string;
  kind: 'article' | 'category' | 'nav' | 'search-all';
  title: string;
  subtitle: string;
  meta: string;
  onSelect: () => void;
}

function buildMatchSnippet(content: string, queryLower: string): string {
  const clean = content
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a, b) => b || a)
    .replace(/\{\{[^}]+\}\}/g, '')
    .replace(/[#*_`>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!queryLower) return clean.slice(0, 110);
  const idx = clean.toLowerCase().indexOf(queryLower);
  if (idx === -1) return clean.slice(0, 110);
  const start = Math.max(0, idx - 32);
  const end = Math.min(clean.length, idx + queryLower.length + 72);
  return `${start > 0 ? '…' : ''}${clean.slice(start, end)}${end < clean.length ? '…' : ''}`;
}

export function WikiUnifiedAddressBar({
  sectionSlug,
  customSectionLabel,
  adminSubSlug,
  pathSegments = [],
  fullDisplayPath,
  sectionPrefix,
  onResetLocalRoot,
  onSelectLocalSegment,
  onSubmitLocalPath,
  ariaLabel = 'Endereço ou pesquisa no MinimoWiki',
}: WikiUnifiedAddressBarProps) {
  const unified = useUnifiedBrowser();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(fullDisplayPath);
  const [highlightIndex, setHighlightIndex] = useState(-1);

  useEffect(() => {
    if (!isEditing) {
      setDraft(fullDisplayPath);
    }
  }, [fullDisplayPath, isEditing]);

  useEffect(() => {
    if (!isEditing) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsEditing(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isEditing]);

  const openOmnibox = (clearInitially = false) => {
    setDraft(clearInitially ? '' : fullDisplayPath);
    setHighlightIndex(-1);
    setIsEditing(true);
    requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        if (!clearInitially) {
          inputRef.current.select();
        }
      }
    });
  };

  const trimmedDraft = draft.trim();
  const isPathInput = trimmedDraft.startsWith('/');
  const isUnmodifiedPath = trimmedDraft === fullDisplayPath.trim();
  const activeQuery = isUnmodifiedPath ? '' : trimmedDraft;
  const qLower = activeQuery.toLowerCase();

  const omniboxResults = useMemo<OmniboxResult[]>(() => {
    if (!isEditing) return [];

    // Typing a filesystem path (/...)
    if (isPathInput && !isUnmodifiedPath) {
      const pathMatches: OmniboxResult[] = [];
      const candidates: { title: string; subtitle: string; path: string; kind: 'nav' }[] = [
        {
          title: '/',
          subtitle: 'Diretório Raiz — Navegação completa do MinimoWiki',
          path: '/',
          kind: 'nav',
        },
        ...unified.rootItems.map((item) => ({
          title: item.path,
          subtitle: `${item.label} — ${item.description}`,
          path: item.path,
          kind: 'nav' as const,
        })),
        ...unified.adminFolders.map((mod) => ({
          title: mod.path,
          subtitle: `${mod.label} — ${mod.description}`,
          path: mod.path,
          kind: 'nav' as const,
        })),
        {
          title: '/pagina-principal/indice',
          subtitle: 'Índice completo de artigos publicados',
          path: '/pagina-principal/indice',
          kind: 'nav',
        },
        {
          title: '/pagina-principal/por-categoria',
          subtitle: 'Artigos organizados por categoria',
          path: '/pagina-principal/por-categoria',
          kind: 'nav',
        },
        {
          title: '/administracao/extensoes/sistema/extensões/extensões',
          subtitle: 'Pasta das extensões editáveis (.app)',
          path: '/administracao/extensoes/sistema/extensões/extensões',
          kind: 'nav',
        },
        {
          title: '/administracao/verificacao-bots/sistema/bots',
          subtitle: 'Aplicativos executáveis (.exe) de verificação',
          path: '/administracao/verificacao-bots/sistema/bots',
          kind: 'nav',
        },
        {
          title: '/administracao/banco-de-dados/pages',
          subtitle: 'Documentos JSON de páginas no Firebase',
          path: '/administracao/banco-de-dados/pages',
          kind: 'nav',
        },
      ];

      for (const c of candidates) {
        if (
          c.title.toLowerCase().includes(qLower) ||
          c.subtitle.toLowerCase().includes(qLower)
        ) {
          pathMatches.push({
            id: `path:${c.path}`,
            kind: 'nav',
            title: c.title,
            subtitle: c.subtitle,
            meta: 'Caminho do navegador',
            onSelect: () => {
              setIsEditing(false);
              unified.navigateUnifiedPath(c.path);
            },
          });
        }
      }
      return pathMatches.slice(0, 10);
    }

    // Just clicked the bar and haven't typed a search term yet: show quick MinimoWiki highlights
    if (!qLower) {
      const quick: OmniboxResult[] = [];
      for (const page of unified.pages.slice(0, 5)) {
        quick.push({
          id: `quick-page:${page.slug}`,
          kind: 'article',
          title: page.title,
          subtitle: buildMatchSnippet(page.content, ''),
          meta: `${page.language ?? 'PT'} · v${page.version}`,
          onSelect: () => {
            setIsEditing(false);
            unified.onNavigateSlug(page.slug);
          },
        });
      }
      for (const cat of unified.categories.slice(0, 3)) {
        quick.push({
          id: `quick-cat:${cat.slug}`,
          kind: 'category',
          title: `Categoria:${cat.name}`,
          subtitle: `Abrir ${cat.count} artigo(s) desta categoria`,
          meta: `${cat.count} artigo(s)`,
          onSelect: () => {
            setIsEditing(false);
            unified.onOpenCategory(cat.name);
          },
        });
      }
      return quick;
    }

    const results: OmniboxResult[] = [];

    if (unified.searchBoxEnabled) {
      results.push({
        id: `search-all:${activeQuery}`,
        kind: 'search-all',
        title: `Pesquisar "${activeQuery}" em todo o MinimoWiki`,
        subtitle:
          'Abrir página de resultados com artigos, categorias e diretórios correspondentes',
        meta: 'Enter',
        onSelect: () => {
          setIsEditing(false);
          unified.openSearchExplorer(activeQuery);
        },
      });
    }

    // Score and rank articles
    const scoredArticles = unified.pages
      .map((page) => {
        const titleLower = page.title.toLowerCase();
        const slugLower = page.slug.toLowerCase();
        const contentLower = page.content.toLowerCase();
        const authorLower = page.authorName.toLowerCase();
        const cats = extractCategories(page.content);
        const catMatch = cats.some((c) => c.toLowerCase().includes(qLower));
        let score = 0;
        if (titleLower === qLower) score += 100;
        else if (titleLower.startsWith(qLower)) score += 60;
        else if (titleLower.includes(qLower)) score += 40;
        if (slugLower.includes(qLower)) score += 25;
        if (catMatch) score += 20;
        if (authorLower.includes(qLower)) score += 15;
        if (contentLower.includes(qLower)) score += 10;
        return { page, score };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 7);

    for (const { page } of scoredArticles) {
      results.push({
        id: `page:${page.slug}`,
        kind: 'article',
        title: page.title,
        subtitle: buildMatchSnippet(page.content, qLower),
        meta: `${page.language ?? 'PT'} · ${page.lastEditorName}`,
        onSelect: () => {
          setIsEditing(false);
          unified.onNavigateSlug(page.slug);
        },
      });
    }

    // Categories
    for (const cat of unified.categories) {
      if (cat.name.toLowerCase().includes(qLower)) {
        results.push({
          id: `cat:${cat.slug}`,
          kind: 'category',
          title: `Categoria:${cat.name}`,
          subtitle: `Explorar ${cat.count} artigo(s) classificados nesta categoria`,
          meta: `${cat.count} artigo(s)`,
          onSelect: () => {
            setIsEditing(false);
            unified.onOpenCategory(cat.name);
          },
        });
      }
    }

    // Navigation & Admin sections
    for (const nav of unified.rootItems) {
      if (
        nav.name.toLowerCase().includes(qLower) ||
        nav.label.toLowerCase().includes(qLower) ||
        nav.description.toLowerCase().includes(qLower)
      ) {
        results.push({
          id: `nav:${nav.id}`,
          kind: 'nav',
          title: `${nav.label} (${nav.path})`,
          subtitle: nav.description,
          meta: nav.typeLabel,
          onSelect: () => {
            setIsEditing(false);
            unified.navigateUnifiedPath(nav.path);
          },
        });
      }
    }

    for (const mod of unified.adminFolders) {
      if (
        mod.name.toLowerCase().includes(qLower) ||
        mod.label.toLowerCase().includes(qLower) ||
        mod.description.toLowerCase().includes(qLower)
      ) {
        results.push({
          id: `admin:${mod.id}`,
          kind: 'nav',
          title: `${mod.label} (${mod.path})`,
          subtitle: mod.description,
          meta: 'Administração',
          onSelect: () => {
            setIsEditing(false);
            unified.navigateUnifiedPath(mod.path);
          },
        });
      }
    }

    return results.slice(0, 12);
  }, [
    isEditing,
    isPathInput,
    isUnmodifiedPath,
    qLower,
    activeQuery,
    unified,
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (highlightIndex >= 0 && omniboxResults[highlightIndex]) {
      omniboxResults[highlightIndex].onSelect();
      return;
    }

    setIsEditing(false);
    const val = draft.trim();
    if (!val) return;

    if (val.startsWith('/')) {
      if (unified.navigateUnifiedPath(val)) return;
      if (onSubmitLocalPath && sectionPrefix) {
        onSubmitLocalPath(stripSectionPrefix(val, sectionPrefix));
      }
      return;
    }

    // Search query entered directly in the address bar!
    unified.openSearchExplorer(val);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setIsEditing(false);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIndex((prev) =>
        omniboxResults.length === 0
          ? -1
          : (prev + 1) % omniboxResults.length
      );
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIndex((prev) =>
        omniboxResults.length === 0
          ? -1
          : prev <= 0
            ? omniboxResults.length - 1
            : prev - 1
      );
    }
  };

  const renderResultIcon = (kind: OmniboxResult['kind']) => {
    if (kind === 'search-all') {
      return <Search className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0" />;
    }
    if (kind === 'article') {
      return <FileText className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0" />;
    }
    if (kind === 'category') {
      return <Tag className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0" />;
    }
    return <Folder className="w-3.5 h-3.5 text-[var(--wiki-text-muted)] shrink-0" />;
  };

  return (
    <div ref={containerRef} className="relative flex-1 min-w-[220px]">
      {isEditing ? (
        <form onSubmit={handleSubmit} className="relative flex items-center">
          <Search
            className="w-3.5 h-3.5 text-[var(--wiki-accent)] absolute left-2.5 pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setHighlightIndex(-1);
            }}
            onKeyDown={handleKeyDown}
            autoFocus
            aria-label={ariaLabel}
            placeholder="Pesquisar no MinimoWiki ou digitar caminho (/...)..."
            className="w-full border border-[var(--wiki-accent)] bg-[var(--wiki-surface)] pl-8 pr-8 py-1 text-xs font-mono text-[var(--wiki-text)] focus:outline-none"
          />
          {draft && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setDraft('');
                setHighlightIndex(-1);
                inputRef.current?.focus();
              }}
              aria-label="Limpar barra de endereço"
              className="absolute right-2 text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] cursor-pointer p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </form>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => openOmnibox(false)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openOmnibox(false);
            }
          }}
          title="Clique no endereço para pesquisar no MinimoWiki ou ir a um caminho"
          className="flex items-center justify-between border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] hover:border-[var(--wiki-accent)] px-2.5 py-1 text-xs cursor-text transition-colors"
        >
          <div className="flex items-center gap-1 flex-wrap overflow-hidden min-w-0">
            {sectionSlug === 'root' ? (
              <span className="flex items-center gap-1 font-semibold text-[var(--wiki-text)]">
                <FolderOpen className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0" />
                <span>Raiz</span>
                <span className="font-mono text-[var(--wiki-text-muted)] ml-0.5">
                  /
                </span>
              </span>
            ) : sectionSlug === 'search' ? (
              <>
                <button
                  type="button"
                  data-crumb-btn="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    unified.openRootDirectory();
                  }}
                  className="flex items-center gap-1 text-[var(--wiki-accent)] hover:underline cursor-pointer shrink-0"
                >
                  <Folder className="w-3.5 h-3.5" />
                  <span>Raiz</span>
                </button>
                <ChevronRight className="w-3 h-3 text-[var(--wiki-text-muted)] shrink-0" />
                <span className="font-mono text-[var(--wiki-text)] font-medium truncate">
                  {customSectionLabel || 'pesquisa'}
                </span>
              </>
            ) : customSectionLabel ? (
              <>
                <button
                  type="button"
                  data-crumb-btn="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    unified.openRootDirectory();
                  }}
                  className="flex items-center gap-1 text-[var(--wiki-accent)] hover:underline cursor-pointer shrink-0"
                >
                  <Folder className="w-3.5 h-3.5" />
                  <span>Raiz</span>
                </button>
                <ChevronRight className="w-3 h-3 text-[var(--wiki-text-muted)] shrink-0" />
                <button
                  type="button"
                  data-crumb-btn="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    onResetLocalRoot?.();
                  }}
                  className="text-[var(--wiki-accent)] hover:underline font-mono truncate cursor-pointer"
                >
                  {sectionSlug}
                </button>
                <ChevronRight className="w-3 h-3 text-[var(--wiki-text-muted)] shrink-0" />
                <span className="font-mono text-[var(--wiki-text)] truncate">
                  {customSectionLabel}
                </span>
              </>
            ) : (
              <>
                <WikiUnifiedBreadcrumbPrefix
                  sectionSlug={sectionSlug}
                  adminSubSlug={adminSubSlug}
                  onResetLocalRoot={onResetLocalRoot ?? (() => {})}
                />
                {pathSegments.map((seg) => (
                  <span
                    key={seg.path}
                    className="flex items-center gap-1 min-w-0"
                  >
                    <ChevronRight className="w-3 h-3 text-[var(--wiki-text-muted)] shrink-0" />
                    <button
                      type="button"
                      data-crumb-btn="true"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectLocalSegment?.(seg.path);
                      }}
                      className="text-[var(--wiki-text)] hover:text-[var(--wiki-accent)] hover:underline font-mono truncate cursor-pointer"
                    >
                      {seg.label}
                    </button>
                  </span>
                ))}
              </>
            )}
          </div>

          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--wiki-text-muted)] hover:text-[var(--wiki-accent)] shrink-0 ml-3 pl-2 border-l border-[var(--wiki-border)]">
            <Search className="w-3 h-3" aria-hidden="true" />
            <span className="hidden sm:inline">Pesquisar</span>
          </span>
        </div>
      )}

      {isEditing && (
        <div
          role="listbox"
          aria-label="Sugestões e resultados no MinimoWiki"
          className="absolute left-0 right-0 top-full mt-0.5 z-50 border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] shadow-lg max-h-[380px] overflow-y-auto"
        >
          <div className="px-3 py-1.5 bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border)] text-[11px] text-[var(--wiki-text-muted)] flex items-center justify-between gap-2">
            <span>
              {isPathInput && !isUnmodifiedPath
                ? 'Navegação direta por caminho'
                : qLower
                  ? `Resultados no MinimoWiki para "${activeQuery}"`
                  : 'Digite um termo para pesquisar no MinimoWiki ou / para ir a um caminho'}
            </span>
            <span className="font-mono text-[10px]">Enter · ↑↓ · Esc</span>
          </div>

          {omniboxResults.length === 0 ? (
            <div className="px-3 py-4 text-xs text-[var(--wiki-text-muted)] text-center">
              Nenhum resultado correspondente encontrado. Pressione Enter para executar busca completa.
            </div>
          ) : (
            <div className="divide-y divide-[var(--wiki-border)]">
              {omniboxResults.map((res, idx) => {
                const isActive = idx === highlightIndex;
                return (
                  <button
                    key={res.id}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setHighlightIndex(idx)}
                    onClick={() => res.onSelect()}
                    className={`w-full px-3 py-2 text-left flex items-start justify-between gap-3 cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-[var(--wiki-accent-btn)] text-white'
                        : 'hover:bg-[var(--wiki-surface-alt)] text-[var(--wiki-text)]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="mt-0.5">
                        {isActive ? (
                          <Zap className="w-3.5 h-3.5 text-white shrink-0" />
                        ) : (
                          renderResultIcon(res.kind)
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-medium truncate">
                          {res.title}
                        </div>
                        <div
                          className={`text-[11px] truncate ${
                            isActive
                              ? 'text-white/85'
                              : 'text-[var(--wiki-text-muted)]'
                          }`}
                        >
                          {res.subtitle}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-mono whitespace-nowrap shrink-0 mt-0.5 ${
                        isActive
                          ? 'text-white/90'
                          : 'text-[var(--wiki-text-muted)]'
                      }`}
                    >
                      {res.meta}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
