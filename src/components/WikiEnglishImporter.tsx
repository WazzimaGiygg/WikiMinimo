import type { User } from 'firebase/auth';
import {
  BookOpen,
  Check,
  ExternalLink,
  Eye,
  FilePlus2,
  Globe,
  Link2,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { createWikiPage } from '../lib/wikiService';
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

type ImporterTab = 'popular-live' | 'encyclopedia' | 'by-url';

interface DraftWikiImport {
  title: string;
  summary: string;
  content: string;
  language: string;
  url: string;
  publisher: string;
  sources: EnArticleSource[];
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
  const [targetLang, setTargetLang] = useState<string>(() =>
    normalizeTargetLang(activeLang)
  );
  const [activeTab, setActiveTab] = useState<ImporterTab>('popular-live');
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
  const [previewMode, setPreviewMode] = useState<'rendered' | 'source'>('rendered');
  const [publishingDraft, setPublishingDraft] = useState(false);

  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<{
    message: string;
    slug?: string;
  } | null>(null);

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
        const res = await fetch(`/api/en-articles/popular?${params.toString()}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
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
            : 'Serviço de busca ao vivo indisponível neste ambiente. Utilize a aba Enciclopédia (Temas Populares).'
        );
      } finally {
        setLoadingLive(false);
        setLiveLoadedOnce(true);
      }
    },
    [user]
  );

  useEffect(() => {
    if (activeTab === 'popular-live' && !liveLoadedOnce && !loadingLive) {
      void fetchLiveArticles(sourceFilter, searchTerm);
    }
  }, [activeTab, liveLoadedOnce, loadingLive, fetchLiveArticles, sourceFilter, searchTerm]);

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

    // Fetch full content + references for HN / DEV.to web articles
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
      if (err instanceof Error && err.message.includes(CHRONUS_DENIED_MESSAGE)) {
        throw err;
      }
      // Fallback to metadata + verified source card if target host blocks scraping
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
      const createdSlug = await createWikiPage(
        user,
        payload.title,
        payload.content,
        payload.summary,
        chosenLang,
        { skipAutoBotCheck: !botVerificationEnabled }
      );
      const text = `Artigo "${payload.title}" importado para o idioma ${chosenLang} e salvo no banco de dados com fontes.`;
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
      const createdSlug = await createWikiPage(
        user,
        titleCheck.sanitized.trim(),
        rewriteWikiMarkdownLanguage(
          contentCheck.sanitized.trim(),
          chosenLang
        ),
        draft.summary.trim() || `Imported article (${chosenLang} · ${draft.publisher})`,
        chosenLang,
        { skipAutoBotCheck: !botVerificationEnabled }
      );
      const notice = `Artigo "${titleCheck.sanitized.trim()}" publicado em versão Wiki (${chosenLang}) no banco de dados.`;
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

  const renderCandidateList = (items: PopularEnArticleCandidate[]) => {
    const chosenLang = normalizeTargetLang(targetLang);
    const selectableItems = items.filter(
      (item) => !pagesBySlug.has(getExpectedWikiSlug(item.title, chosenLang))
    );

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border border-[#EAECF0] bg-[#F8F9FA] px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[#54595D] tabular-nums">
              {items.length} artigo(s) encontrado(s) · {selectedIds.size}/{MAX_BATCH_IMPORT} selecionado(s)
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
                className="text-[#3366CC] hover:underline cursor-pointer"
              >
                Selecionar novos (até {MAX_BATCH_IMPORT})
              </button>
            )}
            {selectedIds.size > 0 && (
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className="text-[#54595D] hover:underline cursor-pointer"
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
            onClick={() => void handleBatchImport(items)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[#3366CC] text-white hover:bg-[#447FF5] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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

        <div className="divide-y divide-[#EAECF0] border border-[#EAECF0] bg-white">
          {items.map((item) => {
            const expectedSlug = getExpectedWikiSlug(item.title, chosenLang);
            const existingPage = pagesBySlug.get(expectedSlug);
            const isSelected = selectedIds.has(item.id);
            const isBusy = busyItemId === item.id;

            return (
              <article key={item.id} className="p-4 sm:p-5 space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <input
                      type="checkbox"
                      aria-label={`Selecionar ${item.title}`}
                      checked={isSelected}
                      disabled={Boolean(existingPage) || batchImporting}
                      onChange={() => toggleSelected(item.id)}
                      className="mt-1 accent-[#3366CC] shrink-0"
                    />
                    <div className="min-w-0 space-y-1">
                      <h3 className="font-serif text-lg font-normal text-[#202122] leading-snug">
                        {item.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#54595D]">
                        <span className="font-medium text-[#202122]">
                          {PROVIDER_LABELS[item.provider]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.publisher}</span>
                        {item.publishedAt && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{item.publishedAt}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums text-[#202122]">
                          {item.popularityLabel}
                        </span>
                      </div>
                    </div>
                  </div>

                  {existingPage ? (
                    <button
                      type="button"
                      onClick={() => onNavigateSlug(existingPage.slug)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#14532D]/40 bg-[#ECFDF5] text-[#14532D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>Já no Wiki (Abrir {chosenLang})</span>
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy || batchImporting}
                        onClick={() => void handleOpenPreviewForCandidate(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#A2A9B1] bg-white text-[#202122] hover:bg-[#F8F9FA] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                        onClick={() => void handleDirectImportCandidate(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#3366CC] text-white hover:bg-[#447FF5] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        ) : (
                          <FilePlus2 className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{isBusy ? 'Importando...' : `Importar (${chosenLang})`}</span>
                      </button>
                    </div>
                  )}
                </div>

                {item.summary && (
                  <p className="text-sm text-[#202122] leading-relaxed pl-6">
                    {item.summary}
                  </p>
                )}

                <div className="pl-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#54595D]">
                  <span>
                    <strong className="text-[#202122]">Autor(es):</strong>{' '}
                    {item.author}
                  </span>
                  <span aria-hidden="true">·</span>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    referrerPolicy="no-referrer"
                    className="inline-flex items-center gap-1 text-[#3366CC] hover:underline"
                  >
                    <span>Fonte original</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                  {item.sources.length > 1 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{item.sources.length} fontes verificadas</span>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  };

  const chosenLang = normalizeTargetLang(targetLang);
  const draftTargetSlug = draft
    ? getExpectedWikiSlug(draft.title, draft.language)
    : '';
  const draftConflictPage = draftTargetSlug
    ? pagesBySlug.get(draftTargetSlug)
    : undefined;

  return (
    <div className="max-w-4xl space-y-6">
      <header className="space-y-3">
        <div className="border-b border-[#A2A9B1] pb-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-[2rem] leading-tight font-normal text-[#202122]">
              {msg.importEnArticles}
            </h1>
            <p className="text-xs text-[#54595D] mt-1">
              Converta os artigos mais lidos da internet (ou qualquer URL pública) para versão Wiki com fontes, exceto Wikipédia/Wikimedia, no idioma escolhido.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label
              htmlFor="importer-target-language"
              className="text-xs font-semibold text-[#54595D]"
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
              className="border border-[#A2A9B1] bg-white px-2.5 py-1 text-xs font-medium text-[#202122] focus:outline-none focus:border-[#3366CC]"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.code} — {lang.label}
                </option>
              ))}
            </select>
            <span className="font-mono text-xs border border-[#A2A9B1] bg-[#F8F9FA] px-2.5 py-1 text-[#202122]">
              Destino: Banco Wiki ({chosenLang})
            </span>
          </div>
        </div>

        <aside className="border border-[#EAECF0] bg-[#F8F9FA] px-4 py-3 text-xs text-[#54595D] flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-[#8B0000] shrink-0 mt-0.5" />
          <span>
            <strong className="text-[#202122]">Exclusão rigorosa ativa:</strong>{' '}
            artigos da Wikipédia, Wikimedia Foundation, MediaWiki, redes sociais (Reddit/Quora), arquivos da web e mensageiros são recusados automaticamente (<span className="font-mono">{CHRONUS_DENIED_MESSAGE}</span>).
          </span>
        </aside>

        <nav
          aria-label="Modos de importação em inglês"
          className="flex flex-wrap gap-1 border-b border-[#A2A9B1]"
        >
          <button
            type="button"
            onClick={() => {
              setActiveTab('popular-live');
              setErrorBanner(null);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'popular-live'
                ? 'border-[#3366CC] text-[#202122] font-medium bg-[#F8F9FA]'
                : 'border-transparent text-[#3366CC] hover:bg-[#F8F9FA]'
            }`}
          >
            <Globe className="w-4 h-4 shrink-0" />
            <span>Mais lidos da Internet (Ao Vivo)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('encyclopedia');
              setErrorBanner(null);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'encyclopedia'
                ? 'border-[#3366CC] text-[#202122] font-medium bg-[#F8F9FA]'
                : 'border-transparent text-[#3366CC] hover:bg-[#F8F9FA]'
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>Enciclopédia (Temas Populares)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('by-url');
              setErrorBanner(null);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'by-url'
                ? 'border-[#3366CC] text-[#202122] font-medium bg-[#F8F9FA]'
                : 'border-transparent text-[#3366CC] hover:bg-[#F8F9FA]'
            }`}
          >
            <Link2 className="w-4 h-4 shrink-0" />
            <span>Importar por URL</span>
          </button>
        </nav>
      </header>

      {errorBanner && (
        <div
          role="alert"
          className="border border-[#BA0000]/40 bg-[#FEE7E6] text-[#8B0000] px-4 py-3 text-sm"
        >
          {errorBanner}
        </div>
      )}

      {successBanner && (
        <div
          role="status"
          className="border border-[#14532D]/40 bg-[#ECFDF5] text-[#14532D] px-4 py-3 text-sm flex flex-wrap items-center justify-between gap-3"
        >
          <span>{successBanner.message}</span>
          {successBanner.slug && (
            <button
              type="button"
              onClick={() => onNavigateSlug(successBanner.slug!)}
              className="text-xs font-semibold text-[#14532D] underline cursor-pointer whitespace-nowrap"
            >
              Abrir artigo importado
            </button>
          )}
        </div>
      )}

      {draft && (
        <form
          onSubmit={(e) => void handlePublishDraft(e)}
          className="border border-[#3366CC]/50 bg-[#F8F9FA] p-5 space-y-4"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#EAECF0] pb-2">
            <div>
              <h2 className="font-serif text-xl font-normal text-[#202122]">
                Pré-visualizar & Publicar em Versão Wiki ({draft.language})
              </h2>
              <p className="text-xs text-[#54595D] mt-0.5">
                Identificador previsto:{' '}
                <span className="font-mono text-[#202122]">{draftTargetSlug}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="text-xs text-[#54595D] hover:underline cursor-pointer"
            >
              Fechar pré-visualização
            </button>
          </div>

          {draftConflictPage && (
            <div className="border border-[#BA0000]/40 bg-[#FEE7E6] text-[#8B0000] px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
              <span>
                Já existe um artigo com o identificador{' '}
                <span className="font-mono">{draftConflictPage.slug}</span>. Altere o título ou o idioma de destino abaixo para salvar como um novo artigo ou abra o existente.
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
                className="block text-xs font-semibold text-[#54595D]"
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
                className="w-full border border-[#A2A9B1] bg-white px-3 py-2 text-sm text-[#202122] focus:outline-none focus:border-[#3366CC]"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="import-draft-language"
                className="block text-xs font-semibold text-[#54595D]"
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
                className="w-full border border-[#A2A9B1] bg-white px-3 py-2 text-sm text-[#202122] focus:outline-none focus:border-[#3366CC]"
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
                className="block text-xs font-semibold text-[#54595D]"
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
                className="w-full border border-[#A2A9B1] bg-white px-3 py-2 text-sm text-[#202122] focus:outline-none focus:border-[#3366CC]"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3 border-b border-[#A2A9B1]">
              <div className="flex items-center gap-1 text-sm">
                <button
                  type="button"
                  onClick={() => setPreviewMode('rendered')}
                  className={`px-3 py-1.5 border-b-2 transition-colors cursor-pointer ${
                    previewMode === 'rendered'
                      ? 'border-[#3366CC] text-[#202122] font-medium bg-white'
                      : 'border-transparent text-[#3366CC]'
                  }`}
                >
                  Pré-visualização Wiki
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('source')}
                  className={`px-3 py-1.5 border-b-2 transition-colors cursor-pointer ${
                    previewMode === 'source'
                      ? 'border-[#3366CC] text-[#202122] font-medium bg-white'
                      : 'border-transparent text-[#3366CC]'
                  }`}
                >
                  Editar código Wiki
                </button>
              </div>
              <span className="text-xs text-[#54595D] tabular-nums">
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
                className="w-full border border-[#A2A9B1] bg-white p-3.5 font-mono text-xs text-[#202122] leading-relaxed focus:outline-none focus:border-[#3366CC]"
              />
            ) : (
              <div className="border border-[#EAECF0] bg-white p-5 max-h-[460px] overflow-y-auto">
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
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#3366CC] text-white hover:bg-[#447FF5] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
              className="px-4 py-2 text-sm font-medium border border-[#A2A9B1] bg-white text-[#202122] hover:bg-[#EAECF0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {msg.cancel}
            </button>
          </div>
        </form>
      )}

      {activeTab === 'popular-live' && (
        <section className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void fetchLiveArticles(sourceFilter, searchTerm);
            }}
            className="border border-[#EAECF0] bg-[#F8F9FA] p-4 space-y-3"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2 relative">
                <label htmlFor="en-live-query" className="sr-only">
                  Filtrar artigos em inglês por tema
                </label>
                <input
                  id="en-live-query"
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Filtrar por tema em inglês (ex.: quantum, web, climate, AI, Linux)..."
                  className="w-full border border-[#A2A9B1] bg-white pl-9 pr-3 py-2 text-sm text-[#202122] focus:outline-none focus:border-[#3366CC]"
                />
                <Search
                  className="w-4 h-4 text-[#54595D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
              </div>

              <div className="flex items-center gap-2">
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
                  className="flex-1 border border-[#A2A9B1] bg-white px-3 py-2 text-sm text-[#202122] focus:outline-none focus:border-[#3366CC]"
                >
                  <option value="all">Todas as fontes (exceto Wikipédia)</option>
                  <option value="crossref">Crossref (Mais citados)</option>
                  <option value="hn">Hacker News (Web Popular)</option>
                  <option value="devto">DEV.to (Artigos EN)</option>
                  <option value="arxiv">arXiv (Pesquisa)</option>
                </select>
                <button
                  type="submit"
                  disabled={loadingLive}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium bg-[#3366CC] text-white hover:bg-[#447FF5] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw
                    className={`w-4 h-4 shrink-0 ${loadingLive ? 'animate-spin' : ''}`}
                  />
                  <span>Buscar</span>
                </button>
              </div>
            </div>
            <p className="text-xs text-[#54595D]">
              Consultas ao vivo ordenadas por citações científicas e popularidade pública (Crossref, Hacker News, DEV.to e arXiv), preservando todas as fontes e excluindo Wikipédia.
            </p>
          </form>

          {loadingLive ? (
            <div className="border border-[#EAECF0] bg-white p-8 flex items-center justify-center gap-2.5 text-sm text-[#54595D]">
              <Loader2 className="w-4 h-4 animate-spin text-[#3366CC]" />
              <span>Consultando artigos mais lidos da internet (EN)...</span>
            </div>
          ) : liveError ? (
            <div className="border border-[#BA0000]/30 bg-[#FEE7E6] p-5 space-y-3 text-sm text-[#8B0000]">
              <p>{liveError}</p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void fetchLiveArticles(sourceFilter, searchTerm)}
                  className="px-3.5 py-1.5 text-xs font-medium bg-white border border-[#BA0000]/40 text-[#8B0000] hover:bg-[#F8F9FA] cursor-pointer"
                >
                  Tentar novamente
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('encyclopedia')}
                  className="px-3.5 py-1.5 text-xs font-medium bg-[#3366CC] text-white hover:bg-[#447FF5] cursor-pointer"
                >
                  Abrir Enciclopédia (Temas Populares)
                </button>
              </div>
            </div>
          ) : liveItems.length === 0 ? (
            <div className="border border-[#EAECF0] bg-[#F8F9FA] p-6 text-sm text-[#54595D]">
              Nenhum artigo elegível encontrado para este filtro. Tente limpar a busca ou explorar a aba Enciclopédia.
            </div>
          ) : (
            renderCandidateList(liveItems)
          )}
        </section>
      )}

      {activeTab === 'encyclopedia' && (
        <section className="space-y-4">
          <div className="border border-[#EAECF0] bg-[#F8F9FA] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <label htmlFor="en-curated-search" className="sr-only">
                Filtrar temas enciclopédicos em inglês
              </label>
              <input
                id="en-curated-search"
                type="search"
                value={curatedFilter}
                onChange={(e) => setCuratedFilter(e.target.value)}
                placeholder="Filtrar artigos enciclopédicos (NASA, CERN, NIH, Stanford, NIST)..."
                className="w-full border border-[#A2A9B1] bg-white pl-9 pr-3 py-2 text-sm text-[#202122] focus:outline-none focus:border-[#3366CC]"
              />
              <Search
                className="w-4 h-4 text-[#54595D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
            </div>
            <p className="text-xs text-[#54595D]">
              Acervo enciclopédico em inglês com fontes primárias independentes da Wikipédia.
            </p>
          </div>

          {filteredCurated.length === 0 ? (
            <div className="border border-[#EAECF0] bg-[#F8F9FA] p-6 text-sm text-[#54595D]">
              Nenhum artigo correspondente ao filtro digitado.
            </div>
          ) : (
            renderCandidateList(filteredCurated)
          )}
        </section>
      )}

      {activeTab === 'by-url' && (
        <section className="border border-[#EAECF0] bg-white p-5 space-y-4">
          <div className="space-y-1">
            <h2 className="font-serif text-lg font-normal text-[#202122]">
              Converter artigo da internet (URL) em página Wiki ({chosenLang})
            </h2>
            <p className="text-xs text-[#54595D] leading-relaxed">
              Cole a URL de qualquer artigo público em inglês (blogs técnicos, documentação, portais científicos, universidades ou jornais abertos). O sistema extrai seções, metadados e referências externas automaticamente, bloqueando links da Wikipédia/Wikimedia.
            </p>
          </div>

          <form onSubmit={(e) => void handleFetchCustomUrl(e)} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="url"
              required
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="https://science.nasa.gov/mission/webb/"
              aria-label="URL do artigo em inglês para importar"
              className="flex-1 border border-[#A2A9B1] bg-white px-3.5 py-2 text-sm text-[#202122] focus:outline-none focus:border-[#3366CC]"
            />
            <button
              type="submit"
              disabled={fetchingUrl}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium bg-[#3366CC] text-white hover:bg-[#447FF5] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {fetchingUrl ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Link2 className="w-4 h-4 shrink-0" />
              )}
              <span>
                {fetchingUrl ? 'Extraindo Wiki...' : 'Converter URL para Wiki'}
              </span>
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
