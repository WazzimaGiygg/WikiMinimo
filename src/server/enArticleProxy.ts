import crypto from 'crypto';
import dns from 'dns/promises';
import type { Request } from 'express';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  buildWikiMarkdownFromImportedArticle,
  filterSafeSources,
  isWikipediaOrBlockedImportUrl,
  type EnArticleSource,
  type ImportedEnArticlePayload,
  type PopularEnArticleCandidate,
} from '../lib/enWikiImporter.ts';
import {
  CHRONUS_DENIED_MESSAGE,
  DARKWEB_AND_TOR_DOMAIN_REGEX,
  matchArchiveCrawlerIp,
  matchTorOrDarkwebIp,
  matchWikimediaIp,
} from '../lib/wikimediaNetwork.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const FIREBASE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const OUTBOUND_USER_AGENT =
  'MinimoWiki-Importer/1.0 (+https://wazzimagiygg.com/; non-wikipedia-reader)';
const MAX_HTML_BYTES = 1_500_000;
const FETCH_TIMEOUT_MS = 10_000;

let cachedProjectId: string | null = null;
let cachedCerts: Record<string, string> = {};
let cachedCertsExpiresAt = 0;

function getFirebaseProjectId(): string {
  if (cachedProjectId) return cachedProjectId;
  const configPath = path.resolve(__dirname, '../../firebase-applet-config.json');
  const raw = fs.readFileSync(configPath, 'utf-8');
  const parsed = JSON.parse(raw) as { projectId?: unknown };
  if (typeof parsed.projectId !== 'string' || !parsed.projectId.trim()) {
    throw new Error('Firebase projectId is missing in configuration.');
  }
  cachedProjectId = parsed.projectId.trim();
  return cachedProjectId;
}

async function getGoogleCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (Object.keys(cachedCerts).length > 0 && now < cachedCertsExpiresAt) {
    return cachedCerts;
  }

  const res = await fetch(FIREBASE_CERTS_URL, {
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) {
    throw new Error(`Unable to fetch Firebase public keys (${res.status})`);
  }
  const certs = (await res.json()) as Record<string, string>;
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/i.exec(cacheControl);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  cachedCerts = certs;
  cachedCertsExpiresAt = now + Math.max(60, Math.min(maxAgeSec, 86400)) * 1000;
  return cachedCerts;
}

function base64UrlToBuffer(segment: string): Buffer {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

export async function verifyFirebaseBearerToken(req: Request): Promise<{
  uid: string;
  email: string | null;
}> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('Autenticação obrigatória para importar artigos.');
  }
  const token = authHeader.slice(7).trim();
  if (!token || token.length > 8192) {
    throw new Error('Token de autenticação inválido.');
  }
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Token de autenticação inválido.');
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  let header: { alg?: string; kid?: string };
  let payload: {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
  };
  try {
    header = JSON.parse(
      base64UrlToBuffer(headerB64).toString('utf8')
    ) as { alg?: string; kid?: string };
    payload = JSON.parse(
      base64UrlToBuffer(payloadB64).toString('utf8')
    ) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
    };
  } catch {
    throw new Error('Token de autenticação inválido.');
  }

  if (
    header.alg !== 'RS256' ||
    typeof header.kid !== 'string' ||
    !header.kid.trim()
  ) {
    throw new Error('Algoritmo de token inválido.');
  }

  const certs = await getGoogleCerts();
  const certPem = Object.hasOwn(certs, header.kid) ? certs[header.kid] : undefined;
  if (!certPem) {
    throw new Error('Chave pública de autenticação expirada ou desconhecida.');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const sigBuf = base64UrlToBuffer(signatureB64);
  if (!verifier.verify(certPem, sigBuf)) {
    throw new Error('Assinatura do token de autenticação inválida.');
  }

  const projectId = getFirebaseProjectId();
  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.aud !== projectId) {
    throw new Error('Audiência do token inválida.');
  }
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error('Emissor do token inválido.');
  }
  if (
    !payload.sub ||
    typeof payload.sub !== 'string' ||
    !/^[a-zA-Z0-9_-]{1,128}$/.test(payload.sub)
  ) {
    throw new Error('Usuário do token inválido.');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    throw new Error('Sessão expirada. Faça login novamente.');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
    throw new Error('Carimbo de tempo do token inválido.');
  }
  if (payload.email_verified !== true) {
    throw new Error('É necessário ter um e-mail verificado para importar artigos.');
  }

  return {
    uid: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : null,
  };
}

function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 0 && parts[2] === 0) return true;
  if (a === 192 && b === 168) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true;
  return false;
}

function isPrivateOrReservedIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!ip) return true;
  if (net.isIPv4(ip)) {
    return isPrivateOrReservedIpv4(ip);
  }
  if (net.isIPv6(ip)) {
    if (ip === '::' || ip === '::1') return true;
    if (ip.startsWith('::ffff:')) {
      return isPrivateOrReservedIpv4(ip.slice(7));
    }
    if (ip.startsWith('fc') || ip.startsWith('fd')) return true;
    if (/^fe[89ab]/.test(ip)) return true;
    if (ip.startsWith('ff')) return true;
    return false;
  }
  return true;
}

export class ImportBlockedError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

async function validateExternalTargetUrl(rawUrl: string): Promise<URL> {
  if (rawUrl.length > 2048 || /[\r\n\0]/.test(rawUrl)) {
    throw new ImportBlockedError('URL inválida ou longa demais.', 400);
  }
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new ImportBlockedError('Informe uma URL HTTP/HTTPS válida.', 400);
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new ImportBlockedError('Apenas protocolos HTTP e HTTPS são permitidos.', 400);
  }
  if (parsed.username || parsed.password) {
    throw new ImportBlockedError('URLs com credenciais embutidas não são permitidas.', 400);
  }
  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    throw new ImportBlockedError('Apenas portas padrão Web (80/443) são permitidas.', 400);
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    DARKWEB_AND_TOR_DOMAIN_REGEX.test(host)
  ) {
    throw new ImportBlockedError(
      'Endereços locais, internos ou da darkweb (.onion, .i2p, Tor) não são permitidos.',
      403
    );
  }

  const wikiCheck = isWikipediaOrBlockedImportUrl(parsed.toString());
  if (wikiCheck.blocked) {
    throw new ImportBlockedError(
      wikiCheck.message || `${CHRONUS_DENIED_MESSAGE}`,
      403
    );
  }

  const bareHost = host.replace(/^\[|\]$/g, '');
  if (net.isIP(bareHost) !== 0) {
    if (isPrivateOrReservedIp(bareHost)) {
      throw new ImportBlockedError('Endereços IP privados ou reservados não são permitidos.', 403);
    }
    if (
      matchWikimediaIp(bareHost).matched ||
      matchArchiveCrawlerIp(bareHost).matched ||
      matchTorOrDarkwebIp(bareHost).matched
    ) {
      throw new ImportBlockedError(
        `${CHRONUS_DENIED_MESSAGE} (IP Tor/Darkweb/Wikimedia/Archive bloqueado)`,
        403
      );
    }
    return parsed;
  }

  let resolved: { address: string; family: number }[];
  try {
    resolved = await dns.lookup(host, { all: true });
  } catch {
    throw new ImportBlockedError(
      `Não foi possível resolver o domínio "${host}".`,
      400
    );
  }

  if (!resolved || resolved.length === 0) {
    throw new ImportBlockedError(`Domínio "${host}" sem endereços IP válidos.`, 400);
  }

  for (const entry of resolved) {
    if (isPrivateOrReservedIp(entry.address)) {
      throw new ImportBlockedError('O domínio resolve para uma rede privada bloqueada.', 403);
    }
    if (
      matchWikimediaIp(entry.address).matched ||
      matchArchiveCrawlerIp(entry.address).matched ||
      matchTorOrDarkwebIp(entry.address).matched
    ) {
      throw new ImportBlockedError(
        `${CHRONUS_DENIED_MESSAGE} (Rede Tor/Darkweb/Wikimedia/Archive bloqueada)`,
        403
      );
    }
  }

  return parsed;
}

async function safeFetchWithRedirects(
  rawUrl: string,
  acceptHeader: string
): Promise<{ finalUrl: string; text: string; contentType: string }> {
  let currentUrl = rawUrl;
  for (let hop = 0; hop <= 3; hop += 1) {
    const validated = await validateExternalTargetUrl(currentUrl);
    const res = await fetch(validated.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        'User-Agent': OUTBOUND_USER_AGENT,
        Accept: acceptHeader,
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) {
        throw new ImportBlockedError('Redirecionamento inválido sem destino.', 502);
      }
      currentUrl = new URL(location, validated.toString()).toString();
      continue;
    }

    if (!res.ok) {
      throw new ImportBlockedError(
        `O site de origem retornou HTTP ${res.status}. Tente outro artigo ou importe um resumo/fonte diretamente.`,
        res.status === 404 ? 404 : 502
      );
    }

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const mimeType = contentType.split(';')[0].trim();
    if (
      mimeType &&
      !mimeType.startsWith('text/') &&
      !mimeType.includes('html') &&
      !mimeType.includes('xml') &&
      !mimeType.includes('json')
    ) {
      await res.body?.cancel();
      throw new ImportBlockedError(
        `Tipo de conteúdo não suportado para importação (${mimeType}).`,
        415
      );
    }

    const reader = res.body?.getReader();
    if (!reader) {
      const text = await res.text();
      return {
        finalUrl: validated.toString(),
        text: text.slice(0, MAX_HTML_BYTES),
        contentType,
      };
    }

    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > MAX_HTML_BYTES) {
          chunks.push(value.slice(0, MAX_HTML_BYTES - (totalBytes - value.byteLength)));
          await reader.cancel();
          break;
        }
        chunks.push(value);
      }
    }

    const combined = Buffer.concat(chunks.map((c) => Buffer.from(c)));
    return {
      finalUrl: validated.toString(),
      text: combined.toString('utf8'),
      contentType,
    };
  }

  throw new ImportBlockedError('Muitos redirecionamentos na URL informada.', 502);
}

function safeFromCodePoint(code: number): string {
  if (!Number.isInteger(code)) return '';
  if (code === 0x09 || code === 0x0a || code === 0x0d) {
    return String.fromCodePoint(code);
  }
  if (code < 0x20 || code > 0x10ffff) return '';
  if (code >= 0x7f && code <= 0x9f) return '';
  if (code >= 0xd800 && code <= 0xdfff) return '';
  return String.fromCodePoint(code);
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/&#(\d+);/g, (_, num: string) => safeFromCodePoint(Number(num)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) =>
      safeFromCodePoint(parseInt(hex, 16))
    );
}

function stripTagsClean(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMetaContent(html: string, attrValue: string): string {
  const escaped = attrValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const p1 = new RegExp(
    `<meta[^>]+(?:name|property)=["']${escaped}["'][^>]+content=["']([^"']+)["']`,
    'i'
  );
  const p2 = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+(?:name|property)=["']${escaped}["']`,
    'i'
  );
  const match = p1.exec(html) || p2.exec(html);
  return match ? decodeHtmlEntities(match[1]).trim() : '';
}

function extractCanonicalHref(html: string): string {
  const m1 = /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i.exec(html);
  const m2 = /<link[^>]+href=["']([^"']+)["'][^>]+rel=["']canonical["']/i.exec(html);
  return (m1?.[1] ?? m2?.[1] ?? '').trim();
}

function convertInlineHtmlToWiki(fragment: string, baseUrl: string): string {
  let text = fragment;

  text = text.replace(
    /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,
    (_full, rawHref: string, innerHtml: string) => {
      const label = stripTagsClean(innerHtml);
      try {
        const abs = new URL(decodeHtmlEntities(rawHref), baseUrl).toString();
        if (isWikipediaOrBlockedImportUrl(abs).blocked) {
          return label || CHRONUS_DENIED_MESSAGE;
        }
        if (abs.startsWith('http://') || abs.startsWith('https://')) {
          return label ? `[${abs} ${label}]` : abs;
        }
      } catch {
        // Not a URL
      }
      return label;
    }
  );

  text = text.replace(/<(?:strong|b)\b[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, (_m, inner: string) => {
    const clean = stripTagsClean(inner);
    return clean ? `**${clean}**` : '';
  });

  text = text.replace(/<(?:em|i)\b[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, (_m, inner: string) => {
    const clean = stripTagsClean(inner);
    return clean ? `*${clean}*` : '';
  });

  text = text.replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, (_m, inner: string) => {
    const clean = stripTagsClean(inner);
    return clean ? `\`${clean.replace(/`/g, '')}\`` : '';
  });

  text = text.replace(/<br\s*\/?>/gi, ' ');
  return decodeHtmlEntities(text.replace(/<[^>]+>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();
}

function extractOutboundSources(htmlScope: string, baseUrl: string): EnArticleSource[] {
  const rawSources: EnArticleSource[] = [];
  const baseHost = new URL(baseUrl).hostname.toLowerCase();
  const anchorRegex = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;

  while ((m = anchorRegex.exec(htmlScope)) !== null) {
    const rawHref = decodeHtmlEntities(m[1]).trim();
    const label = stripTagsClean(m[2]);
    if (!rawHref || rawHref.startsWith('#')) continue;
    try {
      const abs = new URL(rawHref, baseUrl);
      if (abs.protocol !== 'https:' && abs.protocol !== 'http:') continue;
      if (abs.hostname.toLowerCase() === baseHost && abs.pathname.length < 3) continue;
      const urlStr = abs.toString();
      if (isWikipediaOrBlockedImportUrl(urlStr).blocked) continue;
      rawSources.push({
        label: label.length >= 4 && label.length <= 120 ? label : `${abs.hostname}${abs.pathname.slice(0, 40)}`,
        url: urlStr,
      });
    } catch {
      // Ignore malformed href
    }
    if (rawSources.length >= 25) break;
  }

  return filterSafeSources(rawSources).slice(0, 12);
}

function convertHtmlArticleToWikiSections(html: string, baseUrl: string): {
  bodyText: string;
  extractedSources: EnArticleSource[];
} {
  // Isolate <article> or <main> when available
  const articleMatch = /<article\b[^>]*>([\s\S]*?)<\/article>/i.exec(html);
  const mainMatch = /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(html);
  let scope = articleMatch?.[1] ?? mainMatch?.[1] ?? html;

  // Strip non-content elements
  scope = scope
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|noscript|svg|nav|footer|aside|form|button|iframe)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');

  const extractedSources = extractOutboundSources(scope, baseUrl);
  const outputBlocks: string[] = [];

  // Process structural blocks in document order
  const blockRegex =
    /<(h1|h2|h3|h4|p|blockquote|pre|ul|ol)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let m: RegExpExecArray | null;
  let seenBlocks = 0;

  while ((m = blockRegex.exec(scope)) !== null) {
    const tag = m[1].toLowerCase();
    const inner = m[2];

    if (tag === 'h1') {
      continue; // Page title already becomes the Wiki H1
    }

    if (tag === 'h2') {
      const heading = stripTagsClean(inner);
      if (heading && heading.length >= 2 && heading.length <= 140) {
        outputBlocks.push(`== ${heading} ==`);
      }
    } else if (tag === 'h3' || tag === 'h4') {
      const heading = stripTagsClean(inner);
      if (heading && heading.length >= 2 && heading.length <= 140) {
        outputBlocks.push(`=== ${heading} ===`);
      }
    } else if (tag === 'p') {
      const para = convertInlineHtmlToWiki(inner, baseUrl);
      if (para && para.length >= 25) {
        outputBlocks.push(para);
      }
    } else if (tag === 'blockquote') {
      const quote = convertInlineHtmlToWiki(inner, baseUrl);
      if (quote && quote.length >= 10) {
        outputBlocks.push(`> ${quote}`);
      }
    } else if (tag === 'pre') {
      const code = decodeHtmlEntities(inner.replace(/<[^>]+>/g, '')).trim();
      if (code) {
        outputBlocks.push(`\`\`\`\n${code.slice(0, 4000)}\n\`\`\``);
      }
    } else if (tag === 'ul' || tag === 'ol') {
      const items: string[] = [];
      const liRegex = /<li\b[^>]*>([\s\S]*?)<\/li>/gi;
      let liMatch: RegExpExecArray | null;
      let idx = 1;
      while ((liMatch = liRegex.exec(inner)) !== null) {
        const line = convertInlineHtmlToWiki(liMatch[1], baseUrl);
        if (line && line.length >= 3) {
          items.push(tag === 'ol' ? `${idx}. ${line}` : `* ${line}`);
          idx += 1;
        }
      }
      if (items.length > 0) {
        outputBlocks.push(items.join('\n'));
      }
    }

    seenBlocks += 1;
    if (seenBlocks > 180) break;
  }

  return {
    bodyText: outputBlocks.join('\n\n').trim(),
    extractedSources,
  };
}

function convertMarkdownToWikiBody(markdown: string): string {
  const sanitizedMarkdown = markdown
    .replace(/<(script|style|iframe|object|embed)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(?:script|iframe|object|embed)\b[^>]*\/?>/gi, '')
    .replace(/\b(?:javascript|vbscript|data):[^\s)\]]+/gi, '');
  const lines = sanitizedMarkdown.replace(/\r\n/g, '\n').split('\n');
  let inCode = false;
  const out: string[] = [];

  // Strip YAML frontmatter if present
  let startIdx = 0;
  if (lines[0]?.trim() === '---') {
    const endFrontmatter = lines.indexOf('---', 1);
    if (endFrontmatter > 0 && endFrontmatter < 25) {
      startIdx = endFrontmatter + 1;
    }
  }

  for (let i = startIdx; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.trim();
    if (trimmed.startsWith('```')) {
      inCode = !inCode;
      out.push(line);
      continue;
    }
    if (inCode) {
      out.push(line);
      continue;
    }

    const h3 = /^###\s+(.+)$/.exec(trimmed);
    if (h3) {
      out.push(`=== ${h3[1].trim()} ===`);
      continue;
    }
    const h2 = /^#{1,2}\s+(.+)$/.exec(trimmed);
    if (h2) {
      out.push(`== ${h2[1].trim()} ==`);
      continue;
    }

    out.push(line);
  }

  return out.join('\n').trim();
}

export async function fetchAndConvertUrlToWiki(params: {
  url: string;
  devtoId?: number;
  fallbackTitle?: string;
}): Promise<ImportedEnArticlePayload> {
  if (
    typeof params.devtoId === 'number' &&
    Number.isInteger(params.devtoId) &&
    params.devtoId > 0
  ) {
    const devRes = await fetch(`https://dev.to/api/articles/${params.devtoId}`, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { 'User-Agent': OUTBOUND_USER_AGENT },
    });
    if (!devRes.ok) {
      throw new ImportBlockedError(
        `Não foi possível carregar o artigo DEV.to (${devRes.status}).`,
        502
      );
    }
    const article = (await devRes.json()) as {
      title?: string;
      description?: string;
      url?: string;
      canonical_url?: string;
      published_at?: string;
      tag_list?: string[];
      tags?: string[];
      body_markdown?: string;
      user?: { name?: string };
    };

    const primaryUrl = article.canonical_url || article.url || params.url;
    const wikiCheck = isWikipediaOrBlockedImportUrl(primaryUrl);
    if (wikiCheck.blocked) {
      throw new ImportBlockedError(wikiCheck.message || CHRONUS_DENIED_MESSAGE, 403);
    }

    const title = (article.title || params.fallbackTitle || 'Imported Article').trim();
    const summary = (article.description || '').trim();
    const author = article.user?.name?.trim() || 'DEV Community Author';
    const publisher = 'DEV Community';
    const publishedAt = article.published_at
      ? article.published_at.slice(0, 10)
      : '';
    const rawCategories = Array.isArray(article.tag_list)
      ? article.tag_list
      : Array.isArray(article.tags)
        ? article.tags
        : [];
    const categories = rawCategories
      .map((tag) =>
        typeof tag === 'string' ? tag.replace(/[\[\]|<>]/g, '').trim() : ''
      )
      .filter(Boolean);
    const wikiBody = convertMarkdownToWikiBody(article.body_markdown || '');
    const sources: EnArticleSource[] = filterSafeSources([
      { label: `DEV Community — ${title}`, url: article.url || primaryUrl },
      ...(article.canonical_url && article.canonical_url !== article.url
        ? [{ label: 'Canonical Source', url: article.canonical_url }]
        : []),
    ]);

    return {
      title,
      summary,
      author,
      publisher,
      publishedAt,
      url: primaryUrl,
      wikiContent: buildWikiMarkdownFromImportedArticle({
        title,
        leadSummary: summary,
        bodySectionsText: wikiBody,
        author,
        publisher,
        publishedAt,
        primaryUrl,
        sources,
        categories,
      }),
      sources,
      categories,
    };
  }

  const { finalUrl, text: html } = await safeFetchWithRedirects(
    params.url,
    'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
  );

  // Detect hidden MediaWiki / Wikipedia mirrors inside the HTML document itself
  const generator = extractMetaContent(html, 'generator');
  const canonical = extractCanonicalHref(html);
  const rawTitleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  const rawHtmlTitle = rawTitleMatch ? stripTagsClean(rawTitleMatch[1]) : '';

  if (
    /mediawiki|fandom|wikia|wikidot/i.test(generator) ||
    (canonical && isWikipediaOrBlockedImportUrl(canonical).blocked) ||
    /[-–—|]\s*(wikipedia|fandom|wikia|wikidot)\b/i.test(rawHtmlTitle)
  ) {
    throw new ImportBlockedError(
      `${CHRONUS_DENIED_MESSAGE} Detected Wikipedia, MediaWiki, Fandom, or Wikidot content or mirror in target page.`,
      403
    );
  }

  const h1Match = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
  const ogTitle = extractMetaContent(html, 'og:title');
  const titleCandidate =
    stripTagsClean(h1Match?.[1] ?? '') ||
    ogTitle ||
    rawHtmlTitle.replace(/\s*[|\-–—]\s*[^|\-–—]+$/, '').trim() ||
    params.fallbackTitle ||
    'Imported English Article';

  const description =
    extractMetaContent(html, 'description') ||
    extractMetaContent(html, 'og:description');
  const author =
    extractMetaContent(html, 'author') ||
    extractMetaContent(html, 'article:author');
  const publisher =
    extractMetaContent(html, 'og:site_name') ||
    new URL(finalUrl).hostname.replace(/^www\./, '');
  const publishedAt =
    extractMetaContent(html, 'article:published_time').slice(0, 10) ||
    extractMetaContent(html, 'date').slice(0, 10) ||
    '';

  const { bodyText, extractedSources } = convertHtmlArticleToWikiSections(
    html,
    finalUrl
  );

  if (!bodyText && !description) {
    throw new ImportBlockedError(
      'Não foi possível extrair texto legível desta página (o site pode exigir JavaScript ou bloquear leitura automática).',
      422
    );
  }

  const categories = [publisher];
  const allSources = filterSafeSources([
    { label: `${publisher} — ${titleCandidate}`, url: finalUrl },
    ...(canonical && canonical !== finalUrl
      ? [{ label: 'Canonical Source', url: canonical }]
      : []),
    ...extractedSources,
  ]);

  const wikiContent = buildWikiMarkdownFromImportedArticle({
    title: titleCandidate,
    leadSummary: description,
    bodySectionsText: bodyText || description,
    author,
    publisher,
    publishedAt,
    primaryUrl: finalUrl,
    sources: allSources,
    categories,
  });

  return {
    title: titleCandidate,
    summary: description,
    author,
    publisher,
    publishedAt,
    url: finalUrl,
    wikiContent,
    sources: allSources,
    categories,
  };
}

async function fetchCrossrefPopular(queryText: string): Promise<PopularEnArticleCandidate[]> {
  const url = new URL('https://api.crossref.org/works');
  url.searchParams.set('sort', 'is-referenced-by-count');
  url.searchParams.set('order', 'desc');
  url.searchParams.set('rows', '8');
  url.searchParams.set('filter', 'has-abstract:true');
  if (queryText.trim()) {
    url.searchParams.set('query', queryText.trim());
  }

  const res = await fetch(url.toString(), {
    signal: AbortSignal.timeout(8000),
    headers: { 'User-Agent': OUTBOUND_USER_AGENT },
  });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    message?: {
      items?: Array<{
        DOI?: string;
        URL?: string;
        title?: string[];
        abstract?: string;
        publisher?: string;
        'container-title'?: string[];
        'is-referenced-by-count'?: number;
        subject?: string[];
        author?: Array<{ given?: string; family?: string }>;
        issued?: { 'date-parts'?: number[][] };
      }>;
    };
  };

  const results: PopularEnArticleCandidate[] = [];
  for (const item of data.message?.items ?? []) {
    const rawTitle = item.title?.[0]?.trim();
    const doi = item.DOI?.trim();
    const primaryUrl = doi ? `https://doi.org/${doi}` : item.URL?.trim() || '';
    if (!rawTitle || !primaryUrl) continue;
    if (isWikipediaOrBlockedImportUrl(primaryUrl).blocked) continue;

    const cleanAbstract = stripTagsClean(item.abstract || '').replace(
      /^abstract\s*/i,
      ''
    );
    if (!cleanAbstract) continue;

    const authors = (item.author ?? [])
      .slice(0, 5)
      .map((a) => [a.given, a.family].filter(Boolean).join(' '))
      .filter(Boolean)
      .join(', ');
    const year = item.issued?.['date-parts']?.[0]?.[0];
    const journal = item['container-title']?.[0]?.trim() || item.publisher || 'Academic Journal';
    const cited = Number(item['is-referenced-by-count'] ?? 0);
    const categories = (item.subject ?? []).slice(0, 3);
    if (categories.length === 0) categories.push('Academic Research');

    const sources: EnArticleSource[] = filterSafeSources([
      { label: `${journal} (DOI: ${doi || 'Reference'})`, url: primaryUrl },
      ...(item.URL && item.URL !== primaryUrl
        ? [{ label: `${item.publisher || 'Publisher'} Record`, url: item.URL }]
        : []),
    ]);

    const bodySections = `== Abstract ==
${cleanAbstract}

== Citation & Impact ==
* **Citations recorded (Crossref):** ${cited.toLocaleString('en-US')}
* **Journal / Venue:** ${journal}
* **Publisher:** ${item.publisher || journal}${doi ? `\n* **DOI:** [${primaryUrl} ${doi}]` : ''}`;

    results.push({
      id: `crossref-${doi || rawTitle.slice(0, 30)}`,
      provider: 'crossref',
      title: rawTitle,
      summary: cleanAbstract.slice(0, 260),
      author: authors || 'Research Authors',
      publisher: journal,
      publishedAt: year ? String(year) : 'Peer-Reviewed',
      popularityLabel: `${cited.toLocaleString('en-US')} citations`,
      popularityScore: cited,
      url: primaryUrl,
      sources,
      categories,
      readyWikiContent: buildWikiMarkdownFromImportedArticle({
        title: rawTitle,
        bodySectionsText: bodySections,
        author: authors || 'Research Authors',
        publisher: journal,
        publishedAt: year ? String(year) : '',
        primaryUrl,
        sources,
        categories,
      }),
    });
  }
  return results;
}

async function fetchDevToPopular(queryText: string): Promise<PopularEnArticleCandidate[]> {
  const url = new URL('https://dev.to/api/articles');
  url.searchParams.set('top', '30');
  url.searchParams.set('per_page', '12');
  if (queryText.trim()) {
    url.searchParams.set('tag', queryText.trim().toLowerCase().replace(/[^a-z0-9]/g, ''));
  }

  const res = await fetch(url.toString(), {
    signal: AbortSignal.timeout(8000),
    headers: { 'User-Agent': OUTBOUND_USER_AGENT },
  });
  if (!res.ok) return [];
  const items = (await res.json()) as Array<{
    id?: number;
    title?: string;
    description?: string;
    url?: string;
    canonical_url?: string;
    language?: string;
    positive_reactions_count?: number;
    comments_count?: number;
    published_at?: string;
    tag_list?: string[];
    user?: { name?: string };
  }>;

  const results: PopularEnArticleCandidate[] = [];
  for (const item of items) {
    if (!item.id || !item.title || !item.url) continue;
    if (item.language && item.language.toLowerCase() !== 'en') continue;
    if (isWikipediaOrBlockedImportUrl(item.url).blocked) continue;
    if (item.canonical_url && isWikipediaOrBlockedImportUrl(item.canonical_url).blocked) continue;

    const reactions = Number(item.positive_reactions_count ?? 0);
    const categories = Array.isArray(item.tag_list) ? item.tag_list.slice(0, 4) : [];
    const sources: EnArticleSource[] = filterSafeSources([
      { label: `DEV Community — ${item.title}`, url: item.url },
      ...(item.canonical_url && item.canonical_url !== item.url
        ? [{ label: 'Canonical Source', url: item.canonical_url }]
        : []),
    ]);

    results.push({
      id: `devto-${item.id}`,
      provider: 'devto',
      title: item.title.trim(),
      summary: (item.description || '').trim(),
      author: item.user?.name?.trim() || 'DEV Author',
      publisher: 'DEV Community',
      publishedAt: item.published_at ? item.published_at.slice(0, 10) : '',
      popularityLabel: `${reactions.toLocaleString('en-US')} reactions`,
      popularityScore: reactions,
      url: item.url,
      devtoId: item.id,
      sources,
      categories,
    });
  }
  return results;
}

async function fetchHackerNewsPopular(queryText: string): Promise<PopularEnArticleCandidate[]> {
  const url = new URL('https://hn.algolia.com/api/v1/search');
  if (queryText.trim()) {
    url.searchParams.set('query', queryText.trim());
    url.searchParams.set('tags', 'story');
  } else {
    url.searchParams.set('tags', 'front_page');
  }
  url.searchParams.set('hitsPerPage', '15');

  const res = await fetch(url.toString(), {
    signal: AbortSignal.timeout(8000),
    headers: { 'User-Agent': OUTBOUND_USER_AGENT },
  });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    hits?: Array<{
      objectID?: string;
      title?: string;
      url?: string;
      author?: string;
      points?: number;
      num_comments?: number;
      created_at?: string;
    }>;
  };

  const results: PopularEnArticleCandidate[] = [];
  for (const hit of data.hits ?? []) {
    if (!hit.title || !hit.url) continue;
    if (isWikipediaOrBlockedImportUrl(hit.url).blocked) continue;

    let hostname = 'Web';
    try {
      hostname = new URL(hit.url).hostname.replace(/^www\./, '');
    } catch {
      continue;
    }

    const points = Number(hit.points ?? 0);
    const sources = filterSafeSources([
      { label: `${hostname} — ${hit.title}`, url: hit.url },
      {
        label: `Hacker News Discussion (${hit.num_comments ?? 0} comments)`,
        url: `https://news.ycombinator.com/item?id=${hit.objectID ?? ''}`,
      },
    ]);

    results.push({
      id: `hn-${hit.objectID || hit.url}`,
      provider: 'hn',
      title: hit.title.trim(),
      summary: `Trending web article from ${hostname} (${points} points on Hacker News). Click Preview or Import to fetch full article text and references.`,
      author: hit.author || hostname,
      publisher: hostname,
      publishedAt: hit.created_at ? hit.created_at.slice(0, 10) : '',
      popularityLabel: `${points.toLocaleString('en-US')} pts`,
      popularityScore: points,
      url: hit.url,
      sources,
      categories: ['Web Articles', 'Technology'],
    });
  }
  return results;
}

async function fetchArxivPopular(queryText: string): Promise<PopularEnArticleCandidate[]> {
  const url = new URL('https://export.arxiv.org/api/query');
  const q = queryText.trim()
    ? `all:${queryText.trim()}`
    : 'cat:cs.AI OR cat:physics.pop-ph OR cat:q-bio';
  url.searchParams.set('search_query', q);
  url.searchParams.set('sortBy', 'relevance');
  url.searchParams.set('sortOrder', 'descending');
  url.searchParams.set('max_results', '6');

  const res = await fetch(url.toString(), {
    signal: AbortSignal.timeout(8000),
    headers: { 'User-Agent': OUTBOUND_USER_AGENT },
  });
  if (!res.ok) return [];
  const xml = await res.text();

  const results: PopularEnArticleCandidate[] = [];
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/gi;
  let m: RegExpExecArray | null;
  while ((m = entryRegex.exec(xml)) !== null) {
    const block = m[1];
    const idUrl = /<id>([\s\S]*?)<\/id>/i.exec(block)?.[1]?.trim() || '';
    const title = stripTagsClean(/<title>([\s\S]*?)<\/title>/i.exec(block)?.[1] || '');
    const summary = stripTagsClean(/<summary>([\s\S]*?)<\/summary>/i.exec(block)?.[1] || '');
    const published = /<published>([\s\S]*?)<\/published>/i.exec(block)?.[1]?.slice(0, 10) || '';
    if (!idUrl || !title || !summary) continue;

    const authors: string[] = [];
    const authorRegex = /<author>\s*<name>([\s\S]*?)<\/name>/gi;
    let aMatch: RegExpExecArray | null;
    while ((aMatch = authorRegex.exec(block)) !== null) {
      authors.push(stripTagsClean(aMatch[1]));
    }

    const cats: string[] = [];
    const catRegex = /<category[^>]+term=["']([^"']+)["']/gi;
    let cMatch: RegExpExecArray | null;
    while ((cMatch = catRegex.exec(block)) !== null) {
      cats.push(cMatch[1]);
    }

    const pdfUrl = idUrl.replace('/abs/', '/pdf/');
    const sources = filterSafeSources([
      { label: `arXiv Abstract — ${title}`, url: idUrl },
      { label: 'arXiv Full PDF', url: pdfUrl },
    ]);

    const bodySections = `== Abstract ==
${summary}

== Paper Details ==
* **Repository:** arXiv
* **Primary Category:** ${cats[0] || 'Research'}
* **Published:** ${published}`;

    results.push({
      id: `arxiv-${idUrl.split('/').pop() || title.slice(0, 20)}`,
      provider: 'arxiv',
      title,
      summary: summary.slice(0, 260),
      author: authors.slice(0, 5).join(', ') || 'arXiv Authors',
      publisher: 'arXiv.org',
      publishedAt: published,
      popularityLabel: `arXiv · ${cats[0] || 'Research'}`,
      popularityScore: 100,
      url: idUrl,
      sources,
      categories: ['Research Papers', ...(cats.slice(0, 2))],
      readyWikiContent: buildWikiMarkdownFromImportedArticle({
        title,
        bodySectionsText: bodySections,
        author: authors.slice(0, 5).join(', ') || 'arXiv Authors',
        publisher: 'arXiv.org',
        publishedAt: published,
        primaryUrl: idUrl,
        sources,
        categories: ['Research Papers', ...(cats.slice(0, 2))],
      }),
    });
  }

  return results;
}

export async function fetchLivePopularEnArticles(
  sourceFilter: string,
  queryText: string
): Promise<PopularEnArticleCandidate[]> {
  const source = sourceFilter.toLowerCase();
  const tasks: Promise<PopularEnArticleCandidate[]>[] = [];

  if (source === 'all' || source === 'crossref') {
    tasks.push(fetchCrossrefPopular(queryText).catch(() => []));
  }
  if (source === 'all' || source === 'hn') {
    tasks.push(fetchHackerNewsPopular(queryText).catch(() => []));
  }
  if (source === 'all' || source === 'devto') {
    tasks.push(fetchDevToPopular(queryText).catch(() => []));
  }
  if (source === 'all' || source === 'arxiv') {
    tasks.push(fetchArxivPopular(queryText).catch(() => []));
  }

  const batches = await Promise.all(tasks);
  const merged = batches.flat();
  const seenUrls = new Set<string>();
  const deduped: PopularEnArticleCandidate[] = [];

  for (const item of merged) {
    if (isWikipediaOrBlockedImportUrl(item.url).blocked) continue;
    const key = item.url.toLowerCase();
    if (seenUrls.has(key)) continue;
    seenUrls.add(key);
    deduped.push(item);
  }

  return deduped;
}
