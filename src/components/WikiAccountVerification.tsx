import type { User } from 'firebase/auth';
import { useEffect, useMemo, useState } from 'react';
import { BLUEPRINT_LIMITS } from '../lib/firebase';
import {
  analyzeSockpuppetPairs,
  compareTwoAccounts,
  type AccountComparisonResult,
  type SockpuppetRiskLevel,
} from '../lib/sockpuppetCheck';
import {
  blockUserForDuration,
  deleteSockpuppetCase,
  saveSockpuppetCase,
  unblockUser,
} from '../lib/wikiService';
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

const VERDICT_LABELS: Record<SockpuppetVerdict, string> = {
  investigating: 'Em investigação',
  confirmed: 'Confirmada (fantoche)',
  inconclusive: 'Inconclusiva',
  unrelated: 'Sem relação',
};

const VERDICT_TEXT_CLASS: Record<SockpuppetVerdict, string> = {
  investigating: 'text-[#854D0E]',
  confirmed: 'text-[#BA0000] font-semibold',
  inconclusive: 'text-[#54595D]',
  unrelated: 'text-[#14532D]',
};

const RISK_LABEL: Record<SockpuppetRiskLevel, string> = {
  crítico: 'Risco crítico',
  alto: 'Risco alto',
  moderado: 'Risco moderado',
  baixo: 'Risco baixo',
};

const RISK_TEXT_CLASS: Record<SockpuppetRiskLevel, string> = {
  crítico: 'text-[#BA0000] font-semibold',
  alto: 'text-[#9A3412] font-semibold',
  moderado: 'text-[#854D0E]',
  baixo: 'text-[#54595D]',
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

  const [primaryUid, setPrimaryUid] = useState<string>('');
  const [suspectedUid, setSuspectedUid] = useState<string>('');
  const [verdict, setVerdict] = useState<SockpuppetVerdict>('investigating');
  const [evidenceSummary, setEvidenceSummary] = useState<string>('');
  const [notifyConfirmedOnTalk, setNotifyConfirmedOnTalk] = useState(false);
  const [savingCase, setSavingCase] = useState(false);

  const [verdictFilter, setVerdictFilter] = useState<'all' | SockpuppetVerdict>(
    'all'
  );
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

  const canModerateAccount = (target: WikiRoleRecord | null): boolean => {
    if (!target || target.uid === user.uid) return false;
    return isAdmin
      ? target.role !== 'administrador'
      : target.role === 'editor';
  };

  const handleLoadPair = (uidA: string, uidB: string) => {
    setPrimaryUid(uidA);
    setSuspectedUid(uidB);
    setQuickBlockTarget(null);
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
    const presets: Record<'24h' | '3d' | '7d' | '30d', { ms: number; label: string }> = {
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

  const filteredCases = useMemo(() => {
    if (verdictFilter === 'all') return sockpuppetCases;
    return sockpuppetCases.filter((c) => c.verdict === verdictFilter);
  }, [sockpuppetCases, verdictFilter]);

  const confirmedCount = sockpuppetCases.filter(
    (c) => c.verdict === 'confirmed'
  ).length;
  const investigatingCount = sockpuppetCases.filter(
    (c) => c.verdict === 'investigating'
  ).length;

  return (
    <div className="space-y-8">
      <div className="border border-[#A2A9B1] bg-[#F8F9FA] px-4 py-3 text-xs text-[#202122] space-y-1">
        <p className="font-semibold">
          Sistema de Verificação de Contas (Detecção de Contas Fantoches)
        </p>
        <p className="text-[#54595D] leading-relaxed">
          Em conformidade com a LGPD, o Marco Civil da Internet e o GDPR, este módulo compara exclusivamente identificadores criptográficos irreversíveis (SHA-256), parâmetros técnicos agregados de navegador e sobreposições editoriais públicas, sem armazenar nem exibir endereços IP ou e-mails privados.
        </p>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="border border-[#EAECF0] bg-[#F8F9FA] p-4">
          <p className="text-xs text-[#54595D]">Contas com sinais ativos</p>
          <p className="font-serif text-2xl text-[#202122] mt-1 tabular-nums">
            {accountChecks.length}
          </p>
        </div>
        <div className="border border-[#EAECF0] bg-[#F8F9FA] p-4">
          <p className="text-xs text-[#54595D]">Pares com indícios</p>
          <p className="font-serif text-2xl text-[#202122] mt-1 tabular-nums">
            {suspiciousPairs.length}
          </p>
        </div>
        <div className="border border-[#EAECF0] bg-[#F8F9FA] p-4">
          <p className="text-xs text-[#54595D]">Fantoches confirmadas</p>
          <p className="font-serif text-2xl text-[#BA0000] mt-1 tabular-nums">
            {confirmedCount}
          </p>
        </div>
        <div className="border border-[#EAECF0] bg-[#F8F9FA] p-4">
          <p className="text-xs text-[#54595D]">Casos em investigação</p>
          <p className="font-serif text-2xl text-[#202122] mt-1 tabular-nums">
            {investigatingCount}
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <div className="border-b border-[#EAECF0] pb-1">
          <h2 className="font-serif text-[1.45rem] font-normal text-[#202122]">
            Triagem automática de possíveis contas fantoches
          </h2>
          <p className="text-xs text-[#54595D] mt-1">
            Pares classificados automaticamente por coincidência de hash local de dispositivo, assinatura de ambiente, edições sobrepostas e tentativa de evasão de bloqueio.
          </p>
        </div>

        {loading ? (
          <p className="text-sm text-[#54595D]">
            Analisando registros técnicos das contas...
          </p>
        ) : suspiciousPairs.length === 0 ? (
          <div className="border border-[#EAECF0] bg-[#F8F9FA] p-4 text-sm text-[#54595D]">
            Nenhum par com indícios automáticos de conta fantoche detectado até o momento. Contas antigas passam a registrar hash técnico no próximo login.
          </div>
        ) : (
          <div className="border border-[#EAECF0] bg-white overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F8F9FA] border-b border-[#EAECF0] text-xs font-semibold text-[#54595D]">
                  <th className="py-2.5 px-4">Par de contas</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Correlação</th>
                  <th className="py-2.5 px-4">Sinais detectados</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Veredito atual</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECF0]">
                {suspiciousPairs.map((pair) => {
                  const key = `${pair.uidA}__${pair.uidB}`;
                  return (
                    <tr key={key} className="hover:bg-[#F8F9FA]/60">
                      <td className="py-2.5 px-4 text-[#202122]">
                        <div className="font-medium">
                          {pair.nameA} ↔ {pair.nameB}
                        </div>
                        <div className="font-mono text-[11px] text-[#54595D] tabular-nums">
                          {pair.uidA.slice(0, 8)}… / {pair.uidB.slice(0, 8)}…
                        </div>
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <div className="font-mono text-sm tabular-nums text-[#202122]">
                          {pair.score}%
                        </div>
                        <div className={`text-xs ${RISK_TEXT_CLASS[pair.riskLevel]}`}>
                          {RISK_LABEL[pair.riskLevel]}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#54595D]">
                        {pair.signals.length > 0 ? (
                          <ul className="list-disc pl-4 space-y-0.5">
                            {pair.signals.map((sig) => (
                              <li key={sig.code}>
                                <span className="text-[#202122] font-medium">
                                  {sig.label}
                                </span>{' '}
                                (+{sig.weight}%)
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <span>Caso registrado manualmente</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-xs whitespace-nowrap">
                        {pair.existingCase ? (
                          <span
                            className={
                              VERDICT_TEXT_CLASS[pair.existingCase.verdict]
                            }
                          >
                            {VERDICT_LABELS[pair.existingCase.verdict]}
                          </span>
                        ) : (
                          <span className="text-[#54595D]">Não verificado</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-3">
                        <button
                          type="button"
                          onClick={() => handleLoadPair(pair.uidA, pair.uidB)}
                          className="text-xs text-[#3366CC] hover:underline cursor-pointer"
                        >
                          Comparar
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

      <section className="space-y-4">
        <div className="border-b border-[#EAECF0] pb-1">
          <h2 className="font-serif text-[1.45rem] font-normal text-[#202122]">
            Comparador de contas e emissão de veredito
          </h2>
          <p className="text-xs text-[#54595D] mt-1">
            Selecione duas contas para comparar sinais técnicos, artigos em comum e registrar formalmente a verificação.
          </p>
        </div>

        {accountOptions.length < 2 ? (
          <p className="text-sm text-[#54595D]">
            São necessárias pelo menos duas contas registradas no MinimoWiki para realizar uma comparação.
          </p>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-end bg-[#F8F9FA] border border-[#EAECF0] p-4">
              <div className="space-y-1">
                <label
                  htmlFor="check-primary-select"
                  className="block text-xs font-semibold text-[#54595D]"
                >
                  Conta A (referência / principal)
                </label>
                <select
                  id="check-primary-select"
                  value={primaryUid}
                  onChange={(e) => setPrimaryUid(e.target.value)}
                  className="w-full border border-[#A2A9B1] bg-white px-3 py-2 text-sm text-[#202122] focus:outline-none focus:border-[#3366CC]"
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
                className="px-3 py-2 text-xs font-medium border border-[#A2A9B1] bg-white text-[#202122] hover:bg-[#EAECF0] transition-colors whitespace-nowrap cursor-pointer"
              >
                Inverter A ↔ B
              </button>

              <div className="space-y-1">
                <label
                  htmlFor="check-suspected-select"
                  className="block text-xs font-semibold text-[#54595D]"
                >
                  Conta B (verificada / suspeita)
                </label>
                <select
                  id="check-suspected-select"
                  value={suspectedUid}
                  onChange={(e) => setSuspectedUid(e.target.value)}
                  className="w-full border border-[#A2A9B1] bg-white px-3 py-2 text-sm text-[#202122] focus:outline-none focus:border-[#3366CC]"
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
              <div className="border border-[#A2A9B1] bg-[#F8F9FA] px-4 py-3 text-sm text-[#54595D]">
                Selecione duas contas diferentes para visualizar a comparação técnica.
              </div>
            )}

            {activeComparison && (
              <div className="space-y-5">
                <div className="border border-[#EAECF0] bg-white overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#F8F9FA] border-b border-[#EAECF0] text-xs font-semibold text-[#54595D]">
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
                    <tbody className="divide-y divide-[#EAECF0] text-xs">
                      <tr>
                        <td className="py-2.5 px-4 font-semibold text-[#54595D]">
                          Cargo e estado
                        </td>
                        <td className="py-2.5 px-4 text-[#202122]">
                          {activeComparison.roleA?.role ?? 'editor'} ·{' '}
                          {activeComparison.blockA ? (
                            <span className="text-[#BA0000] font-medium">
                              Bloqueada ({activeComparison.blockA.durationLabel})
                            </span>
                          ) : (
                            'Ativa'
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-[#202122]">
                          {activeComparison.roleB?.role ?? 'editor'} ·{' '}
                          {activeComparison.blockB ? (
                            <span className="text-[#BA0000] font-medium">
                              Bloqueada ({activeComparison.blockB.durationLabel})
                            </span>
                          ) : (
                            'Ativa'
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-[#54595D]">
                          {activeComparison.blockA || activeComparison.blockB
                            ? 'Atenção a possível evasão'
                            : 'Normal'}
                        </td>
                      </tr>

                      <tr>
                        <td className="py-2.5 px-4 font-semibold text-[#54595D]">
                          Hash do dispositivo (SHA-256)
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[#202122]">
                          {shortHash(activeComparison.checkA?.deviceTokenHash)}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[#202122]">
                          {shortHash(activeComparison.checkB?.deviceTokenHash)}
                        </td>
                        <td className="py-2.5 px-4">
                          {activeComparison.sameDeviceToken ? (
                            <span className="text-[#BA0000] font-semibold">
                              Idêntico (+60%)
                            </span>
                          ) : (
                            <span className="text-[#54595D]">Distinto</span>
                          )}
                        </td>
                      </tr>

                      <tr>
                        <td className="py-2.5 px-4 font-semibold text-[#54595D]">
                          Hash de ambiente (SHA-256)
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[#202122]">
                          {shortHash(activeComparison.checkA?.environmentHash)}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[#202122]">
                          {shortHash(activeComparison.checkB?.environmentHash)}
                        </td>
                        <td className="py-2.5 px-4">
                          {activeComparison.sameEnvironment ? (
                            <span className="text-[#BA0000] font-semibold">
                              Idêntico (+25%)
                            </span>
                          ) : (
                            <span className="text-[#54595D]">Distinto</span>
                          )}
                        </td>
                      </tr>

                      <tr>
                        <td className="py-2.5 px-4 font-semibold text-[#54595D]">
                          Navegador / Sistema
                        </td>
                        <td className="py-2.5 px-4 text-[#202122]">
                          {activeComparison.checkA?.userAgentSummary ??
                            'Aguardando próximo login'}
                        </td>
                        <td className="py-2.5 px-4 text-[#202122]">
                          {activeComparison.checkB?.userAgentSummary ??
                            'Aguardando próximo login'}
                        </td>
                        <td className="py-2.5 px-4 text-[#54595D]">
                          {activeComparison.sameUserAgentFamily
                            ? 'Mesma família'
                            : 'Diferente'}
                        </td>
                      </tr>

                      <tr>
                        <td className="py-2.5 px-4 font-semibold text-[#54595D]">
                          Fuso horário e idioma
                        </td>
                        <td className="py-2.5 px-4 text-[#202122]">
                          {activeComparison.checkA
                            ? `${activeComparison.checkA.timezone} · ${activeComparison.checkA.browserLocale}`
                            : '—'}
                        </td>
                        <td className="py-2.5 px-4 text-[#202122]">
                          {activeComparison.checkB
                            ? `${activeComparison.checkB.timezone} · ${activeComparison.checkB.browserLocale}`
                            : '—'}
                        </td>
                        <td className="py-2.5 px-4 text-[#54595D]">
                          {activeComparison.sameTimezoneAndLocale
                            ? 'Coincidente'
                            : 'Diferente'}
                        </td>
                      </tr>

                      <tr>
                        <td className="py-2.5 px-4 font-semibold text-[#54595D]">
                          Último sinal registrado
                        </td>
                        <td className="py-2.5 px-4 text-[#202122] tabular-nums">
                          {formatDateTime(
                            activeComparison.checkA?.lastSeenAt ?? null
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-[#202122] tabular-nums">
                          {formatDateTime(
                            activeComparison.checkB?.lastSeenAt ?? null
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-[#54595D]">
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
                  <div className="border border-[#EAECF0] bg-[#F8F9FA] p-4 space-y-2">
                    <h3 className="text-xs font-semibold text-[#54595D]">
                      Artigos com atuação conjunta ({activeComparison.sharedPages.length})
                    </h3>
                    <ul className="space-y-1 text-xs">
                      {activeComparison.sharedPages.map((sp) => (
                        <li key={sp.slug} className="text-[#202122]">
                          <button
                            type="button"
                            onClick={() => onNavigateSlug(sp.slug)}
                            className="text-[#3366CC] hover:underline font-medium cursor-pointer"
                          >
                            {sp.title}
                          </button>{' '}
                          <span className="text-[#54595D]">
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
                  className="border border-[#A2A9B1] bg-[#F8F9FA] p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <h3 className="font-serif text-lg font-normal text-[#202122]">
                      {activeComparison.existingCase
                        ? 'Atualizar registro de verificação'
                        : 'Registrar verificação de conta fantoche'}
                    </h3>
                    <span className="text-xs text-[#54595D] tabular-nums">
                      Correlação estimada: {activeComparison.score}%
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="sockpuppet-verdict-select"
                        className="block text-xs font-semibold text-[#54595D]"
                      >
                        Veredito da equipe
                      </label>
                      <select
                        id="sockpuppet-verdict-select"
                        value={verdict}
                        onChange={(e) =>
                          setVerdict(e.target.value as SockpuppetVerdict)
                        }
                        className="w-full border border-[#A2A9B1] bg-white px-3 py-2 text-sm text-[#202122] focus:outline-none focus:border-[#3366CC]"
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
                      className="block text-xs font-semibold text-[#54595D]"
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
                      className="w-full border border-[#A2A9B1] bg-white p-3 text-sm text-[#202122] focus:outline-none focus:border-[#3366CC] focus:ring-1 focus:ring-[#3366CC]"
                    />
                  </div>

                  {verdict === 'confirmed' && (
                    <label className="flex items-start gap-2 text-xs text-[#202122] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notifyConfirmedOnTalk}
                        onChange={(e) =>
                          setNotifyConfirmedOnTalk(e.target.checked)
                        }
                        className="mt-0.5 accent-[#3366CC]"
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
                      className="px-4 py-2 text-sm font-medium bg-[#3366CC] text-white hover:bg-[#447FF5] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                          className="px-4 py-2 text-sm font-medium border border-[#BA0000]/50 bg-white text-[#BA0000] hover:bg-[#FEE7E6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                            className="px-3 py-2 text-xs font-medium text-[#3366CC] hover:underline disabled:opacity-50 cursor-pointer"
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
                    className="border border-[#BA0000]/40 bg-[#F8F9FA] p-5 space-y-3"
                  >
                    <div className="flex items-baseline justify-between gap-4">
                      <h3 className="font-serif text-lg font-normal text-[#202122]">
                        Bloqueio temporário rápido para {quickBlockTarget.displayName}
                      </h3>
                      <span className="text-xs text-[#54595D]">
                        Registrado na discussão do usuário
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <label
                        htmlFor="quick-block-duration"
                        className="text-xs font-semibold text-[#54595D]"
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
                        className="border border-[#A2A9B1] bg-white px-3 py-1.5 text-sm text-[#202122] focus:outline-none focus:border-[#3366CC]"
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
                      className="w-full border border-[#A2A9B1] bg-white p-3 text-sm text-[#202122] focus:outline-none focus:border-[#3366CC]"
                    />

                    <div className="flex items-center gap-3">
                      <button
                        type="submit"
                        disabled={applyingQuickBlock}
                        className="px-4 py-2 text-sm font-medium bg-[#BA0000] text-white hover:bg-[#8B0000] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {applyingQuickBlock
                          ? 'Aplicando...'
                          : 'Aplicar bloqueio'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickBlockTarget(null)}
                        className="px-4 py-2 text-sm font-medium border border-[#A2A9B1] bg-white text-[#202122] hover:bg-[#EAECF0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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

      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#EAECF0] pb-2">
          <div>
            <h2 className="font-serif text-[1.45rem] font-normal text-[#202122]">
              Histórico de verificações registradas
            </h2>
            <p className="text-xs text-[#54595D] mt-0.5">
              Casos documentados pela administração e burocracia do MinimoWiki.
            </p>
          </div>
          <select
            aria-label="Filtrar casos por veredito"
            value={verdictFilter}
            onChange={(e) =>
              setVerdictFilter(e.target.value as 'all' | SockpuppetVerdict)
            }
            className="border border-[#A2A9B1] bg-white px-3 py-1.5 text-xs text-[#202122] focus:outline-none focus:border-[#3366CC]"
          >
            <option value="all">Todos os vereditos ({sockpuppetCases.length})</option>
            <option value="confirmed">Confirmadas</option>
            <option value="investigating">Em investigação</option>
            <option value="inconclusive">Inconclusivas</option>
            <option value="unrelated">Sem relação</option>
          </select>
        </div>

        {filteredCases.length === 0 ? (
          <p className="text-sm text-[#54595D]">
            Nenhum registro de verificação encontrado para o filtro selecionado.
          </p>
        ) : (
          <div className="border border-[#EAECF0] bg-white overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F8F9FA] border-b border-[#EAECF0] text-xs font-semibold text-[#54595D]">
                  <th className="py-2.5 px-4">Contas verificadas</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Veredito</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Índice</th>
                  <th className="py-2.5 px-4">Resumo</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Verificador</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECF0]">
                {filteredCases.map((c) => (
                  <tr key={c.caseId} className="hover:bg-[#F8F9FA]/60">
                    <td className="py-2.5 px-4 text-[#202122]">
                      <div className="font-medium">
                        {c.primaryName} → {c.suspectedName}
                      </div>
                      <div className="font-mono text-[11px] text-[#54595D] tabular-nums">
                        {formatDateTime(c.updatedAt)}
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-xs whitespace-nowrap">
                      <span className={VERDICT_TEXT_CLASS[c.verdict]}>
                        {VERDICT_LABELS[c.verdict]}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs text-[#202122] tabular-nums whitespace-nowrap">
                      {c.confidenceScore}%
                    </td>
                    <td className="py-2.5 px-4 text-xs text-[#54595D] max-w-xs">
                      <p className="line-clamp-2">{c.evidenceSummary}</p>
                    </td>
                    <td className="py-2.5 px-4 text-xs text-[#54595D] whitespace-nowrap">
                      {c.checkedByName}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-3">
                      <button
                        type="button"
                        onClick={() =>
                          handleLoadPair(c.primaryUid, c.suspectedUid)
                        }
                        className="text-xs text-[#3366CC] hover:underline cursor-pointer"
                      >
                        Abrir
                      </button>
                      {isAdmin &&
                        (confirmDeleteCaseId === c.caseId ? (
                          <>
                            <button
                              type="button"
                              disabled={deletingCaseId === c.caseId}
                              onClick={() => void handleDeleteCase(c.caseId)}
                              className="text-xs font-medium text-[#BA0000] hover:underline disabled:opacity-50 cursor-pointer"
                            >
                              {deletingCaseId === c.caseId
                                ? 'Excluindo...'
                                : 'Confirmar'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCaseId(null)}
                              className="text-xs text-[#54595D] hover:underline cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCaseId(c.caseId)}
                            className="text-xs text-[#BA0000] hover:underline cursor-pointer"
                          >
                            Excluir
                          </button>
                        ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
