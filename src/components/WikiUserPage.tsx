import type { User } from 'firebase/auth';
import { useEffect, useMemo, useState } from 'react';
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
  onNavigateSlug: (slug: string) => void;
  onCreateMissingPage: (title: string) => void;
  onOpenAdmin: () => void;
  onOpenLegal?: (tab: LegalTab) => void;
  buildDiffHref?: (slug: string, fromVersion: number, toVersion: number) => string;
  onOpenDiff?: (slug: string, fromVersion: number, toVersion: number) => void;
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
  onNavigateSlug,
  onCreateMissingPage,
  onOpenAdmin,
  onOpenLegal,
  buildDiffHref,
  onOpenDiff,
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
  const [deletingTalkId, setDeletingTalkId] = useState<string | null>(null);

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
    if (!talkTopic.trim() || !talkBody.trim()) {
      setTalkError('Preencha o assunto e o texto da mensagem.');
      return;
    }
    const { sanitized: safeTopic } = sanitizeRestrictedLinksInText(talkTopic);
    const { sanitized: safeBody } = sanitizeRestrictedLinksInText(talkBody);
    setPostingTalk(true);
    try {
      await postUserTalkMessage(user, user.uid, safeTopic, safeBody);
      setTalkTopic('');
      setTalkBody('');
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
        <div className="border-b border-[#A2A9B1] pb-1.5 flex flex-wrap items-baseline justify-between gap-4">
          <h1 className="font-serif text-[2rem] leading-tight font-normal text-[#202122]">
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
              className="px-4 py-2 text-sm font-medium bg-[#3366CC] text-white hover:bg-[#447FF5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {msg.wikiAdmin}
            </button>
          )}
        </div>

        <div className="flex items-center gap-6 border-b border-[#EAECF0] text-sm">
          {!onlyPrivacyMode && (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className={`pb-2 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'profile'
                    ? 'border-[#3366CC] font-medium text-[#202122]'
                    : 'border-transparent text-[#3366CC] hover:border-[#A2A9B1]'
                }`}
              >
                {msg.userProfileTab}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('talk')}
                className={`pb-2 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'talk'
                    ? 'border-[#3366CC] font-medium text-[#202122]'
                    : 'border-transparent text-[#3366CC] hover:border-[#A2A9B1]'
                }`}
              >
                {msg.userTalkTab}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('edits')}
                className={`pb-2 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'edits'
                    ? 'border-[#3366CC] font-medium text-[#202122]'
                    : 'border-transparent text-[#3366CC] hover:border-[#A2A9B1]'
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
                ? 'border-[#3366CC] font-medium text-[#202122]'
                : 'border-transparent text-[#3366CC] hover:border-[#A2A9B1]'
            }`}
          >
            {msg.userPrivacyTab}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-[#54595D] tabular-nums">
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
        <div className="border border-[#A2A9B1] bg-[#F8F9FA] px-4 py-3 text-xs text-[#54595D] leading-relaxed">
          A extensão de Página do usuário está desativada no momento (ativa apenas para burocratas). Em conformidade com a LGPD, o Marco Civil da Internet e o RGPD europeu, seus recursos de exportação JSON, exclusão de conta e informações legais permanecem disponíveis.
        </div>
      )}

      {activeTab === 'profile' && (
        <section className="space-y-4">
          <div className="border-b border-[#EAECF0] pb-1 flex items-baseline justify-between gap-4">
            <h2 className="font-serif text-[1.45rem] font-normal text-[#202122]">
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
                className="text-sm text-[#3366CC] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                {account?.bio ? msg.editBio : msg.createBio}
              </button>
            )}
          </div>

          {bioSavedNotice && (
            <p className="text-xs text-[#14532D]">{msg.bioSaved}</p>
          )}

          {editingBio ? (
            <form
              onSubmit={(e) => void handleSaveBio(e)}
              className="space-y-3 max-w-3xl"
            >
              {bioRestrictedCount > 0 && (
                <div
                  role="alert"
                  className="border border-[#BA0000]/40 bg-[#FEE7E6] text-[#8B0000] px-3.5 py-2 text-xs font-mono"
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
                className="w-full border border-[#A2A9B1] bg-white p-3.5 font-mono text-sm leading-relaxed text-[#202122] focus:outline-none focus:border-[#3366CC] focus:ring-1 focus:ring-[#3366CC]"
              />
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={savingBio}
                    className="px-4 py-2 text-sm font-medium bg-[#3366CC] text-white hover:bg-[#447FF5] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {savingBio ? msg.saving : msg.saveUserPage}
                  </button>
                  <button
                    type="button"
                    disabled={savingBio}
                    onClick={() => setEditingBio(false)}
                    className="px-4 py-2 text-sm font-medium border border-[#A2A9B1] bg-[#F8F9FA] text-[#202122] hover:bg-[#EAECF0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {msg.cancel}
                  </button>
                </div>
                <span className="text-xs text-[#54595D] tabular-nums">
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
            <div className="border border-[#EAECF0] bg-[#F8F9FA] p-5 max-w-2xl text-sm text-[#54595D]">
              {msg.noBioYet}
            </div>
          )}
        </section>
      )}

      {activeTab === 'talk' && (
        <div className="space-y-8">
          <section className="space-y-4">
            <h2 className="font-serif text-[1.45rem] font-normal text-[#202122] border-b border-[#EAECF0] pb-1">
              {msg.userTalkHeading}
            </h2>

            {!talkLoaded ? (
              <p className="text-sm text-[#54595D]">{msg.loading}</p>
            ) : talkMessages.length === 0 ? (
              <div className="border border-[#EAECF0] bg-[#F8F9FA] p-5 max-w-2xl text-sm text-[#54595D]">
                {msg.userTalkEmpty}
              </div>
            ) : (
              <div className="divide-y divide-[#EAECF0] border-t border-b border-[#EAECF0]">
                {talkMessages.map((m) => {
                  const isDecision = m.messageType === 'decision';
                  return (
                    <article
                      key={m.id}
                      className={`py-5 space-y-2.5 ${
                        isDecision ? 'bg-[#F8F9FA] px-4 -mx-4' : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-4">
                        <h3 className="font-serif text-lg font-normal text-[#202122]">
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
                              className="text-xs text-[#BA0000] hover:underline disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              {msg.deleteMessage}
                            </button>
                          )}
                      </div>
                      <div className="text-xs text-[#54595D] tabular-nums flex flex-wrap items-center gap-2">
                        {isDecision && (
                          <>
                            <span className="font-semibold text-[#202122]">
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
                      />
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="border border-[#EAECF0] bg-[#F8F9FA] p-6 max-w-2xl space-y-4">
            <h3 className="font-serif text-lg font-normal text-[#202122]">
              {msg.newTalkTopicTitle}
            </h3>

            {isBlocked ? (
              <p className="text-sm text-[#8B0000] leading-relaxed">
                {msg.blockedAccountNotice}
              </p>
            ) : (
              <>
                {talkError && (
                  <div
                    role="alert"
                    className="border border-[#BA0000]/40 bg-[#FEE7E6] text-[#8B0000] px-3.5 py-2.5 text-xs"
                  >
                    {talkError}
                  </div>
                )}

                {talkRestrictedCount > 0 && (
                  <div
                    role="alert"
                    className="border border-[#BA0000]/40 bg-[#FEE7E6] text-[#8B0000] px-3.5 py-2.5 text-xs font-mono"
                  >
                    {CHRONUS_DENIED_MESSAGE}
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
                    className="w-full border border-[#A2A9B1] bg-white px-3.5 py-2 text-sm text-[#202122] focus:outline-none focus:border-[#3366CC] focus:ring-1 focus:ring-[#3366CC]"
                  />
                  <textarea
                    value={talkBody}
                    maxLength={BLUEPRINT_LIMITS.TALK_BODY_MAX}
                    onChange={(e) => setTalkBody(e.target.value)}
                    rows={4}
                    placeholder={msg.talkBodyPlaceholder}
                    className="w-full border border-[#A2A9B1] bg-white p-3.5 font-mono text-sm text-[#202122] focus:outline-none focus:border-[#3366CC] focus:ring-1 focus:ring-[#3366CC]"
                  />
                  <button
                    type="submit"
                    disabled={postingTalk}
                    className="px-4 py-2 text-sm font-medium bg-[#3366CC] text-white hover:bg-[#447FF5] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
          <h2 className="font-serif text-[1.45rem] font-normal text-[#202122] border-b border-[#EAECF0] pb-1">
            {msg.userEditHistoryHeading}
          </h2>

          {!editsLoaded ? (
            <p className="text-sm text-[#54595D]">{msg.loading}</p>
          ) : combinedHistory.length === 0 ? (
            <div className="border border-[#EAECF0] bg-[#F8F9FA] p-5 max-w-2xl text-sm text-[#54595D]">
              {msg.noUserEdits}
            </div>
          ) : (
            <div className="border border-[#EAECF0] bg-white overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F8F9FA] border-b border-[#EAECF0] text-xs font-semibold text-[#54595D]">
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
                <tbody className="divide-y divide-[#EAECF0]">
                  {combinedHistory.map((item) => {
                    const pageExists = pagesBySlug.has(item.pageId);
                    return (
                      <tr key={item.id} className="hover:bg-[#F8F9FA]/60">
                        <td className="py-2.5 px-4 text-[#54595D] tabular-nums whitespace-nowrap">
                          {formatDateTime(item.createdAt, locale)}
                        </td>
                        <td className="py-2.5 px-4">
                          {pageExists ? (
                            <button
                              type="button"
                              onClick={() => onNavigateSlug(item.pageId)}
                              className="text-[#3366CC] hover:underline text-left cursor-pointer"
                            >
                              {item.pageTitle}
                            </button>
                          ) : (
                            <span className="text-[#54595D]">
                              {item.pageTitle}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-[#202122] whitespace-nowrap">
                          {actionLabel(item.action)}
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-[#54595D] whitespace-nowrap">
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
                                className="font-sans text-xs text-[#3366CC] hover:underline ml-1"
                              >
                                (diff)
                              </a>
                            </>
                          )}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-xs text-[#54595D] whitespace-nowrap">
                          {item.language}
                        </td>
                        <td className="py-2.5 px-4 text-[#54595D]">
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
            <h2 className="font-serif text-[1.45rem] font-normal text-[#202122] border-b border-[#EAECF0] pb-1">
              {msg.userPrivacyHeading}
            </h2>
            <p className="text-sm text-[#54595D] leading-relaxed text-justify">
              {msg.userPrivacyIntro}
            </p>
          </div>

          <div className="border border-[#EAECF0] bg-[#F8F9FA] p-5 space-y-2 text-xs text-[#202122]">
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
                    className="text-[#3366CC] hover:underline cursor-pointer"
                  >
                    {msg.openPrivacyPolicyBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('terms')}
                    className="text-[#3366CC] hover:underline cursor-pointer"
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
                className="text-[#3366CC] hover:underline"
              >
                https://support.wazzimagiygg.com/
              </a>
            </div>
          </div>

          <div className="border border-[#EAECF0] bg-white p-5 space-y-3">
            <h3 className="font-serif text-lg font-normal text-[#202122]">
              {msg.exportMyDataBtn}
            </h3>
            <p className="text-sm text-[#54595D] leading-relaxed text-justify">
              {msg.exportMyDataDesc}
            </p>
            <button
              type="button"
              onClick={handleExportPersonalData}
              className="px-4 py-2 text-sm font-medium bg-[#3366CC] text-white hover:bg-[#447FF5] transition-colors whitespace-nowrap cursor-pointer"
            >
              {msg.exportMyDataBtn}
            </button>
          </div>

          <div className="border border-[#BA0000]/30 bg-[#FEE7E6]/30 p-5 space-y-3">
            <h3 className="font-serif text-lg font-normal text-[#8B0000]">
              {msg.deleteAccountHeading}
            </h3>
            <p className="text-sm text-[#202122] leading-relaxed text-justify">
              {msg.deleteAccountDesc}
            </p>
            {eraseError && (
              <p role="alert" className="text-xs text-[#BA0000]">
                {eraseError}
              </p>
            )}
            {!confirmingEraseAccount ? (
              <button
                type="button"
                onClick={() => setConfirmingEraseAccount(true)}
                className="px-4 py-2 text-sm font-medium border border-[#BA0000] text-[#BA0000] bg-white hover:bg-[#FEE7E6] transition-colors whitespace-nowrap cursor-pointer"
              >
                {msg.deleteAccountBtn}
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={erasingAccount}
                  onClick={() => void handleConfirmDeleteAccount()}
                  className="px-4 py-2 text-sm font-medium bg-[#BA0000] text-white hover:bg-[#8B0000] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {erasingAccount ? msg.deletingAccount : msg.confirmDeleteAccountBtn}
                </button>
                <button
                  type="button"
                  disabled={erasingAccount}
                  onClick={() => setConfirmingEraseAccount(false)}
                  className="px-4 py-2 text-sm border border-[#A2A9B1] bg-white text-[#202122] hover:bg-[#EAECF0] transition-colors whitespace-nowrap cursor-pointer"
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
