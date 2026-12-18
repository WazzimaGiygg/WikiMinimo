import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronRight,
  FileText,
  Folder,
  FolderOpen,
  LayoutGrid,
  List,
  Pencil,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  useUnifiedBrowser,
  WikiUnifiedBreadcrumbPrefix,
  WikiUnifiedTreeWrapper,
} from '../context/WikiUnifiedBrowserContext';
import { BLUEPRINT_LIMITS } from '../lib/firebase';
import { stripSectionPrefix } from '../lib/wikiRootNavigation';
import {
  analyzeSockpuppetPairs,
  compareTwoAccounts,
  type AccountComparisonResult,
  type SockpuppetRiskLevel,
} from '../lib/sockpuppetCheck';
import { formatBytesCompact } from '../lib/wikiDatabaseBrowser';
import {
  blockUserForDuration,
  deleteSockpuppetCase,
  saveSockpuppetCase,
  unblockUser,
} from '../lib/wikiService';
import {
  getSockpuppetExplorerParentPath,
  listSockpuppetExplorerFolder,
  normalizeSockpuppetExplorerPath,
  SOCKPUPPET_ALL_ACCOUNTS_PATH,
  SOCKPUPPET_EVALUATED_PATH,
  SOCKPUPPET_FOLDERS,
  type SockpuppetEvaluationStatusKey,
  type SockpuppetFsItem,
} from '../lib/wikiSockpuppetBrowser';
import type {
  AccountCheckRecord,
  SockpuppetCaseRecord,
  SockpuppetVerdict,
  UserBlockRecord,
  WikiPage,
  WikiRoleName,
  WikiRoleRecord,
} from '../types/wiki';

interface WikiAccountVerificationProps {
  user: User;
  userRole: WikiRoleName;
  roles: WikiRoleRecord[];
  activeBlocks: UserBlockRecord[];
  pages: WikiPage[];
  accountChecks: AccountCheckRecord[];
  sockpuppetCases: SockpuppetCaseRecord[];
  loading: boolean;
  onNavigateSlug: (slug: string) => void;
  onNotify: (message: string) => void;
  onError: (message: string) => void;
}

type ViewLayout = 'details' | 'icons';
type SortField = 'name' | 'type' | 'score' | 'status' | 'size';

const VERDICT_LABELS: Record<SockpuppetVerdict, string> = {
  investigating: 'Em investigação',
  confirmed: 'Confirmada (fantoche)',
  inconclusive: 'Inconclusiva',
  unrelated: 'Sem relação',
};

const STATUS_TEXT_CLASS: Record<SockpuppetEvaluationStatusKey, string> = {
  investigating: 'text-[var(--wiki-warn-text)]',
  confirmed: 'text-[var(--wiki-red-link)] font-semibold',
  inconclusive: 'text-[var(--wiki-text-muted)]',
  unrelated: 'text-[var(--wiki-success-text)]',
  triaging: 'text-[var(--wiki-warn-text)] font-medium',
  monitored: 'text-[var(--wiki-text-muted)]',
};

const RISK_LABEL: Record<SockpuppetRiskLevel, string> = {
  crítico: 'Risco crítico',
  alto: 'Risco alto',
  moderado: 'Risco moderado',
  baixo: 'Risco baixo',
};

const RISK_TEXT_CLASS: Record<SockpuppetRiskLevel, string> = {
  crítico: 'text-[var(--wiki-red-link)] font-semibold',
  alto: 'text-[var(--wiki-warn-text)] font-semibold',
  moderado: 'text-[var(--wiki-warn-text)]',
  baixo: 'text-[var(--wiki-text-muted)]',
};

function formatDateTime(ts: { toDate: () => Date } | null): string {
  if (!ts) return '—';
  return ts.toDate().toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

function shortHash(hash: string | undefined): string {
  if (!hash) return 'Não registrado';
  return `${hash.slice(0, 10)}…${hash.slice(-6)}`;
}

export function WikiAccountVerification({
  user,
  userRole,
  roles,
  activeBlocks,
  pages,
  accountChecks,
  sockpuppetCases,
  loading,
  onNavigateSlug,
  onNotify,
  onError,
}: WikiAccountVerificationProps) {
  const isAdmin = userRole === 'administrador';
  const unified = useUnifiedBrowser();
  const sectionPrefix = '/administracao/verificacao-contas';
  const comparatorRef = useRef<HTMLElement | null>(null);

  const accountOptions = useMemo(() => {
    const map = new Map<string, WikiRoleRecord>();
    for (const r of roles) {
      map.set(r.uid, r);
    }
    for (const c of accountChecks) {
      if (!map.has(c.uid)) {
        map.set(c.uid, {
          uid: c.uid,
          displayName: c.displayName,
          role: 'editor',
          assignedBy: c.uid,
          updatedAt: c.lastSeenAt,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.displayName.localeCompare(b.displayName, 'pt-BR')
    );
  }, [roles, accountChecks]);

  const rolesByUid = useMemo(() => {
    const map = new Map<string, WikiRoleRecord>();
    for (const item of accountOptions) {
      map.set(item.uid, item);
    }
    return map;
  }, [accountOptions]);

  const checksByUid = useMemo(() => {
    const map = new Map<string, AccountCheckRecord>();
    for (const c of accountChecks) {
      map.set(c.uid, c);
    }
    return map;
  }, [accountChecks]);

  const blocksByUid = useMemo(() => {
    const map = new Map<string, UserBlockRecord>();
    for (const b of activeBlocks) {
      map.set(b.uid, b);
    }
    return map;
  }, [activeBlocks]);

  const casesByPairKey = useMemo(() => {
    const map = new Map<string, SockpuppetCaseRecord>();
    for (const c of sockpuppetCases) {
      const key = [c.primaryUid, c.suspectedUid].sort().join('__');
      map.set(key, c);
    }
    return map;
  }, [sockpuppetCases]);

  const suspiciousPairs = useMemo(
    () =>
      analyzeSockpuppetPairs({
        roles: accountOptions,
        checks: accountChecks,
        blocks: activeBlocks,
        pages,
        cases: sockpuppetCases,
        minScore: 15,
      }),
    [accountOptions, accountChecks, activeBlocks, pages, sockpuppetCases]
  );

  // Comparator & verdict state (preserved exactly)
  const [primaryUid, setPrimaryUid] = useState<string>('');
  const [suspectedUid, setSuspectedUid] = useState<string>('');
  const [verdict, setVerdict] = useState<SockpuppetVerdict>('investigating');
  const [evidenceSummary, setEvidenceSummary] = useState<string>('');
  const [notifyConfirmedOnTalk, setNotifyConfirmedOnTalk] = useState(false);
  const [savingCase, setSavingCase] = useState(false);

  const [statusFilter, setStatusFilter] = useState<
    'all' | SockpuppetEvaluationStatusKey
  >('all');
  const [confirmDeleteCaseId, setConfirmDeleteCaseId] = useState<string | null>(
    null
  );
  const [deletingCaseId, setDeletingCaseId] = useState<string | null>(null);

  const [quickBlockTarget, setQuickBlockTarget] =
    useState<WikiRoleRecord | null>(null);
  const [quickBlockPreset, setQuickBlockPreset] = useState<
    '24h' | '3d' | '7d' | '30d'
  >('7d');
  const [quickBlockReason, setQuickBlockReason] = useState('');
  const [applyingQuickBlock, setApplyingQuickBlock] = useState(false);
  const [unblockingUid, setUnblockingUid] = useState<string | null>(null);

  // OS File Explorer state
  const [historyStack, setHistoryStack] = useState<string[]>([
    SOCKPUPPET_EVALUATED_PATH,
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const currentPath = historyStack[historyIndex] ?? SOCKPUPPET_EVALUATED_PATH;

  const [selectedFsItemId, setSelectedFsItemId] = useState<string | null>(null);
  const [viewLayout, setViewLayout] = useState<ViewLayout>('details');
  const [sortField, setSortField] = useState<SortField>('score');
  const [sortAsc, setSortAsc] = useState(false);
  const [fsFilterQuery, setFsFilterQuery] = useState('');
  const [editingAddress, setEditingAddress] = useState(false);
  const [addressDraft, setAddressDraft] = useState(
    `${sectionPrefix}${SOCKPUPPET_EVALUATED_PATH}`
  );
  const fullDisplayPath = `${sectionPrefix}${
    currentPath === '/' ? '' : currentPath
  }`;

  useEffect(() => {
    const pending = unified.consumePendingSubPath('admin', 'account-check');
    if (pending !== null) {
      const norm = normalizeSockpuppetExplorerPath(pending);
      setHistoryStack([norm]);
      setHistoryIndex(0);
      setSelectedFsItemId(null);
    }
  }, [unified]);

  useEffect(() => {
    if (accountOptions.length >= 2 && (!primaryUid || !suspectedUid)) {
      const topPair = suspiciousPairs[0];
      if (topPair) {
        setPrimaryUid(topPair.uidA);
        setSuspectedUid(topPair.uidB);
      } else {
        setPrimaryUid(accountOptions[0].uid);
        setSuspectedUid(accountOptions[1].uid);
      }
    }
  }, [accountOptions, suspiciousPairs, primaryUid, suspectedUid]);

  const activeComparison = useMemo<AccountComparisonResult | null>(() => {
    if (!primaryUid || !suspectedUid || primaryUid === suspectedUid) {
      return null;
    }
    return compareTwoAccounts({
      uidA: primaryUid,
      uidB: suspectedUid,
      rolesByUid,
      checksByUid,
      blocksByUid,
      pages,
      casesByPairKey,
    });
  }, [
    primaryUid,
    suspectedUid,
    rolesByUid,
    checksByUid,
    blocksByUid,
    pages,
    casesByPairKey,
  ]);

  const selectedPairSyncKey = activeComparison
    ? `${activeComparison.uidA}__${activeComparison.uidB}__${activeComparison.existingCase?.updatedAt?.toMillis() ?? 'new'}`
    : '';

  useEffect(() => {
    if (!activeComparison) return;
    if (activeComparison.existingCase) {
      setVerdict(activeComparison.existingCase.verdict);
      setEvidenceSummary(activeComparison.existingCase.evidenceSummary);
    } else {
      setVerdict(
        activeComparison.score >= 70 ? 'confirmed' : 'investigating'
      );
      setEvidenceSummary(activeComparison.suggestedSummary);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPairSyncKey]);

  const browserParams = useMemo(
    () => ({
      accountOptions,
      rolesByUid,
      checksByUid,
      blocksByUid,
      suspiciousPairs,
      sockpuppetCases,
    }),
    [
      accountOptions,
      rolesByUid,
      checksByUid,
      blocksByUid,
      suspiciousPairs,
      sockpuppetCases,
    ]
  );

  const rootFolderCounts = useMemo(() => {
    const rootListing = listSockpuppetExplorerFolder('/', browserParams);
    const map = new Map<string, string>();
    for (const item of rootListing.items) {
      const m = item.subtitle.match(/\((\d+)\)$/);
      if (m) map.set(item.path, m[1]);
    }
    return map;
  }, [browserParams]);

  const fsListing = useMemo(
    () => listSockpuppetExplorerFolder(currentPath, browserParams),
    [currentPath, browserParams]
  );

  const displayedFsItems = useMemo(() => {
    const q = fsFilterQuery.trim().toLowerCase();
    const filtered = fsListing.items.filter((item) => {
      if (item.kind === 'file' && statusFilter !== 'all') {
        const matchesMain = item.statusKey === statusFilter;
        const matchesLink = item.links.some((l) => l.statusKey === statusFilter);
        if (!matchesMain && !matchesLink) return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.displayName.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.classification.typeLabel.toLowerCase().includes(q) ||
        item.statusLabel.toLowerCase().includes(q) ||
        (item.uid ?? '').toLowerCase().includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      if (a.kind !== b.kind) {
        return a.kind === 'folder' ? -1 : 1;
      }
      let cmp = 0;
      if (sortField === 'name') {
        cmp = a.name.localeCompare(b.name, 'pt-BR');
      } else if (sortField === 'type') {
        cmp = a.classification.typeLabel.localeCompare(
          b.classification.typeLabel,
          'pt-BR'
        );
      } else if (sortField === 'score') {
        cmp = a.maxScore - b.maxScore;
        if (cmp === 0) cmp = a.name.localeCompare(b.name, 'pt-BR');
      } else if (sortField === 'status') {
        cmp = a.statusLabel.localeCompare(b.statusLabel, 'pt-BR');
      } else if (sortField === 'size') {
        cmp = a.sizeBytes - b.sizeBytes;
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [fsListing.items, fsFilterQuery, statusFilter, sortField, sortAsc]);

  useEffect(() => {
    setAddressDraft(fullDisplayPath);
    if (currentPath === '/') {
      setSelectedFsItemId(null);
      return;
    }
    setSelectedFsItemId((prev) => {
      if (prev && displayedFsItems.some((i) => i.id === prev)) {
        return prev;
      }
      return displayedFsItems[0]?.id ?? null;
    });
  }, [currentPath, fullDisplayPath, displayedFsItems]);

  const selectedFsItem = useMemo(
    () =>
      displayedFsItems.find((i) => i.id === selectedFsItemId) ??
      fsListing.items.find((i) => i.id === selectedFsItemId) ??
      null,
    [displayedFsItems, fsListing.items, selectedFsItemId]
  );

  const navigateToFsPath = (rawTarget: string) => {
    const next = normalizeSockpuppetExplorerPath(rawTarget);
    if (next === currentPath) return;
    setHistoryStack((prev) => {
      const sliced = prev.slice(0, historyIndex + 1);
      return [...sliced, next];
    });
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
    navigateToFsPath(getSockpuppetExplorerParentPath(currentPath));
  };

  const handleAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setEditingAddress(false);
    if (unified.navigateUnifiedPath(addressDraft)) return;
    navigateToFsPath(stripSectionPrefix(addressDraft, sectionPrefix));
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(field === 'score' ? false : true);
    }
  };

  const sortIndicator = (field: SortField) => {
    if (sortField !== field) return null;
    return sortAsc ? ' ▲' : ' ▼';
  };

  const pathSegments = useMemo(() => {
    if (currentPath === '/') return [];
    const parts = currentPath.split('/').filter(Boolean);
    return parts.map((label, idx) => ({
      label,
      path: `/${parts.slice(0, idx + 1).join('/')}`,
    }));
  }, [currentPath]);

  const canModerateAccount = (target: WikiRoleRecord | null): boolean => {
    if (!target || target.uid === user.uid) return false;
    return isAdmin
      ? target.role !== 'administrador'
      : target.role === 'editor';
  };

  const handleLoadPair = (uidA: string, uidB: string, scroll = true) => {
    setPrimaryUid(uidA);
    setSuspectedUid(uidB);
    setQuickBlockTarget(null);
    if (scroll && comparatorRef.current) {
      comparatorRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  };

  const handleOpenFsItem = (item: SockpuppetFsItem) => {
    if (item.kind === 'folder') {
      navigateToFsPath(item.path);
      return;
    }
    if (!item.uid) return;
    if (item.links.length > 0) {
      const topLink = item.links[0];
      const uidA =
        topLink.roleInEvaluation === 'verificada'
          ? topLink.otherUid
          : item.uid;
      const uidB =
        topLink.roleInEvaluation === 'verificada'
          ? item.uid
          : topLink.otherUid;
      handleLoadPair(uidA, uidB, true);
      onNotify(
        `Arquivo "${item.name}" carregado no comparador com ${topLink.otherName}.`
      );
      return;
    }
    const fallbackOther = accountOptions.find((opt) => opt.uid !== item.uid);
    if (fallbackOther) {
      handleLoadPair(item.uid, fallbackOther.uid, true);
      onNotify(
        `Arquivo "${item.name}" definido como Conta A no comparador.`
      );
    } else {
      setPrimaryUid(item.uid);
    }
  };

  const handleSwapPair = () => {
    if (!primaryUid || !suspectedUid) return;
    const prevA = primaryUid;
    setPrimaryUid(suspectedUid);
    setSuspectedUid(prevA);
  };

  const handleSaveCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeComparison) return;
    onError('');
    setSavingCase(true);
    try {
      await saveSockpuppetCase({
        actor: user,
        actorRole: userRole,
        primaryUid: activeComparison.uidA,
        primaryName: activeComparison.nameA,
        suspectedUid: activeComparison.uidB,
        suspectedName: activeComparison.nameB,
        verdict,
        confidenceScore: activeComparison.score,
        evidenceSummary,
        notifyConfirmedOnTalk,
      });
      onNotify(
        `Verificação entre ${activeComparison.nameA} e ${activeComparison.nameB} registrada como "${VERDICT_LABELS[verdict]}".`
      );
      setNotifyConfirmedOnTalk(false);
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar o registro de verificação.'
      );
    } finally {
      setSavingCase(false);
    }
  };

  const handleDeleteCase = async (caseId: string) => {
    onError('');
    setDeletingCaseId(caseId);
    try {
      await deleteSockpuppetCase(caseId);
      setConfirmDeleteCaseId(null);
      onNotify('Registro de verificação removido pela administração.');
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Não foi possível excluir o caso de verificação.'
      );
    } finally {
      setDeletingCaseId(null);
    }
  };

  const handleApplyQuickBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickBlockTarget) return;
    onError('');
    const presets: Record<
      '24h' | '3d' | '7d' | '30d',
      { ms: number; label: string }
    > = {
      '24h': { ms: 24 * 60 * 60 * 1000, label: '24 horas' },
      '3d': { ms: 3 * 24 * 60 * 60 * 1000, label: '3 dias' },
      '7d': { ms: 7 * 24 * 60 * 60 * 1000, label: '7 dias' },
      '30d': { ms: 30 * 24 * 60 * 60 * 1000, label: '30 dias' },
    };
    const chosen = presets[quickBlockPreset];
    setApplyingQuickBlock(true);
    try {
      await blockUserForDuration(
        user,
        userRole,
        quickBlockTarget,
        chosen.ms,
        chosen.label,
        quickBlockReason
      );
      onNotify(
        `${quickBlockTarget.displayName} bloqueado(a) por ${chosen.label} após verificação de conta.`
      );
      setQuickBlockTarget(null);
      setQuickBlockReason('');
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Não foi possível aplicar o bloqueio.'
      );
    } finally {
      setApplyingQuickBlock(false);
    }
  };

  const handleUnblock = async (target: WikiRoleRecord) => {
    onError('');
    setUnblockingUid(target.uid);
    try {
      await unblockUser(user, userRole, target);
      onNotify(`Bloqueio de ${target.displayName} encerrado.`);
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Não foi possível remover o bloqueio.'
      );
    } finally {
      setUnblockingUid(null);
    }
  };

  const confirmedCount = sockpuppetCases.filter(
    (c) => c.verdict === 'confirmed'
  ).length;
  const investigatingCount = sockpuppetCases.filter(
    (c) => c.verdict === 'investigating'
  ).length;

  return (
    <div className="space-y-8">
      <div className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] px-4 py-3 text-xs text-[var(--wiki-text)] space-y-1">
        <p className="font-semibold">
          Sistema de Verificação de Contas (Detecção de Contas Fantoches)
        </p>
        <p className="text-[var(--wiki-text-muted)] leading-relaxed">
          Em conformidade com a LGPD, o Marco Civil da Internet e o GDPR, este módulo compara exclusivamente identificadores criptográficos irreversíveis (SHA-256), parâmetros técnicos agregados de navegador e sobreposições editoriais públicas, sem armazenar nem exibir endereços IP ou e-mails privados. Todos os usuários em avaliação são exibidos abaixo como <strong className="text-[var(--wiki-text)]">Arquivos</strong> no navegador de arquivos.
        </p>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4">
          <p className="text-xs text-[var(--wiki-text-muted)]">
            Contas com sinais ativos
          </p>
          <p className="font-serif text-2xl text-[var(--wiki-text)] mt-1 tabular-nums">
            {accountChecks.length}
          </p>
        </div>
        <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4">
          <p className="text-xs text-[var(--wiki-text-muted)]">
            Pares com indícios
          </p>
          <p className="font-serif text-2xl text-[var(--wiki-text)] mt-1 tabular-nums">
            {suspiciousPairs.length}
          </p>
        </div>
        <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4">
          <p className="text-xs text-[var(--wiki-text-muted)]">
            Fantoches confirmadas
          </p>
          <p className="font-serif text-2xl text-[var(--wiki-red-link)] mt-1 tabular-nums">
            {confirmedCount}
          </p>
        </div>
        <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4">
          <p className="text-xs text-[var(--wiki-text-muted)]">
            Casos em investigação
          </p>
          <p className="font-serif text-2xl text-[var(--wiki-text)] mt-1 tabular-nums">
            {investigatingCount}
          </p>
        </div>
      </section>

      {/* OS File Explorer for users evaluated as sockpuppets */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[var(--wiki-border)] pb-2">
          <div>
            <h2 className="font-serif text-[1.45rem] font-normal text-[var(--wiki-text)]">
              Navegador de arquivos — Usuários avaliados como contas fantoches
            </h2>
            <p className="text-xs text-[var(--wiki-text-muted)] mt-1">
              Cada usuário em triagem automática ou avaliação administrativa é classificado como <strong className="text-[var(--wiki-text)]">Arquivo</strong> (<code className="font-mono text-[11px]">.arq</code>), mantendo todas as regras, filtros e comparador originais.
            </p>
          </div>
          <span className="text-xs text-[var(--wiki-text-muted)]">
            Dica: clique duplo em um Arquivo para carregá-lo no comparador.
          </span>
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

            <div className="flex-1 min-w-[200px]">
              {editingAddress ? (
                <form onSubmit={handleAddressSubmit}>
                  <input
                    type="text"
                    value={addressDraft}
                    onChange={(e) => setAddressDraft(e.target.value)}
                    onBlur={() => setEditingAddress(false)}
                    autoFocus
                    aria-label="Caminho no navegador de contas"
                    className="w-full border border-[var(--wiki-accent)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs font-mono text-[var(--wiki-text)] focus:outline-none"
                  />
                </form>
              ) : (
                <div className="flex items-center justify-between border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs">
                  <div className="flex items-center gap-1 flex-wrap overflow-hidden">
                    <WikiUnifiedBreadcrumbPrefix
                      sectionSlug="administracao"
                      adminSubSlug="verificacao-contas"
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

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filtrar arquivos por situação"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(
                    e.target.value as 'all' | SockpuppetEvaluationStatusKey
                  )
                }
                className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
              >
                <option value="all">
                  Todas as situações ({sockpuppetCases.length} casos)
                </option>
                <option value="confirmed">Confirmadas</option>
                <option value="investigating">Em investigação</option>
                <option value="triaging">Em triagem automática</option>
                <option value="inconclusive">Inconclusivas</option>
                <option value="unrelated">Sem relação</option>
              </select>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--wiki-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={fsFilterQuery}
                  onChange={(e) => setFsFilterQuery(e.target.value)}
                  placeholder="Filtrar usuário..."
                  aria-label="Filtrar arquivos de usuários"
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
              Classificação padrão dos usuários:{' '}
              <strong className="text-[var(--wiki-text)]">Arquivo</strong>
            </span>
          </div>

          {/* 3-Pane Explorer Body */}
          <div className="grid grid-cols-1 lg:grid-cols-[235px_minmax(0,1fr)_370px] min-h-[430px]">
            {/* Left Folder Tree */}
            <aside className="border-b lg:border-b-0 lg:border-r border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-2.5 text-xs space-y-1 overflow-y-auto max-h-[540px]">
              <WikiUnifiedTreeWrapper
                activeSection="admin"
                activeAdminTab="account-check"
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

                <div className="pl-3 space-y-0.5">
                  {SOCKPUPPET_FOLDERS.map((folder) => {
                    const isActive = currentPath === folder.path;
                    const countStr = rootFolderCounts.get(folder.path) ?? '0';
                    return (
                      <button
                        key={folder.id}
                        type="button"
                        onClick={() => navigateToFsPath(folder.path)}
                        className={`w-full flex items-center justify-between gap-2 px-2 py-1 text-left cursor-pointer ${
                          isActive
                            ? 'bg-[var(--wiki-accent-btn)] text-white font-medium'
                            : 'text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)]'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          <Folder className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate font-mono">{folder.name}</span>
                        </span>
                        <span
                          className={`text-[11px] font-mono tabular-nums shrink-0 ${
                            isActive
                              ? 'text-white/90'
                              : 'text-[var(--wiki-text-muted)]'
                          }`}
                        >
                          {countStr}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </WikiUnifiedTreeWrapper>
            </aside>

            {/* Center File / Folder View */}
            <div className="border-b lg:border-b-0 lg:border-r border-[var(--wiki-border)] bg-[var(--wiki-surface)] overflow-auto max-h-[540px]">
              {loading ? (
                <div className="p-8 text-center text-sm text-[var(--wiki-text-muted)]">
                  Carregando arquivos de contas em avaliação...
                </div>
              ) : displayedFsItems.length === 0 ? (
                <div className="p-8 text-center text-sm text-[var(--wiki-text-muted)] space-y-3">
                  <p>
                    {currentPath === SOCKPUPPET_EVALUATED_PATH
                      ? 'Nenhum usuário com indícios automáticos ou caso de conta fantoche registrado nesta pasta no momento.'
                      : 'Nenhum arquivo encontrado nesta pasta com o filtro atual.'}
                  </p>
                  {currentPath !== SOCKPUPPET_ALL_ACCOUNTS_PATH && (
                    <button
                      type="button"
                      onClick={() =>
                        navigateToFsPath(SOCKPUPPET_ALL_ACCOUNTS_PATH)
                      }
                      className="px-3 py-1.5 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer"
                    >
                      Abrir pasta todas-as-contas ({accountOptions.length})
                    </button>
                  )}
                </div>
              ) : viewLayout === 'details' ? (
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border-strong)] z-10">
                    <tr className="text-[var(--wiki-text-muted)] font-semibold">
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
                          onClick={() => toggleSort('score')}
                          className="hover:text-[var(--wiki-text)] cursor-pointer"
                        >
                          Correlação{sortIndicator('score')}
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
                    {displayedFsItems.map((item) => {
                      const isSelected = selectedFsItemId === item.id;
                      return (
                        <tr
                          key={item.id}
                          onClick={() => setSelectedFsItemId(item.id)}
                          onDoubleClick={() => handleOpenFsItem(item)}
                          className={`cursor-pointer select-none ${
                            isSelected
                              ? 'bg-[var(--wiki-accent-btn)] text-white'
                              : 'hover:bg-[var(--wiki-surface-alt)] text-[var(--wiki-text)]'
                          }`}
                        >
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
                                  {item.kind === 'folder'
                                    ? item.subtitle
                                    : `${item.displayName} · ${item.subtitle}`}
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
                            {item.classification.typeLabel}
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap font-mono tabular-nums">
                            {item.kind === 'folder' ? (
                              <span
                                className={
                                  isSelected
                                    ? 'text-white/80'
                                    : 'text-[var(--wiki-text-muted)]'
                                }
                              >
                                —
                              </span>
                            ) : (
                              <span
                                className={
                                  isSelected
                                    ? 'text-white font-semibold'
                                    : RISK_TEXT_CLASS[item.riskLevel]
                                }
                              >
                                {item.maxScore}%
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap">
                            {item.kind === 'folder' ? (
                              <span
                                className={
                                  isSelected
                                    ? 'text-white/80'
                                    : 'text-[var(--wiki-text-muted)]'
                                }
                              >
                                Pasta
                              </span>
                            ) : (
                              <span
                                className={
                                  isSelected
                                    ? 'text-white font-medium'
                                    : STATUS_TEXT_CLASS[item.statusKey]
                                }
                              >
                                {item.statusLabel}
                              </span>
                            )}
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
                  {displayedFsItems.map((item) => {
                    const isSelected = selectedFsItemId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedFsItemId(item.id)}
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
                              isSelected
                                ? 'text-white'
                                : 'text-[var(--wiki-accent)]'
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
                          {item.classification.typeLabel}
                          {item.kind === 'file' ? ` · ${item.maxScore}%` : ''}
                        </span>
                        {item.kind === 'file' && (
                          <span
                            className={`text-[10px] mt-0.5 line-clamp-1 ${
                              isSelected
                                ? 'text-white/95'
                                : STATUS_TEXT_CLASS[item.statusKey]
                            }`}
                          >
                            {item.statusLabel}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Inspector Pane ("Propriedades do Arquivo") */}
            <aside className="bg-[var(--wiki-surface-alt)] p-3.5 text-xs flex flex-col justify-between gap-4 overflow-y-auto max-h-[540px]">
              {!selectedFsItem ? (
                <div className="space-y-2 text-[var(--wiki-text-muted)]">
                  <p className="font-semibold text-[var(--wiki-text)]">
                    Propriedades do item
                  </p>
                  <p>
                    Selecione um usuário classificado como{' '}
                    <strong className="text-[var(--wiki-text)]">Arquivo</strong>{' '}
                    ou uma pasta para visualizar os sinais técnicos, correlações e ações disponíveis.
                  </p>
                </div>
              ) : selectedFsItem.kind === 'folder' ? (
                <div className="space-y-3">
                  <div className="flex items-start gap-2.5 border-b border-[var(--wiki-border)] pb-3">
                    <Folder className="w-6 h-6 text-[var(--wiki-accent)] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="font-mono font-semibold text-sm text-[var(--wiki-text)] break-all">
                        {selectedFsItem.name}
                      </div>
                      <div className="text-[var(--wiki-text-muted)]">
                        Tipo: Pasta do sistema
                      </div>
                    </div>
                  </div>
                  <p className="text-[var(--wiki-text-muted)] leading-relaxed">
                    {selectedFsItem.subtitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateToFsPath(selectedFsItem.path)}
                    className="w-full px-3 py-2 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] transition-colors cursor-pointer"
                  >
                    Abrir pasta
                  </button>
                </div>
              ) : (
                <div className="space-y-3.5">
                  <div className="flex items-start gap-2.5 border-b border-[var(--wiki-border)] pb-3">
                    <FileText className="w-6 h-6 text-[var(--wiki-accent)] shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <div className="font-mono font-semibold text-sm text-[var(--wiki-text)] break-all">
                        {selectedFsItem.name}
                      </div>
                      <div className="text-[var(--wiki-text)] font-medium">
                        {selectedFsItem.displayName}
                      </div>
                      <div className="text-[11px] text-[var(--wiki-text-muted)] mt-0.5">
                        Tipo: <strong>{selectedFsItem.classification.typeLabel}</strong> ·{' '}
                        {formatBytesCompact(selectedFsItem.sizeBytes)}
                      </div>
                    </div>
                  </div>

                  {/* Metadata & Technical Fingerprint */}
                  <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-2.5 space-y-1.5">
                    <div className="flex justify-between gap-2">
                      <span className="text-[var(--wiki-text-muted)]">UID:</span>
                      <span className="font-mono text-[11px] text-[var(--wiki-text)] truncate">
                        {selectedFsItem.uid}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[var(--wiki-text-muted)]">Cargo / Estado:</span>
                      <span className="text-[var(--wiki-text)] text-right">
                        {selectedFsItem.roleRecord?.role ?? 'editor'} ·{' '}
                        {selectedFsItem.activeBlock ? (
                          <span className="text-[var(--wiki-red-link)] font-medium">
                            Bloqueada ({selectedFsItem.activeBlock.durationLabel})
                          </span>
                        ) : (
                          'Ativa'
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[var(--wiki-text-muted)]">Situação:</span>
                      <span className={STATUS_TEXT_CLASS[selectedFsItem.statusKey]}>
                        {selectedFsItem.statusLabel}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[var(--wiki-text-muted)]">Correlação máx.:</span>
                      <span
                        className={`font-mono tabular-nums ${RISK_TEXT_CLASS[selectedFsItem.riskLevel]}`}
                      >
                        {selectedFsItem.maxScore}% ({RISK_LABEL[selectedFsItem.riskLevel]})
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[var(--wiki-text-muted)]">Hash dispositivo:</span>
                      <span className="font-mono text-[11px] text-[var(--wiki-text)]">
                        {shortHash(selectedFsItem.accountCheck?.deviceTokenHash)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[var(--wiki-text-muted)]">Hash ambiente:</span>
                      <span className="font-mono text-[11px] text-[var(--wiki-text)]">
                        {shortHash(selectedFsItem.accountCheck?.environmentHash)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[var(--wiki-text-muted)]">Navegador / SO:</span>
                      <span className="text-[11px] text-[var(--wiki-text)] text-right truncate">
                        {selectedFsItem.accountCheck?.userAgentSummary ?? 'Aguardando login'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[var(--wiki-text-muted)]">Último sinal:</span>
                      <span className="text-[11px] text-[var(--wiki-text)] tabular-nums">
                        {formatDateTime(selectedFsItem.accountCheck?.lastSeenAt ?? null)}
                      </span>
                    </div>
                  </div>

                  {/* Quick Comparator Role Buttons */}
                  {selectedFsItem.uid && (
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (!selectedFsItem.uid) return;
                          setPrimaryUid(selectedFsItem.uid);
                          onNotify(
                            `${selectedFsItem.displayName} selecionada como Conta A no comparador.`
                          );
                        }}
                        className="px-2.5 py-1.5 text-[11px] font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer flex items-center justify-center gap-1"
                      >
                        <UserCheck className="w-3 h-3 text-[var(--wiki-accent)]" />
                        <span>Definir Conta A</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!selectedFsItem.uid) return;
                          setSuspectedUid(selectedFsItem.uid);
                          onNotify(
                            `${selectedFsItem.displayName} selecionada como Conta B no comparador.`
                          );
                        }}
                        className="px-2.5 py-1.5 text-[11px] font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer flex items-center justify-center gap-1"
                      >
                        <UserCheck className="w-3 h-3 text-[var(--wiki-accent)]" />
                        <span>Definir Conta B</span>
                      </button>
                    </div>
                  )}

                  {/* Quick Block / Unblock from Inspector */}
                  {canModerateAccount(selectedFsItem.roleRecord ?? null) &&
                    selectedFsItem.roleRecord && (
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const targetRole = selectedFsItem.roleRecord;
                            if (!targetRole) return;
                            const topPeer = selectedFsItem.links[0]?.otherName;
                            setQuickBlockTarget(targetRole);
                            setQuickBlockReason(
                              topPeer
                                ? `Bloqueio preventivo após verificação de possível conta fantoche vinculada a ${topPeer}.`
                                : 'Bloqueio preventivo após análise técnica de conta.'
                            );
                            if (comparatorRef.current) {
                              comparatorRef.current.scrollIntoView({
                                behavior: 'smooth',
                                block: 'end',
                              });
                            }
                          }}
                          className="flex-1 px-2.5 py-1.5 text-[11px] font-medium border border-[var(--wiki-alert-border)] bg-[var(--wiki-surface)] text-[var(--wiki-red-link)] hover:bg-[var(--wiki-alert-bg)] cursor-pointer flex items-center justify-center gap-1"
                        >
                          <ShieldAlert className="w-3 h-3" />
                          <span>
                            {selectedFsItem.activeBlock
                              ? 'Alterar bloqueio'
                              : 'Bloquear conta'}
                          </span>
                        </button>
                        {selectedFsItem.activeBlock && (
                          <button
                            type="button"
                            disabled={
                              unblockingUid === selectedFsItem.roleRecord.uid
                            }
                            onClick={() =>
                              selectedFsItem.roleRecord &&
                              void handleUnblock(selectedFsItem.roleRecord)
                            }
                            className="px-2.5 py-1.5 text-[11px] font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface-hover)] disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1"
                          >
                            <ShieldCheck className="w-3 h-3" />
                            <span>
                              {unblockingUid === selectedFsItem.roleRecord.uid
                                ? 'Desbloqueando...'
                                : 'Desbloquear'}
                            </span>
                          </button>
                        )}
                      </div>
                    )}

                  {/* Linked sockpuppet evaluations / cases for this user */}
                  <div className="space-y-2">
                    <div className="font-semibold text-[var(--wiki-text)]">
                      Avaliações e vínculos ({selectedFsItem.links.length})
                    </div>
                    {selectedFsItem.links.length === 0 ? (
                      <p className="text-[var(--wiki-text-muted)]">
                        Nenhuma correlação suspeita ou caso registrado para este usuário ainda.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {selectedFsItem.links.map((link) => {
                          const uidA =
                            link.roleInEvaluation === 'verificada'
                              ? link.otherUid
                              : selectedFsItem.uid || '';
                          const uidB =
                            link.roleInEvaluation === 'verificada'
                              ? selectedFsItem.uid || ''
                              : link.otherUid;
                          const c = link.existingCase;
                          return (
                            <div
                              key={link.id}
                              className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-2.5 space-y-1.5"
                            >
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="font-medium text-[var(--wiki-text)]">
                                  ↔ {link.otherName}
                                </span>
                                <span
                                  className={`font-mono tabular-nums ${RISK_TEXT_CLASS[link.riskLevel]}`}
                                >
                                  {link.score}%
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <span className={STATUS_TEXT_CLASS[link.statusKey]}>
                                  {link.statusLabel}
                                </span>
                                {c && (
                                  <span className="text-[var(--wiki-text-muted)]">
                                    por {c.checkedByName}
                                  </span>
                                )}
                              </div>
                              {link.pair && link.pair.signals.length > 0 && (
                                <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-[var(--wiki-text-muted)]">
                                  {link.pair.signals.map((sig) => (
                                    <li key={sig.code}>
                                      <span className="text-[var(--wiki-text)]">
                                        {sig.label}
                                      </span>{' '}
                                      (+{sig.weight}%)
                                    </li>
                                  ))}
                                </ul>
                              )}
                              {c?.evidenceSummary && (
                                <p className="text-[11px] text-[var(--wiki-text-muted)] line-clamp-2">
                                  {c.evidenceSummary}
                                </p>
                              )}
                              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--wiki-border)]">
                                <button
                                  type="button"
                                  onClick={() => handleLoadPair(uidA, uidB, true)}
                                  className="text-[11px] font-medium text-[var(--wiki-accent)] hover:underline cursor-pointer"
                                >
                                  Comparar no comparador
                                </button>
                                {isAdmin &&
                                  c &&
                                  (confirmDeleteCaseId === c.caseId ? (
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        disabled={deletingCaseId === c.caseId}
                                        onClick={() =>
                                          void handleDeleteCase(c.caseId)
                                        }
                                        className="text-[11px] font-medium text-[var(--wiki-red-link)] hover:underline disabled:opacity-50 cursor-pointer"
                                      >
                                        {deletingCaseId === c.caseId
                                          ? 'Excluindo...'
                                          : 'Confirmar'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setConfirmDeleteCaseId(null)
                                        }
                                        className="text-[11px] text-[var(--wiki-text-muted)] hover:underline cursor-pointer"
                                      >
                                        Cancelar
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setConfirmDeleteCaseId(c.caseId)
                                      }
                                      className="text-[11px] text-[var(--wiki-red-link)] hover:underline cursor-pointer"
                                    >
                                      Excluir registro
                                    </button>
                                  ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="border-t border-[var(--wiki-border)] pt-2 text-[11px] text-[var(--wiki-text-muted)]">
                Pasta atual: <code className="font-mono">{fullDisplayPath}</code>
              </div>
            </aside>
          </div>

          {/* OS Status Bar */}
          <div className="border-t border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] px-3 py-1.5 text-[11px] text-[var(--wiki-text-muted)] flex flex-wrap items-center justify-between gap-2 tabular-nums">
            <span>
              {displayedFsItems.length}{' '}
              {displayedFsItems.length === 1 ? 'item' : 'itens'} exibido(s) ·{' '}
              {sockpuppetCases.length} caso(s) salvo(s)
            </span>
            <span>
              {selectedFsItem
                ? `Selecionado: ${selectedFsItem.name} (${selectedFsItem.classification.typeLabel})`
                : 'Nenhum arquivo selecionado'}
            </span>
          </div>
        </div>
      </section>

      {/* Preserved Normal Comparator & Verdict Configuration */}
      <section ref={comparatorRef} className="space-y-4">
        <div className="border-b border-[var(--wiki-border)] pb-1">
          <h2 className="font-serif text-[1.45rem] font-normal text-[var(--wiki-text)]">
            Comparador de contas e emissão de veredito
          </h2>
          <p className="text-xs text-[var(--wiki-text-muted)] mt-1">
            Selecione duas contas (ou dê duplo clique em um Arquivo acima) para comparar sinais técnicos, artigos em comum e registrar formalmente a verificação.
          </p>
        </div>

        {accountOptions.length < 2 ? (
          <p className="text-sm text-[var(--wiki-text-muted)]">
            São necessárias pelo menos duas contas registradas no MinimoWiki para realizar uma comparação.
          </p>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-end bg-[var(--wiki-surface-alt)] border border-[var(--wiki-border)] p-4">
              <div className="space-y-1">
                <label
                  htmlFor="check-primary-select"
                  className="block text-xs font-semibold text-[var(--wiki-text-muted)]"
                >
                  Conta A (referência / principal)
                </label>
                <select
                  id="check-primary-select"
                  value={primaryUid}
                  onChange={(e) => setPrimaryUid(e.target.value)}
                  className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                >
                  {accountOptions.map((opt) => (
                    <option key={opt.uid} value={opt.uid}>
                      {opt.displayName} ({opt.uid.slice(0, 8)}…)
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleSwapPair}
                className="px-3 py-2 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] transition-colors whitespace-nowrap cursor-pointer"
              >
                Inverter A ↔ B
              </button>

              <div className="space-y-1">
                <label
                  htmlFor="check-suspected-select"
                  className="block text-xs font-semibold text-[var(--wiki-text-muted)]"
                >
                  Conta B (verificada / suspeita)
                </label>
                <select
                  id="check-suspected-select"
                  value={suspectedUid}
                  onChange={(e) => setSuspectedUid(e.target.value)}
                  className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                >
                  {accountOptions.map((opt) => (
                    <option key={opt.uid} value={opt.uid}>
                      {opt.displayName} ({opt.uid.slice(0, 8)}…)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {primaryUid && primaryUid === suspectedUid && (
              <div className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] px-4 py-3 text-sm text-[var(--wiki-text-muted)]">
                Selecione duas contas diferentes para visualizar a comparação técnica.
              </div>
            )}

            {activeComparison && (
              <div className="space-y-5">
                <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border)] text-xs font-semibold text-[var(--wiki-text-muted)]">
                        <th className="py-2.5 px-4">Indicador técnico</th>
                        <th className="py-2.5 px-4">
                          {activeComparison.nameA}
                        </th>
                        <th className="py-2.5 px-4">
                          {activeComparison.nameB}
                        </th>
                        <th className="py-2.5 px-4 whitespace-nowrap">
                          Correlação
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--wiki-border)] text-xs">
                      <tr>
                        <td className="py-2.5 px-4 font-semibold text-[var(--wiki-text-muted)]">
                          Cargo e estado
                        </td>
                        <td className="py-2.5 px-4 text-[var(--wiki-text)]">
                          {activeComparison.roleA?.role ?? 'editor'} ·{' '}
                          {activeComparison.blockA ? (
                            <span className="text-[var(--wiki-red-link)] font-medium">
                              Bloqueada ({activeComparison.blockA.durationLabel})
                            </span>
                          ) : (
                            'Ativa'
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-[var(--wiki-text)]">
                          {activeComparison.roleB?.role ?? 'editor'} ·{' '}
                          {activeComparison.blockB ? (
                            <span className="text-[var(--wiki-red-link)] font-medium">
                              Bloqueada ({activeComparison.blockB.durationLabel})
                            </span>
                          ) : (
                            'Ativa'
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-[var(--wiki-text-muted)]">
                          {activeComparison.blockA || activeComparison.blockB
                            ? 'Atenção a possível evasão'
                            : 'Normal'}
                        </td>
                      </tr>

                      <tr>
                        <td className="py-2.5 px-4 font-semibold text-[var(--wiki-text-muted)]">
                          Hash do dispositivo (SHA-256)
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[var(--wiki-text)]">
                          {shortHash(activeComparison.checkA?.deviceTokenHash)}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[var(--wiki-text)]">
                          {shortHash(activeComparison.checkB?.deviceTokenHash)}
                        </td>
                        <td className="py-2.5 px-4">
                          {activeComparison.sameDeviceToken ? (
                            <span className="text-[var(--wiki-red-link)] font-semibold">
                              Idêntico (+60%)
                            </span>
                          ) : (
                            <span className="text-[var(--wiki-text-muted)]">
                              Distinto
                            </span>
                          )}
                        </td>
                      </tr>

                      <tr>
                        <td className="py-2.5 px-4 font-semibold text-[var(--wiki-text-muted)]">
                          Hash de ambiente (SHA-256)
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[var(--wiki-text)]">
                          {shortHash(activeComparison.checkA?.environmentHash)}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[var(--wiki-text)]">
                          {shortHash(activeComparison.checkB?.environmentHash)}
                        </td>
                        <td className="py-2.5 px-4">
                          {activeComparison.sameEnvironment ? (
                            <span className="text-[var(--wiki-red-link)] font-semibold">
                              Idêntico (+25%)
                            </span>
                          ) : (
                            <span className="text-[var(--wiki-text-muted)]">
                              Distinto
                            </span>
                          )}
                        </td>
                      </tr>

                      <tr>
                        <td className="py-2.5 px-4 font-semibold text-[var(--wiki-text-muted)]">
                          Navegador / Sistema
                        </td>
                        <td className="py-2.5 px-4 text-[var(--wiki-text)]">
                          {activeComparison.checkA?.userAgentSummary ??
                            'Aguardando próximo login'}
                        </td>
                        <td className="py-2.5 px-4 text-[var(--wiki-text)]">
                          {activeComparison.checkB?.userAgentSummary ??
                            'Aguardando próximo login'}
                        </td>
                        <td className="py-2.5 px-4 text-[var(--wiki-text-muted)]">
                          {activeComparison.sameUserAgentFamily
                            ? 'Mesma família'
                            : 'Diferente'}
                        </td>
                      </tr>

                      <tr>
                        <td className="py-2.5 px-4 font-semibold text-[var(--wiki-text-muted)]">
                          Fuso horário e idioma
                        </td>
                        <td className="py-2.5 px-4 text-[var(--wiki-text)]">
                          {activeComparison.checkA
                            ? `${activeComparison.checkA.timezone} · ${activeComparison.checkA.browserLocale}`
                            : '—'}
                        </td>
                        <td className="py-2.5 px-4 text-[var(--wiki-text)]">
                          {activeComparison.checkB
                            ? `${activeComparison.checkB.timezone} · ${activeComparison.checkB.browserLocale}`
                            : '—'}
                        </td>
                        <td className="py-2.5 px-4 text-[var(--wiki-text-muted)]">
                          {activeComparison.sameTimezoneAndLocale
                            ? 'Coincidente'
                            : 'Diferente'}
                        </td>
                      </tr>

                      <tr>
                        <td className="py-2.5 px-4 font-semibold text-[var(--wiki-text-muted)]">
                          Último sinal registrado
                        </td>
                        <td className="py-2.5 px-4 text-[var(--wiki-text)] tabular-nums">
                          {formatDateTime(
                            activeComparison.checkA?.lastSeenAt ?? null
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-[var(--wiki-text)] tabular-nums">
                          {formatDateTime(
                            activeComparison.checkB?.lastSeenAt ?? null
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-[var(--wiki-text-muted)]">
                          Índice total:{' '}
                          <span
                            className={`font-mono tabular-nums ${RISK_TEXT_CLASS[activeComparison.riskLevel]}`}
                          >
                            {activeComparison.score}% (
                            {RISK_LABEL[activeComparison.riskLevel]})
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {activeComparison.sharedPages.length > 0 && (
                  <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4 space-y-2">
                    <h3 className="text-xs font-semibold text-[var(--wiki-text-muted)]">
                      Artigos com atuação conjunta ({activeComparison.sharedPages.length})
                    </h3>
                    <ul className="space-y-1 text-xs">
                      {activeComparison.sharedPages.map((sp) => (
                        <li key={sp.slug} className="text-[var(--wiki-text)]">
                          <button
                            type="button"
                            onClick={() => onNavigateSlug(sp.slug)}
                            className="text-[var(--wiki-accent)] hover:underline font-medium cursor-pointer"
                          >
                            {sp.title}
                          </button>{' '}
                          <span className="text-[var(--wiki-text-muted)]">
                            ({activeComparison.nameA}: {sp.relationA} ·{' '}
                            {activeComparison.nameB}: {sp.relationB})
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <form
                  onSubmit={(e) => void handleSaveCase(e)}
                  className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <h3 className="font-serif text-lg font-normal text-[var(--wiki-text)]">
                      {activeComparison.existingCase
                        ? 'Atualizar registro de verificação'
                        : 'Registrar verificação de conta fantoche'}
                    </h3>
                    <span className="text-xs text-[var(--wiki-text-muted)] tabular-nums">
                      Correlação estimada: {activeComparison.score}%
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="sockpuppet-verdict-select"
                        className="block text-xs font-semibold text-[var(--wiki-text-muted)]"
                      >
                        Veredito da equipe
                      </label>
                      <select
                        id="sockpuppet-verdict-select"
                        value={verdict}
                        onChange={(e) =>
                          setVerdict(e.target.value as SockpuppetVerdict)
                        }
                        className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                      >
                        <option value="investigating">Em investigação</option>
                        <option value="confirmed">
                          Confirmada (conta fantoche)
                        </option>
                        <option value="inconclusive">Inconclusiva</option>
                        <option value="unrelated">Sem relação</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="sockpuppet-evidence-summary"
                      className="block text-xs font-semibold text-[var(--wiki-text-muted)]"
                    >
                      Resumo técnico e observações da verificação
                    </label>
                    <textarea
                      id="sockpuppet-evidence-summary"
                      value={evidenceSummary}
                      maxLength={BLUEPRINT_LIMITS.EVIDENCE_SUMMARY_MAX}
                      onChange={(e) => setEvidenceSummary(e.target.value)}
                      rows={3}
                      placeholder="Descreva os indícios analisados e a conclusão editorial..."
                      className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] p-3 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] focus:ring-1 focus:ring-[var(--wiki-accent)]"
                    />
                  </div>

                  {verdict === 'confirmed' && (
                    <label className="flex items-start gap-2 text-xs text-[var(--wiki-text)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notifyConfirmedOnTalk}
                        onChange={(e) =>
                          setNotifyConfirmedOnTalk(e.target.checked)
                        }
                        className="mt-0.5 accent-[var(--wiki-accent)]"
                      />
                      <span>
                        Publicar decisão administrativa permanente na página de discussão da conta verificada ({activeComparison.nameB})
                      </span>
                    </label>
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      disabled={savingCase}
                      className="px-4 py-2 text-sm font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {savingCase
                        ? 'Salvando...'
                        : activeComparison.existingCase
                          ? 'Atualizar veredito'
                          : 'Salvar verificação'}
                    </button>

                    {canModerateAccount(activeComparison.roleB) && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            if (!activeComparison.roleB) return;
                            setQuickBlockTarget(activeComparison.roleB);
                            setQuickBlockReason(
                              `Bloqueio preventivo após verificação de possível conta fantoche vinculada a ${activeComparison.nameA}.`
                            );
                          }}
                          className="px-4 py-2 text-sm font-medium border border-[var(--wiki-alert-border)] bg-[var(--wiki-surface)] text-[var(--wiki-red-link)] hover:bg-[var(--wiki-alert-bg)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {activeComparison.blockB
                            ? `Alterar bloqueio de ${activeComparison.nameB}`
                            : `Bloquear ${activeComparison.nameB}`}
                        </button>
                        {activeComparison.blockB && (
                          <button
                            type="button"
                            disabled={
                              unblockingUid === activeComparison.roleB?.uid
                            }
                            onClick={() =>
                              activeComparison.roleB &&
                              void handleUnblock(activeComparison.roleB)
                            }
                            className="px-3 py-2 text-xs font-medium text-[var(--wiki-accent)] hover:underline disabled:opacity-50 cursor-pointer"
                          >
                            {unblockingUid === activeComparison.roleB?.uid
                              ? 'Removendo bloqueio...'
                              : 'Desbloquear conta'}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </form>

                {quickBlockTarget && (
                  <form
                    onSubmit={(e) => void handleApplyQuickBlock(e)}
                    className="border border-[var(--wiki-alert-border)] bg-[var(--wiki-surface-alt)] p-5 space-y-3"
                  >
                    <div className="flex items-baseline justify-between gap-4">
                      <h3 className="font-serif text-lg font-normal text-[var(--wiki-text)]">
                        Bloqueio temporário rápido para{' '}
                        {quickBlockTarget.displayName}
                      </h3>
                      <span className="text-xs text-[var(--wiki-text-muted)]">
                        Registrado na discussão do usuário
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <label
                        htmlFor="quick-block-duration"
                        className="text-xs font-semibold text-[var(--wiki-text-muted)]"
                      >
                        Duração:
                      </label>
                      <select
                        id="quick-block-duration"
                        value={quickBlockPreset}
                        onChange={(e) =>
                          setQuickBlockPreset(
                            e.target.value as '24h' | '3d' | '7d' | '30d'
                          )
                        }
                        className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-1.5 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                      >
                        <option value="24h">24 horas</option>
                        <option value="3d">3 dias</option>
                        <option value="7d">7 dias</option>
                        <option value="30d">30 dias</option>
                      </select>
                    </div>

                    <textarea
                      value={quickBlockReason}
                      maxLength={BLUEPRINT_LIMITS.BLOCK_REASON_MAX}
                      onChange={(e) => setQuickBlockReason(e.target.value)}
                      rows={2}
                      placeholder="Motivo do bloqueio..."
                      className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] p-3 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                    />

                    <div className="flex items-center gap-3">
                      <button
                        type="submit"
                        disabled={applyingQuickBlock}
                        className="px-4 py-2 text-sm font-medium bg-[var(--wiki-danger-btn)] text-white hover:bg-[var(--wiki-danger-btn-hover)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {applyingQuickBlock
                          ? 'Aplicando...'
                          : 'Aplicar bloqueio'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickBlockTarget(null)}
                        className="px-4 py-2 text-sm font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
