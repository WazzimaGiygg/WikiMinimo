import type { User } from 'firebase/auth';
import {
  ArrowUp,
  Download,
  ExternalLink,
  Folder,
  FolderOpen,
  LayoutGrid,
  List,
  Pencil,
  Search,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useUnifiedBrowser } from '../context/WikiUnifiedBrowserContext';
import { BLUEPRINT_LIMITS } from '../lib/firebase';
import { downloadAllPagesJsonZip } from '../lib/wikiExport';
import type { AdminSubSectionId, UnifiedAdminFolderItem } from '../lib/wikiRootNavigation';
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
import { WikiAdminGeneralBrowser } from './WikiAdminGeneralBrowser';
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
  requestedTab?: AdminSubSectionId;
  onTabChange?: (tab: AdminSubSectionId) => void;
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
  requestedTab,
  onTabChange,
  onNavigateSlug,
  onCreateMissingPage,
  onNavigateCategory,
  onOpenDiff,
}: WikiAdminPageProps) {
  const unified = useUnifiedBrowser();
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

  const [activeTab, setActiveTab] = useState<AdminSubSectionId>(
    requestedTab ?? 'general'
  );
  const [selectedTalkUid, setSelectedTalkUid] = useState<string | null>(null);
  const [accountChecks, setAccountChecks] = useState<AccountCheckRecord[]>([]);
  const [sockpuppetCases, setSockpuppetCases] = useState<
    SockpuppetCaseRecord[]
  >([]);
  const [checksLoading, setChecksLoading] = useState(true);

  const [overviewSelectedId, setOverviewSelectedId] = useState<string | null>(
    'general'
  );
  const [overviewLayout, setOverviewLayout] = useState<'details' | 'icons'>(
    'details'
  );
  const [overviewSearch, setOverviewSearch] = useState('');
  const [overviewEditingAddr, setOverviewEditingAddr] = useState(false);
  const [overviewAddrDraft, setOverviewAddrDraft] = useState('/administracao');

  const templatesEnabled = extensionsConfig.templates;
  const botVerificationEnabled = extensionsConfig.botVerification;

  const selectTab = useCallback(
    (tab: AdminSubSectionId) => {
      setActiveTab(tab);
      onTabChange?.(tab);
      setAdminError(null);
    },
    [onTabChange]
  );

  useEffect(() => {
    if (requestedTab) {
      setActiveTab(requestedTab);
    }
  }, [requestedTab]);

  const handleTalkNotify = useCallback((message: string) => {
    setAdminStatus(message);
  }, []);

  const handleTalkError = useCallback((message: string) => {
    setAdminError(message || null);
  }, []);

  useEffect(() => {
    if (activeTab === 'bot-check' && !botVerificationEnabled) {
      selectTab('general');
    }
  }, [activeTab, botVerificationEnabled, selectTab]);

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

  const overviewFolders = useMemo<UnifiedAdminFolderItem[]>(() => {
    const q = overviewSearch.trim().toLowerCase();
    return unified.adminFolders.filter((mod) => {
      if (!q) return true;
      return (
        mod.name.toLowerCase().includes(q) ||
        mod.label.toLowerCase().includes(q) ||
        mod.description.toLowerCase().includes(q)
      );
    });
  }, [unified.adminFolders, overviewSearch]);

  const selectedOverviewFolder = useMemo<UnifiedAdminFolderItem | null>(
    () =>
      overviewFolders.find((f) => f.id === overviewSelectedId) ??
      overviewFolders[0] ??
      null,
    [overviewFolders, overviewSelectedId]
  );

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
    <div className="max-w-[1380px] space-y-8">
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
            onClick={() => selectTab('overview')}
            className={`px-3 py-2 text-sm border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'overview'
                ? 'border-[var(--wiki-accent)] text-[var(--wiki-text)] font-medium bg-[var(--wiki-surface-alt)]'
                : 'border-transparent text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface-alt)]'
            }`}
          >
            Diretório (/administracao)
          </button>
          <button
            type="button"
            onClick={() => selectTab('general')}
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
            onClick={() => selectTab('extensions')}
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
              selectTab('user-talks');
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
            onClick={() => selectTab('account-check')}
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
              onClick={() => selectTab('bot-check')}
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
            onClick={() => selectTab('import-en')}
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
            onClick={() => selectTab('db-browser')}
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

      {activeTab === 'overview' ? (
        <div className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] shadow-sm overflow-hidden">
          {/* Toolbar */}
          <div className="bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border-strong)] px-3 py-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => unified.openRootDirectory()}
              title="Subir para o diretório raiz (/)"
              aria-label="Subir para raiz"
              className="p-1.5 border border-[var(--wiki-border)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>

            <div className="flex-1 min-w-[200px]">
              {overviewEditingAddr ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setOverviewEditingAddr(false);
                    unified.navigateUnifiedPath(overviewAddrDraft);
                  }}
                >
                  <input
                    type="text"
                    value={overviewAddrDraft}
                    onChange={(e) => setOverviewAddrDraft(e.target.value)}
                    onBlur={() => setOverviewEditingAddr(false)}
                    autoFocus
                    aria-label="Caminho da administração"
                    className="w-full border border-[var(--wiki-accent)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs font-mono text-[var(--wiki-text)] focus:outline-none"
                  />
                </form>
              ) : (
                <div className="flex items-center justify-between border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs">
                  <div className="flex items-center gap-1 overflow-x-auto whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => unified.openRootDirectory()}
                      className="flex items-center gap-1 text-[var(--wiki-accent)] hover:underline cursor-pointer shrink-0"
                    >
                      <Folder className="w-3.5 h-3.5" />
                      <span>Raiz</span>
                    </button>
                    <span className="text-[var(--wiki-text-muted)] px-0.5">/</span>
                    <span className="font-mono font-semibold text-[var(--wiki-text)]">
                      administracao
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOverviewAddrDraft('/administracao');
                      setOverviewEditingAddr(true);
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

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--wiki-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={overviewSearch}
                  onChange={(e) => setOverviewSearch(e.target.value)}
                  placeholder="Filtrar módulos..."
                  aria-label="Filtrar módulos administrativos"
                  className="w-40 border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] pl-8 pr-2.5 py-1 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                />
              </div>

              <div className="flex border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)]">
                <button
                  type="button"
                  onClick={() => setOverviewLayout('details')}
                  title="Lista com detalhes"
                  aria-label="Visualização em detalhes"
                  className={`p-1.5 cursor-pointer ${
                    overviewLayout === 'details'
                      ? 'bg-[var(--wiki-accent-btn)] text-white'
                      : 'text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)]'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setOverviewLayout('icons')}
                  title="Ícones grandes"
                  aria-label="Visualização em ícones"
                  className={`p-1.5 border-l border-[var(--wiki-border-strong)] cursor-pointer ${
                    overviewLayout === 'icons'
                      ? 'bg-[var(--wiki-accent-btn)] text-white'
                      : 'text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)_360px] min-h-[420px]">
            {/* Left Unified Root Tree */}
            <aside className="border-b lg:border-b-0 lg:border-r border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-2.5 text-xs space-y-0.5 overflow-y-auto max-h-[560px]">
              <button
                type="button"
                onClick={() => unified.openRootDirectory()}
                className="w-full flex items-center gap-1.5 px-2 py-1 text-left text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer font-semibold"
              >
                <FolderOpen className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0" />
                <span className="truncate">Raiz (Navegação)</span>
              </button>
              <div className="pl-2.5 space-y-0.5 border-l border-[var(--wiki-border)] ml-2">
                {unified.rootItems.map((item) => {
                  if (item.id !== 'admin') {
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => unified.navigateUnifiedPath(item.path)}
                        className="w-full flex items-center justify-between gap-1.5 px-2 py-1 text-left text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          {item.kind === 'shortcut' ? (
                            <Zap className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0" />
                          ) : (
                            <Folder className="w-3.5 h-3.5 text-[var(--wiki-text-muted)] shrink-0" />
                          )}
                          <span className="truncate font-mono">{item.name}</span>
                        </span>
                        <ExternalLink className="w-2.5 h-2.5 opacity-45 shrink-0" />
                      </button>
                    );
                  }
                  return (
                    <div key={item.id} className="space-y-0.5">
                      <div className="w-full flex items-center gap-1.5 px-2 py-1 bg-[var(--wiki-accent-btn)] text-white font-medium">
                        <FolderOpen className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate font-mono">{item.name}</span>
                      </div>
                      <div className="pl-2.5 space-y-0.5 border-l border-[var(--wiki-border)] ml-2">
                        {unified.adminFolders.map((mod) => (
                          <button
                            key={mod.id}
                            type="button"
                            onClick={() => selectTab(mod.id)}
                            className="w-full flex items-center gap-1.5 px-2 py-1 text-left text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer"
                          >
                            <Folder className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0" />
                            <span className="truncate font-mono">{mod.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </aside>

            {/* Center Module Folder List */}
            <div className="border-b lg:border-b-0 lg:border-r border-[var(--wiki-border)] bg-[var(--wiki-surface)] overflow-auto max-h-[560px]">
              {overviewFolders.length === 0 ? (
                <div className="p-8 text-center text-sm text-[var(--wiki-text-muted)]">
                  Nenhum módulo encontrado para "{overviewSearch}".
                </div>
              ) : overviewLayout === 'details' ? (
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border-strong)] z-10">
                    <tr className="text-[var(--wiki-text-muted)] font-semibold">
                      <th className="py-2 px-3">Nome</th>
                      <th className="py-2 px-3 whitespace-nowrap">Tipo</th>
                      <th className="py-2 px-3 whitespace-nowrap">Caminho</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--wiki-border)]">
                    {overviewFolders.map((mod) => {
                      const isSel = selectedOverviewFolder?.id === mod.id;
                      return (
                        <tr
                          key={mod.id}
                          onClick={() => setOverviewSelectedId(mod.id)}
                          onDoubleClick={() => selectTab(mod.id)}
                          className={`cursor-pointer select-none ${
                            isSel
                              ? 'bg-[var(--wiki-accent-btn)] text-white'
                              : 'hover:bg-[var(--wiki-surface-alt)] text-[var(--wiki-text)]'
                          }`}
                        >
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2 min-w-0">
                              <Folder
                                className={`w-4 h-4 shrink-0 ${
                                  isSel ? 'text-white' : 'text-[var(--wiki-accent)]'
                                }`}
                              />
                              <div className="min-w-0">
                                <div className="font-mono font-medium truncate">
                                  {mod.name}
                                </div>
                                <div
                                  className={`text-[11px] truncate ${
                                    isSel
                                      ? 'text-white/85'
                                      : 'text-[var(--wiki-text-muted)]'
                                  }`}
                                >
                                  {mod.label} — {mod.description}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td
                            className={`py-2.5 px-3 whitespace-nowrap ${
                              isSel ? 'text-white/90' : 'text-[var(--wiki-text-muted)]'
                            }`}
                          >
                            Pasta administrativa
                          </td>
                          <td
                            className={`py-2.5 px-3 font-mono whitespace-nowrap ${
                              isSel ? 'text-white' : 'text-[var(--wiki-text-muted)]'
                            }`}
                          >
                            {mod.path}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <div className="p-3 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {overviewFolders.map((mod) => {
                    const isSel = selectedOverviewFolder?.id === mod.id;
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => setOverviewSelectedId(mod.id)}
                        onDoubleClick={() => selectTab(mod.id)}
                        className={`flex flex-col items-center text-center p-3 border transition-colors cursor-pointer select-none ${
                          isSel
                            ? 'bg-[var(--wiki-accent-btn)] text-white border-[var(--wiki-accent)]'
                            : 'bg-[var(--wiki-surface)] text-[var(--wiki-text)] border-[var(--wiki-border)] hover:bg-[var(--wiki-surface-alt)]'
                        }`}
                      >
                        <Folder
                          className={`w-8 h-8 mb-1.5 ${
                            isSel ? 'text-white' : 'text-[var(--wiki-accent)]'
                          }`}
                        />
                        <span className="font-mono text-xs font-medium break-all line-clamp-1">
                          {mod.name}
                        </span>
                        <span
                          className={`text-[10px] mt-0.5 line-clamp-1 ${
                            isSel ? 'text-white/85' : 'text-[var(--wiki-text-muted)]'
                          }`}
                        >
                          {mod.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Inspector */}
            <aside className="bg-[var(--wiki-surface-alt)] p-4 text-xs flex flex-col justify-between gap-4">
              {selectedOverviewFolder ? (
                <div className="space-y-3.5">
                  <div className="flex items-start gap-2.5 border-b border-[var(--wiki-border)] pb-2.5">
                    <Folder className="w-5 h-5 text-[var(--wiki-accent)] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="font-mono font-semibold text-sm text-[var(--wiki-text)]">
                        {selectedOverviewFolder.name}
                      </div>
                      <div className="text-[11px] text-[var(--wiki-text-muted)]">
                        {selectedOverviewFolder.label}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--wiki-text)] leading-relaxed">
                    {selectedOverviewFolder.description}
                  </p>
                  <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-2.5 space-y-1.5">
                    <div className="flex justify-between gap-2">
                      <span className="text-[var(--wiki-text-muted)]">Caminho:</span>
                      <span className="font-mono text-[var(--wiki-text)]">
                        {selectedOverviewFolder.path}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[var(--wiki-text-muted)]">Tipo:</span>
                      <span className="text-[var(--wiki-text)]">Pasta administrativa</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectTab(selectedOverviewFolder.id)}
                    className="w-full px-3 py-2 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] transition-colors cursor-pointer"
                  >
                    Abrir {selectedOverviewFolder.label}
                  </button>
                </div>
              ) : (
                <p className="text-[var(--wiki-text-muted)]">
                  Selecione um módulo administrativo.
                </p>
              )}

              <div className="border-t border-[var(--wiki-border)] pt-2 text-[11px] text-[var(--wiki-text-muted)] flex justify-between">
                <span>Diretório:</span>
                <span className="font-mono text-[var(--wiki-text)]">/administracao</span>
              </div>
            </aside>
          </div>
        </div>
      ) : activeTab === 'extensions' ? (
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
            selectTab('extensions');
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
        <WikiAdminGeneralBrowser
          user={user}
          userRole={userRole}
          pages={pages}
          roles={roles}
          rolesLoading={rolesLoading}
          blocksByUid={blocksByUid}
          activeBlocksCount={activeBlocks.length}
          siteSubtitle={siteSubtitle}
          welcomeNotice={welcomeNotice}
          restrictEditsToStaff={restrictEditsToStaff}
          savingConfig={savingConfig}
          configSaved={configSaved}
          updatingRoleUid={updatingRoleUid}
          unblockingUid={unblockingUid}
          lockingSlug={lockingSlug}
          confirmDeleteSlug={confirmDeleteSlug}
          deletingSlug={deletingSlug}
          decisionTarget={decisionTarget}
          decisionTopic={decisionTopic}
          decisionBody={decisionBody}
          publishingDecision={publishingDecision}
          blockTarget={blockTarget}
          blockPreset={blockPreset}
          customAmount={customAmount}
          customUnit={customUnit}
          blockReason={blockReason}
          applyingBlock={applyingBlock}
          speedyTarget={speedyTarget}
          speedyRule={speedyRule}
          speedyReason={speedyReason}
          applyingSpeedy={applyingSpeedy}
          onChangeSiteSubtitle={setSiteSubtitle}
          onChangeWelcomeNotice={setWelcomeNotice}
          onChangeRestrictEditsToStaff={setRestrictEditsToStaff}
          onSaveConfig={(e) => void handleSaveConfig(e)}
          onRoleChange={(r, nextRole) => void handleRoleChange(r, nextRole)}
          onOpenUserTalk={(uid) => {
            setSelectedTalkUid(uid);
            selectTab('user-talks');
            setAdminStatus(null);
          }}
          onOpenDecisionForm={(target) => {
            setDecisionTarget(target);
            setDecisionTopic('');
            setDecisionBody('');
          }}
          onChangeDecisionTopic={setDecisionTopic}
          onChangeDecisionBody={setDecisionBody}
          onPublishDecision={(e) => void handlePublishDecision(e)}
          onOpenBlockForm={(target, activeReason) => {
            setBlockTarget(target);
            setBlockPreset('24h');
            setBlockReason(activeReason);
          }}
          onChangeBlockPreset={setBlockPreset}
          onChangeCustomAmount={setCustomAmount}
          onChangeCustomUnit={setCustomUnit}
          onChangeBlockReason={setBlockReason}
          onApplyBlock={(e) => void handleApplyBlock(e)}
          onUnblockUser={(r) => void handleUnblockUser(r)}
          onNavigateSlug={(slug) => onNavigateSlug(slug)}
          onToggleLock={(p) => void handleToggleLock(p)}
          onOpenSpeedyForm={(target) => {
            setSpeedyTarget(target);
            setSpeedyRule('ER-1');
            setSpeedyReason('');
          }}
          onChangeSpeedyRule={setSpeedyRule}
          onChangeSpeedyReason={setSpeedyReason}
          onApplySpeedyDeletion={(e) => void handleApplySpeedyDeletion(e)}
          onSetConfirmDeleteSlug={setConfirmDeleteSlug}
          onDeletePage={(p) => void handleDeletePage(p)}
        />
      )}
    </div>
  );
}
