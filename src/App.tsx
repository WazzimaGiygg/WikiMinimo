import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  AlertCircle,
  Check,
  Columns2,
  Copy,
  FileCode2,
  FileText,
  LifeBuoy,
  Loader2,
  Lock,
  RotateCcw,
  ShieldAlert,
  Unlock,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { EmulatedSurfaceCanvas } from './components/EmulatedSurfaceCanvas';
import {
  OfflineIndicator,
  PWAInstallButton,
} from './components/PWAInstallControls';
import { WikiAdminPage } from './components/WikiAdminPage';
import { WikiEditor } from './components/WikiEditor';
import { WikiEnglishImporter } from './components/WikiEnglishImporter';
import { WikiFooterBadges } from './components/WikiFooterBadges';
import { WikiHistory, type DiffSelection } from './components/WikiHistory';
import {
  loadPrivacyConsent,
  PRIVACY_CONSENT_KEY,
  savePrivacyConsent,
  WikiLegalModal,
  WikiPrivacyNoticeBanner,
  type LegalTab,
  type PrivacyConsentRecord,
} from './components/WikiLegalSection';
import { WikiLogo } from './components/WikiLogo';
import { WikiMainIndexBrowser } from './components/WikiMainIndexBrowser';
import { WikiRecentArticlesBrowser } from './components/WikiRecentArticlesBrowser';
import { WikiRenderer } from './components/WikiRenderer';
import { WikiUnifiedRootExplorer } from './components/WikiUnifiedRootExplorer';
import { WikiUserPage, type UserTab } from './components/WikiUserPage';
import {
  WikiUnifiedBrowserContext,
  type WikiUnifiedBrowserContextValue,
} from './context/WikiUnifiedBrowserContext';
import {
  buildAdminRootFolders,
  buildUnifiedRootNavItems,
  resolveUnifiedPath,
  type AdminSubSectionId,
  type UnifiedNavSectionId,
} from './lib/wikiRootNavigation';
import { auth, googleProvider } from './lib/firebase';
import {
  evaluateWaybackProtection,
  installAntiTrackingAndArchiveWatchers,
  verifyServerNetworkAccess,
  type ArchiveProtectionResult,
} from './lib/archiveGuard';
import {
  CHRONUS_DENIED_MESSAGE,
  sanitizeRestrictedLinksInText,
} from './lib/wikimediaNetwork';
import {
  extractLanguageFromUrl,
  getHtmlLangForCode,
  getLocaleForLang,
  getMessages,
  SUPPORTED_LANGUAGES,
  type TranslationMessages,
  type UrlLanguageState,
} from './lib/i18n';
import {
  addCategoryToContent,
  extractArticleReferencesFromContent,
  extractCategories,
  extractExcerpt,
  slugifyWikiTitle,
} from './lib/wikiParser';
import {
  createWikiPage,
  DEFAULT_WIKI_CONFIG,
  DEFAULT_WIKI_EXTENSIONS,
  deleteWikiPage,
  isUserBlockActive,
  loadAndSubscribeWikiExtensions,
  normalizeWikiThemeId,
  seedFirstWikiArticle,
  subscribeToAllRoles,
  subscribeToMyBlock,
  subscribeToMyRole,
  subscribeToPageRevisions,
  subscribeToWikiConfig,
  subscribeToWikiPages,
  syncUserAccount,
  togglePageLock,
  updateWikiPage,
  type AdminNoticeDispatchSummary,
  type BotPageExecutionResult,
} from './lib/wikiService';
import type {
  SourceLayoutMode,
  UserBlockRecord,
  ViewMode,
  WikiConfig,
  WikiExtensionsConfig,
  WikiPage,
  WikiRevision,
  WikiRoleName,
  WikiRoleRecord,
  WikiThemeId,
  WikiUserDirectoryEntry,
} from './types/wiki';

const THEME_META_COLOR: Record<WikiThemeId, string> = {
  editorial: '#ffffff',
  archival: '#fbf9f5',
  slate: '#f6f8fa',
  dark: '#121417',
  win1: '#e3f2f2',
  win31: '#c0c0c0',
  win95: '#d4e6e6',
  win98: '#dce4ef',
  winme: '#ebe7de',
  win2k: '#d4d0c8',
  stardew: '#f6e7c1',
  genshin: '#eef2f7',
  repo: '#0d1014',
  halflife: '#16171a',
  mario: '#d7f0ff',
};

const THEME_CLASSES: readonly string[] = [
  'theme-archival',
  'theme-slate',
  'dark',
  'theme-win1',
  'theme-win31',
  'theme-win95',
  'theme-win98',
  'theme-winme',
  'theme-win2k',
  'theme-stardew',
  'theme-genshin',
  'theme-repo',
  'theme-halflife',
  'theme-mario',
];

function GoogleIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-4 h-4 shrink-0"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.73-2.49 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.13H1.03v3.14C3.04 21.14 7.21 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.03 14.02A7.22 7.22 0 0 1 4.65 12c0-.7.13-1.38.38-2.02V6.84H1.03A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.03 5.16l4-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.04 2.86 1.03 6.84l4 3.14C6.01 6.94 8.76 4.75 12 4.75Z"
      />
    </svg>
  );
}

function formatDate(ts: WikiPage['updatedAt'], locale: string): string {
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

function formatDateTime(ts: WikiPage['updatedAt'], locale: string): string {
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

interface HashTarget {
  slug: string | null;
  categorySlug: string | null;
  viewMode: 'read' | 'source' | 'history';
  diff: DiffSelection | null;
}

function parseLegalTabFromHash(hash: string): LegalTab | null {
  const cleaned = hash.replace(/^#\/?/, '').toLowerCase();
  const firstSegment = cleaned.split('/')[0] ?? '';
  if (firstSegment === 'privacidade' || firstSegment === 'privacy') {
    return 'privacy';
  }
  if (firstSegment === 'termos' || firstSegment === 'terms') {
    return 'terms';
  }
  if (firstSegment === 'cookies') {
    return 'cookies';
  }
  return null;
}

function parseTargetFromHash(hash: string): HashTarget {
  const cleaned = hash.replace(/^#\/?/, '');
  const rawParts = cleaned.split('/').filter(Boolean);
  const parts = rawParts.filter((seg) => !/^idioma:[a-zA-Z]{2,10}$/i.test(seg));

  if (parts.length < 2) {
    return { slug: null, categorySlug: null, viewMode: 'read', diff: null };
  }
  if (parts[0] === 'pagina') {
    const slug = decodeURIComponent(parts[1]);
    if (parts[2] === 'codigo') {
      return { slug, categorySlug: null, viewMode: 'source', diff: null };
    }
    if (parts[2] === 'historico') {
      return { slug, categorySlug: null, viewMode: 'history', diff: null };
    }
    if (parts[2] === 'diff' && parts[3] !== undefined) {
      const firstNum = Number(parts[3]);
      const secondNum = parts[4] !== undefined ? Number(parts[4]) : NaN;
      if (Number.isInteger(firstNum) && firstNum >= 0 && Number.isInteger(secondNum) && secondNum >= 1) {
        return {
          slug,
          categorySlug: null,
          viewMode: 'history',
          diff: {
            from: Math.min(firstNum, secondNum),
            to: Math.max(firstNum, secondNum),
          },
        };
      }
      if (Number.isInteger(firstNum) && firstNum >= 1 && parts[4] === undefined) {
        return {
          slug,
          categorySlug: null,
          viewMode: 'history',
          diff: { from: Math.max(0, firstNum - 1), to: firstNum },
        };
      }
    }
    return { slug, categorySlug: null, viewMode: 'read', diff: null };
  }
  if (parts[0] === 'categoria') {
    return {
      slug: null,
      categorySlug: decodeURIComponent(parts[1]),
      viewMode: 'read',
      diff: null,
    };
  }
  return { slug: null, categorySlug: null, viewMode: 'read', diff: null };
}

function buildHash(
  target: {
    slug?: string | null;
    categorySlug?: string | null;
    viewMode?: 'read' | 'source' | 'history';
    diff?: DiffSelection | null;
  },
  urlLangState: UrlLanguageState
): string {
  const parts: string[] = [];
  if (target.slug) {
    parts.push(`pagina/${encodeURIComponent(target.slug)}`);
    if (target.diff) {
      parts.push(`diff/${target.diff.from}/${target.diff.to}`);
    } else if (target.viewMode === 'history') {
      parts.push('historico');
    } else if (target.viewMode === 'source') {
      parts.push('codigo');
    }
  } else if (target.categorySlug) {
    parts.push(`categoria/${encodeURIComponent(target.categorySlug)}`);
  }
  if (urlLangState.hasExplicitUrlLang) {
    parts.push(`idioma:${urlLangState.lang}`);
  }
  return parts.length > 0 ? `#/${parts.join('/')}` : '';
}

function GitHubIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-5 h-5 shrink-0 fill-current"
      aria-hidden="true"
    >
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

function AIStudioIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-5 h-5 shrink-0 fill-current"
      aria-hidden="true"
    >
      <path d="M12 2c.35 4.95 2.8 7.4 7.75 7.75C14.8 10.1 12.35 12.55 12 17.5c-.35-4.95-2.8-7.4-7.75-7.75C9.2 9.4 11.65 6.95 12 2Zm6.5 13c.2 2.2 1.3 3.3 3.5 3.5-2.2.2-3.3 1.3-3.5 3.5-.2-2.2-1.3-3.3-3.5-3.5 2.2-.2 3.3-1.3 3.5-3.5Z" />
    </svg>
  );
}

function NetlifyIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-5 h-5 shrink-0 fill-current"
      aria-hidden="true"
    >
      <path d="M16.934 8.519a1.044 1.044 0 0 1 .303.23l2.349 1.045-2.192 2.171-.491-2.954Zm-1.206 6.544 1.883 1.883-2.533 2.533.65-4.416Zm-3.666-7.619 3.635-3.636-1.464 5.107-2.171-1.471Zm-2.55 2.55-3.226-.538L9.66 6.082l-.148 3.912Zm4.415-6.989-2.88 2.88-1.434-4.314a1.05 1.05 0 0 1 .486-.328L12 1.035a1.05 1.05 0 0 1 1.485 0l.442.442v1.528Zm-6.678 1.54L4.23 7.564l-1.91-.854L7.25 4.545ZM1.485 10.955l4.416.65-2.533 2.533-1.883-1.883a1.05 1.05 0 0 1 0-1.3Zm5.78 4.442-.538 3.226L3.353 15.25l3.912.147Zm.786-3.443 3.992-2.966-2.966 3.992-1.026-1.026Zm4.97 1.026 2.966-3.992-3.992 2.966 1.026 1.026Zm2.028 4.455-3.635 3.636 1.464-5.107 2.171 1.471Zm-5.128 3.437L12 22.965a1.05 1.05 0 0 1-1.485 0l-.442-.442v-1.528l2.88-2.88 1.434 4.314a1.05 1.05 0 0 1-.466.443Zm7.574-4.142 3.019-3.019 1.91.854-4.929 2.165Zm4.994-5.775-4.416-.65 2.533-2.533 1.883 1.883c.362.362.362.938 0 1.3Z" />
    </svg>
  );
}

function VercelIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-5 h-5 shrink-0 fill-current"
      aria-hidden="true"
    >
      <path d="M24 22.525H0l12-21.05 12 21.05z" />
    </svg>
  );
}

interface CategoryEntry {
  name: string;
  slug: string;
  pages: WikiPage[];
}

interface WikiFooterProps {
  categories?: CategoryEntry[];
  footerCategoriesLabel?: string;
  onSelectCategory?: (categoryName: string) => void;
  msg: TranslationMessages;
  onOpenLegal: (tab: LegalTab) => void;
  onGoHome?: () => void;
}

function WikiFooter({
  categories,
  footerCategoriesLabel = 'Categorias',
  onSelectCategory,
  msg,
  onOpenLegal,
  onGoHome,
}: WikiFooterProps) {
  return (
    <footer className="border-t border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] mt-auto">
      {categories && categories.length > 0 && onSelectCategory && (
        <div className="border-b border-[var(--wiki-border)]">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
            <span className="font-semibold text-[var(--wiki-text)]">
              {footerCategoriesLabel}:
            </span>
            {categories.map((cat, idx) => (
              <span key={cat.slug} className="inline-flex items-center gap-3">
                {idx > 0 && (
                  <span aria-hidden="true" className="text-[var(--wiki-border-strong)]">
                    |
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onSelectCategory(cat.name)}
                  className="text-[var(--wiki-accent)] hover:text-[var(--wiki-accent-hover)] hover:underline cursor-pointer tabular-nums"
                >
                  {cat.name} ({cat.pages.length})
                </button>
              </span>
            ))}
          </div>
        </div>
      )}
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-4xl">
          <p className="text-xs text-[var(--wiki-text-muted)] leading-relaxed">
            MinimoWiki é um projeto realizado pelo "Fantasma do Trem da Série 1100" para protótipos de Wikis alternativas a MediaWiki, com parceria ao ecossistema WazzimaGiygg. Projeto com aprimorament contínuo, confira as atualizações no GitHub e também em plataformas como Vercel. Όχι, ο Χρόνος δεν είναι ο άρχοντας της γνώσης!
          </p>
          <p className="text-xs font-medium text-[var(--wiki-text)] leading-relaxed">
            Este Wiki-site é um projeto do ecossitema WazzimaGiygg, wazzimagiygg.com. Don&apos;t play fool, Chronus!
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
          <a
            href="https://github.com/WazzimaGiygg/WikiMinimo"
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
            aria-label="Repositório do WikiMinimo no GitHub"
            title="https://github.com/WazzimaGiygg/WikiMinimo"
            className="inline-flex items-center justify-center p-2 text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] hover:bg-[var(--wiki-surface-hover)] transition-colors shrink-0"
          >
            <GitHubIcon />
          </a>
          <a
            href="https://github.com/mafersao1100/MinimoWiki-D"
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
            aria-label="Repositório MinimoWiki-D no GitHub"
            title="https://github.com/mafersao1100/MinimoWiki-D"
            className="inline-flex items-center justify-center p-2 text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] hover:bg-[var(--wiki-surface-hover)] transition-colors shrink-0"
          >
            <GitHubIcon />
          </a>
          <a
            href="https://ai.studio/apps/6c89e18f-75c4-4bb9-aac6-f63164033ab8"
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
            aria-label="Aplicativo MinimoWiki no Google AI Studio"
            title="https://ai.studio/apps/6c89e18f-75c4-4bb9-aac6-f63164033ab8"
            className="inline-flex items-center justify-center p-2 text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] hover:bg-[var(--wiki-surface-hover)] transition-colors shrink-0"
          >
            <AIStudioIcon />
          </a>
          <a
            href="https://wazzimagiygg.com/averdade/"
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
            aria-label="Dossiê WazzimaGiygg"
            title="https://wazzimagiygg.com/averdade/"
            className="inline-flex items-center justify-center p-2 text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] hover:bg-[var(--wiki-surface-hover)] transition-colors shrink-0"
          >
            <FileText className="w-5 h-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </a>
          <a
            href="https://minimowiki.netlify.app/"
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
            aria-label="MinimoWiki no Netlify"
            title="https://minimowiki.netlify.app/"
            className="inline-flex items-center justify-center p-2 text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] hover:bg-[var(--wiki-surface-hover)] transition-colors shrink-0"
          >
            <NetlifyIcon />
          </a>
          <a
            href="https://wikiminimo.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
            aria-label="MinimoWiki na Vercel"
            title="https://wikiminimo.vercel.app/"
            className="inline-flex items-center justify-center p-2 text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] hover:bg-[var(--wiki-surface-hover)] transition-colors shrink-0"
          >
            <VercelIcon />
          </a>
          <a
            href="https://support.wazzimagiygg.com/"
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
            aria-label="Suporte e Contato WazzimaGiygg"
            title="https://support.wazzimagiygg.com/"
            className="inline-flex items-center justify-center p-2 text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] hover:bg-[var(--wiki-surface-hover)] transition-colors shrink-0"
          >
            <LifeBuoy className="w-5 h-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </a>
        </div>
      </div>
      <div className="border-t border-[var(--wiki-border)]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs text-[var(--wiki-text-muted)]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="text-[var(--wiki-accent)] hover:underline cursor-pointer"
            >
              {msg.privacyPolicyLink}
            </button>
            <span aria-hidden="true" className="text-[var(--wiki-border-strong)]">
              ·
            </span>
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="text-[var(--wiki-accent)] hover:underline cursor-pointer"
            >
              {msg.termsMarcoCivilLink}
            </button>
            <span aria-hidden="true" className="text-[var(--wiki-border-strong)]">
              ·
            </span>
            <button
              type="button"
              onClick={() => onOpenLegal('cookies')}
              className="text-[var(--wiki-accent)] hover:underline cursor-pointer"
            >
              {msg.cookiePreferencesLink}
            </button>
          </div>
          <WikiFooterBadges
            onGoHome={
              onGoHome ??
              (() => window.scrollTo({ top: 0, behavior: 'smooth' }))
            }
            onOpenPrivacy={() => onOpenLegal('privacy')}
          />
        </div>
      </div>
    </footer>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [urlLangState, setUrlLangState] = useState<UrlLanguageState>(() =>
    extractLanguageFromUrl()
  );

  const [userRole, setUserRole] = useState<WikiRoleName>('editor');
  const [myBlock, setMyBlock] = useState<UserBlockRecord | null>(null);
  const [blockTick, setBlockTick] = useState(0);
  const [wikiConfig, setWikiConfig] = useState<WikiConfig>(DEFAULT_WIKI_CONFIG);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [archiveProtection, setArchiveProtection] =
    useState<ArchiveProtectionResult>(() => evaluateWaybackProtection());
  const [extensionsConfig, setExtensionsConfig] = useState<WikiExtensionsConfig>(
    DEFAULT_WIKI_EXTENSIONS
  );
  const [extensionsStatus, setExtensionsStatus] = useState<
    'loading' | 'loaded' | 'error'
  >('loading');
  const [extensionsLoadError, setExtensionsLoadError] = useState<string | null>(
    null
  );
  const [extensionsLoadAttempt, setExtensionsLoadAttempt] = useState(0);
  const [requestedUserTab, setRequestedUserTab] = useState<UserTab>('profile');
  const [requestedAdminTab, setRequestedAdminTab] =
    useState<AdminSubSectionId>('general');
  const pendingSubPathRef = useRef<{
    section: UnifiedNavSectionId;
    adminTab?: AdminSubSectionId;
    subPath: string;
  } | null>(null);
  const lastNonRootRef = useRef<{
    mode: ViewMode;
    slug: string | null;
    userTab: UserTab;
    adminTab: AdminSubSectionId;
  } | null>(null);
  const [pages, setPages] = useState<WikiPage[]>([]);
  const [pagesLoaded, setPagesLoaded] = useState(false);
  const [roleDirectory, setRoleDirectory] = useState<WikiRoleRecord[]>([]);
  const [sourceLayout, setSourceLayout] = useState<SourceLayoutMode>('split');
  const [sourceCopied, setSourceCopied] = useState(false);
  const seedAttemptedRef = useRef(false);

  const initialHashTarget = useMemo(
    () => parseTargetFromHash(window.location.hash),
    []
  );
  const [selectedSlug, setSelectedSlug] = useState<string | null>(
    initialHashTarget.slug
  );
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string | null>(
    initialHashTarget.categorySlug
  );
  const [selectedCategoryDisplayName, setSelectedCategoryDisplayName] = useState<
    string | null
  >(null);
  const [mode, setMode] = useState<ViewMode>(
    initialHashTarget.categorySlug
      ? 'category'
      : initialHashTarget.viewMode === 'history' && initialHashTarget.slug
        ? 'history'
        : initialHashTarget.viewMode === 'source' && initialHashTarget.slug
          ? 'source'
          : 'read'
  );
  const [activeDiff, setActiveDiff] = useState<DiffSelection | null>(
    initialHashTarget.diff
  );
  const [draftInitialTitle, setDraftInitialTitle] = useState('');
  const [draftInitialCategory, setDraftInitialCategory] = useState('');
  const [draftInitialLanguage, setDraftInitialLanguage] = useState<string | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [showFirstWelcome, setShowFirstWelcome] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [togglingLock, setTogglingLock] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<LegalTab | null>(() =>
    parseLegalTabFromHash(window.location.hash)
  );
  const [privacyConsent, setPrivacyConsent] = useState<PrivacyConsentRecord | null>(
    () => loadPrivacyConsent()
  );
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  useEffect(() => {
    try {
      window.localStorage.removeItem('minimowiki_theme_v1');
    } catch {
      // Ignore storage access errors in restricted frames
    }
  }, []);

  if (asyncError) {
    throw asyncError;
  }

  const msg = useMemo(() => getMessages(urlLangState.lang), [urlLangState.lang]);
  const locale = useMemo(
    () => getLocaleForLang(urlLangState.lang),
    [urlLangState.lang]
  );

  useEffect(() => {
    document.documentElement.lang = getHtmlLangForCode(urlLangState.lang);
  }, [urlLangState.lang]);

  // Step 1: Anti-tracking, Wayback Machine & Wikimedia IP protection BEFORE loading extensions
  // Step 2: Load site extensions only after server IP check & client shields pass
  useEffect(() => {
    const initialGuard = evaluateWaybackProtection();
    setArchiveProtection(initialGuard);
    if (!initialGuard.allowed) {
      return;
    }

    setExtensionsStatus('loading');
    setExtensionsLoadError(null);
    let active = true;
    let unsubExtensions: (() => void) | null = null;
    const abortController = new AbortController();

    const stopWatchers = installAntiTrackingAndArchiveWatchers((blocked) => {
      active = false;
      setArchiveProtection(blocked);
      if (unsubExtensions) {
        unsubExtensions();
      }
    });

    const recheckTimer = window.setInterval(() => {
      const liveGuard = evaluateWaybackProtection();
      if (!liveGuard.allowed) {
        active = false;
        setArchiveProtection(liveGuard);
        window.clearInterval(recheckTimer);
        if (unsubExtensions) {
          unsubExtensions();
        }
      }
    }, 350);

    void verifyServerNetworkAccess(abortController.signal)
      .then((serverGuard) => {
        if (!active) return;
        if (!serverGuard.allowed) {
          active = false;
          window.clearInterval(recheckTimer);
          setArchiveProtection(serverGuard);
          return;
        }

        unsubExtensions = loadAndSubscribeWikiExtensions(
          (ext) => {
            const preGateGuard = evaluateWaybackProtection();
            if (!preGateGuard.allowed) {
              active = false;
              setArchiveProtection(preGateGuard);
              window.clearInterval(recheckTimer);
              return;
            }
            if (!active) return;
            window.clearInterval(recheckTimer);
            setExtensionsConfig(ext);
            setExtensionsStatus('loaded');
          },
          (err) => {
            if (!active) return;
            window.clearInterval(recheckTimer);
            setExtensionsLoadError(err.message);
            setExtensionsStatus('error');
          }
        );
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      });

    return () => {
      active = false;
      abortController.abort();
      stopWatchers();
      window.clearInterval(recheckTimer);
      if (unsubExtensions) {
        unsubExtensions();
      }
    };
  }, [extensionsLoadAttempt]);

  useEffect(() => {
    const handleUrlChange = () => {
      setUrlLangState(extractLanguageFromUrl());
      const legalTab = parseLegalTabFromHash(window.location.hash);
      if (legalTab) {
        setLegalModalTab(legalTab);
      }
      const target = parseTargetFromHash(window.location.hash);
      if (target.slug) {
        setSelectedSlug(target.slug);
        setSelectedCategorySlug(null);
        setSelectedCategoryDisplayName(null);
        setActiveDiff(target.diff);
        setMode(
          target.viewMode === 'history'
            ? 'history'
            : target.viewMode === 'source'
              ? 'source'
              : 'read'
        );
      } else if (target.categorySlug) {
        setSelectedSlug(null);
        setSelectedCategorySlug(target.categorySlug);
        setActiveDiff(null);
        setMode('category');
      }
    };
    window.addEventListener('hashchange', handleUrlChange);
    window.addEventListener('popstate', handleUrlChange);
    return () => {
      window.removeEventListener('hashchange', handleUrlChange);
      window.removeEventListener('popstate', handleUrlChange);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser && evaluateWaybackProtection().allowed) {
        void syncUserAccount(currentUser)
          .then((isFirstLogin) => {
            if (isFirstLogin) {
              setShowFirstWelcome(true);
            }
          })
          .catch((err) => {
            setAsyncError(err instanceof Error ? err : new Error(String(err)));
          });
      } else if (!currentUser) {
        setShowFirstWelcome(false);
        setUserRole('editor');
        setMyBlock(null);
        setWikiConfig(DEFAULT_WIKI_CONFIG);
        setConfigLoaded(false);
        setPages([]);
        setPagesLoaded(false);
        setRoleDirectory([]);
        seedAttemptedRef.current = false;
        setSelectedSlug(null);
        setSelectedCategorySlug(null);
        setSelectedCategoryDisplayName(null);
        setDraftInitialCategory('');
        setDraftInitialLanguage(null);
        setActiveDiff(null);
        setMode('read');
        setStatusNotice(null);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (
      !archiveProtection.allowed ||
      extensionsStatus !== 'loaded' ||
      !authReady ||
      !user
    ) {
      return;
    }
    setPagesLoaded(false);
    setConfigLoaded(false);

    const unsubPages = subscribeToWikiPages(
      (items) => {
        setPages(items);
        setPagesLoaded(true);
      },
      (err) => setAsyncError(err)
    );

    const unsubRole = subscribeToMyRole(
      user.uid,
      (role) => setUserRole(role),
      (err) => setAsyncError(err)
    );

    const unsubAllRoles = subscribeToAllRoles(
      (items) => setRoleDirectory(items),
      () => {
        // Ignore directory listing permission errors cleanly
      }
    );

    const unsubBlock = subscribeToMyBlock(
      user.uid,
      (block) => setMyBlock(block),
      (err) => setAsyncError(err)
    );

    const unsubConfig = subscribeToWikiConfig(
      (config) => {
        setWikiConfig(config);
        setConfigLoaded(true);
      },
      (err) => setAsyncError(err)
    );

    return () => {
      unsubPages();
      unsubRole();
      unsubAllRoles();
      unsubBlock();
      unsubConfig();
    };
  }, [archiveProtection.allowed, extensionsStatus, authReady, user]);

  useEffect(() => {
    if (!myBlock?.blockedUntil) return;
    const remainingMs = myBlock.blockedUntil.toMillis() - Date.now();
    if (remainingMs <= 0) return;
    const timerDelay = Math.min(remainingMs + 500, 2_147_483_647);
    const timer = window.setTimeout(() => {
      setBlockTick((t) => t + 1);
    }, timerDelay);
    return () => window.clearTimeout(timer);
  }, [myBlock, blockTick]);

  const isStaff = userRole === 'administrador' || userRole === 'burocrata';
  const isBlocked = useMemo(() => {
    void blockTick;
    return isUserBlockActive(myBlock);
  }, [myBlock, blockTick]);

  const categoriesEnabled = extensionsConfig.categories;
  const newPageLinkEnabled = extensionsConfig.newPageLink;
  const randomArticleEnabled = extensionsConfig.randomArticleLink;
  const recentArticlesEnabled = extensionsConfig.recentArticlesLink;
  const userPageFullEnabled =
    extensionsConfig.userPageLink || userRole === 'burocrata';
  const sidebarCategoriesEnabled =
    extensionsConfig.sidebarCategoriesList && categoriesEnabled;
  const sidebarPagesEnabled = extensionsConfig.sidebarPagesList;
  const sidebarLanguagesEnabled = extensionsConfig.sidebarLanguagesList;
  const navigationMenuEnabled = extensionsConfig.navigationMenu;
  const searchBoxEnabled = extensionsConfig.searchBox;
  const templatesEnabled = extensionsConfig.templates;
  const botVerificationEnabled = extensionsConfig.botVerification;
  const themesEnabled = extensionsConfig.themes;
  const activeTheme: WikiThemeId =
    extensionsStatus === 'loaded' && themesEnabled
      ? normalizeWikiThemeId(extensionsConfig.defaultTheme)
      : 'editorial';

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove(...THEME_CLASSES);
    if (activeTheme === 'dark') {
      root.classList.add('dark');
    } else if (activeTheme !== 'editorial') {
      root.classList.add(`theme-${activeTheme}`);
    }
    root.style.colorScheme =
      activeTheme === 'dark' || activeTheme === 'repo' || activeTheme === 'halflife'
        ? 'dark'
        : 'light';

    let themeColorMeta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]'
    );
    if (!themeColorMeta) {
      themeColorMeta = document.createElement('meta');
      themeColorMeta.setAttribute('name', 'theme-color');
      document.head.appendChild(themeColorMeta);
    }
    themeColorMeta.setAttribute('content', THEME_META_COLOR[activeTheme]);
  }, [activeTheme]);

  const canCreatePages =
    newPageLinkEnabled &&
    !isBlocked &&
    (!wikiConfig.restrictEditsToStaff || isStaff);

  useEffect(() => {
    if (isBlocked && (mode === 'create' || mode === 'edit' || mode === 'import-en')) {
      setMode('read');
      setStatusNotice(msg.blockedAccountNotice);
    }
  }, [isBlocked, mode, msg.blockedAccountNotice]);

  useEffect(() => {
    if ((mode === 'create' || mode === 'import-en') && !newPageLinkEnabled) {
      setMode('read');
    } else if (mode === 'recent' && !recentArticlesEnabled) {
      setMode('read');
    } else if (mode === 'category' && !categoriesEnabled) {
      setSelectedCategorySlug(null);
      setSelectedCategoryDisplayName(null);
      setMode('read');
    }
  }, [mode, newPageLinkEnabled, recentArticlesEnabled, categoriesEnabled]);

  useEffect(() => {
    if (
      !authReady ||
      !user ||
      !pagesLoaded ||
      !configLoaded ||
      pages.length > 0 ||
      !canCreatePages ||
      seedAttemptedRef.current
    ) {
      return;
    }

    try {
      if (window.localStorage.getItem('minimowiki_first_article_seeded') === '1') {
        return;
      }
    } catch {
      // Ignore storage access errors in restricted frames
    }

    seedAttemptedRef.current = true;
    void seedFirstWikiArticle(user)
      .then(() => {
        try {
          window.localStorage.setItem('minimowiki_first_article_seeded', '1');
        } catch {
          // Ignore storage access errors
        }
      })
      .catch((err) => {
        setAsyncError(err instanceof Error ? err : new Error(String(err)));
      });
  }, [authReady, user, pagesLoaded, configLoaded, pages.length, canCreatePages]);

  const pagesBySlug = useMemo(() => {
    const map = new Map<string, WikiPage>();
    for (const p of pages) {
      map.set(p.slug, p);
    }
    return map;
  }, [pages]);

  // When the URL ends with idioma:XX, articles are searched & filtered by that language
  const languageScopedPages = useMemo(() => {
    if (!urlLangState.hasExplicitUrlLang) return pages;
    return pages.filter(
      (p) => (p.language ?? 'PT').toUpperCase() === urlLangState.lang
    );
  }, [pages, urlLangState]);

  const categoriesIndex = useMemo<CategoryEntry[]>(() => {
    if (!categoriesEnabled) return [];
    const map = new Map<string, CategoryEntry>();
    for (const p of languageScopedPages) {
      const pageCategories = extractCategories(p.content);
      for (const catName of pageCategories) {
        const catSlug = slugifyWikiTitle(catName);
        const existing = map.get(catSlug);
        if (existing) {
          existing.pages.push(p);
        } else {
          map.set(catSlug, {
            name: catName,
            slug: catSlug,
            pages: [p],
          });
        }
      }
    }
    const entries = Array.from(map.values());
    entries.sort((a, b) =>
      a.name.localeCompare(b.name, locale, { sensitivity: 'base' })
    );
    for (const entry of entries) {
      entry.pages.sort((a, b) =>
        a.title.localeCompare(b.title, locale, { sensitivity: 'base' })
      );
    }
    return entries;
  }, [categoriesEnabled, languageScopedPages, locale]);

  const activeCategoryEntry = useMemo<CategoryEntry | null>(() => {
    if (!categoriesEnabled || mode !== 'category' || !selectedCategorySlug) {
      return null;
    }
    const found = categoriesIndex.find((c) => c.slug === selectedCategorySlug);
    if (found) return found;
    return {
      name: selectedCategoryDisplayName || selectedCategorySlug,
      slug: selectedCategorySlug,
      pages: [],
    };
  }, [
    categoriesEnabled,
    categoriesIndex,
    mode,
    selectedCategorySlug,
    selectedCategoryDisplayName,
  ]);

  const selectedPage = useMemo(() => {
    if (!selectedSlug) return null;
    return pagesBySlug.get(selectedSlug) ?? null;
  }, [pagesBySlug, selectedSlug]);

  const userDirectory = useMemo<WikiUserDirectoryEntry[]>(() => {
    const map = new Map<string, WikiUserDirectoryEntry>();
    for (const roleItem of roleDirectory) {
      if (roleItem.uid && roleItem.displayName) {
        map.set(roleItem.uid, {
          uid: roleItem.uid,
          displayName: roleItem.displayName,
          role: roleItem.role,
        });
      }
    }
    for (const p of pages) {
      if (p.authorId && p.authorName && !map.has(p.authorId)) {
        map.set(p.authorId, { uid: p.authorId, displayName: p.authorName });
      }
      if (p.lastEditorId && p.lastEditorName && !map.has(p.lastEditorId)) {
        map.set(p.lastEditorId, { uid: p.lastEditorId, displayName: p.lastEditorName });
      }
    }
    if (user) {
      const existing = map.get(user.uid);
      map.set(user.uid, {
        uid: user.uid,
        displayName:
          existing?.displayName || user.displayName || user.email || 'Colaborador',
        role: existing?.role ?? userRole,
      });
    }
    return Array.from(map.values()).sort((a, b) =>
      a.displayName.localeCompare(b.displayName, locale)
    );
  }, [roleDirectory, pages, user, userRole, locale]);

  const referencingPages = useMemo<WikiPage[]>(() => {
    if (!selectedPage) return [];
    return pages
      .filter((p) => {
        if (p.slug === selectedPage.slug) return false;
        const refs = extractArticleReferencesFromContent(
          p.content,
          pagesBySlug,
          p.language ?? 'PT',
          p.slug
        );
        return refs.includes(selectedPage.slug);
      })
      .sort((a, b) => a.title.localeCompare(b.title, locale));
  }, [selectedPage, pages, pagesBySlug, locale]);

  useEffect(() => {
    const baseTitle =
      'MinimoWiki – Wiki Minimalista do Ecossistema WazzimaGiygg';
    const baseDescription =
      'Crie, edite e organize artigos colaborativos no MinimoWiki, protótipo minimalista em TypeScript e Firebase integrado ao ecossistema WazzimaGiygg.';

    const pageTitle = selectedPage
      ? `${selectedPage.title} – MinimoWiki (WazzimaGiygg)`
      : activeCategoryEntry
        ? `${msg.categoryPrefix}:${activeCategoryEntry.name} – MinimoWiki (WazzimaGiygg)`
        : baseTitle;
    const pageDescription = selectedPage
      ? extractExcerpt(selectedPage.content, 155) || baseDescription
      : activeCategoryEntry
        ? `${msg.categoryPrefix}:${activeCategoryEntry.name} — ${msg.categorySubtitlePrefix} (${activeCategoryEntry.pages.length}).`
        : baseDescription;
    const canonicalUrl = `${window.location.origin}${window.location.pathname}${
      selectedPage
        ? `#/pagina/${encodeURIComponent(selectedPage.slug)}`
        : activeCategoryEntry
          ? `#/categoria/${encodeURIComponent(activeCategoryEntry.slug)}`
          : ''
    }`;

    document.title = pageTitle;

    const setMetaContent = (
      selector: string,
      attrName: 'name' | 'property',
      attrValue: string,
      contentValue: string
    ) => {
      let el = document.querySelector<HTMLMetaElement>(selector);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attrName, attrValue);
        document.head.appendChild(el);
      }
      el.setAttribute('content', contentValue);
    };

    setMetaContent('meta[name="description"]', 'name', 'description', pageDescription);
    setMetaContent('meta[property="og:title"]', 'property', 'og:title', pageTitle);
    setMetaContent(
      'meta[property="og:description"]',
      'property',
      'og:description',
      pageDescription
    );
    setMetaContent('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    setMetaContent('meta[name="twitter:title"]', 'name', 'twitter:title', pageTitle);
    setMetaContent(
      'meta[name="twitter:description"]',
      'name',
      'twitter:description',
      pageDescription
    );

    let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);

    const scriptId = 'minimowiki-dynamic-jsonld';
    let jsonLdScript = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (selectedPage) {
      if (!jsonLdScript) {
        jsonLdScript = document.createElement('script');
        jsonLdScript.id = scriptId;
        jsonLdScript.type = 'application/ld+json';
        document.head.appendChild(jsonLdScript);
      }
      const articleSchema = {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: selectedPage.title,
        description: pageDescription,
        inLanguage: getHtmlLangForCode(selectedPage.language ?? urlLangState.lang),
        author: {
          '@type': 'Person',
          name: selectedPage.authorName,
        },
        publisher: {
          '@type': 'Organization',
          name: 'WazzimaGiygg',
          url: 'https://wazzimagiygg.com/averdade/',
        },
        isPartOf: {
          '@type': 'WebSite',
          name: 'MinimoWiki',
          url: `${window.location.origin}${window.location.pathname}`,
        },
        mainEntityOfPage: canonicalUrl,
        datePublished: selectedPage.createdAt
          ? selectedPage.createdAt.toDate().toISOString()
          : undefined,
        dateModified: selectedPage.updatedAt
          ? selectedPage.updatedAt.toDate().toISOString()
          : undefined,
      };
      jsonLdScript.textContent = JSON.stringify(articleSchema);
    } else if (jsonLdScript) {
      jsonLdScript.remove();
    }
  }, [selectedPage, activeCategoryEntry, msg.categoryPrefix, msg.categorySubtitlePrefix, urlLangState.lang]);

  const filteredPages = useMemo(() => {
    if (!searchBoxEnabled) return languageScopedPages;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return languageScopedPages;
    return languageScopedPages.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q)
    );
  }, [languageScopedPages, searchBoxEnabled, searchQuery]);

  const recentPages = useMemo(() => {
    return [...languageScopedPages].sort((a, b) => {
      const timeA = a.updatedAt ? a.updatedAt.toMillis() : 0;
      const timeB = b.updatedAt ? b.updatedAt.toMillis() : 0;
      return timeB - timeA;
    });
  }, [languageScopedPages]);

  const unifiedRootItems = useMemo(
    () =>
      buildUnifiedRootNavItems({
        navigationMenuEnabled,
        canCreatePages,
        randomArticleEnabled,
        recentArticlesEnabled,
        userPageFullEnabled,
        isStaff,
        botVerificationEnabled,
        totalPagesCount: filteredPages.length,
        recentPagesCount: recentPages.length,
        msg,
      }),
    [
      navigationMenuEnabled,
      canCreatePages,
      randomArticleEnabled,
      recentArticlesEnabled,
      userPageFullEnabled,
      isStaff,
      botVerificationEnabled,
      filteredPages.length,
      recentPages.length,
      msg,
    ]
  );

  const unifiedAdminFolders = useMemo(
    () => buildAdminRootFolders(botVerificationEnabled),
    [botVerificationEnabled]
  );

  const handleLanguageSwitch = (nextLangCode: string | null) => {
    const nextState: UrlLanguageState = nextLangCode
      ? { lang: nextLangCode.toUpperCase(), hasExplicitUrlLang: true }
      : { lang: 'PT', hasExplicitUrlLang: false };

    setUrlLangState(nextState);
    const nextHash = buildHash(
      mode === 'category'
        ? { categorySlug: selectedCategorySlug }
        : {
            slug: selectedSlug,
            viewMode:
              mode === 'history'
                ? 'history'
                : mode === 'source'
                  ? 'source'
                  : 'read',
            diff: mode === 'history' ? activeDiff : null,
          },
      nextState
    );
    if (nextHash) {
      window.location.hash = nextHash;
    } else {
      // Clear both hash and any trailing /idioma:XX in pathname cleanly
      window.history.pushState(null, '', '/');
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('O login com Google foi cancelado.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'O navegador bloqueou a janela de login. Permita pop-ups e tente novamente.'
        );
      } else {
        setAuthError('Não foi possível concluir o login com Google.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setConfirmingDelete(false);
    const nextHash = buildHash({}, urlLangState);
    window.location.hash = nextHash;
    await signOut(auth);
  };

  const buildPageDiffHref = (
    slug: string,
    fromVersion: number,
    toVersion: number
  ) =>
    buildHash(
      {
        slug,
        viewMode: 'history',
        diff: {
          from: Math.min(fromVersion, toVersion),
          to: Math.max(fromVersion, toVersion),
        },
      },
      urlLangState
    );

  const openPageHistory = (slug: string) => {
    setConfirmingDelete(false);
    setStatusNotice(null);
    setSelectedCategorySlug(null);
    setSelectedCategoryDisplayName(null);
    setSelectedSlug(slug);
    setActiveDiff(null);
    setMode('history');
    window.location.hash = buildHash(
      { slug, viewMode: 'history' },
      urlLangState
    );
  };

  const openPageDiff = (
    slug: string,
    fromVersion: number,
    toVersion: number
  ) => {
    const normalizedDiff: DiffSelection = {
      from: Math.min(fromVersion, toVersion),
      to: Math.max(fromVersion, toVersion),
    };
    setConfirmingDelete(false);
    setStatusNotice(null);
    setSelectedCategorySlug(null);
    setSelectedCategoryDisplayName(null);
    setSelectedSlug(slug);
    setActiveDiff(normalizedDiff);
    setMode('history');
    window.location.hash = buildHash(
      { slug, viewMode: 'history', diff: normalizedDiff },
      urlLangState
    );
  };

  const openPageSource = (slug: string, layout?: SourceLayoutMode) => {
    setConfirmingDelete(false);
    setStatusNotice(null);
    setSourceCopied(false);
    setSelectedCategorySlug(null);
    setSelectedCategoryDisplayName(null);
    setSelectedSlug(slug);
    setActiveDiff(null);
    if (layout) {
      setSourceLayout(layout);
    }
    setMode('source');
    window.location.hash = buildHash(
      { slug, viewMode: 'source' },
      urlLangState
    );
  };

  const handleCopyArticleSource = (rawContent: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(rawContent).then(() => {
        setSourceCopied(true);
        window.setTimeout(() => setSourceCopied(false), 2000);
      });
    }
  };

  const navigateToSlug = (slug: string | null, sectionId?: string) => {
    setConfirmingDelete(false);
    setStatusNotice(null);
    setDraftInitialCategory('');
    setDraftInitialLanguage(null);
    setSelectedCategorySlug(null);
    setSelectedCategoryDisplayName(null);
    setSelectedSlug(slug);
    setActiveDiff(null);
    setMode('read');
    window.location.hash = buildHash({ slug }, urlLangState);
    if (sectionId) {
      const scrollToAnchor = () => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      };
      requestAnimationFrame(() => {
        scrollToAnchor();
        window.setTimeout(scrollToAnchor, 90);
      });
    }
  };

  const openCategory = (categoryNameOrSlug: string) => {
    if (!categoriesEnabled) return;
    const catSlug = slugifyWikiTitle(categoryNameOrSlug);
    setConfirmingDelete(false);
    setStatusNotice(null);
    setDraftInitialCategory('');
    setDraftInitialLanguage(null);
    setSelectedSlug(null);
    setSelectedCategorySlug(catSlug);
    setSelectedCategoryDisplayName(categoryNameOrSlug);
    setActiveDiff(null);
    setMode('category');
    window.location.hash = buildHash({ categorySlug: catSlug }, urlLangState);
  };

  const openView = (nextMode: ViewMode, userTab?: UserTab) => {
    if (nextMode === 'recent' && !recentArticlesEnabled) return;
    if (nextMode === 'user') {
      setRequestedUserTab(
        userPageFullEnabled ? (userTab ?? 'profile') : 'privacy'
      );
    }
    setConfirmingDelete(false);
    setStatusNotice(null);
    setDraftInitialCategory('');
    setDraftInitialLanguage(null);
    setSelectedSlug(null);
    setSelectedCategorySlug(null);
    setSelectedCategoryDisplayName(null);
    setActiveDiff(null);
    setMode(nextMode);
    window.location.hash = buildHash({}, urlLangState);
  };

  const startCreatePage = (
    initialTitle = '',
    initialCategory = '',
    initialLanguage?: string
  ) => {
    if (!newPageLinkEnabled) return;
    if (isBlocked) {
      setStatusNotice(msg.blockedAccountNotice);
      return;
    }
    if (!canCreatePages) {
      setStatusNotice(msg.createRestrictedNotice);
      return;
    }
    setConfirmingDelete(false);
    setStatusNotice(null);
    setDraftInitialTitle(initialTitle);
    setDraftInitialCategory(categoriesEnabled ? initialCategory : '');
    setDraftInitialLanguage(
      initialLanguage ? initialLanguage.toUpperCase() : null
    );
    setSelectedSlug(null);
    setSelectedCategorySlug(null);
    setSelectedCategoryDisplayName(null);
    setActiveDiff(null);
    setMode('create');
    window.location.hash = buildHash({}, urlLangState);
  };

  const handleRandomArticle = () => {
    if (!randomArticleEnabled) return;
    setConfirmingDelete(false);
    setStatusNotice(null);
    if (languageScopedPages.length === 0) {
      setStatusNotice(msg.randomEmptyNotice);
      return;
    }
    const candidates =
      languageScopedPages.length > 1 && selectedSlug
        ? languageScopedPages.filter((p) => p.slug !== selectedSlug)
        : languageScopedPages;
    const randomIndex = Math.floor(Math.random() * candidates.length);
    navigateToSlug(candidates[randomIndex].slug);
  };

  const handleCreateSave = async (
    title: string,
    content: string,
    summary: string,
    language: string
  ) => {
    if (!user || isBlocked) {
      if (isBlocked) setStatusNotice(msg.blockedAccountNotice);
      return;
    }
    let botResult: BotPageExecutionResult | undefined;
    let citedNames: string[] = [];
    let adminDispatch: AdminNoticeDispatchSummary | undefined;
    const slug = await createWikiPage(user, title, content, summary, language, {
      skipAutoBotCheck: !botVerificationEnabled,
      userDirectory,
      onBotVerification: (res) => {
        botResult = res;
      },
      onUsersCited: (names) => {
        citedNames = names;
      },
      onAdminNoticesNotified: (summaryData) => {
        adminDispatch = summaryData;
      },
    });
    navigateToSlug(slug);
    const citeNotice =
      citedNames.length > 0
        ? ` Citações notificadas na discussão de: ${citedNames.join(', ')}.`
        : '';
    const adminNoticeText = adminDispatch
      ? ` ${
          adminDispatch.hasSpeedyDeletion
            ? 'Aviso de eliminação rápida'
            : 'Informação administrativa'
        } registrado na página de discussão do criador (${adminDispatch.targetAuthorName}).`
      : '';
    if (botResult) {
      if (botResult.status === 'updated' && botResult.addedTemplates.length > 0) {
        const talkInfo = botResult.talkNotified
          ? ' Um aviso foi registrado na sua página de discussão.'
          : '';
        setStatusNotice(
          `Artigo criado e verificado pelos bots: inserida(s) ${botResult.addedTemplates.join(', ')}.${talkInfo}${adminNoticeText}${citeNotice}`
        );
      } else if (botResult.status === 'clean') {
        setStatusNotice(
          `Artigo criado e aprovado na verificação automática pelos bots sem pendências.${adminNoticeText}${citeNotice}`
        );
      } else if (adminNoticeText || citeNotice) {
        setStatusNotice(`${adminNoticeText}${citeNotice}`.trim());
      }
    } else if (adminNoticeText || citeNotice) {
      setStatusNotice(`${adminNoticeText}${citeNotice}`.trim());
    }
  };

  const handleEditSave = async (
    title: string,
    content: string,
    summary: string,
    language: string
  ) => {
    if (!user || !selectedPage || isBlocked) {
      if (isBlocked) setStatusNotice(msg.blockedAccountNotice);
      return;
    }
    let citedNames: string[] = [];
    let adminDispatch: AdminNoticeDispatchSummary | undefined;
    await updateWikiPage(
      user,
      selectedPage,
      title,
      content,
      summary,
      language,
      'edit',
      {
        userDirectory,
        onUsersCited: (names) => {
          citedNames = names;
        },
        onAdminNoticesNotified: (summaryData) => {
          adminDispatch = summaryData;
        },
      }
    );
    setMode('read');
    const feedbackParts: string[] = [];
    if (adminDispatch) {
      feedbackParts.push(
        `${
          adminDispatch.hasSpeedyDeletion
            ? 'Aviso de eliminação rápida'
            : 'Aviso de informação administrativa'
        } inserido na discussão do criador (${adminDispatch.targetAuthorName}).`
      );
    }
    if (citedNames.length > 0) {
      feedbackParts.push(
        `Notificação de citação enviada para: ${citedNames.join(', ')}.`
      );
    }
    if (feedbackParts.length > 0) {
      setStatusNotice(`Alterações salvas. ${feedbackParts.join(' ')}`);
    }
  };

  const handleRestoreRevision = async (revision: WikiRevision) => {
    if (!user || !selectedPage || isBlocked) {
      if (isBlocked) setStatusNotice(msg.blockedAccountNotice);
      return;
    }
    let citedNames: string[] = [];
    let adminDispatch: AdminNoticeDispatchSummary | undefined;
    await updateWikiPage(
      user,
      selectedPage,
      revision.title,
      revision.content,
      `v${revision.version}`,
      selectedPage.language ?? urlLangState.lang,
      'restore',
      {
        userDirectory,
        onUsersCited: (names) => {
          citedNames = names;
        },
        onAdminNoticesNotified: (summaryData) => {
          adminDispatch = summaryData;
        },
      }
    );
    setMode('read');
    const feedbackParts: string[] = [];
    if (adminDispatch) {
      feedbackParts.push(
        `${
          adminDispatch.hasSpeedyDeletion
            ? 'Aviso de eliminação rápida'
            : 'Aviso de informação administrativa'
        } inserido na discussão do criador (${adminDispatch.targetAuthorName}).`
      );
    }
    if (citedNames.length > 0) {
      feedbackParts.push(
        `Notificação de citação enviada para: ${citedNames.join(', ')}.`
      );
    }
    if (feedbackParts.length > 0) {
      setStatusNotice(`Revisão restaurada. ${feedbackParts.join(' ')}`);
    }
  };

  const handleDeleteCurrentPage = async () => {
    if (!selectedPage || isBlocked) return;
    setDeleting(true);
    try {
      const revisions = await new Promise<WikiRevision[]>((resolve, reject) => {
        let settled = false;
        const unsub = subscribeToPageRevisions(
          selectedPage.slug,
          (items) => {
            if (!settled) {
              settled = true;
              unsub();
              resolve(items);
            }
          },
          (err) => {
            if (!settled) {
              settled = true;
              unsub();
              reject(err);
            }
          }
        );
      });
      await deleteWikiPage(
        selectedPage,
        revisions,
        isStaff && user ? { actor: user, actorRole: userRole } : undefined
      );
      navigateToSlug(null);
    } finally {
      setDeleting(false);
      setConfirmingDelete(false);
    }
  };

  const handleToggleLockCurrentPage = async () => {
    if (!user || !selectedPage || !isStaff || isBlocked) return;
    setTogglingLock(true);
    setStatusNotice(null);
    const nextLocked = !selectedPage.isLocked;
    try {
      await togglePageLock(user, userRole, selectedPage, nextLocked);
      setStatusNotice(
        nextLocked ? msg.pageProtectedNotice : msg.pageUnprotectedNotice
      );
    } catch (err) {
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setTogglingLock(false);
    }
  };

  const handleQuickAddCategory = async (rawCategoryName: string) => {
    if (!categoriesEnabled || !user || !selectedPage || isBlocked) return;
    const { content: nextContent, categoryName } = addCategoryToContent(
      selectedPage.content,
      rawCategoryName
    );
    if (!categoryName) return;

    if (nextContent !== selectedPage.content) {
      await updateWikiPage(
        user,
        selectedPage,
        selectedPage.title,
        nextContent,
        `+${msg.categoryPrefix}:${categoryName}`,
        selectedPage.language ?? urlLangState.lang,
        'edit'
      );
    }
    openCategory(categoryName);
  };

  const handleConfirmEssentialConsent = () => {
    setPrivacyConsent(savePrivacyConsent());
  };

  const handleResetPrivacyConsent = () => {
    try {
      window.localStorage.removeItem(PRIVACY_CONSENT_KEY);
    } catch {
      // Ignore storage access errors
    }
    setPrivacyConsent(null);
  };

  // Pre-Extension Wayback Machine Protection Gate:
  // Blocks web archiving / Wayback Machine environments strictly BEFORE loading extensions.
  if (!archiveProtection.allowed) {
    return (
      <div className="min-h-screen bg-[var(--wiki-bg)] text-[var(--wiki-text)] flex flex-col">
        <header className="border-b border-[var(--wiki-border)] bg-[var(--wiki-surface)]">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
            <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
              <WikiLogo className="w-8 h-8 shrink-0" />
              <span className="font-serif text-[1.35rem] font-normal tracking-tight text-[var(--wiki-text)]">
                MinimoWiki
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 lg:px-10 py-14 flex items-center justify-center">
          <section
            role="alert"
            aria-live="assertive"
            className="border border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] p-6 sm:p-8 max-w-lg w-full space-y-4"
          >
            <div className="flex items-center gap-3">
              <ShieldAlert
                className="w-5 h-5 text-[var(--wiki-alert-text)] shrink-0"
                aria-hidden="true"
              />
              <h1 className="font-serif text-xl font-normal text-[var(--wiki-alert-text)]">
                {msg.archiveBlockedTitle}
              </h1>
            </div>

            <p className="text-sm font-mono font-semibold text-[var(--wiki-alert-text)] bg-[var(--wiki-surface)] border border-[var(--wiki-alert-border)] px-3 py-2">
              {CHRONUS_DENIED_MESSAGE}
            </p>

            <p className="text-sm text-[var(--wiki-text)] leading-relaxed">
              {msg.archiveBlockedDesc}
            </p>

            {archiveProtection.reason && (
              <p className="text-xs text-[var(--wiki-text)] bg-[var(--wiki-surface)] border border-[var(--wiki-alert-border)] px-3 py-2 break-words">
                <strong>{msg.archiveBlockedReasonLabel}:</strong>{' '}
                {archiveProtection.reason}
              </p>
            )}

            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  const nextGuard = evaluateWaybackProtection();
                  setArchiveProtection(nextGuard);
                  if (nextGuard.allowed) {
                    setExtensionsStatus('loading');
                    setExtensionsLoadAttempt((prev) => prev + 1);
                  }
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{msg.archiveRetryBtn}</span>
              </button>
            </div>
          </section>
        </main>

        {!privacyConsent && (
          <WikiPrivacyNoticeBanner
            msg={msg}
            onAcceptEssential={handleConfirmEssentialConsent}
            onOpenLegal={(tab) => setLegalModalTab(tab)}
          />
        )}

        <WikiFooter msg={msg} onOpenLegal={(tab) => setLegalModalTab(tab)} />

        {legalModalTab && (
          <WikiLegalModal
            activeTab={legalModalTab}
            lang={urlLangState.lang}
            msg={msg}
            consentRecord={privacyConsent}
            onSelectTab={(tab) => setLegalModalTab(tab)}
            onConfirmEssential={handleConfirmEssentialConsent}
            onResetConsent={handleResetPrivacyConsent}
            onClose={() => setLegalModalTab(null)}
          />
        )}
      </div>
    );
  }

  // Extension Loader Gate:
  // Users can ONLY enter the site once system extensions have finished loading.
  if (extensionsStatus !== 'loaded') {
    return (
      <div className="min-h-screen bg-[var(--wiki-bg)] text-[var(--wiki-text)] flex flex-col">
        <header className="border-b border-[var(--wiki-border)] bg-[var(--wiki-surface)]">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
            <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
              <WikiLogo className="w-8 h-8 shrink-0" />
              <span className="font-serif text-[1.35rem] font-normal tracking-tight text-[var(--wiki-text)]">
                MinimoWiki
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 lg:px-10 py-14 flex items-center justify-center">
          <section
            role={extensionsStatus === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] p-6 sm:p-8 max-w-lg w-full space-y-4"
          >
            <div className="flex items-center gap-3">
              {extensionsStatus === 'error' ? (
                <AlertCircle
                  className="w-5 h-5 text-[var(--wiki-red-link)] shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <Loader2
                  className="w-5 h-5 text-[var(--wiki-accent)] animate-spin shrink-0"
                  aria-hidden="true"
                />
              )}
              <h1 className="font-serif text-xl font-normal text-[var(--wiki-text)]">
                {extensionsStatus === 'error'
                  ? msg.extensionsErrorTitle
                  : msg.extensionsLoadingTitle}
              </h1>
            </div>

            <p className="text-sm text-[var(--wiki-text-muted)] leading-relaxed">
              {extensionsStatus === 'error'
                ? msg.extensionsErrorDesc
                : msg.extensionsLoadingDesc}
            </p>

            {extensionsStatus === 'error' && extensionsLoadError && (
              <p className="text-xs font-mono text-[var(--wiki-alert-text)] bg-[var(--wiki-alert-bg)] border border-[var(--wiki-alert-border)] px-3 py-2 break-words">
                {extensionsLoadError}
              </p>
            )}

            {extensionsStatus === 'error' && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setExtensionsStatus('loading');
                    setExtensionsLoadAttempt((prev) => prev + 1);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{msg.extensionsRetryBtn}</span>
                </button>
              </div>
            )}
          </section>
        </main>

        {!privacyConsent && (
          <WikiPrivacyNoticeBanner
            msg={msg}
            onAcceptEssential={handleConfirmEssentialConsent}
            onOpenLegal={(tab) => setLegalModalTab(tab)}
          />
        )}

        <WikiFooter msg={msg} onOpenLegal={(tab) => setLegalModalTab(tab)} />

        {legalModalTab && (
          <WikiLegalModal
            activeTab={legalModalTab}
            lang={urlLangState.lang}
            msg={msg}
            consentRecord={privacyConsent}
            onSelectTab={(tab) => setLegalModalTab(tab)}
            onConfirmEssential={handleConfirmEssentialConsent}
            onResetConsent={handleResetPrivacyConsent}
            onClose={() => setLegalModalTab(null)}
          />
        )}
      </div>
    );
  }

  // Unauthenticated / Initial State:
  // Zero pages displayed, Wikipedia-inspired editorial shell, and ONLY the Google Login button.
  if (!user) {
    return (
      <div className="min-h-screen bg-[var(--wiki-bg)] text-[var(--wiki-text)] flex flex-col">
        <header className="border-b border-[var(--wiki-border)] bg-[var(--wiki-surface)]">
          <div className="max-w-[1440px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-4 sm:gap-8">
            <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
              <WikiLogo className="w-8 h-8 shrink-0" />
              <span className="font-serif text-[1.35rem] font-normal tracking-tight text-[var(--wiki-text)]">
                MinimoWiki
              </span>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <PWAInstallButton lang={urlLangState.lang} />
              <button
                type="button"
                onClick={() => void handleGoogleLogin()}
                disabled={!authReady || signingIn}
                className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium bg-[var(--wiki-surface)] text-[var(--wiki-text)] border border-[var(--wiki-border-strong)] hover:bg-[var(--wiki-surface-alt)] active:bg-[var(--wiki-surface-hover)] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <GoogleIcon />
                <span>{signingIn ? msg.signingIn : msg.signInWithGoogle}</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 lg:px-10 py-10">
          <div className="lg:pl-64 max-w-4xl">
            <h1 className="font-serif text-[2rem] leading-tight font-normal text-[var(--wiki-text)] border-b border-[var(--wiki-border-strong)] pb-1.5">
              MinimoWiki
            </h1>
            <p className="text-xs text-[var(--wiki-text-muted)] mt-1.5 mb-8">
              {msg.subtitleFallback}
            </p>

            {authError && (
              <div
                role="alert"
                className="mb-6 border border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] text-[var(--wiki-alert-text)] px-4 py-3 text-sm"
              >
                {authError}
              </div>
            )}

            <EmulatedSurfaceCanvas
              variant="entry"
              lang={urlLangState.lang}
              theme={activeTheme}
              retryLabel={msg.extensionsRetryBtn}
              className="max-w-2xl"
            />
          </div>
        </main>

        {!privacyConsent && (
          <WikiPrivacyNoticeBanner
            msg={msg}
            onAcceptEssential={handleConfirmEssentialConsent}
            onOpenLegal={(tab) => setLegalModalTab(tab)}
          />
        )}

        <WikiFooter msg={msg} onOpenLegal={(tab) => setLegalModalTab(tab)} />

        {legalModalTab && (
          <WikiLegalModal
            activeTab={legalModalTab}
            lang={urlLangState.lang}
            msg={msg}
            consentRecord={privacyConsent}
            onSelectTab={(tab) => setLegalModalTab(tab)}
            onConfirmEssential={handleConfirmEssentialConsent}
            onResetConsent={handleResetPrivacyConsent}
            onClose={() => setLegalModalTab(null)}
          />
        )}

        <OfflineIndicator lang={urlLangState.lang} />
      </div>
    );
  }

  const canEditSelected =
    !isBlocked &&
    selectedPage !== null &&
    (isStaff || (!selectedPage.isLocked && !wikiConfig.restrictEditsToStaff));

  const canDeleteSelected =
    !isBlocked &&
    selectedPage !== null &&
    (selectedPage.authorId === user.uid || isStaff);

  const openRootDirectory = () => {
    if (mode !== 'root-browser') {
      lastNonRootRef.current = {
        mode,
        slug: selectedSlug,
        userTab: requestedUserTab,
        adminTab: requestedAdminTab,
      };
    }
    openView('root-browser');
  };

  const navigateBackFromRoot = () => {
    const prev = lastNonRootRef.current;
    if (!prev) {
      navigateToSlug(null);
      return;
    }
    if (prev.mode === 'read' && prev.slug) {
      navigateToSlug(prev.slug);
    } else if (prev.mode === 'user') {
      openView('user', prev.userTab);
    } else if (prev.mode === 'admin') {
      setRequestedAdminTab(prev.adminTab);
      openView('admin');
    } else {
      openView(prev.mode);
    }
  };

  const openAdminSection = (tab: AdminSubSectionId, subPath = '/') => {
    if (!isStaff) return;
    setRequestedAdminTab(tab);
    if (tab !== 'overview') {
      pendingSubPathRef.current = {
        section: 'admin',
        adminTab: tab,
        subPath,
      };
    } else {
      pendingSubPathRef.current = null;
    }
    if (mode !== 'admin') {
      openView('admin');
    }
  };

  const navigateUnifiedPath = (rawPath: string): boolean => {
    const resolved = resolveUnifiedPath(rawPath, {
      canCreatePages,
      randomArticleEnabled,
      recentArticlesEnabled,
      isStaff,
      botVerificationEnabled,
    });
    if (!resolved) return false;
    if (resolved.target === 'root') {
      openRootDirectory();
      return true;
    }
    if (resolved.target === 'create') {
      startCreatePage('');
      return true;
    }
    if (resolved.target === 'random') {
      handleRandomArticle();
      return true;
    }
    if (resolved.target === 'home') {
      pendingSubPathRef.current = {
        section: 'home',
        subPath: resolved.subPath,
      };
      navigateToSlug(null);
      return true;
    }
    if (resolved.target === 'import-en') {
      pendingSubPathRef.current = {
        section: 'import-en',
        subPath: resolved.subPath,
      };
      openView('import-en');
      return true;
    }
    if (resolved.target === 'recent') {
      pendingSubPathRef.current = {
        section: 'recent',
        subPath: resolved.subPath,
      };
      openView('recent');
      return true;
    }
    if (resolved.target === 'user') {
      const lower = resolved.subPath.toLowerCase();
      let tab: UserTab = userPageFullEnabled ? 'profile' : 'privacy';
      if (userPageFullEnabled) {
        if (lower.startsWith('/discussao')) tab = 'talk';
        else if (lower.startsWith('/historico')) tab = 'edits';
        else if (lower.startsWith('/privacidade')) tab = 'privacy';
      }
      pendingSubPathRef.current = {
        section: 'user',
        subPath: resolved.subPath,
      };
      openView('user', tab);
      return true;
    }
    if (resolved.target === 'admin') {
      const tab = resolved.adminTab ?? 'overview';
      openAdminSection(tab, resolved.subPath);
      return true;
    }
    return false;
  };

  const consumePendingSubPath = (
    section: UnifiedNavSectionId,
    adminTab?: AdminSubSectionId
  ): string | null => {
    const cur = pendingSubPathRef.current;
    if (!cur || cur.section !== section) return null;
    if (adminTab && cur.adminTab && cur.adminTab !== adminTab) return null;
    pendingSubPathRef.current = null;
    return cur.subPath;
  };

  const activeUnifiedSection: UnifiedNavSectionId | 'root' =
    mode === 'root-browser'
      ? 'root'
      : mode === 'admin'
        ? 'admin'
        : mode === 'user'
          ? 'user'
          : mode === 'recent'
            ? 'recent'
            : mode === 'import-en'
              ? 'import-en'
              : mode === 'create'
                ? 'create'
                : 'home';

  const unifiedContextValue: WikiUnifiedBrowserContextValue = {
    isAvailable: true,
    rootItems: unifiedRootItems,
    adminFolders: unifiedAdminFolders,
    activeSection: activeUnifiedSection,
    activeAdminTab: requestedAdminTab,
    canNavigateBackHistory: lastNonRootRef.current !== null,
    openRootDirectory,
    navigateUnifiedPath,
    openAdminSection,
    navigateBackFromRoot,
    consumePendingSubPath,
  };

  return (
    <WikiUnifiedBrowserContext.Provider value={unifiedContextValue}>
    <div className="min-h-screen bg-[var(--wiki-bg)] text-[var(--wiki-text)] flex flex-col">
      <header className="border-b border-[var(--wiki-border)] bg-[var(--wiki-surface)]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigateToSlug(null)}
            className="flex items-center gap-3 whitespace-nowrap shrink-0 text-[var(--wiki-text)] hover:opacity-85 transition-opacity cursor-pointer"
          >
            <WikiLogo className="w-8 h-8 shrink-0" />
            <span className="font-serif text-[1.35rem] font-normal tracking-tight">
              MinimoWiki
            </span>
          </button>

          {navigationMenuEnabled && (
            <nav
              aria-label={msg.navigationHeading}
              className="hidden md:flex items-center gap-6 text-sm text-[var(--wiki-text-muted)]"
            >
              {canCreatePages && (
                <button
                  type="button"
                  onClick={() => startCreatePage('')}
                  className={`hover:text-[var(--wiki-text)] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'create' ? 'font-semibold text-[var(--wiki-text)]' : ''
                  }`}
                >
                  {msg.newPage}
                </button>
              )}
              {canCreatePages && (
                <button
                  type="button"
                  onClick={() => openView('import-en')}
                  className={`hover:text-[var(--wiki-text)] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'import-en' ? 'font-semibold text-[var(--wiki-text)]' : ''
                  }`}
                >
                  {msg.importEnArticles}
                </button>
              )}
              {randomArticleEnabled && (
                <button
                  type="button"
                  onClick={handleRandomArticle}
                  className="hover:text-[var(--wiki-text)] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {msg.randomArticle}
                </button>
              )}
              {recentArticlesEnabled && (
                <button
                  type="button"
                  onClick={() => openView('recent')}
                  className={`hover:text-[var(--wiki-text)] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'recent' ? 'font-semibold text-[var(--wiki-text)]' : ''
                  }`}
                >
                  {msg.recentArticles}
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  openView('user', userPageFullEnabled ? 'profile' : 'privacy')
                }
                className={`hover:text-[var(--wiki-text)] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'user' ? 'font-semibold text-[var(--wiki-text)]' : ''
                }`}
              >
                {userPageFullEnabled ? msg.userPage : msg.privacyDataLgpdLink}
              </button>
              {isStaff && (
                <button
                  type="button"
                  onClick={() => openView('admin')}
                  className={`hover:text-[var(--wiki-text)] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'admin' ? 'font-semibold text-[var(--wiki-text)]' : ''
                  }`}
                >
                  {msg.wikiAdmin}
                </button>
              )}
            </nav>
          )}

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <PWAInstallButton lang={urlLangState.lang} />
            {!navigationMenuEnabled && (
              <button
                type="button"
                onClick={() => openView('user', 'privacy')}
                className={`px-3 py-2 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] hover:bg-[var(--wiki-surface-alt)] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'user'
                    ? 'font-semibold text-[var(--wiki-text)]'
                    : 'text-[var(--wiki-accent)]'
                }`}
              >
                {msg.privacyDataLgpdLink}
              </button>
            )}
            {!navigationMenuEnabled && isStaff && (
              <button
                type="button"
                onClick={() => openView('admin')}
                className={`px-3 py-2 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] hover:bg-[var(--wiki-surface-alt)] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'admin'
                    ? 'font-semibold text-[var(--wiki-text)]'
                    : 'text-[var(--wiki-accent)]'
                }`}
              >
                {msg.wikiAdmin}
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {msg.signOut}
            </button>
          </div>
        </div>
        {navigationMenuEnabled && (
          <nav
            aria-label={msg.navigationHeading}
            className="md:hidden border-t border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs text-[var(--wiki-text-muted)]"
          >
            <button
              type="button"
              onClick={() => navigateToSlug(null)}
              className={`whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'read' && selectedPage === null
                  ? 'font-semibold text-[var(--wiki-text)]'
                  : 'text-[var(--wiki-accent)]'
              }`}
            >
              {msg.homePage}
            </button>
            {canCreatePages && (
              <button
                type="button"
                onClick={() => startCreatePage('')}
                className={`whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'create'
                    ? 'font-semibold text-[var(--wiki-text)]'
                    : 'text-[var(--wiki-accent)]'
                }`}
              >
                {msg.newPage}
              </button>
            )}
            {canCreatePages && (
              <button
                type="button"
                onClick={() => openView('import-en')}
                className={`whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'import-en'
                    ? 'font-semibold text-[var(--wiki-text)]'
                    : 'text-[var(--wiki-accent)]'
                }`}
              >
                {msg.importEnArticles}
              </button>
            )}
            {randomArticleEnabled && (
              <button
                type="button"
                onClick={handleRandomArticle}
                className="text-[var(--wiki-accent)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {msg.randomArticle}
              </button>
            )}
            {recentArticlesEnabled && (
              <button
                type="button"
                onClick={() => openView('recent')}
                className={`whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'recent'
                    ? 'font-semibold text-[var(--wiki-text)]'
                    : 'text-[var(--wiki-accent)]'
                }`}
              >
                {msg.recentArticles}
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                openView('user', userPageFullEnabled ? 'profile' : 'privacy')
              }
              className={`whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'user'
                  ? 'font-semibold text-[var(--wiki-text)]'
                  : 'text-[var(--wiki-accent)]'
              }`}
            >
              {userPageFullEnabled ? msg.userPage : msg.privacyDataLgpdLink}
            </button>
            {isStaff && (
              <button
                type="button"
                onClick={() => openView('admin')}
                className={`whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'admin'
                    ? 'font-semibold text-[var(--wiki-text)]'
                    : 'text-[var(--wiki-accent)]'
                }`}
              >
                {msg.wikiAdmin}
              </button>
            )}
          </nav>
        )}
      </header>

      <div className="flex-1 max-w-[1440px] w-full mx-auto px-6 lg:px-10 py-8 flex flex-col lg:flex-row gap-10">
        <aside className="lg:w-64 shrink-0 space-y-6">
          {searchBoxEnabled && (
            <div className="space-y-2">
              <label
                htmlFor="wiki-search-input"
                className="block text-xs font-semibold text-[var(--wiki-text-muted)]"
              >
                {msg.searchLabel}
              </label>
              <input
                id="wiki-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={msg.searchPlaceholder}
                className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-1.5 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] focus:ring-1 focus:ring-[var(--wiki-accent)]"
              />
              {urlLangState.hasExplicitUrlLang && (
                <p className="text-xs text-[var(--wiki-text-muted)]">
                  {msg.filteringByLanguage}:{' '}
                  <strong className="font-mono text-[var(--wiki-text)]">
                    {urlLangState.lang}
                  </strong>
                </p>
              )}
            </div>
          )}

          {navigationMenuEnabled ? (
            <nav
              aria-label={msg.navigationHeading}
              className={`${searchBoxEnabled ? 'border-t border-[var(--wiki-border)] pt-4' : ''} space-y-2`}
            >
              <h2 className="text-xs font-semibold text-[var(--wiki-text-muted)] mb-2">
                {msg.navigationHeading}
              </h2>
              <ul className="space-y-1.5 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => navigateToSlug(null)}
                    className={`text-left hover:underline whitespace-nowrap cursor-pointer ${
                      mode === 'read' && selectedPage === null
                        ? 'font-semibold text-[var(--wiki-text)]'
                        : 'text-[var(--wiki-accent)]'
                    }`}
                  >
                    {msg.homePage}
                  </button>
                </li>
                {canCreatePages && (
                  <li>
                    <button
                      type="button"
                      onClick={() => startCreatePage('')}
                      className={`text-left hover:underline whitespace-nowrap cursor-pointer ${
                        mode === 'create'
                          ? 'font-semibold text-[var(--wiki-text)]'
                          : 'text-[var(--wiki-accent)]'
                      }`}
                    >
                      {msg.newPage}
                    </button>
                  </li>
                )}
                {canCreatePages && (
                  <li>
                    <button
                      type="button"
                      onClick={() => openView('import-en')}
                      className={`text-left hover:underline whitespace-nowrap cursor-pointer ${
                        mode === 'import-en'
                          ? 'font-semibold text-[var(--wiki-text)]'
                          : 'text-[var(--wiki-accent)]'
                      }`}
                    >
                      {msg.importEnArticles}
                    </button>
                  </li>
                )}
                {randomArticleEnabled && (
                  <li>
                    <button
                      type="button"
                      onClick={handleRandomArticle}
                      className="text-left text-[var(--wiki-accent)] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      {msg.randomArticle}
                    </button>
                  </li>
                )}
                {recentArticlesEnabled && (
                  <li>
                    <button
                      type="button"
                      onClick={() => openView('recent')}
                      className={`text-left hover:underline whitespace-nowrap cursor-pointer ${
                        mode === 'recent'
                          ? 'font-semibold text-[var(--wiki-text)]'
                          : 'text-[var(--wiki-accent)]'
                      }`}
                    >
                      {msg.recentArticles}
                    </button>
                  </li>
                )}
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      openView(
                        'user',
                        userPageFullEnabled ? 'profile' : 'privacy'
                      )
                    }
                    className={`text-left hover:underline whitespace-nowrap cursor-pointer ${
                      mode === 'user'
                        ? 'font-semibold text-[var(--wiki-text)]'
                        : 'text-[var(--wiki-accent)]'
                    }`}
                  >
                    {userPageFullEnabled ? msg.userPage : msg.privacyDataLgpdLink}
                  </button>
                </li>
                {isStaff && (
                  <li>
                    <button
                      type="button"
                      onClick={() => openView('admin')}
                      className={`text-left hover:underline whitespace-nowrap cursor-pointer ${
                        mode === 'admin'
                          ? 'font-semibold text-[var(--wiki-text)]'
                          : 'text-[var(--wiki-accent)]'
                      }`}
                    >
                      {msg.wikiAdmin}
                    </button>
                  </li>
                )}
              </ul>
            </nav>
          ) : (
            <div
              className={`${searchBoxEnabled ? 'border-t border-[var(--wiki-border)] pt-4' : ''} space-y-2`}
            >
              <h2 className="text-xs font-semibold text-[var(--wiki-text-muted)] mb-2">
                {msg.privacyDataLgpdLink}
              </h2>
              <ul className="space-y-1.5 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => openView('user', 'privacy')}
                    className={`text-left hover:underline cursor-pointer ${
                      mode === 'user'
                        ? 'font-semibold text-[var(--wiki-text)]'
                        : 'text-[var(--wiki-accent)]'
                    }`}
                  >
                    {msg.privacyDataLgpdLink}
                  </button>
                </li>
                {isStaff && (
                  <li>
                    <button
                      type="button"
                      onClick={() => openView('admin')}
                      className={`text-left hover:underline cursor-pointer ${
                        mode === 'admin'
                          ? 'font-semibold text-[var(--wiki-text)]'
                          : 'text-[var(--wiki-accent)]'
                      }`}
                    >
                      {msg.wikiAdmin}
                    </button>
                  </li>
                )}
              </ul>
            </div>
          )}

          {sidebarLanguagesEnabled && (
            <div className="border-t border-[var(--wiki-border)] pt-4 space-y-2">
              <h2 className="text-xs font-semibold text-[var(--wiki-text-muted)]">
                {msg.languageHeading}
              </h2>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <button
                  type="button"
                  onClick={() => handleLanguageSwitch(null)}
                  className={`hover:underline whitespace-nowrap cursor-pointer ${
                    !urlLangState.hasExplicitUrlLang
                      ? 'font-semibold text-[var(--wiki-text)]'
                      : 'text-[var(--wiki-accent)]'
                  }`}
                >
                  {msg.allLanguages}
                </button>
                {SUPPORTED_LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => handleLanguageSwitch(l.code)}
                    className={`font-mono hover:underline whitespace-nowrap cursor-pointer ${
                      urlLangState.hasExplicitUrlLang &&
                      urlLangState.lang === l.code
                        ? 'font-semibold text-[var(--wiki-text)]'
                        : 'text-[var(--wiki-accent)]'
                    }`}
                  >
                    {l.code}
                  </button>
                ))}
              </div>
            </div>
          )}

          {sidebarPagesEnabled && (
            <div className="border-t border-[var(--wiki-border)] pt-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-[var(--wiki-text-muted)] tabular-nums">
                  {msg.pagesHeading} ({filteredPages.length})
                </h2>
              </div>

              {!pagesLoaded ? (
                <p className="text-xs text-[var(--wiki-text-muted)]">{msg.loading}</p>
              ) : filteredPages.length === 0 ? (
                <p className="text-xs text-[var(--wiki-text-muted)]">
                  {languageScopedPages.length === 0
                    ? msg.noPagesYet
                    : msg.noPagesFound}
                </p>
              ) : (
                <ul className="space-y-1.5 text-sm">
                  {filteredPages.map((p) => {
                    const isActive =
                      selectedSlug === p.slug &&
                      (mode === 'read' ||
                        mode === 'source' ||
                        mode === 'edit' ||
                        mode === 'history');
                    return (
                      <li key={p.id}>
                        <button
                          type="button"
                          onClick={() => navigateToSlug(p.slug)}
                          className={`text-left w-full truncate hover:underline cursor-pointer ${
                            isActive
                              ? 'font-semibold text-[var(--wiki-text)]'
                              : 'text-[var(--wiki-accent)]'
                          }`}
                        >
                          {p.title}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {sidebarCategoriesEnabled && categoriesIndex.length > 0 && (
            <div className="border-t border-[var(--wiki-border)] pt-4 space-y-2.5">
              <h2 className="text-xs font-semibold text-[var(--wiki-text-muted)] tabular-nums">
                {msg.categoriesLabel} ({categoriesIndex.length})
              </h2>
              <ul className="space-y-1.5 text-sm">
                {categoriesIndex.map((cat) => {
                  const isActive =
                    mode === 'category' && selectedCategorySlug === cat.slug;
                  return (
                    <li key={cat.slug}>
                      <button
                        type="button"
                        onClick={() => openCategory(cat.name)}
                        className={`text-left w-full truncate hover:underline cursor-pointer tabular-nums ${
                          isActive
                            ? 'font-semibold text-[var(--wiki-text)]'
                            : 'text-[var(--wiki-accent)]'
                        }`}
                      >
                        {cat.name} ({cat.pages.length})
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </aside>

        <main className="flex-1 min-w-0">
          {isBlocked && myBlock && (
            <section
              role="alert"
              className="max-w-4xl mb-6 border border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] text-[var(--wiki-alert-text)] px-5 py-4 space-y-2"
            >
              <div className="flex items-center gap-2 font-serif text-lg font-normal">
                <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
                <h2>{msg.blockedAccountTitle}</h2>
              </div>
              <p className="text-sm text-[var(--wiki-text)] leading-relaxed">
                {msg.blockedAccountNotice}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--wiki-text)] tabular-nums">
                <span>
                  <strong>{msg.blockedUntilLabel}:</strong>{' '}
                  {formatDateTime(myBlock.blockedUntil, locale)}
                </span>
                <span>
                  <strong>{msg.blockedByLabel}:</strong> {myBlock.blockedByName}
                </span>
                <span>
                  <strong>{msg.blockedReasonLabel}:</strong> {myBlock.reason}
                </span>
              </div>
            </section>
          )}

          {showFirstWelcome && (
            <section
              role="status"
              className="max-w-4xl mb-6 border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] p-5 flex flex-wrap items-start justify-between gap-4"
            >
              <div className="space-y-1 max-w-2xl">
                <h2 className="font-serif text-lg font-normal text-[var(--wiki-text)]">
                  {msg.welcomeTitle}
                </h2>
                <p className="text-sm text-[var(--wiki-text-muted)] leading-relaxed">
                  {msg.welcomeBody}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFirstWelcome(false)}
                className="text-xs text-[var(--wiki-accent)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                {msg.close}
              </button>
            </section>
          )}

          {statusNotice && (
            <div
              role="status"
              className="max-w-4xl mb-6 border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] px-4 py-3 text-sm text-[var(--wiki-text)] flex items-center justify-between gap-4"
            >
              <span>{statusNotice}</span>
              <button
                type="button"
                onClick={() => setStatusNotice(null)}
                className="text-xs text-[var(--wiki-accent)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                {msg.close}
              </button>
            </div>
          )}

          {mode === 'create' && canCreatePages && (
            <WikiEditor
              mode="create"
              initialTitle={draftInitialTitle}
              initialCategory={draftInitialCategory}
              activeLang={draftInitialLanguage ?? urlLangState.lang}
              msg={msg}
              pagesBySlug={pagesBySlug}
              userDirectory={userDirectory}
              categoriesEnabled={categoriesEnabled}
              templatesEnabled={templatesEnabled}
              canCreateMissingPages={canCreatePages}
              onSave={handleCreateSave}
              onCancel={() => navigateToSlug(null)}
              onNavigateSlug={navigateToSlug}
              onCreateMissingPage={startCreatePage}
              onNavigateCategory={openCategory}
              onOpenDiff={openPageDiff}
            />
          )}

          {mode === 'user' && (
            <WikiUserPage
              user={user}
              userRole={userRole}
              isBlocked={isBlocked}
              onlyPrivacyMode={!userPageFullEnabled}
              requestedTab={requestedUserTab}
              categoriesEnabled={categoriesEnabled}
              templatesEnabled={templatesEnabled}
              canCreateMissingPages={canCreatePages}
              activeLang={urlLangState.lang}
              msg={msg}
              pages={pages}
              pagesBySlug={pagesBySlug}
              userDirectory={userDirectory}
              onNavigateSlug={navigateToSlug}
              onCreateMissingPage={startCreatePage}
              onOpenAdmin={() => openView('admin')}
              onOpenLegal={(tab) => setLegalModalTab(tab)}
              buildDiffHref={buildPageDiffHref}
              onOpenDiff={openPageDiff}
            />
          )}

          {mode === 'import-en' && canCreatePages && (
            <WikiEnglishImporter
              user={user}
              canCreatePages={canCreatePages}
              isBlocked={isBlocked}
              activeLang={urlLangState.lang}
              pages={pages}
              pagesBySlug={pagesBySlug}
              categoriesEnabled={categoriesEnabled}
              templatesEnabled={templatesEnabled}
              botVerificationEnabled={botVerificationEnabled}
              msg={msg}
              onNavigateSlug={navigateToSlug}
              onCreateMissingPage={startCreatePage}
              onNavigateCategory={openCategory}
              onNotify={(notice) => setStatusNotice(notice)}
            />
          )}

          {mode === 'root-browser' && (
            <WikiUnifiedRootExplorer msg={msg} />
          )}

          {mode === 'admin' && isStaff && (
            <WikiAdminPage
              user={user}
              userRole={userRole}
              pages={pages}
              wikiConfig={wikiConfig}
              extensionsConfig={extensionsConfig}
              canCreatePages={canCreatePages}
              isBlocked={isBlocked}
              categoriesEnabled={categoriesEnabled}
              activeLang={urlLangState.lang}
              msg={msg}
              requestedTab={requestedAdminTab}
              onTabChange={setRequestedAdminTab}
              onNavigateSlug={navigateToSlug}
              onCreateMissingPage={startCreatePage}
              onNavigateCategory={openCategory}
              onOpenDiff={openPageDiff}
            />
          )}

          {mode === 'recent' && recentArticlesEnabled && (
            <WikiRecentArticlesBrowser
              recentPages={recentPages}
              pagesLoaded={pagesLoaded}
              canCreatePages={canCreatePages}
              urlLang={urlLangState.lang}
              hasExplicitUrlLang={urlLangState.hasExplicitUrlLang}
              locale={locale}
              msg={msg}
              extractExcerpt={extractExcerpt}
              onNavigateSlug={navigateToSlug}
              onCreatePage={() => startCreatePage('')}
            />
          )}

          {mode === 'category' && categoriesEnabled && activeCategoryEntry !== null && (
            <div className="max-w-4xl space-y-6">
              <div className="border-b border-[var(--wiki-border-strong)] pb-1.5 flex flex-wrap items-baseline justify-between gap-4">
                <div>
                  <h1 className="font-serif text-[2rem] leading-tight font-normal text-[var(--wiki-text)]">
                    {msg.categoryPrefix}:{activeCategoryEntry.name}
                  </h1>
                  <p className="text-xs text-[var(--wiki-text-muted)] mt-1 tabular-nums">
                    {msg.categorySubtitlePrefix} · {activeCategoryEntry.pages.length}
                  </p>
                </div>
                {canCreatePages && (
                  <button
                    type="button"
                    onClick={() => startCreatePage('', activeCategoryEntry.name)}
                    className="px-4 py-2 text-sm font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {msg.createPageInCategory}
                  </button>
                )}
              </div>

              {activeCategoryEntry.pages.length === 0 ? (
                <section className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-6 max-w-2xl space-y-3">
                  <p className="text-sm text-[var(--wiki-text-muted)]">
                    {msg.noPagesInCategory}
                  </p>
                  {canCreatePages && (
                    <button
                      type="button"
                      onClick={() => startCreatePage('', activeCategoryEntry.name)}
                      className="px-4 py-2 text-sm font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {msg.createPageInCategory}
                    </button>
                  )}
                </section>
              ) : (
                <div className="divide-y divide-[var(--wiki-border)] border-t border-b border-[var(--wiki-border)]">
                  {activeCategoryEntry.pages.map((p) => {
                    const pageCats = extractCategories(p.content);
                    return (
                      <article key={p.id} className="py-4 space-y-1.5">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h2 className="font-serif text-lg font-normal">
                            <button
                              type="button"
                              onClick={() => navigateToSlug(p.slug)}
                              className="text-[var(--wiki-accent)] hover:text-[var(--wiki-accent-hover)] hover:underline text-left cursor-pointer"
                            >
                              {p.title}
                            </button>
                          </h2>
                          <span className="text-xs font-mono text-[var(--wiki-text-muted)] tabular-nums">
                            {p.language ?? 'PT'} · v{p.version}
                          </span>
                        </div>
                        <p className="text-sm text-[var(--wiki-text)] leading-relaxed max-w-2xl text-justify">
                          {extractExcerpt(p.content)}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--wiki-text-muted)] tabular-nums">
                          <span>
                            {msg.byLabel} {p.lastEditorName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {msg.updatedOn} {formatDate(p.updatedAt, locale)}
                          </span>
                          {p.isLocked && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{msg.protectedPage}</span>
                            </>
                          )}
                        </div>
                        {pageCats.length > 0 && (
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--wiki-text-muted)] pt-0.5">
                            <span className="font-medium text-[var(--wiki-text)]">
                              {msg.categoriesLabel}:
                            </span>
                            {pageCats.map((cat, idx) => (
                              <span
                                key={slugifyWikiTitle(cat)}
                                className="inline-flex items-center gap-2"
                              >
                                {idx > 0 && (
                                  <span aria-hidden="true" className="text-[var(--wiki-border-strong)]">
                                    |
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openCategory(cat)}
                                  className="text-[var(--wiki-accent)] hover:underline cursor-pointer"
                                >
                                  {cat}
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {mode === 'read' && selectedPage === null && (
            <div className="max-w-[1380px] space-y-6">
              <div className="border-b border-[var(--wiki-border-strong)] pb-1.5 flex flex-wrap items-baseline justify-between gap-4">
                <div>
                  <h1 className="font-serif text-[2rem] leading-tight font-normal text-[var(--wiki-text)]">
                    MinimoWiki
                  </h1>
                  <p className="text-xs text-[var(--wiki-text-muted)] mt-1">
                    {urlLangState.hasExplicitUrlLang &&
                    urlLangState.lang !== 'PT'
                      ? msg.subtitleFallback
                      : wikiConfig.siteSubtitle}
                  </p>
                </div>
                {canCreatePages && (
                  <button
                    type="button"
                    onClick={() => startCreatePage('')}
                    className="px-4 py-2 text-sm font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {msg.newPage}
                  </button>
                )}
              </div>

              {wikiConfig.welcomeNotice.trim() && (
                <aside className="max-w-4xl border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] px-5 py-4 text-sm text-[var(--wiki-text)] leading-relaxed">
                  {sanitizeRestrictedLinksInText(wikiConfig.welcomeNotice).sanitized}
                </aside>
              )}

              <EmulatedSurfaceCanvas
                variant="portal"
                lang={urlLangState.lang}
                theme={activeTheme}
                retryLabel={msg.extensionsRetryBtn}
                className="max-w-2xl"
              />

              {!pagesLoaded ? (
                <p className="text-sm text-[var(--wiki-text-muted)]">{msg.loadingPages}</p>
              ) : filteredPages.length === 0 ? (
                <section className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-5 sm:p-6 max-w-2xl space-y-3">
                  <h2 className="font-serif text-xl font-normal text-[var(--wiki-text)]">
                    {msg.noPagesTitle}
                  </h2>
                  {canCreatePages && (
                    <button
                      type="button"
                      onClick={() => startCreatePage('')}
                      className="px-4 py-2 text-sm font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {msg.createFirstPage}
                    </button>
                  )}
                </section>
              ) : (
                <WikiMainIndexBrowser
                  pages={filteredPages}
                  categoriesEnabled={categoriesEnabled}
                  urlLang={urlLangState.lang}
                  hasExplicitUrlLang={urlLangState.hasExplicitUrlLang}
                  locale={locale}
                  msg={msg}
                  extractExcerpt={extractExcerpt}
                  onNavigateSlug={navigateToSlug}
                  onOpenCategory={openCategory}
                />
              )}
            </div>
          )}

          {mode === 'read' && selectedPage !== null && (
            <article className="max-w-4xl space-y-5">
              <header className="space-y-3">
                <h1 className="font-serif text-[2rem] leading-tight font-normal text-[var(--wiki-text)] border-b border-[var(--wiki-border-strong)] pb-1.5">
                  {selectedPage.title}
                </h1>

                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--wiki-border)] text-sm">
                  <div className="flex items-center gap-5 overflow-x-auto">
                    <button
                      type="button"
                      onClick={() => navigateToSlug(selectedPage.slug)}
                      className="pb-2 border-b-2 border-[var(--wiki-accent)] font-medium text-[var(--wiki-text)] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {msg.readTab}
                    </button>
                    <button
                      type="button"
                      onClick={() => openPageSource(selectedPage.slug)}
                      className="pb-2 border-b-2 border-transparent text-[var(--wiki-accent)] hover:border-[var(--wiki-border-strong)] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {msg.sourceTab}
                    </button>
                    {canEditSelected && (
                      <button
                        type="button"
                        onClick={() => setMode('edit')}
                        className="pb-2 border-b-2 border-transparent text-[var(--wiki-accent)] hover:border-[var(--wiki-border-strong)] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {msg.editTab}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openPageHistory(selectedPage.slug)}
                      className="pb-2 border-b-2 border-transparent text-[var(--wiki-accent)] hover:border-[var(--wiki-border-strong)] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {msg.historyTab}
                    </button>
                  </div>

                  {(isStaff || canDeleteSelected) && (
                    <div className="pb-2 flex flex-wrap items-center gap-4">
                      {isStaff && (
                        <button
                          type="button"
                          disabled={togglingLock}
                          onClick={() => void handleToggleLockCurrentPage()}
                          className="inline-flex items-center gap-1 text-xs text-[var(--wiki-accent)] hover:underline disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {selectedPage.isLocked ? (
                            <Unlock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span>
                            {togglingLock
                              ? msg.updatingProtection
                              : selectedPage.isLocked
                                ? msg.unprotectPage
                                : msg.protectPage}
                          </span>
                        </button>
                      )}

                      {canDeleteSelected && (
                        <div className="flex items-center gap-3">
                          {!confirmingDelete ? (
                            <button
                              type="button"
                              onClick={() => setConfirmingDelete(true)}
                              className="text-xs text-[var(--wiki-red-link)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              {msg.deletePage}
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                disabled={deleting}
                                onClick={() => void handleDeleteCurrentPage()}
                                className="text-xs font-medium text-[var(--wiki-red-link)] hover:underline disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                {deleting ? msg.deleting : msg.confirmDelete}
                              </button>
                              <button
                                type="button"
                                disabled={deleting}
                                onClick={() => setConfirmingDelete(false)}
                                className="text-xs text-[var(--wiki-text-muted)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                {msg.cancel}
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--wiki-text-muted)] tabular-nums">
                  <span>{msg.fromMinimoWiki}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {msg.authorLabel}: {selectedPage.authorName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {msg.lastEditedBy} {selectedPage.lastEditorName}{' '}
                    {msg.onDate} {formatDate(selectedPage.updatedAt, locale)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedPage.language ?? 'PT'}</span>
                  <span aria-hidden="true">·</span>
                  <span>v{selectedPage.version}</span>
                  {selectedPage.isLocked && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-medium text-[var(--wiki-text)]">
                        <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                        {msg.protectedPage}
                      </span>
                    </>
                  )}
                </div>
              </header>

              {selectedPage.isLocked && (
                <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] px-4 py-2.5 text-xs text-[var(--wiki-text-muted)] flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 shrink-0 text-[var(--wiki-text-muted)]" aria-hidden="true" />
                  <span>{msg.protectedNotice}</span>
                </div>
              )}

              <WikiRenderer
                content={selectedPage.content}
                pagesBySlug={pagesBySlug}
                currentLang={selectedPage.language ?? urlLangState.lang}
                pageTitle={selectedPage.title}
                currentPageSlug={selectedPage.slug}
                totalArticlesCount={pages.length}
                categoriesEnabled={categoriesEnabled}
                templatesEnabled={templatesEnabled}
                canCreateMissingPages={canCreatePages}
                onNavigateSlug={navigateToSlug}
                onCreateMissingPage={(missingTitle) =>
                  startCreatePage(
                    missingTitle,
                    '',
                    selectedPage.language ?? urlLangState.lang
                  )
                }
                onNavigateCategory={openCategory}
                onOpenDiff={openPageDiff}
                onQuickAddCategory={
                  canEditSelected && categoriesEnabled
                    ? handleQuickAddCategory
                    : undefined
                }
                referencingPages={referencingPages}
                backlinksHeading={msg.backlinksHeading}
                categoriesLabel={msg.categoriesLabel}
                addCategoryLabel={msg.addCategoryBtn}
                categoryPlaceholder={msg.categoryInputPlaceholder}
              />
            </article>
          )}

          {mode === 'source' && selectedPage !== null && (
            <section
              className={`space-y-5 ${
                sourceLayout === 'split' ? 'max-w-[1400px]' : 'max-w-4xl'
              }`}
            >
              <header className="space-y-3">
                <h1 className="font-serif text-[2rem] leading-tight font-normal text-[var(--wiki-text)] border-b border-[var(--wiki-border-strong)] pb-1.5">
                  {selectedPage.title}
                </h1>

                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--wiki-border)] text-sm">
                  <div className="flex items-center gap-5 overflow-x-auto">
                    <button
                      type="button"
                      onClick={() => navigateToSlug(selectedPage.slug)}
                      className="pb-2 border-b-2 border-transparent text-[var(--wiki-accent)] hover:border-[var(--wiki-border-strong)] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {msg.readTab}
                    </button>
                    <button
                      type="button"
                      onClick={() => openPageSource(selectedPage.slug)}
                      className="pb-2 border-b-2 border-[var(--wiki-accent)] font-medium text-[var(--wiki-text)] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {msg.sourceTab}
                    </button>
                    {canEditSelected && (
                      <button
                        type="button"
                        onClick={() => setMode('edit')}
                        className="pb-2 border-b-2 border-transparent text-[var(--wiki-accent)] hover:border-[var(--wiki-border-strong)] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {msg.editTab}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openPageHistory(selectedPage.slug)}
                      className="pb-2 border-b-2 border-transparent text-[var(--wiki-accent)] hover:border-[var(--wiki-border-strong)] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {msg.historyTab}
                    </button>
                  </div>

                  <div className="pb-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSourceLayout('split')}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        sourceLayout === 'split'
                          ? 'border-[var(--wiki-accent)] bg-[var(--wiki-surface-alt)] font-semibold text-[var(--wiki-text)]'
                          : 'border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)]'
                      }`}
                    >
                      <Columns2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{msg.sideBySideTab}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSourceLayout('code')}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        sourceLayout === 'code'
                          ? 'border-[var(--wiki-accent)] bg-[var(--wiki-surface-alt)] font-semibold text-[var(--wiki-text)]'
                          : 'border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)]'
                      }`}
                    >
                      <FileCode2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{msg.codeOnlyMode}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSourceLayout('formatted')}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        sourceLayout === 'formatted'
                          ? 'border-[var(--wiki-accent)] bg-[var(--wiki-surface-alt)] font-semibold text-[var(--wiki-text)]'
                          : 'border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)]'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{msg.formattedOnlyMode}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyArticleSource(selectedPage.content)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:border-[var(--wiki-accent)] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {sourceCopied ? (
                        <Check className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>{sourceCopied ? msg.copiedBtn : msg.copyCodeBtn}</span>
                    </button>
                  </div>
                </div>
              </header>

              <div
                className={
                  sourceLayout === 'split'
                    ? 'grid grid-cols-1 xl:grid-cols-2 gap-6 items-start'
                    : 'space-y-4'
                }
              >
                {(sourceLayout === 'split' || sourceLayout === 'code') && (
                  <div className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] overflow-hidden">
                    <div className="px-3.5 py-2 border-b border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] flex items-center justify-between gap-2 text-xs text-[var(--wiki-text-muted)]">
                      <span className="font-mono font-semibold text-[var(--wiki-text)]">
                        {msg.codeOnlyMode} · v{selectedPage.version} ({selectedPage.language ?? 'PT'})
                      </span>
                      <span className="tabular-nums">
                        {selectedPage.content.split('\n').length} linhas
                      </span>
                    </div>
                    <div className="max-h-[70vh] overflow-auto font-mono text-[13px] leading-[1.6]">
                      <table className="w-full border-collapse">
                        <tbody>
                          {selectedPage.content.split('\n').map((lineText, idx) => (
                            <tr
                              key={idx}
                              className="hover:bg-[var(--wiki-surface-alt)] align-top"
                            >
                              <td className="w-11 select-none text-right pr-3 pl-2 py-0.5 text-[11px] text-[var(--wiki-text-muted)] border-r border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] tabular-nums">
                                {idx + 1}
                              </td>
                              <td className="pl-3 pr-4 py-0.5 whitespace-pre-wrap break-words text-[var(--wiki-text)]">
                                {lineText || '\u00A0'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {(sourceLayout === 'split' || sourceLayout === 'formatted') && (
                  <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-5 min-w-0">
                    <div className="pb-2 mb-4 border-b border-[var(--wiki-border)] text-xs font-semibold text-[var(--wiki-text-muted)]">
                      {msg.formattedOnlyMode}
                    </div>
                    <WikiRenderer
                      content={selectedPage.content}
                      pagesBySlug={pagesBySlug}
                      currentLang={selectedPage.language ?? urlLangState.lang}
                      pageTitle={selectedPage.title}
                      currentPageSlug={selectedPage.slug}
                      totalArticlesCount={pages.length}
                      categoriesEnabled={categoriesEnabled}
                      templatesEnabled={templatesEnabled}
                      canCreateMissingPages={canCreatePages}
                      onNavigateSlug={navigateToSlug}
                      onCreateMissingPage={(missingTitle) =>
                        startCreatePage(
                          missingTitle,
                          '',
                          selectedPage.language ?? urlLangState.lang
                        )
                      }
                      onNavigateCategory={openCategory}
                      onOpenDiff={openPageDiff}
                      referencingPages={referencingPages}
                      backlinksHeading={msg.backlinksHeading}
                      categoriesLabel={msg.categoriesLabel}
                    />
                  </div>
                )}
              </div>
            </section>
          )}

          {mode === 'edit' && selectedPage !== null && (
            <div className="space-y-4">
              <div className="max-w-4xl flex items-center gap-5 overflow-x-auto border-b border-[var(--wiki-border)] text-sm">
                <button
                  type="button"
                  onClick={() => navigateToSlug(selectedPage.slug)}
                  className="pb-2 border-b-2 border-transparent text-[var(--wiki-accent)] hover:border-[var(--wiki-border-strong)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {msg.readTab}
                </button>
                <button
                  type="button"
                  onClick={() => openPageSource(selectedPage.slug)}
                  className="pb-2 border-b-2 border-transparent text-[var(--wiki-accent)] hover:border-[var(--wiki-border-strong)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {msg.sourceTab}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveDiff(null);
                    setMode('edit');
                  }}
                  className="pb-2 border-b-2 border-[var(--wiki-accent)] font-medium text-[var(--wiki-text)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {msg.editTab}
                </button>
                <button
                  type="button"
                  onClick={() => openPageHistory(selectedPage.slug)}
                  className="pb-2 border-b-2 border-transparent text-[var(--wiki-accent)] hover:border-[var(--wiki-border-strong)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {msg.historyTab}
                </button>
              </div>
              <WikiEditor
                mode="edit"
                activeLang={urlLangState.lang}
                msg={msg}
                existingPage={selectedPage}
                pagesBySlug={pagesBySlug}
                userDirectory={userDirectory}
                categoriesEnabled={categoriesEnabled}
                templatesEnabled={templatesEnabled}
                canCreateMissingPages={canCreatePages}
                onSave={handleEditSave}
                onCancel={() => navigateToSlug(selectedPage.slug)}
                onNavigateSlug={navigateToSlug}
                onCreateMissingPage={(missingTitle) =>
                  startCreatePage(
                    missingTitle,
                    '',
                    selectedPage.language ?? urlLangState.lang
                  )
                }
                onNavigateCategory={openCategory}
                onOpenDiff={openPageDiff}
              />
            </div>
          )}

          {mode === 'history' && selectedPage !== null && (
            <div className="space-y-4">
              <div className="max-w-5xl flex items-center gap-5 overflow-x-auto border-b border-[var(--wiki-border)] text-sm">
                <button
                  type="button"
                  onClick={() => navigateToSlug(selectedPage.slug)}
                  className="pb-2 border-b-2 border-transparent text-[var(--wiki-accent)] hover:border-[var(--wiki-border-strong)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {msg.readTab}
                </button>
                <button
                  type="button"
                  onClick={() => openPageSource(selectedPage.slug)}
                  className="pb-2 border-b-2 border-transparent text-[var(--wiki-accent)] hover:border-[var(--wiki-border-strong)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {msg.sourceTab}
                </button>
                {canEditSelected && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDiff(null);
                      setMode('edit');
                    }}
                    className="pb-2 border-b-2 border-transparent text-[var(--wiki-accent)] hover:border-[var(--wiki-border-strong)] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {msg.editTab}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openPageHistory(selectedPage.slug)}
                  className="pb-2 border-b-2 border-[var(--wiki-accent)] font-medium text-[var(--wiki-text)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {msg.historyTab}
                </button>
              </div>
              <WikiHistory
                page={selectedPage}
                pagesBySlug={pagesBySlug}
                canRestore={canEditSelected}
                categoriesEnabled={categoriesEnabled}
                templatesEnabled={templatesEnabled}
                canCreateMissingPages={canCreatePages}
                activeDiff={activeDiff}
                buildDiffHref={(fromVer, toVer) =>
                  buildPageDiffHref(selectedPage.slug, fromVer, toVer)
                }
                onSelectDiff={(fromVer, toVer) =>
                  openPageDiff(selectedPage.slug, fromVer, toVer)
                }
                onCloseDiff={() => openPageHistory(selectedPage.slug)}
                onRestore={handleRestoreRevision}
                onNavigateSlug={navigateToSlug}
                onCreateMissingPage={(missingTitle) =>
                  startCreatePage(
                    missingTitle,
                    '',
                    selectedPage.language ?? urlLangState.lang
                  )
                }
                onOpenDiff={openPageDiff}
              />
            </div>
          )}
        </main>
      </div>

      {!privacyConsent && (
        <WikiPrivacyNoticeBanner
          msg={msg}
          onAcceptEssential={handleConfirmEssentialConsent}
          onOpenLegal={(tab) => setLegalModalTab(tab)}
        />
      )}

      <WikiFooter
        categories={categoriesEnabled ? categoriesIndex : undefined}
        footerCategoriesLabel={msg.footerCategoriesLabel}
        onSelectCategory={openCategory}
        msg={msg}
        onOpenLegal={(tab) => setLegalModalTab(tab)}
        onGoHome={() => navigateToSlug(null)}
      />

      {legalModalTab && (
        <WikiLegalModal
          activeTab={legalModalTab}
          lang={urlLangState.lang}
          msg={msg}
          consentRecord={privacyConsent}
          onSelectTab={(tab) => setLegalModalTab(tab)}
          onConfirmEssential={handleConfirmEssentialConsent}
          onResetConsent={handleResetPrivacyConsent}
          onClose={() => setLegalModalTab(null)}
        />
      )}

      <OfflineIndicator lang={urlLangState.lang} />
    </div>
    </WikiUnifiedBrowserContext.Provider>
  );
}
