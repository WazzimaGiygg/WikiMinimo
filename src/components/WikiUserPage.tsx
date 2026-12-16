import type { User } from 'firebase/auth';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BLUEPRINT_LIMITS } from '../lib/firebase';
import { getLocaleForLang, type TranslationMessages } from '../lib/i18n';
import {
  CHRONUS_DENIED_MESSAGE,
  sanitizeRestrictedLinksInText,
} from '../lib/wikimediaNetwork';
import {
  deletePersonalAccountData,
  deleteUserTalkMessage,
  postUserTalkMessage,
  subscribeToUserAccount,
  subscribeToUserEdits,
  subscribeToUserTalkMessages,
  updateUserBio,
} from '../lib/wikiService';
import type { LegalTab } from './WikiLegalSection';
import type {
  TalkMessage,
  UserAccount,
  UserEditRecord,
  WikiPage,
  WikiRoleName,
  WikiUserDirectoryEntry,
} from '../types/wiki';
import { WikiRenderer } from './WikiRenderer';

export type UserTab = 'profile' | 'talk' | 'edits' | 'privacy';

interface WikiUserPageProps {
  user: User;
  userRole: WikiRoleName;
  isBlocked?: boolean;
  onlyPrivacyMode?: boolean;
  requestedTab?: UserTab;
  categoriesEnabled?: boolean;
  templatesEnabled?: boolean;
  canCreateMissingPages?: boolean;
  activeLang: string;
  msg: TranslationMessages;
  pages: WikiPage[];
  pagesBySlug: Map<string, WikiPage>;
  userDirectory?: WikiUserDirectoryEntry[];
  onNavigateSlug: (slug: string, sectionId?: string) => void;
  onCreateMissingPage: (title: string) => void;
  onOpenAdmin: () => void;
  onOpenLegal?: (tab: LegalTab) => void;
  buildDiffHref?: (slug: string, fromVersion: number, toVersion: number) => string;
  onOpenDiff?: (slug: string, fromVersion: number, toVersion: number) => void;
  onMentionClick?: (userName: string) => void;
}

function formatDate(
  ts: UserAccount['createdAt'] | WikiPage['updatedAt'],
  locale: string
): string {
  if (!ts) return '—';
  try {
    return ts.toDate().toLocaleDateString(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

function formatDateTime(
  ts: UserEditRecord['createdAt'] | TalkMessage['createdAt'],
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

export function WikiUserPage({
  user,
  userRole,
  isBlocked = false,
  onlyPrivacyMode = false,
  requestedTab,
  categoriesEnabled = true,
  templatesEnabled = true,
  canCreateMissingPages = true,
  activeLang,
  msg,
  pages,
  pagesBySlug,
  userDirectory = [],
  onNavigateSlug,
  onCreateMissingPage,
  onOpenAdmin,
  onOpenLegal,
  buildDiffHref,
  onOpenDiff,
  onMentionClick,
}: WikiUserPageProps) {
  const [activeTab, setActiveTab] = useState<UserTab>(
    onlyPrivacyMode ? 'privacy' : (requestedTab ?? 'profile')
  );
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [userEdits, setUserEdits] = useState<UserEditRecord[]>([]);
  const [editsLoaded, setEditsLoaded] = useState(false);

  const [talkMessages, setTalkMessages] = useState<TalkMessage[]>([]);
  const [talkLoaded, setTalkLoaded] = useState(false);
  const [talkTopic, setTalkTopic] = useState('');
  const [talkBody, setTalkBody] = useState('');
  const [postingTalk, setPostingTalk] = useState(false);
  const [talkError, setTalkError] = useState<string | null>(null);
  const [talkNotice, setTalkNotice] = useState<string | null>(null);
  const [deletingTalkId, setDeletingTalkId] = useState<string | null>(null);
  const [showMentionPicker, setShowMentionPicker] = useState(false);
  const [mentionSearch, setMentionSearch] = useState('');
  const talkBodyRef = useRef<HTMLTextAreaElement | null>(null);

  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState('');
  const [savingBio, setSavingBio] = useState(false);
  const [bioSavedNotice, setBioSavedNotice] = useState(false);
  const [confirmingEraseAccount, setConfirmingEraseAccount] = useState(false);
  const [erasingAccount, setErasingAccount] = useState(false);
  const [eraseError, setEraseError] = useState<string | null>(null);

  const locale = getLocaleForLang(activeLang);

  useEffect(() => {
    if (onlyPrivacyMode) {
      setActiveTab('privacy');
    } else if (requestedTab) {
      setActiveTab(requestedTab);
    }
  }, [onlyPrivacyMode, requestedTab]);

  useEffect(() => {
    const unsubAcc = subscribeToUserAccount(user.uid, (acc) => {
      setAccount(acc);
      if (!editingBio) {
        setBioDraft(acc?.bio ?? '');
      }
    });
    return () => unsubAcc();
  }, [user.uid, editingBio]);

  useEffect(() => {
    setEditsLoaded(false);
    const unsubEdits = subscribeToUserEdits(user.uid, (items) => {
      setUserEdits(items);
      setEditsLoaded(true);
    });
    return () => unsubEdits();
  }, [user.uid]);

  useEffect(() => {
    setTalkLoaded(false);
    const unsubTalk = subscribeToUserTalkMessages(user.uid, (items) => {
      setTalkMessages(items);
      setTalkLoaded(true);
    });
    return () => unsubTalk();
  }, [user.uid]);

  const roleLabels: Record<WikiRoleName, string> = {
    editor: msg.roleEditor,
    burocrata: msg.roleBureaucrat,
    administrador: msg.roleAdmin,
  };

  const authoredPages = useMemo(
    () => pages.filter((p) => p.authorId === user.uid),
    [pages, user.uid]
  );

  // Combine atomic edit log with any legacy page records authored/edited before edit log existed
  const combinedHistory = useMemo(() => {
    const seenKeys = new Set(
      userEdits.map((e) => `${e.pageId}_v${e.version}`)
    );
    const merged: UserEditRecord[] = [...userEdits];

    for (const p of pages) {
      if (p.authorId === user.uid || p.lastEditorId === user.uid) {
        const key = `${p.slug}_v${p.version}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          merged.push({
            id: key,
            uid: user.uid,
            pageId: p.slug,
            pageTitle: p.title,
            version: p.version,
            summary: p.summary,
            action: p.version === 1 ? 'create' : 'edit',
            language: (p.language ?? 'PT').toUpperCase(),
            createdAt: p.updatedAt,
          });
        }
      }
    }

    merged.sort((a, b) => {
      const tA = a.createdAt ? a.createdAt.toMillis() : 0;
      const tB = b.createdAt ? b.createdAt.toMillis() : 0;
      return tB - tA;
    });
    return merged;
  }, [userEdits, pages, user.uid]);

  const displayName =
    account?.displayName || user.displayName || user.email || 'Colaborador';
  const isStaff = userRole === 'administrador' || userRole === 'burocrata';

  const bioRestrictedCount = useMemo(
    () => sanitizeRestrictedLinksInText(bioDraft).foundCount,
    [bioDraft]
  );

  const talkRestrictedCount = useMemo(
    () =>
      sanitizeRestrictedLinksInText(talkTopic).foundCount +
      sanitizeRestrictedLinksInText(talkBody).foundCount,
    [talkTopic, talkBody]
  );

  const mentionCandidates = useMemo(() => {
    const map = new Map<string, WikiUserDirectoryEntry>();
    for (const entry of userDirectory) {
      if (entry.uid && entry.displayName && entry.uid !== user.uid) {
        map.set(entry.uid, entry);
      }
    }
    for (const p of pages) {
      if (p.authorId && p.authorName && p.authorId !== user.uid && !map.has(p.authorId)) {
        map.set(p.authorId, { uid: p.authorId, displayName: p.authorName });
      }
      if (
        p.lastEditorId &&
        p.lastEditorName &&
        p.lastEditorId !== user.uid &&
        !map.has(p.lastEditorId)
      ) {
        map.set(p.lastEditorId, { uid: p.lastEditorId, displayName: p.lastEditorName });
      }
    }
    const q = mentionSearch.trim().toLowerCase();
    return Array.from(map.values())
      .filter((entry) => !q || entry.displayName.toLowerCase().includes(q))
      .sort((a, b) => a.displayName.localeCompare(b.displayName, locale));
  }, [userDirectory, pages, user.uid, mentionSearch, locale]);

  const insertTalkMention = (targetName: string, syntax: 'at' | 'ping') => {
    const snippet =
      syntax === 'ping'
        ? `{{Ping|${targetName}}}`
        : /\s/.test(targetName)
          ? `@"${targetName}"`
          : `@${targetName}`;
    const el = talkBodyRef.current;
    if (!el) {
      setTalkBody((prev) => (prev ? `${prev} ${snippet}` : snippet));
      setShowMentionPicker(false);
      return;
    }
    const start = el.selectionStart ?? talkBody.length;
    const end = el.selectionEnd ?? talkBody.length;
    const next = `${talkBody.slice(0, start)}${snippet} ${talkBody.slice(end)}`;
    setTalkBody(next);
    setShowMentionPicker(false);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length + 1;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleSaveBio = async (e: React.FormEvent) => {
    e.preventDefault();
    const { sanitized, foundCount } = sanitizeRestrictedLinksInText(bioDraft);
    if (foundCount > 0) {
      setBioDraft(sanitized);
    }
    setSavingBio(true);
    setBioSavedNotice(false);
    try {
      await updateUserBio(user, sanitized);
      setEditingBio(false);
      setBioSavedNotice(true);
    } finally {
      setSavingBio(false);
    }
  };

  const handlePostTalk = async (e: React.FormEvent) => {
    e.preventDefault();
    setTalkError(null);
    setTalkNotice(null);
    if (!talkTopic.trim() || !talkBody.trim()) {
      setTalkError('Preencha o assunto e o texto da mensagem.');
      return;
    }
    const { sanitized: safeTopic } = sanitizeRestrictedLinksInText(talkTopic);
    const { sanitized: safeBody } = sanitizeRestrictedLinksInText(talkBody);
    setPostingTalk(true);
    try {
      let citedNames: string[] = [];
      await postUserTalkMessage(user, user.uid, safeTopic, safeBody, {
        userDirectory,
        onUsersCited: (names) => {
          citedNames = names;
        },
      });
      setTalkTopic('');
      setTalkBody('');
      if (citedNames.length > 0) {
        setTalkNotice(
          `Notificação de citação enviada para: ${citedNames.join(', ')}.`
        );
      }
    } catch (err) {
      setTalkError(
        err instanceof Error ? err.message : 'Erro ao publicar mensagem.'
      );
    } finally {
      setPostingTalk(false);
    }
  };

  const handleDeleteTalk = async (messageId: string) => {
    setDeletingTalkId(messageId);
    try {
      await deleteUserTalkMessage(user.uid, messageId);
    } finally {
      setDeletingTalkId(null);
    }
  };

  const actionLabel = (action: UserEditRecord['action']): string => {
    if (action === 'create') return msg.actionCreate;
    if (action === 'restore') return msg.actionRestore;
    return msg.actionEdit;
  };

  const handleExportPersonalData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      platform: 'MinimoWiki (Ecossistema WazzimaGiygg)',
      complianceFrameworks: [
        'LGPD (Lei nº 13.709/2018)',
        'Marco Civil da Internet (Lei nº 12.965/2014)',
        'EU GDPR (Regulation (EU) 2016/679)',
      ],
      account: {
        uid: user.uid,
        displayName,
        email: account?.email || user.email || '',
        bio: account?.bio ?? '',
        role: userRole,
        createdAt: account?.createdAt ? account.createdAt.toDate().toISOString() : null,
        updatedAt: account?.updatedAt ? account.updatedAt.toDate().toISOString() : null,
      },
      authoredPages: authoredPages.map((p) => ({
        slug: p.slug,
        title: p.title,
        language: p.language ?? 'PT',
        version: p.version,
        createdAt: p.createdAt ? p.createdAt.toDate().toISOString() : null,
        updatedAt: p.updatedAt ? p.updatedAt.toDate().toISOString() : null,
      })),
      editHistory: combinedHistory.map((item) => ({
        pageId: item.pageId,
        pageTitle: item.pageTitle,
        action: item.action,
        version: item.version,
        language: item.language,
        summary: item.summary,
        createdAt: item.createdAt ? item.createdAt.toDate().toISOString() : null,
      })),
      talkMessages: talkMessages.map((m) => ({
        id: m.id,
        authorName: m.authorName,
        topic: m.topic,
        body: m.body,
        messageType: m.messageType ?? 'comment',
        createdAt: m.createdAt ? m.createdAt.toDate().toISOString() : null,
      })),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `minimowiki-dados-pessoais-${user.uid}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleConfirmDeleteAccount = async () => {
    setEraseError(null);
    setErasingAccount(true);
    try {
      await deletePersonalAccountData(user);
    } catch (err) {
      setEraseError(
        err instanceof Error
          ? err.message
          : 'Não foi possível excluir os dados pessoais no momento.'
      );
      setErasingAccount(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <header className="space-y-3">
        <div className="border-b border-[var(--wiki-border-strong)] pb-1.5 flex flex-wrap items-baseline justify-between gap-4">
          <h1 className="font-serif text-[2rem] leading-tight font-normal text-[var(--wiki-text)]">
            {onlyPrivacyMode
              ? msg.userPrivacyHeading
              : activeTab === 'talk'
                ? `${msg.userPrefix} ${msg.userTalkTab}: ${displayName}`
                : `${msg.userPrefix}: ${displayName}`}
          </h1>
          {isStaff && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="px-4 py-2 text-sm font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {msg.wikiAdmin}
            </button>
          )}
        </div>

        <div className="flex items-center gap-6 border-b border-[var(--wiki-border)] text-sm">
          {!onlyPrivacyMode && (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className={`pb-2 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'profile'
                    ? 'border-[var(--wiki-accent)] font-medium text-[var(--wiki-text)]'
                    : 'border-transparent text-[var(--wiki-accent)] hover:border-[var(--wiki-border-strong)]'
                }`}
              >
                {msg.userProfileTab}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('talk')}
                className={`pb-2 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'talk'
                    ? 'border-[var(--wiki-accent)] font-medium text-[var(--wiki-text)]'
                    : 'border-transparent text-[var(--wiki-accent)] hover:border-[var(--wiki-border-strong)]'
                }`}
              >
                {msg.userTalkTab}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('edits')}
                className={`pb-2 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'edits'
                    ? 'border-[var(--wiki-accent)] font-medium text-[var(--wiki-text)]'
                    : 'border-transparent text-[var(--wiki-accent)] hover:border-[var(--wiki-border-strong)]'
                }`}
              >
                {msg.userEditHistoryTab}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('privacy')}
            className={`pb-2 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'privacy'
                ? 'border-[var(--wiki-accent)] font-medium text-[var(--wiki-text)]'
                : 'border-transparent text-[var(--wiki-accent)] hover:border-[var(--wiki-border-strong)]'
            }`}
          >
            {msg.userPrivacyTab}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--wiki-text-muted)] tabular-nums">
          <span>
            {msg.groupLabel}: {roleLabels[userRole]}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {msg.memberSince} {formatDate(account?.createdAt ?? null, locale)}
          </span>
          {!onlyPrivacyMode && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                {authoredPages.length} {msg.pagesCreatedCount}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {combinedHistory.length} {msg.editsRecordedCount}
              </span>
            </>
          )}
        </div>
      </header>

      {onlyPrivacyMode && (
        <div className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] px-4 py-3 text-xs text-[var(--wiki-text-muted)] leading-relaxed">
          A extensão de Página do usuário está desativada no momento (ativa apenas para burocratas). Em conformidade com a LGPD, o Marco Civil da Internet e o RGPD europeu, seus recursos de exportação JSON, exclusão de conta e informações legais permanecem disponíveis.
        </div>
      )}

      {activeTab === 'profile' && (
        <section className="space-y-4">
          <div className="border-b border-[var(--wiki-border)] pb-1 flex items-baseline justify-between gap-4">
            <h2 className="font-serif text-[1.45rem] font-normal text-[var(--wiki-text)]">
              {msg.personalPageHeading}
            </h2>
            {!editingBio && !isBlocked && (
              <button
                type="button"
                onClick={() => {
                  setBioDraft(account?.bio ?? '');
                  setBioSavedNotice(false);
                  setEditingBio(true);
                }}
                className="text-sm text-[var(--wiki-accent)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                {account?.bio ? msg.editBio : msg.createBio}
              </button>
            )}
          </div>

          {bioSavedNotice && (
            <p className="text-xs text-[var(--wiki-success-text)]">{msg.bioSaved}</p>
          )}

          {editingBio ? (
            <form
              onSubmit={(e) => void handleSaveBio(e)}
              className="space-y-3 max-w-3xl"
            >
              {bioRestrictedCount > 0 && (
                <div
                  role="alert"
                  className="border border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] text-[var(--wiki-alert-text)] px-3.5 py-2 text-xs font-mono"
                >
                  {CHRONUS_DENIED_MESSAGE}
                </div>
              )}
              <textarea
                value={bioDraft}
                maxLength={BLUEPRINT_LIMITS.BIO_MAX}
                onChange={(e) => setBioDraft(e.target.value)}
                rows={7}
                placeholder={msg.bioPlaceholder}
                className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] p-3.5 font-mono text-sm leading-relaxed text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] focus:ring-1 focus:ring-[var(--wiki-accent)]"
              />
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={savingBio}
                    className="px-4 py-2 text-sm font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {savingBio ? msg.saving : msg.saveUserPage}
                  </button>
                  <button
                    type="button"
                    disabled={savingBio}
                    onClick={() => setEditingBio(false)}
                    className="px-4 py-2 text-sm font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {msg.cancel}
                  </button>
                </div>
                <span className="text-xs text-[var(--wiki-text-muted)] tabular-nums">
                  {bioDraft.length.toLocaleString(locale)} /{' '}
                  {BLUEPRINT_LIMITS.BIO_MAX.toLocaleString(locale)}
                </span>
              </div>
            </form>
          ) : account?.bio && account.bio.trim() ? (
            <WikiRenderer
              content={account.bio}
              pagesBySlug={pagesBySlug}
              currentLang={activeLang}
              categoriesEnabled={categoriesEnabled}
              templatesEnabled={templatesEnabled}
              canCreateMissingPages={canCreateMissingPages}
              onNavigateSlug={onNavigateSlug}
              onCreateMissingPage={onCreateMissingPage}
            />
          ) : (
            <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-5 max-w-2xl text-sm text-[var(--wiki-text-muted)]">
              {msg.noBioYet}
            </div>
          )}
        </section>
      )}

      {activeTab === 'talk' && (
        <div className="space-y-8">
          <section className="space-y-4">
            <h2 className="font-serif text-[1.45rem] font-normal text-[var(--wiki-text)] border-b border-[var(--wiki-border)] pb-1">
              {msg.userTalkHeading}
            </h2>

            {!talkLoaded ? (
              <p className="text-sm text-[var(--wiki-text-muted)]">{msg.loading}</p>
            ) : talkMessages.length === 0 ? (
              <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-5 max-w-2xl text-sm text-[var(--wiki-text-muted)]">
                {msg.userTalkEmpty}
              </div>
            ) : (
              <div className="divide-y divide-[var(--wiki-border)] border-t border-b border-[var(--wiki-border)]">
                {talkMessages.map((m) => {
                  const isDecision = m.messageType === 'decision';
                  return (
                    <article
                      key={m.id}
                      className={`py-5 space-y-2.5 ${
                        isDecision ? 'bg-[var(--wiki-surface-alt)] px-4 -mx-4' : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-4">
                        <h3 className="font-serif text-lg font-normal text-[var(--wiki-text)]">
                          {m.topic}
                        </h3>
                        {!isBlocked &&
                          !isDecision &&
                          (m.authorId === user.uid ||
                            m.targetUserId === user.uid ||
                            isStaff) && (
                            <button
                              type="button"
                              disabled={deletingTalkId === m.id}
                              onClick={() => void handleDeleteTalk(m.id)}
                              className="text-xs text-[var(--wiki-red-link)] hover:underline disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              {msg.deleteMessage}
                            </button>
                          )}
                      </div>
                      <div className="text-xs text-[var(--wiki-text-muted)] tabular-nums flex flex-wrap items-center gap-2">
                        {isDecision && (
                          <>
                            <span className="font-semibold text-[var(--wiki-text)]">
                              {msg.officialDecisionLabel}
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
                            <span>{msg.permanentRecordNote}</span>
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
                        onMentionClick={onMentionClick}
                      />
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-6 max-w-2xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif text-lg font-normal text-[var(--wiki-text)]">
                {msg.newTalkTopicTitle}
              </h3>
              {!isBlocked && (
                <button
                  type="button"
                  onClick={() => setShowMentionPicker((v) => !v)}
                  className="px-2.5 py-1 text-xs border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:border-[var(--wiki-accent)] cursor-pointer"
                >
                  {msg.mentionBtn}
                </button>
              )}
            </div>

            {isBlocked ? (
              <p className="text-sm text-[var(--wiki-alert-text)] leading-relaxed">
                {msg.blockedAccountNotice}
              </p>
            ) : (
              <>
                {talkNotice && (
                  <div
                    role="status"
                    className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] px-3.5 py-2.5 text-xs"
                  >
                    {talkNotice}
                  </div>
                )}

                {talkError && (
                  <div
                    role="alert"
                    className="border border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] text-[var(--wiki-alert-text)] px-3.5 py-2.5 text-xs"
                  >
                    {talkError}
                  </div>
                )}

                {talkRestrictedCount > 0 && (
                  <div
                    role="alert"
                    className="border border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] text-[var(--wiki-alert-text)] px-3.5 py-2.5 text-xs font-mono"
                  >
                    {CHRONUS_DENIED_MESSAGE}
                  </div>
                )}

                {showMentionPicker && (
                  <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-3 space-y-2">
                    <input
                      type="search"
                      value={mentionSearch}
                      onChange={(e) => setMentionSearch(e.target.value)}
                      placeholder="Buscar colaborador para notificar via citação..."
                      className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] px-3 py-1.5 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                    />
                    {mentionCandidates.length === 0 ? (
                      <p className="text-xs text-[var(--wiki-text-muted)]">
                        Nenhum colaborador encontrado para citar.
                      </p>
                    ) : (
                      <div className="max-h-36 overflow-y-auto divide-y divide-[var(--wiki-border)] border border-[var(--wiki-border)]">
                        {mentionCandidates.slice(0, 12).map((u) => (
                          <div
                            key={u.uid}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs"
                          >
                            <span className="truncate font-medium text-[var(--wiki-text)]">
                              {u.displayName}
                            </span>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => insertTalkMention(u.displayName, 'at')}
                                className="text-[var(--wiki-accent)] hover:underline font-mono cursor-pointer"
                              >
                                @Citar
                              </button>
                              <button
                                type="button"
                                onClick={() => insertTalkMention(u.displayName, 'ping')}
                                className="text-[var(--wiki-accent)] hover:underline font-mono cursor-pointer"
                              >
                                {'{{Ping}}'}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <form
                  onSubmit={(e) => void handlePostTalk(e)}
                  className="space-y-3"
                >
                  <input
                    type="text"
                    value={talkTopic}
                    maxLength={BLUEPRINT_LIMITS.TALK_TOPIC_MAX}
                    onChange={(e) => setTalkTopic(e.target.value)}
                    placeholder={msg.talkTopicPlaceholder}
                    className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3.5 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] focus:ring-1 focus:ring-[var(--wiki-accent)]"
                  />
                  <textarea
                    ref={talkBodyRef}
                    value={talkBody}
                    maxLength={BLUEPRINT_LIMITS.TALK_BODY_MAX}
                    onChange={(e) => setTalkBody(e.target.value)}
                    rows={4}
                    placeholder={msg.talkBodyPlaceholder}
                    className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] p-3.5 font-mono text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] focus:ring-1 focus:ring-[var(--wiki-accent)]"
                  />
                  <button
                    type="submit"
                    disabled={postingTalk}
                    className="px-4 py-2 text-sm font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {postingTalk ? msg.postingMessage : msg.postMessage}
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      )}

      {activeTab === 'edits' && (
        <section className="space-y-4">
          <h2 className="font-serif text-[1.45rem] font-normal text-[var(--wiki-text)] border-b border-[var(--wiki-border)] pb-1">
            {msg.userEditHistoryHeading}
          </h2>

          {!editsLoaded ? (
            <p className="text-sm text-[var(--wiki-text-muted)]">{msg.loading}</p>
          ) : combinedHistory.length === 0 ? (
            <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-5 max-w-2xl text-sm text-[var(--wiki-text-muted)]">
              {msg.noUserEdits}
            </div>
          ) : (
            <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border)] text-xs font-semibold text-[var(--wiki-text-muted)]">
                    <th className="py-2.5 px-4 whitespace-nowrap">
                      {msg.columnDate}
                    </th>
                    <th className="py-2.5 px-4">{msg.columnArticle}</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">
                      {msg.columnAction}
                    </th>
                    <th className="py-2.5 px-4 whitespace-nowrap">
                      {msg.columnVersion}
                    </th>
                    <th className="py-2.5 px-4 whitespace-nowrap">
                      {msg.columnLanguage}
                    </th>
                    <th className="py-2.5 px-4">{msg.columnSummary}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--wiki-border)]">
                  {combinedHistory.map((item) => {
                    const pageExists = pagesBySlug.has(item.pageId);
                    return (
                      <tr key={item.id} className="hover:bg-[var(--wiki-surface-alt)]">
                        <td className="py-2.5 px-4 text-[var(--wiki-text-muted)] tabular-nums whitespace-nowrap">
                          {formatDateTime(item.createdAt, locale)}
                        </td>
                        <td className="py-2.5 px-4">
                          {pageExists ? (
                            <button
                              type="button"
                              onClick={() => onNavigateSlug(item.pageId)}
                              className="text-[var(--wiki-accent)] hover:underline text-left cursor-pointer"
                            >
                              {item.pageTitle}
                            </button>
                          ) : (
                            <span className="text-[var(--wiki-text-muted)]">
                              {item.pageTitle}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-[var(--wiki-text)] whitespace-nowrap">
                          {actionLabel(item.action)}
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-[var(--wiki-text-muted)] whitespace-nowrap">
                          <span>v{item.version}</span>
                          {pageExists && item.version >= 1 && onOpenDiff && (
                            <>
                              {' '}
                              <a
                                href={
                                  buildDiffHref
                                    ? buildDiffHref(
                                        item.pageId,
                                        item.version > 1 ? item.version - 1 : 0,
                                        item.version
                                      )
                                    : `#/pagina/${encodeURIComponent(item.pageId)}/diff/${item.version > 1 ? item.version - 1 : 0}/${item.version}`
                                }
                                onClick={(e) => {
                                  e.preventDefault();
                                  onOpenDiff(
                                    item.pageId,
                                    item.version > 1 ? item.version - 1 : 0,
                                    item.version
                                  );
                                }}
                                className="font-sans text-xs text-[var(--wiki-accent)] hover:underline ml-1"
                              >
                                (diff)
                              </a>
                            </>
                          )}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-xs text-[var(--wiki-text-muted)] whitespace-nowrap">
                          {item.language}
                        </td>
                        <td className="py-2.5 px-4 text-[var(--wiki-text-muted)]">
                          {item.summary || '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === 'privacy' && (
        <section className="space-y-6">
          <div className="space-y-2">
            <h2 className="font-serif text-[1.45rem] font-normal text-[var(--wiki-text)] border-b border-[var(--wiki-border)] pb-1">
              {msg.userPrivacyHeading}
            </h2>
            <p className="text-sm text-[var(--wiki-text-muted)] leading-relaxed text-justify">
              {msg.userPrivacyIntro}
            </p>
          </div>

          <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-5 space-y-2 text-xs text-[var(--wiki-text)]">
            <div>
              <strong>UID:</strong> <span className="font-mono">{user.uid}</span>
            </div>
            <div>
              <strong>Nome:</strong> {displayName}
            </div>
            <div>
              <strong>E-mail:</strong> {account?.email || user.email || '—'}
            </div>
            <div>
              <strong>{msg.groupLabel}:</strong> {roleLabels[userRole]}
            </div>
            <div className="pt-2 flex flex-wrap gap-3">
              {onOpenLegal && (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('privacy')}
                    className="text-[var(--wiki-accent)] hover:underline cursor-pointer"
                  >
                    {msg.openPrivacyPolicyBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('terms')}
                    className="text-[var(--wiki-accent)] hover:underline cursor-pointer"
                  >
                    {msg.openTermsBtn}
                  </button>
                </>
              )}
              <a
                href="https://support.wazzimagiygg.com/"
                target="_blank"
                rel="noopener noreferrer"
                referrerPolicy="no-referrer"
                className="text-[var(--wiki-accent)] hover:underline"
              >
                https://support.wazzimagiygg.com/
              </a>
            </div>
          </div>

          <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-5 space-y-3">
            <h3 className="font-serif text-lg font-normal text-[var(--wiki-text)]">
              {msg.exportMyDataBtn}
            </h3>
            <p className="text-sm text-[var(--wiki-text-muted)] leading-relaxed text-justify">
              {msg.exportMyDataDesc}
            </p>
            <button
              type="button"
              onClick={handleExportPersonalData}
              className="px-4 py-2 text-sm font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] transition-colors whitespace-nowrap cursor-pointer"
            >
              {msg.exportMyDataBtn}
            </button>
          </div>

          <div className="border border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] p-5 space-y-3">
            <h3 className="font-serif text-lg font-normal text-[var(--wiki-alert-text)]">
              {msg.deleteAccountHeading}
            </h3>
            <p className="text-sm text-[var(--wiki-text)] leading-relaxed text-justify">
              {msg.deleteAccountDesc}
            </p>
            {eraseError && (
              <p role="alert" className="text-xs text-[var(--wiki-red-link)]">
                {eraseError}
              </p>
            )}
            {!confirmingEraseAccount ? (
              <button
                type="button"
                onClick={() => setConfirmingEraseAccount(true)}
                className="px-4 py-2 text-sm font-medium border border-[var(--wiki-alert-border)] text-[var(--wiki-red-link)] bg-[var(--wiki-surface)] hover:bg-[var(--wiki-alert-bg)] transition-colors whitespace-nowrap cursor-pointer"
              >
                {msg.deleteAccountBtn}
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={erasingAccount}
                  onClick={() => void handleConfirmDeleteAccount()}
                  className="px-4 py-2 text-sm font-medium bg-[var(--wiki-danger-btn)] text-white hover:bg-[var(--wiki-danger-btn-hover)] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {erasingAccount ? msg.deletingAccount : msg.confirmDeleteAccountBtn}
                </button>
                <button
                  type="button"
                  disabled={erasingAccount}
                  onClick={() => setConfirmingEraseAccount(false)}
                  className="px-4 py-2 text-sm border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {msg.cancel}
                </button>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
