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

export type ViewMode =
  | 'read'
  | 'create'
  | 'edit'
  | 'history'
  | 'recent'
  | 'category'
  | 'user'
  | 'admin';
