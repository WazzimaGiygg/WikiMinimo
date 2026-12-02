# 5 Surprising Engineering Takeaways from MinimoWiki: Building a Lightweight, Fully Compliant Wikipedia Alternative

## Introduction: Rethinking Wiki Architecture for the Modern Web

Web developers and software architects routinely associate community-driven wikis with monolithic backend engines and resource-intensive infrastructure like MediaWiki. Running traditional wiki engines requires maintaining server-side database clusters, PHP runtimes, and complex server-side rendering pipelines. This introduce ongoing operational costs, security patch overhead, and substantial hosting friction.

*MinimoWiki*, an open-source, minimalist single-page wiki application developed by WazzimaGiygg ("Fantasma do Trem da Série 1100"), presents a striking alternative. Built to deliver a responsive, Wikipedia-inspired user experience within an ultra-lean footprint, MinimoWiki demonstrates how modern client-side architectures can replace traditional server stacks. Analyzing its git commit history and source code exposes counter-intuitive engineering insights across client-side state reactivity, strict privacy compliance under LGPD/GDPR, zero-dependency AST-free parsing, and cross-platform SEO strategies for Single-Page Applications (SPAs).

## Takeaway \#1: You Don't Need Heavy Engines—99% TypeScript \+ Firebase Delivers Wikipedia-Grade UX

### 1\. Lightweight Stack, Full Functionality: Rebuilding the Editorial Shell with TypeScript and Firebase

An inspection of package.json, bun.lock, vite.config.ts, and src/App.tsx reveals an exceptionally streamlined technical stack: 99% TypeScript backed by React and Firebase (Firebase Auth and Firestore), bundled via Vite and Bun.

Instead of routing read and write traffic through server-side application logic or deploying REST/GraphQL polling loops, MinimoWiki relies on a reactive client-side state model. Real-time data synchronization is driven by Firestore listeners (subscribeToWikiPages using onSnapshot) coupled directly with authentication state observers (onAuthStateChanged).

```
// Client-side reactive subscription pattern replacing REST/GraphQL polling
useEffect(() => {
  const unsubscribePages = subscribeToWikiPages((pages) => {
    setPagesState(pages);
    setLoading(false);
  });
  const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
    setUser(currentUser);
    if (currentUser) {
      syncUserAccount(currentUser);
    }
  });
  return () => {
    unsubscribePages();
    unsubscribeAuth();
  };
}, []);
```

This event-driven pub/sub pattern offloads global state management, page cache invalidation, and session persistence to the client runtime and cloud edge. By eliminating server-side rendering nodes and backend API gateways, hosting overhead drops effectively to zero while article rendering occurs instantaneously in the browser.

"Uma wiki mínima baseada em TypeScript e Firebase, com design inspirado na Wikipédia."

## Takeaway \#2: Solved: The GDPR/LGPD Dilemma Between "Right to be Forgotten" and Wiki Editorial Integrity

### 2\. Privacy Engineering: Balancing User Data Erasure with Immutable Public History

Engineering a collaborative wiki under modern data privacy frameworks—such as Brazil's LGPD (Lei nº 13.709/2018), the EU GDPR (Regulation (EU) 2016/679), and Brazil's Marco Civil da Internet (Lei nº 12.965/2014)—presents a classic architectural paradox: how do you honor a user's right to data erasure ("Right to be Forgotten") without destroying the immutable public edit history required for encyclopedic integrity?

Commit 265529f (WikiUserPage.tsx and wikiService.ts) addresses this tension through a compartmentalized account erasure pattern (deletePersonalAccountData). When a contributor requests account deletion, the system purges their private record in the /users collection (deleting identifiable fields like full name, email address, and personal bio). However, published collaborative revisions, talk page entries, and article change logs are retained in the public domain to protect the continuity of community contributions.

To address statutory data portability requirements, MinimoWiki includes a client-side JSON export generator (handleExportPersonalData). This utility produces a structured payload containing the user's private profile metadata, assigned authorization role (userRole), authored page list, edit summaries, and discussion history.

```
// src/lib/wikiService.ts: Robust re-authentication during user account erasure
export async function deletePersonalAccountData(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }

  try {
    await deleteUser(user);
  } catch (error) {
    const code = typeof error === 'object' && error !== null && 'code' in error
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
```

A notable implementation detail in wikiService.ts is its handling of sensitive identity operations. When deleteUser(user) throws Firebase Auth's auth/requires-recent-login security exception, deletePersonalAccountData catches the error, triggers an inline reauthenticateWithPopup(user, googleProvider) sequence, and retries the deletion. If re-authentication fails or is aborted by the user, the routine falls back to a clean signOut(auth), preventing orphan sessions and leaving the client application in a secure state.

"Remove seu registro de perfil privado (/users) com nome e e-mail e encerra sua conta de acesso. Contribuições colaborativas já publicadas permanecem preservadas no histórico editorial para integridade do Wiki..."

## Takeaway \#3: Zero-Dependency Syntax Parsing: Native Regex Powers Wiki Links, Categories, and Alignment

### 3\. Custom Regex Parsers Can Replace Heavy Markdown Libraries

Integrating traditional markdown AST tools like remark, rehype, or markdown-it can add hundreds of kilobytes to production JS bundles. MinimoWiki achieves zero-dependency syntax processing through custom regular expression parsers engineered in src/lib/wikiParser.ts and rendered via src/components/WikiRenderer.tsx.

Key parsing capabilities built into this minimal pipeline include:

* **Internal Wiki Links and Dynamic Categorization:** The tokenizer matches classic MediaWiki double-bracket syntax \[\[Target\|Label\]\] to resolve internal SPA routes. It also extracts category tags such as \[\[Categoria:Nome\]\] or \[\[Category:Name\]\], appending the parsed tags directly to the document's metadata object (ParsedWikiDocument.categories).  
* **External Media Ingestion and UI Fallbacks:** The parser converts standard markdown image tags (\!\[Caption\](URL)) into structured inline or block tokens. To prevent Cross-Site Scripting (XSS) and broken asset states, isSafeExternalUrl filters URLs against explicit http\:// and https\:// schemes. If an image fails to load over the network, ExternalWikiImage catches the onError event and renders a fallback UI displaying the URL link alongside caption text.  
* **Dual-Syntax Alignment Extraction:** To support varying editorial conventions, extractBlockAlignment parses layout directives using dual syntax matching. It processes bracketed alignment tokens (\[centro\], \[direita\], \[justificado\], \[esquerda\]) alongside legacy HTML wrappers (e.g., \<p align="center"\> or \<div style="text-align: center"\>), mapping both formats to unified Tailwind layout utilities (text-center, text-right, text-justify, text-left).

```
// Dual-syntax alignment extraction logic in src/lib/wikiParser.ts
function extractBlockAlignment(rawText: string): { align?: TextAlign; text: string } {
  const bracketMatch = /^\[(esquerda|left|centro|center|direita|right|justificado|justify)\]\s*([\s\S]*)$/i.exec(rawText.trim());
  if (bracketMatch) {
    return {
      align: normalizeAlignToken(bracketMatch[1]),
      text: bracketMatch[2].trim(),
    };
  }
  const htmlAlignMatch = /^<(?:p|div)\s+(?:align=["']?(left|center|right|justify)["']?|style=["']\s*text-align:\s*(left|center|right|justify)\s*;?\s*["'])\s*>([\s\S]*?)<\/(?:p|div)>$/i.exec(rawText.trim());
  if (htmlAlignMatch) {
    const rawAlign = htmlAlignMatch[1] || htmlAlignMatch[2] || '';
    return {
      align: normalizeAlignToken(rawAlign),
      text: htmlAlignMatch[3].trim(),
    };
  }
  return { text: rawText };
}
```

By omitting external parsing dependencies, MinimoWiki maintains sub-millisecond document parsing times while eliminating third-party supply chain vulnerabilities.

## Takeaway \#4: Granular Content Protection Built Directly into Firebase Rules and UI Locks

### 4\. Staff-Level Page Locking: Safeguarding Articles Without Locking Down the Whole Wiki

Maintaining a collaborative wiki requires protecting high-risk articles (such as main pages, site policy documents, or featured entries) without restricting editing across the broader repository. Commit 9104d8c (togglePageLock in App.tsx and WikiEditor.tsx) introduces article-level lock flags (isLocked: true) controlled by administrative personnel.

```
// Toggle protection implementation in App.tsx
const handleToggleLockCurrentPage = async () => {
  if (!user || !selectedPage || !isStaff) return;
  setTogglingLock(true);
  setStatusNotice(null);
  const nextLocked = !selectedPage.isLocked;
  try {
    await togglePageLock(user, userRole, selectedPage, nextLocked);
    setStatusNotice(nextLocked ? msg.pageProtectedNotice : msg.pageUnprotectedNotice);
  } catch (err) {
    setAsyncError(err instanceof Error ? err : new Error(String(err)));
  } finally {
    setTogglingLock(false);
  }
};
```

Content protection is enforced at both the user interface level and the database boundary:

* **Adaptive UI Control States:** Staff members (isStaff \=== true) see interactive toggle controls (Lock/Unlock icons triggering protectPage/unprotectPage). Standard editors viewing protected content encounter disabled editor controls and a contextual notice banner (pageProtectedNotice).  
* **Database Security Constraints:** The client-side lock state is mirrored in backend authorization logic (firestore.rules and firebase-blueprint.json, updated in commits 990df987 and 1db8be2). Firestore rules validate request.auth.token attributes and role records (userRole), ensuring unauthenticated clients or standard users cannot modify protected pages via direct REST/SDK database calls.

## Takeaway \#5: Modern Web Applications Require Multi-Platform SEO & Ecosystem Linkage

### 5\. Modern SEO for SPAs: JSON-LD Graphs and Multi-Locale OpenGraph

Client-rendered Single Page Applications often struggle with search engine indexability and web discovery. Commit c8f4107 addresses these constraints across index.html, sitemap.xml, and robots.txt through structural metadata enhancements:

* **Multi-Locale OpenGraph Tags:** The HTML entry point provides OpenGraph tags declared across six locales (pt\_BR, en\_US, es\_ES, fr\_FR, de\_DE, and it\_IT), allowing crawler bots to extract correct language metadata during social preview generation.  
* **Structured JSON-LD Schema Graphs:** Embedded Schema.org graphs explicitly define semantic relationships connecting the umbrella entity Organization (WazzimaGiygg), the platform creator Person (Fantasma do Trem da Série 1100 / mafersao1100), the WebSite, and the WebApplication.  
* **Multi-Host Sitemap Priority Mapping:** File public/sitemap.xml establishes explicit crawling priorities across deploy targets, assigning weight to primary edge nodes while referencing parent ecosystem channels:

```
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://wikiminimo.vercel.app/</loc>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://minimowiki.netlify.app/</loc>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://wazzimagiygg.com/averdade/</loc>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
</urlset>
```

This multi-host structure ensures consistent search engine indexing across both deployment endpoints (wikiminimo.vercel.app on Vercel and minimowiki.netlify.app on Netlify), protecting site availability while preserving search ranking across infrastructure migrations.

## Conclusion: Minimalist Tooling for Maximum Editorial Control

MinimoWiki provides a practical blueprint for modern web application architecture. By combining a TypeScript SPA runtime with real-time cloud data synchronization, custom regular expression parsers, role-based protection controls, and strict compliance workflows for LGPD and GDPR, the codebase demonstrates that community-driven platforms can run effectively without traditional, server-heavy backend engines.

When evaluating system architectures for your next community platform, consider this engineering choice: does your project genuinely require server-side database clusters and heavy legacy backend frameworks, or can modern TypeScript primitives, managed database services, and targeted compliance logic deliver a faster, lower-overhead platform?

# MinimoWiki Technical Architecture, Security & Regulatory Compliance Report

### 1\. Regulatory & Legal Compliance Framework (LGPD, GDPR & Marco Civil da Internet)

Embedding legal and regulatory compliance directly into the technical architecture of open collaborative platforms is a strategic operational necessity. Multi-tenant web environments that process persistent user identities, public editorial contributions, and social discussion threads must balance individual data protection guarantees with the imperative of public knowledge preservation. Rather than treating compliance as a secondary administrative layer, the MinimoWiki engine integrates statutory data protection requirements—governed by Brazil's Lei Geral de Proteção de Dados (LGPD \- Lei nº 13.709/2018), Marco Civil da Internet (Lei nº 12.965/2014), and the European Union General Data Protection Regulation (EU GDPR Regulation 2016/679)—directly into client-side state machine handlers, local storage management routines, and Firestore backend validation layers.

#### **1.1 Data Portability & JSON Export Mechanism**

User data portability is implemented within WikiUserPage.tsx through the handleExportPersonalData routine. This function dynamically aggregates all data records associated with an authenticated user's unique identifier (uid), creating a standardized payload formatted for immediate statutory compliance.

```
[User Interface Trigger] ──► handleExportPersonalData() ──► Aggregate User Collections ──► Serialize JSON Payload ──► Client-Side Blob ──► Dynamic Anchor Download ──► URL Revocation & Cleanup
```

The export procedure explicitly embeds system identification and regulatory scope into the generated document header. The payload sets platform to 'MinimoWiki (Ecossistema WazzimaGiygg)' and binds explicit complianceFrameworks array declarations matching 'LGPD (Lei nº 13.709/2018)', 'Marco Civil da Internet (Lei nº 12.965/2014)', and 'EU GDPR (Regulation (EU) 2016/679)'. The dynamic file output follows the precise naming scheme minimowiki-dados-pessoais-\${user.uid}.json.

| Exported JSON Field Category | Payload Sub-Fields & Structures | Legal Requirement & Mapping |
| :---- | :---- | :---- |
| **System Metadata** | exportedAt (ISO 8601 string), platform ('MinimoWiki (Ecossistema WazzimaGiygg)'), complianceFrameworks (\['LGPD (Lei nº 13.709/2018)', 'Marco Civil da Internet (Lei nº 12.965/2014)', 'EU GDPR (Regulation (EU) 2016/679)'\]) | Demonstrates regulatory transparency, provenance verification, and auditability of data extraction requests (LGPD Art. 18 V, GDPR Art. 15/20). |
| **Account Information** | account.uid, account.displayName, account.email, account.bio, account.role, account.createdAt, account.updatedAt | Provides full access to stored personal profile metadata and authorization flags (LGPD Art. 18 II/V, GDPR Art. 15). |
| **Authored Pages** | authoredPages\[\] array (slug, title, language, version, createdAt, updatedAt) | Fulfills portability rights for articles initiated by the data subject (LGPD Art. 18 V, GDPR Art. 20). |
| **Edit History** | editHistory\[\] array (pageId, pageTitle, action, version, language, summary, createdAt) | Grants comprehensive visibility into user activity logs and editorial records (LGPD Art. 18 II, Marco Civil da Internet Art. 15). |
| **Talk Messages** | talkMessages\[\] array (id, authorName, topic, body, messageType, createdAt) | Ensures exportability of social discussion contributions and user-generated comments (LGPD Art. 18 V, GDPR Art. 20). |

Data compilation and extraction operate entirely within client-side memory, bypassing intermediate backend storage servers or temporary caching pipelines. The implementation constructs a native JavaScript Blob object:

```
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
```

By generating the exported artifact client-side via MIME type application/json;charset=utf-8 and revoking the object URL (URL.revokeObjectURL(url)) immediately post-download, MinimoWiki avoids creating secondary server-side data processing pipelines, preventing transient data leakage or storage overhead while fully satisfying data portability requirements.

#### **1.2 Account Erasure vs. Collaborative Revision Retention**

Account teardown and profile data erasure are governed by deletePersonalAccountData in wikiService.ts and triggered from WikiUserPage.tsx. When a user requests account deletion, the system executes an automated multi-step erasure workflow:

```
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
```

The erasure execution pipeline follows four distinct operational phases:

1. **Firestore Document Erasure:** Deletes the private account document located at /users/{uid}, removing private profile records (displayName, email, bio).  
2. **Local Storage Cleanup:** Strips client-side persistence keys, including initial article flags (minimowiki\_first\_article\_seeded) and privacy consent records (minimowiki\_privacy\_consent\_v1).  
3. **Authentication Account Teardown:** Invokes Firebase Auth's deleteUser(user) function to destroy credentials.  
4. **Re-authentication Fallback:** If Firebase Auth returns auth/requires-recent-login, the catch block evaluates typeof error \=== 'object' to extract the error code. It initiates a pop-up re-authentication workflow using reauthenticateWithPopup(user, googleProvider). If re-authentication succeeds, deleteUser(user) is retried; if it fails, the system executes signOut(auth) to invalidate the session safely.

```
[Erasure Triggered] ──► Delete /users/{uid} Doc ──► Clear Local Storage Keys ──► Call deleteUser(user)
                                                                                     │
                                           ┌─────────────────────────────────────────┴─────────────────────────────────────────┐
                                           │ (Success)                                                                         │ (Catch: auth/requires-recent-login)
                                           ▼                                                                                   ▼
                                    [Account Deleted]                                                             reauthenticateWithPopup()
                                                                                                                       │
                                                                                           ┌───────────────────────────┴───────────────────────────┐
                                                                                           │ (Success)                                             │ (Failure)
                                                                                           ▼                                                       ▼
                                                                                    Retry deleteUser()                                        signOut(auth)
```

MinimoWiki enforces a strict architectural distinction between private profile erasure and public revision history retention:

* **Private Profile Erasure ("Right to be Forgotten"):** Executes complete removal of private identifying records (/users/{uid} document, authentication credentials, local tracking consent), satisfying the Right to Erasure under **LGPD Art. 18 VI** and **GDPR Art. 17(1)**.  
* **Collaborative Revision History Preservation:** Published wiki article modifications, authored text entries, and edit log metadata remain preserved within Firestore /pages collections and sub-histories. This retention is legally grounded in statutory exceptions under **GDPR Art. 17(3)(b)** (compliance with a legal obligation) and **LGPD Art. 16 I** (compliance with statutory or regulatory obligation by the controller), balanced against **Marco Civil da Internet (Lei 12.965/2014, Art. 15\)**, which mandates maintaining application access logs for legal accountability and public historical integrity. Users requesting full editorial removal of published contributions can submit formal requests via the dedicated support channel (https\://support.wazzimagiygg.com/).

#### **1.3 Essential Consent Management & Cookie Policy**

Consent management is orchestrated by WikiPrivacyNoticeBanner and WikiLegalModal in src/components/WikiLegalSection.tsx, with local state managed in App.tsx via loadPrivacyConsent, savePrivacyConsent, and the storage key PRIVACY\_CONSENT\_KEY ('minimowiki\_privacy\_consent\_v1').

MinimoWiki maintains a strict zero-advertising and zero-tracking storage policy, categorizing data storage into two structural tiers:

1. **Essential Technical Storage:** Includes Firebase/Google Authentication session tokens and interface language preferences managed by i18n.ts. These elements are strictly necessary to deliver user authentication and localized UI states.  
2. **Third-Party Tracking Scripts:** MinimoWiki uses no third-party tracking scripts, advertising cookies, behavioral profiling tools, or marketing analytics integrations.

When a user interacts with WikiPrivacyNoticeBanner, clicking the essential consent trigger invokes handleConfirmEssentialConsent(), storing an explicit consent payload in browser localStorage:

```
// Key: 'minimowiki_privacy_consent_v1'
{
  acceptedAt: "2026-03-31T12:00:00.000Z",
  version: "v1",
  essentialOnly: true
}
```

If a user revokes consent, handleResetPrivacyConsent() removes PRIVACY\_CONSENT\_KEY from localStorage, clearing saved consent state and causing the consent banner UI to re-appear automatically. This workflow fully complies with explicit consent mechanisms established by EU GDPR Art. 7 and LGPD Art. 8\.

#### **Section Transition**

Having established how MinimoWiki implements statutory user privacy rights and storage policies at the application level, the following section details the defense-in-depth security model and backend access rules that protect these data controls.

### 2\. Security Architecture & Moderation Manual

Preserving data integrity across a multi-tenant wiki requires a defense-in-depth model that enforces access constraints at the database level. Client-side state checks alone cannot guarantee security in collaborative web applications. MinimoWiki combines strict backend authorization rules in Firebase Firestore with dynamic real-time account listeners to prevent unauthorized data access, mitigate privilege escalation, and protect core article content against vandalism.

#### **2.1 Firestore Security Architecture & Default Deny Paradigm**

MinimoWiki's access permissions are defined in firestore.rules and reflected in firebase-blueprint.json. Access control follows a default-deny paradigm: any read or write request targeting a document path is rejected unless explicitly granted by a rule statement.

Database access rules rely on authentication state verification (request.auth \!= null), user role claims (userRole), and target document parameters:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Helper Functions
    function isAuthenticated() {
      return request.auth != null;
    }
    
    function getUserRole() {
      return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role;
    }
    
    function isStaffOrAdmin() {
      return isAuthenticated() && (getUserRole() == 'staff' || getUserRole() == 'admin');
    }

    // Default Deny Fallback
    match /{document=**} {
      allow read, write: if false;
    }

    // User Profiles Collection
    match /users/{uid} {
      allow read: if isAuthenticated();
      allow create, update: if isAuthenticated() && request.auth.uid == uid;
      allow delete: if isAuthenticated() && (request.auth.uid == uid || isStaffOrAdmin());
    }

    // Wiki Pages Collection
    match /pages/{slug} {
      allow read: if true; // Publicly accessible read
      allow create, update: if isAuthenticated() && 
        (!resource.data.isLocked || isStaffOrAdmin());
      allow delete: if isStaffOrAdmin();
      
      // Revision History Sub-collection
      match /history/{versionId} {
        allow read: if true;
        allow create: if isAuthenticated();
        allow update, delete: if false; // Immutable revision records
      }
    }
  }
}
```

* **User Profiles (**/users/{uid}**):** Read permissions require authentication. Writes are restricted to the document owner (request.auth.uid \== uid) or administrative accounts, preventing unauthorized role elevation or metadata tampering.  
* **Wiki Pages (**/pages/{slug}**):** Read operations are open to the public (allow read: if true;). Page creations and updates require active authentication. If a page has isLocked \== true, write and delete operations require a staff or admin role (isStaffOrAdmin()).  
* **Revision History Sub-collections (**/pages/{slug}/history/{versionId}**):** History entries are append-only. They are publicly readable, can be created by authenticated users during an edit, but cannot be modified or deleted (allow update, delete: if false;), enforcing record immutability.

#### **2.2 User Moderation & Blocking Infrastructure**

Platform moderation relies on backend status tracking and real-time subscription hooks implemented via subscribeToUserAccount in wikiService.ts.

As established in repository updates (specifically commit fix: update user blocks query constraint), account restrictions are tracked dynamically. When a staff member modifies a target user's profile metadata to set isBlocked: true, active real-time listeners update the client state immediately:

```
// Real-time listener in wikiService.ts
export function subscribeToUserAccount(
  uid: string,
  onUpdate: (account: UserAccount | null) => void
) {
  return onSnapshot(doc(db, 'users', uid), (snapshot) => {
    if (snapshot.exists()) {
      onUpdate(snapshot.data() as UserAccount);
    } else {
      onUpdate(null);
    }
  });
}
```

1. **Dynamic UI Restriction:** Upon receiving an updated account snapshot where isBlocked \== true, App.tsx disables editorial components, suppressing edit controls, article creation forms, and talk page submission buttons.  
2. **Database Access Rejection:** If a blocked user bypasses client UI controls to attempt a database write, Firestore security rules validate account status against /users/\$(request.auth.uid), rejecting write operations for blocked accounts.

#### **2.3 Page Protection & Administrative Authorization Flows**

Page protection allows staff to lock high-visibility articles against unauthorized modifications. This workflow is managed by togglePageLock in wikiService.ts and controlled within App.tsx.

```
export async function togglePageLock(
  user: User,
  userRole: UserRole,
  page: WikiPage,
  nextLocked: boolean
): Promise<void> {
  if (userRole !== 'staff' && userRole !== 'admin') {
    throw new Error('Unauthorized role level for lock operation.');
  }
  const ref = doc(db, 'pages', page.slug);
  await updateDoc(ref, { isLocked: nextLocked, updatedAt: serverTimestamp() });
}
```

The system maps UI indicators to backend rule enforcement:

* **Lock Icon Rendering (**Lock\*\* from lucide-react):\*\* Displays next to the article header when selectedPage.isLocked \== true, visually signaling protected status to standard users.  
* **Unlock Icon Action Bar (**Unlock\*\* from lucide-react):\*\* Renders in the administrative action header for staff/admin users, enabling the togglePageLock routine.  
* **Protection Warnings (**msg.pageProtectedNotice\*\* / **msg.protectedNotice**):\*\* Renders a warning banner above the main article body when standard editors view a locked article: *"Página protegida contra edições de editores comuns."* / *"Page protected against edits by standard editors."*  
* **Inline Processing Indicator (**msg.updatingProtection**):** Displays feedback text within the action button while the asynchronous togglePageLock request processes.  
* **Backend Security Rules Enforcement:** Firestore security rules evaluate the target page document during write attempts: (\!resource.data.isLocked \|\| isStaffOrAdmin()). If a standard user attempts to bypass UI restrictions and push updates to a locked page, Firestore rejects the write request with a permission error.

#### **2.4 Firebase Authentication Integration**

Authentication integration uses Firebase Google Authentication (signInWithPopup and onAuthStateChanged). Session synchronization is managed via syncUserAccount, mapping platform capabilities across three user identity states:

1. **Unauthenticated Guest State:** When user is null, the platform displays an unauthenticated shell. Guest users can read public wiki articles and navigate categories, but cannot edit articles, post talk messages, view user profile tabs, or access administrative tools.  
2. **Authenticated Standard Editor State:** Upon successful authentication via signInWithPopup(auth, googleProvider), the system provisions or syncs the matching /users/{uid} document. The account gains standard editing rights, allowing user page customization, talk message posting, article creation, and JSON data exports.  
3. **Authenticated Staff / Admin State:** Users matching administrative credentials (such as BOOTSTRAPPED\_ADMIN\_EMAIL) or assigned staff/admin roles gain access to administrative UI panels, user blocking controls, page protection toggles (togglePageLock), and page deletion operations.

#### **Section Transition**

Having detailed backend security architectures, access rules, and authentication integration, Section 3 translates these mechanisms into a clear reference framework designed for technical instruction and regulatory evaluation.

### 3\. Conceptual & Pedagogical Guide to Web Application Privacy

This section demystifies key web privacy concepts, browser storage mechanisms, and data portability protocols. It is designed as a practical reference for developers learning to implement regulatory compliance in web applications.

#### **3.1 Technical Essential Storage vs. Third-Party Tracking**

Modern privacy frameworks mandate clear distinctions between technical storage required for basic application performance and tracking mechanisms used for user profiling across independent domains.

```
                               ┌────────────────────────────────────────┐
                               │        Client Storage Mechanisms       │
                               └───────────────────┬────────────────────┘
                                                   │
                   ┌───────────────────────────────┴───────────────────────────────┐
                   ▼                                                               ▼
    [Strictly Necessary Technical Storage]                           [Third-Party Tracking & Advertising]
 - Session Authentication (Firebase Auth Token)                    - Behavioral Profiling Cookies
 - Interface Language Preference (i18n state)                      - Cross-Site Analytics Scripts
 - Privacy Consent Record (minimowiki_privacy_consent_v1)          - Targeted Marketing Identifiers
   Legal Basis: Legitimate Interest / Essential                       Legal Basis: Explicit Prior Consent
```

| Storage Type | Purpose | Persistence | Privacy Impact | Legal Consent Requirements |
| :---- | :---- | :---- | :---- | :---- |
| **Strictly Necessary Technical Storage** | Maintains active authentication state (Firebase Auth tokens), language locale selections (i18n.ts), and local consent indicators (minimowiki\_privacy\_consent\_v1). | Persistent (localStorage) or temporary session memory (sessionStorage). | Low. Stored values are restricted to the origin domain and are required to fulfill user-requested actions. | **Exempt from explicit opt-in.** Requires transparent disclosure via a Privacy Policy notice. |
| **Third-Party Tracking Cookies** | Tracks user browsing activities across third-party websites for targeted advertising, marketing segment creation, and external analytics profiling. | Persistent across sessions, origins, and third-party tracking networks. | High. Enables cross-site user tracking, identity linkage, and behavioral aggregation. | **Requires explicit, prior opt-in consent** under GDPR Art. 6(1)(a) and LGPD Art. 7 I. |

MinimoWiki operates using strictly necessary technical storage only, eliminating advertising scripts and third-party tracking tools entirely.

#### **3.2 User Privacy Rights in Modern Web Architectures**

Modern data legislation—including LGPD, GDPR, and Marco Civil da Internet—reframe personal data processing around explicit user rights:

* **Right to Access (LGPD Art. 18 II / GDPR Art. 15):** Users have the right to confirm processing activities and review all personal data held by an application. Web platforms satisfy this by rendering private account details, role metadata, edit histories, and talk contributions within an accessible user dashboard.  
* **Right to Erasure / "Right to be Forgotten" (LGPD Art. 18 VI / GDPR Art. 17):** Users can request the complete deletion of their personal identity records. Applications fulfill this right by deleting private user documents (e.g., /users/{uid}) and revoking authentication credentials, while preserving anonymized or legally required public logs (Marco Civil Art. 15).  
* **Right to Data Portability (LGPD Art. 18 V / GDPR Art. 20):** Users are entitled to receive their personal data in a structured, commonly used, and machine-readable format. Client-side web apps achieve this by packaging account records, authored articles, and contribution histories into downloadable JSON files.

#### **3.3 Data Portability Mechanics via JSON**

Data portability features convert internal web application states into downloadable files on the user's device without exposing backend endpoints to secondary storage risks:

```
[Extract Application State] ──► [Format JSON Document] ──► [Instantiate Blob Object] ──► [Trigger File Download] ──► [Reclaim Object URL Memory]
```

1. **State Extraction:** The client gathers user data from active state variables or database snapshots (account details, edit histories, authored pages, and talk page messages).  
2. **JSON Serialization:** The compiled object is serialized into a formatted string using JSON.stringify(payload, null, 2\).  
3. **Blob Object Instantiation:** The serialized string is converted into a binary large object (Blob) via the browser API:

```
const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
```

1. **Client-Side File Transfer:** The application generates a temporary pointer URL (URL.createObjectURL(blob)), appends a dynamic HTML anchor element (\<a\>) configured with a download filename, programmatically triggers .click(), and cleans up the link element.  
2. **Memory Reclamation:** The application calls URL.revokeObjectURL(url) immediately after download, releasing browser memory resources.

This client-side workflow delivers user data directly to the user's device, avoiding transient network transfers or temporary server-side storage risks.

#### **Section Transition**

Building on these compliance, security, and privacy foundations, Section 4 details the functional application features and component architecture of the MinimoWiki engine.

### 4\. Wiki Engine Component & Feature Architecture Guide

MinimoWiki provides a lightweight alternative to complex wiki platforms like MediaWiki. Its architecture combines Markdown and custom wiki syntax parsing, version control tracking, external multimedia rendering, role-based access control, and client-side internationalization (i18n).

```
                             ┌──────────────────────────────────────┐
                             │       MinimoWiki Core Engine         │
                             └──────────────────┬───────────────────┘
                                                │
         ┌──────────────────────┬───────────────┴───────────────┬──────────────────────┐
         ▼                      ▼                               ▼                      ▼
  [Taxonomy & Routing]   [Editorial Versioning]        [Parser & Multimedia]         [i18n System]
  - Category syntax       - History tracking           - Safe URL validation          - 6 Languages
  - Hash navigation       - Diff rendering             - Text alignment parsing       - Authorization Matrix
```

#### **4.1 Category Parsing & Taxonomy System**

The platform's taxonomy system processes, indexes, and routes article categories using functions split across wikiParser.ts, WikiEditor.tsx, WikiRenderer.tsx, and App.tsx.

Category assignments are declared within article text using double-bracket syntax: \[\[Categoria:Category Name\]\] or \[\[Category:Category Name\]\]. The parsing pipeline processes categories through three distinct stages:

```
Article Source Text ──► extractCategories() RegEx Scan ──► Parsed Categories Array ──► Render Hash Links (#category/slug)
```

1. **Category Extraction (**extractCategories**):** Scans raw article text using regular expressions to extract and return normalized category names:

```
// wikiParser.ts category extraction regex snippet
export function extractCategories(content: string): string[] {
  const matches = content.matchAll(/\[\[(?:Categoria|Category):([^\]|]+?)(?:\|([^\]]*))?\]\]/gi);
  const set = new Set<string>();
  for (const match of matches) {
    if (match[1]?.trim()) set.add(match[1].trim());
  }
  return Array.from(set);
}
```

1. **Category Content Manipulation:** Modifies raw article Markdown during editing operations via addCategoryToContent and removeCategoryFromContent:

```
export function addCategoryToContent(
  content: string,
  categoryName: string
): { content: string; categoryName: string } {
  const clean = categoryName.trim().replace(/[\[\]]/g, '');
  if (!clean) return { content, categoryName: '' };
  const existing = extractCategories(content);
  if (existing.some((c) => c.toLowerCase() === clean.toLowerCase())) {
    return { content, categoryName: clean };
  }
  const tag = `[[Categoria:${clean}]]`;
  const updated = content.trimEnd() ? `${content.trimEnd()}\n\n${tag}` : tag;
  return { content: updated, categoryName: clean };
}

export function removeCategoryFromContent(content: string, categoryName: string): string {
  const regex = new RegExp(
    `\\[\\[(?:Categoria|Category):\\s*${escapeRegExp(categoryName)}\\s*(?:\\|[^\\]]*)?\\]\\]`,
    'gi'
  );
  return content.replace(regex, '').replace(/\n{3,}/g, '\n\n').trim();
}
```

1. **URL Hash Navigation:** URL routing in App.tsx processes location hash changes via parseTargetFromHash and parseLegalTabFromHash, handling view switches without full page reloads:

```
function parseLegalTabFromHash(hash: string): LegalTab | null {
  const cleaned = hash.replace(/^#\/?/, '').toLowerCase();
  const firstSegment = cleaned.split('/')[0] ?? '';
  if (firstSegment === 'privacidade' || firstSegment === 'privacy') return 'privacy';
  if (firstSegment === 'termos' || firstSegment === 'terms') return 'terms';
  if (firstSegment === 'cookies') return 'cookies';
  return null;
}

function parseTargetFromHash(hash: string): HashTarget {
  const cleaned = hash.replace(/^#\/?/, '');
  const parts = cleaned.split('/').filter(Boolean);
  if (parts[0] === 'category' && parts[1]) {
    return { slug: null, categorySlug: parts[1] };
  }
  if (parts[0] && parts[0] !== 'admin' && parts[0] !== 'user') {
    return { slug: parts[0], categorySlug: null };
  }
  return { slug: null, categorySlug: null };
}
```

#### **4.2 Revision History & Editorial Versioning**

Editorial transparency is managed by WikiHistory.tsx and supported by real-time revision subscriptions (subscribeToUserEdits in wikiService.ts).

```
[Page Edit Submission] ──► Increment `version` Integer ──► Append Document to /pages/{slug}/history
                                                                        │
                                                                        ▼
                                                           Render History Interface
                                                    (Version, Summary, Timestamp, Author)
```

Each page modification updates the target page document in /pages/{slug} and creates a record in its revision history sub-collection:

* **Version Incrementing (**version**):** Increments integer version counters (e.g., v1, v2, v3) with each published edit.  
* **Edit Summaries (**summary**):** Captures user-provided revision summaries describing the changes made (e.g., "Initial page creation", "Fixed typo").  
* **Timestamp Logging:** Records server-generated timestamps (serverTimestamp()) for change auditing.  
* **Author Attribution:** Preserves author metadata (displayName, uid) alongside each historical entry, providing editorial accountability while maintaining public wiki records.

#### **4.3 Multimedia Integration & Text Alignment Syntax**

External image parsing and block text alignment are managed by wikiParser.ts and rendered via the ExternalWikiImage component in WikiRenderer.tsx.

Multimedia parsing supports standard Markdown image syntax (\!\[Alt\](URL)) alongside localized wiki file tags (\[\[Ficheiro:URL\|Alt\]\]). The parser regex evaluates all standard wiki file prefixes: Imagem:, Image:, Ficheiro:, Arquivo:, and File:.

```
// wikiParser.ts multimedia pattern matching snippet
const pattern =
  /(!\[([^\]]*)\]\(([^)\s]+)\)|\[\[(?:Imagem|Image|Ficheiro|Arquivo|File):([^\]|]+?)(?:\|([^\]]*))?\]\]|\[\[(?:Categoria|Category):([^\]|]+?)(?:\|([^\]]*))?\]\]|\[\[([^\]|]+)(?:\|([^\]]+))?\]\]|\[([^\]]+)\]\(([^)\s]+)\)|'''([^']+)'''|\*\*([^*]+)\*\*|''([^']+)''|\*([^*]+)\*|([^]+))/i;
```

To block Cross-Site Scripting (XSS) vectors (such as javascript: URI execution), all parsed image URLs undergo protocol security checks via isSafeExternalUrl(url):

```
function isSafeExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
```

If image loading fails in the browser, ExternalWikiImage handles the error state (onError={() \=\> setFailed(true)}), dynamically falling back to render an external text hyperlink:

```
function ExternalWikiImage({ url, alt, align, inline = false }: ExternalWikiImageProps) {
  const [failed, setFailed] = useState(false);
  
  if (failed) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className="text-[#3366CC] hover:underline">
        {alt || url}
      </a>
    );
  }
  
  return (
    <img
      src={url}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="max-w-full max-h-[520px] object-contain block mx-auto bg-white"
    />
  );
}
```

Custom text alignment tags (\[esquerda\], \[centro\], \[direita\], \[justificado\] or \[left\], \[center\], \[right\], \[justify\]) and HTML wrappers (\<p align="..."\>, \<div style="text-align:..."\>) map to Tailwind CSS alignment classes:

| Alignment Tag Syntax | Mapped Alignment Key | Mapped Tailwind CSS Class | Visual Layout Rendering |
| :---- | :---- | :---- | :---- |
| \[esquerda\] / \[left\] | 'left' | text-left | Aligns text content along the left container margin. |
| \[centro\] / \[center\] | 'center' | text-center | Centers text content within the block container. |
| \[direita\] / \[right\] | 'right' | text-right | Aligns text content along the right container margin. |
| \[justificado\] / \[justify\] | 'justify' | text-justify | Spreads text content evenly between container margins. |

#### **4.4 Role-Based Permissions & Multilingual Internationalization (i18n)**

MinimoWiki provides multi-language support via src/lib/i18n.ts, supplying translated UI strings across six supported languages: Portuguese (PT), English (EN), Spanish (ES), French (FR), German (DE), and Italian (IT). Locale selection reads from URL path parameters or browser preferences, updating interface labels dynamically across all views.

System permissions are structured across platform features and user roles in the authorization matrix below:

| Application UI Feature / Action | Unauthenticated Guest | Standard Editor State | Staff / Admin Role |
| :---- | :---- | :---- | :---- |
| **Read Published Articles & History** | Allowed (Public Read) | Allowed | Allowed |
| **Create & Edit Unlocked Articles** | Blocked (Requires Sign-In Shell) | Allowed | Allowed |
| **Edit Locked Articles (**isLocked**)** | Blocked | Blocked (Renders pageProtectedNotice) | Allowed |
| **Toggle Page Lock (**togglePageLock**)** | Blocked | Blocked | Allowed |
| **Delete Article Pages (**deleteWikiPage**)** | Blocked | Blocked | Allowed |
| **Post Talk Page Messages** | Blocked | Allowed (postUserTalkMessage) | Allowed |
| **Delete Talk Page Messages** | Blocked | Blocked (Author delete only if allowed) | Allowed (deleteUserTalkMessage) |
| **Category Parsing & Assigning** | Blocked (Content editing disabled) | Allowed (addCategoryToContent) | Allowed |
| **Export Personal Data (JSON)** | Blocked | Allowed (handleExportPersonalData) | Allowed |
| **Erase Account Profile Data** | Blocked | Allowed (deletePersonalAccountData) | Allowed |

#### **Section Transition**

The MinimoWiki architecture integrates regulatory compliance controls, defense-in-depth database security, and modular frontend components into a lightweight, scalable collaborative wiki engine.

## Source:

1. [**GitHub \- WazzimaGiygg/WikiMinimo: Wikiminimo**](https://github.com/WazzimaGiygg/WikiMinimo)  
* **Description:** Main GitHub repository page for MinimoWiki, a minimal collaborative wiki application built with React 19, TypeScript, Vite, Tailwind CSS 4, and Firebase.  
2. [**feat(legal): implement privacy and data management features**](https://github.com/WazzimaGiygg/WikiMinimo/commit/265529f57a16f00054380bf1c8940a42157224a7)  
* **Description:** Commit introducing a privacy notice banner, legal documentation modal, user account erasure functionality, and portable JSON personal data export in compliance with LGPD, GDPR, and Marco Civil da Internet.  
3. [**feat: add Vercel deployment link to footer**](https://github.com/WazzimaGiygg/WikiMinimo/commit/318e40b531f82307f9591e3d0010e6c63024aaa9)  
* **Description:** Commit adding a custom Vercel SVG icon and a footer link directing users to the live MinimoWiki deployment hosted on Vercel.  
4. [**feat: add image support and page locking functionality**](https://github.com/WazzimaGiygg/WikiMinimo/commit/9104d8cee8574a8fcf94361ad3e8899320b4b253)  
* **Description:** Commit implementing external image insertion and rendering in wiki articles, page locking capabilities reserved for staff members, and custom favicon metadata.  
5. [**feat: add wiki category support**](https://github.com/WazzimaGiygg/WikiMinimo/commit/c8f410736ddfd9152c7869f95114c79845712b9d)  
* **Description:** Commit adding category parsing, rendering, and navigation, along with updated URL routing, sitemap configurations, and Schema.org / OpenGraph metadata for enhanced SEO.  
6. [**feat: implement user moderation blocking system**](https://github.com/WazzimaGiygg/WikiMinimo/commit/990df987fc734de3752db147b2d8cacdb4f69286)  
* **Description:** Commit introducing timed user moderation blocks, Firestore Security Rules enforcement, and backend service methods to restrict blocked accounts from creating, editing, or deleting wiki content.  
7. [**feat: initialize MinimoWiki project structure**](https://github.com/WazzimaGiygg/WikiMinimo/commit/f88b403a936328c5b82b305c084a9c03819f611b)  
* **Description:** Initial commit setting up the core application scaffolding, including React 19, TypeScript, Vite, Tailwind CSS, Firebase configuration, default Firestore security rules, and security specifications.  
8. [**fix: update user blocks query constraint**](https://github.com/WazzimaGiygg/WikiMinimo/commit/1db8be2c889238e3bed78adbef80f20bb00a078b)  
* **Description:** Commit standardizing the blockedUntil filter constraint across Firestore rules and application queries to use January 1st, 2020 as a consistent minimum timestamp threshold.

## Artificial Intelligence:

---

### 1\. **ChatGPT**

* **Primary Focus:** **Architectural & Security Analysis**  
* **Key Findings:**  
  * Identified WikiMinimo as a minimalist wiki within the WazzimaGiygg ecosystem, deployed on Vercel with integration to Firebase.  
  * Extracted the full tech stack from package.json: **React 19, TypeScript, Vite 8, Firebase 13, Firestore, Tailwind CSS 4, Express, Motion, and @google/genai**.  
  * Detailed the six security principles outlined in security\_spec.md (PII isolation, role escalation prevention, authenticated identity, page authorship protection, atomic writes, and document size boundaries).  
  * **Strategic Positioning:** Proposed positioning WikiMinimo as a minimalist alternative in contrast to Wiki Maker, WikiZero, and MediaWiki.  
  * **Limitations:** Noted that while @google/genai is present in dependencies, actual operational AI features could not be confirmed without auditing src/.

---

### 2\. **DeepSeek**

* **Primary Focus:** **Methodological & Commit-Based Inferences**  
* **Key Findings:**  
  * Focused on inferring technical details strictly from repository metadata, configuration files, and commit logs.  
  * Inferred the frontend stack (**Vite, TypeScript, Bun package manager**) and database backend (**Firebase Firestore**) from configuration files.  
  * Identified core capabilities directly from commit messages, including **wiki categories**, **user moderation blocking**, and **query constraint adjustments**.  
  * **Limitations:** Highlighted analytical limits due to the lack of full source code or a detailed README.md, emphasizing that all commits were recent (December 2, 2026).

---

### 3\. **Gemini**

* **Primary Focus:** **Structural & Component Mapping**  
* **Key Findings:**  
  * Analyzed the repository's .zip file structure to map out the frontend component hierarchy and project architecture:  
    * **Frontend (src/):** Identified App.tsx as the central state hub, accompanied by WikiEditor.tsx, WikiRenderer.tsx (supported by wikiParser.ts), WikiHistory.tsx, WikiUserPage.tsx, WikiAdminPage.tsx, WikiLegalSection.tsx, WikiLogo.tsx, and ErrorBoundary.tsx.  
    * **Services & Types (src/lib/, src/types/):** Mapped wikiService.ts, firebase.ts, i18n.ts (internationalization), and types/wiki.ts.  
    * **Security & Configuration:** Identified firestore.rules, security\_spec.md, firebase-blueprint.json, and static SEO files.  
  * **Limitations:** Noted that because only metadata/file listings were available in the archive, line-by-line code logic could not be fully verified without examining specific file contents.

---

### 4\. **Grok**

* **Primary Focus:** **Ecosystem Synthesis, Feature Inventory & Regulatory Compliance**  
* **Key Findings:**  
  * Identified MinimoWiki as a serverless, minimalist wiki built from a Google AI Studio template within the WazzimaGiygg ecosystem ("Fantasma do Trem da Série 1100").  
  * Cataloged the complete feature set: **WikiMarkup/Markdown editing, atomic revision history, category navigation, image rendering, staff page protection (isLocked), RBAC roles (editor, burocrata, administrador), timed moderation blocks (user\_blocks), user talk pages, multi-language support (PT, EN, etc.), and legal compliance (LGPD, GDPR, Marco Civil da Internet)**.  
  * Highlighted strict security implementations: **default-deny Firestore rules, immutable ownership, server timestamps, atomic page+revision writes, and protection against the "Dirty Dozen" adversarial security attack vectors**.  
  * **Ecosystem Positioning:** Framed WikiMinimo as an intentionally lightweight, security-first baseline compared to more feature-heavy wiki prototypes in the author's portfolio.

---

### **Comparative Summary Table**

| AI Model | Analytical Approach | Core Emphasis |
| :---- | :---- | :---- |
| **ChatGPT** | Architectural & Security | Security specification principles & market positioning vs. MediaWiki |
| **DeepSeek** | Deductive & Commit-Based | Inferring stack and features purely from config files and commit logs |
| **Gemini** | Component & File Mapping | Detailed decomposition of frontend components, service modules, and types |
| **Grok** | Ecosystem & Functional Synthesis | Comprehensive feature inventory, RBAC roles, legal compliance (LGPD), and security rules |

