# MinimoWiki Security Specification (Phase 0 & Phase 5)

## 1. Data Invariants
1. **PII Isolation**: User emails reside exclusively in `/users/{userId}` and are readable/writable only by `request.auth.uid == userId` with `email_verified == true`. Wiki pages (`/pages/{pageId}`), revisions (`/pages/{pageId}/revisions/{revisionId}`), and role records (`/roles/{userId}`) never store email addresses.
2. **Prevent Self-Assigned Privilege Escalation**: `/roles/{userId}` restricts self-creation strictly to `role == 'editor'` (except the bootstrapped admin email verified via `request.auth.token.email_verified == true`). Only an `administrador` or `burocrata` can update roles, and a `burocrata` cannot promote to or modify an `administrador`.
3. **Verified Identity**: All writes and private reads require `request.auth != null && request.auth.token.email_verified == true`.
4. **Immutable Ownership & Temporal Integrity**: `authorId`, `slug`, and `createdAt` on `/pages/{pageId}` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. **Atomic Page + Revision Writes & Page Protection**: Every content `create` or `update` on `/pages/{pageId}` must atomically create `/pages/{pageId}/revisions/v{version}` in the same write batch (`existsAfter` / `getAfter` invariants). Locked pages (`isLocked == true`) or global staff-only edit mode can only be modified by `administrador` or `burocrata`.
6. **Strict Key & Size Boundaries**: Every document enforces `keys().hasAll(...) && keys().hasOnly(...)` on creation, `affectedKeys().hasOnly(...)` on update, `isValidId()` regex (`^[a-zA-Z0-9_\-]+$`, max 128 chars) on path variables, and explicit `.size()` caps matching `firebase-blueprint.json`.

## 2. "Dirty Dozen" Adversarial Payloads
1. **Self-Role Escalation on Create**: Standard user creating `/roles/{uid}` with `role: "administrador"`. Expected: `PERMISSION_DENIED`.
2. **Self-Role Escalation on Update**: Standard user updating `/roles/{uid}` to `role: "burocrata"`. Expected: `PERMISSION_DENIED`.
3. **Bureaucrat Admin Hijack**: Bureaucrat attempting to promote self or demote an `administrador` in `/roles/{targetUid}`. Expected: `PERMISSION_DENIED`.
4. **Non-Staff Wiki Config Tampering**: Standard `editor` updating `/wiki_config/settings`. Expected: `PERMISSION_DENIED`.
5. **Locked Page Bypass**: Standard `editor` updating `/pages/teste` when `isLocked == true`. Expected: `PERMISSION_DENIED`.
6. **Ghost Field Injection (Shadow Write)**: Creating `/pages/teste` with extra field `isFeatured: true`. Expected: `PERMISSION_DENIED`.
7. **Author Spoofing on Create**: Creating `/pages/teste` with `authorId: "other-uid"`. Expected: `PERMISSION_DENIED`.
8. **Timestamp Forgery**: Creating `/pages/teste` with backdated client `createdAt`. Expected: `PERMISSION_DENIED`.
9. **ID Poisoning**: Creating `/pages/${"a".repeat(200)}` or `/pages/bad slug!`. Expected: `PERMISSION_DENIED`.
10. **Orphaned Page Without Revision**: Creating `/pages/teste` without atomically writing `/pages/teste/revisions/v1`. Expected: `PERMISSION_DENIED`.
11. **PII Cross-User Read**: Authenticated user A reading `/users/userB`. Expected: `PERMISSION_DENIED`.
12. **Unauthorized Page Delete**: Non-author, non-staff authenticated user deleting `/pages/teste`. Expected: `PERMISSION_DENIED`.
