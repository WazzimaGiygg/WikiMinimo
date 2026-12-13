import type { User } from 'firebase/auth';
import { Bot, CheckCircle2, Play, RotateCw, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  inspectArticleWithBots,
  WIKI_BOTS,
  type ArticleBotInspection,
  type WikiBotRuleId,
} from '../lib/wikiBots';
import {
  runBatchBotVerification,
  runBotVerificationForPage,
  type BotBatchExecutionResult,
  type BotPageExecutionResult,
} from '../lib/wikiService';
import type { WikiPage } from '../types/wiki';

interface WikiBotVerificationProps {
  user: User;
  pages: WikiPage[];
  isBlocked?: boolean;
  botVerificationEnabled?: boolean;
  templatesEnabled?: boolean;
  onNavigateSlug: (slug: string) => void;
  onNotify: (message: string) => void;
  onError: (message: string) => void;
}

type InspectionFilter = 'all' | 'pending' | 'tagged' | 'clean';

export function WikiBotVerification({
  user,
  pages,
  isBlocked = false,
  botVerificationEnabled = true,
  templatesEnabled = true,
  onNavigateSlug,
  onNotify,
  onError,
}: WikiBotVerificationProps) {
  const [selectedBotIds, setSelectedBotIds] = useState<WikiBotRuleId[]>(() =>
    WIKI_BOTS.map((b) => b.id)
  );
  const [filterMode, setFilterMode] = useState<InspectionFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [runningBatch, setRunningBatch] = useState(false);
  const [runningSlug, setRunningSlug] = useState<string | null>(null);
  const [batchReport, setBatchReport] =
    useState<BotBatchExecutionResult | null>(null);
  const [rowReports, setRowReports] = useState<
    Record<string, BotPageExecutionResult>
  >({});

  const inspectedRows = useMemo(() => {
    return pages.map((page) => ({
      page,
      inspection: inspectArticleWithBots(page, selectedBotIds),
    }));
  }, [pages, selectedBotIds]);

  const counts = useMemo(() => {
    let pending = 0;
    let tagged = 0;
    let clean = 0;
    for (const row of inspectedRows) {
      if (row.inspection.findings.length === 0) clean += 1;
      else if (row.inspection.missingTemplates.length > 0) pending += 1;
      else tagged += 1;
    }
    return {
      total: inspectedRows.length,
      pending,
      tagged,
      clean,
    };
  }, [inspectedRows]);

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return inspectedRows.filter(({ page, inspection }) => {
      if (filterMode === 'pending' && inspection.missingTemplates.length === 0) {
        return false;
      }
      if (
        filterMode === 'tagged' &&
        !(
          inspection.findings.length > 0 &&
          inspection.missingTemplates.length === 0
        )
      ) {
        return false;
      }
      if (filterMode === 'clean' && inspection.findings.length > 0) {
        return false;
      }
      if (!q) return true;
      return (
        page.title.toLowerCase().includes(q) ||
        page.authorName.toLowerCase().includes(q) ||
        page.slug.toLowerCase().includes(q)
      );
    });
  }, [inspectedRows, filterMode, searchTerm]);

  const toggleBot = (ruleId: WikiBotRuleId) => {
    setSelectedBotIds((prev) =>
      prev.includes(ruleId)
        ? prev.filter((id) => id !== ruleId)
        : [...prev, ruleId]
    );
  };

  const handleRunAllBots = async () => {
    if (!botVerificationEnabled) {
      onError(
        'A extensão "Bots de verificação automática" está desativada em Administração -> Extensões.'
      );
      return;
    }
    if (isBlocked) {
      onError('Sua conta está bloqueada temporariamente para ações editoriais.');
      return;
    }
    if (selectedBotIds.length === 0) {
      onError('Selecione ao menos um bot de verificação antes de executar.');
      return;
    }
    if (pages.length === 0) {
      onError('Não há artigos publicados para verificação.');
      return;
    }

    onError('');
    setRunningBatch(true);
    try {
      const report = await runBatchBotVerification({
        actor: user,
        pages,
        selectedBotIds,
      });
      setBatchReport(report);
      const mapped: Record<string, BotPageExecutionResult> = {};
      for (const item of report.results) {
        mapped[item.slug] = item;
      }
      setRowReports(mapped);
      onNotify(
        `Verificação por bots concluída: ${report.updatedPagesCount} artigo(s) receberam predefinições, ${report.notifiedTalksCount} discussão(ões) notificada(s) e ${report.skippedDuplicatesCount} já estavam notificados.`
      );
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Erro ao executar verificação automática em lote.'
      );
    } finally {
      setRunningBatch(false);
    }
  };

  const handleRunSinglePage = async (page: WikiPage) => {
    if (!botVerificationEnabled) {
      onError(
        'A extensão "Bots de verificação automática" está desativada em Administração -> Extensões.'
      );
      return;
    }
    if (isBlocked) {
      onError('Sua conta está bloqueada temporariamente para ações editoriais.');
      return;
    }
    if (selectedBotIds.length === 0) {
      onError('Selecione ao menos um bot de verificação antes de executar.');
      return;
    }

    onError('');
    setRunningSlug(page.slug);
    try {
      const res = await runBotVerificationForPage({
        actor: user,
        page,
        selectedBotIds,
      });
      setRowReports((prev) => ({
        ...prev,
        [page.slug]: res,
      }));
      if (res.status === 'clean') {
        onNotify(
          `"${page.title}" não apresentou irregularidades para os bots selecionados.`
        );
      } else if (res.status === 'skipped-duplicate') {
        onNotify(
          `"${page.title}": nenhuma nova inserção realizada pois a notificação já existe na página ou na discussão do criador.`
        );
      } else {
        const talkMsg = res.talkNotified
          ? 'e notificação enviada à página de discussão do criador'
          : '(notificação já existia na página de discussão)';
        onNotify(
          `"${page.title}": inserida(s) ${res.addedTemplates.join(', ')} ${talkMsg}.`
        );
      }
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : `Erro ao verificar "${page.title}".`
      );
    } finally {
      setRunningSlug(null);
    }
  };

  const renderInspectionDetails = (inspection: ArticleBotInspection) => {
    if (inspection.skippedNamespaceOrDisambig && inspection.findings.length === 0) {
      return (
        <span className="text-xs text-[var(--wiki-text-muted)]">
          Página auxiliar/desambiguação isenta de avisos editoriais
        </span>
      );
    }
    if (inspection.findings.length === 0) {
      return (
        <span className="text-xs text-[var(--wiki-success-text)] inline-flex items-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Sem irregularidades ({inspection.wordCount} palavras)</span>
        </span>
      );
    }

    return (
      <ul className="space-y-1 text-xs">
        {inspection.findings.map((finding) => (
          <li key={finding.ruleId} className="leading-snug text-[var(--wiki-text)]">
            <span className="font-semibold">{finding.botName}:</span>{' '}
            <span>{finding.reasonPt}</span>{' '}
            <code className="px-1 py-0.5 bg-[var(--wiki-surface-alt)] border border-[var(--wiki-border)] text-[11px]">
              {finding.templateMarkup}
            </code>{' '}
            {finding.alreadyOnPage ? (
              <span className="text-[var(--wiki-text-muted)]">(já na página)</span>
            ) : (
              <span className="text-[var(--wiki-warn-text)] font-medium">(pendente)</span>
            )}
          </li>
        ))}
      </ul>
    );
  };

  const renderExecutionStatus = (slug: string) => {
    const res = rowReports[slug];
    if (!res) {
      return <span className="text-xs text-[var(--wiki-text-subtle)]">Não executado</span>;
    }
    if (res.status === 'error') {
      return (
        <span className="text-xs text-[var(--wiki-red-link)]">
          Erro: {res.errorMessage || 'falha'}
        </span>
      );
    }
    if (res.status === 'clean') {
      return <span className="text-xs text-[var(--wiki-success-text)]">Conforme</span>;
    }
    if (res.status === 'skipped-duplicate') {
      return (
        <span className="text-xs text-[var(--wiki-text-muted)]">
          Ignorado (já existe na página ou discussão)
        </span>
      );
    }
    return (
      <div className="text-xs space-y-0.5">
        <div className="text-[var(--wiki-success-text)] font-medium">
          Predefinição inserida ({res.addedTemplates.join(', ')})
        </div>
        <div className="text-[var(--wiki-text-muted)]">
          {res.talkNotified
            ? 'Discussão do criador notificada'
            : 'Discussão já notificada anteriormente'}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--wiki-border)] pb-3">
          <div className="space-y-1">
            <h2 className="font-serif text-[1.45rem] font-normal text-[var(--wiki-text)] flex items-center gap-2">
              <Bot className="w-5 h-5 text-[var(--wiki-accent)] shrink-0" aria-hidden="true" />
              <span>Verificação Automática por Bots</span>
            </h2>
            <p className="text-sm text-[var(--wiki-text-muted)] max-w-2xl leading-relaxed">
              Cada artigo criado é verificado automaticamente e o administrador pode executar uma varredura completa abaixo. Sempre que qualquer predefinição de bot for adicionada ao artigo, um aviso automático (<code>{'{{Aviso-bot}}'}</code>) é inserido na página de discussão do criador — sem duplicar avisos já existentes na página ou na discussão.
            </p>
          </div>

          <button
            type="button"
            disabled={
              runningBatch ||
              selectedBotIds.length === 0 ||
              isBlocked ||
              !botVerificationEnabled
            }
            onClick={() => void handleRunAllBots()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {runningBatch ? (
              <RotateCw className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
            ) : (
              <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {runningBatch
                ? 'Executando bots...'
                : 'Executar verificação automática em todos os artigos'}
            </span>
          </button>
        </div>

        {!templatesEnabled && (
          <div className="border border-[var(--wiki-warn-border)] bg-[var(--wiki-warn-bg)] px-4 py-2.5 text-xs text-[var(--wiki-text)]">
            A extensão <strong>Predefinições</strong> está desativada no momento. As marcações inseridas pelos bots aparecerão apenas como código simples até que a extensão seja reativada.
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-3">
            <div className="text-xs text-[var(--wiki-text-muted)]">Artigos analisados</div>
            <div className="font-serif text-xl text-[var(--wiki-text)] tabular-nums mt-0.5">
              {counts.total}
            </div>
          </div>
          <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-3">
            <div className="text-xs text-[var(--wiki-text-muted)]">Pendentes de marcação</div>
            <div className="font-serif text-xl text-[var(--wiki-warn-text)] tabular-nums mt-0.5">
              {counts.pending}
            </div>
          </div>
          <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-3">
            <div className="text-xs text-[var(--wiki-text-muted)]">Já marcados na página</div>
            <div className="font-serif text-xl text-[var(--wiki-accent)] tabular-nums mt-0.5">
              {counts.tagged}
            </div>
          </div>
          <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-3">
            <div className="text-xs text-[var(--wiki-text-muted)]">Sem irregularidades</div>
            <div className="font-serif text-xl text-[var(--wiki-success-text)] tabular-nums mt-0.5">
              {counts.clean}
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--wiki-text-muted)]">
          Bots ativos nesta verificação
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {WIKI_BOTS.map((bot) => {
            const active = selectedBotIds.includes(bot.id);
            return (
              <label
                key={bot.id}
                className={`flex items-start gap-3 border p-3.5 cursor-pointer transition-colors ${
                  active
                    ? 'border-[var(--wiki-accent)] bg-[var(--wiki-surface)]'
                    : 'border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] opacity-75'
                }`}
              >
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => toggleBot(bot.id)}
                  className="mt-1 accent-[var(--wiki-accent)] shrink-0"
                />
                <div className="space-y-1 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[var(--wiki-text)]">
                      {bot.botName}
                    </span>
                    <span className="text-xs text-[var(--wiki-text-muted)]">
                      · {bot.labelPt}
                    </span>
                    <code className="text-[11px] bg-[var(--wiki-surface-alt)] border border-[var(--wiki-border)] px-1.5 py-0.5 text-[var(--wiki-text)]">
                      {bot.templateLabel}
                    </code>
                  </div>
                  <p className="text-xs text-[var(--wiki-text-muted)] leading-relaxed">
                    {bot.descriptionPt}
                  </p>
                </div>
              </label>
            );
          })}
        </div>
      </section>

      {batchReport && (
        <section
          aria-live="polite"
          className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] p-4 space-y-2"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--wiki-text)]">
            <ShieldCheck className="w-4 h-4 text-[var(--wiki-accent)] shrink-0" aria-hidden="true" />
            <span>Resumo da última execução em lote</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs text-[var(--wiki-text)] tabular-nums pt-1">
            <div>
              <span className="text-[var(--wiki-text-muted)] block">Verificados</span>
              <strong>{batchReport.scannedCount}</strong>
            </div>
            <div>
              <span className="text-[var(--wiki-text-muted)] block">Páginas marcadas</span>
              <strong>{batchReport.updatedPagesCount}</strong>
            </div>
            <div>
              <span className="text-[var(--wiki-text-muted)] block">Discussões notificadas</span>
              <strong>{batchReport.notifiedTalksCount}</strong>
            </div>
            <div>
              <span className="text-[var(--wiki-text-muted)] block">Ignorados (já existentes)</span>
              <strong>{batchReport.skippedDuplicatesCount}</strong>
            </div>
            <div>
              <span className="text-[var(--wiki-text-muted)] block">Conformes</span>
              <strong>{batchReport.cleanCount}</strong>
            </div>
          </div>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-1">
            {(
              [
                ['all', `Todos (${counts.total})`],
                ['pending', `Pendentes (${counts.pending})`],
                ['tagged', `Já marcados (${counts.tagged})`],
                ['clean', `Conformes (${counts.clean})`],
              ] as Array<[InspectionFilter, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilterMode(key)}
                className={`px-3 py-1.5 text-xs whitespace-nowrap transition-colors cursor-pointer ${
                  filterMode === key
                    ? 'bg-[var(--wiki-surface)] border border-[var(--wiki-border-strong)] text-[var(--wiki-text)] font-medium'
                    : 'text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filtrar artigo ou criador..."
            className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-1.5 text-sm text-[var(--wiki-text)] w-full sm:w-64 focus:outline-none focus:border-[var(--wiki-accent)]"
          />
        </div>

        {filteredRows.length === 0 ? (
          <p className="text-sm text-[var(--wiki-text-muted)] border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4">
            Nenhum artigo corresponde ao filtro selecionado.
          </p>
        ) : (
          <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border)] text-xs font-semibold text-[var(--wiki-text-muted)]">
                  <th className="py-2.5 px-4">Artigo e criador</th>
                  <th className="py-2.5 px-4">Diagnóstico dos bots</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Situação</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">
                    Ação
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--wiki-border)]">
                {filteredRows.map(({ page, inspection }) => {
                  const isBusy =
                    runningBatch || runningSlug === page.slug || isBlocked;
                  return (
                    <tr key={page.id} className="align-top hover:bg-[var(--wiki-surface-alt)]">
                      <td className="py-3 px-4 space-y-1 min-w-[180px]">
                        <div>
                          <button
                            type="button"
                            onClick={() => onNavigateSlug(page.slug)}
                            className="text-[var(--wiki-accent)] hover:underline font-medium text-left cursor-pointer"
                          >
                            {page.title}
                          </button>
                        </div>
                        <div className="text-xs text-[var(--wiki-text-muted)] tabular-nums">
                          Criador: {page.authorName} · {page.language ?? 'PT'} · v
                          {page.version}
                        </div>
                      </td>
                      <td className="py-3 px-4 min-w-[260px]">
                        {renderInspectionDetails(inspection)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {renderExecutionStatus(page.slug)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={isBusy || selectedBotIds.length === 0}
                          onClick={() => void handleRunSinglePage(page)}
                          className="px-3 py-1.5 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-alt)] disabled:opacity-50 whitespace-nowrap cursor-pointer"
                        >
                          {runningSlug === page.slug
                            ? 'Verificando...'
                            : 'Verificar com bots'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
