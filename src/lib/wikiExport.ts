import { strToU8, zipSync, type Zippable } from 'fflate';
import type { Timestamp } from 'firebase/firestore';
import type { WikiPage } from '../types/wiki';

export interface ExportedWikiPageJson {
  id: string;
  slug: string;
  title: string;
  language: string;
  content: string;
  summary: string;
  authorId: string;
  authorName: string;
  lastEditorId: string;
  lastEditorName: string;
  version: number;
  isPublished: boolean;
  isLocked: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface WikiPagesZipBuildResult {
  filename: string;
  pageCount: number;
  byteSize: number;
  archiveBytes: Uint8Array;
}

function timestampToIso(ts: Timestamp | null | undefined): string | null {
  if (!ts) return null;
  try {
    if (typeof ts.toDate === 'function') {
      return ts.toDate().toISOString();
    }
  } catch {
    // Ignore malformed timestamps
  }
  return null;
}

export function serializeWikiPageForExport(
  page: WikiPage
): ExportedWikiPageJson {
  return {
    id: page.id || page.slug,
    slug: page.slug,
    title: page.title,
    language: (page.language ?? 'PT').toUpperCase(),
    content: page.content,
    summary: page.summary ?? '',
    authorId: page.authorId,
    authorName: page.authorName,
    lastEditorId: page.lastEditorId,
    lastEditorName: page.lastEditorName,
    version: page.version,
    isPublished: Boolean(page.isPublished),
    isLocked: Boolean(page.isLocked),
    createdAt: timestampToIso(page.createdAt),
    updatedAt: timestampToIso(page.updatedAt),
  };
}

function buildSafeJsonFilename(slug: string, usedNames: Set<string>): string {
  const base =
    slug
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .replace(/^_+|_+$/g, '') || 'pagina';
  let candidate = `${base}.json`;
  let suffix = 2;
  while (usedNames.has(candidate)) {
    candidate = `${base}_${suffix}.json`;
    suffix += 1;
  }
  usedNames.add(candidate);
  return candidate;
}

export function buildAllPagesJsonZip(
  pages: WikiPage[],
  exportedAtIso = new Date().toISOString()
): WikiPagesZipBuildResult {
  const sortedPages = [...pages].sort((a, b) =>
    a.slug.localeCompare(b.slug, 'pt-BR')
  );
  const serialized = sortedPages.map(serializeWikiPageForExport);

  const files: Zippable = {};
  const usedNames = new Set<string>();
  const indexEntries: {
    slug: string;
    title: string;
    language: string;
    version: number;
    file: string;
  }[] = [];

  for (const item of serialized) {
    const fileName = buildSafeJsonFilename(item.slug, usedNames);
    const relativePath = `pages/${fileName}`;
    files[relativePath] = strToU8(JSON.stringify(item, null, 2));
    indexEntries.push({
      slug: item.slug,
      title: item.title,
      language: item.language,
      version: item.version,
      file: relativePath,
    });
  }

  const consolidatedPayload = {
    source: 'MinimoWiki',
    format: 'minimowiki-pages-json-v1',
    exportedAt: exportedAtIso,
    totalPages: serialized.length,
    pages: serialized,
  };
  files['minimowiki-todas-as-paginas.json'] = strToU8(
    JSON.stringify(consolidatedPayload, null, 2)
  );

  const manifestPayload = {
    source: 'MinimoWiki',
    format: 'minimowiki-pages-archive-manifest-v1',
    exportedAt: exportedAtIso,
    totalPages: serialized.length,
    languages: Array.from(new Set(serialized.map((p) => p.language))).sort(),
    consolidatedFile: 'minimowiki-todas-as-paginas.json',
    pages: indexEntries,
  };
  files['manifest.json'] = strToU8(JSON.stringify(manifestPayload, null, 2));

  const archiveBytes = zipSync(files, { level: 6 });
  const dateStamp = exportedAtIso.slice(0, 10);
  const filename = `minimowiki-paginas-json-${dateStamp}.zip`;

  return {
    filename,
    pageCount: serialized.length,
    byteSize: archiveBytes.byteLength,
    archiveBytes,
  };
}

export function downloadAllPagesJsonZip(
  pages: WikiPage[]
): WikiPagesZipBuildResult {
  const result = buildAllPagesJsonZip(pages);
  const copy = new Uint8Array(result.archiveBytes.byteLength);
  copy.set(result.archiveBytes);
  const blob = new Blob([copy.buffer], { type: 'application/zip' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = result.filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);
  return result;
}
