import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  ARCHIVE_PROBE_PATH_REGEX,
  ARCHIVE_RESTRICTED_DOMAIN_REGEX,
  CHRONUS_DENIED_MESSAGE,
  isGoogleServiceHostname,
  isGoogleServiceUserAgent,
  matchArchiveCrawlerIp,
  matchWikimediaIp,
  MEDIAWIKI_PROBE_PATH_REGEX,
  NON_GOOGLE_TRACKER_DOMAIN_REGEX,
  NON_GOOGLE_TRACKER_UA_REGEX,
  normalizeIpCandidate,
  PERSONAL_COMM_ANDROID_WEBVIEW_PACKAGES,
  PERSONAL_COMM_DOMAIN_REGEX,
  PERSONAL_COMM_UA_REGEX,
  SOCIAL_BOT_UA_REGEX,
  SOCIAL_RESTRICTED_DOMAIN_REGEX,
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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ARCHIVE_AND_SCRAPER_UA_REGEX =
  /ia_archiver|archive\.org_bot|archive-org|internetarchive|wayback|heritrix|archive-it|savepagenow|spn2|memento|pywb|browsertrix|brozzler|webrecorder|conifer|warc|arquivo\.pt|perma\.cc|ghostarchive|webcitation|megalodon|httrack|webcopier|teleport|offline explorer|sitegrabber|ahrefsbot|semrushbot|mj12bot|dotbot|blexbot|dataforseobot|bytespider|petalbot|ccbot|commoncrawl|gptbot|chatgpt-user|oai-searchbot|claudebot|anthropic-ai|diffbot|perplexitybot|amazonbot|applebot-extended|yandexbot|baiduspider|sogou|rogerbot|screaming frog|sitebulb|oncrawl|netcraft|coccocbot|barkrowler|megaindex|seokicks|censysinspect|shodan|scrapy|nutch/i;

interface RequestRestrictionCheck {
  allowed: boolean;
  reason: string | null;
  layer: string | null;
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
  }

  // Block Wayback Machine / Memento / CDX archive paths & probes
  if (ARCHIVE_PROBE_PATH_REGEX.test(req.path)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Rota ou sonda de arquivamento Wayback Machine / Memento bloqueada: ${req.path})`,
      layer: 'archive-probe-shield',
    };
  }

  // Block MediaWiki API/export endpoint probes and Wikimedia debug/tool headers
  if (MEDIAWIKI_PROBE_PATH_REGEX.test(req.path)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Sonda MediaWiki bloqueada: ${req.path})`,
      layer: 'mediawiki-probe-shield',
    };
  }

  // Block Memento / Wayback Machine / Heritrix / Archiving Proxy request headers
  const viaHeader =
    typeof req.headers.via === 'string' ? req.headers.via : '';
  const hasArchiveProxyHeaders =
    req.headers['accept-datetime'] !== undefined ||
    req.headers['memento-datetime'] !== undefined ||
    req.headers['x-wayback-machine'] !== undefined ||
    Object.keys(req.headers).some((key) =>
      /^(x-archive-orig-|x-heritrix-|x-spn-)/i.test(key)
    ) ||
    /archive\.org|wayback|heritrix|pywb|memento|archive\.today|perma\.cc|arquivo\.pt/i.test(
      viaHeader
    );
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
    /^x-(wikimedia|wmf)-/i.test(key)
  );
  const hasWikimediaHeaders =
    req.headers['x-analytics'] !== undefined ||
    hasWikimediaHeaderKeys ||
    WIKIMEDIA_UA_REGEX.test(apiUa);

  if (hasWikimediaHeaders) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Cabeçalho ou telemetria da Wikimedia Foundation / MediaWiki bloqueado)`,
      layer: 'wikimedia-header-shield',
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
      reason: `${CHRONUS_DENIED_MESSAGE} (Ferramenta/bot Wikimedia Foundation ou MediaWiki bloqueado)`,
      layer: 'wikimedia-ua-shield',
    };
  }
  if (SOCIAL_BOT_UA_REGEX.test(ua)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Rastreador ou pré-visualizador de rede social bloqueado)`,
      layer: 'social-bot-ua-shield',
    };
  }
  if (!isGoogleServiceUserAgent(ua) && ARCHIVE_AND_SCRAPER_UA_REGEX.test(ua)) {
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
    (originHost && WIKIMEDIA_DOMAIN_REGEX.test(originHost))
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Origem/referência Wikimedia Foundation ou MediaWiki bloqueada)`,
      layer: 'wikimedia-origin-shield',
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
    (originHost && ARCHIVE_RESTRICTED_DOMAIN_REGEX.test(originHost))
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

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', true);
  app.disable('x-powered-by');

  // Anti-tracking, privacy, and anti-archive headers on every HTTP response
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Robots-Tag', [
      'noarchive, nocache, noimageai, noai',
      'ia_archiver: noindex, noarchive, nofollow, nosnippet',
      'archive.org_bot: noindex, noarchive, nofollow, nosnippet',
      'CCBot: noindex, noarchive, nofollow, nosnippet',
      'GPTBot: noindex, noarchive, nofollow, nosnippet',
      'AhrefsBot: noindex, noarchive, nofollow, nosnippet',
      'SemrushBot: noindex, noarchive, nofollow, nosnippet',
      'Bytespider: noindex, noarchive, nofollow, nosnippet',
    ]);
    res.setHeader('X-Archive-Control', 'no-archive');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader(
      'Permissions-Policy',
      'interest-cohort=(), browsing-topics=(), run-ad-auction=(), join-ad-interest-group=(), attribution-reporting=(), private-aggregation=(), shared-storage=(), camera=(), microphone=(), geolocation=(), usb=(), bluetooth=(), payment=()'
    );
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    res.setHeader('X-WMN-Version', WMN_VERSION);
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

  app.use('/api/en-articles', express.json({ limit: '64kb' }));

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

    const originHeader = req.headers.origin;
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

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`MinimoWiki server listening on port ${port}`);
  });
}

void startServer();
