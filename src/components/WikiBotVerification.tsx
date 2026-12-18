import type { User } from 'firebase/auth';
import {
  AppWindow,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  LayoutGrid,
  List,
  Pencil,
  Play,
  RotateCw,
  Search,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  useUnifiedBrowser,
  WikiUnifiedBreadcrumbPrefix,
  WikiUnifiedTreeWrapper,
} from '../context/WikiUnifiedBrowserContext';
import { stripSectionPrefix } from '../lib/wikiRootNavigation';
import {
  ALL_BOT_RULE_IDS,
  ARTICLE_QUEUE_PRESETS,
  BOT_CATEGORY_LABELS,
  BOT_PROFILE_PRESETS,
  inspectArticleWithBots,
  isNewlyCreatedArticle,
  matchesArticleQueuePreset,
  WIKI_BOTS,
  type ArticleBotInspection,
  type ArticleQueuePresetId,
  type BotSearchProfileId,
  type WikiBotRuleId,
} from '../lib/wikiBots';
import {
  BOTS_FOLDER_PATH,
  getBotExplorerParentPath,
  listBotExplorerFolder,
  normalizeBotExplorerPath,
  type BotFsItem,
} from '../lib/wikiBotsBrowser';
import { formatBytesCompact } from '../lib/wikiDatabaseBrowser';
import {
  EXTENSIONS_FOLDER_PATH,
  EXTENSIONS_PARENT_PATH,
  SYSTEM_MAIN_PATH,
} from '../lib/wikiExtensionsBrowser';
import {
  runBatchBotVerification,
  runBotVerificationForPage,
  type BotBatchExecutionResult,
  type BotPageExecutionResult,
} from '../lib/wikiService';
import type { WikiExtensionsConfig, WikiPage } from '../types/wiki';

interface WikiBotVerificationProps {
  user: User;
  pages: WikiPage[];
  extensionsConfig?: WikiExtensionsConfig;
  isBlocked?: boolean;
  botVerificationEnabled?: boolean;
  templatesEnabled?: boolean;
  onNavigateSlug: (slug: string) => void;
  onOpenExtensionsTab?: () => void;
  onNotify: (message: string) => void;
  onError: (message: string) => void;
}

type ViewLayout = 'details' | 'icons';
type SortField = 'name' | 'type' | 'status' | 'size';

export function WikiBotVerification({
  user,
  pages,
  extensionsConfig,
  isBlocked = false,
  botVerificationEnabled = true,
  templatesEnabled = true,
  onNavigateSlug,
  onOpenExtensionsTab,
  onNotify,
  onError,
}: WikiBotVerificationProps) {
  const [selectedBotIds, setSelectedBotIds] = useState<WikiBotRuleId[]>(
    () => [...ALL_BOT_RULE_IDS]
  );
  const [queuePreset, setQueuePreset] = useState<ArticleQueuePresetId>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [runningBatch, setRunningBatch] = useState(false);
  const [runningNewOnly, setRunningNewOnly] = useState(false);
  const [runningSlug, setRunningSlug] = useState<string | null>(null);
  const [runningExecutableId, setRunningExecutableId] = useState<string | null>(
    null
  );
  const [batchReport, setBatchReport] =
    useState<BotBatchExecutionResult | null>(null);
  const [batchScopeLabel, setBatchScopeLabel] = useState<string>(
    'todos os artigos'
  );
  const [rowReports, setRowReports] = useState<
    Record<string, BotPageExecutionResult>
  >({});

  const unified = useUnifiedBrowser();
  const sectionPrefix = '/administracao/verificacao-bots';

  // OS File Explorer navigation state
  const [historyStack, setHistoryStack] = useState<string[]>([
    BOTS_FOLDER_PATH,
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const currentPath = historyStack[historyIndex] ?? BOTS_FOLDER_PATH;

  const [selectedFsItemId, setSelectedFsItemId] = useState<string | null>(
    'runner-recentes'
  );
  const [viewLayout, setViewLayout] = useState<ViewLayout>('details');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [fsFilterQuery, setFsFilterQuery] = useState('');
  const [editingAddress, setEditingAddress] = useState(false);
  const [addressDraft, setAddressDraft] = useState(
    `${sectionPrefix}${BOTS_FOLDER_PATH}`
  );
  const [expandedSystem, setExpandedSystem] = useState(true);
  const [expandedExtensionsParent, setExpandedExtensionsParent] =
    useState(true);
  const fullDisplayPath = `${sectionPrefix}${
    currentPath === '/' ? '' : currentPath
  }`;

  useEffect(() => {
    const pending = unified.consumePendingSubPath('admin', 'bot-check');
    if (pending !== null) {
      const norm = normalizeBotExplorerPath(pending);
      setHistoryStack([norm]);
      setHistoryIndex(0);
      setSelectedFsItemId(
        norm === BOTS_FOLDER_PATH ? 'runner-recentes' : null
      );
    }
  }, [unified]);

  useEffect(() => {
    setAddressDraft(fullDisplayPath);
    if (currentPath === BOTS_FOLDER_PATH) {
      setSelectedFsItemId((prev) =>
        prev && (prev.startsWith('runner-') || prev.startsWith('bot-'))
          ? prev
          : 'runner-recentes'
      );
    } else {
      setSelectedFsItemId(null);
    }
  }, [currentPath, fullDisplayPath]);

  const inspectedRows = useMemo(() => {
    const now = Date.now();
    return pages.map((page) => ({
      page,
      isNew: isNewlyCreatedArticle(page, now),
      inspection: inspectArticleWithBots(page, selectedBotIds),
    }));
  }, [pages, selectedBotIds]);

  const activeProfileId = useMemo<BotSearchProfileId | null>(() => {
    const selectedSet = new Set(selectedBotIds);
    for (const preset of BOT_PROFILE_PRESETS) {
      if (
        preset.ruleIds.length === selectedSet.size &&
        preset.ruleIds.every((id) => selectedSet.has(id))
      ) {
        return preset.id;
      }
    }
    return null;
  }, [selectedBotIds]);

  const activeProfileDesc = useMemo(() => {
    const matched = BOT_PROFILE_PRESETS.find((p) => p.id === activeProfileId);
    return (
      matched?.descriptionPt ??
      `Seleção personalizada: ${selectedBotIds.length} de ${WIKI_BOTS.length} bots ativos.`
    );
  }, [activeProfileId, selectedBotIds.length]);

  const counts = useMemo(() => {
    let pending = 0;
    let tagged = 0;
    let clean = 0;
    let newCreated = 0;
    const presetCounts: Record<ArticleQueuePresetId, number> = {
      all: inspectedRows.length,
      'new-created': 0,
      pending: 0,
      sources: 0,
      structure: 0,
      style: 0,
      conduct: 0,
      tagged: 0,
      clean: 0,
    };
    const now = Date.now();

    for (const row of inspectedRows) {
      if (row.isNew) newCreated += 1;
      if (row.inspection.findings.length === 0) clean += 1;
      else if (row.inspection.missingTemplates.length > 0) pending += 1;
      else tagged += 1;

      for (const preset of ARTICLE_QUEUE_PRESETS) {
        if (preset.id === 'all') continue;
        if (matchesArticleQueuePreset(row.page, row.inspection, preset.id, now)) {
          presetCounts[preset.id] += 1;
        }
      }
    }

    return {
      total: inspectedRows.length,
      newCreated,
      pending,
      tagged,
      clean,
      presetCounts,
    };
  }, [inspectedRows]);

  const newCreatedPages = useMemo(
    () => inspectedRows.filter((r) => r.isNew).map((r) => r.page),
    [inspectedRows]
  );

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const now = Date.now();
    return inspectedRows.filter(({ page, inspection }) => {
      if (!matchesArticleQueuePreset(page, inspection, queuePreset, now)) {
        return false;
      }
      if (!q) return true;
      const matchesMeta =
        page.title.toLowerCase().includes(q) ||
        page.authorName.toLowerCase().includes(q) ||
        page.slug.toLowerCase().includes(q);
      if (matchesMeta) return true;
      return inspection.findings.some(
        (f) =>
          f.botName.toLowerCase().includes(q) ||
          f.templateMarkup.toLowerCase().includes(q) ||
          f.reasonPt.toLowerCase().includes(q)
      );
    });
  }, [inspectedRows, queuePreset, searchTerm]);

  const fsListing = useMemo(
    () => listBotExplorerFolder(currentPath, selectedBotIds, extensionsConfig),
    [currentPath, selectedBotIds, extensionsConfig]
  );

  const displayedFsItems = useMemo(() => {
    const q = fsFilterQuery.trim().toLowerCase();
    const filtered = fsListing.items.filter((item) => {
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.classification.typeLabel.toLowerCase().includes(q) ||
        (item.botDef?.descriptionPt ?? '').toLowerCase().includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      if (a.kind !== b.kind) {
        if (a.kind === 'folder') return -1;
        if (b.kind === 'folder') return 1;
      }
      // Keep VerificarRecentesBot.exe and VerificarTodosBot.exe pinned first when sorting by name asc
      if (
        sortField === 'name' &&
        sortAsc &&
        a.runnerMode &&
        b.runnerMode &&
        (a.runnerMode !== 'rule' || b.runnerMode !== 'rule')
      ) {
        const rank = (m?: string) =>
          m === 'recent' ? 0 : m === 'all' ? 1 : 2;
        const rDiff = rank(a.runnerMode) - rank(b.runnerMode);
        if (rDiff !== 0) return rDiff;
      }

      let cmp = 0;
      switch (sortField) {
        case 'name':
          cmp = a.name.localeCompare(b.name, 'pt-BR');
          break;
        case 'type':
          cmp = a.classification.typeLabel.localeCompare(
            b.classification.typeLabel,
            'pt-BR'
          );
          break;
        case 'status': {
          const sa = a.kind === 'folder' ? '' : a.enabled ? 'ativo' : 'inativo';
          const sb = b.kind === 'folder' ? '' : b.enabled ? 'ativo' : 'inativo';
          cmp = sa.localeCompare(sb, 'pt-BR');
          break;
        }
        case 'size':
          cmp = a.sizeBytes - b.sizeBytes;
          break;
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [fsListing.items, fsFilterQuery, sortField, sortAsc]);

  const selectedFsItem = useMemo<BotFsItem | null>(() => {
    if (!selectedFsItemId) return null;
    return (
      fsListing.items.find((i) => i.id === selectedFsItemId) ??
      displayedFsItems.find((i) => i.id === selectedFsItemId) ??
      null
    );
  }, [fsListing.items, displayedFsItems, selectedFsItemId]);

  const fsFolderCount = displayedFsItems.filter(
    (i) => i.kind === 'folder'
  ).length;
  const fsExecCount = displayedFsItems.filter(
    (i) => i.kind === 'executable-app'
  ).length;
  const fsExtCount = displayedFsItems.filter(
    (i) => i.kind === 'editable-app'
  ).length;

  const navigateToFsPath = (rawTarget: string) => {
    const next = normalizeBotExplorerPath(rawTarget);
    if (next === currentPath) return;
    setHistoryStack((prev) => [...prev.slice(0, historyIndex + 1), next]);
    setHistoryIndex((idx) => idx + 1);
  };

  const handleGoBack = () => {
    if (historyIndex <= 0) return;
    setHistoryIndex((idx) => idx - 1);
  };

  const handleGoForward = () => {
    if (historyIndex >= historyStack.length - 1) return;
    setHistoryIndex((idx) => idx + 1);
  };

  const handleGoUp = () => {
    if (currentPath === '/') {
      if (unified.isAvailable) {
        unified.openAdminSection('overview', '/');
      }
      return;
    }
    navigateToFsPath(getBotExplorerParentPath(currentPath));
  };

  const handleAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setEditingAddress(false);
    if (unified.navigateUnifiedPath(addressDraft)) return;
    navigateToFsPath(stripSectionPrefix(addressDraft, sectionPrefix));
  };

  const handleToggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const toggleBot = (ruleId: WikiBotRuleId) => {
    setSelectedBotIds((prev) =>
      prev.includes(ruleId)
        ? prev.filter((id) => id !== ruleId)
        : [...prev, ruleId]
    );
  };

  const applyBotProfile = (ruleIds: WikiBotRuleId[]) => {
    setSelectedBotIds([...ruleIds]);
  };

  const handleRunBatch = async (
    targetPages: WikiPage[],
    scopeLabel: string,
    newOnlyFlag: boolean,
    overrideRuleIds?: WikiBotRuleId[],
    execId?: string
  ) => {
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
    const rulesToRun = overrideRuleIds ?? selectedBotIds;
    if (rulesToRun.length === 0) {
      onError('Selecione ao menos um bot de verificação antes de executar.');
      return;
    }
    if (targetPages.length === 0) {
      onError(
        newOnlyFlag
          ? 'Não há artigos novos recentes para verificação.'
          : 'Não há artigos publicados para verificação.'
      );
      return;
    }

    onError('');
    setRunningBatch(true);
    setRunningNewOnly(newOnlyFlag);
    setRunningExecutableId(execId ?? null);
    try {
      const report = await runBatchBotVerification({
        actor: user,
        pages: targetPages,
        selectedBotIds: rulesToRun,
      });
      setBatchReport(report);
      setBatchScopeLabel(scopeLabel);
      setRowReports((prev) => {
        const next = { ...prev };
        for (const item of report.results) {
          next[item.slug] = item;
        }
        return next;
      });
      onNotify(
        `Verificação (${scopeLabel}) concluída: ${report.updatedPagesCount} artigo(s) receberam predefinições, ${report.notifiedTalksCount} discussão(ões) notificada(s) e ${report.skippedDuplicatesCount} já estavam notificados.`
      );
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Erro ao executar verificação automática em lote.'
      );
    } finally {
      setRunningBatch(false);
      setRunningNewOnly(false);
      setRunningExecutableId(null);
    }
  };

  const handleExecuteBotItem = (
    item: BotFsItem,
    scopeOverride?: 'recent' | 'all'
  ) => {
    if (item.kind !== 'executable-app') return;
    if (item.runnerMode === 'recent') {
      void handleRunBatch(
        newCreatedPages,
        'VerificarRecentesBot.exe · artigos novos recentes',
        true,
        undefined,
        item.id
      );
      return;
    }
    if (item.runnerMode === 'all') {
      void handleRunBatch(
        pages,
        'VerificarTodosBot.exe · todos os artigos',
        false,
        undefined,
        item.id
      );
      return;
    }
    if (item.botRuleId) {
      const mode = scopeOverride ?? 'all';
      const targets = mode === 'recent' ? newCreatedPages : pages;
      const scopeDesc =
        mode === 'recent'
          ? `${item.name} · artigos novos recentes`
          : `${item.name} · todos os artigos`;
      void handleRunBatch(
        targets,
        scopeDesc,
        mode === 'recent',
        [item.botRuleId],
        item.id
      );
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
    if (
      inspection.skippedNamespaceOrDisambig &&
      inspection.findings.length === 0
    ) {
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
          <li
            key={finding.ruleId}
            className="leading-snug text-[var(--wiki-text)]"
          >
            <span className="font-semibold">{finding.botName}:</span>{' '}
            <span>{finding.reasonPt}</span>{' '}
            <code className="px-1 py-0.5 bg-[var(--wiki-surface-alt)] border border-[var(--wiki-border)] text-[11px]">
              {finding.templateMarkup}
            </code>{' '}
            {finding.alreadyOnPage ? (
              <span className="text-[var(--wiki-text-muted)]">
                (já na página)
              </span>
            ) : (
              <span className="text-[var(--wiki-warn-text)] font-medium">
                (pendente)
              </span>
            )}
          </li>
        ))}
      </ul>
    );
  };

  const renderExecutionStatus = (slug: string) => {
    const res = rowReports[slug];
    if (!res) {
      return (
        <span className="text-xs text-[var(--wiki-text-subtle)]">
          Não executado
        </span>
      );
    }
    if (res.status === 'error') {
      return (
        <span className="text-xs text-[var(--wiki-red-link)]">
          Erro: {res.errorMessage || 'falha'}
        </span>
      );
    }
    if (res.status === 'clean') {
      return (
        <span className="text-xs text-[var(--wiki-success-text)]">Conforme</span>
      );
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

  const pathSegments = useMemo(() => {
    if (currentPath === '/') return [];
    const parts = currentPath.split('/').filter(Boolean);
    const out: { label: string; path: string }[] = [];
    for (let i = 0; i < parts.length; i += 1) {
      out.push({
        label: parts[i],
        path: `/${parts.slice(0, i + 1).join('/')}`,
      });
    }
    return out;
  }, [currentPath]);

  const sortIndicator = (field: SortField) => {
    if (sortField !== field) return null;
    return sortAsc ? ' ▲' : ' ▼';
  };

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--wiki-border)] pb-3">
          <div className="space-y-1">
            <h2 className="font-serif text-[1.45rem] font-normal text-[var(--wiki-text)] flex items-center gap-2">
              <Bot
                className="w-5 h-5 text-[var(--wiki-accent)] shrink-0"
                aria-hidden="true"
              />
              <span>Verificação Automática por Bots</span>
            </h2>
            <p className="text-sm text-[var(--wiki-text-muted)] max-w-3xl leading-relaxed">
              Os verificadores de bots operam como{' '}
              <strong className="text-[var(--wiki-text)]">
                Aplicativos executáveis
              </strong>{' '}
              no sistema de arquivos (<code className="font-mono text-xs">/sistema/bots</code>), com executáveis dedicados para verificar{' '}
              <strong className="text-[var(--wiki-text)]">artigos recentes</strong> (<code>VerificarRecentesBot.exe</code>) e{' '}
              <strong className="text-[var(--wiki-text)]">todos os artigos</strong> (<code>VerificarTodosBot.exe</code>), além da pasta de extensões em{' '}
              <code className="font-mono text-xs">/sistema/extensões/extensões</code>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={
                runningBatch ||
                selectedBotIds.length === 0 ||
                newCreatedPages.length === 0 ||
                isBlocked ||
                !botVerificationEnabled
              }
              onClick={() =>
                void handleRunBatch(
                  newCreatedPages,
                  'artigos novos criados',
                  true
                )
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-alt)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {runningBatch && runningNewOnly ? (
                <RotateCw
                  className="w-4 h-4 animate-spin shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <Sparkles
                  className="w-4 h-4 text-[var(--wiki-accent)] shrink-0"
                  aria-hidden="true"
                />
              )}
              <span>
                {runningBatch && runningNewOnly
                  ? 'Executando recentes...'
                  : `Verificar artigos novos (${counts.newCreated})`}
              </span>
            </button>

            <button
              type="button"
              disabled={
                runningBatch ||
                selectedBotIds.length === 0 ||
                isBlocked ||
                !botVerificationEnabled
              }
              onClick={() =>
                void handleRunBatch(pages, 'todos os artigos', false)
              }
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {runningBatch && !runningNewOnly ? (
                <RotateCw
                  className="w-4 h-4 animate-spin shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {runningBatch && !runningNewOnly
                  ? 'Executando bots...'
                  : 'Verificar todos os artigos'}
              </span>
            </button>
          </div>
        </div>

        {!templatesEnabled && (
          <div className="border border-[var(--wiki-warn-border)] bg-[var(--wiki-warn-bg)] px-4 py-2.5 text-xs text-[var(--wiki-text)]">
            A extensão <strong>Predefinições</strong> está desativada no momento.
            As marcações inseridas pelos bots aparecerão apenas como código
            simples até que a extensão seja reativada.
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-3">
            <div className="text-xs text-[var(--wiki-text-muted)]">
              Artigos analisados
            </div>
            <div className="font-serif text-xl text-[var(--wiki-text)] tabular-nums mt-0.5">
              {counts.total}
            </div>
          </div>
          <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-3">
            <div className="text-xs text-[var(--wiki-text-muted)]">
              Artigos novos criados
            </div>
            <div className="font-serif text-xl text-[var(--wiki-accent)] tabular-nums mt-0.5">
              {counts.newCreated}
            </div>
          </div>
          <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-3">
            <div className="text-xs text-[var(--wiki-text-muted)]">
              Pendentes de marcação
            </div>
            <div className="font-serif text-xl text-[var(--wiki-warn-text)] tabular-nums mt-0.5">
              {counts.pending}
            </div>
          </div>
          <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-3">
            <div className="text-xs text-[var(--wiki-text-muted)]">
              Já marcados na página
            </div>
            <div className="font-serif text-xl text-[var(--wiki-accent)] tabular-nums mt-0.5">
              {counts.tagged}
            </div>
          </div>
          <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-3">
            <div className="text-xs text-[var(--wiki-text-muted)]">
              Sem irregularidades
            </div>
            <div className="font-serif text-xl text-[var(--wiki-success-text)] tabular-nums mt-0.5">
              {counts.clean}
            </div>
          </div>
        </div>
      </section>

      {/* OS File Explorer for Bots (Aplicativos executáveis) & Sistema/Extensões */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--wiki-text-muted)]">
            Navegador de arquivos do sistema — Aplicativos executáveis dos bots ({selectedBotIds.length}/{WIKI_BOTS.length} regras ativas)
          </h3>
          <span className="text-xs text-[var(--wiki-text-muted)]">
            {activeProfileDesc}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-2">
          {BOT_PROFILE_PRESETS.map((preset) => {
            const isActive = activeProfileId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyBotProfile(preset.ruleIds)}
                className={`px-3 py-1.5 text-xs whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[var(--wiki-surface)] border border-[var(--wiki-border-strong)] text-[var(--wiki-text)] font-medium'
                    : 'text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface)] border border-transparent'
                }`}
              >
                {preset.labelPt}
              </button>
            );
          })}
        </div>

        <div className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] shadow-sm overflow-hidden">
          {/* OS Navigation Toolbar */}
          <div className="bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border-strong)] px-3 py-2 flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleGoBack}
                disabled={historyIndex <= 0}
                title="Voltar"
                aria-label="Voltar para pasta anterior"
                className="p-1.5 border border-[var(--wiki-border)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] disabled:opacity-40 cursor-pointer disabled:cursor-default"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleGoForward}
                disabled={historyIndex >= historyStack.length - 1}
                title="Avançar"
                aria-label="Avançar"
                className="p-1.5 border border-[var(--wiki-border)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] disabled:opacity-40 cursor-pointer disabled:cursor-default"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleGoUp}
                disabled={!unified.isAvailable && currentPath === '/'}
                title="Subir um nível"
                aria-label="Subir um nível"
                className="p-1.5 border border-[var(--wiki-border)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] disabled:opacity-40 cursor-pointer disabled:cursor-default"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex-1 min-w-[220px]">
              {editingAddress ? (
                <form onSubmit={handleAddressSubmit}>
                  <input
                    type="text"
                    value={addressDraft}
                    onChange={(e) => setAddressDraft(e.target.value)}
                    onBlur={() => setEditingAddress(false)}
                    autoFocus
                    aria-label="Caminho no sistema"
                    className="w-full border border-[var(--wiki-accent)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs font-mono text-[var(--wiki-text)] focus:outline-none"
                  />
                </form>
              ) : (
                <div className="flex items-center justify-between border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs">
                  <div className="flex items-center gap-1 flex-wrap overflow-hidden">
                    <WikiUnifiedBreadcrumbPrefix
                      sectionSlug="administracao"
                      adminSubSlug="verificacao-bots"
                      onResetLocalRoot={() => navigateToFsPath('/')}
                    />
                    {pathSegments.map((seg) => (
                      <span
                        key={seg.path}
                        className="flex items-center gap-1 min-w-0"
                      >
                        <ChevronRight className="w-3 h-3 text-[var(--wiki-text-muted)] shrink-0" />
                        <button
                          type="button"
                          onClick={() => navigateToFsPath(seg.path)}
                          className="text-[var(--wiki-text)] hover:text-[var(--wiki-accent)] hover:underline font-mono truncate cursor-pointer"
                        >
                          {seg.label}
                        </button>
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAddressDraft(fullDisplayPath);
                      setEditingAddress(true);
                    }}
                    title="Editar caminho manualmente"
                    aria-label="Editar caminho"
                    className="text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] p-0.5 cursor-pointer shrink-0 ml-2"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--wiki-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={fsFilterQuery}
                  onChange={(e) => setFsFilterQuery(e.target.value)}
                  placeholder="Filtrar pasta..."
                  aria-label="Filtrar aplicativos e pastas"
                  className="w-40 border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] pl-8 pr-2.5 py-1 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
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

          <div className="border-b border-[var(--wiki-border)] bg-[var(--wiki-surface)] px-3 py-1.5 text-xs text-[var(--wiki-text-muted)] flex flex-wrap items-center justify-between gap-2">
            <span>{fsListing.description}</span>
            <span className="text-[11px]">
              Dica: clique duplo em um{' '}
              <strong className="text-[var(--wiki-text)]">
                Aplicativo executável
              </strong>{' '}
              para executá-lo.
            </span>
          </div>

          {/* 3-Pane Explorer Body */}
          <div className="grid grid-cols-1 lg:grid-cols-[235px_minmax(0,1fr)_360px] min-h-[430px]">
            {/* Left Tree Sidebar */}
            <aside className="border-b lg:border-b-0 lg:border-r border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-2.5 text-xs space-y-1 overflow-y-auto max-h-[540px]">
              <WikiUnifiedTreeWrapper
                activeSection="admin"
                activeAdminTab="bot-check"
              >
                <button
                  type="button"
                  onClick={() => navigateToFsPath('/')}
                  className={`w-full flex items-center gap-1.5 px-2 py-1 text-left cursor-pointer ${
                    currentPath === '/'
                      ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                      : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                  }`}
                >
                  <FolderOpen className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Sistema de Arquivos</span>
                </button>

                <div className="pl-2 space-y-0.5">
                  <div className="flex items-center">
                    <button
                      type="button"
                      onClick={() => setExpandedSystem((p) => !p)}
                      aria-label="Expandir pasta sistema"
                      className="p-0.5 text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] cursor-pointer"
                    >
                      {expandedSystem ? (
                        <ChevronDown className="w-3 h-3" />
                      ) : (
                        <ChevronRight className="w-3 h-3" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateToFsPath(SYSTEM_MAIN_PATH)}
                      className={`flex-1 flex items-center gap-1.5 px-1.5 py-1 text-left font-mono truncate cursor-pointer ${
                        currentPath === SYSTEM_MAIN_PATH
                          ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                          : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                      }`}
                    >
                      <Folder className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">sistema</span>
                    </button>
                  </div>

                  {expandedSystem && (
                    <div className="pl-4 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => navigateToFsPath(BOTS_FOLDER_PATH)}
                        className={`w-full flex items-center gap-1.5 px-1.5 py-1 text-left font-mono truncate cursor-pointer ${
                          currentPath === BOTS_FOLDER_PATH
                            ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                            : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                        }`}
                      >
                        <FolderOpen className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">bots</span>
                      </button>

                      <div className="flex items-center">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedExtensionsParent((p) => !p)
                          }
                          aria-label="Expandir pasta extensões"
                          className="p-0.5 text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)] cursor-pointer"
                        >
                          {expandedExtensionsParent ? (
                            <ChevronDown className="w-3 h-3" />
                          ) : (
                            <ChevronRight className="w-3 h-3" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateToFsPath(EXTENSIONS_PARENT_PATH)}
                          className={`flex-1 flex items-center gap-1.5 px-1.5 py-1 text-left font-mono truncate cursor-pointer ${
                            currentPath === EXTENSIONS_PARENT_PATH
                              ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                              : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                          }`}
                        >
                          <Folder className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">extensões</span>
                        </button>
                      </div>

                      {expandedExtensionsParent && (
                        <div className="pl-5 space-y-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              navigateToFsPath(EXTENSIONS_FOLDER_PATH)
                            }
                            className={`w-full flex items-center gap-1.5 px-1.5 py-1 text-left font-mono truncate cursor-pointer ${
                              currentPath === EXTENSIONS_FOLDER_PATH
                                ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                                : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                            }`}
                          >
                            <Folder className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">extensões</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-3 mt-3 border-t border-[var(--wiki-border)] space-y-1 text-[11px] text-[var(--wiki-text-muted)] px-1">
                  <p className="font-semibold text-[var(--wiki-text)]">
                    Classificação
                  </p>
                  <p>Bots: Aplicativo executável (.exe)</p>
                  <p>Extensões: Arquivo de aplicação editável (.app)</p>
                </div>
              </WikiUnifiedTreeWrapper>
            </aside>

            {/* Center File List / Icons Grid */}
            <div className="border-b lg:border-b-0 lg:border-r border-[var(--wiki-border)] overflow-auto max-h-[540px]">
              {displayedFsItems.length === 0 ? (
                <div className="p-8 text-center text-xs text-[var(--wiki-text-muted)]">
                  Nenhum item corresponde ao filtro atual.
                </div>
              ) : viewLayout === 'details' ? (
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border-strong)] text-[11px] font-semibold text-[var(--wiki-text-muted)] z-10">
                    <tr>
                      <th className="py-2 px-3">
                        <button
                          type="button"
                          onClick={() => handleToggleSort('name')}
                          className="hover:text-[var(--wiki-text)] cursor-pointer"
                        >
                          Nome{sortIndicator('name')}
                        </button>
                      </th>
                      <th className="py-2 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleToggleSort('type')}
                          className="hover:text-[var(--wiki-text)] cursor-pointer"
                        >
                          Tipo{sortIndicator('type')}
                        </button>
                      </th>
                      <th className="py-2 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleToggleSort('status')}
                          className="hover:text-[var(--wiki-text)] cursor-pointer"
                        >
                          Estado{sortIndicator('status')}
                        </button>
                      </th>
                      <th className="py-2 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleToggleSort('size')}
                          className="hover:text-[var(--wiki-text)] cursor-pointer"
                        >
                          Tamanho{sortIndicator('size')}
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--wiki-border)]">
                    {displayedFsItems.map((item) => {
                      const isSelected = selectedFsItem?.id === item.id;
                      const isRunningThis = runningExecutableId === item.id;
                      return (
                        <tr
                          key={item.id}
                          onClick={() => setSelectedFsItemId(item.id)}
                          onDoubleClick={() => {
                            if (item.kind === 'folder') {
                              navigateToFsPath(item.path);
                            } else if (item.kind === 'executable-app') {
                              handleExecuteBotItem(item);
                            }
                          }}
                          className={`cursor-pointer select-none ${
                            isSelected
                              ? 'bg-[var(--wiki-surface-alt)] outline outline-1 -outline-offset-1 outline-[var(--wiki-accent)]'
                              : 'hover:bg-[var(--wiki-surface-alt)]'
                          }`}
                        >
                          <td className="py-2 px-3">
                            <div className="flex items-center gap-2 min-w-0">
                              {item.kind === 'folder' ? (
                                <Folder className="w-4 h-4 text-[var(--wiki-accent)] shrink-0" />
                              ) : item.kind === 'executable-app' ? (
                                <Terminal className="w-4 h-4 text-[var(--wiki-accent)] shrink-0" />
                              ) : (
                                <AppWindow className="w-4 h-4 text-[var(--wiki-text)] shrink-0" />
                              )}
                              <div className="min-w-0">
                                <div className="font-mono text-[var(--wiki-text)] font-medium truncate">
                                  {item.name}
                                </div>
                                <div className="text-[11px] text-[var(--wiki-text-muted)] truncate max-w-[260px]">
                                  {item.subtitle}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap text-[var(--wiki-text-muted)]">
                            {item.classification.typeLabel}
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap">
                            {item.kind === 'folder' ? (
                              <span className="text-[var(--wiki-text-muted)]">
                                Diretório
                              </span>
                            ) : item.kind === 'editable-app' ? (
                              <span
                                className={
                                  item.enabled
                                    ? 'text-[var(--wiki-success-text)]'
                                    : 'text-[var(--wiki-red-link)]'
                                }
                              >
                                {item.enabled ? 'Ativa' : 'Desativada'}
                              </span>
                            ) : item.runnerMode === 'rule' && item.botRuleId ? (
                              <label
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={Boolean(item.enabled)}
                                  onChange={() => toggleBot(item.botRuleId!)}
                                  className="accent-[var(--wiki-accent)]"
                                />
                                <span
                                  className={
                                    item.enabled
                                      ? 'text-[var(--wiki-success-text)] font-medium'
                                      : 'text-[var(--wiki-text-muted)]'
                                  }
                                >
                                  {item.enabled ? 'Ativo' : 'Inativo'}
                                </span>
                              </label>
                            ) : (
                              <button
                                type="button"
                                disabled={
                                  runningBatch ||
                                  isBlocked ||
                                  !botVerificationEnabled
                                }
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedFsItemId(item.id);
                                  handleExecuteBotItem(item);
                                }}
                                className="text-xs font-medium text-[var(--wiki-accent)] hover:underline disabled:opacity-50 cursor-pointer"
                              >
                                {isRunningThis ? 'Executando...' : 'Executar'}
                              </button>
                            )}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums whitespace-nowrap text-[var(--wiki-text-muted)]">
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
                <div className="p-3 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {displayedFsItems.map((item) => {
                    const isSelected = selectedFsItem?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedFsItemId(item.id)}
                        onDoubleClick={() => {
                          if (item.kind === 'folder') {
                            navigateToFsPath(item.path);
                          } else if (item.kind === 'executable-app') {
                            handleExecuteBotItem(item);
                          }
                        }}
                        className={`p-3 border text-left flex flex-col gap-1.5 cursor-pointer transition-colors ${
                          isSelected
                            ? 'border-[var(--wiki-accent)] bg-[var(--wiki-surface-alt)]'
                            : 'border-[var(--wiki-border)] bg-[var(--wiki-surface)] hover:bg-[var(--wiki-surface-alt)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          {item.kind === 'folder' ? (
                            <Folder className="w-6 h-6 text-[var(--wiki-accent)]" />
                          ) : item.kind === 'executable-app' ? (
                            <Terminal className="w-6 h-6 text-[var(--wiki-accent)]" />
                          ) : (
                            <AppWindow className="w-6 h-6 text-[var(--wiki-text)]" />
                          )}
                          <span className="text-[10px] font-mono text-[var(--wiki-text-muted)]">
                            {item.kind === 'folder'
                              ? 'DIR'
                              : item.kind === 'executable-app'
                                ? 'EXE'
                                : 'APP'}
                          </span>
                        </div>
                        <span className="font-mono text-xs font-medium text-[var(--wiki-text)] truncate">
                          {item.name}
                        </span>
                        <span className="text-[11px] text-[var(--wiki-text-muted)] truncate">
                          {item.subtitle}
                        </span>
                        <span className="text-[10px] text-[var(--wiki-accent)] truncate">
                          {item.classification.typeLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Pane: Executable / Folder Inspector */}
            <aside className="bg-[var(--wiki-surface-alt)] p-3.5 flex flex-col justify-between gap-3 max-h-[540px] overflow-y-auto">
              {!selectedFsItem ? (
                <div className="space-y-3 text-xs text-[var(--wiki-text-muted)] my-auto py-8">
                  <p className="font-medium text-[var(--wiki-text)]">
                    Diretório atual: {fsListing.folderName}
                  </p>
                  <p>Caminho: {fsListing.path}</p>
                  <p>
                    Selecione um aplicativo executável ou abra uma pasta para
                    inspecionar e executar verificações.
                  </p>
                </div>
              ) : selectedFsItem.kind === 'folder' ? (
                <div className="space-y-4 text-xs">
                  <div className="flex items-start gap-2.5 border-b border-[var(--wiki-border)] pb-3">
                    <Folder className="w-6 h-6 text-[var(--wiki-accent)] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <h4 className="font-mono text-sm font-semibold text-[var(--wiki-text)] break-words">
                        {selectedFsItem.name}
                      </h4>
                      <p className="text-[var(--wiki-text-muted)] mt-0.5">
                        Tipo: {selectedFsItem.classification.typeLabel}
                      </p>
                    </div>
                  </div>
                  <dl className="space-y-1.5 text-[11px]">
                    <div className="flex justify-between gap-2">
                      <dt className="text-[var(--wiki-text-muted)]">Caminho</dt>
                      <dd className="font-mono text-[var(--wiki-text)] truncate">
                        {selectedFsItem.path}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[var(--wiki-text-muted)]">
                        Descrição
                      </dt>
                      <dd className="text-right text-[var(--wiki-text)]">
                        {selectedFsItem.subtitle}
                      </dd>
                    </div>
                  </dl>
                  <button
                    type="button"
                    onClick={() => navigateToFsPath(selectedFsItem.path)}
                    className="px-3 py-1.5 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] cursor-pointer"
                  >
                    Abrir pasta
                  </button>
                </div>
              ) : selectedFsItem.kind === 'editable-app' ? (
                <div className="space-y-4 text-xs">
                  <div className="flex items-start gap-2.5 border-b border-[var(--wiki-border)] pb-3">
                    <AppWindow className="w-5 h-5 text-[var(--wiki-text)] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <h4 className="font-mono text-sm font-semibold text-[var(--wiki-text)] break-words">
                        {selectedFsItem.name}
                      </h4>
                      <p className="text-[11px] text-[var(--wiki-accent)]">
                        {selectedFsItem.classification.typeLabel}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--wiki-text)] leading-relaxed">
                    {selectedFsItem.extensionMeta?.description}
                  </p>
                  <dl className="grid grid-cols-[80px_minmax(0,1fr)] gap-y-1 text-[11px]">
                    <dt className="text-[var(--wiki-text-muted)]">Caminho</dt>
                    <dd className="font-mono text-[var(--wiki-text)] truncate">
                      {selectedFsItem.path}
                    </dd>
                    <dt className="text-[var(--wiki-text-muted)]">Estado</dt>
                    <dd
                      className={
                        selectedFsItem.enabled
                          ? 'text-[var(--wiki-success-text)] font-medium'
                          : 'text-[var(--wiki-red-link)] font-medium'
                      }
                    >
                      {selectedFsItem.enabled ? 'Ativa' : 'Desativada'}
                    </dd>
                  </dl>
                  {onOpenExtensionsTab && (
                    <button
                      type="button"
                      onClick={onOpenExtensionsTab}
                      className="px-3 py-1.5 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] cursor-pointer"
                    >
                      Editar na aba Extensões
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-3.5 text-xs">
                  <div className="flex items-start gap-2.5 border-b border-[var(--wiki-border)] pb-2.5">
                    <Terminal className="w-5 h-5 text-[var(--wiki-accent)] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <h4 className="font-mono text-sm font-semibold text-[var(--wiki-text)] break-words">
                        {selectedFsItem.name}
                      </h4>
                      <p className="text-[11px] text-[var(--wiki-accent)] font-medium">
                        {selectedFsItem.classification.typeLabel}
                      </p>
                    </div>
                  </div>

                  <dl className="grid grid-cols-[80px_minmax(0,1fr)] gap-y-1 text-[11px]">
                    <dt className="text-[var(--wiki-text-muted)]">Caminho</dt>
                    <dd className="font-mono text-[var(--wiki-text)] truncate">
                      {selectedFsItem.path}
                    </dd>
                    <dt className="text-[var(--wiki-text-muted)]">MIME</dt>
                    <dd className="font-mono text-[var(--wiki-text-muted)]">
                      {selectedFsItem.classification.mimeType}
                    </dd>
                    {selectedFsItem.botDef && (
                      <>
                        <dt className="text-[var(--wiki-text-muted)]">Categoria</dt>
                        <dd className="text-[var(--wiki-text)]">
                          {BOT_CATEGORY_LABELS[selectedFsItem.botDef.category]}
                        </dd>
                        <dt className="text-[var(--wiki-text-muted)]">Tag</dt>
                        <dd>
                          <code className="font-mono text-[11px] bg-[var(--wiki-surface)] border border-[var(--wiki-border)] px-1 py-0.5">
                            {selectedFsItem.botDef.templateLabel}
                          </code>
                        </dd>
                      </>
                    )}
                  </dl>

                  {selectedFsItem.runnerMode === 'recent' ? (
                    <div className="space-y-3 border-t border-[var(--wiki-border)] pt-3">
                      <p className="text-xs text-[var(--wiki-text)] leading-relaxed">
                        Aplicativo executável dedicado à inspeção automática dos{' '}
                        <strong>artigos novos criados recentemente</strong> ({counts.newCreated}{' '}
                        artigo(s) na fila), usando os {selectedBotIds.length} bots de regras ativos.
                      </p>
                      <button
                        type="button"
                        disabled={
                          runningBatch ||
                          selectedBotIds.length === 0 ||
                          newCreatedPages.length === 0 ||
                          isBlocked ||
                          !botVerificationEnabled
                        }
                        onClick={() => handleExecuteBotItem(selectedFsItem)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>
                          Executar nos recentes ({counts.newCreated})
                        </span>
                      </button>
                    </div>
                  ) : selectedFsItem.runnerMode === 'all' ? (
                    <div className="space-y-3 border-t border-[var(--wiki-border)] pt-3">
                      <p className="text-xs text-[var(--wiki-text)] leading-relaxed">
                        Aplicativo executável global que percorre{' '}
                        <strong>todos os artigos publicados</strong> ({counts.total}{' '}
                        artigo(s) do MinimoWiki), inserindo predefinições pendentes e notificando autores sem duplicação.
                      </p>
                      <button
                        type="button"
                        disabled={
                          runningBatch ||
                          selectedBotIds.length === 0 ||
                          pages.length === 0 ||
                          isBlocked ||
                          !botVerificationEnabled
                        }
                        onClick={() => handleExecuteBotItem(selectedFsItem)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Executar em todos ({counts.total})</span>
                      </button>
                    </div>
                  ) : selectedFsItem.botDef && selectedFsItem.botRuleId ? (
                    <div className="space-y-3 border-t border-[var(--wiki-border)] pt-3">
                      <p className="text-xs text-[var(--wiki-text)] leading-relaxed">
                        {selectedFsItem.botDef.descriptionPt}
                      </p>

                      <label className="flex items-center justify-between gap-2 border border-[var(--wiki-border)] bg-[var(--wiki-surface)] px-3 py-2 cursor-pointer">
                        <span className="text-xs font-medium text-[var(--wiki-text)]">
                          Incluir em execuções em lote
                        </span>
                        <input
                          type="checkbox"
                          checked={selectedBotIds.includes(
                            selectedFsItem.botRuleId
                          )}
                          onChange={() =>
                            toggleBot(selectedFsItem.botRuleId!)
                          }
                          className="h-4 w-4 accent-[var(--wiki-accent)] cursor-pointer"
                        />
                      </label>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={
                            runningBatch ||
                            newCreatedPages.length === 0 ||
                            isBlocked ||
                            !botVerificationEnabled
                          }
                          onClick={() =>
                            handleExecuteBotItem(selectedFsItem, 'recent')
                          }
                          className="px-2.5 py-1.5 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] disabled:opacity-50 cursor-pointer"
                        >
                          Executar nos recentes
                        </button>
                        <button
                          type="button"
                          disabled={
                            runningBatch ||
                            pages.length === 0 ||
                            isBlocked ||
                            !botVerificationEnabled
                          }
                          onClick={() =>
                            handleExecuteBotItem(selectedFsItem, 'all')
                          }
                          className="px-2.5 py-1.5 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 cursor-pointer"
                        >
                          Executar em todos
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              )}

              <div className="border-t border-[var(--wiki-border)] pt-2 text-[11px] text-[var(--wiki-text-muted)]">
                Pasta das extensões em{' '}
                <button
                  type="button"
                  onClick={() => navigateToFsPath(EXTENSIONS_FOLDER_PATH)}
                  className="font-mono text-[var(--wiki-accent)] hover:underline cursor-pointer"
                >
                  /sistema/extensões/extensões
                </button>
              </div>
            </aside>
          </div>

          {/* Bottom OS Status Bar */}
          <div className="border-t border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] px-3 py-1.5 text-[11px] text-[var(--wiki-text-muted)] flex flex-wrap items-center justify-between gap-2 tabular-nums">
            <span>
              {displayedFsItems.length} item(ns) · {fsFolderCount} Pasta(s) ·{' '}
              {fsExecCount} Aplicativo(s) executável(is) · {fsExtCount}{' '}
              Arquivo(s) de aplicação editável
            </span>
            <span>
              {selectedFsItem
                ? `Selecionado: ${selectedFsItem.name} (${selectedFsItem.classification.typeLabel})`
                : `Caminho atual: ${fullDisplayPath}`}
            </span>
          </div>
        </div>
      </section>

      {batchReport && (
        <section
          aria-live="polite"
          className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] p-4 space-y-2"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--wiki-text)]">
            <ShieldCheck
              className="w-4 h-4 text-[var(--wiki-accent)] shrink-0"
              aria-hidden="true"
            />
            <span>Resumo da última execução ({batchScopeLabel})</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs text-[var(--wiki-text)] tabular-nums pt-1">
            <div>
              <span className="text-[var(--wiki-text-muted)] block">
                Verificados
              </span>
              <strong>{batchReport.scannedCount}</strong>
            </div>
            <div>
              <span className="text-[var(--wiki-text-muted)] block">
                Páginas marcadas
              </span>
              <strong>{batchReport.updatedPagesCount}</strong>
            </div>
            <div>
              <span className="text-[var(--wiki-text-muted)] block">
                Discussões notificadas
              </span>
              <strong>{batchReport.notifiedTalksCount}</strong>
            </div>
            <div>
              <span className="text-[var(--wiki-text-muted)] block">
                Ignorados (já existentes)
              </span>
              <strong>{batchReport.skippedDuplicatesCount}</strong>
            </div>
            <div>
              <span className="text-[var(--wiki-text-muted)] block">
                Conformes
              </span>
              <strong>{batchReport.cleanCount}</strong>
            </div>
          </div>
        </section>
      )}

      <section className="space-y-4">
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wide text-[var(--wiki-text-muted)]">
            Pré-definições de busca na fila de artigos
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-1">
              {ARTICLE_QUEUE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setQueuePreset(preset.id)}
                  className={`px-3 py-1.5 text-xs whitespace-nowrap transition-colors cursor-pointer ${
                    queuePreset === preset.id
                      ? 'bg-[var(--wiki-surface)] border border-[var(--wiki-border-strong)] text-[var(--wiki-text)] font-medium'
                      : 'text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface)] border border-transparent'
                  }`}
                >
                  {preset.labelPt} ({counts.presetCounts[preset.id]})
                </button>
              ))}
            </div>

            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filtrar artigo, criador, bot ou predefinição..."
              className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-1.5 text-sm text-[var(--wiki-text)] w-full sm:w-72 focus:outline-none focus:border-[var(--wiki-accent)]"
            />
          </div>
        </div>

        {filteredRows.length === 0 ? (
          <p className="text-sm text-[var(--wiki-text-muted)] border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4">
            Nenhum artigo corresponde à pré-definição de busca selecionada.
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
                {filteredRows.map(({ page, isNew, inspection }) => {
                  const isBusy =
                    runningBatch || runningSlug === page.slug || isBlocked;
                  return (
                    <tr
                      key={page.id}
                      className="align-top hover:bg-[var(--wiki-surface-alt)]"
                    >
                      <td className="py-3 px-4 space-y-1 min-w-[180px]">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <button
                            type="button"
                            onClick={() => onNavigateSlug(page.slug)}
                            className="text-[var(--wiki-accent)] hover:underline font-medium text-left cursor-pointer"
                          >
                            {page.title}
                          </button>
                          {isNew && (
                            <span className="text-[11px] font-medium text-[var(--wiki-accent)] border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] px-1.5 py-0.5">
                              Novo
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[var(--wiki-text-muted)] tabular-nums">
                          Criador: {page.authorName} · {page.language ?? 'PT'} ·
                          v{page.version}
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
