import type { User } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { BLUEPRINT_LIMITS } from '../lib/firebase';
import {
  assignUserRole,
  deleteWikiPage,
  publishStaffDecision,
  saveWikiConfig,
  subscribeToAllRoles,
  subscribeToPageRevisions,
  togglePageLock,
} from '../lib/wikiService';
import type {
  WikiConfig,
  WikiPage,
  WikiRevision,
  WikiRoleName,
  WikiRoleRecord,
} from '../types/wiki';

interface WikiAdminPageProps {
  user: User;
  userRole: WikiRoleName;
  pages: WikiPage[];
  wikiConfig: WikiConfig;
  onNavigateSlug: (slug: string) => void;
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
  onNavigateSlug,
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

  useEffect(() => {
    setSiteSubtitle(wikiConfig.siteSubtitle);
    setWelcomeNotice(wikiConfig.welcomeNotice);
    setRestrictEditsToStaff(wikiConfig.restrictEditsToStaff);
  }, [wikiConfig]);

  useEffect(() => {
    setRolesLoading(true);
    const unsub = subscribeToAllRoles(
      (items) => {
        setRoles(items);
        setRolesLoading(false);
      },
      (err) => {
        setAdminError(err.message);
        setRolesLoading(false);
      }
    );
    return () => unsub();
  }, []);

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

  const handleToggleLock = async (page: WikiPage) => {
    setAdminError(null);
    setAdminStatus(null);
    setLockingSlug(page.slug);
    try {
      await togglePageLock(user, userRole, page, !page.isLocked);
      if (page.authorId && page.authorId !== user.uid) {
        setAdminStatus(
          `Estado de proteção de "${page.title}" atualizado e notificado na página de discussão do autor.`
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
      if (page.authorId && page.authorId !== user.uid) {
        setAdminStatus(
          `Página "${page.title}" excluída e decisão registrada permanentemente na página de discussão do autor.`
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

  return (
    <div className="max-w-4xl space-y-10">
      <header className="space-y-2">
        <h1 className="font-serif text-[2rem] leading-tight font-normal text-[#202122] border-b border-[#A2A9B1] pb-1.5">
          Administração do Wiki
        </h1>
        <p className="text-xs text-[#54595D]">
          Painel restrito a {ROLE_LABELS[userRole].toLowerCase()}es do MinimoWiki
        </p>
      </header>

      {adminError && (
        <div
          role="alert"
          className="border border-[#BA0000]/40 bg-[#FEE7E6] text-[#8B0000] px-4 py-3 text-sm"
        >
          {adminError}
        </div>
      )}

      {adminStatus && (
        <div
          role="status"
          className="border border-[#A2A9B1] bg-[#F8F9FA] text-[#202122] px-4 py-3 text-sm flex items-center justify-between gap-4"
        >
          <span>{adminStatus}</span>
          <button
            type="button"
            onClick={() => setAdminStatus(null)}
            className="text-xs text-[#3366CC] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Fechar
          </button>
        </div>
      )}

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="border border-[#EAECF0] bg-[#F8F9FA] p-4">
          <p className="text-xs text-[#54595D]">Artigos publicados</p>
          <p className="font-serif text-2xl text-[#202122] mt-1 tabular-nums">
            {pages.length}
          </p>
        </div>
        <div className="border border-[#EAECF0] bg-[#F8F9FA] p-4">
          <p className="text-xs text-[#54595D]">Páginas protegidas</p>
          <p className="font-serif text-2xl text-[#202122] mt-1 tabular-nums">
            {lockedPagesCount}
          </p>
        </div>
        <div className="border border-[#EAECF0] bg-[#F8F9FA] p-4">
          <p className="text-xs text-[#54595D]">Usuários registrados</p>
          <p className="font-serif text-2xl text-[#202122] mt-1 tabular-nums">
            {roles.length}
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-serif text-[1.45rem] font-normal text-[#202122] border-b border-[#EAECF0] pb-1">
          Configurações gerais do Wiki
        </h2>
        <form onSubmit={(e) => void handleSaveConfig(e)} className="space-y-4 max-w-2xl">
          <div className="space-y-1.5">
            <label
              htmlFor="admin-subtitle"
              className="block text-xs font-semibold text-[#54595D]"
            >
              Subtítulo institucional
            </label>
            <input
              id="admin-subtitle"
              type="text"
              value={siteSubtitle}
              maxLength={BLUEPRINT_LIMITS.SITE_SUBTITLE_MAX}
              onChange={(e) => setSiteSubtitle(e.target.value)}
              className="w-full border border-[#A2A9B1] bg-white px-3.5 py-2 text-sm text-[#202122] focus:outline-none focus:border-[#3366CC] focus:ring-1 focus:ring-[#3366CC]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="admin-notice"
              className="block text-xs font-semibold text-[#54595D]"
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
              className="w-full border border-[#A2A9B1] bg-white px-3.5 py-2 text-sm text-[#202122] focus:outline-none focus:border-[#3366CC] focus:ring-1 focus:ring-[#3366CC]"
            />
          </div>

          <label className="flex items-start gap-2.5 text-sm text-[#202122] cursor-pointer">
            <input
              type="checkbox"
              checked={restrictEditsToStaff}
              onChange={(e) => setRestrictEditsToStaff(e.target.checked)}
              className="mt-0.5 accent-[#3366CC]"
            />
            <span>
              Restringir criação e edição de artigos apenas a administradores e burocratas
            </span>
          </label>

          <div className="flex items-center gap-4">
            <button
              type="submit"
              disabled={savingConfig}
              className="px-4 py-2 text-sm font-medium bg-[#3366CC] text-white hover:bg-[#447FF5] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {savingConfig ? 'Salvando...' : 'Salvar configurações'}
            </button>
            {configSaved && (
              <span className="text-xs text-[#14532D]">
                Configurações atualizadas.
              </span>
            )}
          </div>
        </form>
      </section>

      <section className="space-y-4">
        <div className="border-b border-[#EAECF0] pb-1">
          <h2 className="font-serif text-[1.45rem] font-normal text-[#202122]">
            Gestão de usuários e cargos
          </h2>
          <p className="text-xs text-[#54595D] mt-1">
            Toda alteração de cargo ou decisão emitida é publicada automaticamente na página de discussão do usuário sem possibilidade de remoção.
          </p>
        </div>
        {rolesLoading ? (
          <p className="text-sm text-[#54595D]">Carregando usuários...</p>
        ) : (
          <div className="border border-[#EAECF0] bg-white overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F8F9FA] border-b border-[#EAECF0] text-xs font-semibold text-[#54595D]">
                  <th className="py-2.5 px-4">Colaborador</th>
                  <th className="py-2.5 px-4">Identificador</th>
                  <th className="py-2.5 px-4">Cargo atual</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">
                    Atribuir cargo
                  </th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">
                    Decisão
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECF0]">
                {roles.map((r) => {
                  const isSelf = r.uid === user.uid;
                  const canManageTarget =
                    !isSelf && (isAdmin || r.role !== 'administrador');

                  return (
                    <tr key={r.uid} className="hover:bg-[#F8F9FA]/60">
                      <td className="py-2.5 px-4 text-[#202122]">
                        {r.displayName}
                        {isSelf && (
                          <span className="text-xs text-[#54595D] ml-1.5">
                            (você)
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-xs text-[#54595D] tabular-nums">
                        {r.uid.slice(0, 10)}…
                      </td>
                      <td className="py-2.5 px-4 text-[#202122]">
                        {ROLE_LABELS[r.role]}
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
                            className="border border-[#A2A9B1] bg-white px-2.5 py-1 text-xs text-[#202122] focus:outline-none focus:border-[#3366CC]"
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
                          <span className="text-xs text-[#54595D]">
                            {isSelf ? 'Conta atual' : 'Protegido'}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setDecisionTarget(r);
                            setDecisionTopic('');
                            setDecisionBody('');
                          }}
                          className="text-xs text-[#3366CC] hover:underline cursor-pointer"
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
            className="border border-[#A2A9B1] bg-[#F8F9FA] p-5 max-w-2xl space-y-3"
          >
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="font-serif text-lg font-normal text-[#202122]">
                Decisão administrativa para {decisionTarget.displayName}
              </h3>
              <span className="text-xs text-[#54595D]">
                Publicação permanente na discussão
              </span>
            </div>
            <input
              type="text"
              value={decisionTopic}
              maxLength={BLUEPRINT_LIMITS.TALK_TOPIC_MAX}
              onChange={(e) => setDecisionTopic(e.target.value)}
              placeholder="Título da decisão (ex.: Advertência editorial, Aprovação de revisão)"
              className="w-full border border-[#A2A9B1] bg-white px-3.5 py-2 text-sm text-[#202122] focus:outline-none focus:border-[#3366CC] focus:ring-1 focus:ring-[#3366CC]"
            />
            <textarea
              value={decisionBody}
              maxLength={BLUEPRINT_LIMITS.TALK_BODY_MAX}
              onChange={(e) => setDecisionBody(e.target.value)}
              rows={4}
              placeholder="Descreva os termos da decisão (este registro não poderá ser removido pelo usuário ou pela moderação)..."
              className="w-full border border-[#A2A9B1] bg-white p-3.5 font-mono text-sm text-[#202122] focus:outline-none focus:border-[#3366CC] focus:ring-1 focus:ring-[#3366CC]"
            />
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={publishingDecision}
                className="px-4 py-2 text-sm font-medium bg-[#3366CC] text-white hover:bg-[#447FF5] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {publishingDecision
                  ? 'Publicando...'
                  : 'Publicar decisão permanente'}
              </button>
              <button
                type="button"
                disabled={publishingDecision}
                onClick={() => setDecisionTarget(null)}
                className="px-4 py-2 text-sm font-medium border border-[#A2A9B1] bg-white text-[#202122] hover:bg-[#EAECF0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="font-serif text-[1.45rem] font-normal text-[#202122] border-b border-[#EAECF0] pb-1">
          Moderação e proteção de artigos
        </h2>
        {pages.length === 0 ? (
          <p className="text-sm text-[#54595D]">
            Nenhuma página publicada no momento.
          </p>
        ) : (
          <div className="border border-[#EAECF0] bg-white overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F8F9FA] border-b border-[#EAECF0] text-xs font-semibold text-[#54595D]">
                  <th className="py-2.5 px-4">Artigo</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Autor</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Estado</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECF0]">
                {pages.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F8F9FA]/60">
                    <td className="py-2.5 px-4">
                      <button
                        type="button"
                        onClick={() => onNavigateSlug(p.slug)}
                        className="text-[#3366CC] hover:underline text-left cursor-pointer"
                      >
                        {p.title}
                      </button>
                    </td>
                    <td className="py-2.5 px-4 text-[#54595D] whitespace-nowrap">
                      {p.authorName}
                    </td>
                    <td className="py-2.5 px-4 text-[#54595D] whitespace-nowrap">
                      {p.isLocked ? 'Protegida' : 'Aberta'} · v{p.version}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-3">
                      <button
                        type="button"
                        disabled={lockingSlug === p.slug}
                        onClick={() => void handleToggleLock(p)}
                        className="text-xs text-[#3366CC] hover:underline disabled:opacity-50 cursor-pointer"
                      >
                        {lockingSlug === p.slug
                          ? 'Atualizando...'
                          : p.isLocked
                            ? 'Desproteger'
                            : 'Proteger'}
                      </button>

                      {confirmDeleteSlug === p.slug ? (
                        <>
                          <button
                            type="button"
                            disabled={deletingSlug === p.slug}
                            onClick={() => void handleDeletePage(p)}
                            className="text-xs font-medium text-[#BA0000] hover:underline disabled:opacity-50 cursor-pointer"
                          >
                            {deletingSlug === p.slug
                              ? 'Excluindo...'
                              : 'Confirmar'}
                          </button>
                          <button
                            type="button"
                            disabled={deletingSlug === p.slug}
                            onClick={() => setConfirmDeleteSlug(null)}
                            className="text-xs text-[#54595D] hover:underline cursor-pointer"
                          >
                            Cancelar
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSlug(p.slug)}
                          className="text-xs text-[#BA0000] hover:underline cursor-pointer"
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
      </section>
    </div>
  );
}
