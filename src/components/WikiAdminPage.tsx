import type { User } from 'firebase/auth';
import { Download } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BLUEPRINT_LIMITS } from '../lib/firebase';
import { downloadAllPagesJsonZip } from '../lib/wikiExport';
import {
  assignUserRole,
  blockUserForDuration,
  deleteWikiPage,
  publishStaffDecision,
  saveWikiConfig,
  subscribeToAccountChecks,
  subscribeToAllRoles,
  subscribeToPageRevisions,
  subscribeToSockpuppetCases,
  subscribeToUserBlocks,
  togglePageLock,
  unblockUser,
  updateWikiPage,
  type AdminNoticeDispatchSummary,
} from '../lib/wikiService';
import type {
  AccountCheckRecord,
  SockpuppetCaseRecord,
  UserBlockRecord,
  WikiConfig,
  WikiExtensionsConfig,
  WikiPage,
  WikiRevision,
  WikiRoleName,
  WikiRoleRecord,
} from '../types/wiki';
import { getMessages, type TranslationMessages } from '../lib/i18n';
import { WikiAccountVerification } from './WikiAccountVerification';
import { WikiAdminDatabaseBrowser } from './WikiAdminDatabaseBrowser';
import { WikiAdminUserTalks } from './WikiAdminUserTalks';
import { WikiBotVerification } from './WikiBotVerification';
import { WikiEnglishImporter } from './WikiEnglishImporter';
import { WikiExtensionsPanel } from './WikiExtensionsPanel';

interface WikiAdminPageProps {
  user: User;
  userRole: WikiRoleName;
  pages: WikiPage[];
  wikiConfig: WikiConfig;
  extensionsConfig: WikiExtensionsConfig;
  canCreatePages?: boolean;
  isBlocked?: boolean;
  categoriesEnabled?: boolean;
  activeLang?: string;
  msg?: TranslationMessages;
  onNavigateSlug: (slug: string, sectionId?: string) => void;
  onCreateMissingPage?: (title: string, category?: string, lang?: string) => void;
  onNavigateCategory?: (category: string) => void;
  onOpenDiff?: (slug: string, fromVersion: number, toVersion: number) => void;
}

const ROLE_LABELS: Record<WikiRoleName, string> = {
  editor: 'Editor',
  burocrata: 'Burocrata',
  administrador: 'Administrador',
};

export function WikiAdminPage({
  user,
  userRole,
  pages,
  wikiConfig,
  extensionsConfig,
  canCreatePages = true,
  isBlocked = false,
  categoriesEnabled = true,
  activeLang = 'EN',
  msg,
  onNavigateSlug,
  onCreateMissingPage,
  onNavigateCategory,
  onOpenDiff,
}: WikiAdminPageProps) {
  const [roles, setRoles] = useState<WikiRoleRecord[]>([]);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [updatingRoleUid, setUpdatingRoleUid] = useState<string | null>(null);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminStatus, setAdminStatus] = useState<string | null>(null);

  const [decisionTarget, setDecisionTarget] = useState<WikiRoleRecord | null>(
    null
  );
  const [decisionTopic, setDecisionTopic] = useState('');
  const [decisionBody, setDecisionBody] = useState('');
  const [publishingDecision, setPublishingDecision] = useState(false);

  const [activeBlocks, setActiveBlocks] = useState<UserBlockRecord[]>([]);
  const [blockTarget, setBlockTarget] = useState<WikiRoleRecord | null>(null);
  const [blockPreset, setBlockPreset] = useState<
    '1h' | '24h' | '3d' | '7d' | '30d' | 'custom'
  >('24h');
  const [customAmount, setCustomAmount] = useState('48');
  const [customUnit, setCustomUnit] = useState<'hours' | 'days'>('hours');
  const [blockReason, setBlockReason] = useState('');
  const [applyingBlock, setApplyingBlock] = useState(false);
  const [unblockingUid, setUnblockingUid] = useState<string | null>(null);

  const [siteSubtitle, setSiteSubtitle] = useState(wikiConfig.siteSubtitle);
  const [welcomeNotice, setWelcomeNotice] = useState(wikiConfig.welcomeNotice);
  const [restrictEditsToStaff, setRestrictEditsToStaff] = useState(
    wikiConfig.restrictEditsToStaff
  );
  const [savingConfig, setSavingConfig] = useState(false);
  const [configSaved, setConfigSaved] = useState(false);

  const [lockingSlug, setLockingSlug] = useState<string | null>(null);
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState<string | null>(
    null
  );
  const [deletingSlug, setDeletingSlug] = useState<string | null>(null);
  const [speedyTarget, setSpeedyTarget] = useState<WikiPage | null>(null);
  const [speedyRule, setSpeedyRule] = useState('ER-1');
  const [speedyReason, setSpeedyReason] = useState('');
  const [applyingSpeedy, setApplyingSpeedy] = useState(false);
  const [exportingZip, setExportingZip] = useState(false);

  const [activeTab, setActiveTab] = useState<
    | 'general'
    | 'extensions'
    | 'user-talks'
    | 'account-check'
    | 'bot-check'
    | 'import-en'
    | 'db-browser'
  >('general');
  const [selectedTalkUid, setSelectedTalkUid] = useState<string | null>(null);
  const [accountChecks, setAccountChecks] = useState<AccountCheckRecord[]>([]);
  const [sockpuppetCases, setSockpuppetCases] = useState<
    SockpuppetCaseRecord[]
  >([]);
  const [checksLoading, setChecksLoading] = useState(true);

  const templatesEnabled = extensionsConfig.templates;
  const botVerificationEnabled = extensionsConfig.botVerification;

  const handleTalkNotify = useCallback((message: string) => {
    setAdminStatus(message);
  }, []);

  const handleTalkError = useCallback((message: string) => {
    setAdminError(message || null);
  }, []);

  useEffect(() => {
    if (activeTab === 'bot-check' && !botVerificationEnabled) {
      setActiveTab('general');
    }
  }, [activeTab, botVerificationEnabled]);

  useEffect(() => {
    setSiteSubtitle(wikiConfig.siteSubtitle);
    setWelcomeNotice(wikiConfig.welcomeNotice);
    setRestrictEditsToStaff(wikiConfig.restrictEditsToStaff);
  }, [wikiConfig]);

  useEffect(() => {
    setRolesLoading(true);
    setChecksLoading(true);
    const unsubRoles = subscribeToAllRoles(
      (items) => {
        setRoles(items);
        setRolesLoading(false);
      },
      (err) => {
        setAdminError(err.message);
        setRolesLoading(false);
      }
    );
    const unsubBlocks = subscribeToUserBlocks(
      (items) => {
        setActiveBlocks(items);
      },
      (err) => {
        setAdminError(err.message);
      }
    );
    const unsubChecks = subscribeToAccountChecks(
      (items) => {
        setAccountChecks(items);
        setChecksLoading(false);
      },
      (err) => {
        setAdminError(err.message);
        setChecksLoading(false);
      }
    );
    const unsubCases = subscribeToSockpuppetCases(
      (items) => {
        setSockpuppetCases(items);
      },
      (err) => {
        setAdminError(err.message);
      }
    );
    return () => {
      unsubRoles();
      unsubBlocks();
      unsubChecks();
      unsubCases();
    };
  }, []);

  const blocksByUid = useMemo(() => {
    const map = new Map<string, UserBlockRecord>();
    for (const b of activeBlocks) {
      map.set(b.uid, b);
    }
    return map;
  }, [activeBlocks]);

  const pagesBySlug = useMemo(() => {
    const map = new Map<string, WikiPage>();
    for (const p of pages) {
      map.set(p.slug, p);
    }
    return map;
  }, [pages]);

  const effectiveMsg = useMemo(() => msg ?? getMessages('PT'), [msg]);

  const isAdmin = userRole === 'administrador';
  const lockedPagesCount = pages.filter((p) => p.isLocked).length;

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    setAdminStatus(null);
    setConfigSaved(false);
    setSavingConfig(true);
    try {
      await saveWikiConfig(
        user,
        siteSubtitle,
        welcomeNotice,
        restrictEditsToStaff
      );
      setConfigSaved(true);
    } catch (err) {
      setAdminError(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar as configurações.'
      );
    } finally {
      setSavingConfig(false);
    }
  };

  const handleRoleChange = async (
    target: WikiRoleRecord,
    newRole: WikiRoleName
  ) => {
    if (target.role === newRole) return;
    setAdminError(null);
    setAdminStatus(null);
    setUpdatingRoleUid(target.uid);
    try {
      await assignUserRole(user, userRole, target, newRole);
      setAdminStatus(
        `Cargo de ${target.displayName} alterado para ${ROLE_LABELS[newRole]} e registrado permanentemente na página de discussão.`
      );
    } catch (err) {
      setAdminError(
        err instanceof Error
          ? err.message
          : 'Permissão insuficiente para alterar este cargo.'
      );
    } finally {
      setUpdatingRoleUid(null);
    }
  };

  const handlePublishDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!decisionTarget) return;
    setAdminError(null);
    setAdminStatus(null);
    setPublishingDecision(true);
    try {
      await publishStaffDecision(
        user,
        userRole,
        decisionTarget.uid,
        decisionTopic,
        decisionBody
      );
      setAdminStatus(
        `Decisão publicada permanentemente na página de discussão de ${decisionTarget.displayName}.`
      );
      setDecisionTarget(null);
      setDecisionTopic('');
      setDecisionBody('');
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Erro ao publicar decisão.'
      );
    } finally {
      setPublishingDecision(false);
    }
  };

  const resolveBlockDuration = (): { ms: number; label: string } | null => {
    switch (blockPreset) {
      case '1h':
        return { ms: 60 * 60 * 1000, label: '1 hora' };
      case '24h':
        return { ms: 24 * 60 * 60 * 1000, label: '24 horas' };
      case '3d':
        return { ms: 3 * 24 * 60 * 60 * 1000, label: '3 dias' };
      case '7d':
        return { ms: 7 * 24 * 60 * 60 * 1000, label: '7 dias' };
      case '30d':
        return { ms: 30 * 24 * 60 * 60 * 1000, label: '30 dias' };
      case 'custom': {
        const parsed = Number(customAmount);
        if (!Number.isFinite(parsed) || parsed <= 0) return null;
        const whole = Math.floor(parsed);
        if (whole <= 0) return null;
        if (customUnit === 'hours') {
          const hours = Math.min(whole, 3650 * 24);
          return {
            ms: hours * 60 * 60 * 1000,
            label: `${hours} ${hours === 1 ? 'hora' : 'horas'}`,
          };
        }
        const days = Math.min(whole, 3650);
        return {
          ms: days * 24 * 60 * 60 * 1000,
          label: `${days} ${days === 1 ? 'dia' : 'dias'}`,
        };
      }
    }
  };

  const handleApplyBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockTarget) return;
    setAdminError(null);
    setAdminStatus(null);
    const duration = resolveBlockDuration();
    if (!duration) {
      setAdminError('Informe uma duração numérica válida maior que zero.');
      return;
    }
    setApplyingBlock(true);
    try {
      await blockUserForDuration(
        user,
        userRole,
        blockTarget,
        duration.ms,
        duration.label,
        blockReason
      );
      setAdminStatus(
        `${blockTarget.displayName} bloqueado(a) temporariamente por ${duration.label}, com aviso registrado na página de discussão.`
      );
      setBlockTarget(null);
      setBlockReason('');
    } catch (err) {
      setAdminError(
        err instanceof Error
          ? err.message
          : 'Não foi possível aplicar o bloqueio temporário.'
      );
    } finally {
      setApplyingBlock(false);
    }
  };

  const handleUnblockUser = async (target: WikiRoleRecord) => {
    setAdminError(null);
    setAdminStatus(null);
    setUnblockingUid(target.uid);
    try {
      await unblockUser(user, userRole, target);
      setAdminStatus(
        `Bloqueio de ${target.displayName} encerrado e registrado na página de discussão.`
      );
    } catch (err) {
      setAdminError(
        err instanceof Error
          ? err.message
          : 'Não foi possível remover o bloqueio do usuário.'
      );
    } finally {
      setUnblockingUid(null);
    }
  };

  const handleToggleLock = async (page: WikiPage) => {
    setAdminError(null);
    setAdminStatus(null);
    setLockingSlug(page.slug);
    try {
      await togglePageLock(user, userRole, page, !page.isLocked);
      if (page.authorId) {
        setAdminStatus(
          `Estado de proteção de "${page.title}" atualizado e notificado na página de discussão do criador (${page.authorName}).`
        );
      }
    } catch (err) {
      setAdminError(
        err instanceof Error
          ? err.message
          : 'Não foi possível alterar a proteção da página.'
      );
    } finally {
      setLockingSlug(null);
    }
  };

  const handleApplySpeedyDeletion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!speedyTarget) return;
    setAdminError(null);
    setAdminStatus(null);
    setApplyingSpeedy(true);
    try {
      const cleanRule = speedyRule.trim() || 'ER-1';
      const cleanReason =
        speedyReason.trim() ||
        'Marcada para eliminação rápida pela moderação administrativa.';
      const erTag = `{{ER|regra=${cleanRule}|motivo=${cleanReason}}}`;
      const nextContent = `${erTag}\n\n${speedyTarget.content}`.slice(
        0,
        BLUEPRINT_LIMITS.CONTENT_MAX
      );
      let dispatchSummary: AdminNoticeDispatchSummary | undefined;
      await updateWikiPage(
        user,
        speedyTarget,
        speedyTarget.title,
        nextContent,
        `Proposta de Eliminação Rápida (${cleanRule}): ${cleanReason}`,
        speedyTarget.language,
        'edit',
        {
          onAdminNoticesNotified: (summaryData) => {
            dispatchSummary = summaryData;
          },
        }
      );
      setAdminStatus(
        dispatchSummary
          ? `"${speedyTarget.title}" marcada para Eliminação Rápida e aviso inserido na página de discussão de ${dispatchSummary.targetAuthorName}.`
          : `"${speedyTarget.title}" marcada para Eliminação Rápida.`
      );
      setSpeedyTarget(null);
      setSpeedyReason('');
    } catch (err) {
      setAdminError(
        err instanceof Error
          ? err.message
          : 'Não foi possível marcar a página para eliminação rápida.'
      );
    } finally {
      setApplyingSpeedy(false);
    }
  };

  const handleDeletePage = async (page: WikiPage) => {
    setAdminError(null);
    setAdminStatus(null);
    setDeletingSlug(page.slug);
    try {
      const revisions = await new Promise<WikiRevision[]>((resolve, reject) => {
        let settled = false;
        const unsub = subscribeToPageRevisions(
          page.slug,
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
      await deleteWikiPage(page, revisions, { actor: user, actorRole: userRole });
      setConfirmDeleteSlug(null);
      if (page.authorId) {
        setAdminStatus(
          `Página "${page.title}" excluída e decisão registrada permanentemente na página de discussão do criador (${page.authorName}).`
        );
      }
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Erro ao excluir a página.'
      );
    } finally {
      setDeletingSlug(null);
    }
  };

  const handleDownloadAllPagesZip = () => {
    if (pages.length === 0 || exportingZip) return;
    setAdminError(null);
    setAdminStatus(null);
    setExportingZip(true);
    try {
      const result = downloadAllPagesJsonZip(pages);
      const kb = (result.byteSize / 1024).toFixed(1).replace('.', ',');
      setAdminStatus(
        `Arquivo compactado "${result.filename}" (${kb} KB) gerado com ${result.pageCount} página(s) do MinimoWiki em formato JSON.`
      );
    } catch (err) {
      setAdminError(
        err instanceof Error
          ? err.message
          : 'Não foi possível gerar o arquivo compactado com as páginas do Wiki.'
      );
    } finally {
      setExportingZip(false);
    }
  };

  return (
    <div
      className={
        activeTab === 'db-browser' ||
        activeTab === 'extensions' ||
        activeTab === 'bot-check' ||
        activeTab === 'account-check'
          ? 'max-w-[1380px] space-y-8'
          : 'max-w-4xl space-y-10'
      }
    >
      <header className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[var(--wiki-border-strong)] pb-2">
          <div>
            <h1 className="font-serif text-[2rem] leading-tight font-normal text-[var(--wiki-text)]">
              Administração do Wiki
            </h1>
            <p className="text-xs text-[var(--wiki-text-muted)] mt-1">
              Painel restrito a {ROLE_LABELS[userRole].toLowerCase()}es do MinimoWiki
            </p>
          </div>

          <button
            type="button"
            disabled={pages.length === 0 || exportingZip}
            onClick={handleDownloadAllPagesZip}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
          >
            <Download className="w-3.5 h-3.5 text-[var(--wiki-accent)]" aria-hidden="true" />
            <span>
              {exportingZip
                ? 'Compactando JSON...'
                : `Baixar páginas em ZIP (JSON · ${pages.length})`}
            </span>
          </button>
        </div>

        <nav
          aria-label="Seções da administração"
          className="flex flex-wrap gap-1 border-b border-[var(--wiki-border-strong)]"
        >
          <button
            type="button"
            onClick={() => {
              setActiveTab('general');
              setAdminError(null);
            }}
            className={`px-4 py-2 text-sm border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'general'
                ? 'border-[var(--wiki-accent)] text-[var(--wiki-text)] font-medium bg-[var(--wiki-surface-alt)]'
                : 'border-transparent text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface-alt)]'
            }`}
          >
            Gestão Geral
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('extensions');
              setAdminError(null);
            }}
            className={`px-4 py-2 text-sm border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'extensions'
                ? 'border-[var(--wiki-accent)] text-[var(--wiki-text)] font-medium bg-[var(--wiki-surface-alt)]'
                : 'border-transparent text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface-alt)]'
            }`}
          >
            Extensões
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedTalkUid(null);
              setActiveTab('user-talks');
              setAdminError(null);
            }}
            className={`px-4 py-2 text-sm border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'user-talks'
                ? 'border-[var(--wiki-accent)] text-[var(--wiki-text)] font-medium bg-[var(--wiki-surface-alt)]'
                : 'border-transparent text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface-alt)]'
            }`}
          >
            Discussões dos usuários
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('account-check');
              setAdminError(null);
            }}
            className={`px-4 py-2 text-sm border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'account-check'
                ? 'border-[var(--wiki-accent)] text-[var(--wiki-text)] font-medium bg-[var(--wiki-surface-alt)]'
                : 'border-transparent text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface-alt)]'
            }`}
          >
            Verificação de Contas (Fantoches)
          </button>
          {botVerificationEnabled && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('bot-check');
                setAdminError(null);
              }}
              className={`px-4 py-2 text-sm border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'bot-check'
                  ? 'border-[var(--wiki-accent)] text-[var(--wiki-text)] font-medium bg-[var(--wiki-surface-alt)]'
                  : 'border-transparent text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface-alt)]'
              }`}
            >
              Verificação por Bots
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setActiveTab('import-en');
              setAdminError(null);
            }}
            className={`px-4 py-2 text-sm border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'import-en'
                ? 'border-[var(--wiki-accent)] text-[var(--wiki-text)] font-medium bg-[var(--wiki-surface-alt)]'
                : 'border-transparent text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface-alt)]'
            }`}
          >
            Importar Artigos
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('db-browser');
              setAdminError(null);
            }}
            className={`px-4 py-2 text-sm border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'db-browser'
                ? 'border-[var(--wiki-accent)] text-[var(--wiki-text)] font-medium bg-[var(--wiki-surface-alt)]'
                : 'border-transparent text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface-alt)]'
            }`}
          >
            Banco de Dados
          </button>
        </nav>
      </header>

      {adminError && (
        <div
          role="alert"
          className="border border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] text-[var(--wiki-alert-text)] px-4 py-3 text-sm"
        >
          {adminError}
        </div>
      )}

      {adminStatus && (
        <div
          role="status"
          className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] text-[var(--wiki-text)] px-4 py-3 text-sm flex items-center justify-between gap-4"
        >
          <span>{adminStatus}</span>
          <button
            type="button"
            onClick={() => setAdminStatus(null)}
            className="text-xs text-[var(--wiki-accent)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Fechar
          </button>
        </div>
      )}

      {activeTab === 'extensions' ? (
        <WikiExtensionsPanel
          user={user}
          userRole={userRole}
          extensionsConfig={extensionsConfig}
          onNotify={(msg) => setAdminStatus(msg)}
          onError={(msg) => setAdminError(msg || null)}
        />
      ) : activeTab === 'user-talks' ? (
        <WikiAdminUserTalks
          user={user}
          userRole={userRole}
          roles={roles}
          activeBlocks={activeBlocks}
          accountChecks={accountChecks}
          pages={pages}
          pagesBySlug={pagesBySlug}
          activeLang={activeLang}
          categoriesEnabled={categoriesEnabled}
          templatesEnabled={templatesEnabled}
          canCreateMissingPages={canCreatePages}
          isBlocked={isBlocked}
          initialSelectedUid={selectedTalkUid}
          onNavigateSlug={onNavigateSlug}
          onCreateMissingPage={
            onCreateMissingPage ?? (() => {})
          }
          onOpenDiff={onOpenDiff}
          onNotify={handleTalkNotify}
          onError={handleTalkError}
        />
      ) : activeTab === 'account-check' ? (
        <WikiAccountVerification
          user={user}
          userRole={userRole}
          roles={roles}
          activeBlocks={activeBlocks}
          pages={pages}
          accountChecks={accountChecks}
          sockpuppetCases={sockpuppetCases}
          loading={rolesLoading || checksLoading}
          onNavigateSlug={onNavigateSlug}
          onNotify={(msg) => setAdminStatus(msg)}
          onError={(msg) => setAdminError(msg || null)}
        />
      ) : activeTab === 'bot-check' && botVerificationEnabled ? (
        <WikiBotVerification
          user={user}
          pages={pages}
          extensionsConfig={extensionsConfig}
          isBlocked={isBlocked}
          botVerificationEnabled={botVerificationEnabled}
          templatesEnabled={templatesEnabled}
          onNavigateSlug={onNavigateSlug}
          onOpenExtensionsTab={() => {
            setActiveTab('extensions');
            setAdminError(null);
          }}
          onNotify={(statusMsg) => setAdminStatus(statusMsg)}
          onError={(errMsg) => setAdminError(errMsg || null)}
        />
      ) : activeTab === 'import-en' ? (
        <WikiEnglishImporter
          user={user}
          canCreatePages={canCreatePages}
          isBlocked={isBlocked}
          activeLang={activeLang}
          pages={pages}
          pagesBySlug={pagesBySlug}
          categoriesEnabled={categoriesEnabled}
          templatesEnabled={templatesEnabled}
          botVerificationEnabled={botVerificationEnabled}
          msg={effectiveMsg}
          onNavigateSlug={onNavigateSlug}
          onCreateMissingPage={
            onCreateMissingPage ?? (() => {})
          }
          onNavigateCategory={onNavigateCategory ?? (() => {})}
          onNotify={(statusMsg) => setAdminStatus(statusMsg)}
        />
      ) : activeTab === 'db-browser' ? (
        <WikiAdminDatabaseBrowser
          user={user}
          userRole={userRole}
          pages={pages}
          roles={roles}
          accountChecks={accountChecks}
          activeBlocks={activeBlocks}
          isBlocked={isBlocked}
          onNavigateSlug={onNavigateSlug}
          onNotify={(statusMsg) => setAdminStatus(statusMsg)}
          onError={(errMsg) => setAdminError(errMsg || null)}
        />
      ) : (
        <>
      <section className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4">
          <p className="text-xs text-[var(--wiki-text-muted)]">Artigos publicados</p>
          <p className="font-serif text-2xl text-[var(--wiki-text)] mt-1 tabular-nums">
            {pages.length}
          </p>
        </div>
        <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4">
          <p className="text-xs text-[var(--wiki-text-muted)]">Páginas protegidas</p>
          <p className="font-serif text-2xl text-[var(--wiki-text)] mt-1 tabular-nums">
            {lockedPagesCount}
          </p>
        </div>
        <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4">
          <p className="text-xs text-[var(--wiki-text-muted)]">Usuários registrados</p>
          <p className="font-serif text-2xl text-[var(--wiki-text)] mt-1 tabular-nums">
            {roles.length}
          </p>
        </div>
        <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4">
          <p className="text-xs text-[var(--wiki-text-muted)]">Bloqueios ativos</p>
          <p className="font-serif text-2xl text-[var(--wiki-text)] mt-1 tabular-nums">
            {activeBlocks.length}
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-serif text-[1.45rem] font-normal text-[var(--wiki-text)] border-b border-[var(--wiki-border)] pb-1">
          Configurações gerais do Wiki
        </h2>
        <form onSubmit={(e) => void handleSaveConfig(e)} className="space-y-4 max-w-2xl">
          <div className="space-y-1.5">
            <label
              htmlFor="admin-subtitle"
              className="block text-xs font-semibold text-[var(--wiki-text-muted)]"
            >
              Subtítulo institucional
            </label>
            <input
              id="admin-subtitle"
              type="text"
              value={siteSubtitle}
              maxLength={BLUEPRINT_LIMITS.SITE_SUBTITLE_MAX}
              onChange={(e) => setSiteSubtitle(e.target.value)}
              className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3.5 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] focus:ring-1 focus:ring-[var(--wiki-accent)]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="admin-notice"
              className="block text-xs font-semibold text-[var(--wiki-text-muted)]"
            >
              Aviso editorial na página principal (opcional)
            </label>
            <textarea
              id="admin-notice"
              value={welcomeNotice}
              maxLength={BLUEPRINT_LIMITS.WELCOME_NOTICE_MAX}
              onChange={(e) => setWelcomeNotice(e.target.value)}
              rows={3}
              placeholder="Mensagem exibida no topo da página principal para todos os usuários autenticados..."
              className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3.5 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] focus:ring-1 focus:ring-[var(--wiki-accent)]"
            />
          </div>

          <label className="flex items-start gap-2.5 text-sm text-[var(--wiki-text)] cursor-pointer">
            <input
              type="checkbox"
              checked={restrictEditsToStaff}
              onChange={(e) => setRestrictEditsToStaff(e.target.checked)}
              className="mt-0.5 accent-[var(--wiki-accent)]"
            />
            <span>
              Restringir criação e edição de artigos apenas a administradores e burocratas
            </span>
          </label>

          <div className="flex items-center gap-4">
            <button
              type="submit"
              disabled={savingConfig}
              className="px-4 py-2 text-sm font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {savingConfig ? 'Salvando...' : 'Salvar configurações'}
            </button>
            {configSaved && (
              <span className="text-xs text-[var(--wiki-success-text)]">
                Configurações atualizadas.
              </span>
            )}
          </div>
        </form>
      </section>

      <section className="space-y-4">
        <div className="border-b border-[var(--wiki-border)] pb-1">
          <h2 className="font-serif text-[1.45rem] font-normal text-[var(--wiki-text)]">
            Gestão de usuários e cargos
          </h2>
          <p className="text-xs text-[var(--wiki-text-muted)] mt-1">
            Toda alteração de cargo ou decisão emitida é publicada automaticamente na página de discussão do usuário sem possibilidade de remoção.
          </p>
        </div>
        {rolesLoading ? (
          <p className="text-sm text-[var(--wiki-text-muted)]">Carregando usuários...</p>
        ) : (
          <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border)] text-xs font-semibold text-[var(--wiki-text-muted)]">
                  <th className="py-2.5 px-4">Colaborador</th>
                  <th className="py-2.5 px-4">Cargo atual</th>
                  <th className="py-2.5 px-4">Bloqueio</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">
                    Atribuir cargo
                  </th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--wiki-border)]">
                {roles.map((r) => {
                  const isSelf = r.uid === user.uid;
                  const canManageTarget =
                    !isSelf && (isAdmin || r.role !== 'administrador');
                  const canBlockTarget =
                    !isSelf &&
                    (isAdmin
                      ? r.role !== 'administrador'
                      : r.role === 'editor');
                  const activeBlock = blocksByUid.get(r.uid) ?? null;

                  return (
                    <tr key={r.uid} className="hover:bg-[var(--wiki-surface-alt)]">
                      <td className="py-2.5 px-4 text-[var(--wiki-text)]">
                        <div>
                          {r.displayName}
                          {isSelf && (
                            <span className="text-xs text-[var(--wiki-text-muted)] ml-1.5">
                              (você)
                            </span>
                          )}
                        </div>
                        <div className="font-mono text-[11px] text-[var(--wiki-text-muted)] tabular-nums">
                          {r.uid.slice(0, 12)}…
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-[var(--wiki-text)] whitespace-nowrap">
                        {ROLE_LABELS[r.role]}
                      </td>
                      <td className="py-2.5 px-4 text-xs">
                        {activeBlock ? (
                          <div className="space-y-0.5">
                            <span className="font-medium text-[var(--wiki-red-link)]">
                              Bloqueado ({activeBlock.durationLabel})
                            </span>
                            <div className="text-[var(--wiki-text-muted)] tabular-nums">
                              Até{' '}
                              {activeBlock.blockedUntil
                                ? activeBlock.blockedUntil
                                    .toDate()
                                    .toLocaleString('pt-BR', {
                                      dateStyle: 'short',
                                      timeStyle: 'short',
                                    })
                                : '—'}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[var(--wiki-text-muted)]">Ativo</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        {canManageTarget ? (
                          <select
                            aria-label={`Cargo de ${r.displayName}`}
                            value={r.role}
                            disabled={updatingRoleUid === r.uid}
                            onChange={(e) =>
                              void handleRoleChange(
                                r,
                                e.target.value as WikiRoleName
                              )
                            }
                            className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                          >
                            <option value="editor">Editor</option>
                            <option value="burocrata">Burocrata</option>
                            {isAdmin && (
                              <option value="administrador">
                                Administrador
                              </option>
                            )}
                          </select>
                        ) : (
                          <span className="text-xs text-[var(--wiki-text-muted)]">
                            {isSelf ? 'Conta atual' : 'Protegido'}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-3">
                        {canBlockTarget && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setDecisionTarget(null);
                                setBlockTarget(r);
                                setBlockPreset('24h');
                                setBlockReason(activeBlock?.reason ?? '');
                              }}
                              className="text-xs text-[var(--wiki-red-link)] hover:underline cursor-pointer"
                            >
                              {activeBlock ? 'Alterar bloqueio' : 'Bloquear'}
                            </button>
                            {activeBlock && (
                              <button
                                type="button"
                                disabled={unblockingUid === r.uid}
                                onClick={() => void handleUnblockUser(r)}
                                className="text-xs text-[var(--wiki-accent)] hover:underline disabled:opacity-50 cursor-pointer"
                              >
                                {unblockingUid === r.uid
                                  ? 'Removendo...'
                                  : 'Desbloquear'}
                              </button>
                            )}
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTalkUid(r.uid);
                            setActiveTab('user-talks');
                            setAdminError(null);
                            setAdminStatus(null);
                          }}
                          className="text-xs text-[var(--wiki-accent)] hover:underline cursor-pointer"
                        >
                          Ver discussão
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setBlockTarget(null);
                            setDecisionTarget(r);
                            setDecisionTopic('');
                            setDecisionBody('');
                          }}
                          className="text-xs text-[var(--wiki-accent)] hover:underline cursor-pointer"
                        >
                          Registrar decisão
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {decisionTarget && (
          <form
            onSubmit={(e) => void handlePublishDecision(e)}
            className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] p-5 max-w-2xl space-y-3"
          >
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="font-serif text-lg font-normal text-[var(--wiki-text)]">
                Decisão administrativa para {decisionTarget.displayName}
              </h3>
              <span className="text-xs text-[var(--wiki-text-muted)]">
                Publicação permanente na discussão
              </span>
            </div>
            <input
              type="text"
              value={decisionTopic}
              maxLength={BLUEPRINT_LIMITS.TALK_TOPIC_MAX}
              onChange={(e) => setDecisionTopic(e.target.value)}
              placeholder="Título da decisão (ex.: Advertência editorial, Aprovação de revisão)"
              className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3.5 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] focus:ring-1 focus:ring-[var(--wiki-accent)]"
            />
            <textarea
              value={decisionBody}
              maxLength={BLUEPRINT_LIMITS.TALK_BODY_MAX}
              onChange={(e) => setDecisionBody(e.target.value)}
              rows={4}
              placeholder="Descreva os termos da decisão (este registro não poderá ser removido pelo usuário ou pela moderação)..."
              className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] p-3.5 font-mono text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] focus:ring-1 focus:ring-[var(--wiki-accent)]"
            />
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={publishingDecision}
                className="px-4 py-2 text-sm font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {publishingDecision
                  ? 'Publicando...'
                  : 'Publicar decisão permanente'}
              </button>
              <button
                type="button"
                disabled={publishingDecision}
                onClick={() => setDecisionTarget(null)}
                className="px-4 py-2 text-sm font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        {blockTarget && (
          <form
            onSubmit={(e) => void handleApplyBlock(e)}
            className="border border-[var(--wiki-alert-border)] bg-[var(--wiki-surface-alt)] p-5 max-w-2xl space-y-4"
          >
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="font-serif text-lg font-normal text-[var(--wiki-text)]">
                Bloqueio temporário para {blockTarget.displayName}
              </h3>
              <span className="text-xs text-[var(--wiki-text-muted)]">
                Impede edições e comentários até expirar
              </span>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="block-duration-select"
                className="block text-xs font-semibold text-[var(--wiki-text-muted)]"
              >
                Duração do bloqueio
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  id="block-duration-select"
                  value={blockPreset}
                  onChange={(e) =>
                    setBlockPreset(
                      e.target.value as
                        | '1h'
                        | '24h'
                        | '3d'
                        | '7d'
                        | '30d'
                        | 'custom'
                    )
                  }
                  className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                >
                  <option value="1h">1 hora</option>
                  <option value="24h">24 horas</option>
                  <option value="3d">3 dias</option>
                  <option value="7d">7 dias</option>
                  <option value="30d">30 dias</option>
                  <option value="custom">Duração personalizada</option>
                </select>

                {blockPreset === 'custom' && (
                  <>
                    <input
                      type="number"
                      min={1}
                      max={3650}
                      value={customAmount}
                      onChange={(e) => setCustomAmount(e.target.value)}
                      aria-label="Quantidade de tempo"
                      className="w-24 border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                    />
                    <select
                      value={customUnit}
                      onChange={(e) =>
                        setCustomUnit(e.target.value as 'hours' | 'days')
                      }
                      aria-label="Unidade de tempo"
                      className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                    >
                      <option value="hours">horas</option>
                      <option value="days">dias</option>
                    </select>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="block-reason-input"
                className="block text-xs font-semibold text-[var(--wiki-text-muted)]"
              >
                Motivo do bloqueio
              </label>
              <textarea
                id="block-reason-input"
                value={blockReason}
                maxLength={BLUEPRINT_LIMITS.BLOCK_REASON_MAX}
                onChange={(e) => setBlockReason(e.target.value)}
                rows={3}
                placeholder="Descreva o motivo do bloqueio (será exibido ao usuário e registrado permanentemente na discussão)..."
                className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] p-3 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] focus:ring-1 focus:ring-[var(--wiki-accent)]"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={applyingBlock}
                className="px-4 py-2 text-sm font-medium bg-[var(--wiki-danger-btn)] text-white hover:bg-[var(--wiki-danger-btn-hover)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {applyingBlock ? 'Aplicando...' : 'Aplicar bloqueio temporário'}
              </button>
              <button
                type="button"
                disabled={applyingBlock}
                onClick={() => setBlockTarget(null)}
                className="px-4 py-2 text-sm font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="font-serif text-[1.45rem] font-normal text-[var(--wiki-text)] border-b border-[var(--wiki-border)] pb-1">
          Moderação e proteção de artigos
        </h2>
        {pages.length === 0 ? (
          <p className="text-sm text-[var(--wiki-text-muted)]">
            Nenhuma página publicada no momento.
          </p>
        ) : (
          <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border)] text-xs font-semibold text-[var(--wiki-text-muted)]">
                  <th className="py-2.5 px-4">Artigo</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Autor</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Estado</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--wiki-border)]">
                {pages.map((p) => (
                  <tr key={p.id} className="hover:bg-[var(--wiki-surface-alt)]">
                    <td className="py-2.5 px-4">
                      <button
                        type="button"
                        onClick={() => onNavigateSlug(p.slug)}
                        className="text-[var(--wiki-accent)] hover:underline text-left cursor-pointer"
                      >
                        {p.title}
                      </button>
                    </td>
                    <td className="py-2.5 px-4 text-[var(--wiki-text-muted)] whitespace-nowrap">
                      {p.authorName}
                    </td>
                    <td className="py-2.5 px-4 text-[var(--wiki-text-muted)] whitespace-nowrap">
                      {p.isLocked ? 'Protegida' : 'Aberta'} · v{p.version}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-3">
                      <button
                        type="button"
                        disabled={lockingSlug === p.slug}
                        onClick={() => void handleToggleLock(p)}
                        className="text-xs text-[var(--wiki-accent)] hover:underline disabled:opacity-50 cursor-pointer"
                      >
                        {lockingSlug === p.slug
                          ? 'Atualizando...'
                          : p.isLocked
                            ? 'Desproteger'
                            : 'Proteger'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteSlug(null);
                          setSpeedyTarget(p);
                          setSpeedyRule('ER-1');
                          setSpeedyReason('');
                        }}
                        className="text-xs text-[var(--wiki-accent)] hover:underline cursor-pointer"
                      >
                        Propor ER
                      </button>

                      {confirmDeleteSlug === p.slug ? (
                        <>
                          <button
                            type="button"
                            disabled={deletingSlug === p.slug}
                            onClick={() => void handleDeletePage(p)}
                            className="text-xs font-medium text-[var(--wiki-red-link)] hover:underline disabled:opacity-50 cursor-pointer"
                          >
                            {deletingSlug === p.slug
                              ? 'Excluindo...'
                              : 'Confirmar'}
                          </button>
                          <button
                            type="button"
                            disabled={deletingSlug === p.slug}
                            onClick={() => setConfirmDeleteSlug(null)}
                            className="text-xs text-[var(--wiki-text-muted)] hover:underline cursor-pointer"
                          >
                            Cancelar
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSlug(p.slug)}
                          className="text-xs text-[var(--wiki-red-link)] hover:underline cursor-pointer"
                        >
                          Excluir
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {speedyTarget && (
          <form
            onSubmit={(e) => void handleApplySpeedyDeletion(e)}
            className="border border-[var(--wiki-alert-border)] bg-[var(--wiki-surface-alt)] p-5 max-w-2xl space-y-3"
          >
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="font-serif text-lg font-normal text-[var(--wiki-text)]">
                Propor Eliminação Rápida: {speedyTarget.title}
              </h3>
              <span className="text-xs text-[var(--wiki-text-muted)]">
                Notifica a discussão de {speedyTarget.authorName}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="speedy-rule-input"
                  className="block text-xs font-semibold text-[var(--wiki-text-muted)]"
                >
                  Regra de ER
                </label>
                <input
                  id="speedy-rule-input"
                  type="text"
                  value={speedyRule}
                  onChange={(e) => setSpeedyRule(e.target.value)}
                  placeholder="ER-1, ER-20..."
                  className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label
                  htmlFor="speedy-reason-input"
                  className="block text-xs font-semibold text-[var(--wiki-text-muted)]"
                >
                  Motivo administrativo
                </label>
                <input
                  id="speedy-reason-input"
                  type="text"
                  value={speedyReason}
                  onChange={(e) => setSpeedyReason(e.target.value)}
                  placeholder="Explique o motivo da marcação de eliminação rápida..."
                  className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={applyingSpeedy}
                className="px-4 py-2 text-sm font-medium bg-[var(--wiki-danger-btn)] text-white hover:bg-[var(--wiki-danger-btn-hover)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {applyingSpeedy ? 'Aplicando ER...' : 'Aplicar ER e notificar criador'}
              </button>
              <button
                type="button"
                disabled={applyingSpeedy}
                onClick={() => setSpeedyTarget(null)}
                className="px-4 py-2 text-sm font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </section>
        </>
      )}
    </div>
  );
}
