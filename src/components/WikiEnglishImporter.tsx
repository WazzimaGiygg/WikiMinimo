import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Check,
  ChevronRight,
  ExternalLink,
  Eye,
  FileCode2,
  FilePlus2,
  FileText,
  Folder,
  FolderOpen,
  Globe,
  LayoutGrid,
  Link2,
  List,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  useUnifiedBrowser,
  WikiUnifiedBreadcrumbPrefix,
  WikiUnifiedTreeWrapper,
} from '../context/WikiUnifiedBrowserContext';
import { stripSectionPrefix } from '../lib/wikiRootNavigation';
import {
  buildWikiMarkdownFromImportedArticle,
  CURATED_POPULAR_EN_ARTICLES,
  getExpectedWikiSlug,
  isWikipediaOrBlockedImportUrl,
  rewriteWikiMarkdownLanguage,
  type EnArticleSource,
  type EnImportProvider,
  type PopularEnArticleCandidate,
} from '../lib/enWikiImporter';
import { BLUEPRINT_LIMITS } from '../lib/firebase';
import {
  SUPPORTED_LANGUAGES,
  type TranslationMessages,
} from '../lib/i18n';
import {
  CHRONUS_DENIED_MESSAGE,
  sanitizeRestrictedLinksInText,
} from '../lib/wikimediaNetwork';
import { formatBytesCompact } from '../lib/wikiDatabaseBrowser';
import { createWikiPage, type BotPageExecutionResult } from '../lib/wikiService';
import type { WikiPage } from '../types/wiki';
import { WikiRenderer } from './WikiRenderer';

interface WikiEnglishImporterProps {
  user: User;
  canCreatePages: boolean;
  isBlocked: boolean;
  activeLang?: string;
  pages: WikiPage[];
  pagesBySlug: Map<string, WikiPage>;
  categoriesEnabled: boolean;
  templatesEnabled?: boolean;
  botVerificationEnabled?: boolean;
  msg: TranslationMessages;
  onNavigateSlug: (slug: string) => void;
  onCreateMissingPage: (title: string, category?: string, lang?: string) => void;
  onNavigateCategory: (category: string) => void;
  onNotify?: (message: string) => void;
}

type ImporterFolderPath =
  | '/'
  | '/mais-lidos-ao-vivo'
  | '/enciclopedia-popular'
  | '/importar-por-url';

type ViewLayout = 'details' | 'icons';
type SortField = 'name' | 'type' | 'status' | 'size';

interface DraftWikiImport {
  title: string;
  summary: string;
  content: string;
  language: string;
  url: string;
  publisher: string;
  sources: EnArticleSource[];
}

interface ImporterFsItem {
  id: string;
  name: string;
  displayName: string;
  subtitle: string;
  path: string;
  kind: 'folder' | 'article-file' | 'config-file';
  typeLabel: 'Pasta' | 'Arquivo de artigo' | 'Arquivo de configuração';
  statusLabel: string;
  candidate?: PopularEnArticleCandidate;
  existingPage?: WikiPage;
  sizeBytes: number;
}

const PROVIDER_LABELS: Record<EnImportProvider, string> = {
  crossref: 'Crossref · Mais citados',
  hn: 'Hacker News · Tendências Web',
  devto: 'DEV.to · Artigos em Inglês',
  arxiv: 'arXiv · Artigos Científicos',
  encyclopedia: 'Enciclopédia · Fontes Primárias',
};

const MAX_BATCH_IMPORT = 10;

function normalizeTargetLang(raw?: string): string {
  const upper = (raw || 'EN').trim().toUpperCase();
  if (SUPPORTED_LANGUAGES.some((lang) => lang.code === upper)) {
    return upper;
  }
  return 'EN';
}

function toSafeWikiFilename(title: string, fallback: string): string {
  const slug = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return `${slug || fallback}.wiki`;
}

function normalizeImporterPath(raw: string): ImporterFolderPath {
  const cleaned = raw.trim().toLowerCase().replace(/\/+$/, '');
  if (!cleaned || cleaned === '/') return '/';
  if (cleaned === '/mais-lidos-ao-vivo' || cleaned === 'mais-lidos-ao-vivo') {
    return '/mais-lidos-ao-vivo';
  }
  if (
    cleaned === '/enciclopedia-popular' ||
    cleaned === 'enciclopedia-popular'
  ) {
    return '/enciclopedia-popular';
  }
  if (cleaned === '/importar-por-url' || cleaned === 'importar-por-url') {
    return '/importar-por-url';
  }
  return '/mais-lidos-ao-vivo';
}

export function WikiEnglishImporter({
  user,
  canCreatePages,
  isBlocked,
  activeLang,
  pagesBySlug,
  categoriesEnabled,
  templatesEnabled = true,
  botVerificationEnabled = true,
  msg,
  onNavigateSlug,
  onCreateMissingPage,
  onNavigateCategory,
  onNotify,
}: WikiEnglishImporterProps) {
  const unified = useUnifiedBrowser();
  const inAdmin = unified.activeSection === 'admin';
  const sectionPrefix = inAdmin
    ? '/administracao/importar-artigos'
    : '/importar-artigos';

  const [targetLang, setTargetLang] = useState<string>(() =>
    normalizeTargetLang(activeLang)
  );
  const [historyStack, setHistoryStack] = useState<ImporterFolderPath[]>([
    '/mais-lidos-ao-vivo',
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const currentPath = historyStack[historyIndex] ?? '/mais-lidos-ao-vivo';
  const fullDisplayPath = `${sectionPrefix}${currentPath === '/' ? '' : currentPath}`;

  const [sourceFilter, setSourceFilter] = useState<
    'all' | 'crossref' | 'hn' | 'devto' | 'arxiv'
  >('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [liveItems, setLiveItems] = useState<PopularEnArticleCandidate[]>([]);
  const [loadingLive, setLoadingLive] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveLoadedOnce, setLiveLoadedOnce] = useState(false);

  const [curatedFilter, setCuratedFilter] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [fetchingUrl, setFetchingUrl] = useState(false);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [batchImporting, setBatchImporting] = useState(false);

  const [draft, setDraft] = useState<DraftWikiImport | null>(null);
  const [previewMode, setPreviewMode] = useState<'rendered' | 'source'>(
    'rendered'
  );
  const [publishingDraft, setPublishingDraft] = useState(false);

  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<{
    message: string;
    slug?: string;
  } | null>(null);

  const [selectedFsId, setSelectedFsId] = useState<string | null>(null);
  const [viewLayout, setViewLayout] = useState<ViewLayout>('details');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [editingAddress, setEditingAddress] = useState(false);
  const [addressDraft, setAddressDraft] = useState(
    `${sectionPrefix}/mais-lidos-ao-vivo`
  );

  useEffect(() => {
    const pendingSub = inAdmin
      ? unified.consumePendingSubPath('admin', 'import-en')
      : unified.consumePendingSubPath('import-en');
    if (pendingSub !== null) {
      const normalized = normalizeImporterPath(pendingSub);
      setHistoryStack([normalized]);
      setHistoryIndex(0);
    }
  }, [unified, inAdmin]);

  const navigateToPath = (rawTarget: string) => {
    const next = normalizeImporterPath(rawTarget);
    if (next === currentPath) return;
    setErrorBanner(null);
    setHistoryStack((prev) => [...prev.slice(0, historyIndex + 1), next]);
    setHistoryIndex((idx) => idx + 1);
  };

  const fetchLiveArticles = useCallback(
    async (
      source: 'all' | 'crossref' | 'hn' | 'devto' | 'arxiv',
      query: string
    ) => {
      setLoadingLive(true);
      setLiveError(null);
      try {
        const token = await user.getIdToken();
        const params = new URLSearchParams();
        params.set('source', source);
        if (query.trim()) {
          params.set('q', query.trim());
        }
        const res = await fetch(
          `/api/en-articles/popular?${params.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
        const data = (await res.json().catch(() => ({}))) as {
          items?: PopularEnArticleCandidate[];
          error?: string;
        };
        if (!res.ok) {
          throw new Error(
            data.error ||
              'Não foi possível consultar os artigos mais lidos da internet.'
          );
        }
        setLiveItems(Array.isArray(data.items) ? data.items : []);
        setSelectedIds(new Set());
      } catch (err) {
        setLiveError(
          err instanceof Error
            ? err.message
            : 'Serviço de busca ao vivo indisponível neste ambiente. Utilize a pasta enciclopedia-popular.'
        );
      } finally {
        setLoadingLive(false);
        setLiveLoadedOnce(true);
      }
    },
    [user]
  );

  useEffect(() => {
    if (
      currentPath === '/mais-lidos-ao-vivo' &&
      !liveLoadedOnce &&
      !loadingLive
    ) {
      void fetchLiveArticles(sourceFilter, searchTerm);
    }
  }, [
    currentPath,
    liveLoadedOnce,
    loadingLive,
    fetchLiveArticles,
    sourceFilter,
    searchTerm,
  ]);

  const filteredCurated = useMemo(() => {
    const q = curatedFilter.trim().toLowerCase();
    if (!q) return CURATED_POPULAR_EN_ARTICLES;
    return CURATED_POPULAR_EN_ARTICLES.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.publisher.toLowerCase().includes(q) ||
        item.categories.some((c) => c.toLowerCase().includes(q))
    );
  }, [curatedFilter]);

  const resolveCandidateWikiPayload = async (
    candidate: PopularEnArticleCandidate,
    langCode: string
  ): Promise<DraftWikiImport> => {
    const resolvedLang = normalizeTargetLang(langCode);
    const urlCheck = isWikipediaOrBlockedImportUrl(candidate.url);
    if (urlCheck.blocked) {
      throw new Error(urlCheck.message || CHRONUS_DENIED_MESSAGE);
    }

    if (candidate.readyWikiContent) {
      return {
        title: candidate.title.slice(0, BLUEPRINT_LIMITS.TITLE_MAX),
        summary: `Imported article (${resolvedLang}) from ${candidate.publisher}`.slice(
          0,
          BLUEPRINT_LIMITS.SUMMARY_MAX
        ),
        content: rewriteWikiMarkdownLanguage(
          candidate.readyWikiContent,
          resolvedLang
        ),
        language: resolvedLang,
        url: candidate.url,
        publisher: candidate.publisher,
        sources: candidate.sources,
      };
    }

    const token = await user.getIdToken();
    try {
      const res = await fetch('/api/en-articles/fetch-url', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          url: candidate.url,
          devtoId: candidate.devtoId,
          fallbackTitle: candidate.title,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        article?: {
          title: string;
          summary: string;
          publisher: string;
          url: string;
          wikiContent: string;
          sources: EnArticleSource[];
        };
        error?: string;
        message?: string;
      };

      if (res.status === 403) {
        throw new Error(data.message || data.error || CHRONUS_DENIED_MESSAGE);
      }

      if (res.ok && data.article) {
        return {
          title: data.article.title.slice(0, BLUEPRINT_LIMITS.TITLE_MAX),
          summary: `Imported article (${resolvedLang}) from ${data.article.publisher}`.slice(
            0,
            BLUEPRINT_LIMITS.SUMMARY_MAX
          ),
          content: rewriteWikiMarkdownLanguage(
            data.article.wikiContent,
            resolvedLang
          ),
          language: resolvedLang,
          url: data.article.url,
          publisher: data.article.publisher,
          sources: data.article.sources,
        };
      }
    } catch (err) {
      if (
        err instanceof Error &&
        err.message.includes(CHRONUS_DENIED_MESSAGE)
      ) {
        throw err;
      }
    }

    const fallbackWiki = buildWikiMarkdownFromImportedArticle({
      title: candidate.title,
      leadSummary: candidate.summary,
      bodySectionsText: `== Overview ==\n${candidate.summary}\n\n== Reference Record ==\n* **Source Portal:** [${candidate.url} ${candidate.publisher}]\n* **Popularity:** ${candidate.popularityLabel}`,
      author: candidate.author,
      publisher: candidate.publisher,
      publishedAt: candidate.publishedAt,
      primaryUrl: candidate.url,
      sources: candidate.sources,
      categories: candidate.categories,
      language: resolvedLang,
    });

    return {
      title: candidate.title.slice(0, BLUEPRINT_LIMITS.TITLE_MAX),
      summary: `Imported article (${resolvedLang}) from ${candidate.publisher}`.slice(
        0,
        BLUEPRINT_LIMITS.SUMMARY_MAX
      ),
      content: fallbackWiki,
      language: resolvedLang,
      url: candidate.url,
      publisher: candidate.publisher,
      sources: candidate.sources,
    };
  };

  const handleOpenPreviewForCandidate = async (
    candidate: PopularEnArticleCandidate
  ) => {
    setErrorBanner(null);
    setSuccessBanner(null);
    setBusyItemId(candidate.id);
    try {
      const payload = await resolveCandidateWikiPayload(candidate, targetLang);
      setDraft(payload);
      setPreviewMode('rendered');
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'Erro ao preparar pré-visualização do artigo.'
      );
    } finally {
      setBusyItemId(null);
    }
  };

  const handleDirectImportCandidate = async (
    candidate: PopularEnArticleCandidate
  ) => {
    if (!canCreatePages || isBlocked) {
      setErrorBanner(
        isBlocked ? msg.blockedAccountNotice : msg.createRestrictedNotice
      );
      return;
    }

    const chosenLang = normalizeTargetLang(targetLang);
    setErrorBanner(null);
    setSuccessBanner(null);
    setBusyItemId(candidate.id);
    try {
      const expectedSlug = getExpectedWikiSlug(candidate.title, chosenLang);
      if (pagesBySlug.has(expectedSlug)) {
        setSuccessBanner({
          message: `O artigo "${candidate.title}" já existe no banco de dados (${chosenLang}).`,
          slug: expectedSlug,
        });
        return;
      }

      const payload = await resolveCandidateWikiPayload(candidate, chosenLang);
      let botRes: BotPageExecutionResult | undefined;
      const createdSlug = await createWikiPage(
        user,
        payload.title,
        payload.content,
        payload.summary,
        chosenLang,
        {
          skipAutoBotCheck: !botVerificationEnabled,
          onBotVerification: (res) => {
            botRes = res;
          },
        }
      );
      const botNote =
        botRes?.status === 'updated' && botRes.addedTemplates.length > 0
          ? ` Bots inseriram: ${botRes.addedTemplates.join(', ')}.`
          : botRes?.status === 'clean'
            ? ' Aprovado na verificação automática dos bots.'
            : '';
      const text = `Artigo "${payload.title}" importado para o idioma ${chosenLang} e salvo no banco de dados com fontes.${botNote}`;
      setSuccessBanner({ message: text, slug: createdSlug });
      onNotify?.(text);
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'Erro ao importar artigo para o banco de dados.'
      );
    } finally {
      setBusyItemId(null);
    }
  };

  const handleBatchImport = async (candidates: PopularEnArticleCandidate[]) => {
    if (!canCreatePages || isBlocked) {
      setErrorBanner(
        isBlocked ? msg.blockedAccountNotice : msg.createRestrictedNotice
      );
      return;
    }

    const chosenLang = normalizeTargetLang(targetLang);
    const targets = candidates
      .filter((c) => selectedIds.has(c.id))
      .slice(0, MAX_BATCH_IMPORT);
    if (targets.length === 0) return;

    setErrorBanner(null);
    setSuccessBanner(null);
    setBatchImporting(true);

    let importedCount = 0;
    let skippedCount = 0;
    let lastSlug: string | undefined;
    const errors: string[] = [];

    try {
      for (const item of targets) {
        const expectedSlug = getExpectedWikiSlug(item.title, chosenLang);
        if (pagesBySlug.has(expectedSlug)) {
          skippedCount += 1;
          lastSlug = expectedSlug;
          continue;
        }
        try {
          const payload = await resolveCandidateWikiPayload(item, chosenLang);
          const slug = await createWikiPage(
            user,
            payload.title,
            payload.content,
            payload.summary,
            chosenLang,
            { skipAutoBotCheck: !botVerificationEnabled }
          );
          importedCount += 1;
          lastSlug = slug;
        } catch (err) {
          if (err instanceof Error && err.message.startsWith('Já existe')) {
            skippedCount += 1;
          } else {
            errors.push(
              `${item.title}: ${err instanceof Error ? err.message : 'erro desconhecido'}`
            );
          }
        }
      }

      setSelectedIds(new Set());
      if (importedCount > 0 || skippedCount > 0) {
        const summaryMsg = `Importação concluída: ${importedCount} artigo(s) salvo(s) no banco (${chosenLang})${
          skippedCount > 0 ? `, ${skippedCount} já existente(s)` : ''
        }.`;
        setSuccessBanner({ message: summaryMsg, slug: lastSlug });
        onNotify?.(summaryMsg);
      }
      if (errors.length > 0) {
        setErrorBanner(errors.slice(0, 3).join(' | '));
      }
    } finally {
      setBatchImporting(false);
    }
  };

  const handleFetchCustomUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner(null);
    setSuccessBanner(null);

    const trimmed = customUrl.trim();
    if (!trimmed) {
      setErrorBanner('Informe a URL de um artigo em inglês para importar.');
      return;
    }

    const urlCheck = isWikipediaOrBlockedImportUrl(trimmed);
    if (urlCheck.blocked) {
      setErrorBanner(urlCheck.message || CHRONUS_DENIED_MESSAGE);
      return;
    }

    setFetchingUrl(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/en-articles/fetch-url', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ url: trimmed }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        article?: {
          title: string;
          summary: string;
          publisher: string;
          url: string;
          wikiContent: string;
          sources: EnArticleSource[];
        };
        error?: string;
        message?: string;
      };

      if (!res.ok || !data.article) {
        throw new Error(
          data.message ||
            data.error ||
            'Não foi possível converter a URL informada.'
        );
      }

      const chosenLang = normalizeTargetLang(targetLang);
      setDraft({
        title: data.article.title.slice(0, BLUEPRINT_LIMITS.TITLE_MAX),
        summary: `Imported article (${chosenLang}) from ${data.article.publisher}`.slice(
          0,
          BLUEPRINT_LIMITS.SUMMARY_MAX
        ),
        content: rewriteWikiMarkdownLanguage(
          data.article.wikiContent,
          chosenLang
        ),
        language: chosenLang,
        url: data.article.url,
        publisher: data.article.publisher,
        sources: data.article.sources,
      });
      setPreviewMode('rendered');
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'Erro ao ler o artigo externo para conversão Wiki.'
      );
    } finally {
      setFetchingUrl(false);
    }
  };

  const handlePublishDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (!canCreatePages || isBlocked) {
      setErrorBanner(
        isBlocked ? msg.blockedAccountNotice : msg.createRestrictedNotice
      );
      return;
    }

    setErrorBanner(null);
    setSuccessBanner(null);
    const titleCheck = sanitizeRestrictedLinksInText(draft.title);
    const contentCheck = sanitizeRestrictedLinksInText(draft.content);
    if (!titleCheck.sanitized.trim() || !contentCheck.sanitized.trim()) {
      setErrorBanner('Título e conteúdo Wiki são obrigatórios.');
      return;
    }

    const chosenLang = normalizeTargetLang(draft.language);
    setPublishingDraft(true);
    try {
      let botRes: BotPageExecutionResult | undefined;
      const createdSlug = await createWikiPage(
        user,
        titleCheck.sanitized.trim(),
        rewriteWikiMarkdownLanguage(
          contentCheck.sanitized.trim(),
          chosenLang
        ),
        draft.summary.trim() ||
          `Imported article (${chosenLang} · ${draft.publisher})`,
        chosenLang,
        {
          skipAutoBotCheck: !botVerificationEnabled,
          onBotVerification: (res) => {
            botRes = res;
          },
        }
      );
      const botNote =
        botRes?.status === 'updated' && botRes.addedTemplates.length > 0
          ? ` Bots inseriram: ${botRes.addedTemplates.join(', ')}.`
          : botRes?.status === 'clean'
            ? ' Verificado pelos bots sem pendências.'
            : '';
      const notice = `Artigo "${titleCheck.sanitized.trim()}" publicado em versão Wiki (${chosenLang}) no banco de dados.${botNote}`;
      setSuccessBanner({ message: notice, slug: createdSlug });
      onNotify?.(notice);
      setDraft(null);
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar o artigo importado.'
      );
    } finally {
      setPublishingDraft(false);
    }
  };

  const toggleSelected = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else if (next.size < MAX_BATCH_IMPORT) {
        next.add(id);
      }
      return next;
    });
  };

  const chosenLang = normalizeTargetLang(targetLang);

  const activeCandidates = useMemo(() => {
    if (currentPath === '/mais-lidos-ao-vivo') return liveItems;
    if (currentPath === '/enciclopedia-popular') return filteredCurated;
    return [];
  }, [currentPath, liveItems, filteredCurated]);

  const fsItems = useMemo<ImporterFsItem[]>(() => {
    if (currentPath === '/') {
      return [
        {
          id: 'dir-live',
          name: 'mais-lidos-ao-vivo',
          displayName: 'Mais lidos da Internet (Ao Vivo)',
          subtitle: 'Crossref, Hacker News, DEV.to e arXiv',
          path: '/mais-lidos-ao-vivo',
          kind: 'folder',
          typeLabel: 'Pasta',
          statusLabel: `${liveItems.length} itens`,
          sizeBytes: 0,
        },
        {
          id: 'dir-encyclopedia',
          name: 'enciclopedia-popular',
          displayName: 'Enciclopédia (Temas Populares)',
          subtitle: 'Acervo enciclopédico com fontes primárias',
          path: '/enciclopedia-popular',
          kind: 'folder',
          typeLabel: 'Pasta',
          statusLabel: `${CURATED_POPULAR_EN_ARTICLES.length} itens`,
          sizeBytes: 0,
        },
        {
          id: 'dir-url',
          name: 'importar-por-url',
          displayName: 'Importar por URL',
          subtitle: 'Conversor direto de URL pública para página Wiki',
          path: '/importar-por-url',
          kind: 'folder',
          typeLabel: 'Pasta',
          statusLabel: '1 arquivo',
          sizeBytes: 0,
        },
      ];
    }

    if (currentPath === '/importar-por-url') {
      return [
        {
          id: 'cfg-url-importer',
          name: 'conversor-url.cfg',
          displayName: 'Conversor de URL Pública para Wiki',
          subtitle:
            customUrl.trim() || 'Informe a URL pública no painel ao lado',
          path: '/importar-por-url/conversor-url.cfg',
          kind: 'config-file',
          typeLabel: 'Arquivo de configuração',
          statusLabel: customUrl.trim() ? 'URL informada' : 'Pronto',
          sizeBytes: Math.max(96, new Blob([customUrl]).size + 64),
        },
      ];
    }

    return activeCandidates.map((item) => {
      const expectedSlug = getExpectedWikiSlug(item.title, chosenLang);
      const existingPage = pagesBySlug.get(expectedSlug);
      const filename = toSafeWikiFilename(item.title, item.id);
      return {
        id: item.id,
        name: filename,
        displayName: item.title,
        subtitle: `${PROVIDER_LABELS[item.provider]} · ${item.publisher}`,
        path: `${currentPath}/${filename}`,
        kind: 'article-file',
        typeLabel: 'Arquivo de artigo',
        statusLabel: existingPage
          ? `Já no Wiki (${chosenLang})`
          : `Disponível (${item.popularityLabel})`,
        candidate: item,
        existingPage,
        sizeBytes: Math.max(
          256,
          new Blob([`${item.title}\n${item.summary}\n${item.readyWikiContent ?? ''}`])
            .size
        ),
      };
    });
  }, [
    currentPath,
    liveItems.length,
    customUrl,
    activeCandidates,
    chosenLang,
    pagesBySlug,
  ]);

  const sortedFsItems = useMemo(() => {
    return [...fsItems].sort((a, b) => {
      if (a.kind === 'folder' && b.kind !== 'folder') return -1;
      if (a.kind !== 'folder' && b.kind === 'folder') return 1;
      let cmp = 0;
      if (sortField === 'name') cmp = a.name.localeCompare(b.name, 'pt-BR');
      else if (sortField === 'type')
        cmp = a.typeLabel.localeCompare(b.typeLabel, 'pt-BR');
      else if (sortField === 'status')
        cmp = a.statusLabel.localeCompare(b.statusLabel, 'pt-BR');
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
  }, [fullDisplayPath, currentPath, sortedFsItems]);

  const selectedFsItem = useMemo(
    () => sortedFsItems.find((i) => i.id === selectedFsId) ?? null,
    [sortedFsItems, selectedFsId]
  );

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

  const handleOpenFsItem = (item: ImporterFsItem) => {
    if (item.kind === 'folder') {
      navigateToPath(item.path as ImporterFolderPath);
      return;
    }
    if (item.existingPage) {
      onNavigateSlug(item.existingPage.slug);
      return;
    }
    if (item.candidate) {
      void handleOpenPreviewForCandidate(item.candidate);
    }
  };

  const selectableItems = activeCandidates.filter(
    (item) => !pagesBySlug.has(getExpectedWikiSlug(item.title, chosenLang))
  );

  const draftTargetSlug = draft
    ? getExpectedWikiSlug(draft.title, draft.language)
    : '';
  const draftConflictPage = draftTargetSlug
    ? pagesBySlug.get(draftTargetSlug)
    : undefined;

  return (
    <div className="max-w-[1380px] space-y-6">
      <header className="space-y-3">
        <div className="border-b border-[var(--wiki-border-strong)] pb-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-[2rem] leading-tight font-normal text-[var(--wiki-text)]">
              {msg.importEnArticles}
            </h1>
            <p className="text-xs text-[var(--wiki-text-muted)] mt-1">
              Navegador de arquivos de importação com fontes externas classificadas como <strong className="text-[var(--wiki-text)]">Arquivo de artigo</strong> (<code className="font-mono text-[11px]">.wiki</code>), mantendo seleção em lote, pré-visualização e idioma de destino.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label
              htmlFor="importer-target-language"
              className="text-xs font-semibold text-[var(--wiki-text-muted)]"
            >
              Idioma de destino:
            </label>
            <select
              id="importer-target-language"
              value={chosenLang}
              onChange={(e) => {
                const nextLang = normalizeTargetLang(e.target.value);
                setTargetLang(nextLang);
                setSelectedIds(new Set());
                setDraft((prev) =>
                  prev
                    ? {
                        ...prev,
                        language: nextLang,
                        content: rewriteWikiMarkdownLanguage(
                          prev.content,
                          nextLang
                        ),
                      }
                    : null
                );
              }}
              className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs font-medium text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.code} — {lang.label}
                </option>
              ))}
            </select>
            <span className="font-mono text-xs border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] px-2.5 py-1 text-[var(--wiki-text)]">
              Destino: Banco Wiki ({chosenLang})
            </span>
          </div>
        </div>

        <aside className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] px-4 py-3 text-xs text-[var(--wiki-text-muted)] flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-[var(--wiki-alert-text)] shrink-0 mt-0.5" />
          <span>
            <strong className="text-[var(--wiki-text)]">
              Exclusão rigorosa ativa:
            </strong>{' '}
            artigos da Wikipédia, Wikimedia Foundation, MediaWiki, redes sociais (Reddit/Quora), arquivos da web e mensageiros são recusados automaticamente (<span className="font-mono">{CHRONUS_DENIED_MESSAGE}</span>).
          </span>
        </aside>
      </header>

      {errorBanner && (
        <div
          role="alert"
          className="border border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] text-[var(--wiki-alert-text)] px-4 py-3 text-sm"
        >
          {errorBanner}
        </div>
      )}

      {successBanner && (
        <div
          role="status"
          className="border border-[var(--wiki-success-text)] bg-[var(--wiki-success-bg)] text-[var(--wiki-success-text)] px-4 py-3 text-sm flex flex-wrap items-center justify-between gap-3"
        >
          <span>{successBanner.message}</span>
          {successBanner.slug && (
            <button
              type="button"
              onClick={() => onNavigateSlug(successBanner.slug!)}
              className="text-xs font-semibold text-[var(--wiki-success-text)] underline cursor-pointer whitespace-nowrap"
            >
              Abrir artigo importado
            </button>
          )}
        </div>
      )}

      {/* Preserved Full Draft Preview & Edit Form */}
      {draft && (
        <form
          onSubmit={(e) => void handlePublishDraft(e)}
          className="border border-[var(--wiki-accent)] bg-[var(--wiki-surface-alt)] p-5 space-y-4"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[var(--wiki-border)] pb-2">
            <div>
              <h2 className="font-serif text-xl font-normal text-[var(--wiki-text)]">
                Pré-visualizar & Publicar em Versão Wiki ({draft.language})
              </h2>
              <p className="text-xs text-[var(--wiki-text-muted)] mt-0.5">
                Identificador previsto:{' '}
                <span className="font-mono text-[var(--wiki-text)]">
                  {draftTargetSlug}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="text-xs text-[var(--wiki-text-muted)] hover:underline cursor-pointer"
            >
              Fechar pré-visualização
            </button>
          </div>

          {draftConflictPage && (
            <div className="border border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] text-[var(--wiki-alert-text)] px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
              <span>
                Já existe um artigo com o identificador{' '}
                <span className="font-mono">{draftConflictPage.slug}</span>.
                Altere o título ou o idioma de destino abaixo para salvar como um novo artigo ou abra o existente.
              </span>
              <button
                type="button"
                onClick={() => onNavigateSlug(draftConflictPage.slug)}
                className="underline font-semibold cursor-pointer"
              >
                Abrir existente
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label
                htmlFor="import-draft-title"
                className="block text-xs font-semibold text-[var(--wiki-text-muted)]"
              >
                Título do artigo ({draft.language})
              </label>
              <input
                id="import-draft-title"
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.TITLE_MAX}
                value={draft.title}
                onChange={(e) =>
                  setDraft({ ...draft, title: e.target.value })
                }
                className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="import-draft-language"
                className="block text-xs font-semibold text-[var(--wiki-text-muted)]"
              >
                Idioma no MinimoWiki
              </label>
              <select
                id="import-draft-language"
                value={draft.language}
                onChange={(e) => {
                  const nextLang = normalizeTargetLang(e.target.value);
                  setDraft({
                    ...draft,
                    language: nextLang,
                    content: rewriteWikiMarkdownLanguage(
                      draft.content,
                      nextLang
                    ),
                  });
                }}
                className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.code} — {lang.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="import-draft-summary"
                className="block text-xs font-semibold text-[var(--wiki-text-muted)]"
              >
                Resumo editorial da importação
              </label>
              <input
                id="import-draft-summary"
                type="text"
                maxLength={BLUEPRINT_LIMITS.SUMMARY_MAX}
                value={draft.summary}
                onChange={(e) =>
                  setDraft({ ...draft, summary: e.target.value })
                }
                className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--wiki-border-strong)]">
              <div className="flex items-center gap-1 text-sm">
                <button
                  type="button"
                  onClick={() => setPreviewMode('rendered')}
                  className={`px-3 py-1.5 border-b-2 transition-colors cursor-pointer ${
                    previewMode === 'rendered'
                      ? 'border-[var(--wiki-accent)] text-[var(--wiki-text)] font-medium bg-[var(--wiki-surface)]'
                      : 'border-transparent text-[var(--wiki-accent)]'
                  }`}
                >
                  Pré-visualização Wiki
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('source')}
                  className={`px-3 py-1.5 border-b-2 transition-colors cursor-pointer ${
                    previewMode === 'source'
                      ? 'border-[var(--wiki-accent)] text-[var(--wiki-text)] font-medium bg-[var(--wiki-surface)]'
                      : 'border-transparent text-[var(--wiki-accent)]'
                  }`}
                >
                  Editar código Wiki
                </button>
              </div>
              <span className="text-xs text-[var(--wiki-text-muted)] tabular-nums">
                {draft.content.length}/{BLUEPRINT_LIMITS.CONTENT_MAX} caracteres
              </span>
            </div>

            {previewMode === 'source' ? (
              <textarea
                value={draft.content}
                maxLength={BLUEPRINT_LIMITS.CONTENT_MAX}
                onChange={(e) =>
                  setDraft({ ...draft, content: e.target.value })
                }
                rows={14}
                className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] p-3.5 font-mono text-xs text-[var(--wiki-text)] leading-relaxed focus:outline-none focus:border-[var(--wiki-accent)]"
              />
            ) : (
              <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-5 max-h-[460px] overflow-y-auto">
                <WikiRenderer
                  content={draft.content}
                  pagesBySlug={pagesBySlug}
                  currentLang={draft.language}
                  categoriesEnabled={categoriesEnabled}
                  templatesEnabled={templatesEnabled}
                  canCreateMissingPages={canCreatePages}
                  onNavigateSlug={onNavigateSlug}
                  onCreateMissingPage={(t) =>
                    onCreateMissingPage(t, '', draft.language)
                  }
                  onNavigateCategory={onNavigateCategory}
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={
                publishingDraft ||
                Boolean(draftConflictPage) ||
                !canCreatePages ||
                isBlocked
              }
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {publishingDraft ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <FilePlus2 className="w-4 h-4 shrink-0" />
              )}
              <span>
                {publishingDraft
                  ? 'Salvando no banco...'
                  : `Publicar no MinimoWiki (${draft.language})`}
              </span>
            </button>
            <button
              type="button"
              disabled={publishingDraft}
              onClick={() => setDraft(null)}
              className="px-4 py-2 text-sm font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {msg.cancel}
            </button>
          </div>
        </form>
      )}

      {/* OS File Explorer */}
      <div className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] shadow-sm overflow-hidden">
        {/* OS Toolbar */}
        <div className="bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border-strong)] px-3 py-2 flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => historyIndex > 0 && setHistoryIndex((i) => i - 1)}
              disabled={historyIndex <= 0}
              title="Voltar"
              aria-label="Voltar"
              className="p-1.5 border border-[var(--wiki-border)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] disabled:opacity-40 cursor-pointer disabled:cursor-default"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                historyIndex < historyStack.length - 1 &&
                setHistoryIndex((i) => i + 1)
              }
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
                    if (inAdmin) {
                      unified.openAdminSection('overview', '/');
                    } else {
                      unified.openRootDirectory();
                    }
                  }
                  return;
                }
                navigateToPath('/');
              }}
              disabled={!unified.isAvailable && currentPath === '/'}
              title={
                currentPath === '/' && unified.isAvailable
                  ? inAdmin
                    ? 'Subir para /administracao'
                    : 'Subir para a raiz de navegação (/)'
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
                  aria-label="Caminho no importador"
                  className="w-full border border-[var(--wiki-accent)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs font-mono text-[var(--wiki-text)] focus:outline-none"
                />
              </form>
            ) : (
              <div className="flex items-center justify-between border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs">
                <div className="flex items-center gap-1 flex-wrap overflow-hidden">
                  <WikiUnifiedBreadcrumbPrefix
                    sectionSlug="importar-artigos"
                    adminSubSlug={inAdmin ? 'importar-artigos' : undefined}
                    onResetLocalRoot={() => navigateToPath('/')}
                  />
                  {currentPath !== '/' && (
                    <span className="flex items-center gap-1 min-w-0">
                      <ChevronRight className="w-3 h-3 text-[var(--wiki-text-muted)] shrink-0" />
                      <span className="font-mono text-[var(--wiki-text)] truncate">
                        {currentPath.slice(1)}
                      </span>
                    </span>
                  )}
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
            {currentPath === '/mais-lidos-ao-vivo' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void fetchLiveArticles(sourceFilter, searchTerm);
                }}
                className="flex flex-wrap items-center gap-1.5"
              >
                <select
                  aria-label="Fonte de artigos populares"
                  value={sourceFilter}
                  onChange={(e) => {
                    const next = e.target.value as
                      | 'all'
                      | 'crossref'
                      | 'hn'
                      | 'devto'
                      | 'arxiv';
                    setSourceFilter(next);
                    void fetchLiveArticles(next, searchTerm);
                  }}
                  className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2 py-1 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                >
                  <option value="all">Todas as fontes</option>
                  <option value="crossref">Crossref</option>
                  <option value="hn">Hacker News</option>
                  <option value="devto">DEV.to</option>
                  <option value="arxiv">arXiv</option>
                </select>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[var(--wiki-text-muted)] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Tema (EN)..."
                    aria-label="Filtrar artigos em inglês por tema"
                    className="w-36 border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] pl-7 pr-2 py-1 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loadingLive}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${loadingLive ? 'animate-spin' : ''}`}
                  />
                  <span>Buscar</span>
                </button>
              </form>
            )}

            {currentPath === '/enciclopedia-popular' && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--wiki-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={curatedFilter}
                  onChange={(e) => setCuratedFilter(e.target.value)}
                  placeholder="Filtrar acervo..."
                  aria-label="Filtrar temas enciclopédicos em inglês"
                  className="w-44 border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] pl-8 pr-2.5 py-1 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                />
              </div>
            )}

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

        {/* Batch selection action bar when browsing article folders */}
        {(currentPath === '/mais-lidos-ao-vivo' ||
          currentPath === '/enciclopedia-popular') && (
          <div className="border-b border-[var(--wiki-border)] bg-[var(--wiki-surface)] px-3 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[var(--wiki-text-muted)] tabular-nums">
                {activeCandidates.length} artigo(s) encontrado(s) ·{' '}
                {selectedIds.size}/{MAX_BATCH_IMPORT} selecionado(s)
              </span>
              {selectableItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const next = new Set<string>();
                    for (const item of selectableItems.slice(0, MAX_BATCH_IMPORT)) {
                      next.add(item.id);
                    }
                    setSelectedIds(next);
                  }}
                  className="text-[var(--wiki-accent)] hover:underline cursor-pointer"
                >
                  Selecionar novos (até {MAX_BATCH_IMPORT})
                </button>
              )}
              {selectedIds.size > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  className="text-[var(--wiki-text-muted)] hover:underline cursor-pointer"
                >
                  Limpar seleção
                </button>
              )}
            </div>

            <button
              type="button"
              disabled={
                batchImporting ||
                selectedIds.size === 0 ||
                !canCreatePages ||
                isBlocked
              }
              onClick={() => void handleBatchImport(activeCandidates)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {batchImporting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <FilePlus2 className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>
                {batchImporting
                  ? 'Importando lote...'
                  : `Importar selecionados (${selectedIds.size}) · ${chosenLang}`}
              </span>
            </button>
          </div>
        )}

        {/* 3-Pane Explorer Body */}
        <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)_390px] min-h-[440px]">
          {/* Left Tree */}
          <aside className="border-b lg:border-b-0 lg:border-r border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-2.5 text-xs space-y-1 overflow-y-auto max-h-[560px]">
            <WikiUnifiedTreeWrapper
              activeSection={inAdmin ? 'admin' : 'import-en'}
              activeAdminTab={inAdmin ? 'import-en' : undefined}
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
              <span className="truncate">Importador</span>
            </button>

            <div className="pl-2.5 space-y-0.5">
              <button
                type="button"
                onClick={() => navigateToPath('/mais-lidos-ao-vivo')}
                className={`w-full flex items-center justify-between gap-2 px-2 py-1 text-left cursor-pointer ${
                  currentPath === '/mais-lidos-ao-vivo'
                    ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                    : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <Globe className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate font-mono">mais-lidos-ao-vivo</span>
                </span>
                <span className="text-[11px] font-mono opacity-80">
                  {liveItems.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigateToPath('/enciclopedia-popular')}
                className={`w-full flex items-center justify-between gap-2 px-2 py-1 text-left cursor-pointer ${
                  currentPath === '/enciclopedia-popular'
                    ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                    : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate font-mono">enciclopedia-popular</span>
                </span>
                <span className="text-[11px] font-mono opacity-80">
                  {CURATED_POPULAR_EN_ARTICLES.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigateToPath('/importar-por-url')}
                className={`w-full flex items-center justify-between gap-2 px-2 py-1 text-left cursor-pointer ${
                  currentPath === '/importar-por-url'
                    ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                    : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <Link2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate font-mono">importar-por-url</span>
                </span>
                <span className="text-[11px] font-mono opacity-80">1</span>
              </button>
            </div>
            </WikiUnifiedTreeWrapper>
          </aside>

          {/* Center File List */}
          <div className="border-b lg:border-b-0 lg:border-r border-[var(--wiki-border)] bg-[var(--wiki-surface)] overflow-auto max-h-[560px]">
            {currentPath === '/mais-lidos-ao-vivo' && loadingLive ? (
              <div className="p-8 flex items-center justify-center gap-2.5 text-sm text-[var(--wiki-text-muted)]">
                <Loader2 className="w-4 h-4 animate-spin text-[var(--wiki-accent)]" />
                <span>Consultando artigos mais lidos da internet (EN)...</span>
              </div>
            ) : currentPath === '/mais-lidos-ao-vivo' && liveError ? (
              <div className="p-5 space-y-3 text-sm text-[var(--wiki-alert-text)]">
                <p>{liveError}</p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      void fetchLiveArticles(sourceFilter, searchTerm)
                    }
                    className="px-3.5 py-1.5 text-xs font-medium bg-[var(--wiki-surface)] border border-[var(--wiki-alert-border)] text-[var(--wiki-alert-text)] hover:bg-[var(--wiki-surface-alt)] cursor-pointer"
                  >
                    Tentar novamente
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateToPath('/enciclopedia-popular')}
                    className="px-3.5 py-1.5 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] cursor-pointer"
                  >
                    Abrir pasta enciclopedia-popular
                  </button>
                </div>
              </div>
            ) : sortedFsItems.length === 0 ? (
              <div className="p-8 text-center text-sm text-[var(--wiki-text-muted)]">
                Nenhum artigo elegível encontrado nesta pasta.
              </div>
            ) : viewLayout === 'details' ? (
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border-strong)] z-10">
                  <tr className="text-[var(--wiki-text-muted)] font-semibold">
                    <th className="py-2 px-3 w-8" />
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
                        Situação{sortIndicator('status')}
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
                    const isChecked =
                      item.kind === 'article-file' && selectedIds.has(item.id);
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
                        <td
                          className="py-2 px-2 text-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {item.kind === 'article-file' && (
                            <input
                              type="checkbox"
                              aria-label={`Selecionar ${item.displayName}`}
                              checked={isChecked}
                              disabled={
                                Boolean(item.existingPage) || batchImporting
                              }
                              onChange={() => toggleSelected(item.id)}
                              className="accent-[var(--wiki-accent)] cursor-pointer"
                            />
                          )}
                        </td>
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
                            ) : item.kind === 'config-file' ? (
                              <FileCode2
                                className={`w-4 h-4 shrink-0 ${
                                  isSelected
                                    ? 'text-white'
                                    : 'text-[var(--wiki-accent)]'
                                }`}
                              />
                            ) : (
                              <FileText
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
                                {item.displayName} · {item.subtitle}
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
                              ? 'text-white font-medium'
                              : item.existingPage
                                ? 'text-[var(--wiki-success-text)] font-medium'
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
                      ) : item.kind === 'config-file' ? (
                        <FileCode2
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
          <aside className="bg-[var(--wiki-surface-alt)] p-3.5 text-xs flex flex-col justify-between gap-4 overflow-y-auto max-h-[560px]">
            {currentPath === '/importar-por-url' ? (
              <div className="space-y-3.5">
                <div className="flex items-start gap-2.5 border-b border-[var(--wiki-border)] pb-2.5">
                  <Link2 className="w-5 h-5 text-[var(--wiki-accent)] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-mono font-semibold text-sm text-[var(--wiki-text)]">
                      conversor-url.cfg
                    </div>
                    <div className="text-[11px] text-[var(--wiki-text-muted)]">
                      Tipo: <strong>Arquivo de configuração</strong> · Converter URL ({chosenLang})
                    </div>
                  </div>
                </div>
                <p className="text-[var(--wiki-text-muted)] leading-relaxed">
                  Cole a URL de qualquer artigo público em inglês (blogs técnicos, documentação, portais científicos, universidades ou jornais abertos). O sistema extrai seções, metadados e referências externas automaticamente, bloqueando links da Wikipédia/Wikimedia.
                </p>
                <form
                  onSubmit={(e) => void handleFetchCustomUrl(e)}
                  className="space-y-2.5"
                >
                  <input
                    type="url"
                    required
                    value={customUrl}
                    onChange={(e) => setCustomUrl(e.target.value)}
                    placeholder="https://science.nasa.gov/mission/webb/"
                    aria-label="URL do artigo em inglês para importar"
                    className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-2 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                  />
                  <button
                    type="submit"
                    disabled={fetchingUrl}
                    className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 cursor-pointer"
                  >
                    {fetchingUrl ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : (
                      <Link2 className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>
                      {fetchingUrl
                        ? 'Extraindo Wiki...'
                        : 'Converter URL para Wiki'}
                    </span>
                  </button>
                </form>
              </div>
            ) : !selectedFsItem ? (
              <div className="space-y-2 text-[var(--wiki-text-muted)]">
                <p className="font-semibold text-[var(--wiki-text)]">
                  Propriedades do Arquivo
                </p>
                <p>
                  Selecione um artigo para ver o resumo, conferir as fontes e importar ou pré-visualizar em versão Wiki.
                </p>
              </div>
            ) : selectedFsItem.kind === 'folder' ? (
              <div className="space-y-3">
                <div className="flex items-start gap-2.5 border-b border-[var(--wiki-border)] pb-3">
                  <Folder className="w-6 h-6 text-[var(--wiki-accent)] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="font-mono font-semibold text-sm text-[var(--wiki-text)]">
                      {selectedFsItem.name}
                    </div>
                    <div className="text-[var(--wiki-text-muted)]">
                      Tipo: Pasta · {selectedFsItem.displayName}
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
            ) : selectedFsItem.candidate ? (
              (() => {
                const candidate = selectedFsItem.candidate;
                const existingPage = selectedFsItem.existingPage;
                const isBusy = busyItemId === candidate.id;
                return (
                  <div className="space-y-3.5">
                    <div className="flex items-start gap-2.5 border-b border-[var(--wiki-border)] pb-2.5">
                      <FileText className="w-6 h-6 text-[var(--wiki-accent)] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="font-serif text-base text-[var(--wiki-text)] leading-snug">
                          {candidate.title}
                        </div>
                        <div className="text-[11px] text-[var(--wiki-text-muted)] mt-0.5">
                          Tipo: <strong>{selectedFsItem.typeLabel}</strong> ·{' '}
                          {formatBytesCompact(selectedFsItem.sizeBytes)}
                        </div>
                      </div>
                    </div>

                    <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-2.5 space-y-1.5">
                      <div className="flex justify-between gap-2">
                        <span className="text-[var(--wiki-text-muted)]">Fonte:</span>
                        <span className="text-[var(--wiki-text)] text-right">
                          {PROVIDER_LABELS[candidate.provider]}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[var(--wiki-text-muted)]">Publicador:</span>
                        <span className="text-[var(--wiki-text)] text-right">
                          {candidate.publisher}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[var(--wiki-text-muted)]">Autor(es):</span>
                        <span className="text-[var(--wiki-text)] text-right truncate">
                          {candidate.author}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[var(--wiki-text-muted)]">Relevância:</span>
                        <span className="text-[var(--wiki-text)] tabular-nums">
                          {candidate.popularityLabel}
                        </span>
                      </div>
                    </div>

                    {candidate.summary && (
                      <p className="text-[var(--wiki-text)] leading-relaxed">
                        {candidate.summary}
                      </p>
                    )}

                    <a
                      href={candidate.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      referrerPolicy="no-referrer"
                      className="inline-flex items-center gap-1 text-[var(--wiki-accent)] hover:underline"
                    >
                      <span>Abrir fonte original</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>

                    {existingPage ? (
                      <button
                        type="button"
                        onClick={() => onNavigateSlug(existingPage.slug)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium border border-[var(--wiki-success-text)] bg-[var(--wiki-success-bg)] text-[var(--wiki-success-text)] hover:underline cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        <span>Já no Wiki (Abrir {chosenLang})</span>
                      </button>
                    ) : (
                      <div className="flex flex-col gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy || batchImporting}
                          onClick={() =>
                            void handleOpenPreviewForCandidate(candidate)
                          }
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] disabled:opacity-50 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 shrink-0" />
                          <span>Pré-visualizar & Editar</span>
                        </button>
                        <button
                          type="button"
                          disabled={
                            isBusy ||
                            batchImporting ||
                            !canCreatePages ||
                            isBlocked
                          }
                          onClick={() =>
                            void handleDirectImportCandidate(candidate)
                          }
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 cursor-pointer"
                        >
                          {isBusy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                          ) : (
                            <FilePlus2 className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>
                            {isBusy
                              ? 'Importando...'
                              : `Importar (${chosenLang})`}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()
            ) : null}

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
    </div>
  );
}
