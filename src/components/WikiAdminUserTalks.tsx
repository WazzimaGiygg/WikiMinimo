import type { User } from 'firebase/auth';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BLUEPRINT_LIMITS } from '../lib/firebase';
import { getLocaleForLang } from '../lib/i18n';
import {
  CHRONUS_DENIED_MESSAGE,
  sanitizeRestrictedLinksInText,
} from '../lib/wikimediaNetwork';
import {
  deleteUserTalkMessage,
  fetchAllUsersTalkOverview,
  postUserTalkMessage,
  publishStaffDecision,
  subscribeToUserTalkMessages,
} from '../lib/wikiService';
import type {
  AccountCheckRecord,
  AdminUserTalkEntry,
  TalkMessage,
  UserBlockRecord,
  WikiPage,
  WikiRoleName,
  WikiRoleRecord,
} from '../types/wiki';
import { WikiRenderer } from './WikiRenderer';

interface WikiAdminUserTalksProps {
  user: User;
  userRole: WikiRoleName;
  roles: WikiRoleRecord[];
  activeBlocks: UserBlockRecord[];
  accountChecks: AccountCheckRecord[];
  pages: WikiPage[];
  pagesBySlug: Map<string, WikiPage>;
  activeLang: string;
  categoriesEnabled: boolean;
  templatesEnabled: boolean;
  canCreateMissingPages: boolean;
  isBlocked?: boolean;
  initialSelectedUid?: string | null;
  onNavigateSlug: (slug: string, sectionId?: string) => void;
  onCreateMissingPage: (title: string) => void;
  onOpenDiff?: (slug: string, fromVersion: number, toVersion: number) => void;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}

interface DirectoryUser {
  uid: string;
  displayName: string;
  role: WikiRoleName;
}

const ROLE_LABELS: Record<WikiRoleName, string> = {
  editor: 'Editor',
  burocrata: 'Burocrata',
  administrador: 'Administrador',
};

function formatDateTime(
  ts: TalkMessage['createdAt'],
  locale: string
): string {
  if (!ts) return '—';
  try {
    return ts.toDate().toLocaleString(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return '—';
  }
}

export function WikiAdminUserTalks({
  user,
  userRole,
  roles,
  activeBlocks,
  accountChecks,
  pages,
  pagesBySlug,
  activeLang,
  categoriesEnabled,
  templatesEnabled,
  canCreateMissingPages,
  isBlocked = false,
  initialSelectedUid = null,
  onNavigateSlug,
  onCreateMissingPage,
  onOpenDiff,
  onNotify,
  onError,
}: WikiAdminUserTalksProps) {
  const [subView, setSubView] = useState<'individual' | 'overview'>(
    initialSelectedUid ? 'individual' : 'overview'
  );
  const [selectedUid, setSelectedUid] = useState<string | null>(
    initialSelectedUid
  );
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | WikiRoleName>('all');

  const [messages, setMessages] = useState<TalkMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);

  const [overviewEntries, setOverviewEntries] = useState<AdminUserTalkEntry[]>(
    []
  );
  const [overviewCounts, setOverviewCounts] = useState<Record<string, number>>(
    {}
  );
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewLoaded, setOverviewLoaded] = useState(false);
  const [overviewQuery, setOverviewQuery] = useState('');
  const [overviewTypeFilter, setOverviewTypeFilter] = useState<
    'all' | 'comment' | 'decision'
  >('all');

  const [composeMode, setComposeMode] = useState<'comment' | 'decision'>(
    'comment'
  );
  const [topicDraft, setTopicDraft] = useState('');
  const [bodyDraft, setBodyDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);

  const locale = getLocaleForLang(activeLang);

  const directoryUsers = useMemo<DirectoryUser[]>(() => {
    const map = new Map<string, DirectoryUser>();
    for (const r of roles) {
      map.set(r.uid, {
        uid: r.uid,
        displayName: r.displayName,
        role: r.role,
      });
    }
    for (const c of accountChecks) {
      if (!map.has(c.uid)) {
        map.set(c.uid, {
          uid: c.uid,
          displayName: c.displayName,
          role: 'editor',
        });
      }
    }
    for (const p of pages) {
      if (p.authorId && !map.has(p.authorId)) {
        map.set(p.authorId, {
          uid: p.authorId,
          displayName: p.authorName || 'Colaborador',
          role: 'editor',
        });
      }
      if (p.lastEditorId && !map.has(p.lastEditorId)) {
        map.set(p.lastEditorId, {
          uid: p.lastEditorId,
          displayName: p.lastEditorName || 'Colaborador',
          role: 'editor',
        });
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.displayName.localeCompare(b.displayName, 'pt-BR')
    );
  }, [roles, accountChecks, pages]);

  const blocksByUid = useMemo(() => {
    const map = new Map<string, UserBlockRecord>();
    for (const b of activeBlocks) {
      map.set(b.uid, b);
    }
    return map;
  }, [activeBlocks]);

  useEffect(() => {
    if (initialSelectedUid) {
      setSelectedUid(initialSelectedUid);
      setSubView('individual');
    }
  }, [initialSelectedUid]);

  useEffect(() => {
    if (!selectedUid && directoryUsers.length > 0) {
      setSelectedUid(directoryUsers[0].uid);
    }
  }, [selectedUid, directoryUsers]);

  const selectedUser = useMemo(
    () => directoryUsers.find((u) => u.uid === selectedUid) ?? null,
    [directoryUsers, selectedUid]
  );

  const filteredDirectory = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return directoryUsers.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q) ||
        ROLE_LABELS[u.role].toLowerCase().includes(q)
      );
    });
  }, [directoryUsers, userSearch, roleFilter]);

  useEffect(() => {
    if (subView !== 'individual' || !selectedUid) {
      return;
    }
    setMessagesLoading(true);
    const unsubscribe = subscribeToUserTalkMessages(
      selectedUid,
      (items) => {
        setMessages(items);
        setMessagesLoading(false);
      },
      (err) => {
        onError(err.message);
        setMessagesLoading(false);
      }
    );
    return () => unsubscribe();
  }, [subView, selectedUid, onError]);

  const loadOverview = useCallback(async () => {
    if (directoryUsers.length === 0) {
      setOverviewEntries([]);
      setOverviewCounts({});
      setOverviewLoaded(true);
      return;
    }
    setOverviewLoading(true);
    onError('');
    try {
      const result = await fetchAllUsersTalkOverview(directoryUsers);
      setOverviewEntries(result.entries);
      setOverviewCounts(result.countByUser);
      setOverviewLoaded(true);
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar o panorama das discussões.'
      );
    } finally {
      setOverviewLoading(false);
    }
  }, [directoryUsers, onError]);

  useEffect(() => {
    if (subView === 'overview' && !overviewLoaded && directoryUsers.length > 0) {
      void loadOverview();
    }
  }, [subView, overviewLoaded, directoryUsers.length, loadOverview]);

  const filteredOverview = useMemo(() => {
    const q = overviewQuery.trim().toLowerCase();
    return overviewEntries.filter((entry) => {
      const entryType = entry.messageType === 'decision' ? 'decision' : 'comment';
      if (overviewTypeFilter !== 'all' && entryType !== overviewTypeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.targetUserName.toLowerCase().includes(q) ||
        entry.authorName.toLowerCase().includes(q) ||
        entry.topic.toLowerCase().includes(q) ||
        entry.body.toLowerCase().includes(q)
      );
    });
  }, [overviewEntries, overviewQuery, overviewTypeFilter]);

  const overviewStats = useMemo(() => {
    const usersWithMessages = Object.values(overviewCounts).filter(
      (count) => count > 0
    ).length;
    const decisions = overviewEntries.filter(
      (e) => e.messageType === 'decision'
    ).length;
    const comments = overviewEntries.length - decisions;
    return {
      usersChecked: Math.min(directoryUsers.length, 60),
      usersWithMessages,
      totalMessages: overviewEntries.length,
      decisions,
      comments,
    };
  }, [directoryUsers.length, overviewCounts, overviewEntries]);

  const restrictedLinkCount = useMemo(
    () =>
      composeMode === 'comment'
        ? sanitizeRestrictedLinksInText(topicDraft).foundCount +
          sanitizeRestrictedLinksInText(bodyDraft).foundCount
        : 0,
    [composeMode, topicDraft, bodyDraft]
  );

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    onError('');
    if (!topicDraft.trim() || !bodyDraft.trim()) {
      onError('Preencha o assunto e o texto antes de publicar.');
      return;
    }

    setSubmitting(true);
    try {
      if (composeMode === 'decision') {
        await publishStaffDecision(
          user,
          userRole,
          selectedUser.uid,
          topicDraft,
          bodyDraft
        );
        onNotify(
          `Decisão oficial publicada permanentemente na discussão de ${selectedUser.displayName}.`
        );
      } else {
        const { sanitized: safeTopic } = sanitizeRestrictedLinksInText(topicDraft);
        const { sanitized: safeBody } = sanitizeRestrictedLinksInText(bodyDraft);
        let citedNames: string[] = [];
        await postUserTalkMessage(user, selectedUser.uid, safeTopic, safeBody, {
          userDirectory: directoryUsers.map((u) => ({
            uid: u.uid,
            displayName: u.displayName,
            role: u.role,
          })),
          onUsersCited: (names) => {
            citedNames = names;
          },
        });
        const citeNote =
          citedNames.length > 0
            ? ` Usuários notificados via citação: ${citedNames.join(', ')}.`
            : '';
        onNotify(
          `Mensagem publicada na página de discussão de ${selectedUser.displayName}.${citeNote}`
        );
      }
      setTopicDraft('');
      setBodyDraft('');
      setOverviewLoaded(false);
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Não foi possível publicar na página de discussão.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMessage = async (
    targetUserId: string,
    messageId: string
  ) => {
    const key = `${targetUserId}:${messageId}`;
    setDeletingKey(key);
    onError('');
    try {
      await deleteUserTalkMessage(targetUserId, messageId);
      setOverviewEntries((prev) =>
        prev.filter(
          (item) => !(item.targetUserId === targetUserId && item.id === messageId)
        )
      );
      setOverviewCounts((prev) => ({
        ...prev,
        [targetUserId]: Math.max(0, (prev[targetUserId] ?? 1) - 1),
      }));
      onNotify('Mensagem removida da página de discussão.');
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Não foi possível remover a mensagem.'
      );
    } finally {
      setDeletingKey(null);
    }
  };

  const openIndividualDiscussion = (targetUid: string) => {
    setSelectedUid(targetUid);
    setSubView('individual');
    onError('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--wiki-border)] pb-3">
        <div>
          <h2 className="font-serif text-[1.45rem] font-normal text-[var(--wiki-text)]">
            Discussões dos usuários
          </h2>
          <p className="text-xs text-[var(--wiki-text-muted)] mt-1">
            Visualize e acompanhe as páginas de discussão de todos os colaboradores, publique orientações ou decisões administrativas e modere comentários.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubView('overview')}
            className={`px-3.5 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
              subView === 'overview'
                ? 'border-[var(--wiki-accent)] bg-[var(--wiki-accent-btn)] text-white'
                : 'border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-alt)]'
            }`}
          >
            Visão geral (todos)
          </button>
          <button
            type="button"
            onClick={() => setSubView('individual')}
            className={`px-3.5 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
              subView === 'individual'
                ? 'border-[var(--wiki-accent)] bg-[var(--wiki-accent-btn)] text-white'
                : 'border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-alt)]'
            }`}
          >
            Por usuário
          </button>
        </div>
      </div>

      {subView === 'overview' ? (
        <div className="space-y-6">
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4">
              <p className="text-xs text-[var(--wiki-text-muted)]">
                Usuários verificados
              </p>
              <p className="font-serif text-2xl text-[var(--wiki-text)] mt-1 tabular-nums">
                {overviewStats.usersChecked}
              </p>
            </div>
            <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4">
              <p className="text-xs text-[var(--wiki-text-muted)]">
                Com discussões ativas
              </p>
              <p className="font-serif text-2xl text-[var(--wiki-text)] mt-1 tabular-nums">
                {overviewStats.usersWithMessages}
              </p>
            </div>
            <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4">
              <p className="text-xs text-[var(--wiki-text-muted)]">
                Comentários
              </p>
              <p className="font-serif text-2xl text-[var(--wiki-text)] mt-1 tabular-nums">
                {overviewStats.comments}
              </p>
            </div>
            <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4">
              <p className="text-xs text-[var(--wiki-text-muted)]">
                Decisões permanentes
              </p>
              <p className="font-serif text-2xl text-[var(--wiki-text)] mt-1 tabular-nums">
                {overviewStats.decisions}
              </p>
            </div>
          </section>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="search"
              value={overviewQuery}
              onChange={(e) => setOverviewQuery(e.target.value)}
              placeholder="Filtrar por usuário, autor, assunto ou texto..."
              aria-label="Filtrar discussões"
              className="flex-1 min-w-[220px] border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3.5 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] focus:ring-1 focus:ring-[var(--wiki-accent)]"
            />
            <select
              value={overviewTypeFilter}
              onChange={(e) =>
                setOverviewTypeFilter(
                  e.target.value as 'all' | 'comment' | 'decision'
                )
              }
              aria-label="Filtrar por tipo de mensagem"
              className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
            >
              <option value="all">Todos os registros</option>
              <option value="comment">Apenas comentários</option>
              <option value="decision">Apenas decisões oficiais</option>
            </select>
            <button
              type="button"
              disabled={overviewLoading}
              onClick={() => void loadOverview()}
              className="px-3.5 py-2 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-alt)] disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              {overviewLoading ? 'Carregando...' : 'Atualizar panorama'}
            </button>
          </div>

          {overviewLoading && !overviewLoaded ? (
            <p className="text-sm text-[var(--wiki-text-muted)]">
              Carregando páginas de discussão dos usuários...
            </p>
          ) : filteredOverview.length === 0 ? (
            <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-5 text-sm text-[var(--wiki-text-muted)]">
              Nenhuma mensagem encontrada nas páginas de discussão com os filtros atuais.
            </div>
          ) : (
            <div className="divide-y divide-[var(--wiki-border)] border border-[var(--wiki-border)] bg-[var(--wiki-surface)]">
              {filteredOverview.map((entry) => {
                const isDecision = entry.messageType === 'decision';
                const delKey = `${entry.targetUserId}:${entry.id}`;
                return (
                  <article
                    key={delKey}
                    className={`p-5 space-y-2.5 ${
                      isDecision ? 'bg-[var(--wiki-surface-alt)]' : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="text-xs text-[var(--wiki-text-muted)] flex flex-wrap items-center gap-2">
                          <span>
                            Discussão de{' '}
                            <strong className="text-[var(--wiki-text)] font-medium">
                              {entry.targetUserName}
                            </strong>{' '}
                            ({ROLE_LABELS[entry.targetUserRole]})
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>Autor: {entry.authorName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {formatDateTime(entry.createdAt, locale)}
                          </span>
                          {isDecision && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[var(--wiki-text)]">
                                Decisão oficial permanente
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="font-serif text-lg font-normal text-[var(--wiki-text)]">
                          {entry.topic}
                        </h3>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            openIndividualDiscussion(entry.targetUserId)
                          }
                          className="text-xs text-[var(--wiki-accent)] hover:underline whitespace-nowrap cursor-pointer"
                        >
                          Abrir discussão do usuário
                        </button>
                        {!isBlocked && !isDecision && (
                          <button
                            type="button"
                            disabled={deletingKey === delKey}
                            onClick={() =>
                              void handleDeleteMessage(
                                entry.targetUserId,
                                entry.id
                              )
                            }
                            className="text-xs text-[var(--wiki-red-link)] hover:underline disabled:opacity-50 whitespace-nowrap cursor-pointer"
                          >
                            {deletingKey === delKey ? 'Removendo...' : 'Remover'}
                          </button>
                        )}
                      </div>
                    </div>

                    <WikiRenderer
                      content={entry.body}
                      pagesBySlug={pagesBySlug}
                      currentLang={activeLang}
                      categoriesEnabled={categoriesEnabled}
                      templatesEnabled={templatesEnabled}
                      canCreateMissingPages={canCreateMissingPages}
                      onNavigateSlug={onNavigateSlug}
                      onCreateMissingPage={onCreateMissingPage}
                      onOpenDiff={onOpenDiff}
                    />
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside className="lg:col-span-4 border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4 space-y-3">
            <div className="space-y-2">
              <label
                htmlFor="admin-talk-user-search"
                className="block text-xs font-semibold text-[var(--wiki-text-muted)]"
              >
                Selecionar colaborador ({filteredDirectory.length})
              </label>
              <input
                id="admin-talk-user-search"
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Buscar nome ou UID..."
                className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-1.5 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
              />
              <select
                value={roleFilter}
                onChange={(e) =>
                  setRoleFilter(e.target.value as 'all' | WikiRoleName)
                }
                aria-label="Filtrar colaboradores por cargo"
                className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-1.5 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
              >
                <option value="all">Todos os cargos</option>
                <option value="editor">Editor</option>
                <option value="burocrata">Burocrata</option>
                <option value="administrador">Administrador</option>
              </select>
            </div>

            {filteredDirectory.length === 0 ? (
              <p className="text-xs text-[var(--wiki-text-muted)] py-2">
                Nenhum colaborador encontrado.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--wiki-border)] border border-[var(--wiki-border)] bg-[var(--wiki-surface)] max-h-[420px] overflow-y-auto">
                {filteredDirectory.map((u) => {
                  const active = u.uid === selectedUser?.uid;
                  const blockInfo = blocksByUid.get(u.uid);
                  const knownCount = overviewCounts[u.uid];
                  return (
                    <li key={u.uid}>
                      <button
                        type="button"
                        onClick={() => openIndividualDiscussion(u.uid)}
                        className={`w-full text-left px-3 py-2.5 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--wiki-surface-alt)] border-l-2 border-l-[var(--wiki-accent)]'
                            : 'hover:bg-[var(--wiki-surface-alt)]'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-sm font-medium text-[var(--wiki-text)] truncate">
                            {u.displayName}
                            {u.uid === user.uid ? ' (você)' : ''}
                          </span>
                          {knownCount !== undefined && (
                            <span className="text-[11px] text-[var(--wiki-text-muted)] tabular-nums shrink-0">
                              {knownCount}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--wiki-text-muted)] mt-0.5">
                          <span>
                            {ROLE_LABELS[u.role]}
                            {blockInfo ? ' · Bloqueado' : ''}
                          </span>
                          <span className="font-mono">{u.uid.slice(0, 8)}…</span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>

          <div className="lg:col-span-8 space-y-6">
            {!selectedUser ? (
              <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-5 text-sm text-[var(--wiki-text-muted)]">
                Selecione um colaborador para visualizar a página de discussão.
              </div>
            ) : (
              <>
                <div className="border-b border-[var(--wiki-border)] pb-2 flex flex-wrap items-baseline justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-[1.4rem] font-normal text-[var(--wiki-text)]">
                      Usuário Discussão: {selectedUser.displayName}
                    </h3>
                    <p className="text-xs text-[var(--wiki-text-muted)] mt-0.5 tabular-nums">
                      {ROLE_LABELS[selectedUser.role]} · UID:{' '}
                      <span className="font-mono">{selectedUser.uid}</span>
                      {blocksByUid.get(selectedUser.uid)
                        ? ` · Bloqueado (${blocksByUid.get(selectedUser.uid)?.durationLabel})`
                        : ''}
                    </p>
                  </div>
                  <span className="text-xs text-[var(--wiki-text-muted)] tabular-nums">
                    {messages.length}{' '}
                    {messages.length === 1 ? 'registro' : 'registros'}
                  </span>
                </div>

                {messagesLoading ? (
                  <p className="text-sm text-[var(--wiki-text-muted)]">
                    Carregando página de discussão...
                  </p>
                ) : messages.length === 0 ? (
                  <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-5 text-sm text-[var(--wiki-text-muted)]">
                    Ainda não há mensagens na página de discussão deste usuário.
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--wiki-border)] border-t border-b border-[var(--wiki-border)]">
                    {messages.map((m) => {
                      const isDecision = m.messageType === 'decision';
                      const delKey = `${selectedUser.uid}:${m.id}`;
                      return (
                        <article
                          key={m.id}
                          className={`py-4 space-y-2 ${
                            isDecision
                              ? 'bg-[var(--wiki-surface-alt)] px-4 -mx-4'
                              : ''
                          }`}
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-3">
                            <h4 className="font-serif text-lg font-normal text-[var(--wiki-text)]">
                              {m.topic}
                            </h4>
                            {!isBlocked && !isDecision && (
                              <button
                                type="button"
                                disabled={deletingKey === delKey}
                                onClick={() =>
                                  void handleDeleteMessage(
                                    selectedUser.uid,
                                    m.id
                                  )
                                }
                                className="text-xs text-[var(--wiki-red-link)] hover:underline disabled:opacity-50 whitespace-nowrap cursor-pointer"
                              >
                                {deletingKey === delKey
                                  ? 'Removendo...'
                                  : 'Remover mensagem'}
                              </button>
                            )}
                          </div>
                          <div className="text-xs text-[var(--wiki-text-muted)] tabular-nums flex flex-wrap items-center gap-2">
                            {isDecision && (
                              <>
                                <span className="font-semibold text-[var(--wiki-text)]">
                                  Decisão oficial
                                </span>
                                <span aria-hidden="true">·</span>
                              </>
                            )}
                            <span>{m.authorName}</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatDateTime(m.createdAt, locale)}</span>
                            {isDecision && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>Registro permanente</span>
                              </>
                            )}
                          </div>
                          <WikiRenderer
                            content={m.body}
                            pagesBySlug={pagesBySlug}
                            currentLang={activeLang}
                            categoriesEnabled={categoriesEnabled}
                            templatesEnabled={templatesEnabled}
                            canCreateMissingPages={canCreateMissingPages}
                            onNavigateSlug={onNavigateSlug}
                            onCreateMissingPage={onCreateMissingPage}
                            onOpenDiff={onOpenDiff}
                          />
                        </article>
                      );
                    })}
                  </div>
                )}

                <section className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h4 className="font-serif text-lg font-normal text-[var(--wiki-text)]">
                      Publicar na discussão de {selectedUser.displayName}
                    </h4>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setComposeMode('comment')}
                        className={`px-3 py-1 text-xs border transition-colors cursor-pointer ${
                          composeMode === 'comment'
                            ? 'border-[var(--wiki-accent)] bg-[var(--wiki-accent-btn)] text-white font-medium'
                            : 'border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)]'
                        }`}
                      >
                        Comentário
                      </button>
                      <button
                        type="button"
                        onClick={() => setComposeMode('decision')}
                        className={`px-3 py-1 text-xs border transition-colors cursor-pointer ${
                          composeMode === 'decision'
                            ? 'border-[var(--wiki-accent)] bg-[var(--wiki-accent-btn)] text-white font-medium'
                            : 'border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)]'
                        }`}
                      >
                        Decisão permanente
                      </button>
                    </div>
                  </div>

                  {isBlocked ? (
                    <p className="text-sm text-[var(--wiki-alert-text)]">
                      Sua conta está bloqueada temporariamente e não pode publicar mensagens.
                    </p>
                  ) : (
                    <form
                      onSubmit={(e) => void handlePublish(e)}
                      className="space-y-3"
                    >
                      {restrictedLinkCount > 0 && (
                        <div
                          role="alert"
                          className="border border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] text-[var(--wiki-alert-text)] px-3.5 py-2 text-xs font-mono"
                        >
                          {CHRONUS_DENIED_MESSAGE}
                        </div>
                      )}
                      <input
                        type="text"
                        value={topicDraft}
                        maxLength={BLUEPRINT_LIMITS.TALK_TOPIC_MAX}
                        onChange={(e) => setTopicDraft(e.target.value)}
                        placeholder={
                          composeMode === 'decision'
                            ? 'Título da decisão administrativa...'
                            : 'Assunto da mensagem...'
                        }
                        className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3.5 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] focus:ring-1 focus:ring-[var(--wiki-accent)]"
                      />
                      <textarea
                        value={bodyDraft}
                        maxLength={BLUEPRINT_LIMITS.TALK_BODY_MAX}
                        onChange={(e) => setBodyDraft(e.target.value)}
                        rows={4}
                        placeholder={
                          composeMode === 'decision'
                            ? 'Descreva a decisão administrativa (não poderá ser removida)...'
                            : 'Escreva uma mensagem ou orientação usando sintaxe Wiki...'
                        }
                        className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] p-3.5 font-mono text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] focus:ring-1 focus:ring-[var(--wiki-accent)]"
                      />
                      <button
                        type="submit"
                        disabled={submitting}
                        className="px-4 py-2 text-sm font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {submitting
                          ? 'Publicando...'
                          : composeMode === 'decision'
                            ? 'Publicar decisão permanente'
                            : 'Publicar mensagem'}
                      </button>
                    </form>
                  )}
                </section>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
