import type { TranslationMessages } from './i18n';
import type { WikiPage } from '../types/wiki';

export type RecentFsItemKind = 'folder' | 'article-file';

export interface RecentFileClassification {
  kind: RecentFsItemKind;
  typeLabel: 'Pasta' | 'Arquivo de artigo';
  mimeType: 'inode/directory' | 'text/x-wiki';
  extension: string;
}

export interface RecentFsItem {
  id: string;
  name: string;
  displayName: string;
  subtitle: string;
  excerpt: string;
  path: string;
  parentPath: string;
  kind: RecentFsItemKind;
  classification: RecentFileClassification;
  statusLabel: string;
  dateLabel: string;
  updatedAtMs: number;
  sizeBytes: number;
  wikiPage?: WikiPage;
  itemCount?: number;
}

export interface RecentFolderListing {
  path: string;
  folderName: string;
  description: string;
  items: RecentFsItem[];
}

export const RECENT_ALL_PATH = '/todos';
export const RECENT_NEW_PATH = '/novos';
export const RECENT_UPDATED_PATH = '/atualizados';
export const RECENT_BY_LANG_PATH = '/por-idioma';

export function classifyRecentFolder(): RecentFileClassification {
  return {
    kind: 'folder',
    typeLabel: 'Pasta',
    mimeType: 'inode/directory',
    extension: '',
  };
}

export function classifyRecentArticleFile(): RecentFileClassification {
  return {
    kind: 'article-file',
    typeLabel: 'Arquivo de artigo',
    mimeType: 'text/x-wiki',
    extension: '.wiki',
  };
}

export function normalizeRecentExplorerPath(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/\\/g, '/')
    .replace(/\/+/g, '/')
    .replace(/\/+$/, '');

  if (!cleaned || cleaned === '/') return '/';
  const norm = cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
  const lower = norm.toLowerCase();

  if (lower === '/todos') return RECENT_ALL_PATH;
  if (lower === '/novos') return RECENT_NEW_PATH;
  if (lower === '/atualizados') return RECENT_UPDATED_PATH;
  if (lower === '/por-idioma' || lower === '/idiomas') {
    return RECENT_BY_LANG_PATH;
  }
  if (lower.startsWith('/por-idioma/')) {
    const langCode = norm.slice('/por-idioma/'.length).trim().toUpperCase();
    if (langCode) return `${RECENT_BY_LANG_PATH}/${langCode}`;
    return RECENT_BY_LANG_PATH;
  }
  return RECENT_ALL_PATH;
}

export function getRecentExplorerParentPath(path: string): string {
  const norm = normalizeRecentExplorerPath(path);
  if (norm === '/') return '/';
  if (norm.startsWith(`${RECENT_BY_LANG_PATH}/`)) return RECENT_BY_LANG_PATH;
  return '/';
}

function toSafeSlugBase(raw: string, fallback: string): string {
  const clean = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 56);
  return clean || fallback;
}

function measureUtf8Bytes(text: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text).length;
  }
  return text.length;
}

function formatDateTimeShort(
  ts: WikiPage['updatedAt'],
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

export function getRecentLanguageBuckets(
  recentPages: WikiPage[]
): { lang: string; pages: WikiPage[] }[] {
  const map = new Map<string, WikiPage[]>();
  for (const p of recentPages) {
    const lang = (p.language ?? 'PT').toUpperCase();
    const list = map.get(lang);
    if (list) list.push(p);
    else map.set(lang, [p]);
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'))
    .map(([lang, pages]) => ({ lang, pages }));
}

export interface BuildRecentBrowserParams {
  recentPages: WikiPage[];
  locale: string;
  msg: TranslationMessages;
  extractExcerpt: (content: string) => string;
}

export function listRecentExplorerFolder(
  rawPath: string,
  params: BuildRecentBrowserParams
): RecentFolderListing {
  const { recentPages, locale, msg, extractExcerpt } = params;
  const path = normalizeRecentExplorerPath(rawPath);
  const folderClass = classifyRecentFolder();
  const articleClass = classifyRecentArticleFile();

  const newPages = recentPages.filter((p) => p.version <= 1);
  const updatedPages = recentPages.filter((p) => p.version > 1);
  const langBuckets = getRecentLanguageBuckets(recentPages);

  const toArticleItem = (p: WikiPage, parentPath: string): RecentFsItem => {
    const filename = `${toSafeSlugBase(p.slug, p.id)}.wiki`;
    const lang = (p.language ?? 'PT').toUpperCase();
    const updatedAtMs = p.updatedAt ? p.updatedAt.toMillis() : 0;
    const summaryPart = p.summary ? ` · ${msg.summaryLabel}: ${p.summary}` : '';
    return {
      id: `recent-${p.id}`,
      name: filename,
      displayName: p.title,
      subtitle: `${msg.byLabel} ${p.lastEditorName}${summaryPart}`,
      excerpt: extractExcerpt(p.content),
      path: `${parentPath}/${filename}`,
      parentPath,
      kind: 'article-file',
      classification: articleClass,
      statusLabel: `${lang} · v${p.version}${p.isLocked ? ' · Protegida' : ''}`,
      dateLabel: formatDateTimeShort(p.updatedAt, locale),
      updatedAtMs,
      sizeBytes: Math.max(96, measureUtf8Bytes(p.content || p.title)),
      wikiPage: p,
    };
  };

  if (path === '/') {
    return {
      path: '/',
      folderName: msg.recentArticles,
      description:
        'Diretório raiz da área Artigos recentes: navegue por todos os verbetes, apenas criações novas (v1), atualizações (v2+) ou pastas por idioma.',
      items: [
        {
          id: 'dir-todos',
          name: 'todos',
          displayName: msg.recentArticles,
          subtitle: `${recentPages.length} artigo(s) ordenados do mais recente ao mais antigo`,
          excerpt: '',
          path: RECENT_ALL_PATH,
          parentPath: '/',
          kind: 'folder',
          classification: folderClass,
          statusLabel: `${recentPages.length} arquivo(s)`,
          dateLabel: formatDateTimeShort(recentPages[0]?.updatedAt ?? null, locale),
          updatedAtMs: recentPages[0]?.updatedAt?.toMillis() ?? 0,
          sizeBytes: 0,
          itemCount: recentPages.length,
        },
        {
          id: 'dir-novos',
          name: 'novos',
          displayName: 'Artigos recém-criados (v1)',
          subtitle: `${newPages.length} página(s) em primeira versão`,
          excerpt: '',
          path: RECENT_NEW_PATH,
          parentPath: '/',
          kind: 'folder',
          classification: folderClass,
          statusLabel: `${newPages.length} arquivo(s)`,
          dateLabel: formatDateTimeShort(newPages[0]?.updatedAt ?? null, locale),
          updatedAtMs: newPages[0]?.updatedAt?.toMillis() ?? 0,
          sizeBytes: 0,
          itemCount: newPages.length,
        },
        {
          id: 'dir-atualizados',
          name: 'atualizados',
          displayName: 'Artigos atualizados (v2+)',
          subtitle: `${updatedPages.length} página(s) com edições posteriores`,
          excerpt: '',
          path: RECENT_UPDATED_PATH,
          parentPath: '/',
          kind: 'folder',
          classification: folderClass,
          statusLabel: `${updatedPages.length} arquivo(s)`,
          dateLabel: formatDateTimeShort(
            updatedPages[0]?.updatedAt ?? null,
            locale
          ),
          updatedAtMs: updatedPages[0]?.updatedAt?.toMillis() ?? 0,
          sizeBytes: 0,
          itemCount: updatedPages.length,
        },
        {
          id: 'dir-por-idioma',
          name: 'por-idioma',
          displayName: 'Artigos recentes por idioma',
          subtitle: `${langBuckets.length} idioma(s) ativos no conjunto atual`,
          excerpt: '',
          path: RECENT_BY_LANG_PATH,
          parentPath: '/',
          kind: 'folder',
          classification: folderClass,
          statusLabel: `${langBuckets.length} pasta(s)`,
          dateLabel: formatDateTimeShort(recentPages[0]?.updatedAt ?? null, locale),
          updatedAtMs: recentPages[0]?.updatedAt?.toMillis() ?? 0,
          sizeBytes: 0,
          itemCount: langBuckets.length,
        },
      ],
    };
  }

  if (path === RECENT_BY_LANG_PATH) {
    return {
      path: RECENT_BY_LANG_PATH,
      folderName: 'por-idioma',
      description:
        'Pastas classificadas por código de idioma dos artigos recentes.',
      items: langBuckets.map((bucket) => ({
        id: `dir-lang-${bucket.lang}`,
        name: bucket.lang,
        displayName: `Idioma ${bucket.lang}`,
        subtitle: `${bucket.pages.length} artigo(s) recentes em ${bucket.lang}`,
        excerpt: '',
        path: `${RECENT_BY_LANG_PATH}/${bucket.lang}`,
        parentPath: RECENT_BY_LANG_PATH,
        kind: 'folder',
        classification: folderClass,
        statusLabel: `${bucket.pages.length} arquivo(s)`,
        dateLabel: formatDateTimeShort(
          bucket.pages[0]?.updatedAt ?? null,
          locale
        ),
        updatedAtMs: bucket.pages[0]?.updatedAt?.toMillis() ?? 0,
        sizeBytes: 0,
        itemCount: bucket.pages.length,
      })),
    };
  }

  if (path.startsWith(`${RECENT_BY_LANG_PATH}/`)) {
    const langCode = path.slice(`${RECENT_BY_LANG_PATH}/`.length).toUpperCase();
    const matched =
      langBuckets.find((b) => b.lang === langCode)?.pages ?? [];
    return {
      path,
      folderName: langCode,
      description: `Artigos recentes no idioma ${langCode}, classificados como Arquivo de artigo (.wiki).`,
      items: matched.map((p) => toArticleItem(p, path)),
    };
  }

  if (path === RECENT_NEW_PATH) {
    return {
      path: RECENT_NEW_PATH,
      folderName: 'novos',
      description:
        'Páginas criadas recentemente (versão inicial v1), classificadas como Arquivo de artigo (.wiki).',
      items: newPages.map((p) => toArticleItem(p, RECENT_NEW_PATH)),
    };
  }

  if (path === RECENT_UPDATED_PATH) {
    return {
      path: RECENT_UPDATED_PATH,
      folderName: 'atualizados',
      description:
        'Páginas editadas recentemente (versão v2 ou superior), classificadas como Arquivo de artigo (.wiki).',
      items: updatedPages.map((p) => toArticleItem(p, RECENT_UPDATED_PATH)),
    };
  }

  return {
    path: RECENT_ALL_PATH,
    folderName: 'todos',
    description:
      'Todos os artigos recentes publicados, classificados como Arquivo de artigo (.wiki) e ordenados por atualização mais recente.',
    items: recentPages.map((p) => toArticleItem(p, RECENT_ALL_PATH)),
  };
}
