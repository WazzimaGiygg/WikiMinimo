import {
  deleteUser,
  reauthenticateWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BLUEPRINT_LIMITS,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { slugifyWikiTitle } from './wikiParser';
import type {
  TalkMessage,
  UserAccount,
  UserBlockRecord,
  UserEditRecord,
  WikiConfig,
  WikiPage,
  WikiRevision,
  WikiRoleName,
  WikiRoleRecord,
} from '../types/wiki';

export const DEFAULT_WIKI_CONFIG: WikiConfig = {
  siteSubtitle: 'De MinimoWiki, a enciclopédia mínima',
  welcomeNotice: '',
  restrictEditsToStaff: false,
  updatedBy: '',
  updatedByName: '',
  updatedAt: null,
};

const ROLE_DISPLAY_PT: Record<WikiRoleName, string> = {
  editor: 'Editor',
  burocrata: 'Burocrata',
  administrador: 'Administrador',
};

function clampString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function normalizeLanguageCode(raw?: string): string {
  const cleaned = (raw ?? 'PT')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, BLUEPRINT_LIMITS.LANGUAGE_MAX);
  return cleaned.length >= 2 ? cleaned : 'PT';
}

export function getSafeAuthorName(user: User): string {
  const raw = user.displayName || user.email?.split('@')[0] || 'Colaborador';
  const clamped = clampString(raw, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX);
  return clamped.length > 0 ? clamped : 'Colaborador';
}

function createUniqueMessageId(prefix = 'msg'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`.slice(
    0,
    BLUEPRINT_LIMITS.ID_MAX
  );
}

export async function syncUserAccount(user: User): Promise<boolean> {
  if (!user.email) return false;
  const userPath = `users/${user.uid}`;
  const rolePath = `roles/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const roleRef = doc(db, 'roles', user.uid);
  const displayName = getSafeAuthorName(user);
  const email = clampString(user.email, 254);
  let isFirstLogin = false;

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      isFirstLogin = true;
      await setDoc(userRef, {
        uid: user.uid,
        displayName,
        email,
        bio: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const welcomeMsgRef = doc(
        db,
        'user_talks',
        user.uid,
        'messages',
        'boas_vindas'
      );
      await setDoc(welcomeMsgRef, {
        targetUserId: user.uid,
        authorId: user.uid,
        authorName: displayName,
        topic: 'Boas-vindas ao MinimoWiki',
        body: `Olá, **${displayName}**! Seja bem-vindo(a) ao **MinimoWiki**.\n\nEsta é a sua página de discussão pessoal. Utilize o menu ao lado para criar artigos em **Nova Página**, explorar conteúdos em **Artigos recentes** ou personalizar sua **Página do usuário**.`,
        isVisible: true,
        messageType: 'comment',
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        displayName,
        email,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  try {
    const roleSnap = await getDoc(roleRef);
    if (!roleSnap.exists()) {
      const initialRole: WikiRoleName =
        user.email === BOOTSTRAPPED_ADMIN_EMAIL ? 'administrador' : 'editor';
      await setDoc(roleRef, {
        uid: user.uid,
        displayName,
        role: initialRole,
        assignedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      const currentName = String(roleSnap.data().displayName ?? '');
      if (currentName !== displayName) {
        await updateDoc(roleRef, {
          displayName,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, rolePath);
  }

  return isFirstLogin;
}

export function subscribeToUserAccount(
  uid: string,
  onData: (account: UserAccount | null) => void,
  onError?: (err: Error) => void
): () => void {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data();
      onData({
        uid: String(data.uid ?? uid),
        displayName: String(data.displayName ?? ''),
        email: String(data.email ?? ''),
        bio: typeof data.bio === 'string' ? data.bio : '',
        createdAt: data.createdAt ?? null,
        updatedAt: data.updatedAt ?? null,
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function updateUserBio(user: User, rawBio: string): Promise<void> {
  if (!user.email) return;
  const path = `users/${user.uid}`;
  const bio = rawBio.trim().slice(0, BLUEPRINT_LIMITS.BIO_MAX);
  const displayName = getSafeAuthorName(user);
  const email = clampString(user.email, 254);

  try {
    await updateDoc(doc(db, 'users', user.uid), {
      displayName,
      email,
      bio,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeToUserEdits(
  uid: string,
  onData: (edits: UserEditRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = `users/${uid}/edits`;
  const editsQuery = query(
    collection(db, 'users', uid, 'edits'),
    where('uid', '==', uid)
  );

  return onSnapshot(
    editsQuery,
    (snapshot) => {
      const items: UserEditRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        const actionVal = data.action;
        const action: UserEditRecord['action'] =
          actionVal === 'create' ||
          actionVal === 'edit' ||
          actionVal === 'restore'
            ? actionVal
            : 'edit';
        return {
          id: d.id,
          uid: String(data.uid ?? uid),
          pageId: String(data.pageId ?? ''),
          pageTitle: String(data.pageTitle ?? ''),
          version: Number(data.version ?? 1),
          summary: String(data.summary ?? ''),
          action,
          language: normalizeLanguageCode(
            typeof data.language === 'string' ? data.language : 'PT'
          ),
          createdAt: data.createdAt ?? null,
        };
      });
      items.sort((a, b) => {
        const tA = a.createdAt ? a.createdAt.toMillis() : 0;
        const tB = b.createdAt ? b.createdAt.toMillis() : 0;
        return tB - tA;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export function subscribeToUserTalkMessages(
  targetUserId: string,
  onData: (messages: TalkMessage[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = `user_talks/${targetUserId}/messages`;
  const talkQuery = query(
    collection(db, 'user_talks', targetUserId, 'messages'),
    where('isVisible', '==', true)
  );

  return onSnapshot(
    talkQuery,
    (snapshot) => {
      const items: TalkMessage[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          targetUserId: String(data.targetUserId ?? targetUserId),
          authorId: String(data.authorId ?? ''),
          authorName: String(data.authorName ?? 'Colaborador'),
          topic: String(data.topic ?? ''),
          body: String(data.body ?? ''),
          isVisible: Boolean(data.isVisible),
          messageType:
            data.messageType === 'decision' ? 'decision' : 'comment',
          createdAt: data.createdAt ?? null,
        };
      });
      items.sort((a, b) => {
        const tA = a.createdAt ? a.createdAt.toMillis() : 0;
        const tB = b.createdAt ? b.createdAt.toMillis() : 0;
        return tB - tA;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function postUserTalkMessage(
  author: User,
  targetUserId: string,
  rawTopic: string,
  rawBody: string
): Promise<void> {
  const topic = clampString(rawTopic, BLUEPRINT_LIMITS.TALK_TOPIC_MAX);
  const body = rawBody.trim().slice(0, BLUEPRINT_LIMITS.TALK_BODY_MAX);

  if (!topic) {
    throw new Error('Informe o assunto do tópico.');
  }
  if (!body) {
    throw new Error('Escreva a mensagem antes de publicar.');
  }

  const messageId = createUniqueMessageId('msg');
  const path = `user_talks/${targetUserId}/messages/${messageId}`;
  const authorName = getSafeAuthorName(author);

  try {
    await setDoc(doc(db, 'user_talks', targetUserId, 'messages', messageId), {
      targetUserId,
      authorId: author.uid,
      authorName,
      topic,
      body,
      isVisible: true,
      messageType: 'comment',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function publishStaffDecision(
  actor: User,
  actorRole: WikiRoleName,
  targetUserId: string,
  rawTopic: string,
  rawBody: string
): Promise<void> {
  const topic = clampString(rawTopic, BLUEPRINT_LIMITS.TALK_TOPIC_MAX);
  const body = rawBody.trim().slice(0, BLUEPRINT_LIMITS.TALK_BODY_MAX);

  if (!topic) {
    throw new Error('Informe o título da decisão.');
  }
  if (!body) {
    throw new Error('Descreva a decisão administrativa.');
  }

  const messageId = createUniqueMessageId('dec');
  const path = `user_talks/${targetUserId}/messages/${messageId}`;
  const actorName = getSafeAuthorName(actor);
  const formattedBody = `**Decisão emitida por (${ROLE_DISPLAY_PT[actorRole]}):** ${actorName}\n\n${body}`.slice(
    0,
    BLUEPRINT_LIMITS.TALK_BODY_MAX
  );

  try {
    await setDoc(doc(db, 'user_talks', targetUserId, 'messages', messageId), {
      targetUserId,
      authorId: actor.uid,
      authorName: actorName,
      topic,
      body: formattedBody,
      isVisible: true,
      messageType: 'decision',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteUserTalkMessage(
  targetUserId: string,
  messageId: string
): Promise<void> {
  const path = `user_talks/${targetUserId}/messages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'user_talks', targetUserId, 'messages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToMyRole(
  uid: string,
  onData: (role: WikiRoleName) => void,
  onError?: (err: Error) => void
): () => void {
  const path = `roles/${uid}`;
  return onSnapshot(
    doc(db, 'roles', uid),
    (snap) => {
      if (!snap.exists()) {
        onData('editor');
        return;
      }
      const role = snap.data().role;
      if (
        role === 'administrador' ||
        role === 'burocrata' ||
        role === 'editor'
      ) {
        onData(role);
      } else {
        onData('editor');
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export function subscribeToAllRoles(
  onData: (roles: WikiRoleRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const rolesQuery = query(
    collection(db, 'roles'),
    where('role', 'in', ['editor', 'burocrata', 'administrador'])
  );

  return onSnapshot(
    rolesQuery,
    (snapshot) => {
      const items: WikiRoleRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        const roleVal = data.role;
        const role: WikiRoleName =
          roleVal === 'administrador' ||
          roleVal === 'burocrata' ||
          roleVal === 'editor'
            ? roleVal
            : 'editor';
        return {
          uid: String(data.uid ?? d.id),
          displayName: String(data.displayName ?? 'Colaborador'),
          role,
          assignedBy: String(data.assignedBy ?? ''),
          updatedAt: data.updatedAt ?? null,
        };
      });
      items.sort((a, b) => a.displayName.localeCompare(b.displayName, 'pt-BR'));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'roles');
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function assignUserRole(
  actor: User,
  actorRole: WikiRoleName,
  target: WikiRoleRecord,
  newRole: WikiRoleName
): Promise<void> {
  const path = `roles/${target.uid}`;
  const actorName = getSafeAuthorName(actor);
  const messageId = createUniqueMessageId('dec');
  const talkRef = doc(db, 'user_talks', target.uid, 'messages', messageId);
  const roleRef = doc(db, 'roles', target.uid);

  const topic = clampString(
    `Alteração de cargo: ${ROLE_DISPLAY_PT[target.role]} -> ${ROLE_DISPLAY_PT[newRole]}`,
    BLUEPRINT_LIMITS.TALK_TOPIC_MAX
  );
  const body = clampString(
    `**Decisão administrativa (${ROLE_DISPLAY_PT[actorRole]}):** ${actorName}\n\nSeu nível de acesso no MinimoWiki foi alterado de **${ROLE_DISPLAY_PT[target.role]}** para **${ROLE_DISPLAY_PT[newRole]}**. Este registro é permanente.`,
    BLUEPRINT_LIMITS.TALK_BODY_MAX
  );

  const batch = writeBatch(db);
  batch.update(roleRef, {
    role: newRole,
    assignedBy: actor.uid,
    updatedAt: serverTimestamp(),
  });
  batch.set(talkRef, {
    targetUserId: target.uid,
    authorId: actor.uid,
    authorName: actorName,
    topic,
    body,
    isVisible: true,
    messageType: 'decision',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function isUserBlockActive(block: UserBlockRecord | null): boolean {
  if (!block || !block.blockedUntil) return false;
  return block.blockedUntil.toMillis() > Date.now();
}

function parseUserBlockDoc(
  uid: string,
  data: Record<string, unknown>
): UserBlockRecord {
  return {
    uid: String(data.uid ?? uid),
    displayName: String(data.displayName ?? 'Colaborador'),
    reason: String(data.reason ?? ''),
    durationLabel: String(data.durationLabel ?? ''),
    blockedBy: String(data.blockedBy ?? ''),
    blockedByName: String(data.blockedByName ?? ''),
    blockedUntil: (data.blockedUntil as Timestamp | null) ?? null,
    createdAt: (data.createdAt as Timestamp | null) ?? null,
    updatedAt: (data.updatedAt as Timestamp | null) ?? null,
  };
}

export function subscribeToMyBlock(
  uid: string,
  onData: (block: UserBlockRecord | null) => void,
  onError?: (err: Error) => void
): () => void {
  const path = `user_blocks/${uid}`;
  return onSnapshot(
    doc(db, 'user_blocks', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const parsed = parseUserBlockDoc(
        uid,
        snap.data() as Record<string, unknown>
      );
      onData(isUserBlockActive(parsed) ? parsed : null);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

const USER_BLOCKS_MIN_TIMESTAMP = Timestamp.fromDate(
  new Date('2020-01-01T00:00:00.000Z')
);

export function subscribeToUserBlocks(
  onData: (blocks: UserBlockRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const blocksQuery = query(
    collection(db, 'user_blocks'),
    where('blockedUntil', '>', USER_BLOCKS_MIN_TIMESTAMP)
  );

  return onSnapshot(
    blocksQuery,
    (snapshot) => {
      const items: UserBlockRecord[] = snapshot.docs
        .map((d) =>
          parseUserBlockDoc(d.id, d.data() as Record<string, unknown>)
        )
        .filter((b) => isUserBlockActive(b));
      items.sort((a, b) => {
        const tA = a.blockedUntil ? a.blockedUntil.toMillis() : 0;
        const tB = b.blockedUntil ? b.blockedUntil.toMillis() : 0;
        return tB - tA;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'user_blocks');
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function blockUserForDuration(
  actor: User,
  actorRole: WikiRoleName,
  target: WikiRoleRecord,
  durationMs: number,
  rawDurationLabel: string,
  rawReason: string
): Promise<void> {
  const reason = clampString(rawReason, BLUEPRINT_LIMITS.BLOCK_REASON_MAX);
  const durationLabel = clampString(
    rawDurationLabel,
    BLUEPRINT_LIMITS.BLOCK_DURATION_LABEL_MAX
  );

  if (!reason) {
    throw new Error('Informe o motivo do bloqueio temporário.');
  }
  if (!durationLabel || !Number.isFinite(durationMs) || durationMs <= 0) {
    throw new Error('Informe uma duração válida para o bloqueio.');
  }

  const maxMs = 3650 * 24 * 60 * 60 * 1000;
  const clampedDurationMs = Math.min(durationMs, maxMs);
  // Add small buffer (5s) so client timestamp stays strictly > server request.time
  const blockedUntilDate = new Date(Date.now() + clampedDurationMs + 5000);
  const blockedUntil = Timestamp.fromDate(blockedUntilDate);

  const actorName = getSafeAuthorName(actor);
  const targetName =
    clampString(target.displayName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX) ||
    'Colaborador';
  const blockRef = doc(db, 'user_blocks', target.uid);
  const messageId = createUniqueMessageId('dec');
  const talkRef = doc(db, 'user_talks', target.uid, 'messages', messageId);

  let existingCreatedAt: Timestamp | null = null;
  try {
    const snap = await getDoc(blockRef);
    if (snap.exists()) {
      existingCreatedAt = (snap.data().createdAt as Timestamp | null) ?? null;
    }
  } catch {
    // Proceed cleanly if doc does not exist
  }

  const batch = writeBatch(db);
  if (existingCreatedAt) {
    batch.update(blockRef, {
      displayName: targetName,
      reason,
      durationLabel,
      blockedBy: actor.uid,
      blockedByName: actorName,
      blockedUntil,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(blockRef, {
      uid: target.uid,
      displayName: targetName,
      reason,
      durationLabel,
      blockedBy: actor.uid,
      blockedByName: actorName,
      blockedUntil,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const formattedExpiry = blockedUntilDate.toLocaleString('pt-BR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  batch.set(talkRef, {
    targetUserId: target.uid,
    authorId: actor.uid,
    authorName: actorName,
    topic: clampString(
      `Bloqueio temporário (${durationLabel})`,
      BLUEPRINT_LIMITS.TALK_TOPIC_MAX
    ),
    body: clampString(
      `**Decisão administrativa (${ROLE_DISPLAY_PT[actorRole]}):** ${actorName}\n\nSua conta foi bloqueada temporariamente por **${durationLabel}** (até **${formattedExpiry}**).\n\n**Motivo:** ${reason}\n\nDurante o bloqueio, não é possível criar, editar ou excluir páginas ou publicar mensagens de discussão.`,
      BLUEPRINT_LIMITS.TALK_BODY_MAX
    ),
    isVisible: true,
    messageType: 'decision',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `user_blocks/${target.uid}`
    );
  }
}

export async function unblockUser(
  actor: User,
  actorRole: WikiRoleName,
  target: WikiRoleRecord
): Promise<void> {
  const actorName = getSafeAuthorName(actor);
  const blockRef = doc(db, 'user_blocks', target.uid);
  const messageId = createUniqueMessageId('dec');
  const talkRef = doc(db, 'user_talks', target.uid, 'messages', messageId);

  const batch = writeBatch(db);
  batch.delete(blockRef);
  batch.set(talkRef, {
    targetUserId: target.uid,
    authorId: actor.uid,
    authorName: actorName,
    topic: clampString(
      'Desbloqueio de conta',
      BLUEPRINT_LIMITS.TALK_TOPIC_MAX
    ),
    body: clampString(
      `**Decisão administrativa (${ROLE_DISPLAY_PT[actorRole]}):** ${actorName}\n\nO bloqueio temporário da sua conta foi encerrado antecipadamente. As permissões de edição normais foram restabelecidas.`,
      BLUEPRINT_LIMITS.TALK_BODY_MAX
    ),
    isVisible: true,
    messageType: 'decision',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `user_blocks/${target.uid}`
    );
  }
}

export function subscribeToWikiConfig(
  onData: (config: WikiConfig) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'wiki_config/settings';
  return onSnapshot(
    doc(db, 'wiki_config', 'settings'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_WIKI_CONFIG);
        return;
      }
      const data = snap.data();
      onData({
        siteSubtitle:
          typeof data.siteSubtitle === 'string' && data.siteSubtitle.trim()
            ? data.siteSubtitle
            : DEFAULT_WIKI_CONFIG.siteSubtitle,
        welcomeNotice:
          typeof data.welcomeNotice === 'string' ? data.welcomeNotice : '',
        restrictEditsToStaff: Boolean(data.restrictEditsToStaff),
        updatedBy: String(data.updatedBy ?? ''),
        updatedByName: String(data.updatedByName ?? ''),
        updatedAt: data.updatedAt ?? null,
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function saveWikiConfig(
  actor: User,
  rawSubtitle: string,
  rawNotice: string,
  restrictEditsToStaff: boolean
): Promise<void> {
  const path = 'wiki_config/settings';
  const siteSubtitle =
    clampString(rawSubtitle, BLUEPRINT_LIMITS.SITE_SUBTITLE_MAX) ||
    DEFAULT_WIKI_CONFIG.siteSubtitle;
  const welcomeNotice = rawNotice
    .trim()
    .slice(0, BLUEPRINT_LIMITS.WELCOME_NOTICE_MAX);
  const updatedByName = getSafeAuthorName(actor);

  try {
    await setDoc(doc(db, 'wiki_config', 'settings'), {
      siteSubtitle,
      welcomeNotice,
      restrictEditsToStaff,
      updatedBy: actor.uid,
      updatedByName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToWikiPages(
  onData: (pages: WikiPage[]) => void,
  onError?: (err: Error) => void
): () => void {
  const pagesQuery = query(
    collection(db, 'pages'),
    where('isPublished', '==', true)
  );

  return onSnapshot(
    pagesQuery,
    (snapshot) => {
      const items: WikiPage[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title ?? ''),
          slug: String(data.slug ?? d.id),
          content: String(data.content ?? ''),
          summary: String(data.summary ?? ''),
          language: normalizeLanguageCode(
            typeof data.language === 'string' ? data.language : 'PT'
          ),
          authorId: String(data.authorId ?? ''),
          authorName: String(data.authorName ?? ''),
          lastEditorId: String(data.lastEditorId ?? ''),
          lastEditorName: String(data.lastEditorName ?? ''),
          version: Number(data.version ?? 1),
          isPublished: Boolean(data.isPublished),
          isLocked: Boolean(data.isLocked),
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });
      items.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'pages');
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        } else {
          throw wrapped;
        }
      }
    }
  );
}

export function subscribeToPageRevisions(
  pageId: string,
  onData: (revisions: WikiRevision[]) => void,
  onError?: (err: Error) => void
): () => void {
  const revQuery = query(
    collection(db, 'pages', pageId, 'revisions'),
    where('isPublished', '==', true)
  );

  return onSnapshot(
    revQuery,
    (snapshot) => {
      const items: WikiRevision[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          pageId: String(data.pageId ?? pageId),
          version: Number(data.version ?? 1),
          title: String(data.title ?? ''),
          content: String(data.content ?? ''),
          summary: String(data.summary ?? ''),
          editorId: String(data.editorId ?? ''),
          editorName: String(data.editorName ?? ''),
          isPublished: Boolean(data.isPublished),
          createdAt: data.createdAt ?? null,
        };
      });
      items.sort((a, b) => b.version - a.version);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(
          error,
          OperationType.LIST,
          `pages/${pageId}/revisions`
        );
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        } else {
          throw wrapped;
        }
      }
    }
  );
}

export const FIRST_ARTICLE_TITLE = 'Funcionalidades do MinimoWiki';
export const FIRST_ARTICLE_SLUG = 'funcionalidades-do-minimowiki';
export const FIRST_ARTICLE_SUMMARY =
  'Artigo inicial descrevendo as funcionalidades do MinimoWiki';
export const FIRST_ARTICLE_CONTENT = `O **MinimoWiki** é uma plataforma de Wiki minimalista construída em TypeScript com banco de dados em Firebase (Firestore) e autenticação via Google, inspirada no desenho editorial da Wikipédia.

== Visão geral e acesso ==
Ao abrir o site sem login, apenas o botão **Entrar com Google** é exibido. No primeiro acesso autenticado, o usuário recebe uma mensagem de boas-vindas e passa a contar com sua conta registrada no sistema.

Os usuários recebem grupos de permissão definidos na coleção de papéis:
* **Editor**: pode criar novos artigos, editar páginas não protegidas, acompanhar o histórico e participar de páginas de discussão.
* **Burocrata**: além das permissões de editor, pode ajustar configurações globais, proteger páginas, emitir decisões e gerenciar cargos (exceto administradores).
* **Administrador**: possui controle completo da administração do Wiki e gerenciamento de todos os cargos.

== Navegação principal ==
Depois de entrar com sua conta Google, a barra de navegação e o menu lateral oferecem acesso direto às ferramentas centrais:
* **Nova Página**: abre o editor para publicar um novo artigo em qualquer idioma suportado.
* **Artigo Aleatório**: sorteia e abre uma página publicada dentro do idioma ativo.
* **Artigos recentes**: exibe os artigos ordenados da atualização mais recente para a mais antiga.
* **Página do usuário**: concentra apresentação pessoal, aba de discussão e histórico próprio de edições.
* **Administração do Wiki**: disponível exclusivamente para **administradores** e **burocratas**.

== Edição, sintaxe Wiki e links internos ==
O editor conta com barra de formatação e aba **Pré-visualizar** em tempo real. Você pode estruturar o texto usando marcação simples:
* Use \`== Título ==\` para seções principais e \`=== Subtítulo ===\` para subseções (que montam automaticamente o índice do artigo).
* Destaque trechos com **negrito** (\`**texto**\`), *itálico* (\`*texto*\`) e \`código inline\`.
* Crie ligações internas com \`[[Nome da Página]]\`. Links azuis abrem artigos já existentes; links vermelhos abrem o editor para criar a página correspondente.

== Histórico de revisões ==
Toda publicação ou atualização grava uma revisão imutável em sequência (\`v1\`, \`v2\`, \`v3\`, etc.). Na aba **Ver histórico** de qualquer artigo, os colaboradores podem consultar versões anteriores, ver o autor e o resumo da edição, e restaurar um estado anterior com um clique.

== Filtro de idioma pela URL ==
Quando a última expressão da URL terminar com \`idioma:XX\` (por exemplo, \`idioma:PT\`, \`idioma:EN\` ou \`idioma:ES\`), o MinimoWiki alterna o idioma da interface para o código indicado e passa a pesquisar e listar artigos filtrados por esse idioma.

== Página do usuário, Discussão e Decisões ==
Cada conta dispõe de três abas na **Página do usuário**:
1. **Página de usuário**: texto pessoal de apresentação editável em sintaxe Wiki.
2. **Discussão**: espaço para mensagens entre colaboradores. Qualquer decisão emitida por um administrador ou burocrata sobre o usuário é registrada aqui de forma permanente, sem possibilidade de remoção.
3. **Histórico de edições**: tabela cronológica com todas as criações, edições e restaurações realizadas pelo usuário.

== Categorias ==
Assim como na Wikipédia, você pode classificar artigos usando \`[[Categoria:Nome da Categoria]]\`. As categorias aparecem no rodapé do artigo e abrem uma página dedicada listando todas as páginas vinculadas àquela categoria.

[[Categoria:Documentação]]
[[Categoria:MinimoWiki]]`;

export async function seedFirstWikiArticle(user: User): Promise<boolean> {
  const pageRef = doc(db, 'pages', FIRST_ARTICLE_SLUG);
  try {
    const snap = await getDoc(pageRef);
    if (snap.exists()) {
      return false;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `pages/${FIRST_ARTICLE_SLUG}`);
  }

  try {
    await createWikiPage(
      user,
      FIRST_ARTICLE_TITLE,
      FIRST_ARTICLE_CONTENT,
      FIRST_ARTICLE_SUMMARY,
      'PT'
    );
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Já existe')) {
      return false;
    }
    throw error;
  }
}

export async function createWikiPage(
  user: User,
  rawTitle: string,
  rawContent: string,
  rawSummary: string,
  rawLanguage = 'PT'
): Promise<string> {
  const title = clampString(rawTitle, BLUEPRINT_LIMITS.TITLE_MAX);
  const content = rawContent.trim().slice(0, BLUEPRINT_LIMITS.CONTENT_MAX);
  const summary = clampString(
    rawSummary || 'Criação inicial da página',
    BLUEPRINT_LIMITS.SUMMARY_MAX
  );
  const language = normalizeLanguageCode(rawLanguage);

  if (!title) {
    throw new Error('O título da página é obrigatório.');
  }
  if (!content) {
    throw new Error('O conteúdo da página é obrigatório.');
  }

  const slug = slugifyWikiTitle(title);
  if (!BLUEPRINT_LIMITS.ID_PATTERN.test(slug)) {
    throw new Error('Título inválido para geração de identificador.');
  }

  const pageRef = doc(db, 'pages', slug);
  try {
    const existing = await getDoc(pageRef);
    if (existing.exists()) {
      throw new Error(
        `Já existe uma página com o identificador "${slug}". Escolha outro título ou edite a página existente.`
      );
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Já existe')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, `pages/${slug}`);
  }

  const authorName = getSafeAuthorName(user);
  const revisionRef = doc(db, 'pages', slug, 'revisions', 'v1');
  const editLogId = `${slug}_v1`.slice(0, BLUEPRINT_LIMITS.ID_MAX);
  const userEditRef = doc(db, 'users', user.uid, 'edits', editLogId);
  const batch = writeBatch(db);

  batch.set(pageRef, {
    title,
    slug,
    content,
    summary,
    language,
    authorId: user.uid,
    authorName,
    lastEditorId: user.uid,
    lastEditorName: authorName,
    version: 1,
    isPublished: true,
    isLocked: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(revisionRef, {
    pageId: slug,
    version: 1,
    title,
    content,
    summary,
    editorId: user.uid,
    editorName: authorName,
    isPublished: true,
    createdAt: serverTimestamp(),
  });

  batch.set(userEditRef, {
    uid: user.uid,
    pageId: slug,
    pageTitle: title,
    version: 1,
    summary,
    action: 'create',
    language,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return slug;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `pages/${slug}`);
  }
}

export async function updateWikiPage(
  user: User,
  page: WikiPage,
  rawTitle: string,
  rawContent: string,
  rawSummary: string,
  rawLanguage?: string,
  actionType: 'edit' | 'restore' = 'edit'
): Promise<void> {
  const title = clampString(rawTitle, BLUEPRINT_LIMITS.TITLE_MAX);
  const content = rawContent.trim().slice(0, BLUEPRINT_LIMITS.CONTENT_MAX);
  const summary = clampString(
    rawSummary || 'Atualização do artigo',
    BLUEPRINT_LIMITS.SUMMARY_MAX
  );
  const language = normalizeLanguageCode(rawLanguage ?? page.language ?? 'PT');

  if (!title) {
    throw new Error('O título da página é obrigatório.');
  }
  if (!content) {
    throw new Error('O conteúdo da página é obrigatório.');
  }

  const nextVersion = page.version + 1;
  const editorName = getSafeAuthorName(user);
  const pageRef = doc(db, 'pages', page.slug);
  const revisionRef = doc(db, 'pages', page.slug, 'revisions', `v${nextVersion}`);
  const editLogId = `${page.slug}_v${nextVersion}`.slice(
    0,
    BLUEPRINT_LIMITS.ID_MAX
  );
  const userEditRef = doc(db, 'users', user.uid, 'edits', editLogId);
  const batch = writeBatch(db);

  batch.update(pageRef, {
    title,
    content,
    summary,
    language,
    lastEditorId: user.uid,
    lastEditorName: editorName,
    version: nextVersion,
    updatedAt: serverTimestamp(),
  });

  batch.set(revisionRef, {
    pageId: page.slug,
    version: nextVersion,
    title,
    content,
    summary,
    editorId: user.uid,
    editorName,
    isPublished: true,
    createdAt: serverTimestamp(),
  });

  batch.set(userEditRef, {
    uid: user.uid,
    pageId: page.slug,
    pageTitle: title,
    version: nextVersion,
    summary,
    action: actionType,
    language,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `pages/${page.slug}`);
  }
}

export async function togglePageLock(
  actor: User,
  actorRole: WikiRoleName,
  page: WikiPage,
  isLocked: boolean
): Promise<void> {
  const path = `pages/${page.slug}`;
  const actorName = getSafeAuthorName(actor);
  const batch = writeBatch(db);

  batch.update(doc(db, 'pages', page.slug), {
    isLocked,
    lastEditorId: actor.uid,
    lastEditorName: actorName,
    updatedAt: serverTimestamp(),
  });

  if (page.authorId && page.authorId !== actor.uid) {
    const messageId = createUniqueMessageId('dec');
    const talkRef = doc(db, 'user_talks', page.authorId, 'messages', messageId);
    const topic = clampString(
      isLocked
        ? `Proteção de página: ${page.title}`
        : `Desproteção de página: ${page.title}`,
      BLUEPRINT_LIMITS.TALK_TOPIC_MAX
    );
    const body = clampString(
      `**Decisão administrativa (${ROLE_DISPLAY_PT[actorRole]}):** ${actorName}\n\nA página [[${page.title}]] de sua autoria foi **${isLocked ? 'protegida' : 'desprotegida'}** contra edições de editores comuns.`,
      BLUEPRINT_LIMITS.TALK_BODY_MAX
    );
    batch.set(talkRef, {
      targetUserId: page.authorId,
      authorId: actor.uid,
      authorName: actorName,
      topic,
      body,
      isVisible: true,
      messageType: 'decision',
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWikiPage(
  page: WikiPage,
  revisions: WikiRevision[],
  staffContext?: { actor: User; actorRole: WikiRoleName }
): Promise<void> {
  const batch = writeBatch(db);
  for (const rev of revisions) {
    batch.delete(doc(db, 'pages', page.slug, 'revisions', rev.id));
  }
  batch.delete(doc(db, 'pages', page.slug));

  if (
    staffContext &&
    page.authorId &&
    page.authorId !== staffContext.actor.uid
  ) {
    const actorName = getSafeAuthorName(staffContext.actor);
    const messageId = createUniqueMessageId('dec');
    const talkRef = doc(db, 'user_talks', page.authorId, 'messages', messageId);
    batch.set(talkRef, {
      targetUserId: page.authorId,
      authorId: staffContext.actor.uid,
      authorName: actorName,
      topic: clampString(
        `Exclusão de página: ${page.title}`,
        BLUEPRINT_LIMITS.TALK_TOPIC_MAX
      ),
      body: clampString(
        `**Decisão administrativa (${ROLE_DISPLAY_PT[staffContext.actorRole]}):** ${actorName}\n\nA página **${page.title}** (/${page.slug}) de sua autoria foi removida pela moderação.`,
        BLUEPRINT_LIMITS.TALK_BODY_MAX
      ),
      isVisible: true,
      messageType: 'decision',
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `pages/${page.slug}`);
  }
}

export async function deletePersonalAccountData(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }

  try {
    window.localStorage.removeItem('minimowiki_first_article_seeded');
    window.localStorage.removeItem('minimowiki_privacy_consent_v1');
  } catch {
    // Ignore storage access errors in restricted frames
  }

  try {
    await deleteUser(user);
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code === 'auth/requires-recent-login') {
      try {
        await reauthenticateWithPopup(user, googleProvider);
        await deleteUser(user);
        return;
      } catch {
        await signOut(auth);
        return;
      }
    }
    await signOut(auth);
  }
}
