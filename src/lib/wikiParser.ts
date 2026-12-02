export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'italic'; value: string }
  | { type: 'code'; value: string }
  | { type: 'wikilink'; target: string; label: string }
  | { type: 'extlink'; url: string; label: string };

export type WikiBlock =
  | { type: 'heading'; level: 2 | 3; text: string; id: string }
  | { type: 'paragraph'; tokens: InlineToken[] }
  | { type: 'blockquote'; tokens: InlineToken[] }
  | { type: 'ul'; items: InlineToken[][] }
  | { type: 'ol'; items: InlineToken[][] }
  | { type: 'codeblock'; language: string; code: string }
  | { type: 'hr' };

export interface TocEntry {
  id: string;
  level: 2 | 3;
  text: string;
}

export interface ParsedWikiDocument {
  blocks: WikiBlock[];
  toc: TocEntry[];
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

function isSafeExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function parseInlineTokens(line: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let remaining = line;

  const pattern =
    /(\[\[([^\]|]+)(?:\|([^\]]+))?\]\]|\[([^\]]+)\]\(([^)\s]+)\)|'''([^']+)'''|\*\*([^*]+)\*\*|''([^']+)''|\*([^*]+)\*|`([^`]+)`)/;

  while (remaining.length > 0) {
    const match = pattern.exec(remaining);
    if (!match) {
      tokens.push({ type: 'text', value: remaining });
      break;
    }

    if (match.index > 0) {
      tokens.push({ type: 'text', value: remaining.slice(0, match.index) });
    }

    if (match[2] !== undefined) {
      const target = match[2].trim();
      const label = (match[3] ?? match[2]).trim();
      tokens.push({ type: 'wikilink', target, label });
    } else if (match[4] !== undefined && match[5] !== undefined) {
      const label = match[4].trim();
      const url = match[5].trim();
      if (isSafeExternalUrl(url)) {
        tokens.push({ type: 'extlink', url, label });
      } else {
        tokens.push({ type: 'text', value: match[0] });
      }
    } else if (match[6] !== undefined) {
      tokens.push({ type: 'bold', value: match[6] });
    } else if (match[7] !== undefined) {
      tokens.push({ type: 'bold', value: match[7] });
    } else if (match[8] !== undefined) {
      tokens.push({ type: 'italic', value: match[8] });
    } else if (match[9] !== undefined) {
      tokens.push({ type: 'italic', value: match[9] });
    } else if (match[10] !== undefined) {
      tokens.push({ type: 'code', value: match[10] });
    }

    remaining = remaining.slice(match.index + match[0].length);
  }

  return tokens;
}

export function parseWikiContent(content: string): ParsedWikiDocument {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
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
      blocks.push({
        type: 'blockquote',
        tokens: parseInlineTokens(quoteLines.join(' ')),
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
        /^\d+\.\s+/.test(next)
      ) {
        break;
      }
      paraLines.push(next);
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push({
        type: 'paragraph',
        tokens: parseInlineTokens(paraLines.join(' ')),
      });
    }
  }

  return { blocks, toc };
}

export function extractExcerpt(content: string, maxLength = 150): string {
  const plain = content
    .replace(/```[\s\S]*?```/g, '')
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
