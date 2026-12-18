import type { TranslationMessages } from './i18n';
import { extractCategories } from './wikiParser';
import type { WikiPage } from '../types/wiki';

export type MainIndexFsItemKind = 'folder' | 'article-file';

export interface MainIndexFileClassification {
  kind: MainIndexFsItemKind;
  typeLabel: 'Pasta' | 'Arquivo de artigo';
  mimeType: 'inode/directory' | 'text/x-wiki';
  extension: string;
}

export interface MainIndexFsItem {
  id: string;
  name: string;
  displayName: string;
  subtitle: string;
  excerpt: string;
  path: string;
  parentPath: string;
  kind: MainIndexFsItemKind;
  classification: MainIndexFileClassification;
  statusLabel: string;
  dateLabel: string;
  updatedAtMs: number;
  sizeBytes: number;
  categories: string[];
  wikiPage?: WikiPage;
  itemCount?: number;
}

export interface MainIndexFolderListing {
  path: string;
  folderName: string;
  description: string;
  items: MainIndexFsItem[];
}

export const INDEX_ALL_PATH = '/indice';
export const INDEX_PROTECTED_PATH = '/protegidos';
export const INDEX_CATEGORIES_PATH = '/por-categoria';
export const INDEX_LANGUAGES_PATH = '/por-idioma';

export function classifyMainIndexFolder(): MainIndexFileClassification {
  return {
    kind: 'folder',
    typeLabel: 'Pasta',
    mimeType: 'inode/directory',
    extension: '',
  };
}

export function classifyMainIndexArticleFile(): MainIndexFileClassification {
  return {
    kind: 'article-file',
    typeLabel: 'Arquivo de artigo',
    mimeType: 'text/x-wiki',
    extension: '.wiki',
  };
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

function toCategoryFolderSlug(name: string): string {
  const clean = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return clean || 'categoria';
}

export function normalizeMainIndexExplorerPath(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/\\/g, '/')
    .replace(/\/+/g, '/')
    .replace(/\/+$/, '');

  if (!cleaned || cleaned === '/') return '/';
  const norm = cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
  const lower = norm.toLowerCase();

  if (lower === '/indice' || lower === '/índice' || lower === '/artigos') {
    return INDEX_ALL_PATH;
  }
  if (lower === '/protegidos' || lower === '/protegidas') {
    return INDEX_PROTECTED_PATH;
  }
  if (lower === '/por-categoria' || lower === '/categorias') {
    return INDEX_CATEGORIES_PATH;
  }
  if (lower.startsWith('/por-categoria/')) {
    const sub = norm.slice('/por-categoria/'.length).trim().toLowerCase();
    return sub ? `${INDEX_CATEGORIES_PATH}/${sub}` : INDEX_CATEGORIES_PATH;
  }
  if (lower === '/por-idioma' || lower === '/idiomas') {
    return INDEX_LANGUAGES_PATH;
  }
  if (lower.startsWith('/por-idioma/')) {
    const langCode = norm.slice('/por-idioma/'.length).trim().toUpperCase();
    return langCode ? `${INDEX_LANGUAGES_PATH}/${langCode}` : INDEX_LANGUAGES_PATH;
  }
  return INDEX_ALL_PATH;
}

export function getMainIndexParentPath(path: string): string {
  const norm = normalizeMainIndexExplorerPath(path);
  if (norm === '/') return '/';
  if (norm.startsWith(`${INDEX_CATEGORIES_PATH}/`)) return INDEX_CATEGORIES_PATH;
  if (norm.startsWith(`${INDEX_LANGUAGES_PATH}/`)) return INDEX_LANGUAGES_PATH;
  return '/';
}

function measureUtf8Bytes(text: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text).length;
  }
  return text.length;
}

function formatDateShort(ts: WikiPage['updatedAt'], locale: string): string {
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

export function getMainIndexCategoryBuckets(
  pages: WikiPage[]
): { slug: string; name: string; pages: WikiPage[] }[] {
  const map = new Map<string, { slug: string; name: string; pages: WikiPage[] }>();
  const uncategorized: WikiPage[] = [];

  for (const p of pages) {
    const cats = extractCategories(p.content);
    if (cats.length === 0) {
      uncategorized.push(p);
      continue;
    }
    for (const catName of cats) {
      const slug = toCategoryFolderSlug(catName);
      const existing = map.get(slug);
      if (existing) {
        existing.pages.push(p);
      } else {
        map.set(slug, { slug, name: catName, pages: [p] });
      }
    }
  }

  const result = Array.from(map.values()).sort((a, b) =>
    a.name.localeCompare(b.name, 'pt-BR')
  );
  if (uncategorized.length > 0) {
    result.push({
      slug: 'sem-categoria',
      name: 'Sem categoria',
      pages: uncategorized,
    });
  }
  return result;
}

export function getMainIndexLanguageBuckets(
  pages: WikiPage[]
): { lang: string; pages: WikiPage[] }[] {
  const map = new Map<string, WikiPage[]>();
  for (const p of pages) {
    const lang = (p.language ?? 'PT').toUpperCase();
    const list = map.get(lang);
    if (list) list.push(p);
    else map.set(lang, [p]);
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'))
    .map(([lang, list]) => ({ lang, pages: list }));
}

export interface BuildMainIndexParams {
  pages: WikiPage[];
  categoriesEnabled: boolean;
  locale: string;
  msg: TranslationMessages;
  extractExcerpt: (content: string) => string;
}

export function listMainIndexExplorerFolder(
  rawPath: string,
  params: BuildMainIndexParams
): MainIndexFolderListing {
  const { pages, categoriesEnabled, locale, msg, extractExcerpt } = params;
  const path = normalizeMainIndexExplorerPath(rawPath);
  const folderClass = classifyMainIndexFolder();
  const articleClass = classifyMainIndexArticleFile();

  const lockedPages = pages.filter((p) => p.isLocked);
  const categoryBuckets = categoriesEnabled
    ? getMainIndexCategoryBuckets(pages)
    : [];
  const langBuckets = getMainIndexLanguageBuckets(pages);

  const toArticleItem = (p: WikiPage, parentPath: string): MainIndexFsItem => {
    const filename = `${toSafeSlugBase(p.slug, p.id)}.wiki`;
    const lang = (p.language ?? 'PT').toUpperCase();
    const dateLabel = formatDateShort(p.updatedAt, locale);
    const updatedAtMs = p.updatedAt ? p.updatedAt.toMillis() : 0;
    const cats = categoriesEnabled ? extractCategories(p.content) : [];
    return {
      id: `idx-${p.id}`,
      name: filename,
      displayName: p.title,
      subtitle: `${msg.byLabel} ${p.lastEditorName} · ${msg.updatedOn} ${dateLabel}`,
      excerpt: extractExcerpt(p.content),
      path: `${parentPath}/${filename}`,
      parentPath,
      kind: 'article-file',
      classification: articleClass,
      statusLabel: `${lang} · v${p.version}${p.isLocked ? ` · ${msg.protectedPage}` : ''}`,
      dateLabel,
      updatedAtMs,
      sizeBytes: Math.max(96, measureUtf8Bytes(p.content || p.title)),
      categories: cats,
      wikiPage: p,
    };
  };

  if (path === '/') {
    const rootItems: MainIndexFsItem[] = [
      {
        id: 'dir-indice',
        name: 'indice',
        displayName: msg.articleIndex,
        subtitle: `${pages.length} artigo(s) publicados no índice principal`,
        excerpt: '',
        path: INDEX_ALL_PATH,
        parentPath: '/',
        kind: 'folder',
        classification: folderClass,
        statusLabel: `${pages.length} arquivo(s)`,
        dateLabel: formatDateShort(pages[0]?.updatedAt ?? null, locale),
        updatedAtMs: pages[0]?.updatedAt?.toMillis() ?? 0,
        sizeBytes: 0,
        categories: [],
        itemCount: pages.length,
      },
      {
        id: 'dir-protegidos',
        name: 'protegidos',
        displayName: msg.protectedPage,
        subtitle: `${lockedPages.length} página(s) protegidas contra edição comum`,
        excerpt: '',
        path: INDEX_PROTECTED_PATH,
        parentPath: '/',
        kind: 'folder',
        classification: folderClass,
        statusLabel: `${lockedPages.length} arquivo(s)`,
        dateLabel: formatDateShort(lockedPages[0]?.updatedAt ?? null, locale),
        updatedAtMs: lockedPages[0]?.updatedAt?.toMillis() ?? 0,
        sizeBytes: 0,
        categories: [],
        itemCount: lockedPages.length,
      },
    ];

    if (categoriesEnabled) {
      rootItems.push({
        id: 'dir-por-categoria',
        name: 'por-categoria',
        displayName: msg.categoriesLabel,
        subtitle: `${categoryBuckets.length} categoria(s) organizadas em pastas`,
        excerpt: '',
        path: INDEX_CATEGORIES_PATH,
        parentPath: '/',
        kind: 'folder',
        classification: folderClass,
        statusLabel: `${categoryBuckets.length} pasta(s)`,
        dateLabel: formatDateShort(pages[0]?.updatedAt ?? null, locale),
        updatedAtMs: pages[0]?.updatedAt?.toMillis() ?? 0,
        sizeBytes: 0,
        categories: [],
        itemCount: categoryBuckets.length,
      });
    }

    rootItems.push({
      id: 'dir-por-idioma',
      name: 'por-idioma',
      displayName: 'Idiomas',
      subtitle: `${langBuckets.length} idioma(s) presentes no índice`,
      excerpt: '',
      path: INDEX_LANGUAGES_PATH,
      parentPath: '/',
      kind: 'folder',
      classification: folderClass,
      statusLabel: `${langBuckets.length} pasta(s)`,
      dateLabel: formatDateShort(pages[0]?.updatedAt ?? null, locale),
      updatedAtMs: pages[0]?.updatedAt?.toMillis() ?? 0,
      sizeBytes: 0,
      categories: [],
      itemCount: langBuckets.length,
    });

    return {
      path: '/',
      folderName: msg.articleIndex,
      description:
        'Diretório raiz do Índice de artigos da página principal, organizado em pastas e arquivos de artigo (.wiki).',
      items: rootItems,
    };
  }

  if (path === INDEX_PROTECTED_PATH) {
    return {
      path: INDEX_PROTECTED_PATH,
      folderName: 'protegidos',
      description:
        'Páginas protegidas do índice principal classificadas como Arquivo de artigo (.wiki).',
      items: lockedPages.map((p) => toArticleItem(p, INDEX_PROTECTED_PATH)),
    };
  }

  if (path === INDEX_CATEGORIES_PATH && categoriesEnabled) {
    return {
      path: INDEX_CATEGORIES_PATH,
      folderName: 'por-categoria',
      description:
        'Pastas geradas pelas categorias declaradas nos artigos do índice principal.',
      items: categoryBuckets.map((bucket) => ({
        id: `dir-cat-${bucket.slug}`,
        name: bucket.slug,
        displayName: bucket.name,
        subtitle: `${bucket.pages.length} artigo(s) em "${bucket.name}"`,
        excerpt: '',
        path: `${INDEX_CATEGORIES_PATH}/${bucket.slug}`,
        parentPath: INDEX_CATEGORIES_PATH,
        kind: 'folder',
        classification: folderClass,
        statusLabel: `${bucket.pages.length} arquivo(s)`,
        dateLabel: formatDateShort(bucket.pages[0]?.updatedAt ?? null, locale),
        updatedAtMs: bucket.pages[0]?.updatedAt?.toMillis() ?? 0,
        sizeBytes: 0,
        categories: [bucket.name],
        itemCount: bucket.pages.length,
      })),
    };
  }

  if (path.startsWith(`${INDEX_CATEGORIES_PATH}/`) && categoriesEnabled) {
    const slug = path.slice(`${INDEX_CATEGORIES_PATH}/`.length).toLowerCase();
    const bucket = categoryBuckets.find((b) => b.slug === slug);
    return {
      path,
      folderName: bucket?.name ?? slug,
      description: bucket
        ? `Artigos da categoria "${bucket.name}", classificados como Arquivo de artigo (.wiki).`
        : 'Pasta de categoria sem artigos correspondentes no filtro atual.',
      items: (bucket?.pages ?? []).map((p) => toArticleItem(p, path)),
    };
  }

  if (path === INDEX_LANGUAGES_PATH) {
    return {
      path: INDEX_LANGUAGES_PATH,
      folderName: 'por-idioma',
      description:
        'Pastas classificadas por idioma dos artigos no índice principal.',
      items: langBuckets.map((bucket) => ({
        id: `dir-lang-${bucket.lang}`,
        name: bucket.lang,
        displayName: `Idioma ${bucket.lang}`,
        subtitle: `${bucket.pages.length} artigo(s) em ${bucket.lang}`,
        excerpt: '',
        path: `${INDEX_LANGUAGES_PATH}/${bucket.lang}`,
        parentPath: INDEX_LANGUAGES_PATH,
        kind: 'folder',
        classification: folderClass,
        statusLabel: `${bucket.pages.length} arquivo(s)`,
        dateLabel: formatDateShort(bucket.pages[0]?.updatedAt ?? null, locale),
        updatedAtMs: bucket.pages[0]?.updatedAt?.toMillis() ?? 0,
        sizeBytes: 0,
        categories: [],
        itemCount: bucket.pages.length,
      })),
    };
  }

  if (path.startsWith(`${INDEX_LANGUAGES_PATH}/`)) {
    const langCode = path.slice(`${INDEX_LANGUAGES_PATH}/`.length).toUpperCase();
    const matched = langBuckets.find((b) => b.lang === langCode)?.pages ?? [];
    return {
      path,
      folderName: langCode,
      description: `Artigos em idioma ${langCode} no índice principal, classificados como Arquivo de artigo (.wiki).`,
      items: matched.map((p) => toArticleItem(p, path)),
    };
  }

  return {
    path: INDEX_ALL_PATH,
    folderName: 'indice',
    description:
      'Todos os artigos publicados no índice da página principal, classificados como Arquivo de artigo (.wiki).',
    items: pages.map((p) => toArticleItem(p, INDEX_ALL_PATH)),
  };
}
