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
  getDocFromServer,
  getDocs,
  limit,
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
import { buildDeterministicCaseId } from './sockpuppetCheck';
import {
  BOT_ACTOR_DISPLAY_NAME,
  buildBotTalkNotificationPayload,
  getUnnotifiedBotFindings,
  inspectArticleWithBots,
  prependBotTemplatesToContent,
  type BotFinding,
  type WikiBotRuleId,
} from './wikiBots';
import { sanitizeRestrictedLinksInText } from './wikimediaNetwork';
import {
  buildWikiPageSlug,
  extractUserCitationsFromText,
} from './wikiParser';
import {
  diffDetectedAdminNotices,
  type DetectedAdminNotice,
} from './wikiTemplates';
import type {
  AccountCheckRecord,
  AdminUserTalkEntry,
  SockpuppetCaseRecord,
  SockpuppetVerdict,
  TalkMessage,
  UserAccount,
  UserBlockRecord,
  UserEditRecord,
  WikiConfig,
  WikiExtensionKey,
  WikiExtensionsConfig,
  WikiPage,
  WikiRevision,
  WikiRoleName,
  WikiRoleRecord,
  WikiThemeId,
  WikiUserDirectoryEntry,
} from '../types/wiki';

export const DEFAULT_WIKI_CONFIG: WikiConfig = {
  siteSubtitle: 'De MinimoWiki, a enciclopédia mínima',
  welcomeNotice: '',
  restrictEditsToStaff: false,
  updatedBy: '',
  updatedByName: '',
  updatedAt: null,
};

export const DEFAULT_WIKI_EXTENSIONS: WikiExtensionsConfig = {
  categories: true,
  newPageLink: true,
  randomArticleLink: true,
  recentArticlesLink: true,
  userPageLink: true,
  sidebarCategoriesList: true,
  sidebarPagesList: true,
  sidebarLanguagesList: true,
  navigationMenu: true,
  searchBox: true,
  templates: true,
  botVerification: true,
  themes: true,
  defaultTheme: 'editorial',
  updatedBy: '',
  updatedByName: '',
  updatedAt: null,
};

const ROLE_DISPLAY_PT: Record<WikiRoleName, string> = {
  editor: 'Editor',
  burocrata: 'Burocrata',
  administrador: 'Administrador',
};

function stripUnsafeControlChars(value: string): string {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, '');
}

function clampString(value: string, maxLength: number): string {
  return stripUnsafeControlChars(value).trim().slice(0, maxLength);
}

function assertValidDocId(id: string, label = 'identificador'): string {
  const clean = id.trim();
  if (!BLUEPRINT_LIMITS.ID_PATTERN.test(clean) || clean.length > BLUEPRINT_LIMITS.ID_MAX) {
    throw new Error(`Formato inválido de ${label}.`);
  }
  return clean;
}

export const WIKI_THEME_IDS: readonly WikiThemeId[] = [
  'editorial',
  'archival',
  'slate',
  'dark',
  'win1',
  'win31',
  'win95',
  'win98',
  'winme',
  'win2k',
  'stardew',
  'genshin',
  'repo',
  'halflife',
  'mario',
] as const;

export function normalizeWikiThemeId(raw: unknown): WikiThemeId {
  if (typeof raw === 'string' && (WIKI_THEME_IDS as readonly string[]).includes(raw)) {
    return raw as WikiThemeId;
  }
  return 'editorial';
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

  try {
    await recordAccountCheckSignal(user, displayName);
  } catch {
    // Non-blocking: login continues even if browser blocks storage or crypto APIs
  }

  return isFirstLogin;
}

const DEVICE_TOKEN_STORAGE_KEY = 'minimowiki_device_id_v1';
let memoryFallbackDeviceToken: string | null = null;

function sha256FallbackHex(input: string): string {
  const utf8 = unescape(encodeURIComponent(input));
  const bytes: number[] = [];
  for (let i = 0; i < utf8.length; i += 1) {
    bytes.push(utf8.charCodeAt(i));
  }
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while ((bytes.length % 64) !== 56) {
    bytes.push(0);
  }
  const highBits = Math.floor(bitLen / 0x100000000);
  const lowBits = bitLen >>> 0;
  for (let i = 3; i >= 0; i -= 1) bytes.push((highBits >>> (i * 8)) & 0xff);
  for (let i = 3; i >= 0; i -= 1) bytes.push((lowBits >>> (i * 8)) & 0xff);

  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
    0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
    0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
    0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
    0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
    0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < bytes.length; offset += 64) {
    const W = new Array<number>(64);
    for (let i = 0; i < 16; i += 1) {
      const idx = offset + i * 4;
      W[i] =
        ((bytes[idx] << 24) |
          (bytes[idx + 1] << 16) |
          (bytes[idx + 2] << 8) |
          bytes[idx + 3]) >>>
        0;
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 =
        rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 =
        rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return H.map((word) => word.toString(16).padStart(8, '0')).join('');
}

async function computeSha256Hex(value: string): Promise<string> {
  try {
    if (
      typeof window !== 'undefined' &&
      window.crypto &&
      window.crypto.subtle
    ) {
      const encoded = new TextEncoder().encode(value);
      const buffer = await window.crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(buffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fall through to deterministic JS SHA-256
  }
  return sha256FallbackHex(value);
}

function getOrCreateLocalDeviceToken(): string {
  try {
    const existing = window.localStorage.getItem(DEVICE_TOKEN_STORAGE_KEY);
    if (existing && existing.length >= 16) {
      return existing;
    }
    const generated =
      typeof window.crypto?.randomUUID === 'function'
        ? window.crypto.randomUUID()
        : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}_${Math.random().toString(36).slice(2)}`;
    window.localStorage.setItem(DEVICE_TOKEN_STORAGE_KEY, generated);
    return generated;
  } catch {
    if (!memoryFallbackDeviceToken) {
      memoryFallbackDeviceToken = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`;
    }
    return memoryFallbackDeviceToken;
  }
}

function getCoarseUserAgentSummary(): string {
  if (typeof navigator === 'undefined') return 'Navegador padrão';
  const ua = navigator.userAgent || '';
  let browser = 'Navegador';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/OPR\//i.test(ua)) browser = 'Opera';
  else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = 'Chrome';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  else if (/Safari\//i.test(ua) && !/Chrome/i.test(ua)) browser = 'Safari';

  let os = 'Desktop';
  if (/Android/i.test(ua)) os = 'Android';
  else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  return clampString(`${browser} / ${os}`, BLUEPRINT_LIMITS.USER_AGENT_SUMMARY_MAX) || 'Navegador';
}

async function recordAccountCheckSignal(
  user: User,
  displayName: string
): Promise<void> {
  const path = `account_checks/${user.uid}`;
  const checkRef = doc(db, 'account_checks', user.uid);

  const deviceToken = getOrCreateLocalDeviceToken();
  const userAgentSummary = getCoarseUserAgentSummary();
  const timezone =
    clampString(
      Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      BLUEPRINT_LIMITS.TIMEZONE_MAX
    ) || 'UTC';
  const browserLocale =
    clampString(
      (typeof navigator !== 'undefined' ? navigator.language : '') || 'pt-BR',
      BLUEPRINT_LIMITS.BROWSER_LOCALE_MAX
    ) || 'pt-BR';

  const screenDesc =
    typeof window !== 'undefined' && window.screen
      ? `${window.screen.width}x${window.screen.height}x${window.screen.colorDepth}`
      : 'unknown';
  const cores =
    typeof navigator !== 'undefined' && navigator.hardwareConcurrency
      ? String(navigator.hardwareConcurrency)
      : 'unknown';

  const deviceTokenHash = await computeSha256Hex(
    `minimowiki_device_v1:${deviceToken}`
  );
  const environmentHash = await computeSha256Hex(
    `minimowiki_env_v1:${userAgentSummary}|${timezone}|${browserLocale}|${screenDesc}|${cores}`
  );

  try {
    const snap = await getDoc(checkRef);
    if (!snap.exists()) {
      await setDoc(checkRef, {
        uid: user.uid,
        displayName,
        deviceTokenHash,
        environmentHash,
        userAgentSummary,
        timezone,
        browserLocale,
        checkStatus: 'active',
        accountCreatedAt: serverTimestamp(),
        lastSeenAt: serverTimestamp(),
      });
    } else {
      await updateDoc(checkRef, {
        displayName,
        deviceTokenHash,
        environmentHash,
        userAgentSummary,
        timezone,
        browserLocale,
        lastSeenAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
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
  const bio = sanitizeRestrictedLinksInText(rawBio)
    .sanitized.trim()
    .slice(0, BLUEPRINT_LIMITS.BIO_MAX);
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
  const safeTargetId = assertValidDocId(targetUserId, 'usuário');
  const path = `user_talks/${safeTargetId}/messages`;
  const talkQuery = query(
    collection(db, 'user_talks', safeTargetId, 'messages'),
    where('isVisible', '==', true),
    limit(100)
  );

  return onSnapshot(
    talkQuery,
    (snapshot) => {
      const items: TalkMessage[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          targetUserId: String(data.targetUserId ?? safeTargetId),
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

export async function fetchAllUsersTalkOverview(
  targetUsers: Array<{
    uid: string;
    displayName: string;
    role: WikiRoleName;
  }>
): Promise<{
  entries: AdminUserTalkEntry[];
  countByUser: Record<string, number>;
}> {
  const uniqueUsers = new Map<
    string,
    { uid: string; displayName: string; role: WikiRoleName }
  >();
  for (const user of targetUsers) {
    if (
      user.uid &&
      user.uid.length <= BLUEPRINT_LIMITS.ID_MAX &&
      BLUEPRINT_LIMITS.ID_PATTERN.test(user.uid) &&
      !uniqueUsers.has(user.uid)
    ) {
      uniqueUsers.set(user.uid, user);
    }
  }

  const boundedUsers = Array.from(uniqueUsers.values()).slice(0, 60);
  const entries: AdminUserTalkEntry[] = [];
  const countByUser: Record<string, number> = {};

  const batchSize = 10;
  for (let i = 0; i < boundedUsers.length; i += batchSize) {
    const batch = boundedUsers.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map(async (target) => {
        const path = `user_talks/${target.uid}/messages`;
        try {
          const snap = await getDocs(
            query(
              collection(db, 'user_talks', target.uid, 'messages'),
              where('isVisible', '==', true),
              limit(25)
            )
          );
          const list: AdminUserTalkEntry[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              targetUserId: String(data.targetUserId ?? target.uid),
              targetUserName: target.displayName,
              targetUserRole: target.role,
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
          return { uid: target.uid, list };
        } catch (error) {
          handleFirestoreError(error, OperationType.LIST, path);
        }
      })
    );

    for (const res of batchResults) {
      countByUser[res.uid] = res.list.length;
      entries.push(...res.list);
    }
  }

  entries.sort((a, b) => {
    const tA = a.createdAt ? a.createdAt.toMillis() : 0;
    const tB = b.createdAt ? b.createdAt.toMillis() : 0;
    return tB - tA;
  });

  return { entries, countByUser };
}

function normalizeCitationLookup(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchRoleDirectoryEntries(): Promise<WikiUserDirectoryEntry[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'roles'),
        where('role', 'in', ['editor', 'burocrata', 'administrador']),
        limit(200)
      )
    );
    return snap.docs.map((d) => {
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
      };
    });
  } catch {
    return [];
  }
}

export function resolveCitedUsersFromDirectory(
  citedNames: string[],
  directory: WikiUserDirectoryEntry[]
): WikiUserDirectoryEntry[] {
  if (citedNames.length === 0 || directory.length === 0) return [];
  const exactMap = new Map<string, WikiUserDirectoryEntry>();
  const slugHandleMap = new Map<string, WikiUserDirectoryEntry>();
  const firstWordCounts = new Map<string, number>();
  const firstWordMap = new Map<string, WikiUserDirectoryEntry>();

  for (const entry of directory) {
    if (!entry.uid || !entry.displayName) continue;
    const norm = normalizeCitationLookup(entry.displayName);
    if (norm && !exactMap.has(norm)) {
      exactMap.set(norm, entry);
    }
    const uidNorm = normalizeCitationLookup(entry.uid);
    if (uidNorm && !exactMap.has(uidNorm)) {
      exactMap.set(uidNorm, entry);
    }
    const compact = norm.replace(/[^a-z0-9._-]+/g, '');
    if (compact && !slugHandleMap.has(compact)) {
      slugHandleMap.set(compact, entry);
    }
    const dotCompact = norm.replace(/\s+/g, '.');
    if (dotCompact && !slugHandleMap.has(dotCompact)) {
      slugHandleMap.set(dotCompact, entry);
    }
    const firstWord = norm.split(' ')[0] ?? '';
    if (firstWord.length >= 2) {
      firstWordCounts.set(firstWord, (firstWordCounts.get(firstWord) ?? 0) + 1);
      firstWordMap.set(firstWord, entry);
    }
  }

  const matched = new Map<string, WikiUserDirectoryEntry>();
  for (const rawName of citedNames) {
    const key = normalizeCitationLookup(rawName);
    if (!key) continue;
    const compactKey = key.replace(/[^a-z0-9._-]+/g, '');
    const hit =
      exactMap.get(key) ??
      slugHandleMap.get(key) ??
      slugHandleMap.get(compactKey) ??
      ((firstWordCounts.get(key) ?? 0) === 1 ? firstWordMap.get(key) : undefined);

    if (hit && !matched.has(hit.uid)) {
      matched.set(hit.uid, hit);
    }
  }

  return Array.from(matched.values());
}

export async function notifyCitedUsersForAction(
  actor: User,
  citedNames: string[],
  context:
    | {
        kind: 'article';
        slug: string;
        pageTitle: string;
        fromVersion: number;
        toVersion: number;
        summary?: string;
      }
    | {
        kind: 'talk';
        talkOwnerUid: string;
        talkTopic: string;
        excerpt?: string;
      },
  userDirectory?: WikiUserDirectoryEntry[]
): Promise<string[]> {
  if (!citedNames.length || !actor.email) return [];

  const mergedDirectory = new Map<string, WikiUserDirectoryEntry>();
  for (const item of userDirectory ?? []) {
    if (item.uid) mergedDirectory.set(item.uid, item);
  }
  const fetchedRoles = await fetchRoleDirectoryEntries();
  for (const item of fetchedRoles) {
    if (!mergedDirectory.has(item.uid)) {
      mergedDirectory.set(item.uid, item);
    }
  }

  const recipients = resolveCitedUsersFromDirectory(
    citedNames,
    Array.from(mergedDirectory.values())
  ).filter((target) => {
    if (target.uid === actor.uid) return false;
    if (context.kind === 'talk' && target.uid === context.talkOwnerUid) {
      return false;
    }
    return true;
  });

  if (recipients.length === 0) return [];

  const actorName = getSafeAuthorName(actor);
  const limitedRecipients = recipients.slice(0, 20);
  const batch = writeBatch(db);

  for (const target of limitedRecipients) {
    const messageId = createUniqueMessageId('cit');
    const talkRef = doc(db, 'user_talks', target.uid, 'messages', messageId);

    const topic =
      context.kind === 'article'
        ? clampString(
            `Citação em artigo: ${context.pageTitle}`,
            BLUEPRINT_LIMITS.TALK_TOPIC_MAX
          )
        : clampString(
            `Citação em discussão: ${context.talkTopic}`,
            BLUEPRINT_LIMITS.TALK_TOPIC_MAX
          );

    const rawBody =
      context.kind === 'article'
        ? [
            `O colaborador **${actorName}** citou você no artigo [[${context.pageTitle}]] (versão v${context.toVersion}).`,
            `[[Especial:Diff/${context.slug}/${context.fromVersion}/${context.toVersion}|Comparar revisão da citação (v${context.fromVersion} → v${context.toVersion})]]`,
            context.summary ? `Resumo da edição: ${context.summary}` : '',
          ]
            .filter(Boolean)
            .join('\n\n')
        : [
            `O colaborador **${actorName}** citou você no tópico «${context.talkTopic}».`,
            context.excerpt
              ? `Trecho citado:\n> ${context.excerpt.replace(/\n+/g, ' ').slice(0, 320)}`
              : '',
          ]
            .filter(Boolean)
            .join('\n\n');

    const body = clampString(
      sanitizeRestrictedLinksInText(rawBody).sanitized,
      BLUEPRINT_LIMITS.TALK_BODY_MAX
    );

    batch.set(talkRef, {
      targetUserId: target.uid,
      authorId: actor.uid,
      authorName: actorName,
      topic,
      body,
      isVisible: true,
      messageType: 'comment',
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return limitedRecipients.map((r) => r.displayName);
  } catch (err) {
    console.warn('[MinimoWiki] Não foi possível notificar usuários citados:', err);
    return [];
  }
}

export async function postUserTalkMessage(
  author: User,
  targetUserId: string,
  rawTopic: string,
  rawBody: string,
  options?: {
    userDirectory?: WikiUserDirectoryEntry[];
    onUsersCited?: (names: string[]) => void;
  }
): Promise<void> {
  const safeTargetId = assertValidDocId(targetUserId, 'usuário');
  const topic = clampString(
    sanitizeRestrictedLinksInText(rawTopic).sanitized,
    BLUEPRINT_LIMITS.TALK_TOPIC_MAX
  );
  const body = stripUnsafeControlChars(
    sanitizeRestrictedLinksInText(rawBody).sanitized
  )
    .trim()
    .slice(0, BLUEPRINT_LIMITS.TALK_BODY_MAX);

  if (!topic) {
    throw new Error('Informe o assunto do tópico.');
  }
  if (!body) {
    throw new Error('Escreva a mensagem antes de publicar.');
  }

  const messageId = createUniqueMessageId('msg');
  const path = `user_talks/${safeTargetId}/messages/${messageId}`;
  const authorName = getSafeAuthorName(author);

  try {
    await setDoc(doc(db, 'user_talks', safeTargetId, 'messages', messageId), {
      targetUserId: safeTargetId,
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

  const citedNames = extractUserCitationsFromText(`${topic}\n${body}`);
  if (citedNames.length > 0) {
    const notified = await notifyCitedUsersForAction(
      author,
      citedNames,
      {
        kind: 'talk',
        talkOwnerUid: safeTargetId,
        talkTopic: topic,
        excerpt: body,
      },
      options?.userDirectory
    );
    if (notified.length > 0) {
      options?.onUsersCited?.(notified);
    }
  }
}

export async function publishStaffDecision(
  actor: User,
  actorRole: WikiRoleName,
  targetUserId: string,
  rawTopic: string,
  rawBody: string
): Promise<void> {
  const safeTargetId = assertValidDocId(targetUserId, 'usuário');
  const topic = clampString(rawTopic, BLUEPRINT_LIMITS.TALK_TOPIC_MAX);
  const body = stripUnsafeControlChars(rawBody)
    .trim()
    .slice(0, BLUEPRINT_LIMITS.TALK_BODY_MAX);

  if (!topic) {
    throw new Error('Informe o título da decisão.');
  }
  if (!body) {
    throw new Error('Descreva a decisão administrativa.');
  }

  const messageId = createUniqueMessageId('dec');
  const path = `user_talks/${safeTargetId}/messages/${messageId}`;
  const actorName = getSafeAuthorName(actor);
  const formattedBody = `**Decisão emitida por (${ROLE_DISPLAY_PT[actorRole]}):** ${actorName}\n\n${body}`.slice(
    0,
    BLUEPRINT_LIMITS.TALK_BODY_MAX
  );

  try {
    await setDoc(doc(db, 'user_talks', safeTargetId, 'messages', messageId), {
      targetUserId: safeTargetId,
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
  const safeTargetId = assertValidDocId(targetUserId, 'usuário');
  const safeMsgId = assertValidDocId(messageId, 'mensagem');
  const path = `user_talks/${safeTargetId}/messages/${safeMsgId}`;
  try {
    await deleteDoc(doc(db, 'user_talks', safeTargetId, 'messages', safeMsgId));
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

export function subscribeToAccountChecks(
  onData: (checks: AccountCheckRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const checksQuery = query(
    collection(db, 'account_checks'),
    where('checkStatus', '==', 'active')
  );

  return onSnapshot(
    checksQuery,
    (snapshot) => {
      const items: AccountCheckRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          uid: String(data.uid ?? d.id),
          displayName: String(data.displayName ?? 'Colaborador'),
          deviceTokenHash: String(data.deviceTokenHash ?? ''),
          environmentHash: String(data.environmentHash ?? ''),
          userAgentSummary: String(data.userAgentSummary ?? 'Navegador'),
          timezone: String(data.timezone ?? 'UTC'),
          browserLocale: String(data.browserLocale ?? 'pt-BR'),
          checkStatus: 'active',
          accountCreatedAt: data.accountCreatedAt ?? null,
          lastSeenAt: data.lastSeenAt ?? null,
        };
      });
      items.sort((a, b) => {
        const tA = a.lastSeenAt ? a.lastSeenAt.toMillis() : 0;
        const tB = b.lastSeenAt ? b.lastSeenAt.toMillis() : 0;
        return tB - tA;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'account_checks');
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

const VALID_SOCKPUPPET_VERDICTS: SockpuppetVerdict[] = [
  'investigating',
  'confirmed',
  'inconclusive',
  'unrelated',
];

export function subscribeToSockpuppetCases(
  onData: (cases: SockpuppetCaseRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const casesQuery = query(
    collection(db, 'sockpuppet_cases'),
    where('verdict', 'in', VALID_SOCKPUPPET_VERDICTS)
  );

  return onSnapshot(
    casesQuery,
    (snapshot) => {
      const items: SockpuppetCaseRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        const verdictVal = data.verdict;
        const verdict: SockpuppetVerdict = VALID_SOCKPUPPET_VERDICTS.includes(
          verdictVal
        )
          ? (verdictVal as SockpuppetVerdict)
          : 'investigating';
        const roleVal = data.checkedByRole;
        const checkedByRole: 'burocrata' | 'administrador' =
          roleVal === 'administrador' ? 'administrador' : 'burocrata';
        return {
          caseId: String(data.caseId ?? d.id),
          primaryUid: String(data.primaryUid ?? ''),
          primaryName: String(data.primaryName ?? 'Colaborador'),
          suspectedUid: String(data.suspectedUid ?? ''),
          suspectedName: String(data.suspectedName ?? 'Colaborador'),
          verdict,
          confidenceScore: Math.max(
            0,
            Math.min(100, Math.round(Number(data.confidenceScore ?? 0)))
          ),
          evidenceSummary: String(data.evidenceSummary ?? ''),
          checkedBy: String(data.checkedBy ?? ''),
          checkedByName: String(data.checkedByName ?? 'Moderador'),
          checkedByRole,
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });
      items.sort((a, b) => {
        const tA = a.updatedAt ? a.updatedAt.toMillis() : 0;
        const tB = b.updatedAt ? b.updatedAt.toMillis() : 0;
        return tB - tA;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'sockpuppet_cases');
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function saveSockpuppetCase(params: {
  actor: User;
  actorRole: WikiRoleName;
  primaryUid: string;
  primaryName: string;
  suspectedUid: string;
  suspectedName: string;
  verdict: SockpuppetVerdict;
  confidenceScore: number;
  evidenceSummary: string;
  notifyConfirmedOnTalk?: boolean;
}): Promise<string> {
  const {
    actor,
    actorRole,
    primaryUid,
    primaryName,
    suspectedUid,
    suspectedName,
    verdict,
    confidenceScore,
    evidenceSummary,
    notifyConfirmedOnTalk = false,
  } = params;

  if (actorRole !== 'burocrata' && actorRole !== 'administrador') {
    throw new Error('Apenas administradores e burocratas podem registrar verificações.');
  }
  if (!primaryUid || !suspectedUid || primaryUid === suspectedUid) {
    throw new Error('Selecione duas contas distintas para comparação.');
  }

  const clampedSummary = clampString(
    evidenceSummary,
    BLUEPRINT_LIMITS.EVIDENCE_SUMMARY_MAX
  );
  if (!clampedSummary) {
    throw new Error('Descreva o resumo técnico ou justificativa da verificação.');
  }

  const safePrimaryName =
    clampString(primaryName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX) || 'Conta A';
  const safeSuspectedName =
    clampString(suspectedName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX) || 'Conta B';
  const actorName = getSafeAuthorName(actor);
  const safeScore = Math.max(0, Math.min(100, Math.round(confidenceScore)));
  const caseId = buildDeterministicCaseId(primaryUid, suspectedUid);
  const caseRef = doc(db, 'sockpuppet_cases', caseId);

  let exists = false;
  try {
    const snap = await getDoc(caseRef);
    exists = snap.exists();
  } catch {
    exists = false;
  }

  const batch = writeBatch(db);
  if (exists) {
    batch.update(caseRef, {
      verdict,
      confidenceScore: safeScore,
      evidenceSummary: clampedSummary,
      checkedBy: actor.uid,
      checkedByName: actorName,
      checkedByRole: actorRole,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(caseRef, {
      caseId,
      primaryUid,
      primaryName: safePrimaryName,
      suspectedUid,
      suspectedName: safeSuspectedName,
      verdict,
      confidenceScore: safeScore,
      evidenceSummary: clampedSummary,
      checkedBy: actor.uid,
      checkedByName: actorName,
      checkedByRole: actorRole,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  if (notifyConfirmedOnTalk && verdict === 'confirmed') {
    const messageId = createUniqueMessageId('dec');
    const talkRef = doc(db, 'user_talks', suspectedUid, 'messages', messageId);
    batch.set(talkRef, {
      targetUserId: suspectedUid,
      authorId: actor.uid,
      authorName: actorName,
      topic: clampString(
        'Verificação de conta: uso irregular de conta fantoche',
        BLUEPRINT_LIMITS.TALK_TOPIC_MAX
      ),
      body: clampString(
        `**Decisão administrativa (${ROLE_DISPLAY_PT[actorRole]}):** ${actorName}\n\nEm verificação técnica na administração do MinimoWiki (índice ${safeScore}%), esta conta foi identificada como possível conta fantoche vinculada a **${safePrimaryName}**.\n\n**Resumo:** ${clampedSummary}`,
        BLUEPRINT_LIMITS.TALK_BODY_MAX
      ),
      isVisible: true,
      messageType: 'decision',
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return caseId;
  } catch (error) {
    handleFirestoreError(
      error,
      exists ? OperationType.UPDATE : OperationType.CREATE,
      `sockpuppet_cases/${caseId}`
    );
  }
}

export async function deleteSockpuppetCase(caseId: string): Promise<void> {
  const path = `sockpuppet_cases/${caseId}`;
  try {
    await deleteDoc(doc(db, 'sockpuppet_cases', caseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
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
  const welcomeNotice = sanitizeRestrictedLinksInText(rawNotice)
    .sanitized.trim()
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

function parseWikiExtensionsData(
  data: Record<string, unknown> | undefined
): WikiExtensionsConfig {
  if (!data) return DEFAULT_WIKI_EXTENSIONS;
  return {
    categories:
      typeof data.categories === 'boolean' ? data.categories : true,
    newPageLink:
      typeof data.newPageLink === 'boolean' ? data.newPageLink : true,
    randomArticleLink:
      typeof data.randomArticleLink === 'boolean'
        ? data.randomArticleLink
        : true,
    recentArticlesLink:
      typeof data.recentArticlesLink === 'boolean'
        ? data.recentArticlesLink
        : true,
    userPageLink:
      typeof data.userPageLink === 'boolean' ? data.userPageLink : true,
    sidebarCategoriesList:
      typeof data.sidebarCategoriesList === 'boolean'
        ? data.sidebarCategoriesList
        : true,
    sidebarPagesList:
      typeof data.sidebarPagesList === 'boolean'
        ? data.sidebarPagesList
        : true,
    sidebarLanguagesList:
      typeof data.sidebarLanguagesList === 'boolean'
        ? data.sidebarLanguagesList
        : true,
    navigationMenu:
      typeof data.navigationMenu === 'boolean' ? data.navigationMenu : true,
    searchBox:
      typeof data.searchBox === 'boolean' ? data.searchBox : true,
    templates:
      typeof data.templates === 'boolean' ? data.templates : true,
    botVerification:
      typeof data.botVerification === 'boolean'
        ? data.botVerification
        : true,
    themes: typeof data.themes === 'boolean' ? data.themes : true,
    defaultTheme: normalizeWikiThemeId(data.defaultTheme),
    updatedBy: String(data.updatedBy ?? ''),
    updatedByName: String(data.updatedByName ?? ''),
    updatedAt: (data.updatedAt as Timestamp | null) ?? null,
  };
}

export function loadAndSubscribeWikiExtensions(
  onLoaded: (extensions: WikiExtensionsConfig) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'wiki_extensions/settings';
  const extRef = doc(db, 'wiki_extensions', 'settings');
  let cancelled = false;
  let unsubSnapshot: (() => void) | null = null;

  void getDocFromServer(extRef)
    .then((initialSnap) => {
      if (cancelled) return;
      onLoaded(
        initialSnap.exists()
          ? parseWikiExtensionsData(
              initialSnap.data() as Record<string, unknown>
            )
          : DEFAULT_WIKI_EXTENSIONS
      );

      unsubSnapshot = onSnapshot(
        extRef,
        (snap) => {
          if (cancelled) return;
          onLoaded(
            snap.exists()
              ? parseWikiExtensionsData(snap.data() as Record<string, unknown>)
              : DEFAULT_WIKI_EXTENSIONS
          );
        },
        (error) => {
          if (cancelled) return;
          try {
            handleFirestoreError(error, OperationType.GET, path);
          } catch (wrapped) {
            onError(
              wrapped instanceof Error ? wrapped : new Error(String(wrapped))
            );
          }
        }
      );
    })
    .catch((error) => {
      if (cancelled) return;
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(
          wrapped instanceof Error ? wrapped : new Error(String(wrapped))
        );
      }
    });

  return () => {
    cancelled = true;
    if (unsubSnapshot) {
      unsubSnapshot();
    }
  };
}

export async function saveWikiExtensions(
  actor: User,
  actorRole: WikiRoleName,
  flags: Record<WikiExtensionKey, boolean>,
  defaultTheme: WikiThemeId = 'editorial'
): Promise<void> {
  if (actorRole !== 'burocrata' && actorRole !== 'administrador') {
    throw new Error(
      'Apenas burocratas e administradores podem ativar ou desativar extensões.'
    );
  }
  const path = 'wiki_extensions/settings';
  const updatedByName = getSafeAuthorName(actor);

  try {
    await setDoc(doc(db, 'wiki_extensions', 'settings'), {
      categories: Boolean(flags.categories),
      newPageLink: Boolean(flags.newPageLink),
      randomArticleLink: Boolean(flags.randomArticleLink),
      recentArticlesLink: Boolean(flags.recentArticlesLink),
      userPageLink: Boolean(flags.userPageLink),
      sidebarCategoriesList: Boolean(flags.sidebarCategoriesList),
      sidebarPagesList: Boolean(flags.sidebarPagesList),
      sidebarLanguagesList: Boolean(flags.sidebarLanguagesList),
      navigationMenu: Boolean(flags.navigationMenu),
      searchBox: Boolean(flags.searchBox),
      templates: Boolean(flags.templates),
      botVerification: Boolean(flags.botVerification),
      themes: Boolean(flags.themes),
      defaultTheme: normalizeWikiThemeId(defaultTheme),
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
      'PT',
      { skipAutoBotCheck: true }
    );
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Já existe')) {
      return false;
    }
    throw error;
  }
}

export interface BotPageExecutionResult {
  slug: string;
  title: string;
  authorId: string;
  authorName: string;
  status: 'clean' | 'updated' | 'skipped-duplicate' | 'error';
  findingsCount: number;
  addedTemplates: string[];
  skippedPageTemplates: string[];
  talkNotified: boolean;
  skippedTalkDuplicate: boolean;
  errorMessage?: string;
}

export interface BotBatchExecutionResult {
  scannedCount: number;
  cleanCount: number;
  updatedPagesCount: number;
  notifiedTalksCount: number;
  skippedDuplicatesCount: number;
  errorCount: number;
  results: BotPageExecutionResult[];
}

export async function fetchUserTalkMessagesOnce(
  targetUserId: string
): Promise<TalkMessage[]> {
  if (!targetUserId) return [];
  const path = `user_talks/${targetUserId}/messages`;
  const talkQuery = query(
    collection(db, 'user_talks', targetUserId, 'messages'),
    where('isVisible', '==', true)
  );
  try {
    const snapshot = await getDocs(talkQuery);
    return snapshot.docs.map((d) => {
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
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function runBotVerificationForPage(params: {
  actor: User;
  page: WikiPage;
  existingTalkMessages?: TalkMessage[];
  selectedBotIds?: WikiBotRuleId[];
}): Promise<BotPageExecutionResult> {
  const { actor, page, existingTalkMessages, selectedBotIds } = params;
  const inspection = inspectArticleWithBots(page, selectedBotIds);

  if (inspection.findings.length === 0) {
    return {
      slug: page.slug,
      title: page.title,
      authorId: page.authorId,
      authorName: page.authorName,
      status: 'clean',
      findingsCount: 0,
      addedTemplates: [],
      skippedPageTemplates: [],
      talkNotified: false,
      skippedTalkDuplicate: false,
    };
  }

  const templatesToAdd = inspection.missingTemplates;
  const skippedPageTemplates = inspection.alreadyTaggedFindings.map(
    (f) => f.templateMarkup
  );

  const talkMessages =
    existingTalkMessages !== undefined
      ? existingTalkMessages
      : page.authorId
        ? await fetchUserTalkMessagesOnce(page.authorId)
        : [];

  const unnotifiedFindings: BotFinding[] = page.authorId
    ? getUnnotifiedBotFindings(talkMessages, page, templatesToAdd)
    : [];
  const talkAlreadyExists = page.authorId
    ? templatesToAdd.length > 0 && unnotifiedFindings.length === 0
    : true;
  const hasAnyPriorBotTalkForPage = page.authorId
    ? talkMessages.some((m) => m.isVisible && m.body.includes(`bot-verificacao:${page.slug}`))
    : false;

  // Rule WKM.B.C.1957.7EA + Deduplication:
  // Whenever bots add any template(s) to the article, insert a warning notice ({{Aviso-bot}})
  // on the creator's talk page for any newly added template not yet notified; never duplicate.
  const shouldUpdatePage = templatesToAdd.length > 0;
  const shouldNotifyTalk =
    Boolean(page.authorId) && unnotifiedFindings.length > 0;

  if (!shouldUpdatePage && !shouldNotifyTalk) {
    return {
      slug: page.slug,
      title: page.title,
      authorId: page.authorId,
      authorName: page.authorName,
      status: 'skipped-duplicate',
      findingsCount: inspection.findings.length,
      addedTemplates: [],
      skippedPageTemplates,
      talkNotified: false,
      skippedTalkDuplicate: talkAlreadyExists,
    };
  }

  const botName = clampString(BOT_ACTOR_DISPLAY_NAME, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX);
  const batch = writeBatch(db);
  let nextContent = page.content;

  if (shouldUpdatePage) {
    nextContent = prependBotTemplatesToContent(
      page.content,
      templatesToAdd
    ).slice(0, BLUEPRINT_LIMITS.CONTENT_MAX);
    const addedList = templatesToAdd.map((f) => f.templateMarkup);
    const botSummary = clampString(
      `Verificação automática (${templatesToAdd.map((f) => f.botName).join(', ')}): ${addedList.join(' ')}`,
      BLUEPRINT_LIMITS.SUMMARY_MAX
    );
    const nextVersion = page.version + 1;
    const language = normalizeLanguageCode(page.language ?? 'PT');
    const pageRef = doc(db, 'pages', page.slug);
    const revisionRef = doc(
      db,
      'pages',
      page.slug,
      'revisions',
      `v${nextVersion}`
    );
    const editLogId = `${page.slug}_v${nextVersion}`.slice(
      0,
      BLUEPRINT_LIMITS.ID_MAX
    );
    const userEditRef = doc(db, 'users', actor.uid, 'edits', editLogId);

    batch.update(pageRef, {
      title: page.title,
      content: nextContent,
      summary: botSummary,
      language,
      lastEditorId: actor.uid,
      lastEditorName: botName,
      version: nextVersion,
      updatedAt: serverTimestamp(),
    });

    batch.set(revisionRef, {
      pageId: page.slug,
      version: nextVersion,
      title: page.title,
      content: nextContent,
      summary: botSummary,
      editorId: actor.uid,
      editorName: botName,
      isPublished: true,
      createdAt: serverTimestamp(),
    });

    batch.set(userEditRef, {
      uid: actor.uid,
      pageId: page.slug,
      pageTitle: page.title,
      version: nextVersion,
      summary: botSummary,
      action: 'edit',
      language,
      createdAt: serverTimestamp(),
    });
  }

  if (shouldNotifyTalk && page.authorId) {
    const payload = buildBotTalkNotificationPayload(
      page,
      unnotifiedFindings,
      hasAnyPriorBotTalkForPage
    );
    const talkRef = doc(
      db,
      'user_talks',
      page.authorId,
      'messages',
      payload.messageId
    );
    batch.set(talkRef, {
      targetUserId: page.authorId,
      authorId: actor.uid,
      authorName: botName,
      topic: clampString(payload.topic, BLUEPRINT_LIMITS.TALK_TOPIC_MAX),
      body: payload.body.slice(0, BLUEPRINT_LIMITS.TALK_BODY_MAX),
      isVisible: true,
      messageType: 'comment',
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return {
      slug: page.slug,
      title: page.title,
      authorId: page.authorId,
      authorName: page.authorName,
      status: 'updated',
      findingsCount: inspection.findings.length,
      addedTemplates: templatesToAdd.map((f) => f.templateMarkup),
      skippedPageTemplates,
      talkNotified: shouldNotifyTalk,
      skippedTalkDuplicate: talkAlreadyExists,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `pages/${page.slug}`);
  }
}

export async function runBatchBotVerification(params: {
  actor: User;
  pages: WikiPage[];
  selectedBotIds?: WikiBotRuleId[];
}): Promise<BotBatchExecutionResult> {
  const { actor, pages, selectedBotIds } = params;
  const talkCache = new Map<string, TalkMessage[]>();
  const results: BotPageExecutionResult[] = [];

  let cleanCount = 0;
  let updatedPagesCount = 0;
  let notifiedTalksCount = 0;
  let skippedDuplicatesCount = 0;
  let errorCount = 0;

  for (const page of pages) {
    try {
      let existingTalkMessages: TalkMessage[] = [];
      if (page.authorId) {
        const cached = talkCache.get(page.authorId);
        if (cached) {
          existingTalkMessages = cached;
        } else {
          existingTalkMessages = await fetchUserTalkMessagesOnce(page.authorId);
          talkCache.set(page.authorId, existingTalkMessages);
        }
      }

      const res = await runBotVerificationForPage({
        actor,
        page,
        existingTalkMessages,
        selectedBotIds,
      });

      if (res.talkNotified && page.authorId) {
        const list = talkCache.get(page.authorId) ?? [];
        const notifiedFindings = inspectArticleWithBots(
          page,
          selectedBotIds
        ).missingTemplates;
        const payload = buildBotTalkNotificationPayload(page, notifiedFindings);
        list.push({
          id: payload.messageId,
          targetUserId: page.authorId,
          authorId: actor.uid,
          authorName: BOT_ACTOR_DISPLAY_NAME,
          topic: payload.topic,
          body: payload.body,
          isVisible: true,
          messageType: 'comment',
          createdAt: null,
        });
        talkCache.set(page.authorId, list);
      }

      results.push(res);
      if (res.status === 'clean') cleanCount += 1;
      else if (res.status === 'updated') {
        if (res.addedTemplates.length > 0) updatedPagesCount += 1;
        if (res.talkNotified) notifiedTalksCount += 1;
      } else if (res.status === 'skipped-duplicate') {
        skippedDuplicatesCount += 1;
      }
    } catch (err) {
      errorCount += 1;
      results.push({
        slug: page.slug,
        title: page.title,
        authorId: page.authorId,
        authorName: page.authorName,
        status: 'error',
        findingsCount: 0,
        addedTemplates: [],
        skippedPageTemplates: [],
        talkNotified: false,
        skippedTalkDuplicate: false,
        errorMessage:
          err instanceof Error ? err.message : 'Erro na verificação por bots.',
      });
    }
  }

  return {
    scannedCount: pages.length,
    cleanCount,
    updatedPagesCount,
    notifiedTalksCount,
    skippedDuplicatesCount,
    errorCount,
    results,
  };
}

export interface AdminNoticeDispatchSummary {
  targetUserId: string;
  targetAuthorName: string;
  hasSpeedyDeletion: boolean;
  notices: DetectedAdminNotice[];
}

export async function notifyArticleCreatorForAdminNotices(params: {
  actor: User;
  targetUserId: string;
  targetAuthorName: string;
  slug: string;
  pageTitle: string;
  nextContent: string;
  previousContent?: string;
  fromVersion: number;
  toVersion: number;
  summary?: string;
}): Promise<AdminNoticeDispatchSummary | null> {
  const {
    actor,
    targetUserId,
    targetAuthorName,
    slug,
    pageTitle,
    nextContent,
    previousContent = '',
    fromVersion,
    toVersion,
    summary,
  } = params;

  if (!targetUserId || !BLUEPRINT_LIMITS.ID_PATTERN.test(targetUserId)) {
    return null;
  }

  const detected = diffDetectedAdminNotices(nextContent, previousContent);
  if (detected.length === 0) return null;

  const hasSpeedyDeletion = detected.some((d) => d.kind === 'speedy-deletion');
  const actorName = getSafeAuthorName(actor);
  const messageId = createUniqueMessageId(hasSpeedyDeletion ? 'er' : 'adm');
  const talkRef = doc(db, 'user_talks', targetUserId, 'messages', messageId);

  const topic = clampString(
    hasSpeedyDeletion
      ? `Aviso de eliminação rápida: ${pageTitle}`
      : `Informação administrativa: ${pageTitle}`,
    BLUEPRINT_LIMITS.TALK_TOPIC_MAX
  );

  const noticeLines = detected.slice(0, 8).map((item) => {
    const tagType =
      item.kind === 'speedy-deletion'
        ? 'Eliminação rápida / revisão de remoção'
        : 'Informação administrativa';
    const detailSuffix = item.details ? ` — ${item.details}` : '';
    return `- **${item.templateName}** (${tagType})${detailSuffix}`;
  });

  const leadText = hasSpeedyDeletion
    ? `O artigo [[${pageTitle}]], criado por **${targetAuthorName || 'você'}**, recebeu marcação de **eliminação rápida** / revisão administrativa inserida por **${actorName}**.`
    : `O artigo [[${pageTitle}]], criado por **${targetAuthorName || 'você'}**, recebeu **informação administrativa** inserida por **${actorName}**.`;

  const diffLine =
    fromVersion >= 1
      ? `[[Especial:Diff/${slug}/${fromVersion}/${toVersion}|Comparar alteração (v${fromVersion} → v${toVersion})]]`
      : `[[${pageTitle}|Abrir página marcada (v${toVersion})]]`;

  const summaryLine = summary ? `Resumo informado na edição: ${summary}` : '';

  const templateSummaryBox = `{{Aviso administrativo|título=${
    hasSpeedyDeletion ? 'Eliminação rápida sinalizada' : 'Informação administrativa no artigo'
  }|texto=${detected.map((d) => d.label).join(', ')} em [[${pageTitle}]]}}`;

  const body = clampString(
    [
      templateSummaryBox,
      leadText,
      noticeLines.join('\n'),
      diffLine,
      summaryLine,
    ]
      .filter(Boolean)
      .join('\n\n'),
    BLUEPRINT_LIMITS.TALK_BODY_MAX
  );

  try {
    await setDoc(talkRef, {
      targetUserId,
      authorId: actor.uid,
      authorName: actorName,
      topic,
      body,
      isVisible: true,
      messageType: 'comment',
      createdAt: serverTimestamp(),
    });
    return {
      targetUserId,
      targetAuthorName: targetAuthorName || 'Criador da página',
      hasSpeedyDeletion,
      notices: detected,
    };
  } catch (err) {
    console.warn(
      '[MinimoWiki] Falha ao registrar aviso administrativo na discussão do criador:',
      err
    );
    return null;
  }
}

export async function createWikiPage(
  user: User,
  rawTitle: string,
  rawContent: string,
  rawSummary: string,
  rawLanguage = 'PT',
  options?: {
    skipAutoBotCheck?: boolean;
    selectedBotIds?: WikiBotRuleId[];
    onBotVerification?: (result: BotPageExecutionResult) => void;
    userDirectory?: WikiUserDirectoryEntry[];
    onUsersCited?: (names: string[]) => void;
    onAdminNoticesNotified?: (summary: AdminNoticeDispatchSummary) => void;
  }
): Promise<string> {
  const title = clampString(rawTitle, BLUEPRINT_LIMITS.TITLE_MAX);
  const content = sanitizeRestrictedLinksInText(rawContent)
    .sanitized.trim()
    .slice(0, BLUEPRINT_LIMITS.CONTENT_MAX);
  const summary = clampString(
    sanitizeRestrictedLinksInText(rawSummary || 'Criação inicial da página')
      .sanitized,
    BLUEPRINT_LIMITS.SUMMARY_MAX
  );
  const language = normalizeLanguageCode(rawLanguage);

  if (!title) {
    throw new Error('O título da página é obrigatório.');
  }
  if (!content) {
    throw new Error('O conteúdo da página é obrigatório.');
  }

  const slug = buildWikiPageSlug(title, language);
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
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `pages/${slug}`);
  }

  const citedNames = extractUserCitationsFromText(`${content}\n${summary}`);
  if (citedNames.length > 0) {
    const notified = await notifyCitedUsersForAction(
      user,
      citedNames,
      {
        kind: 'article',
        slug,
        pageTitle: title,
        fromVersion: 0,
        toVersion: 1,
        summary,
      },
      options?.userDirectory
    );
    if (notified.length > 0) {
      options?.onUsersCited?.(notified);
    }
  }

  const adminDispatch = await notifyArticleCreatorForAdminNotices({
    actor: user,
    targetUserId: user.uid,
    targetAuthorName: authorName,
    slug,
    pageTitle: title,
    nextContent: content,
    previousContent: '',
    fromVersion: 0,
    toVersion: 1,
    summary,
  });
  if (adminDispatch) {
    options?.onAdminNoticesNotified?.(adminDispatch);
  }

  if (!options?.skipAutoBotCheck) {
    try {
      const createdPage: WikiPage = {
        id: slug,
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
        createdAt: null,
        updatedAt: null,
      };
      const botRes = await runBotVerificationForPage({
        actor: user,
        page: createdPage,
        selectedBotIds: options?.selectedBotIds,
      });
      options?.onBotVerification?.(botRes);
    } catch (err) {
      // Non-blocking: article creation succeeds even if post-create bot tagging fails
      console.warn('[MinimoBot] Falha na verificação automática de artigo recém-criado:', err);
      options?.onBotVerification?.({
        slug,
        title,
        authorId: user.uid,
        authorName,
        status: 'error',
        findingsCount: 0,
        addedTemplates: [],
        skippedPageTemplates: [],
        talkNotified: false,
        skippedTalkDuplicate: false,
        errorMessage:
          err instanceof Error
            ? err.message
            : 'Erro ao verificar artigo recém-criado pelos bots.',
      });
    }
  }

  return slug;
}

export async function updateWikiPage(
  user: User,
  page: WikiPage,
  rawTitle: string,
  rawContent: string,
  rawSummary: string,
  rawLanguage?: string,
  actionType: 'edit' | 'restore' = 'edit',
  options?: {
    userDirectory?: WikiUserDirectoryEntry[];
    onUsersCited?: (names: string[]) => void;
    onAdminNoticesNotified?: (summary: AdminNoticeDispatchSummary) => void;
  }
): Promise<void> {
  const title = clampString(rawTitle, BLUEPRINT_LIMITS.TITLE_MAX);
  const content = sanitizeRestrictedLinksInText(rawContent)
    .sanitized.trim()
    .slice(0, BLUEPRINT_LIMITS.CONTENT_MAX);
  const summary = clampString(
    sanitizeRestrictedLinksInText(rawSummary || 'Atualização do artigo')
      .sanitized,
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

  const previousKeys = new Set(
    extractUserCitationsFromText(page.content).map(normalizeCitationLookup)
  );
  const nextContentMentions = extractUserCitationsFromText(content).filter(
    (name) => !previousKeys.has(normalizeCitationLookup(name))
  );
  const summaryMentions = extractUserCitationsFromText(summary);
  const newlyCited = Array.from(new Set([...nextContentMentions, ...summaryMentions]));

  if (newlyCited.length > 0) {
    const notified = await notifyCitedUsersForAction(
      user,
      newlyCited,
      {
        kind: 'article',
        slug: page.slug,
        pageTitle: title,
        fromVersion: page.version,
        toVersion: nextVersion,
        summary,
      },
      options?.userDirectory
    );
    if (notified.length > 0) {
      options?.onUsersCited?.(notified);
    }
  }

  if (page.authorId) {
    const adminDispatch = await notifyArticleCreatorForAdminNotices({
      actor: user,
      targetUserId: page.authorId,
      targetAuthorName: page.authorName,
      slug: page.slug,
      pageTitle: title,
      nextContent: content,
      previousContent: page.content,
      fromVersion: page.version,
      toVersion: nextVersion,
      summary,
    });
    if (adminDispatch) {
      options?.onAdminNoticesNotified?.(adminDispatch);
    }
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

  if (page.authorId) {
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

  if (staffContext && page.authorId) {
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
    await deleteDoc(doc(db, 'account_checks', user.uid));
  } catch {
    // Ignore if verification signal record does not exist
  }

  try {
    window.localStorage.removeItem('minimowiki_first_article_seeded');
    window.localStorage.removeItem('minimowiki_privacy_consent_v1');
    window.localStorage.removeItem(DEVICE_TOKEN_STORAGE_KEY);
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
