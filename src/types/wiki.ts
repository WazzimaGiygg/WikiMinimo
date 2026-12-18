import type { Timestamp } from 'firebase/firestore';

export type WikiRoleName = 'editor' | 'burocrata' | 'administrador';

export interface UserAccount {
  uid: string;
  displayName: string;
  email: string;
  bio?: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface UserEditRecord {
  id: string;
  uid: string;
  pageId: string;
  pageTitle: string;
  version: number;
  summary: string;
  action: 'create' | 'edit' | 'restore';
  language: string;
  createdAt: Timestamp | null;
}

export interface TalkMessage {
  id: string;
  targetUserId: string;
  authorId: string;
  authorName: string;
  topic: string;
  body: string;
  isVisible: boolean;
  messageType?: 'comment' | 'decision';
  createdAt: Timestamp | null;
}

export interface AdminUserTalkEntry extends TalkMessage {
  targetUserName: string;
  targetUserRole: WikiRoleName;
}

export interface WikiRoleRecord {
  uid: string;
  displayName: string;
  role: WikiRoleName;
  assignedBy: string;
  updatedAt: Timestamp | null;
}

export interface UserBlockRecord {
  uid: string;
  displayName: string;
  reason: string;
  durationLabel: string;
  blockedBy: string;
  blockedByName: string;
  blockedUntil: Timestamp | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface WikiConfig {
  siteSubtitle: string;
  welcomeNotice: string;
  restrictEditsToStaff: boolean;
  updatedBy: string;
  updatedByName: string;
  updatedAt: Timestamp | null;
}

export interface WikiPage {
  id: string;
  title: string;
  slug: string;
  content: string;
  summary: string;
  language?: string;
  authorId: string;
  authorName: string;
  lastEditorId: string;
  lastEditorName: string;
  version: number;
  isPublished: boolean;
  isLocked?: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface WikiRevision {
  id: string;
  pageId: string;
  version: number;
  title: string;
  content: string;
  summary: string;
  editorId: string;
  editorName: string;
  isPublished: boolean;
  createdAt: Timestamp | null;
}

export type SockpuppetVerdict =
  | 'investigating'
  | 'confirmed'
  | 'inconclusive'
  | 'unrelated';

export interface AccountCheckRecord {
  uid: string;
  displayName: string;
  deviceTokenHash: string;
  environmentHash: string;
  userAgentSummary: string;
  timezone: string;
  browserLocale: string;
  checkStatus: 'active';
  accountCreatedAt: Timestamp | null;
  lastSeenAt: Timestamp | null;
}

export interface SockpuppetCaseRecord {
  caseId: string;
  primaryUid: string;
  primaryName: string;
  suspectedUid: string;
  suspectedName: string;
  verdict: SockpuppetVerdict;
  confidenceScore: number;
  evidenceSummary: string;
  checkedBy: string;
  checkedByName: string;
  checkedByRole: 'burocrata' | 'administrador';
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type WikiThemeId =
  | 'editorial'
  | 'archival'
  | 'slate'
  | 'dark'
  | 'win1'
  | 'win31'
  | 'win95'
  | 'win98'
  | 'winme'
  | 'win2k'
  | 'stardew'
  | 'genshin'
  | 'repo'
  | 'halflife'
  | 'mario';

export type WikiExtensionKey =
  | 'categories'
  | 'newPageLink'
  | 'randomArticleLink'
  | 'recentArticlesLink'
  | 'userPageLink'
  | 'sidebarCategoriesList'
  | 'sidebarPagesList'
  | 'sidebarLanguagesList'
  | 'navigationMenu'
  | 'searchBox'
  | 'templates'
  | 'botVerification'
  | 'themes';

export interface WikiExtensionsConfig {
  categories: boolean;
  newPageLink: boolean;
  randomArticleLink: boolean;
  recentArticlesLink: boolean;
  userPageLink: boolean;
  sidebarCategoriesList: boolean;
  sidebarPagesList: boolean;
  sidebarLanguagesList: boolean;
  navigationMenu: boolean;
  searchBox: boolean;
  templates: boolean;
  botVerification: boolean;
  themes: boolean;
  defaultTheme?: WikiThemeId;
  updatedBy: string;
  updatedByName: string;
  updatedAt: Timestamp | null;
}

export type SourceLayoutMode = 'split' | 'code' | 'formatted';

export interface WikiUserDirectoryEntry {
  uid: string;
  displayName: string;
  role?: WikiRoleName;
}

export type ViewMode =
  | 'read'
  | 'source'
  | 'create'
  | 'edit'
  | 'history'
  | 'recent'
  | 'category'
  | 'user'
  | 'admin'
  | 'import-en'
  | 'root-browser'
  | 'search-browser';
