import {
  ArrowLeft,
  ArrowRight,
  Check,
  Columns2,
  Copy,
  GitCompareArrows,
  Link2,
  Rows3,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { computeRevisionDiff, type InlineDiffSegment } from '../lib/wikiDiff';
import { subscribeToPageRevisions } from '../lib/wikiService';
import type { WikiPage, WikiRevision } from '../types/wiki';
import { WikiRenderer } from './WikiRenderer';

export interface DiffSelection {
  from: number;
  to: number;
}

interface WikiHistoryProps {
  page: WikiPage;
  pagesBySlug: Map<string, WikiPage>;
  canRestore?: boolean;
  categoriesEnabled?: boolean;
  templatesEnabled?: boolean;
  canCreateMissingPages?: boolean;
  activeDiff?: DiffSelection | null;
  buildDiffHref?: (fromVersion: number, toVersion: number) => string;
  onSelectDiff?: (fromVersion: number, toVersion: number) => void;
  onCloseDiff?: () => void;
  onRestore: (revision: WikiRevision) => Promise<void>;
  onNavigateSlug: (slug: string, sectionId?: string) => void;
  onCreateMissingPage: (title: string) => void;
  onOpenDiff?: (slug: string, fromVersion: number, toVersion: number) => void;
}

function formatTimestamp(ts: WikiRevision['createdAt']): string {
  if (!ts) return 'Agora';
  try {
    return ts.toDate().toLocaleString('pt-BR', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return '—';
  }
}

function formatCharDelta(delta: number): { label: string; className: string } {
  if (delta > 0) {
    return {
      label: `+${delta.toLocaleString('pt-BR')}`,
      className: 'text-[var(--wiki-diff-add-text)] font-medium',
    };
  }
  if (delta < 0) {
    return {
      label: `${delta.toLocaleString('pt-BR')}`,
      className: 'text-[var(--wiki-diff-del-text)] font-medium',
    };
  }
  return {
    label: '0',
    className: 'text-[var(--wiki-text-muted)]',
  };
}

function renderInlineSegments(
  segments: InlineDiffSegment[] | null,
  side: 'old' | 'new'
) {
  if (!segments || segments.length === 0) {
    return <span className="select-none text-transparent">&nbsp;</span>;
  }

  return segments.map((seg, idx) => {
    if (seg.type === 'removed') {
      return (
        <del
          key={idx}
          className="bg-[var(--wiki-diff-del-bg)] text-[var(--wiki-diff-del-text)] font-semibold no-underline px-0.5 rounded-[1px]"
        >
          {seg.text}
        </del>
      );
    }
    if (seg.type === 'added') {
      return (
        <ins
          key={idx}
          className="bg-[var(--wiki-diff-add-bg)] text-[var(--wiki-diff-add-text)] font-semibold no-underline px-0.5 rounded-[1px]"
        >
          {seg.text}
        </ins>
      );
    }
    return (
      <span
        key={idx}
        className={side === 'old' ? 'text-[var(--wiki-text)]' : 'text-[var(--wiki-text)]'}
      >
        {seg.text}
      </span>
    );
  });
}

export function WikiHistory({
  page,
  pagesBySlug,
  canRestore = true,
  categoriesEnabled = true,
  templatesEnabled = true,
  canCreateMissingPages = true,
  activeDiff: controlledDiff,
  buildDiffHref,
  onSelectDiff,
  onCloseDiff,
  onRestore,
  onNavigateSlug,
  onCreateMissingPage,
  onOpenDiff,
}: WikiHistoryProps) {
  const [revisions, setRevisions] = useState<WikiRevision[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRevision, setSelectedRevision] = useState<WikiRevision | null>(
    null
  );
  const [restoringVersion, setRestoringVersion] = useState<number | null>(null);

  const [internalDiff, setInternalDiff] = useState<DiffSelection | null>(null);
  const [compareFrom, setCompareFrom] = useState<number>(0);
  const [compareTo, setCompareTo] = useState<number>(0);
  const [diffLayout, setDiffLayout] = useState<'side-by-side' | 'unified'>(
    'side-by-side'
  );
  const [showFullContext, setShowFullContext] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const activeDiff =
    controlledDiff !== undefined ? controlledDiff : internalDiff;

  const resolveDiffHref = (fromVersion: number, toVersion: number): string => {
    if (buildDiffHref) {
      return buildDiffHref(fromVersion, toVersion);
    }
    return `#/pagina/${encodeURIComponent(page.slug)}/diff/${fromVersion}/${toVersion}`;
  };

  const openDiff = (fromVersion: number, toVersion: number) => {
    const normalizedFrom = Math.min(fromVersion, toVersion);
    const normalizedTo = Math.max(fromVersion, toVersion);
    setCompareFrom(normalizedFrom);
    setCompareTo(normalizedTo);
    setShowFullContext(false);
    if (onSelectDiff) {
      onSelectDiff(normalizedFrom, normalizedTo);
    } else {
      setInternalDiff({ from: normalizedFrom, to: normalizedTo });
    }
  };

  const closeDiff = () => {
    if (onCloseDiff) {
      onCloseDiff();
    } else {
      setInternalDiff(null);
    }
  };

  const handleCopyDiffLink = async (
    fromVersion: number,
    toVersion: number,
    key: string
  ) => {
    const href = resolveDiffHref(fromVersion, toVersion);
    const fullUrl = `${window.location.origin}${window.location.pathname}${href}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 2000);
    } catch {
      // Fallback: navigate to the diff link if clipboard is unavailable
      openDiff(fromVersion, toVersion);
    }
  };

  const handleCopyDiffWikitext = async (
    fromVersion: number,
    toVersion: number,
    key: string
  ) => {
    const snippet = `[[Especial:Diff/${page.slug}/${fromVersion}/${toVersion}|${page.title} (v${fromVersion} → v${toVersion})]]`;
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 2000);
    } catch {
      openDiff(fromVersion, toVersion);
    }
  };

  useEffect(() => {
    setLoading(true);
    setSelectedRevision(null);
    const unsub = subscribeToPageRevisions(page.slug, (items) => {
      setRevisions(items);
      setLoading(false);
    });
    return () => unsub();
  }, [page.slug]);

  useEffect(() => {
    if (revisions.length === 0) {
      setCompareFrom(0);
      setCompareTo(0);
      return;
    }

    if (activeDiff) {
      setCompareFrom(Math.min(activeDiff.from, activeDiff.to));
      setCompareTo(Math.max(activeDiff.from, activeDiff.to));
      return;
    }

    const versionSet = new Set(revisions.map((r) => r.version));
    const hasValidPair =
      versionSet.has(compareTo) &&
      (compareFrom === 0 || versionSet.has(compareFrom)) &&
      compareFrom < compareTo;

    if (!hasValidPair) {
      if (revisions.length >= 2) {
        setCompareTo(revisions[0].version);
        setCompareFrom(revisions[1].version);
      } else {
        setCompareTo(revisions[0].version);
        setCompareFrom(0);
      }
    }
  }, [revisions, activeDiff, compareFrom, compareTo]);

  const handleRestore = async (rev: WikiRevision) => {
    setRestoringVersion(rev.version);
    try {
      await onRestore(rev);
    } finally {
      setRestoringVersion(null);
    }
  };

  const latestRevision = revisions[0] ?? null;

  const resolvedDiff = useMemo(() => {
    if (!activeDiff || loading) return null;

    const fromVer = Math.min(activeDiff.from, activeDiff.to);
    const toVer = Math.max(activeDiff.from, activeDiff.to);

    const newRev = revisions.find((r) => r.version === toVer) ?? null;
    if (!newRev) {
      return { notFound: true as const, fromVer, toVer };
    }

    const oldRev: WikiRevision | null =
      fromVer === 0
        ? {
            id: 'v0-initial',
            pageId: page.slug,
            version: 0,
            title: '',
            content: '',
            summary: 'Estado inicial (antes da criação)',
            editorId: '',
            editorName: '—',
            isPublished: true,
            createdAt: null,
          }
        : revisions.find((r) => r.version === fromVer) ?? null;

    if (!oldRev) {
      return { notFound: true as const, fromVer, toVer };
    }

    const diff = computeRevisionDiff(
      oldRev.title,
      oldRev.content,
      newRev.title,
      newRev.content
    );

    const newIndex = revisions.findIndex((r) => r.version === toVer);
    // revisions is sorted newest-first (index 0 = newest)
    const olderNeighbor =
      newIndex >= 0 && newIndex + 1 < revisions.length
        ? revisions[newIndex + 1]
        : null;
    const olderNeighborPrev =
      newIndex >= 0 && newIndex + 2 < revisions.length
        ? revisions[newIndex + 2]
        : null;

    let prevStepDiff: DiffSelection | null = null;
    if (fromVer > 0 && olderNeighbor) {
      prevStepDiff = {
        from: olderNeighborPrev ? olderNeighborPrev.version : 0,
        to: olderNeighbor.version,
      };
    }

    const newerNeighbor =
      newIndex > 0 ? revisions[newIndex - 1] : null;
    let nextStepDiff: DiffSelection | null = null;
    if (newerNeighbor) {
      nextStepDiff = {
        from: newRev.version,
        to: newerNeighbor.version,
      };
    }

    return {
      notFound: false as const,
      fromVer,
      toVer,
      oldRev,
      newRev,
      diff,
      prevStepDiff,
      nextStepDiff,
    };
  }, [activeDiff, loading, revisions, page.slug]);

  return (
    <div className="max-w-5xl space-y-6">
      <div className="border-b border-[var(--wiki-border-strong)] pb-2 flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="font-serif text-[1.9rem] font-normal text-[var(--wiki-text)]">
          Histórico de revisões: {page.title}
        </h1>
        {revisions.length > 0 && (
          <span className="text-xs text-[var(--wiki-text-muted)] tabular-nums">
            {revisions.length}{' '}
            {revisions.length === 1
              ? 'revisão registrada'
              : 'revisões registradas'}
          </span>
        )}
      </div>

      {/* Active Diff Comparison Panel */}
      {activeDiff && (
        <section
          aria-label="Comparação de revisões"
          className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)]"
        >
          {loading || !resolvedDiff ? (
            <div className="p-5 text-sm text-[var(--wiki-text-muted)]">
              Carregando comparação de revisões...
            </div>
          ) : resolvedDiff.notFound ? (
            <div className="p-5 flex flex-wrap items-center justify-between gap-4 bg-[var(--wiki-warn-bg)]">
              <p className="text-sm text-[var(--wiki-text)]">
                Não foi possível localizar as revisões{' '}
                <span className="font-mono">v{resolvedDiff.fromVer}</span> e{' '}
                <span className="font-mono">v{resolvedDiff.toVer}</span> neste
                histórico.
              </p>
              <button
                type="button"
                onClick={closeDiff}
                className="px-3 py-1.5 text-xs border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-alt)] cursor-pointer"
              >
                Fechar comparação
              </button>
            </div>
          ) : (
            <div>
              {/* Diff Header Bar */}
              <div className="border-b border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--wiki-text)]">
                    <GitCompareArrows
                      className="w-4 h-4 text-[var(--wiki-accent)] shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      Diferença entre{' '}
                      <span className="font-mono">
                        {resolvedDiff.fromVer === 0
                          ? 'início'
                          : `v${resolvedDiff.fromVer}`}
                      </span>{' '}
                      e{' '}
                      <span className="font-mono">
                        v{resolvedDiff.toVer}
                      </span>
                    </span>
                  </span>

                  <div className="flex items-center gap-2 text-xs tabular-nums">
                    <span className="text-[var(--wiki-diff-add-text)] font-mono">
                      +{resolvedDiff.diff.addedLines} linhas
                    </span>
                    <span className="text-[var(--wiki-border-strong)]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[var(--wiki-diff-del-text)] font-mono">
                      −{resolvedDiff.diff.removedLines} linhas
                    </span>
                    <span className="text-[var(--wiki-border-strong)]" aria-hidden="true">
                      ·
                    </span>
                    <span
                      className={`font-mono ${
                        formatCharDelta(resolvedDiff.diff.charDelta).className
                      }`}
                    >
                      {formatCharDelta(resolvedDiff.diff.charDelta).label}{' '}
                      caracteres
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Layout Switch */}
                  <div className="inline-flex border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)]">
                    <button
                      type="button"
                      onClick={() => setDiffLayout('side-by-side')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs cursor-pointer ${
                        diffLayout === 'side-by-side'
                          ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                          : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-alt)]'
                      }`}
                    >
                      <Columns2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Lado a lado</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiffLayout('unified')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs border-l border-[var(--wiki-border-strong)] cursor-pointer ${
                        diffLayout === 'unified'
                          ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                          : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-alt)]'
                      }`}
                    >
                      <Rows3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Unificado</span>
                    </button>
                  </div>

                  {resolvedDiff.diff.hasChanges && (
                    <button
                      type="button"
                      onClick={() => setShowFullContext((v) => !v)}
                      className="px-2.5 py-1 text-xs border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer"
                    >
                      {showFullContext
                        ? 'Apenas alterações'
                        : 'Texto completo'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyDiffLink(
                        resolvedDiff.fromVer,
                        resolvedDiff.toVer,
                        'header-diff-link'
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer"
                  >
                    {copiedKey === 'header-diff-link' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[var(--wiki-diff-add-text)]" aria-hidden="true" />
                        <span className="text-[var(--wiki-diff-add-text)]">Link copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copiar link do diff</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyDiffWikitext(
                        resolvedDiff.fromVer,
                        resolvedDiff.toVer,
                        'header-diff-wikitext'
                      )
                    }
                    title="Copiar código [[Especial:Diff/...]] para referenciar em artigos"
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer"
                  >
                    {copiedKey === 'header-diff-wikitext' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[var(--wiki-diff-add-text)]" aria-hidden="true" />
                        <span className="text-[var(--wiki-diff-add-text)]">Ref. wiki copiada</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copiar [[Especial:Diff/...]]</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={closeDiff}
                    aria-label="Fechar comparação de diff"
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Fechar</span>
                  </button>
                </div>
              </div>

              {/* Direct Permalink & Prev/Next Diff Navigation */}
              <div className="border-b border-[var(--wiki-border)] px-4 py-2 bg-[var(--wiki-surface)] flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Link2
                    className="w-3.5 h-3.5 text-[var(--wiki-text-muted)] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="text-[var(--wiki-text-muted)] shrink-0">Link do diff:</span>
                  <a
                    href={resolveDiffHref(
                      resolvedDiff.fromVer,
                      resolvedDiff.toVer
                    )}
                    onClick={(e) => {
                      e.preventDefault();
                      openDiff(resolvedDiff.fromVer, resolvedDiff.toVer);
                    }}
                    className="font-mono text-[var(--wiki-accent)] hover:underline truncate"
                  >
                    {resolveDiffHref(resolvedDiff.fromVer, resolvedDiff.toVer)}
                  </a>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  {resolvedDiff.prevStepDiff ? (
                    <a
                      href={resolveDiffHref(
                        resolvedDiff.prevStepDiff.from,
                        resolvedDiff.prevStepDiff.to
                      )}
                      onClick={(e) => {
                        e.preventDefault();
                        openDiff(
                          resolvedDiff.prevStepDiff!.from,
                          resolvedDiff.prevStepDiff!.to
                        );
                      }}
                      className="inline-flex items-center gap-1 text-[var(--wiki-accent)] hover:underline"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edição anterior</span>
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[var(--wiki-border-strong)]">
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edição anterior</span>
                    </span>
                  )}

                  {resolvedDiff.nextStepDiff ? (
                    <a
                      href={resolveDiffHref(
                        resolvedDiff.nextStepDiff.from,
                        resolvedDiff.nextStepDiff.to
                      )}
                      onClick={(e) => {
                        e.preventDefault();
                        openDiff(
                          resolvedDiff.nextStepDiff!.from,
                          resolvedDiff.nextStepDiff!.to
                        );
                      }}
                      className="inline-flex items-center gap-1 text-[var(--wiki-accent)] hover:underline"
                    >
                      <span>Edição seguinte</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[var(--wiki-border-strong)]">
                      <span>Edição seguinte</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  )}
                </div>
              </div>

              {/* Metadata Comparison Header (Old vs New) */}
              <div className="grid grid-cols-1 md:grid-cols-2 border-b border-[var(--wiki-border)] divide-y md:divide-y-0 md:divide-x divide-[var(--wiki-border)] text-xs">
                <div className="p-3.5 bg-[var(--wiki-diff-del-bg)] space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--wiki-text)]">
                      {resolvedDiff.fromVer === 0
                        ? 'Estado inicial (página vazia)'
                        : `Revisão v${resolvedDiff.oldRev.version} (anterior)`}
                    </span>
                    {resolvedDiff.fromVer > 0 && (
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setSelectedRevision(resolvedDiff.oldRev)}
                          className="text-[var(--wiki-accent)] hover:underline cursor-pointer"
                        >
                          Ver revisão
                        </button>
                        {canRestore &&
                          resolvedDiff.oldRev.version !== page.version && (
                            <button
                              type="button"
                              disabled={
                                restoringVersion === resolvedDiff.oldRev.version
                              }
                              onClick={() =>
                                void handleRestore(resolvedDiff.oldRev)
                              }
                              className="text-[var(--wiki-accent)] hover:underline disabled:opacity-50 cursor-pointer"
                            >
                              Restaurar
                            </button>
                          )}
                      </div>
                    )}
                  </div>
                  <div className="text-[var(--wiki-text-muted)] tabular-nums">
                    {resolvedDiff.fromVer === 0
                      ? '—'
                      : `${formatTimestamp(resolvedDiff.oldRev.createdAt)} · ${resolvedDiff.oldRev.editorName}`}
                  </div>
                  <div className="text-[var(--wiki-text-muted)] italic">
                    {resolvedDiff.oldRev.summary || 'Sem resumo de edição'}
                  </div>
                </div>

                <div className="p-3.5 bg-[var(--wiki-diff-add-bg)] space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--wiki-text)]">
                      Revisão v{resolvedDiff.newRev.version} (
                      {resolvedDiff.newRev.version === page.version
                        ? 'atual'
                        : 'posterior'}
                      )
                    </span>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setSelectedRevision(resolvedDiff.newRev)}
                        className="text-[var(--wiki-accent)] hover:underline cursor-pointer"
                      >
                        Ver revisão
                      </button>
                      {canRestore &&
                        resolvedDiff.newRev.version !== page.version && (
                          <button
                            type="button"
                            disabled={
                              restoringVersion === resolvedDiff.newRev.version
                            }
                            onClick={() =>
                              void handleRestore(resolvedDiff.newRev)
                            }
                            className="text-[var(--wiki-accent)] hover:underline disabled:opacity-50 cursor-pointer"
                          >
                            Restaurar
                          </button>
                        )}
                    </div>
                  </div>
                  <div className="text-[var(--wiki-text-muted)] tabular-nums">
                    {formatTimestamp(resolvedDiff.newRev.createdAt)} ·{' '}
                    {resolvedDiff.newRev.editorName}
                  </div>
                  <div className="text-[var(--wiki-text-muted)] italic">
                    {resolvedDiff.newRev.summary || 'Sem resumo de edição'}
                  </div>
                </div>
              </div>

              {/* Title Change Banner */}
              {resolvedDiff.diff.titleChanged && (
                <div className="border-b border-[var(--wiki-border)] px-4 py-2.5 bg-[var(--wiki-surface-alt)] text-xs space-y-1">
                  <div className="font-semibold text-[var(--wiki-text-muted)]">
                    Alteração no título do artigo:
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 font-mono">
                    <div className="border border-[var(--wiki-border)] bg-[var(--wiki-diff-del-bg)] px-2.5 py-1.5">
                      <span className="text-[var(--wiki-diff-del-text)] mr-1.5">−</span>
                      {resolvedDiff.fromVer === 0 ? (
                        <span className="text-[var(--wiki-text-subtle)] italic">
                          (sem título)
                        </span>
                      ) : (
                        renderInlineSegments(
                          resolvedDiff.diff.oldTitleSegments,
                          'old'
                        )
                      )}
                    </div>
                    <div className="border border-[var(--wiki-border)] bg-[var(--wiki-diff-add-bg)] px-2.5 py-1.5">
                      <span className="text-[var(--wiki-diff-add-text)] mr-1.5">+</span>
                      {renderInlineSegments(
                        resolvedDiff.diff.newTitleSegments,
                        'new'
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Diff Body */}
              {!resolvedDiff.diff.hasChanges ? (
                <div className="p-6 text-sm text-[var(--wiki-text-muted)] text-center">
                  Nenhuma diferença de conteúdo ou título entre estas duas
                  revisões.
                </div>
              ) : resolvedDiff.diff.addedLines === 0 &&
                resolvedDiff.diff.removedLines === 0 ? (
                <div className="p-5 text-xs text-[var(--wiki-text-muted)] text-center">
                  O corpo do artigo permaneceu idêntico (apenas o título foi
                  alterado).
                </div>
              ) : diffLayout === 'side-by-side' ? (
                <div className="overflow-x-auto">
                  <table className="w-full table-fixed border-collapse font-mono text-xs leading-relaxed">
                    <colgroup>
                      <col className="w-11" />
                      <col className="w-[calc(50%-2.75rem)]" />
                      <col className="w-11" />
                      <col className="w-[calc(50%-2.75rem)]" />
                    </colgroup>
                    <tbody className="divide-y divide-[var(--wiki-border)]">
                      {(showFullContext
                        ? resolvedDiff.diff.allSideBySideRows
                        : resolvedDiff.diff.sideBySideRows
                      ).map((row, idx) => {
                        if (row.kind === 'separator') {
                          return (
                            <tr
                              key={`sep-${idx}`}
                              className="bg-[var(--wiki-surface-alt)] text-[var(--wiki-text-subtle)]"
                            >
                              <td
                                colSpan={4}
                                className="px-4 py-1.5 text-center text-[11px] font-sans"
                              >
                                … {row.omittedCount}{' '}
                                {row.omittedCount === 1
                                  ? 'linha inalterada ocultada'
                                  : 'linhas inalteradas ocultadas'}{' '}
                                …
                              </td>
                            </tr>
                          );
                        }

                        const leftBg =
                          row.oldType === 'removed'
                            ? 'bg-[var(--wiki-diff-del-bg)] border-l-2 border-l-[var(--wiki-diff-del-text)]'
                            : row.oldType === 'empty'
                              ? 'bg-[var(--wiki-surface-alt)]'
                              : 'bg-[var(--wiki-surface)]';
                        const rightBg =
                          row.newType === 'added'
                            ? 'bg-[var(--wiki-diff-add-bg)] border-l-2 border-l-[var(--wiki-diff-add-text)]'
                            : row.newType === 'empty'
                              ? 'bg-[var(--wiki-surface-alt)]'
                              : 'bg-[var(--wiki-surface)]';

                        return (
                          <tr key={`sbs-${idx}`}>
                            <td className="py-1 px-2 text-right select-none text-[var(--wiki-text-subtle)] bg-[var(--wiki-surface-alt)] border-r border-[var(--wiki-border)] tabular-nums align-top">
                              {row.oldLineNumber ?? ''}
                            </td>
                            <td
                              className={`py-1 px-2.5 whitespace-pre-wrap break-words align-top border-r border-[var(--wiki-border)] ${leftBg}`}
                            >
                              {row.oldType === 'removed' && (
                                <span
                                  aria-hidden="true"
                                  className="select-none text-[var(--wiki-diff-del-text)] font-bold mr-1.5"
                                >
                                  −
                                </span>
                              )}
                              {renderInlineSegments(row.oldSegments, 'old')}
                            </td>
                            <td className="py-1 px-2 text-right select-none text-[var(--wiki-text-subtle)] bg-[var(--wiki-surface-alt)] border-r border-[var(--wiki-border)] tabular-nums align-top">
                              {row.newLineNumber ?? ''}
                            </td>
                            <td
                              className={`py-1 px-2.5 whitespace-pre-wrap break-words align-top ${rightBg}`}
                            >
                              {row.newType === 'added' && (
                                <span
                                  aria-hidden="true"
                                  className="select-none text-[var(--wiki-diff-add-text)] font-bold mr-1.5"
                                >
                                  +
                                </span>
                              )}
                              {renderInlineSegments(row.newSegments, 'new')}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse font-mono text-xs leading-relaxed">
                    <tbody className="divide-y divide-[var(--wiki-border)]">
                      {(showFullContext
                        ? resolvedDiff.diff.allUnifiedRows
                        : resolvedDiff.diff.unifiedRows
                      ).map((row, idx) => {
                        if (row.kind === 'separator') {
                          return (
                            <tr
                              key={`usep-${idx}`}
                              className="bg-[var(--wiki-surface-alt)] text-[var(--wiki-text-subtle)]"
                            >
                              <td
                                colSpan={4}
                                className="px-4 py-1.5 text-center text-[11px] font-sans"
                              >
                                … {row.omittedCount}{' '}
                                {row.omittedCount === 1
                                  ? 'linha inalterada ocultada'
                                  : 'linhas inalteradas ocultadas'}{' '}
                                …
                              </td>
                            </tr>
                          );
                        }

                        const rowBg =
                          row.kind === 'removed'
                            ? 'bg-[var(--wiki-diff-del-bg)]'
                            : row.kind === 'added'
                              ? 'bg-[var(--wiki-diff-add-bg)]'
                              : 'bg-[var(--wiki-surface)]';

                        return (
                          <tr key={`uni-${idx}`} className={rowBg}>
                            <td className="w-11 py-1 px-2 text-right select-none text-[var(--wiki-text-subtle)] bg-[var(--wiki-surface-alt)] border-r border-[var(--wiki-border)] tabular-nums align-top">
                              {row.oldLineNumber ?? ''}
                            </td>
                            <td className="w-11 py-1 px-2 text-right select-none text-[var(--wiki-text-subtle)] bg-[var(--wiki-surface-alt)] border-r border-[var(--wiki-border)] tabular-nums align-top">
                              {row.newLineNumber ?? ''}
                            </td>
                            <td className="w-6 py-1 text-center select-none font-bold align-top">
                              {row.kind === 'removed' ? (
                                <span className="text-[var(--wiki-diff-del-text)]">−</span>
                              ) : row.kind === 'added' ? (
                                <span className="text-[var(--wiki-diff-add-text)]">+</span>
                              ) : (
                                <span className="text-transparent">·</span>
                              )}
                            </td>
                            <td className="py-1 pr-3 whitespace-pre-wrap break-words align-top">
                              {renderInlineSegments(
                                row.segments,
                                row.kind === 'removed' ? 'old' : 'new'
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Revisions Table */}
      {loading ? (
        <p className="text-sm text-[var(--wiki-text-muted)]">Carregando histórico...</p>
      ) : revisions.length === 0 ? (
        <p className="text-sm text-[var(--wiki-text-muted)]">
          Nenhuma revisão registrada para esta página.
        </p>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={compareTo <= compareFrom || compareTo === 0}
              onClick={() => openDiff(compareFrom, compareTo)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] disabled:opacity-50 cursor-pointer"
            >
              <GitCompareArrows
                className="w-3.5 h-3.5 text-[var(--wiki-accent)]"
                aria-hidden="true"
              />
              <span>Comparar revisões selecionadas</span>
            </button>
            <span className="text-xs text-[var(--wiki-text-muted)]">
              Selecione duas versões nos marcadores abaixo ou clique em{' '}
              <span className="font-medium text-[var(--wiki-text)]">atual</span> /{' '}
              <span className="font-medium text-[var(--wiki-text)]">ant.</span> para
              abrir o link direto do diff.
            </span>
          </div>

          <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border)] text-xs font-semibold text-[var(--wiki-text-muted)]">
                  <th
                    className="py-2.5 px-2.5 text-center whitespace-nowrap"
                    title="Selecionar revisão anterior"
                  >
                    Ant.
                  </th>
                  <th
                    className="py-2.5 px-2.5 text-center whitespace-nowrap"
                    title="Selecionar revisão posterior"
                  >
                    Nova
                  </th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Diffs</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Versão</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">
                    Alteração
                  </th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Data e hora</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Editor</th>
                  <th className="py-2.5 px-3">Resumo</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--wiki-border)]">
                {revisions.map((rev, index) => {
                  const prevRev = revisions[index + 1] ?? null;
                  const prevVersionForDiff = prevRev ? prevRev.version : 0;
                  const charDelta = prevRev
                    ? rev.content.length - prevRev.content.length
                    : rev.content.length;
                  const deltaInfo = formatCharDelta(charDelta);

                  const isLatest =
                    latestRevision !== null &&
                    rev.version === latestRevision.version;
                  const isActivePairRow =
                    activeDiff &&
                    ((activeDiff.from === rev.version &&
                      activeDiff.to === latestRevision?.version) ||
                      (activeDiff.from === prevVersionForDiff &&
                        activeDiff.to === rev.version));

                  const currentDiffHref =
                    latestRevision && !isLatest
                      ? resolveDiffHref(rev.version, latestRevision.version)
                      : null;
                  const prevDiffHref = resolveDiffHref(
                    prevVersionForDiff,
                    rev.version
                  );

                  return (
                    <tr
                      key={rev.id}
                      className={
                        isActivePairRow
                          ? 'bg-[var(--wiki-surface-hover)]'
                          : 'hover:bg-[var(--wiki-surface-alt)]'
                      }
                    >
                      <td className="py-3 px-2.5 text-center">
                        <input
                          type="radio"
                          name="diff-from"
                          aria-label={`Selecionar revisão v${rev.version} como antiga`}
                          checked={compareFrom === rev.version}
                          disabled={rev.version >= compareTo}
                          onChange={() => setCompareFrom(rev.version)}
                          className="accent-[var(--wiki-accent)] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                        />
                      </td>
                      <td className="py-3 px-2.5 text-center">
                        <input
                          type="radio"
                          name="diff-to"
                          aria-label={`Selecionar revisão v${rev.version} como nova`}
                          checked={compareTo === rev.version}
                          disabled={rev.version <= compareFrom}
                          onChange={() => setCompareTo(rev.version)}
                          className="accent-[var(--wiki-accent)] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                        />
                      </td>
                      <td className="py-3 px-3 text-xs whitespace-nowrap text-[var(--wiki-text-muted)]">
                        <span>(</span>
                        {currentDiffHref && latestRevision ? (
                          <a
                            href={currentDiffHref}
                            onClick={(e) => {
                              e.preventDefault();
                              openDiff(rev.version, latestRevision.version);
                            }}
                            className="text-[var(--wiki-accent)] hover:underline"
                            title={`Comparar v${rev.version} com a versão atual v${latestRevision.version}`}
                          >
                            atual
                          </a>
                        ) : (
                          <span className="text-[var(--wiki-text-subtle)]">atual</span>
                        )}
                        <span className="mx-1 text-[var(--wiki-border-strong)]" aria-hidden="true">
                          |
                        </span>
                        <a
                          href={prevDiffHref}
                          onClick={(e) => {
                            e.preventDefault();
                            openDiff(prevVersionForDiff, rev.version);
                          }}
                          className="text-[var(--wiki-accent)] hover:underline"
                          title={
                            prevRev
                              ? `Comparar v${prevRev.version} com v${rev.version}`
                              : `Ver alterações iniciais da criação (v${rev.version})`
                          }
                        >
                          {prevRev ? 'ant.' : 'criação'}
                        </a>
                        <span>)</span>
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-[var(--wiki-text)] whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedRevision(
                              selectedRevision?.id === rev.id ? null : rev
                            )
                          }
                          className="text-[var(--wiki-accent)] hover:underline cursor-pointer"
                        >
                          v{rev.version}
                        </button>
                      </td>
                      <td
                        className={`py-3 px-3 text-xs font-mono tabular-nums text-right whitespace-nowrap ${deltaInfo.className}`}
                        title={`${rev.content.length.toLocaleString('pt-BR')} caracteres no total`}
                      >
                        {deltaInfo.label}
                      </td>
                      <td className="py-3 px-3 text-[var(--wiki-text-muted)] tabular-nums whitespace-nowrap">
                        {formatTimestamp(rev.createdAt)}
                      </td>
                      <td className="py-3 px-3 text-[var(--wiki-text)] whitespace-nowrap">
                        {rev.editorName}
                      </td>
                      <td className="py-3 px-3 text-[var(--wiki-text-muted)]">
                        {rev.summary || '—'}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap space-x-3">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedRevision(
                              selectedRevision?.id === rev.id ? null : rev
                            )
                          }
                          className="text-xs text-[var(--wiki-accent)] hover:underline cursor-pointer"
                        >
                          {selectedRevision?.id === rev.id ? 'Ocultar' : 'Ver'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyDiffLink(
                              prevVersionForDiff,
                              rev.version,
                              `row-${rev.id}`
                            )
                          }
                          className="text-xs text-[var(--wiki-accent)] hover:underline cursor-pointer"
                          title="Copiar link direto deste diff"
                        >
                          {copiedKey === `row-${rev.id}`
                            ? 'Copiado!'
                            : 'Link diff'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyDiffWikitext(
                              prevVersionForDiff,
                              rev.version,
                              `wikitext-${rev.id}`
                            )
                          }
                          className="text-xs text-[var(--wiki-accent)] hover:underline cursor-pointer"
                          title="Copiar sintaxe [[Especial:Diff/...]] para colar em outro artigo"
                        >
                          {copiedKey === `wikitext-${rev.id}`
                            ? 'Copiado!'
                            : 'Ref. wiki'}
                        </button>
                        {canRestore && rev.version !== page.version && (
                          <button
                            type="button"
                            disabled={restoringVersion === rev.version}
                            onClick={() => void handleRestore(rev)}
                            className="text-xs text-[var(--wiki-accent)] hover:underline disabled:opacity-50 cursor-pointer"
                          >
                            {restoringVersion === rev.version
                              ? 'Restaurando...'
                              : 'Restaurar'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedRevision && (
        <div className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] p-6 space-y-4">
          <div className="border-b border-[var(--wiki-border)] pb-2 flex items-baseline justify-between gap-4">
            <h2 className="font-serif text-xl text-[var(--wiki-text)]">
              {selectedRevision.title}
            </h2>
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-[var(--wiki-text-muted)] tabular-nums">
                Revisão v{selectedRevision.version}
              </span>
              <button
                type="button"
                onClick={() => setSelectedRevision(null)}
                className="text-xs text-[var(--wiki-accent)] hover:underline cursor-pointer"
              >
                Fechar visualização
              </button>
            </div>
          </div>
          <WikiRenderer
            content={selectedRevision.content}
            pagesBySlug={pagesBySlug}
            currentLang={page.language ?? 'PT'}
            currentPageSlug={page.slug}
            categoriesEnabled={categoriesEnabled}
            templatesEnabled={templatesEnabled}
            canCreateMissingPages={canCreateMissingPages}
            onNavigateSlug={onNavigateSlug}
            onCreateMissingPage={onCreateMissingPage}
            onOpenDiff={(diffSlug, fromV, toV) => {
              if (diffSlug === page.slug) {
                openDiff(fromV, toV);
              } else if (onOpenDiff) {
                onOpenDiff(diffSlug, fromV, toV);
              } else {
                onNavigateSlug(diffSlug);
              }
            }}
          />
        </div>
      )}
    </div>
  );
}
