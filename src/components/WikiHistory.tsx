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
  onNavigateSlug: (slug: string) => void;
  onCreateMissingPage: (title: string) => void;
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
      className: 'text-[#14866D] font-medium',
    };
  }
  if (delta < 0) {
    return {
      label: `${delta.toLocaleString('pt-BR')}`,
      className: 'text-[#B32424] font-medium',
    };
  }
  return {
    label: '0',
    className: 'text-[#54595D]',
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
          className="bg-[#FFC7C2] text-[#7A0C0C] no-underline px-0.5 rounded-[1px]"
        >
          {seg.text}
        </del>
      );
    }
    if (seg.type === 'added') {
      return (
        <ins
          key={idx}
          className="bg-[#BBEBC8] text-[#0D4A1F] no-underline px-0.5 rounded-[1px]"
        >
          {seg.text}
        </ins>
      );
    }
    return (
      <span
        key={idx}
        className={side === 'old' ? 'text-[#202122]' : 'text-[#202122]'}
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
      <div className="border-b border-[#A2A9B1] pb-2 flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="font-serif text-[1.9rem] font-normal text-[#202122]">
          Histórico de revisões: {page.title}
        </h1>
        {revisions.length > 0 && (
          <span className="text-xs text-[#54595D] tabular-nums">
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
          className="border border-[#A2A9B1] bg-white"
        >
          {loading || !resolvedDiff ? (
            <div className="p-5 text-sm text-[#54595D]">
              Carregando comparação de revisões...
            </div>
          ) : resolvedDiff.notFound ? (
            <div className="p-5 flex flex-wrap items-center justify-between gap-4 bg-[#FEF6E7]">
              <p className="text-sm text-[#202122]">
                Não foi possível localizar as revisões{' '}
                <span className="font-mono">v{resolvedDiff.fromVer}</span> e{' '}
                <span className="font-mono">v{resolvedDiff.toVer}</span> neste
                histórico.
              </p>
              <button
                type="button"
                onClick={closeDiff}
                className="px-3 py-1.5 text-xs border border-[#A2A9B1] bg-white text-[#202122] hover:bg-[#F8F9FA] cursor-pointer"
              >
                Fechar comparação
              </button>
            </div>
          ) : (
            <div>
              {/* Diff Header Bar */}
              <div className="border-b border-[#EAECF0] bg-[#F8F9FA] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#202122]">
                    <GitCompareArrows
                      className="w-4 h-4 text-[#3366CC] shrink-0"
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
                    <span className="text-[#14866D] font-mono">
                      +{resolvedDiff.diff.addedLines} linhas
                    </span>
                    <span className="text-[#A2A9B1]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#B32424] font-mono">
                      −{resolvedDiff.diff.removedLines} linhas
                    </span>
                    <span className="text-[#A2A9B1]" aria-hidden="true">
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
                  <div className="inline-flex border border-[#A2A9B1] bg-white">
                    <button
                      type="button"
                      onClick={() => setDiffLayout('side-by-side')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs cursor-pointer ${
                        diffLayout === 'side-by-side'
                          ? 'bg-[#3366CC] text-white font-medium'
                          : 'text-[#202122] hover:bg-[#F8F9FA]'
                      }`}
                    >
                      <Columns2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Lado a lado</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiffLayout('unified')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs border-l border-[#A2A9B1] cursor-pointer ${
                        diffLayout === 'unified'
                          ? 'bg-[#3366CC] text-white font-medium'
                          : 'text-[#202122] hover:bg-[#F8F9FA]'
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
                      className="px-2.5 py-1 text-xs border border-[#A2A9B1] bg-white text-[#202122] hover:bg-[#EAECF0]/50 cursor-pointer"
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
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#A2A9B1] bg-white text-[#3366CC] hover:bg-[#EAECF0]/50 cursor-pointer"
                  >
                    {copiedKey === 'header-diff-link' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#14866D]" aria-hidden="true" />
                        <span className="text-[#14866D]">Link copiado</span>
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
                    onClick={closeDiff}
                    aria-label="Fechar comparação de diff"
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#A2A9B1] bg-white text-[#54595D] hover:text-[#202122] hover:bg-[#EAECF0]/50 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Fechar</span>
                  </button>
                </div>
              </div>

              {/* Direct Permalink & Prev/Next Diff Navigation */}
              <div className="border-b border-[#EAECF0] px-4 py-2 bg-white flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Link2
                    className="w-3.5 h-3.5 text-[#54595D] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="text-[#54595D] shrink-0">Link do diff:</span>
                  <a
                    href={resolveDiffHref(
                      resolvedDiff.fromVer,
                      resolvedDiff.toVer
                    )}
                    onClick={(e) => {
                      e.preventDefault();
                      openDiff(resolvedDiff.fromVer, resolvedDiff.toVer);
                    }}
                    className="font-mono text-[#3366CC] hover:underline truncate"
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
                      className="inline-flex items-center gap-1 text-[#3366CC] hover:underline"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edição anterior</span>
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[#A2A9B1]">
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
                      className="inline-flex items-center gap-1 text-[#3366CC] hover:underline"
                    >
                      <span>Edição seguinte</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[#A2A9B1]">
                      <span>Edição seguinte</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  )}
                </div>
              </div>

              {/* Metadata Comparison Header (Old vs New) */}
              <div className="grid grid-cols-1 md:grid-cols-2 border-b border-[#EAECF0] divide-y md:divide-y-0 md:divide-x divide-[#EAECF0] text-xs">
                <div className="p-3.5 bg-[#FFF8F6] space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#202122]">
                      {resolvedDiff.fromVer === 0
                        ? 'Estado inicial (página vazia)'
                        : `Revisão v${resolvedDiff.oldRev.version} (anterior)`}
                    </span>
                    {resolvedDiff.fromVer > 0 && (
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setSelectedRevision(resolvedDiff.oldRev)}
                          className="text-[#3366CC] hover:underline cursor-pointer"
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
                              className="text-[#3366CC] hover:underline disabled:opacity-50 cursor-pointer"
                            >
                              Restaurar
                            </button>
                          )}
                      </div>
                    )}
                  </div>
                  <div className="text-[#54595D] tabular-nums">
                    {resolvedDiff.fromVer === 0
                      ? '—'
                      : `${formatTimestamp(resolvedDiff.oldRev.createdAt)} · ${resolvedDiff.oldRev.editorName}`}
                  </div>
                  <div className="text-[#54595D] italic">
                    {resolvedDiff.oldRev.summary || 'Sem resumo de edição'}
                  </div>
                </div>

                <div className="p-3.5 bg-[#F4FBF7] space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#202122]">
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
                        className="text-[#3366CC] hover:underline cursor-pointer"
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
                            className="text-[#3366CC] hover:underline disabled:opacity-50 cursor-pointer"
                          >
                            Restaurar
                          </button>
                        )}
                    </div>
                  </div>
                  <div className="text-[#54595D] tabular-nums">
                    {formatTimestamp(resolvedDiff.newRev.createdAt)} ·{' '}
                    {resolvedDiff.newRev.editorName}
                  </div>
                  <div className="text-[#54595D] italic">
                    {resolvedDiff.newRev.summary || 'Sem resumo de edição'}
                  </div>
                </div>
              </div>

              {/* Title Change Banner */}
              {resolvedDiff.diff.titleChanged && (
                <div className="border-b border-[#EAECF0] px-4 py-2.5 bg-[#F8F9FA] text-xs space-y-1">
                  <div className="font-semibold text-[#54595D]">
                    Alteração no título do artigo:
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 font-mono">
                    <div className="border border-[#EAECF0] bg-[#FFF1F0] px-2.5 py-1.5">
                      <span className="text-[#B32424] mr-1.5">−</span>
                      {resolvedDiff.fromVer === 0 ? (
                        <span className="text-[#72777D] italic">
                          (sem título)
                        </span>
                      ) : (
                        renderInlineSegments(
                          resolvedDiff.diff.oldTitleSegments,
                          'old'
                        )
                      )}
                    </div>
                    <div className="border border-[#EAECF0] bg-[#F0F9F4] px-2.5 py-1.5">
                      <span className="text-[#14866D] mr-1.5">+</span>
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
                <div className="p-6 text-sm text-[#54595D] text-center">
                  Nenhuma diferença de conteúdo ou título entre estas duas
                  revisões.
                </div>
              ) : resolvedDiff.diff.addedLines === 0 &&
                resolvedDiff.diff.removedLines === 0 ? (
                <div className="p-5 text-xs text-[#54595D] text-center">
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
                    <tbody className="divide-y divide-[#EAECF0]">
                      {(showFullContext
                        ? resolvedDiff.diff.allSideBySideRows
                        : resolvedDiff.diff.sideBySideRows
                      ).map((row, idx) => {
                        if (row.kind === 'separator') {
                          return (
                            <tr
                              key={`sep-${idx}`}
                              className="bg-[#F8F9FA] text-[#72777D]"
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
                            ? 'bg-[#FFF1F0] border-l-2 border-l-[#D73A49]'
                            : row.oldType === 'empty'
                              ? 'bg-[#F8F9FA]/70'
                              : 'bg-white';
                        const rightBg =
                          row.newType === 'added'
                            ? 'bg-[#F0F9F4] border-l-2 border-l-[#1A7F37]'
                            : row.newType === 'empty'
                              ? 'bg-[#F8F9FA]/70'
                              : 'bg-white';

                        return (
                          <tr key={`sbs-${idx}`}>
                            <td className="py-1 px-2 text-right select-none text-[#72777D] bg-[#F8F9FA] border-r border-[#EAECF0] tabular-nums align-top">
                              {row.oldLineNumber ?? ''}
                            </td>
                            <td
                              className={`py-1 px-2.5 whitespace-pre-wrap break-words align-top border-r border-[#EAECF0] ${leftBg}`}
                            >
                              {row.oldType === 'removed' && (
                                <span
                                  aria-hidden="true"
                                  className="select-none text-[#B32424] font-bold mr-1.5"
                                >
                                  −
                                </span>
                              )}
                              {renderInlineSegments(row.oldSegments, 'old')}
                            </td>
                            <td className="py-1 px-2 text-right select-none text-[#72777D] bg-[#F8F9FA] border-r border-[#EAECF0] tabular-nums align-top">
                              {row.newLineNumber ?? ''}
                            </td>
                            <td
                              className={`py-1 px-2.5 whitespace-pre-wrap break-words align-top ${rightBg}`}
                            >
                              {row.newType === 'added' && (
                                <span
                                  aria-hidden="true"
                                  className="select-none text-[#14866D] font-bold mr-1.5"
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
                    <tbody className="divide-y divide-[#EAECF0]">
                      {(showFullContext
                        ? resolvedDiff.diff.allUnifiedRows
                        : resolvedDiff.diff.unifiedRows
                      ).map((row, idx) => {
                        if (row.kind === 'separator') {
                          return (
                            <tr
                              key={`usep-${idx}`}
                              className="bg-[#F8F9FA] text-[#72777D]"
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
                            ? 'bg-[#FFF1F0]'
                            : row.kind === 'added'
                              ? 'bg-[#F0F9F4]'
                              : 'bg-white';

                        return (
                          <tr key={`uni-${idx}`} className={rowBg}>
                            <td className="w-11 py-1 px-2 text-right select-none text-[#72777D] bg-[#F8F9FA] border-r border-[#EAECF0] tabular-nums align-top">
                              {row.oldLineNumber ?? ''}
                            </td>
                            <td className="w-11 py-1 px-2 text-right select-none text-[#72777D] bg-[#F8F9FA] border-r border-[#EAECF0] tabular-nums align-top">
                              {row.newLineNumber ?? ''}
                            </td>
                            <td className="w-6 py-1 text-center select-none font-bold align-top">
                              {row.kind === 'removed' ? (
                                <span className="text-[#B32424]">−</span>
                              ) : row.kind === 'added' ? (
                                <span className="text-[#14866D]">+</span>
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
        <p className="text-sm text-[#54595D]">Carregando histórico...</p>
      ) : revisions.length === 0 ? (
        <p className="text-sm text-[#54595D]">
          Nenhuma revisão registrada para esta página.
        </p>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={compareTo <= compareFrom || compareTo === 0}
              onClick={() => openDiff(compareFrom, compareTo)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium border border-[#A2A9B1] bg-[#F8F9FA] text-[#202122] hover:bg-[#EAECF0] disabled:opacity-50 cursor-pointer"
            >
              <GitCompareArrows
                className="w-3.5 h-3.5 text-[#3366CC]"
                aria-hidden="true"
              />
              <span>Comparar revisões selecionadas</span>
            </button>
            <span className="text-xs text-[#54595D]">
              Selecione duas versões nos marcadores abaixo ou clique em{' '}
              <span className="font-medium text-[#202122]">atual</span> /{' '}
              <span className="font-medium text-[#202122]">ant.</span> para
              abrir o link direto do diff.
            </span>
          </div>

          <div className="border border-[#EAECF0] bg-white overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F8F9FA] border-b border-[#EAECF0] text-xs font-semibold text-[#54595D]">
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
              <tbody className="divide-y divide-[#EAECF0]">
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
                          ? 'bg-[#EAF3FF]/60'
                          : 'hover:bg-[#F8F9FA]/60'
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
                          className="accent-[#3366CC] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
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
                          className="accent-[#3366CC] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                        />
                      </td>
                      <td className="py-3 px-3 text-xs whitespace-nowrap text-[#54595D]">
                        <span>(</span>
                        {currentDiffHref && latestRevision ? (
                          <a
                            href={currentDiffHref}
                            onClick={(e) => {
                              e.preventDefault();
                              openDiff(rev.version, latestRevision.version);
                            }}
                            className="text-[#3366CC] hover:underline"
                            title={`Comparar v${rev.version} com a versão atual v${latestRevision.version}`}
                          >
                            atual
                          </a>
                        ) : (
                          <span className="text-[#72777D]">atual</span>
                        )}
                        <span className="mx-1 text-[#A2A9B1]" aria-hidden="true">
                          |
                        </span>
                        <a
                          href={prevDiffHref}
                          onClick={(e) => {
                            e.preventDefault();
                            openDiff(prevVersionForDiff, rev.version);
                          }}
                          className="text-[#3366CC] hover:underline"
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
                      <td className="py-3 px-3 font-mono tabular-nums text-[#202122] whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedRevision(
                              selectedRevision?.id === rev.id ? null : rev
                            )
                          }
                          className="text-[#3366CC] hover:underline cursor-pointer"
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
                      <td className="py-3 px-3 text-[#54595D] tabular-nums whitespace-nowrap">
                        {formatTimestamp(rev.createdAt)}
                      </td>
                      <td className="py-3 px-3 text-[#202122] whitespace-nowrap">
                        {rev.editorName}
                      </td>
                      <td className="py-3 px-3 text-[#54595D]">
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
                          className="text-xs text-[#3366CC] hover:underline cursor-pointer"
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
                          className="text-xs text-[#3366CC] hover:underline cursor-pointer"
                          title="Copiar link direto deste diff"
                        >
                          {copiedKey === `row-${rev.id}`
                            ? 'Copiado!'
                            : 'Link diff'}
                        </button>
                        {canRestore && rev.version !== page.version && (
                          <button
                            type="button"
                            disabled={restoringVersion === rev.version}
                            onClick={() => void handleRestore(rev)}
                            className="text-xs text-[#3366CC] hover:underline disabled:opacity-50 cursor-pointer"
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
        <div className="border border-[#A2A9B1] bg-white p-6 space-y-4">
          <div className="border-b border-[#EAECF0] pb-2 flex items-baseline justify-between gap-4">
            <h2 className="font-serif text-xl text-[#202122]">
              {selectedRevision.title}
            </h2>
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-[#54595D] tabular-nums">
                Revisão v{selectedRevision.version}
              </span>
              <button
                type="button"
                onClick={() => setSelectedRevision(null)}
                className="text-xs text-[#3366CC] hover:underline cursor-pointer"
              >
                Fechar visualização
              </button>
            </div>
          </div>
          <WikiRenderer
            content={selectedRevision.content}
            pagesBySlug={pagesBySlug}
            currentLang={page.language ?? 'PT'}
            categoriesEnabled={categoriesEnabled}
            templatesEnabled={templatesEnabled}
            canCreateMissingPages={canCreateMissingPages}
            onNavigateSlug={onNavigateSlug}
            onCreateMissingPage={onCreateMissingPage}
          />
        </div>
      )}
    </div>
  );
}
