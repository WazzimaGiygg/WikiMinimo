import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  ARCHIVE_PROBE_PATH_REGEX,
  ARCHIVE_RESTRICTED_DOMAIN_REGEX,
  ARCHIVE_UA_REGEX,
  CHRONUS_DENIED_MESSAGE,
  DANGEROUS_URL_PAYLOAD_REGEX,
  DARKWEB_AND_TOR_DOMAIN_REGEX,
  DARKWEB_PROBE_PATH_REGEX,
  FANDOM_DOMAIN_REGEX,
  FANDOM_UA_REGEX,
  isArchiveQueryOrPath,
  isGoogleServiceHostname,
  isGoogleServiceUserAgent,
  isSuspiciousRawIpOrObfuscatedHost,
  MALICIOUS_OR_DANGEROUS_DOMAIN_REGEX,
  MALICIOUS_PROBE_PATH_REGEX,
  MALICIOUS_SCANNER_UA_REGEX,
  matchArchiveCrawlerIp,
  matchTorOrDarkwebIp,
  matchWikimediaIp,
  MEDIAWIKI_PROBE_PATH_REGEX,
  NON_GOOGLE_TRACKER_DOMAIN_REGEX,
  NON_GOOGLE_TRACKER_UA_REGEX,
  normalizeIpCandidate,
  PERSONAL_COMM_ANDROID_WEBVIEW_PACKAGES,
  PERSONAL_COMM_DOMAIN_REGEX,
  PERSONAL_COMM_UA_REGEX,
  SEARCH_ENGINE_UA_REGEX,
  SOCIAL_BOT_UA_REGEX,
  SOCIAL_RESTRICTED_DOMAIN_REGEX,
  THIRD_PARTY_WIKI_PROBE_PATH_REGEX,
  TOR_AND_ANONYMIZER_UA_REGEX,
  TRACKER_PROBE_PATH_REGEX,
  WIKIDOT_DOMAIN_REGEX,
  WIKIDOT_UA_REGEX,
  WIKIMEDIA_DOMAIN_REGEX,
  WIKIMEDIA_UA_REGEX,
  WMN_RELEASE_CODE,
  WMN_VERSION,
} from './src/lib/wikimediaNetwork.ts';
import {
  fetchAndConvertUrlToWiki,
  fetchLivePopularEnArticles,
  ImportBlockedError,
  verifyFirebaseBearerToken,
} from './src/server/enArticleProxy.ts';
import {
  renderEmulatedSurfaceBinary,
  type EmulatedSurfaceVariant,
} from './src/server/emulatedSurface.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ARCHIVE_AND_SCRAPER_UA_REGEX = new RegExp(
  `${ARCHIVE_UA_REGEX.source}|httrack|webcopier|teleport|offline explorer|sitegrabber|ahrefsbot|semrushbot|mj12bot|dotbot|blexbot|dataforseobot|bytespider|petalbot|ccbot|commoncrawl|gptbot|chatgpt-user|oai-searchbot|claudebot|anthropic-ai|diffbot|perplexitybot|amazonbot|applebot-extended|yandexbot|baiduspider|sogou|rogerbot|screaming frog|sitebulb|oncrawl|netcraft|coccocbot|barkrowler|megaindex|seokicks|censysinspect|shodan|scrapy|nutch`,
  'i'
);

interface RequestRestrictionCheck {
  allowed: boolean;
  reason: string | null;
  layer: string | null;
}

const liveTorExitIps = new Set<string>();
let lastTorSyncAttemptAt = 0;
const TOR_SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000;

function triggerTorExitListSync(): void {
  if (process.env.DISABLE_TOR_EXIT_SYNC === '1') return;
  const now = Date.now();
  if (now - lastTorSyncAttemptAt < TOR_SYNC_INTERVAL_MS) return;
  lastTorSyncAttemptAt = now;

  void fetch('https://check.torproject.org/torbulkexitlist', {
    signal: AbortSignal.timeout(4000),
    headers: { 'User-Agent': 'MinimoWiki-SecurityGuard/1.0' },
  })
    .then(async (res) => {
      if (!res.ok) return;
      const body = await res.text();
      const nextSet = new Set<string>();
      for (const rawLine of body.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const normalized = normalizeIpCandidate(line);
        if (normalized) nextSet.add(normalized);
      }
      if (nextSet.size > 0) {
        liveTorExitIps.clear();
        for (const ip of nextSet) {
          liveTorExitIps.add(ip);
        }
      }
    })
    .catch(() => {
      // Offline or unreachable; static Tor exit CIDR & authority lists remain active
    });
}

function extractClientIpCandidates(req: Request): string[] {
  const candidates = new Set<string>();

  const headerKeys = [
    'cf-connecting-ip',
    'true-client-ip',
    'x-real-ip',
    'x-client-ip',
  ] as const;

  for (const key of headerKeys) {
    const val = req.headers[key];
    if (typeof val === 'string') {
      const normalized = normalizeIpCandidate(val);
      if (normalized) candidates.add(normalized);
    }
  }

  const forwardedFor = req.headers['x-forwarded-for'];
  if (typeof forwardedFor === 'string') {
    for (const part of forwardedFor.split(',')) {
      const normalized = normalizeIpCandidate(part);
      if (normalized) candidates.add(normalized);
    }
  } else if (Array.isArray(forwardedFor)) {
    for (const item of forwardedFor) {
      for (const part of item.split(',')) {
        const normalized = normalizeIpCandidate(part);
        if (normalized) candidates.add(normalized);
      }
    }
  }

  if (req.ip) {
    const normalized = normalizeIpCandidate(req.ip);
    if (normalized) candidates.add(normalized);
  }
  if (req.socket?.remoteAddress) {
    const normalized = normalizeIpCandidate(req.socket.remoteAddress);
    if (normalized) candidates.add(normalized);
  }

  return Array.from(candidates);
}

function inspectHostnameFromHeader(rawValue: string | undefined): string {
  if (!rawValue) return '';
  try {
    return new URL(rawValue).hostname.toLowerCase();
  } catch {
    return '';
  }
}

function inspectRequestAccess(req: Request): RequestRestrictionCheck {
  const ipCandidates = extractClientIpCandidates(req);
  for (const ip of ipCandidates) {
    const wmfMatch = matchWikimediaIp(ip);
    if (wmfMatch.matched) {
      return {
        allowed: false,
        reason: `${CHRONUS_DENIED_MESSAGE} (${wmfMatch.label ?? 'Wikimedia Foundation'} · ${wmfMatch.cidr})`,
        layer: 'wikimedia-ip-cidr-shield',
      };
    }
    const archiveMatch = matchArchiveCrawlerIp(ip);
    if (archiveMatch.matched) {
      return {
        allowed: false,
        reason: `${CHRONUS_DENIED_MESSAGE} (${archiveMatch.label ?? 'Internet Archive / Wayback Machine'} · ${archiveMatch.cidr})`,
        layer: 'archive-ip-cidr-shield',
      };
    }
    const torMatch = matchTorOrDarkwebIp(ip);
    if (torMatch.matched || liveTorExitIps.has(ip)) {
      return {
        allowed: false,
        reason: `${CHRONUS_DENIED_MESSAGE} (${torMatch.label ?? 'Nó de saída Tor / rede darkweb bloqueada'}${torMatch.cidr ? ` · ${torMatch.cidr}` : ''})`,
        layer: 'tor-exit-ip-shield',
      };
    }
  }

  // Block Wayback Machine / Memento / CDX / SavePageNow archive paths & query probes
  if (
    ARCHIVE_PROBE_PATH_REGEX.test(req.path) ||
    isArchiveQueryOrPath(req.originalUrl)
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Rota ou sonda de arquivamento Wayback Machine / Memento bloqueada: ${req.path})`,
      layer: 'archive-probe-shield',
    };
  }

  // Block sitemap probes to prevent search engine discovery
  if (/^\/sitemap(?:[_-]?index)?\.xml$/i.test(req.path)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Acesso a sitemap bloqueado para motores de busca)`,
      layer: 'sitemap-shield',
    };
  }

  // Block common third-party internet tracker / telemetry probe endpoints
  if (TRACKER_PROBE_PATH_REGEX.test(req.path)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Rota de rastreador ou telemetria bloqueada: ${req.path})`,
      layer: 'tracker-probe-shield',
    };
  }

  // Block MediaWiki API/export endpoint probes and Wikimedia debug/tool headers
  if (MEDIAWIKI_PROBE_PATH_REGEX.test(req.path)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Sonda Wikipedia / Wikimedia / MediaWiki bloqueada: ${req.path})`,
      layer: 'mediawiki-probe-shield',
    };
  }

  // Block Fandom / Wikia and Wikidot tracker, beacon, and module endpoints
  if (THIRD_PARTY_WIKI_PROBE_PATH_REGEX.test(req.path)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Sonda de rastreamento Fandom / Wikidot bloqueada: ${req.path})`,
      layer: 'wiki-tracker-probe-shield',
    };
  }

  // Block malicious exploit probes, sensitive config scanners, path traversal, and dangerous URL payloads
  let decodedReqPath = req.path;
  let decodedOriginalUrl = req.originalUrl;
  try {
    decodedReqPath = decodeURIComponent(req.path);
  } catch {
    // Keep raw path on malformed escape sequences
  }
  try {
    decodedOriginalUrl = decodeURIComponent(req.originalUrl);
  } catch {
    // Keep raw URL on malformed escape sequences
  }
  if (
    DARKWEB_PROBE_PATH_REGEX.test(req.path) ||
    DARKWEB_PROBE_PATH_REGEX.test(decodedReqPath)
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Rota ou sonda Tor / Onion / darkweb bloqueada: ${req.path})`,
      layer: 'darkweb-probe-shield',
    };
  }

  if (
    MALICIOUS_PROBE_PATH_REGEX.test(req.path) ||
    MALICIOUS_PROBE_PATH_REGEX.test(decodedReqPath) ||
    DANGEROUS_URL_PAYLOAD_REGEX.test(req.originalUrl) ||
    DANGEROUS_URL_PAYLOAD_REGEX.test(decodedOriginalUrl)
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Rota ou carga potencialmente maliciosa bloqueada: ${req.path})`,
      layer: 'malicious-probe-shield',
    };
  }

  // Block Memento / Wayback Machine / Heritrix / Warcprox / Brozzler / Archiving Proxy request headers
  const viaHeader =
    typeof req.headers.via === 'string' ? req.headers.via : '';
  const forwardedHeader =
    typeof req.headers.forwarded === 'string' ? req.headers.forwarded : '';
  const fromHeader =
    typeof req.headers.from === 'string' ? req.headers.from : '';
  const preferHeader =
    typeof req.headers.prefer === 'string' ? req.headers.prefer : '';
  const linkHeader =
    typeof req.headers.link === 'string' ? req.headers.link : '';

  const hasDarkwebProxyHeaders =
    req.headers['onion-location'] !== undefined ||
    req.headers['x-onion-location'] !== undefined ||
    Object.keys(req.headers).some((key) =>
      /^(x-tor|x-onion|x-i2p|x-lokinet|x-freenet|x-zeronet|x-anonymous-proxy)/i.test(
        key
      )
    ) ||
    /tor2web|privoxy|polipo|obfs4|snowflake|\.(onion|i2p|loki|lokinet)\b/i.test(
      `${viaHeader} ${forwardedHeader} ${fromHeader}`
    );
  if (hasDarkwebProxyHeaders) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Cabeçalho ou proxy Tor / Onion / darkweb bloqueado)`,
      layer: 'tor-darkweb-header-shield',
    };
  }

  const hasArchiveProxyHeaders =
    req.headers['accept-datetime'] !== undefined ||
    req.headers['memento-datetime'] !== undefined ||
    req.headers['x-wayback-machine'] !== undefined ||
    Object.keys(req.headers).some((key) =>
      /^(x-archive-|x-heritrix-|x-spn-|x-wayback-|x-warc-|x-warcprox-|x-pywb-|x-brozzler-|x-memento-|x-ait-)/i.test(
        key
      )
    ) ||
    /archive\.org|wayback|warcprox|heritrix|pywb|memento|brozzler|archive\.today|perma\.cc|arquivo\.pt|replayweb/i.test(
      `${viaHeader} ${forwardedHeader}`
    ) ||
    /archive\.org|wayback|alexa\.com|heritrix|brozzler|warcprox|spn|archiver/i.test(
      fromHeader
    ) ||
    /\bmemento\b|\btimemap\b|\btimegate\b/i.test(`${preferHeader} ${linkHeader}`);
  if (hasArchiveProxyHeaders) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Cabeçalho Memento ou proxy de arquivamento Wayback Machine bloqueado)`,
      layer: 'archive-header-shield',
    };
  }

  const apiUa =
    typeof req.headers['api-user-agent'] === 'string'
      ? req.headers['api-user-agent']
      : '';
  const hasWikimediaHeaderKeys = Object.keys(req.headers).some((key) =>
    /^x-(wikimedia|wmf|mediawiki|centralauth|restbase|parsoid|wikibase|eventstreams)-/i.test(
      key
    )
  );
  const hasWikimediaHeaders =
    req.headers['x-analytics'] !== undefined ||
    req.headers['x-provenance'] !== undefined ||
    hasWikimediaHeaderKeys ||
    WIKIMEDIA_UA_REGEX.test(apiUa);

  if (hasWikimediaHeaders) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Cabeçalho ou telemetria da Wikipedia / Wikimedia Foundation / MediaWiki bloqueado)`,
      layer: 'wikimedia-header-shield',
    };
  }

  const hasFandomHeaders =
    Object.keys(req.headers).some((key) => /^x-(fandom|wikia)-/i.test(key)) ||
    FANDOM_UA_REGEX.test(apiUa);
  if (hasFandomHeaders) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Cabeçalho ou telemetria do Fandom / Wikia bloqueado)`,
      layer: 'fandom-header-shield',
    };
  }

  const hasWikidotHeaders =
    Object.keys(req.headers).some((key) => /^x-wikidot-/i.test(key)) ||
    WIKIDOT_UA_REGEX.test(apiUa);
  if (hasWikidotHeaders) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Cabeçalho ou telemetria do Wikidot bloqueado)`,
      layer: 'wikidot-header-shield',
    };
  }

  const requestedWith =
    typeof req.headers['x-requested-with'] === 'string'
      ? req.headers['x-requested-with'].trim()
      : '';
  if (
    requestedWith &&
    PERSONAL_COMM_ANDROID_WEBVIEW_PACKAGES.test(requestedWith)
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (WebView de aplicativo de comunicação pessoal bloqueado: ${requestedWith})`,
      layer: 'personal-comm-webview-shield',
    };
  }

  const hasPersonalCommHeaders =
    req.headers['x-whatsapp-version'] !== undefined ||
    req.headers['x-telegram-bot-api-secret-token'] !== undefined ||
    req.headers['x-slack-signature'] !== undefined ||
    req.headers['x-discord-locale'] !== undefined ||
    req.headers['x-fb-http-engine'] !== undefined;
  if (hasPersonalCommHeaders) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Cabeçalho de mecanismo de comunicação pessoal bloqueado)`,
      layer: 'personal-comm-header-shield',
    };
  }

  const hasTrackerIngestionHeaders = Object.keys(req.headers).some((key) =>
    /^(x-datadog-|x-sentry-|x-newrelic-|x-mixpanel-|x-amplitude-|x-hotjar-)/i.test(
      key
    )
  );
  if (hasTrackerIngestionHeaders) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Cabeçalho de telemetria ou rastreador de terceiros bloqueado)`,
      layer: 'tracker-header-shield',
    };
  }

  const ua = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : '';
  const secChUa = typeof req.headers['sec-ch-ua'] === 'string' ? req.headers['sec-ch-ua'] : '';
  if (PERSONAL_COMM_UA_REGEX.test(ua) || PERSONAL_COMM_UA_REGEX.test(secChUa)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Acesso via mecanismo de comunicação pessoal bloqueado)`,
      layer: 'personal-comm-ua-shield',
    };
  }
  if (WIKIMEDIA_UA_REGEX.test(ua)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Ferramenta/bot Wikipedia, Wikimedia Foundation ou MediaWiki bloqueado)`,
      layer: 'wikimedia-ua-shield',
    };
  }
  if (FANDOM_UA_REGEX.test(ua) || FANDOM_UA_REGEX.test(secChUa)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Rastreador ou bot do Fandom / Wikia bloqueado)`,
      layer: 'fandom-ua-shield',
    };
  }
  if (WIKIDOT_UA_REGEX.test(ua) || WIKIDOT_UA_REGEX.test(secChUa)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Rastreador ou bot do Wikidot bloqueado)`,
      layer: 'wikidot-ua-shield',
    };
  }
  if (
    TOR_AND_ANONYMIZER_UA_REGEX.test(ua) ||
    TOR_AND_ANONYMIZER_UA_REGEX.test(secChUa) ||
    TOR_AND_ANONYMIZER_UA_REGEX.test(apiUa)
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Navegador Tor, I2P ou ferramenta anônima bloqueada)`,
      layer: 'tor-anonymizer-ua-shield',
    };
  }
  if (
    MALICIOUS_SCANNER_UA_REGEX.test(ua) ||
    MALICIOUS_SCANNER_UA_REGEX.test(secChUa)
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Scanner ofensivo ou ferramenta maliciosa bloqueada)`,
      layer: 'malicious-scanner-ua-shield',
    };
  }
  if (SOCIAL_BOT_UA_REGEX.test(ua)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Rastreador ou pré-visualizador de rede social bloqueado)`,
      layer: 'social-bot-ua-shield',
    };
  }
  if (
    SEARCH_ENGINE_UA_REGEX.test(ua) ||
    SEARCH_ENGINE_UA_REGEX.test(secChUa)
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Motor de busca / rastreador de indexação bloqueado)`,
      layer: 'search-engine-ua-shield',
    };
  }
  if (
    !isGoogleServiceUserAgent(ua) &&
    (ARCHIVE_AND_SCRAPER_UA_REGEX.test(ua) || ARCHIVE_UA_REGEX.test(secChUa))
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Rastreador do Wayback Machine ou coletor bloqueado)`,
      layer: 'archive-ua-shield',
    };
  }
  if (!isGoogleServiceUserAgent(ua) && NON_GOOGLE_TRACKER_UA_REGEX.test(ua)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Rastreador de terceiros não autorizado bloqueado)`,
      layer: 'non-google-tracker-ua-shield',
    };
  }

  const refererHost = inspectHostnameFromHeader(
    typeof req.headers.referer === 'string' ? req.headers.referer : undefined
  );
  const originHost = inspectHostnameFromHeader(
    typeof req.headers.origin === 'string' ? req.headers.origin : undefined
  );
  const forwardedHost = (
    typeof req.headers['x-forwarded-host'] === 'string'
      ? req.headers['x-forwarded-host'].split(',')[0].trim().split(':')[0]
      : ''
  ).toLowerCase();

  if (
    (refererHost && PERSONAL_COMM_DOMAIN_REGEX.test(refererHost)) ||
    (originHost && PERSONAL_COMM_DOMAIN_REGEX.test(originHost))
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Origem/referência de mecanismo de comunicação pessoal bloqueada)`,
      layer: 'personal-comm-origin-shield',
    };
  }

  if (
    (refererHost && WIKIMEDIA_DOMAIN_REGEX.test(refererHost)) ||
    (originHost && WIKIMEDIA_DOMAIN_REGEX.test(originHost)) ||
    (forwardedHost && WIKIMEDIA_DOMAIN_REGEX.test(forwardedHost))
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Origem/referência Wikipedia, Wikimedia Foundation ou MediaWiki bloqueada)`,
      layer: 'wikimedia-origin-shield',
    };
  }

  if (
    (refererHost && FANDOM_DOMAIN_REGEX.test(refererHost)) ||
    (originHost && FANDOM_DOMAIN_REGEX.test(originHost)) ||
    (forwardedHost && FANDOM_DOMAIN_REGEX.test(forwardedHost))
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Origem/referência Fandom / Wikia bloqueada)`,
      layer: 'fandom-origin-shield',
    };
  }

  if (
    (refererHost && WIKIDOT_DOMAIN_REGEX.test(refererHost)) ||
    (originHost && WIKIDOT_DOMAIN_REGEX.test(originHost)) ||
    (forwardedHost && WIKIDOT_DOMAIN_REGEX.test(forwardedHost))
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Origem/referência Wikidot bloqueada)`,
      layer: 'wikidot-origin-shield',
    };
  }

  if (
    (refererHost && SOCIAL_RESTRICTED_DOMAIN_REGEX.test(refererHost)) ||
    (originHost && SOCIAL_RESTRICTED_DOMAIN_REGEX.test(originHost))
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Origem/referência de rede social bloqueada: Reddit/Quora/Social)`,
      layer: 'social-origin-shield',
    };
  }

  if (
    (refererHost && ARCHIVE_RESTRICTED_DOMAIN_REGEX.test(refererHost)) ||
    (originHost && ARCHIVE_RESTRICTED_DOMAIN_REGEX.test(originHost)) ||
    (forwardedHost && ARCHIVE_RESTRICTED_DOMAIN_REGEX.test(forwardedHost))
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Wayback Machine / arquivo web bloqueado)`,
      layer: 'archive-origin-shield',
    };
  }

  if (
    (refererHost &&
      !isGoogleServiceHostname(refererHost) &&
      NON_GOOGLE_TRACKER_DOMAIN_REGEX.test(refererHost)) ||
    (originHost &&
      !isGoogleServiceHostname(originHost) &&
      NON_GOOGLE_TRACKER_DOMAIN_REGEX.test(originHost))
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Origem/referência de rastreador externo bloqueada)`,
      layer: 'non-google-tracker-origin-shield',
    };
  }

  const reqHost = (req.hostname || '').toLowerCase();
  if (
    (reqHost && DARKWEB_AND_TOR_DOMAIN_REGEX.test(reqHost)) ||
    (refererHost && DARKWEB_AND_TOR_DOMAIN_REGEX.test(refererHost)) ||
    (originHost && DARKWEB_AND_TOR_DOMAIN_REGEX.test(originHost)) ||
    (forwardedHost && DARKWEB_AND_TOR_DOMAIN_REGEX.test(forwardedHost))
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Domínio, origem ou referência da darkweb / Tor / I2P bloqueada)`,
      layer: 'darkweb-origin-shield',
    };
  }

  if (
    (refererHost &&
      (MALICIOUS_OR_DANGEROUS_DOMAIN_REGEX.test(refererHost) ||
        (refererHost !== reqHost && isSuspiciousRawIpOrObfuscatedHost(refererHost)))) ||
    (originHost &&
      (MALICIOUS_OR_DANGEROUS_DOMAIN_REGEX.test(originHost) ||
        (originHost !== reqHost && isSuspiciousRawIpOrObfuscatedHost(originHost)))) ||
    (forwardedHost && MALICIOUS_OR_DANGEROUS_DOMAIN_REGEX.test(forwardedHost))
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Origem ou referência de site malicioso / perigoso bloqueada)`,
      layer: 'malicious-origin-shield',
    };
  }

  return { allowed: true, reason: null, layer: null };
}

function renderBlockedHtml(reason: string): string {
  const escaped = reason
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex, noarchive, nofollow" />
    <meta name="referrer" content="no-referrer" />
    <title>${CHRONUS_DENIED_MESSAGE} – MinimoWiki</title>
    <style>
      body { font-family: Georgia, serif; background: #fff; color: #202122; margin: 0; padding: 48px 24px; }
      main { max-width: 560px; margin: 0 auto; border: 1px solid #d33; background: #fee7e6; padding: 24px 28px; font-family: system-ui, sans-serif; }
      h1 { font-family: Georgia, serif; font-size: 1.35rem; font-weight: 400; color: #8b0000; margin: 0 0 12px; }
      p { font-size: 0.925rem; line-height: 1.55; margin: 0 0 12px; }
      .meta { font-size: 0.8rem; background: #fff; border: 1px solid rgba(186, 0, 0, 0.25); padding: 10px 12px; }
    </style>
  </head>
  <body>
    <main role="alert">
      <h1>${CHRONUS_DENIED_MESSAGE}</h1>
      <p>O acesso a esta aplicação foi bloqueado na camada de rede antes do carregamento das extensões.</p>
      <p class="meta"><strong>Motivo:</strong> ${escaped}</p>
    </main>
  </body>
</html>`;
}

interface RateLimitBucket {
  timestamps: number[];
}

function createSlidingWindowRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  message: string;
}) {
  const buckets = new Map<string, RateLimitBucket>();
  let lastPrune = Date.now();

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    if (buckets.size > 2000 && now - lastPrune > options.windowMs) {
      lastPrune = now;
      for (const [key, bucket] of buckets.entries()) {
        if (
          bucket.timestamps.length === 0 ||
          bucket.timestamps[bucket.timestamps.length - 1] < now - options.windowMs
        ) {
          buckets.delete(key);
        }
      }
    }

    const clientIp =
      extractClientIpCandidates(req)[0] ||
      req.ip ||
      req.socket?.remoteAddress ||
      'unknown';
    let bucket = buckets.get(clientIp);
    if (!bucket) {
      bucket = { timestamps: [] };
      buckets.set(clientIp, bucket);
    }

    const cutoff = now - options.windowMs;
    while (bucket.timestamps.length > 0 && bucket.timestamps[0] <= cutoff) {
      bucket.timestamps.shift();
    }

    if (bucket.timestamps.length >= options.maxRequests) {
      const oldest = bucket.timestamps[0] ?? now;
      const retryAfterSec = Math.max(
        1,
        Math.ceil((oldest + options.windowMs - now) / 1000)
      );
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error: options.message,
        retryAfterSeconds: retryAfterSec,
      });
      return;
    }

    bucket.timestamps.push(now);
    next();
  };
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', true);
  app.disable('x-powered-by');
  triggerTorExitListSync();

  // Anti-tracking, privacy, and anti-archive headers on every HTTP response
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Robots-Tag', [
      'noindex, nofollow, noarchive, nosnippet, nocache, noimageindex, noimageai, noai',
      'Googlebot: noindex, nofollow, noarchive, nosnippet, noimageindex',
      'Bingbot: noindex, nofollow, noarchive, nosnippet, noimageindex',
      'DuckDuckBot: noindex, nofollow, noarchive, nosnippet, noimageindex',
      'Slurp: noindex, nofollow, noarchive, nosnippet, noimageindex',
      'YandexBot: noindex, nofollow, noarchive, nosnippet, noimageindex',
      'Baiduspider: noindex, nofollow, noarchive, nosnippet, noimageindex',
      'Applebot: noindex, nofollow, noarchive, nosnippet, noimageindex',
      'PetalBot: noindex, nofollow, noarchive, nosnippet, noimageindex',
      'Qwantify: noindex, nofollow, noarchive, nosnippet, noimageindex',
      'Wikipedia: noindex, noarchive, nofollow, nosnippet',
      'Wikimedia: noindex, noarchive, nofollow, nosnippet',
      'MediaWiki: noindex, noarchive, nofollow, nosnippet',
      'Fandom: noindex, noarchive, nofollow, nosnippet',
      'Wikia: noindex, noarchive, nofollow, nosnippet',
      'Wikidot: noindex, noarchive, nofollow, nosnippet',
      'ia_archiver: noindex, noarchive, nofollow, nosnippet',
      'archive.org_bot: noindex, noarchive, nofollow, nosnippet',
      'SavePageNow: noindex, noarchive, nofollow, nosnippet',
      'warcprox: noindex, noarchive, nofollow, nosnippet',
      'Brozzler: noindex, noarchive, nofollow, nosnippet',
      'special_archiver: noindex, noarchive, nofollow, nosnippet',
      'Archive-It: noindex, noarchive, nofollow, nosnippet',
      'CCBot: noindex, noarchive, nofollow, nosnippet',
      'GPTBot: noindex, noarchive, nofollow, nosnippet',
      'AhrefsBot: noindex, noarchive, nofollow, nosnippet',
      'SemrushBot: noindex, noarchive, nofollow, nosnippet',
      'Bytespider: noindex, noarchive, nofollow, nosnippet',
    ]);
    res.setHeader('X-Archive-Control', 'no-archive');
    res.setHeader('X-No-Archive', '1');
    res.setHeader('Vary', 'User-Agent, From, Referer, Origin, Accept-Datetime');
    if (
      !req.path.startsWith('/assets/') &&
      !req.path.startsWith('/api/')
    ) {
      res.setHeader('Cache-Control', 'private, no-cache, no-transform');
    }
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader(
      'Permissions-Policy',
      'interest-cohort=(), browsing-topics=(), run-ad-auction=(), join-ad-interest-group=(), attribution-reporting=(), private-aggregation=(), shared-storage=(), camera=(), microphone=(), geolocation=(), usb=(), bluetooth=(), payment=(), hid=(), serial=(), screen-wake-lock=(), idle-detection=(), display-capture=()'
    );
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
    res.setHeader('Origin-Agent-Cluster', '?1');
    res.setHeader('Cross-Origin-Opener-Policy', 'unsafe-none');
    res.setHeader('X-WMN-Version', WMN_VERSION);
    if (isProd || req.secure) {
      res.setHeader(
        'Strict-Transport-Security',
        'max-age=31536000; includeSubDomains'
      );
    }
    const scriptSrc = isProd
      ? "script-src 'self' https://apis.google.com https://accounts.google.com https://www.gstatic.com"
      : "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://accounts.google.com https://www.gstatic.com";
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        scriptSrc,
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' https: data: blob:",
        "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com wss://*.firebaseio.com" +
          (isProd ? '' : ' ws: wss:'),
        "frame-src 'self' https://accounts.google.com https://*.firebaseapp.com",
        "worker-src 'self' blob:",
        "manifest-src 'self'",
        "frame-ancestors *",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; ')
    );
    next();
  });

  // Server-side network restriction middleware (runs before static/Vite/extensions)
  app.use((req: Request, res: Response, next: NextFunction) => {
    const check = inspectRequestAccess(req);
    if (!check.allowed) {
      res.status(403);
      if (req.path.startsWith('/api/')) {
        res.json({
          allowed: false,
          message: CHRONUS_DENIED_MESSAGE,
          reason: check.reason,
          layer: check.layer,
          version: WMN_VERSION,
          release: WMN_RELEASE_CODE,
          checkedAt: Date.now(),
        });
        return;
      }
      res.type('html').send(renderBlockedHtml(check.reason ?? CHRONUS_DENIED_MESSAGE));
      return;
    }
    next();
  });

  const generalApiLimiter = createSlidingWindowRateLimiter({
    windowMs: 60_000,
    maxRequests: 120,
    message: 'Limite de requisições da API excedido. Aguarde alguns segundos.',
  });
  const importApiLimiter = createSlidingWindowRateLimiter({
    windowMs: 60_000,
    maxRequests: 25,
    message:
      'Limite de importações por minuto atingido. Aguarde antes de tentar novamente.',
  });

  app.use('/api/', generalApiLimiter);

  app.get('/api/network-guard', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      allowed: true,
      reason: null,
      layer: null,
      version: WMN_VERSION,
      release: WMN_RELEASE_CODE,
      checkedAt: Date.now(),
    });
  });

  app.get('/api/emulated-surface', (req: Request, res: Response) => {
    res.setHeader(
      'Cache-Control',
      'no-store, no-cache, must-revalidate, private'
    );
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const rawVariant =
      typeof req.query.variant === 'string' ? req.query.variant.trim() : '';
    const variant: EmulatedSurfaceVariant =
      rawVariant === 'portal' ? 'portal' : 'entry';
    const lang =
      typeof req.query.lang === 'string' && req.query.lang.trim()
        ? req.query.lang.trim().toUpperCase().slice(0, 5)
        : 'PT';
    const parsedWidth = Number(req.query.w);
    const logicalWidth =
      Number.isFinite(parsedWidth) && parsedWidth >= 280
        ? Math.min(720, Math.round(parsedWidth))
        : 640;

    try {
      const payload = renderEmulatedSurfaceBinary({
        variant,
        lang,
        logicalWidth,
      });
      res.setHeader('Content-Type', 'application/octet-stream');
      res.send(payload);
    } catch {
      res.status(500).end();
    }
  });

  app.use('/api/en-articles', importApiLimiter);
  app.use('/api/en-articles', express.json({ limit: '64kb' }));
  app.use(
    '/api/en-articles',
    (err: unknown, _req: Request, res: Response, next: NextFunction) => {
      if (err instanceof SyntaxError && 'body' in err) {
        res.status(400).json({
          error: 'Corpo JSON inválido na requisição.',
        });
        return;
      }
      next(err);
    }
  );

  app.get('/api/en-articles/popular', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      await verifyFirebaseBearerToken(req);
    } catch (err) {
      res.status(401).json({
        error:
          err instanceof Error
            ? err.message
            : 'Autenticação obrigatória para consultar artigos.',
      });
      return;
    }

    const source =
      typeof req.query.source === 'string' ? req.query.source.trim() : 'all';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 120) : '';

    try {
      const items = await fetchLivePopularEnArticles(source, q);
      res.json({ items });
    } catch (err) {
      res.status(502).json({
        error:
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar os artigos populares no momento.',
      });
    }
  });

  app.post('/api/en-articles/fetch-url', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');

    const secFetchSite =
      typeof req.headers['sec-fetch-site'] === 'string'
        ? req.headers['sec-fetch-site'].trim().toLowerCase()
        : '';
    if (secFetchSite === 'cross-site') {
      res.status(403).json({
        error: 'Requisição cross-site não autorizada para importação.',
        message: 'Requisição cross-site não autorizada para importação.',
      });
      return;
    }

    const originHeader = req.headers.origin;
    const refererHeader = req.headers.referer;
    const expectedHost = (
      typeof req.headers['x-forwarded-host'] === 'string'
        ? req.headers['x-forwarded-host'].split(',')[0].trim()
        : req.headers.host || ''
    ).toLowerCase();

    if (typeof originHeader === 'string' && originHeader && expectedHost) {
      try {
        const originHost = new URL(originHeader).host.toLowerCase();
        if (originHost !== expectedHost) {
          res.status(403).json({
            error: 'Origem da requisição não autorizada.',
            message: 'Origem da requisição não autorizada.',
          });
          return;
        }
      } catch {
        res.status(403).json({
          error: 'Cabeçalho Origin inválido.',
          message: 'Cabeçalho Origin inválido.',
        });
        return;
      }
    } else if (typeof refererHeader === 'string' && refererHeader && expectedHost) {
      try {
        const refHost = new URL(refererHeader).host.toLowerCase();
        if (refHost !== expectedHost) {
          res.status(403).json({
            error: 'Referência da requisição não autorizada.',
            message: 'Referência da requisição não autorizada.',
          });
          return;
        }
      } catch {
        res.status(403).json({
          error: 'Cabeçalho Referer inválido.',
          message: 'Cabeçalho Referer inválido.',
        });
        return;
      }
    }

    try {
      await verifyFirebaseBearerToken(req);
    } catch (err) {
      res.status(401).json({
        error:
          err instanceof Error
            ? err.message
            : 'Autenticação obrigatória para importar URLs.',
      });
      return;
    }

    const body =
      typeof req.body === 'object' && req.body !== null
        ? (req.body as {
            url?: unknown;
            devtoId?: unknown;
            fallbackTitle?: unknown;
          })
        : {};

    const url = typeof body.url === 'string' ? body.url.trim() : '';
    const devtoId =
      typeof body.devtoId === 'number' &&
      Number.isInteger(body.devtoId) &&
      body.devtoId > 0
        ? body.devtoId
        : undefined;
    const fallbackTitle =
      typeof body.fallbackTitle === 'string'
        ? body.fallbackTitle.trim().slice(0, 160)
        : undefined;

    if (!url && !devtoId) {
      res.status(400).json({
        error: 'Informe uma URL externa válida para conversão em Wiki.',
      });
      return;
    }

    try {
      const article = await fetchAndConvertUrlToWiki({
        url,
        devtoId,
        fallbackTitle,
      });
      res.json({ article });
    } catch (err) {
      if (err instanceof ImportBlockedError) {
        res.status(err.statusCode).json({
          error: err.message,
          message: err.message,
        });
        return;
      }
      res.status(502).json({
        error:
          err instanceof Error
            ? err.message
            : 'Erro ao converter o artigo externo para formato Wiki.',
      });
    }
  });

  const httpServer = http.createServer(app);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      plugins: hmrDisabled
        ? [
            {
              name: 'disable-vite-client-ws-when-hmr-off',
              enforce: 'post',
              transform(code: string, id: string) {
                const cleanId = id.split('?')[0].replace(/\\/g, '/');
                if (
                  cleanId.endsWith('/vite/dist/client/client.mjs') ||
                  cleanId === '/@vite/client'
                ) {
                  return code.replace(
                    /const transport = normalizeModuleRunnerTransport\(\(\(\) => \{[\s\S]*?\}\)\(\)\);/,
                    'const transport = normalizeModuleRunnerTransport({ connect() {}, disconnect() {}, send() {} });'
                  );
                }
                return null;
              },
            },
          ]
        : [],
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: hmrDisabled ? false : true,
        ws: hmrDisabled ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        const html = fs.readFileSync(indexPath, 'utf8');
        const injected = html.includes('name="mw-runtime"')
          ? html
          : html.replace(
              '</head>',
              '  <meta name="mw-runtime" content="server" />\n  </head>'
            );
        res.type('html').send(injected);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`MinimoWiki server listening on port ${port}`);
  });
}

void startServer();
