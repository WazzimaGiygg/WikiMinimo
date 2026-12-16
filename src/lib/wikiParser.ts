import {
  parseTemplateCall,
  resolveMagicWords,
  type ParsedTemplateCall,
} from './wikiTemplates.ts';
import { PERSONAL_COMM_SCHEME_REGEX } from './wikimediaNetwork.ts';

export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'italic'; value: string }
  | { type: 'code'; value: string }
  | { type: 'wikilink'; target: string; label: string }
  | { type: 'categorylink'; name: string; label: string }
  | { type: 'mention'; username: string; label: string }
  | { type: 'extlink'; url: string; label: string }
  | { type: 'image'; url: string; alt: string }
  | { type: 'template'; raw: string; parsed: ParsedTemplateCall };

export type TextAlign = 'left' | 'center' | 'right' | 'justify';

export type WikiBlock =
  | { type: 'heading'; level: 2 | 3; text: string; id: string; align?: TextAlign }
  | { type: 'paragraph'; tokens: InlineToken[]; align?: TextAlign }
  | { type: 'blockquote'; tokens: InlineToken[]; align?: TextAlign }
  | { type: 'ul'; items: InlineToken[][]; align?: TextAlign }
  | { type: 'ol'; items: InlineToken[][]; align?: TextAlign }
  | { type: 'image'; url: string; alt: string; align?: TextAlign }
  | { type: 'codeblock'; language: string; code: string }
  | { type: 'template'; raw: string; parsed: ParsedTemplateCall }
  | { type: 'hr' };

export interface TocEntry {
  id: string;
  level: 2 | 3;
  text: string;
}

export interface ParsedWikiDocument {
  blocks: WikiBlock[];
  toc: TocEntry[];
  categories: string[];
}

export interface ParsedDiffReference {
  slug: string | null;
  from: number;
  to: number;
}

export function slugifyWikiTitle(input: string): string {
  const normalized = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_\-\s]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  const fallback = normalized || 'pagina';
  return fallback.slice(0, 128);
}

export function buildWikiPageSlug(
  title: string,
  language = 'PT'
): string {
  const baseSlug = slugifyWikiTitle(title);
  const cleanLang = language
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 10);

  if (!cleanLang || cleanLang === 'PT') {
    return baseSlug;
  }

  const prefix = `${cleanLang.toLowerCase()}-`;
  const maxBaseLen = Math.max(1, 128 - prefix.length);
  return `${prefix}${baseSlug.slice(0, maxBaseLen)}`;
}

export function parseWikiLinkTarget(rawTarget: string): {
  pageTarget: string;
  sectionTitle?: string;
  sectionId?: string;
} {
  const trimmed = rawTarget.trim();
  const hashIndex = trimmed.indexOf('#');
  if (hashIndex === -1) {
    return { pageTarget: trimmed };
  }
  const pageTarget = trimmed.slice(0, hashIndex).trim();
  const sectionTitle = trimmed.slice(hashIndex + 1).trim();
  if (!sectionTitle) {
    return { pageTarget };
  }
  return {
    pageTarget,
    sectionTitle,
    sectionId: slugifyWikiTitle(sectionTitle),
  };
}

export function parseDiffLinkTarget(
  rawTarget: string,
  fallbackSlug?: string
): ParsedDiffReference | null {
  const trimmed = rawTarget.trim();
  const match =
    /^(?:Especial:Diff|Special:Diff|Diff)\s*[:/]\s*(.+)$/i.exec(trimmed);
  if (!match) return null;

  const rest = match[1].trim().replace(/^\/+|\/+$/g, '');
  if (!rest) return null;
  const segments = rest
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);

  if (segments.length === 1 && /^\d+$/.test(segments[0])) {
    const toNum = Number(segments[0]);
    if (!Number.isInteger(toNum) || toNum < 1) return null;
    return {
      slug: fallbackSlug ?? null,
      from: Math.max(0, toNum - 1),
      to: toNum,
    };
  }

  if (
    segments.length === 2 &&
    /^\d+$/.test(segments[0]) &&
    /^\d+$/.test(segments[1])
  ) {
    const first = Number(segments[0]);
    const second = Number(segments[1]);
    if (
      !Number.isInteger(first) ||
      !Number.isInteger(second) ||
      first < 0 ||
      second < 1 ||
      first === second
    ) {
      return null;
    }
    return {
      slug: fallbackSlug ?? null,
      from: Math.min(first, second),
      to: Math.max(first, second),
    };
  }

  if (segments.length >= 3) {
    const last = segments[segments.length - 1];
    const prev = segments[segments.length - 2];
    if (/^\d+$/.test(prev) && /^\d+$/.test(last)) {
      const slugRaw = segments.slice(0, -2).join('/');
      const first = Number(prev);
      const second = Number(last);
      if (first >= 0 && second >= 1 && first !== second) {
        return {
          slug: decodeURIComponent(slugRaw),
          from: Math.min(first, second),
          to: Math.max(first, second),
        };
      }
    }
  }

  if (segments.length >= 2) {
    const last = segments[segments.length - 1];
    if (/^\d+$/.test(last)) {
      const toNum = Number(last);
      if (toNum >= 1) {
        const slugRaw = segments.slice(0, -1).join('/');
        return {
          slug: decodeURIComponent(slugRaw),
          from: Math.max(0, toNum - 1),
          to: toNum,
        };
      }
    }
  }

  return null;
}

export function parseUserLinkTarget(rawTarget: string): string | null {
  const match =
    /^(?:Usuário|Usuario|Usuária|Usuaria|User)\s*:\s*(.+)$/i.exec(
      rawTarget.trim()
    );
  if (!match) return null;
  const clean = match[1].split('#')[0].trim();
  return clean || null;
}

export function resolveWikiLinkPage<T extends { language?: string }>(
  target: string,
  pagesBySlug: Map<string, T>,
  currentLang = 'PT'
): {
  targetSlug: string;
  page: T | undefined;
  sectionId?: string;
  sectionTitle?: string;
} {
  const { pageTarget, sectionId, sectionTitle } = parseWikiLinkTarget(target);
  if (!pageTarget) {
    return {
      targetSlug: '',
      page: undefined,
      sectionId,
      sectionTitle,
    };
  }

  const cleanLang =
    currentLang
      .toUpperCase()
      .replace(/[^A-Z]/g, '')
      .slice(0, 10) || 'PT';
  const preferredSlug = buildWikiPageSlug(pageTarget, cleanLang);
  const preferredPage = pagesBySlug.get(preferredSlug);
  if (preferredPage) {
    return { targetSlug: preferredSlug, page: preferredPage, sectionId, sectionTitle };
  }

  const plainSlug = slugifyWikiTitle(pageTarget);
  const plainPage = pagesBySlug.get(plainSlug);
  if (
    plainPage &&
    (cleanLang === 'PT' ||
      (plainPage.language ?? 'PT').toUpperCase() === cleanLang ||
      plainSlug.startsWith(`${cleanLang.toLowerCase()}-`))
  ) {
    return { targetSlug: plainSlug, page: plainPage, sectionId, sectionTitle };
  }

  const directSlug = pagesBySlug.get(pageTarget.trim().toLowerCase());
  if (directSlug) {
    return {
      targetSlug: pageTarget.trim().toLowerCase(),
      page: directSlug,
      sectionId,
      sectionTitle,
    };
  }

  return { targetSlug: preferredSlug, page: undefined, sectionId, sectionTitle };
}

function isSafeExternalUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048 || /[\u0000-\u001f\u007f\s]/.test(trimmed)) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.username || parsed.password) {
      return false;
    }
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isRestrictedCommUri(rawUrl: string): boolean {
  return PERSONAL_COMM_SCHEME_REGEX.test(rawUrl.trim());
}

const MAX_INLINE_TOKENS = 5000;

export function parseInlineTokens(line: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let remaining = line;

  const pattern =
    /(\{\{[^{}]*(?:\{\{[^{}]*\}\}[^{}]*)*\}\}|!\[([^\]]*)\]\(([^)\s]+)\)|\[\[(?:Imagem|Image|Ficheiro|Arquivo|File):([^\]|]+?)(?:\|([^\]]*))?\]\]|\[\[:(?:Categoria|Category):([^\]|]+?)(?:\|([^\]]*))?\]\]|\[\[([^\]|]+)(?:\|([^\]]+))?\]\]|\[([^\]]+)\]\(([^)\s]+)\)|\[((?:https?:\/\/|(?:mailto|tel|sms|smsto|mms|whatsapp|tg|sgnl|signal|discord|slack|skype|viber|line|facetime|facetime-audio|callto|sip|sips|xmpp|irc|ircs|matrix|msteams|zoommtg|weixin):)[^\s\]]+)(?:\s+([^\]]+))?\]|((?:https?:\/\/|(?:mailto|whatsapp|tg|sgnl|discord|slack|skype|viber|line|facetime|facetime-audio|callto|sip|sips|xmpp|irc|ircs|matrix|msteams|zoommtg|weixin):|(?:tel|sms|smsto|mms):(?=\+?\d))[^\s<>\]"')`]+)|'''([^']+)'''|\*\*([^*]+)\*\*|''([^']+)''|\*([^*]+)\*|`([^`]+)`)/i;

  while (remaining.length > 0) {
    if (tokens.length >= MAX_INLINE_TOKENS) {
      tokens.push({ type: 'text', value: remaining });
      break;
    }
    const match = pattern.exec(remaining);
    if (!match) {
      tokens.push({ type: 'text', value: remaining });
      break;
    }

    if (match.index > 0) {
      tokens.push({ type: 'text', value: remaining.slice(0, match.index) });
    }

    let matchedLength = match[0].length;

    if (match[1] !== undefined && match[1].startsWith('{{')) {
      const parsedTpl = parseTemplateCall(match[1]);
      if (parsedTpl) {
        tokens.push({ type: 'template', raw: match[1], parsed: parsedTpl });
      } else {
        tokens.push({ type: 'text', value: match[0] });
      }
    } else if (match[3] !== undefined) {
      const alt = (match[2] ?? '').trim();
      const url = match[3].trim();
      if (isSafeExternalUrl(url)) {
        tokens.push({ type: 'image', url, alt });
      } else {
        tokens.push({ type: 'text', value: match[0] });
      }
    } else if (match[4] !== undefined) {
      const url = match[4].trim();
      const alt = (match[5] ?? '').trim();
      if (isSafeExternalUrl(url)) {
        tokens.push({ type: 'image', url, alt });
      } else {
        tokens.push({ type: 'text', value: match[0] });
      }
    } else if (match[6] !== undefined) {
      const name = match[6].trim();
      const label = (match[7] ?? `Categoria:${name}`).trim();
      tokens.push({ type: 'categorylink', name, label });
    } else if (match[8] !== undefined) {
      const target = match[8].trim();
      const label = (match[9] ?? match[8]).trim();
      tokens.push({ type: 'wikilink', target, label });
    } else if (match[10] !== undefined && match[11] !== undefined) {
      const label = match[10].trim();
      const url = match[11].trim();
      if (isSafeExternalUrl(url) || isRestrictedCommUri(url)) {
        tokens.push({ type: 'extlink', url, label });
      } else {
        tokens.push({ type: 'text', value: match[0] });
      }
    } else if (match[12] !== undefined) {
      const url = match[12].trim();
      const label = (match[13] ?? url).trim();
      if (isSafeExternalUrl(url) || isRestrictedCommUri(url)) {
        tokens.push({ type: 'extlink', url, label });
      } else {
        tokens.push({ type: 'text', value: match[0] });
      }
    } else if (match[14] !== undefined) {
      const rawUrl = match[14];
      const cleanedUrl = rawUrl.replace(/[.,;:!?]+$/, '');
      matchedLength -= rawUrl.length - cleanedUrl.length;
      if (isSafeExternalUrl(cleanedUrl) || isRestrictedCommUri(cleanedUrl)) {
        tokens.push({ type: 'extlink', url: cleanedUrl, label: cleanedUrl });
      } else {
        tokens.push({ type: 'text', value: cleanedUrl });
      }
    } else if (match[15] !== undefined) {
      tokens.push({ type: 'bold', value: match[15] });
    } else if (match[16] !== undefined) {
      tokens.push({ type: 'bold', value: match[16] });
    } else if (match[17] !== undefined) {
      tokens.push({ type: 'italic', value: match[17] });
    } else if (match[18] !== undefined) {
      tokens.push({ type: 'italic', value: match[18] });
    } else if (match[19] !== undefined) {
      tokens.push({ type: 'code', value: match[19] });
    }

    remaining = remaining.slice(match.index + matchedLength);
  }

  // Safely split plain-text runs for explicit @usuario / @"Nome Completo" mentions
  const expanded: InlineToken[] = [];
  const mentionPattern =
    /(^|[\s(\["'—–,;:])(?:@"([^"\n]{2,60})"|@([A-Za-zÀ-ÖØ-öø-ÿ0-9][A-Za-zÀ-ÖØ-öø-ÿ0-9._-]{1,40}))(?=$|[\s)\].,;:!?"'—–])/g;

  for (const token of tokens) {
    if (token.type !== 'text' || !token.value.includes('@')) {
      expanded.push(token);
      continue;
    }

    const txt = token.value;
    let lastIdx = 0;
    mentionPattern.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = mentionPattern.exec(txt)) !== null) {
      const lead = m[1] ?? '';
      const rawName = (m[2] ?? m[3] ?? '').trim();
      const mentionStart = m.index + lead.length;
      if (!rawName || /^[^@\s]+\.[^@\s]{2,}$/.test(rawName) && rawName.includes('gmail.')) {
        continue;
      }
      if (mentionStart > lastIdx) {
        expanded.push({ type: 'text', value: txt.slice(lastIdx, mentionStart) });
      }
      expanded.push({
        type: 'mention',
        username: rawName,
        label: `@${rawName}`,
      });
      lastIdx = m.index + m[0].length;
    }
    if (lastIdx === 0) {
      expanded.push(token);
    } else if (lastIdx < txt.length) {
      expanded.push({ type: 'text', value: txt.slice(lastIdx) });
    }
  }

  return expanded;
}

function normalizeAlignToken(raw: string): TextAlign | undefined {
  const lower = raw.trim().toLowerCase();
  if (lower === 'left' || lower === 'esquerda') return 'left';
  if (lower === 'center' || lower === 'centro') return 'center';
  if (lower === 'right' || lower === 'direita') return 'right';
  if (lower === 'justify' || lower === 'justificado') return 'justify';
  return undefined;
}

function extractBlockAlignment(rawText: string): {
  align?: TextAlign;
  text: string;
} {
  const bracketMatch =
    /^\[(esquerda|left|centro|center|direita|right|justificado|justify)\]\s*([\s\S]*)$/i.exec(
      rawText.trim()
    );
  if (bracketMatch) {
    return {
      align: normalizeAlignToken(bracketMatch[1]),
      text: bracketMatch[2].trim(),
    };
  }

  const htmlAlignMatch =
    /^<(?:p|div)\s+(?:align=["']?(left|center|right|justify)["']?|style=["']\s*text-align:\s*(left|center|right|justify)\s*;?\s*["'])\s*>([\s\S]*?)<\/(?:p|div)>$/i.exec(
      rawText.trim()
    );
  if (htmlAlignMatch) {
    const rawAlign = htmlAlignMatch[1] || htmlAlignMatch[2] || '';
    return {
      align: normalizeAlignToken(rawAlign),
      text: htmlAlignMatch[3].trim(),
    };
  }

  return { text: rawText };
}

function parseStandaloneImage(
  rawText: string
): { url: string; alt: string } | null {
  const trimmed = rawText.trim();
  const mdMatch = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(trimmed);
  if (mdMatch) {
    const url = mdMatch[2].trim();
    if (isSafeExternalUrl(url)) {
      return { url, alt: mdMatch[1].trim() };
    }
    return null;
  }

  const wikiMatch =
    /^\[\[(?:Imagem|Image|Ficheiro|Arquivo|File):([^\]|]+?)(?:\|([^\]]*))?\]\]$/i.exec(
      trimmed
    );
  if (wikiMatch) {
    const url = wikiMatch[1].trim();
    if (isSafeExternalUrl(url)) {
      return { url, alt: (wikiMatch[2] ?? '').trim() };
    }
    return null;
  }

  return null;
}

function sanitizeCategoryName(raw: string): string {
  return raw
    .replace(/^(?:categoria|category)\s*:\s*/i, '')
    .replace(/[\[\]|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripCategoryTagsInLine(line: string): string {
  const parts = line.split(/(`[^`]+`)/g);
  return parts
    .map((part, idx) => {
      if (idx % 2 === 1) return part;
      return part.replace(
        /\[\[(?:Categoria|Category):([^\]|]+?)(?:\|[^\]]*)?\]\]/gi,
        ''
      );
    })
    .join('')
    .trim();
}

export function extractCategories(content: string): string[] {
  const withoutFencedCode = content.replace(/```[\s\S]*?```/g, '');
  const parts = withoutFencedCode.split(/(`[^`]+`)/g);
  const categories: string[] = [];
  const seen = new Set<string>();
  const regex = /\[\[(?:Categoria|Category):([^\]|]+?)(?:\|[^\]]*)?\]\]/gi;

  for (let i = 0; i < parts.length; i += 2) {
    const segment = parts[i];
    let m: RegExpExecArray | null;
    regex.lastIndex = 0;
    while ((m = regex.exec(segment)) !== null) {
      const name = sanitizeCategoryName(m[1]);
      if (!name) continue;
      const slug = slugifyWikiTitle(name);
      if (!seen.has(slug)) {
        seen.add(slug);
        categories.push(name);
      }
    }
  }

  return categories;
}

export function addCategoryToContent(
  content: string,
  rawCategory: string
): { content: string; categoryName: string | null } {
  const categoryName = sanitizeCategoryName(rawCategory);
  if (!categoryName) {
    return { content, categoryName: null };
  }
  const targetSlug = slugifyWikiTitle(categoryName);
  const existing = extractCategories(content);
  if (existing.some((c) => slugifyWikiTitle(c) === targetSlug)) {
    return { content, categoryName };
  }
  const trimmed = content.replace(/\s+$/, '');
  const separator = trimmed ? '\n\n' : '';
  return {
    content: `${trimmed}${separator}[[Categoria:${categoryName}]]`,
    categoryName,
  };
}

export function removeCategoryFromContent(
  content: string,
  categoryName: string
): string {
  const targetSlug = slugifyWikiTitle(categoryName);
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  let inCodeBlock = false;
  const keptLines: string[] = [];

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      inCodeBlock = !inCodeBlock;
      keptLines.push(line);
      continue;
    }
    if (inCodeBlock) {
      keptLines.push(line);
      continue;
    }

    const parts = line.split(/(`[^`]+`)/g);
    let removedSomething = false;
    const rebuilt = parts
      .map((part, idx) => {
        if (idx % 2 === 1) return part;
        return part.replace(
          /\[\[(?:Categoria|Category):([^\]|]+?)(?:\|[^\]]*)?\]\]/gi,
          (full, rawName: string) => {
            if (slugifyWikiTitle(sanitizeCategoryName(rawName)) === targetSlug) {
              removedSomething = true;
              return '';
            }
            return full;
          }
        );
      })
      .join('');

    if (removedSomething && rebuilt.trim() === '') {
      continue;
    }
    keptLines.push(removedSomething ? rebuilt.trimEnd() : line);
  }

  return keptLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export interface ParseWikiOptions {
  pageTitle?: string;
  totalArticlesCount?: number;
  lang?: string;
  templatesEnabled?: boolean;
}

function countBraceDelta(line: string): number {
  let delta = 0;
  for (let idx = 0; idx < line.length - 1; idx += 1) {
    if (line[idx] === '{' && line[idx + 1] === '{') {
      delta += 1;
      idx += 1;
    } else if (line[idx] === '}' && line[idx + 1] === '}') {
      delta -= 1;
      idx += 1;
    }
  }
  return delta;
}

function sanitizeWikiControlChars(input: string): string {
  return input.replace(
    /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g,
    ''
  );
}

export function parseWikiContent(
  content: string,
  options: ParseWikiOptions = {}
): ParsedWikiDocument {
  const safeContent = sanitizeWikiControlChars(content);
  const categories = extractCategories(safeContent);
  const resolvedSource =
    options.templatesEnabled === false
      ? safeContent
      : resolveMagicWords(safeContent, options);
  const rawLines = resolvedSource.replace(/\r\n/g, '\n').split('\n');
  const lines: string[] = [];
  let inFenced = false;
  for (const rawLine of rawLines) {
    if (rawLine.trim().startsWith('```')) {
      inFenced = !inFenced;
      lines.push(rawLine);
      continue;
    }
    if (inFenced) {
      lines.push(rawLine);
      continue;
    }
    const hadTag = /\[\[(?:Categoria|Category):[^\]|]+(?:\|[^\]]*)?\]\]/i.test(
      rawLine
    );
    const cleaned = stripCategoryTagsInLine(rawLine);
    if (hadTag && cleaned === '') {
      continue;
    }
    lines.push(hadTag ? cleaned : rawLine);
  }

  const blocks: WikiBlock[] = [];
  const toc: TocEntry[] = [];
  const seenIds = new Map<string, number>();

  const makeHeadingId = (text: string): string => {
    const base = slugifyWikiTitle(text) || 'secao';
    const count = seenIds.get(base) ?? 0;
    seenIds.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  };

  let i = 0;
  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (trimmed === '') {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const language = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: 'codeblock', language, code: codeLines.join('\n') });
      continue;
    }

    // Horizontal rule
    if (/^-{3,}$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    // Wiki-style headings (== H2 ==, === H3 ===) or Markdown (## H2, ### H3, # H2)
    const wikiH3 = /^===\s*(.+?)\s*===$/.exec(trimmed);
    const wikiH2 = /^==\s*(.+?)\s*==$/.exec(trimmed);
    const mdH3 = /^###\s+(.+)$/.exec(trimmed);
    const mdH2 = /^#{1,2}\s+(.+)$/.exec(trimmed);

    if (wikiH3 || mdH3) {
      const text = (wikiH3?.[1] ?? mdH3?.[1] ?? '').trim();
      const id = makeHeadingId(text);
      blocks.push({ type: 'heading', level: 3, text, id });
      toc.push({ id, level: 3, text });
      i++;
      continue;
    }

    if (wikiH2 || mdH2) {
      const text = (wikiH2?.[1] ?? mdH2?.[1] ?? '').trim();
      const id = makeHeadingId(text);
      blocks.push({ type: 'heading', level: 2, text, id });
      toc.push({ id, level: 2, text });
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2));
        i++;
      }
      const { align, text } = extractBlockAlignment(quoteLines.join(' '));
      blocks.push({
        type: 'blockquote',
        tokens: parseInlineTokens(text),
        align,
      });
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: InlineToken[][] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(parseInlineTokens(lines[i].trim().replace(/^[-*]\s+/, '')));
        i++;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: InlineToken[][] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(parseInlineTokens(lines[i].trim().replace(/^\d+\.\s+/, '')));
        i++;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Standalone Wikipedia template block ({{Info|...}}, {{Esboço}}, {{Navbox|...}}, etc.)
    if (trimmed.startsWith('{{')) {
      let depth = countBraceDelta(trimmed);
      if (depth <= 0 && /^\{\{[\s\S]+\}\}$/.test(trimmed)) {
        const parsedTpl = parseTemplateCall(trimmed);
        if (parsedTpl) {
          blocks.push({ type: 'template', raw: trimmed, parsed: parsedTpl });
          i++;
          continue;
        }
      } else if (depth > 0) {
        const tplLines: string[] = [rawLine];
        let look = i + 1;
        while (look < lines.length && depth > 0) {
          tplLines.push(lines[look]);
          depth += countBraceDelta(lines[look]);
          look += 1;
        }
        const combinedTpl = tplLines.join('\n').trim();
        if (depth <= 0 && combinedTpl.endsWith('}}')) {
          const parsedTpl = parseTemplateCall(combinedTpl);
          if (parsedTpl) {
            blocks.push({
              type: 'template',
              raw: combinedTpl,
              parsed: parsedTpl,
            });
            i = look;
            continue;
          }
        }
      }
    }

    // Standalone external image block
    const alignedCandidate = extractBlockAlignment(trimmed);
    const standaloneImg = parseStandaloneImage(alignedCandidate.text);
    if (standaloneImg) {
      blocks.push({
        type: 'image',
        url: standaloneImg.url,
        alt: standaloneImg.alt,
        align: alignedCandidate.align,
      });
      i++;
      continue;
    }

    // Paragraph (join consecutive plain lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const next = lines[i].trim();
      if (
        next === '' ||
        next.startsWith('```') ||
        /^-{3,}$/.test(next) ||
        /^={2,3}\s*.+?\s*={2,3}$/.test(next) ||
        /^#{1,3}\s+/.test(next) ||
        next.startsWith('> ') ||
        /^[-*]\s+/.test(next) ||
        /^\d+\.\s+/.test(next) ||
        (next.startsWith('{{') && (next.endsWith('}}') || countBraceDelta(next) > 0)) ||
        parseStandaloneImage(extractBlockAlignment(next).text) !== null
      ) {
        break;
      }
      paraLines.push(next);
      i++;
    }
    if (paraLines.length > 0) {
      const { align, text } = extractBlockAlignment(paraLines.join(' '));
      blocks.push({
        type: 'paragraph',
        tokens: parseInlineTokens(text),
        align,
      });
    }
  }

  return { blocks, toc, categories };
}

export function extractExcerpt(content: string, maxLength = 150): string {
  let strippedTemplates = content.replace(/```[\s\S]*?```/g, '');
  for (let pass = 0; pass < 4; pass += 1) {
    const next = strippedTemplates.replace(/\{\{[^{}]*\}\}/g, ' ');
    if (next === strippedTemplates) break;
    strippedTemplates = next;
  }

  const plain = strippedTemplates
    .replace(/\[\[(?:Categoria|Category):([^\]|]+?)(?:\|[^\]]*)?\]\]/gi, '')
    .replace(/\[\[:(?:Categoria|Category):([^\]|]+?)(?:\|([^\]]*))?\]\]/gi, (_, name, label) => label || name)
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[\[(?:Imagem|Image|Ficheiro|Arquivo|File):([^\]|]+?)(?:\|([^\]]*))?\]\]/gi, (_, _u, alt) => alt || '')
    .replace(/\[(esquerda|left|centro|center|direita|right|justificado|justify)\]\s*/gi, '')
    .replace(/<\/?(?:p|div)[^>]*>/gi, ' ')
    .replace(/={2,3}\s*(.+?)\s*={2,3}/g, '$1')
    .replace(/^#{1,3}\s+/gm, '')
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target, label) => label || target)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*'`>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (plain.length <= maxLength) return plain;
  return `${plain.slice(0, maxLength).trimEnd()}…`;
}

export function extractHeadingsFromContent(content: string): TocEntry[] {
  const safeContent = sanitizeWikiControlChars(content);
  const rawLines = safeContent.replace(/\r\n/g, '\n').split('\n');
  const toc: TocEntry[] = [];
  const seenIds = new Map<string, number>();
  let inFenced = false;

  const makeHeadingId = (text: string): string => {
    const base = slugifyWikiTitle(text) || 'secao';
    const count = seenIds.get(base) ?? 0;
    seenIds.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  };

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (trimmed.startsWith('```')) {
      inFenced = !inFenced;
      continue;
    }
    if (inFenced) continue;

    const wikiH3 = /^===\s*(.+?)\s*===$/.exec(trimmed);
    const wikiH2 = /^==\s*(.+?)\s*==$/.exec(trimmed);
    const mdH3 = /^###\s+(.+)$/.exec(trimmed);
    const mdH2 = /^#{1,2}\s+(.+)$/.exec(trimmed);

    if (wikiH3 || mdH3) {
      const text = (wikiH3?.[1] ?? mdH3?.[1] ?? '').trim();
      toc.push({ id: makeHeadingId(text), level: 3, text });
    } else if (wikiH2 || mdH2) {
      const text = (wikiH2?.[1] ?? mdH2?.[1] ?? '').trim();
      toc.push({ id: makeHeadingId(text), level: 2, text });
    }
  }

  return toc;
}

const MENTION_TEMPLATE_NAMES = new Set([
  'ping',
  'mencao',
  'resposta a',
  'reply to',
  'usuario',
  'usuaria',
  'user',
  'u',
]);

export function extractUserCitationsFromText(text: string): string[] {
  if (!text.trim()) return [];
  const withoutCode = text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]+`/g, ' ');

  const found = new Map<string, string>();
  const addName = (raw: string) => {
    const cleaned = raw.replace(/\s+/g, ' ').trim();
    if (!cleaned || cleaned.length < 2) return;
    const key = cleaned
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    if (!found.has(key)) {
      found.set(key, cleaned);
    }
  };

  // 1. [[Usuário:Nome]] / [[User:Name]]
  const userLinkRegex =
    /\[\[(?:Usuário|Usuario|Usuária|Usuaria|User)\s*:\s*([^\]|#]+?)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]/gi;
  let m: RegExpExecArray | null;
  while ((m = userLinkRegex.exec(withoutCode)) !== null) {
    addName(m[1]);
  }

  // 2. {{Ping|Nome1|Nome2}}, {{Menção|Nome}}, {{Resposta a|Nome}}, {{Usuário|Nome}}, {{User|Name}}
  const tplRegex = /\{\{([^{}]+)\}\}/g;
  while ((m = tplRegex.exec(withoutCode)) !== null) {
    const parsed = parseTemplateCall(`{{${m[1]}}}`);
    if (!parsed || !MENTION_TEMPLATE_NAMES.has(parsed.normalizedName)) continue;
    for (const pos of parsed.positional) {
      addName(pos);
    }
    for (const key of ['usuario', 'user', 'nome', 'name', 'alvo', 'target']) {
      const val = parsed.named[key];
      if (val) addName(val);
    }
  }

  // 3. Explicit @"Nome Completo" and @Identificador
  const mentionRegex =
    /(?:^|[\s(\["'—–,;:])(?:@"([^"\n]{2,60})"|@([A-Za-zÀ-ÖØ-öø-ÿ0-9][A-Za-zÀ-ÖØ-öø-ÿ0-9._-]{1,40}))(?=$|[\s)\].,;:!?"'—–])/g;
  while ((m = mentionRegex.exec(withoutCode)) !== null) {
    addName(m[1] ?? m[2] ?? '');
  }

  return Array.from(found.values());
}

const REFERENCE_TEMPLATE_NAMES = new Set([
  'artigo principal',
  'main',
  'ver tambem',
  'see also',
  'mais detalhes',
  'further',
  'distinguir',
  'distinguish',
  'redirecionamento',
  'redirect',
  'para',
  'for',
  'ref-artigo',
  'ref artigo',
  'article ref',
  'referencia artigo',
  'diff',
  'diff link',
  'artigo relacionado',
]);

export function extractArticleReferencesFromContent<T extends { slug: string; language?: string }>(
  content: string,
  pagesBySlug: Map<string, T>,
  pageLang = 'PT',
  selfSlug?: string
): string[] {
  if (!content.trim()) return [];
  const withoutCode = content
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]+`/g, ' ');

  const referencedSlugs = new Set<string>();
  const tryAddTarget = (rawTarget: string) => {
    const trimmed = rawTarget.trim();
    if (!trimmed) return;
    if (/^(?:Categoria|Category|Imagem|Image|Ficheiro|Arquivo|File|Usuário|Usuario|Usuária|Usuaria|User)\s*:/i.test(trimmed)) {
      return;
    }
    const diffTarget = parseDiffLinkTarget(trimmed, selfSlug);
    if (diffTarget) {
      if (diffTarget.slug && pagesBySlug.has(diffTarget.slug) && diffTarget.slug !== selfSlug) {
        referencedSlugs.add(diffTarget.slug);
      }
      return;
    }
    const resolved = resolveWikiLinkPage(trimmed, pagesBySlug, pageLang);
    if (resolved.page && resolved.targetSlug && resolved.targetSlug !== selfSlug) {
      referencedSlugs.add(resolved.targetSlug);
    }
  };

  // 1. Standard [[Artigo]] / [[Artigo#Seção]] / [[Especial:Diff/...]]
  const wikilinkRegex = /\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g;
  let m: RegExpExecArray | null;
  while ((m = wikilinkRegex.exec(withoutCode)) !== null) {
    const rawTarget = m[1].trim();
    if (rawTarget.startsWith(':')) continue;
    tryAddTarget(rawTarget);
  }

  // 2. Templates referencing articles or diffs
  const tplRegex = /\{\{([^{}]*(?:\{\{[^{}]*\}\}[^{}]*)*)\}\}/g;
  while ((m = tplRegex.exec(withoutCode)) !== null) {
    const parsed = parseTemplateCall(`{{${m[1]}}}`);
    if (!parsed) continue;
    if (!REFERENCE_TEMPLATE_NAMES.has(parsed.normalizedName)) continue;
    if (parsed.normalizedName === 'diff' || parsed.normalizedName === 'diff link') {
      const pageArg =
        parsed.named['pagina'] ??
        parsed.named['page'] ??
        parsed.named['artigo'] ??
        parsed.named['article'] ??
        parsed.positional[0] ??
        '';
      if (pageArg) {
        tryAddTarget(pageArg);
      }
      continue;
    }
    if (
      parsed.normalizedName === 'ref-artigo' ||
      parsed.normalizedName === 'ref artigo' ||
      parsed.normalizedName === 'article ref' ||
      parsed.normalizedName === 'referencia artigo' ||
      parsed.normalizedName === 'artigo relacionado'
    ) {
      const art =
        parsed.named['artigo'] ??
        parsed.named['article'] ??
        parsed.named['pagina'] ??
        parsed.named['page'] ??
        parsed.positional[0] ??
        '';
      if (art) tryAddTarget(art);
      continue;
    }
    for (const pos of parsed.positional) {
      tryAddTarget(pos);
    }
  }

  return Array.from(referencedSlugs);
}
