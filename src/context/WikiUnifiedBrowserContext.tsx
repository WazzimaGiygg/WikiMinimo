import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileText,
  Folder,
  FolderOpen,
  Globe,
  Tag,
  Zap,
} from 'lucide-react';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { SUPPORTED_LANGUAGES, type TranslationMessages } from '../lib/i18n';
import type {
  AdminSubSectionId,
  UnifiedAdminFolderItem,
  UnifiedNavItem,
  UnifiedNavSectionId,
} from '../lib/wikiRootNavigation';
import type { WikiPage } from '../types/wiki';

export interface UnifiedCategorySummary {
  name: string;
  slug: string;
  count: number;
}

export interface WikiUnifiedBrowserContextValue {
  isAvailable: boolean;
  rootItems: UnifiedNavItem[];
  adminFolders: UnifiedAdminFolderItem[];
  activeSection: UnifiedNavSectionId | 'root' | 'search';
  activeAdminTab: AdminSubSectionId;
  canNavigateBackHistory: boolean;
  pages: WikiPage[];
  categories: UnifiedCategorySummary[];
  activeSearchQuery: string;
  searchBoxEnabled: boolean;
  sidebarPagesEnabled: boolean;
  sidebarCategoriesEnabled: boolean;
  sidebarLanguagesEnabled: boolean;
  activeLang: string;
  hasExplicitUrlLang: boolean;
  msg: TranslationMessages | null;
  openRootDirectory: () => void;
  navigateUnifiedPath: (rawPath: string) => boolean;
  openAdminSection: (tab: AdminSubSectionId, subPath?: string) => void;
  navigateBackFromRoot: () => void;
  consumePendingSubPath: (
    section: UnifiedNavSectionId,
    adminTab?: AdminSubSectionId
  ) => string | null;
  onChangeLanguage: (langCode: string | null) => void;
  onNavigateSlug: (slug: string) => void;
  onOpenCategory: (categoryName: string) => void;
  openSearchExplorer: (query: string) => void;
  extractExcerpt: (content: string) => string;
}

const DEFAULT_CTX: WikiUnifiedBrowserContextValue = {
  isAvailable: false,
  rootItems: [],
  adminFolders: [],
  activeSection: 'home',
  activeAdminTab: 'general',
  canNavigateBackHistory: false,
  pages: [],
  categories: [],
  activeSearchQuery: '',
  searchBoxEnabled: true,
  sidebarPagesEnabled: true,
  sidebarCategoriesEnabled: true,
  sidebarLanguagesEnabled: true,
  activeLang: 'PT',
  hasExplicitUrlLang: false,
  msg: null,
  openRootDirectory: () => {},
  navigateUnifiedPath: () => false,
  openAdminSection: () => {},
  navigateBackFromRoot: () => {},
  consumePendingSubPath: () => null,
  onChangeLanguage: () => {},
  onNavigateSlug: () => {},
  onOpenCategory: () => {},
  openSearchExplorer: () => {},
  extractExcerpt: (content: string) => content.slice(0, 140),
};

export const WikiUnifiedBrowserContext =
  createContext<WikiUnifiedBrowserContextValue>(DEFAULT_CTX);

export function useUnifiedBrowser(): WikiUnifiedBrowserContextValue {
  return useContext(WikiUnifiedBrowserContext);
}

/**
 * Integrated Explorer Sidebar Extras (replaces the removed left sidebar):
 * Pages quick-access folder, Categories quick-access folder, and Language filter.
 */
export function WikiUnifiedSidebarExtras() {
  const unified = useUnifiedBrowser();
  const [pagesExpanded, setPagesExpanded] = useState(false);
  const [categoriesExpanded, setCategoriesExpanded] = useState(false);

  if (!unified.isAvailable) return null;

  const hasPages = unified.sidebarPagesEnabled;
  const hasCategories =
    unified.sidebarCategoriesEnabled && unified.categories.length > 0;
  const hasLanguages = unified.sidebarLanguagesEnabled;

  if (!hasPages && !hasCategories && !hasLanguages) return null;

  return (
    <div className="pt-2.5 mt-2.5 border-t border-[var(--wiki-border)] space-y-2">
      {hasPages && (
        <div className="space-y-0.5">
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => setPagesExpanded((v) => !v)}
              aria-label={
                pagesExpanded ? 'Recolher páginas' : 'Expandir páginas'
              }
              className="p-0.5 text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] cursor-pointer"
            >
              {pagesExpanded ? (
                <ChevronDown className="w-3 h-3" />
              ) : (
                <ChevronRight className="w-3 h-3" />
              )}
            </button>
            <button
              type="button"
              onClick={() =>
                unified.navigateUnifiedPath('/pagina-principal/indice')
              }
              className="flex-1 flex items-center justify-between gap-1.5 px-1.5 py-1 text-left text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer min-w-0"
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <Folder className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0" />
                <span className="truncate font-medium">
                  {unified.msg?.pagesHeading ?? 'Páginas'}
                </span>
              </span>
              <span className="text-[11px] font-mono tabular-nums text-[var(--wiki-text-muted)]">
                {unified.pages.length}
              </span>
            </button>
          </div>
          {pagesExpanded && (
            <div className="pl-4 space-y-0.5 max-h-44 overflow-y-auto">
              {unified.pages.slice(0, 40).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => unified.onNavigateSlug(p.slug)}
                  className="w-full flex items-center gap-1.5 px-1.5 py-0.5 text-left text-[11px] text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface-hover)] hover:underline cursor-pointer"
                >
                  <FileText className="w-3 h-3 shrink-0 text-[var(--wiki-text-muted)]" />
                  <span className="truncate">{p.title}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {hasCategories && (
        <div className="space-y-0.5">
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => setCategoriesExpanded((v) => !v)}
              aria-label={
                categoriesExpanded
                  ? 'Recolher categorias'
                  : 'Expandir categorias'
              }
              className="p-0.5 text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] cursor-pointer"
            >
              {categoriesExpanded ? (
                <ChevronDown className="w-3 h-3" />
              ) : (
                <ChevronRight className="w-3 h-3" />
              )}
            </button>
            <button
              type="button"
              onClick={() =>
                unified.navigateUnifiedPath('/pagina-principal/por-categoria')
              }
              className="flex-1 flex items-center justify-between gap-1.5 px-1.5 py-1 text-left text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer min-w-0"
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <Tag className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0" />
                <span className="truncate font-medium">
                  {unified.msg?.categoriesLabel ?? 'Categorias'}
                </span>
              </span>
              <span className="text-[11px] font-mono tabular-nums text-[var(--wiki-text-muted)]">
                {unified.categories.length}
              </span>
            </button>
          </div>
          {categoriesExpanded && (
            <div className="pl-4 space-y-0.5 max-h-40 overflow-y-auto">
              {unified.categories.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => unified.onOpenCategory(cat.name)}
                  className="w-full flex items-center justify-between gap-1.5 px-1.5 py-0.5 text-left text-[11px] text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer"
                >
                  <span className="truncate">{cat.name}</span>
                  <span className="font-mono tabular-nums text-[var(--wiki-text-muted)]">
                    {cat.count}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {hasLanguages && (
        <div className="px-1.5 pt-1 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--wiki-text-muted)]">
            <Globe className="w-3 h-3 shrink-0" />
            <span>{unified.msg?.languageHeading ?? 'Idiomas'}</span>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => unified.onChangeLanguage(null)}
              className={`px-1.5 py-0.5 text-[11px] border cursor-pointer ${
                !unified.hasExplicitUrlLang
                  ? 'border-[var(--wiki-accent)] bg-[var(--wiki-accent-btn)] text-white font-semibold'
                  : 'border-[var(--wiki-border)] bg-[var(--wiki-surface)] text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface-hover)]'
              }`}
            >
              {unified.msg?.allLanguages ?? 'Todos'}
            </button>
            {SUPPORTED_LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => unified.onChangeLanguage(l.code)}
                className={`px-1.5 py-0.5 text-[11px] font-mono border cursor-pointer ${
                  unified.hasExplicitUrlLang && unified.activeLang === l.code
                    ? 'border-[var(--wiki-accent)] bg-[var(--wiki-accent-btn)] text-white font-semibold'
                    : 'border-[var(--wiki-border)] bg-[var(--wiki-surface)] text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface-hover)]'
                }`}
              >
                {l.code}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface UnifiedTreeWrapperProps {
  activeSection: UnifiedNavSectionId;
  activeAdminTab?: Exclude<AdminSubSectionId, 'overview'>;
  children: ReactNode;
}

/**
 * Renders the unified Root Navigation tree at `/` with the currently active
 * navigation section expanded to reveal its local folder hierarchy plus
 * integrated Pages, Categories, and Language filters.
 */
export function WikiUnifiedTreeWrapper({
  activeSection,
  activeAdminTab,
  children,
}: UnifiedTreeWrapperProps) {
  const unified = useUnifiedBrowser();
  const [rootExpanded, setRootExpanded] = useState(true);

  if (!unified.isAvailable) {
    return <>{children}</>;
  }

  return (
    <div className="space-y-0.5">
      <div className="flex items-center justify-between gap-1">
        <button
          type="button"
          onClick={() => unified.openRootDirectory()}
          title="Abrir diretório raiz com os links da navegação"
          className="flex-1 flex items-center gap-1.5 px-2 py-1 text-left text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer min-w-0"
        >
          <FolderOpen className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0" />
          <span className="truncate font-semibold">Raiz (Navegação)</span>
        </button>
        <button
          type="button"
          onClick={() => setRootExpanded((v) => !v)}
          aria-label={rootExpanded ? 'Recolher raiz' : 'Expandir raiz'}
          className="px-1 py-0.5 text-[10px] font-mono text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] cursor-pointer"
        >
          {rootExpanded ? '−' : '+'}
        </button>
      </div>

      {rootExpanded && (
        <div className="pl-2.5 space-y-0.5 border-l border-[var(--wiki-border)] ml-2">
          {unified.rootItems.map((item) => {
            const isCurrentSection = item.id === activeSection;
            if (!isCurrentSection) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => unified.navigateUnifiedPath(item.path)}
                  className="w-full flex items-center justify-between gap-1.5 px-2 py-1 text-left text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer"
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    {item.kind === 'shortcut' ? (
                      <Zap className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0" />
                    ) : (
                      <Folder className="w-3.5 h-3.5 text-[var(--wiki-text-muted)] shrink-0" />
                    )}
                    <span className="truncate font-mono">{item.name}</span>
                  </span>
                  <ExternalLink className="w-2.5 h-2.5 opacity-45 shrink-0" />
                </button>
              );
            }

            if (activeSection === 'admin' && activeAdminTab) {
              return (
                <div key={item.id} className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => unified.openAdminSection('overview', '/')}
                    className="w-full flex items-center gap-1.5 px-2 py-1 text-left text-[var(--wiki-accent)] font-semibold hover:bg-[var(--wiki-surface-hover)] cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate font-mono">{item.name}</span>
                  </button>
                  <div className="pl-2.5 space-y-0.5 border-l border-[var(--wiki-border)] ml-2">
                    {unified.adminFolders.map((mod) => {
                      const isCurrentMod = mod.id === activeAdminTab;
                      if (!isCurrentMod) {
                        return (
                          <button
                            key={mod.id}
                            type="button"
                            onClick={() => unified.openAdminSection(mod.id, '/')}
                            className="w-full flex items-center gap-1.5 px-2 py-1 text-left text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer"
                          >
                            <Folder className="w-3.5 h-3.5 text-[var(--wiki-text-muted)] shrink-0" />
                            <span className="truncate font-mono">{mod.name}</span>
                          </button>
                        );
                      }
                      return (
                        <div key={mod.id} className="space-y-0.5 pt-0.5">
                          <div className="px-2 py-0.5 text-[11px] font-mono font-semibold text-[var(--wiki-accent)] flex items-center gap-1.5">
                            <FolderOpen className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{mod.name}</span>
                          </div>
                          <div className="pl-2 border-l border-[var(--wiki-border)] ml-2">
                            {children}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            }

            return (
              <div key={item.id} className="space-y-0.5">
                <div className="px-2 py-0.5 text-[11px] font-mono font-semibold text-[var(--wiki-accent)] flex items-center gap-1.5">
                  <FolderOpen className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{item.name}</span>
                </div>
                <div className="pl-2 border-l border-[var(--wiki-border)] ml-2">
                  {children}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <WikiUnifiedSidebarExtras />
    </div>
  );
}

interface UnifiedBreadcrumbPrefixProps {
  sectionSlug: string;
  sectionBasePath?: string;
  adminSubSlug?: string;
  adminTab?: AdminSubSectionId;
  onResetLocalRoot: () => void;
}

/**
 * Prepends `Raiz > <sectionSlug>` (and optionally `administracao > <tabSlug>`)
 * to any explorer's breadcrumb trail so all browsers share the unified filesystem root.
 */
export function WikiUnifiedBreadcrumbPrefix({
  sectionSlug,
  adminSubSlug,
  onResetLocalRoot,
}: UnifiedBreadcrumbPrefixProps) {
  const unified = useUnifiedBrowser();

  if (!unified.isAvailable) {
    return (
      <button
        type="button"
        data-crumb-btn="true"
        onClick={(e) => {
          e.stopPropagation();
          onResetLocalRoot();
        }}
        className="flex items-center gap-1 text-[var(--wiki-accent)] hover:underline cursor-pointer shrink-0"
      >
        <Folder className="w-3.5 h-3.5" />
        <span>Raiz</span>
      </button>
    );
  }

  return (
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
      {adminSubSlug ? (
        <>
          <button
            type="button"
            data-crumb-btn="true"
            onClick={(e) => {
              e.stopPropagation();
              unified.openAdminSection('overview', '/');
            }}
            className="text-[var(--wiki-accent)] hover:underline font-mono truncate cursor-pointer"
          >
            administracao
          </button>
          <ChevronRight className="w-3 h-3 text-[var(--wiki-text-muted)] shrink-0" />
          <button
            type="button"
            data-crumb-btn="true"
            onClick={(e) => {
              e.stopPropagation();
              onResetLocalRoot();
            }}
            className="text-[var(--wiki-accent)] hover:underline font-mono truncate cursor-pointer"
          >
            {adminSubSlug}
          </button>
        </>
      ) : (
        <button
          type="button"
          data-crumb-btn="true"
          onClick={(e) => {
            e.stopPropagation();
            onResetLocalRoot();
          }}
          className="text-[var(--wiki-accent)] hover:underline font-mono truncate cursor-pointer"
        >
          {sectionSlug}
        </button>
      )}
    </>
  );
}
