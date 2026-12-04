export interface CidrEntry {
  cidr: string;
  label: string;
}

export const CHRONUS_DENIED_MESSAGE = "Dont' play fool Chronus. Denied acess.";

export const WIKIMEDIA_IPV4_CIDRS: CidrEntry[] = [
  {
    cidr: '91.198.174.0/24',
    label: 'Wikimedia Foundation RIPE (AS14907 / AS43821)',
  },
  {
    cidr: '103.102.166.0/24',
    label: 'Wikimedia Foundation APNIC (AS14907)',
  },
  {
    cidr: '185.15.56.0/22',
    label: 'Wikimedia Foundation RIPE / Cloud Services & Toolforge (AS14907)',
  },
  {
    cidr: '198.35.26.0/24',
    label: 'Wikimedia Foundation ARIN US West (AS14907)',
  },
  {
    cidr: '208.80.152.0/22',
    label: 'Wikimedia Foundation ARIN Primary Infrastructure (AS14907)',
  },
];

export const WIKIMEDIA_IPV6_CIDRS: CidrEntry[] = [
  {
    cidr: '2620:0:860::/46',
    label: 'Wikimedia Foundation ARIN IPv6 Primary (AS14907)',
  },
  {
    cidr: '2a02:ec80::/29',
    label: 'Wikimedia Foundation RIPE & Cloud VPS IPv6 (AS14907)',
  },
  {
    cidr: '2001:df2:e500::/48',
    label: 'Wikimedia Foundation APNIC IPv6 (AS14907)',
  },
];

export const WIKIMEDIA_DOMAIN_REGEX =
  /(^|\.)(wikimedia\.org|wikipedia\.org|wiktionary\.org|wikiquote\.org|wikibooks\.org|wikisource\.org|wikinews\.org|wikiversity\.org|wikivoyage\.org|wikidata\.org|wikispecies\.org|wikimania\.org|mediawiki\.org|wmflabs\.org|wmcloud\.org|toolforge\.org|toolserver\.org|wikimediafoundation\.org|restbase\.org)$/i;

export const WIKIMEDIA_UA_REGEX =
  /wikimedia|wikipedia|mediawiki|wikibase|toolforge|wmcloud|wmflabs|pywikibot|mwclient|parsoid|restbase|ores|quarry|petscan|xtools|huggle|twinkle|autowikibrowser|citoid|cxserver|eventstreams|wikiwho/i;

export const MEDIAWIKI_PROBE_PATH_REGEX =
  /^\/(w\/(api|index|load)\.php|api\/rest_v1\/|wiki\/Special:(Export|RecentChanges|ApiSandbox|AllPages))/i;

export const SOCIAL_RESTRICTED_DOMAIN_REGEX =
  /(^|\.)(reddit\.com|redd\.it|redditmedia\.com|redditstatic\.com|redditinc\.com|quora\.com|qr\.ae|quoracdn\.net|facebook\.com|fb\.com|fb\.me|fbsbx\.com|instagram\.com|cdninstagram\.com|twitter\.com|x\.com|t\.co|twimg\.com|linkedin\.com|lnkd\.in|licdn\.com|tiktok\.com|tiktokcdn\.com|pinterest\.com|pin\.it|pinimg\.com|threads\.net|vk\.com|snapchat\.com|sc-static\.net)$/i;

export const SOCIAL_BOT_UA_REGEX =
  /redditbot|reddit|quora|quorabot|facebookexternalhit|facebot|meta-externalagent|twitterbot|linkedinbot|pinterestbot|slackbot|discordbot|telegrambot|whatsapp|snapchat|tiktokbot/i;

export const ARCHIVE_RESTRICTED_DOMAIN_REGEX =
  /(^|\.)(web\.archive\.org|archive\.org|archive\.is|archive\.today|archive\.ph|archive\.vn|archive\.md|archive\.li|archive\.fo|archive-it\.org|arquivo\.pt|webarchive\.org\.uk|perma\.cc|ghostarchive\.org|megalodon\.jp|cachedview\.com|timetravel\.mementoweb\.org|webcache\.googleusercontent\.com|cc\.bingj\.com)$/i;

export type RestrictedUrlCategory =
  | 'wikimedia'
  | 'mediawiki'
  | 'social'
  | 'archive';

export interface RestrictedUrlCheckResult {
  restricted: boolean;
  category: RestrictedUrlCategory | null;
}

export function checkRestrictedLinkUrl(rawUrl: string): RestrictedUrlCheckResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) return { restricted: false, category: null };

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    const pathAndQuery = `${parsed.pathname}${parsed.search}`;

    if (WIKIMEDIA_DOMAIN_REGEX.test(host)) {
      if (host.includes('mediawiki.org')) {
        return { restricted: true, category: 'mediawiki' };
      }
      return { restricted: true, category: 'wikimedia' };
    }
    if (MEDIAWIKI_PROBE_PATH_REGEX.test(parsed.pathname) || /\/w\/api\.php/i.test(pathAndQuery)) {
      return { restricted: true, category: 'mediawiki' };
    }
    if (SOCIAL_RESTRICTED_DOMAIN_REGEX.test(host)) {
      return { restricted: true, category: 'social' };
    }
    if (ARCHIVE_RESTRICTED_DOMAIN_REGEX.test(host)) {
      return { restricted: true, category: 'archive' };
    }
  } catch {
    if (
      /reddit\.com|redd\.it|quora\.com|qr\.ae|wikimedia\.org|wikipedia\.org|mediawiki\.org|wmcloud\.org|toolforge\.org|web\.archive\.org|archive\.org/i.test(
        trimmed
      )
    ) {
      return { restricted: true, category: 'social' };
    }
  }

  return { restricted: false, category: null };
}

export function sanitizeRestrictedLinksInText(rawText: string): {
  sanitized: string;
  foundCount: number;
} {
  let foundCount = 0;
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  let inFencedCode = false;

  const processedLines = lines.map((line) => {
    if (line.trim().startsWith('```')) {
      inFencedCode = !inFencedCode;
      return line;
    }
    if (inFencedCode) return line;

    // 1. Markdown images ![alt](url)
    let out = line.replace(
      /!\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/gi,
      (full, _alt: string, url: string) => {
        if (checkRestrictedLinkUrl(url).restricted) {
          foundCount += 1;
          return CHRONUS_DENIED_MESSAGE;
        }
        return full;
      }
    );

    // 2. Wiki images [[Imagem:url|alt]]
    out = out.replace(
      /\[\[(?:Imagem|Image|Ficheiro|Arquivo|File):([^\]|]+?)(?:\|([^\]]*))?\]\]/gi,
      (full, url: string) => {
        if (checkRestrictedLinkUrl(url).restricted) {
          foundCount += 1;
          return CHRONUS_DENIED_MESSAGE;
        }
        return full;
      }
    );

    // 3. Markdown links [label](url)
    out = out.replace(
      /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/gi,
      (full, _label: string, url: string) => {
        if (checkRestrictedLinkUrl(url).restricted) {
          foundCount += 1;
          return CHRONUS_DENIED_MESSAGE;
        }
        return full;
      }
    );

    // 4. MediaWiki external links [https://url label]
    out = out.replace(
      /\[(https?:\/\/[^\s\]]+)(?:\s+[^\]]+)?\]/gi,
      (full, url: string) => {
        if (checkRestrictedLinkUrl(url).restricted) {
          foundCount += 1;
          return CHRONUS_DENIED_MESSAGE;
        }
        return full;
      }
    );

    // 5. Bare URLs https://...
    out = out.replace(/https?:\/\/[^\s<>\]"')`]+/gi, (url: string) => {
      if (checkRestrictedLinkUrl(url).restricted) {
        foundCount += 1;
        return CHRONUS_DENIED_MESSAGE;
      }
      return url;
    });

    return out;
  });

  return {
    sanitized: processedLines.join('\n'),
    foundCount,
  };
}

function parseIpv4ToUint32(ip: string): number | null {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return null;
  let value = 0;
  for (let i = 0; i < 4; i += 1) {
    if (!/^\d{1,3}$/.test(parts[i])) return null;
    const num = Number(parts[i]);
    if (!Number.isInteger(num) || num < 0 || num > 255) return null;
    value = ((value << 8) | num) >>> 0;
  }
  return value;
}

function matchIpv4Cidr(ip: string, cidr: string): boolean {
  const [netStr, prefixStr] = cidr.split('/');
  const prefix = Number(prefixStr);
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) return false;
  const ipInt = parseIpv4ToUint32(ip);
  const netInt = parseIpv4ToUint32(netStr);
  if (ipInt === null || netInt === null) return false;
  if (prefix === 0) return true;
  const mask = (0xffffffff << (32 - prefix)) >>> 0;
  return (ipInt & mask) === (netInt & mask);
}

function parseIpv6ToBigInt(rawIp: string): bigint | null {
  let ip = rawIp.trim().toLowerCase();
  const zoneIdx = ip.indexOf('%');
  if (zoneIdx !== -1) {
    ip = ip.slice(0, zoneIdx);
  }
  if (!ip) return null;

  const lastColon = ip.lastIndexOf(':');
  if (lastColon !== -1 && ip.slice(lastColon + 1).includes('.')) {
    const v4Part = ip.slice(lastColon + 1);
    const v4Int = parseIpv4ToUint32(v4Part);
    if (v4Int === null) return null;
    const hi = ((v4Int >>> 16) & 0xffff).toString(16);
    const lo = (v4Int & 0xffff).toString(16);
    ip = `${ip.slice(0, lastColon)}:${hi}:${lo}`;
  }

  const halves = ip.split('::');
  if (halves.length > 2) return null;

  let groups: string[] = [];
  if (halves.length === 2) {
    const left = halves[0] ? halves[0].split(':') : [];
    const right = halves[1] ? halves[1].split(':') : [];
    const missing = 8 - (left.length + right.length);
    if (missing < 0) return null;
    groups = [...left, ...Array<string>(missing).fill('0'), ...right];
  } else {
    groups = ip.split(':');
  }

  if (groups.length !== 8) return null;

  let result = 0n;
  for (const g of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    result = (result << 16n) | BigInt(parseInt(g, 16));
  }
  return result;
}

function extractEmbeddedIpv4(rawIp: string): string | null {
  const ip = rawIp.trim().toLowerCase().split('%')[0];
  if (ip.startsWith('::ffff:')) {
    const candidate = ip.slice(7);
    if (parseIpv4ToUint32(candidate) !== null) {
      return candidate;
    }
  }
  return null;
}

function matchIpv6Cidr(ip: string, cidr: string): boolean {
  const [netStr, prefixStr] = cidr.split('/');
  const prefix = Number(prefixStr);
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 128) return false;
  const ipBig = parseIpv6ToBigInt(ip);
  const netBig = parseIpv6ToBigInt(netStr);
  if (ipBig === null || netBig === null) return false;
  if (prefix === 0) return true;
  const shift = BigInt(128 - prefix);
  return (ipBig >> shift) === (netBig >> shift);
}

export interface WikimediaIpCheckResult {
  matched: boolean;
  cidr: string | null;
  label: string | null;
}

export function matchWikimediaIp(rawIp: string): WikimediaIpCheckResult {
  const cleaned = rawIp.trim().replace(/^\[|\]$/g, '');
  if (!cleaned) {
    return { matched: false, cidr: null, label: null };
  }

  const embeddedV4 = extractEmbeddedIpv4(cleaned);
  const v4Candidate =
    embeddedV4 ?? (parseIpv4ToUint32(cleaned) !== null ? cleaned : null);

  if (v4Candidate) {
    for (const entry of WIKIMEDIA_IPV4_CIDRS) {
      if (matchIpv4Cidr(v4Candidate, entry.cidr)) {
        return { matched: true, cidr: entry.cidr, label: entry.label };
      }
    }
    return { matched: false, cidr: null, label: null };
  }

  if (cleaned.includes(':')) {
    for (const entry of WIKIMEDIA_IPV6_CIDRS) {
      if (matchIpv6Cidr(cleaned, entry.cidr)) {
        return { matched: true, cidr: entry.cidr, label: entry.label };
      }
    }
  }

  return { matched: false, cidr: null, label: null };
}

export function normalizeIpCandidate(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^\d{1,3}(\.\d{1,3}){3}:\d+$/.test(trimmed)) {
    return trimmed.split(':')[0];
  }
  if (trimmed.startsWith('[')) {
    const endBracket = trimmed.indexOf(']');
    if (endBracket !== -1) {
      return trimmed.slice(1, endBracket);
    }
  }
  return trimmed;
}
