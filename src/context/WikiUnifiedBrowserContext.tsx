import {
  ChevronRight,
  ExternalLink,
  Folder,
  FolderOpen,
  Zap,
} from 'lucide-react';
import { createContext, useContext, useState, type ReactNode } from 'react';
import type {
  AdminSubSectionId,
  UnifiedAdminFolderItem,
  UnifiedNavItem,
  UnifiedNavSectionId,
} from '../lib/wikiRootNavigation';

export interface WikiUnifiedBrowserContextValue {
  isAvailable: boolean;
  rootItems: UnifiedNavItem[];
  adminFolders: UnifiedAdminFolderItem[];
  activeSection: UnifiedNavSectionId | 'root';
  activeAdminTab: AdminSubSectionId;
  canNavigateBackHistory: boolean;
  openRootDirectory: () => void;
  navigateUnifiedPath: (rawPath: string) => boolean;
  openAdminSection: (tab: AdminSubSectionId, subPath?: string) => void;
  navigateBackFromRoot: () => void;
  consumePendingSubPath: (
    section: UnifiedNavSectionId,
    adminTab?: AdminSubSectionId
  ) => string | null;
}

const DEFAULT_CTX: WikiUnifiedBrowserContextValue = {
  isAvailable: false,
  rootItems: [],
  adminFolders: [],
  activeSection: 'home',
  activeAdminTab: 'general',
  canNavigateBackHistory: false,
  openRootDirectory: () => {},
  navigateUnifiedPath: () => false,
  openAdminSection: () => {},
  navigateBackFromRoot: () => {},
  consumePendingSubPath: () => null,
};

export const WikiUnifiedBrowserContext =
  createContext<WikiUnifiedBrowserContextValue>(DEFAULT_CTX);

export function useUnifiedBrowser(): WikiUnifiedBrowserContextValue {
  return useContext(WikiUnifiedBrowserContext);
}

interface UnifiedTreeWrapperProps {
  activeSection: UnifiedNavSectionId;
  activeAdminTab?: Exclude<AdminSubSectionId, 'overview'>;
  children: ReactNode;
}

/**
 * Renders the unified Root Navigation tree at `/` with the currently active
 * navigation section expanded to reveal its local folder hierarchy.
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
        onClick={onResetLocalRoot}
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
        onClick={() => unified.openRootDirectory()}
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
            onClick={() => unified.openAdminSection('overview', '/')}
            className="text-[var(--wiki-accent)] hover:underline font-mono truncate cursor-pointer"
          >
            administracao
          </button>
          <ChevronRight className="w-3 h-3 text-[var(--wiki-text-muted)] shrink-0" />
          <button
            type="button"
            onClick={onResetLocalRoot}
            className="text-[var(--wiki-accent)] hover:underline font-mono truncate cursor-pointer"
          >
            {adminSubSlug}
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={onResetLocalRoot}
          className="text-[var(--wiki-accent)] hover:underline font-mono truncate cursor-pointer"
        >
          {sectionSlug}
        </button>
      )}
    </>
  );
}
