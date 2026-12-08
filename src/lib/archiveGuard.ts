import {
  ARCHIVE_PROBE_PATH_REGEX,
  ARCHIVE_RESTRICTED_DOMAIN_REGEX,
  checkRestrictedLinkUrl,
  CHRONUS_DENIED_MESSAGE,
  isGoogleServiceHostname,
  isGoogleServiceUserAgent,
  isNonGoogleTrackerUrl,
  MEDIAWIKI_PROBE_PATH_REGEX,
  NON_GOOGLE_TRACKER_DOMAIN_REGEX,
  NON_GOOGLE_TRACKER_UA_REGEX,
  PERSONAL_COMM_DOMAIN_REGEX,
  PERSONAL_COMM_SCHEME_REGEX,
  PERSONAL_COMM_UA_REGEX,
  SOCIAL_BOT_UA_REGEX,
  SOCIAL_RESTRICTED_DOMAIN_REGEX,
  WIKIMEDIA_DOMAIN_REGEX,
  WIKIMEDIA_UA_REGEX,
} from './wikimediaNetwork';

export interface ArchiveProtectionResult {
  allowed: boolean;
  reason: string | null;
  layer: string | null;
  checkedAt: number;
}

const ARCHIVE_USER_AGENT_REGEX =
  /ia_archiver|archive\.org_bot|archive-org|internetarchive|wayback|heritrix|archive-it|savepagenow|spn2|memento|pywb|browsertrix|brozzler|webrecorder|conifer|warc|arquivo\.pt|perma\.cc|ghostarchive|webcitation|megalodon|httrack|webcopier|teleport|offline explorer|sitegrabber|ahrefsbot|semrushbot|mj12bot|dotbot|blexbot|dataforseobot|bytespider|petalbot|ccbot|commoncrawl|gptbot|chatgpt-user|oai-searchbot|claudebot|anthropic-ai|diffbot|perplexitybot|amazonbot|applebot-extended|yandexbot|baiduspider|sogou|rogerbot|screaming frog|sitebulb|oncrawl|netcraft|coccocbot|barkrowler|megaindex|seokicks|censysinspect|shodan|scrapy|nutch/i;

const TRACKING_QUERY_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_id',
  'utm_source_platform',
  'utm_creative_format',
  'utm_marketing_tactic',
  'fbclid',
  'msclkid',
  'yclid',
  'ttclid',
  'twclid',
  'li_fat_id',
  'scid',
  'epik',
  'pin_unauth',
  'mc_cid',
  'mc_eid',
  'igshid',
  'igsh',
  '_hsenc',
  '_hsmi',
  'mkt_tok',
  'vero_id',
  'oly_anon_id',
  'oly_enc_id',
  'rb_clickid',
  's_kwcid',
  's_cid',
  'icid',
  'wickedid',
  'rdt_cid',
  'share_id',
  'ref_source',
  'ref_campaign',
  'wa_campaign',
  'spm',
  'scm',
  'wmf_campaign',
  'wmf_source',
  'wmf_medium',
]);

let networkGuardInstalled = false;

function isArchiveHostname(hostname: string): boolean {
  if (!hostname) return false;
  return ARCHIVE_RESTRICTED_DOMAIN_REGEX.test(hostname.toLowerCase());
}

export function isTrackerOrArchiveUrl(rawUrl: string): boolean {
  if (!rawUrl) return false;
  if (PERSONAL_COMM_SCHEME_REGEX.test(rawUrl.trim())) return true;
  try {
    const base =
      typeof window !== 'undefined' ? window.location.origin : 'https://localhost';
    const parsed = new URL(rawUrl, base);
    const host = parsed.hostname.toLowerCase();
    // Exempt Google services from third-party tracker blocking (WMN1.08.M1.01)
    if (
      isGoogleServiceHostname(host) &&
      !PERSONAL_COMM_DOMAIN_REGEX.test(host)
    ) {
      return false;
    }
    return (
      NON_GOOGLE_TRACKER_DOMAIN_REGEX.test(host) ||
      isNonGoogleTrackerUrl(parsed.toString()) ||
      isArchiveHostname(host) ||
      ARCHIVE_PROBE_PATH_REGEX.test(parsed.pathname) ||
      MEDIAWIKI_PROBE_PATH_REGEX.test(parsed.pathname) ||
      checkRestrictedLinkUrl(parsed.toString()).restricted
    );
  } catch {
    return /web\.archive\.org|archive\.org|clarity\.ms|hotjar\.com|mixpanel\.com|segment\.io|amplitude\.com|fullstory\.com|matomo\.org|plausible\.io|sentry\.io|datadoghq\.com|reddit\.com|quora\.com|wikimedia\.org|wikipedia\.org|mediawiki\.org|wa\.me|whatsapp\.com|t\.me|telegram\.org|discord\.com|discord\.gg|signal\.org|messenger\.com|slack\.com/i.test(
      rawUrl
    );
  }
}

export function stripTrackingParamsFromUrl(rawUrl: string): string {
  if (!rawUrl) return rawUrl;
  try {
    const parsed = new URL(rawUrl);
    let changed = false;
    for (const key of Array.from(parsed.searchParams.keys())) {
      if (TRACKING_QUERY_PARAMS.has(key.toLowerCase())) {
        parsed.searchParams.delete(key);
        changed = true;
      }
    }
    return changed ? parsed.toString() : rawUrl;
  } catch {
    return rawUrl;
  }
}

export function stripTrackingQueryParamsFromCurrentLocation(): void {
  if (typeof window === 'undefined' || !window.location.search) return;
  try {
    const currentUrl = new URL(window.location.href);
    let changed = false;
    for (const key of Array.from(currentUrl.searchParams.keys())) {
      if (TRACKING_QUERY_PARAMS.has(key.toLowerCase())) {
        currentUrl.searchParams.delete(key);
        changed = true;
      }
    }
    if (changed) {
      window.history.replaceState(
        window.history.state,
        '',
        `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`
      );
    }
  } catch {
    // Ignore restricted history state updates
  }
}

function isWikimediaUrlString(rawUrl: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    return WIKIMEDIA_DOMAIN_REGEX.test(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function isSocialRestrictedUrlString(rawUrl: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    return SOCIAL_RESTRICTED_DOMAIN_REGEX.test(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function isPersonalCommUrlString(rawUrl: string): boolean {
  if (!rawUrl) return false;
  if (PERSONAL_COMM_SCHEME_REGEX.test(rawUrl.trim())) return true;
  try {
    const parsed = new URL(rawUrl);
    return PERSONAL_COMM_DOMAIN_REGEX.test(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function hasMessagingWebviewRuntime(
  win: Record<string, unknown>,
  loc: Location
): boolean {
  if (
    win.TelegramWebviewProxy !== undefined ||
    win.DiscordNative !== undefined ||
    (typeof win.Telegram === 'object' &&
      win.Telegram !== null &&
      (win.Telegram as Record<string, unknown>).WebView !== undefined)
  ) {
    return true;
  }
  const webkitHandlers = (
    win.webkit as { messageHandlers?: Record<string, unknown> } | undefined
  )?.messageHandlers;
  if (
    webkitHandlers &&
    (webkitHandlers.whatsapp !== undefined ||
      webkitHandlers.telegram !== undefined ||
      webkitHandlers.discord !== undefined)
  ) {
    return true;
  }
  const searchAndHash = `${loc.search}${loc.hash}`;
  if (/(?:tgWebAppData|tgWebAppPlatform|tgWebAppStartParam)=/i.test(searchAndHash)) {
    return true;
  }
  return false;
}

function isArchiveUrlString(rawUrl: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    if (isArchiveHostname(parsed.hostname)) return true;
    if (ARCHIVE_PROBE_PATH_REGEX.test(parsed.pathname)) return true;
  } catch {
    if (
      /web\.archive\.org|archive\.org\/web\/|archive\.is|archive\.today|archive\.ph|arquivo\.pt|perma\.cc|ghostarchive\.org|mementoweb\.org|commoncrawl\.org|webcitation\.org|conifer\.rhizome\.org/i.test(
        rawUrl
      )
    ) {
      return true;
    }
  }
  return false;
}

function hasWaybackGlobalInjection(win: Record<string, unknown>): boolean {
  if (
    win.__wm !== undefined ||
    win._wb_wombat !== undefined ||
    win.__WB_pmw !== undefined ||
    win.WB_wombat_Init !== undefined ||
    win.__wb_top_frame !== undefined ||
    win.WM_ARCHIVE_URL !== undefined ||
    win.__wb_replay_prefix !== undefined ||
    win.wbinfo !== undefined ||
    win.Wombat !== undefined ||
    win.__pw_init !== undefined ||
    win.___wb !== undefined ||
    win.__wb_location !== undefined
  ) {
    return true;
  }

  try {
    const fnFetch = typeof window.fetch === 'function' ? window.fetch.toString() : '';
    const fnPushState =
      typeof window.history?.pushState === 'function'
        ? window.history.pushState.toString()
        : '';
    if (
      /wombat|wb_wombat|__wb_|pywb|web\.archive\.org/i.test(fnFetch) ||
      /wombat|wb_wombat|__wb_|pywb|web\.archive\.org/i.test(fnPushState)
    ) {
      return true;
    }
  } catch {
    // Ignore cross-origin function inspection errors
  }

  return false;
}

export function evaluateWaybackProtection(): ArchiveProtectionResult {
  const checkedAt = Date.now();

  if (typeof window === 'undefined') {
    return { allowed: true, reason: null, layer: null, checkedAt };
  }

  const win = window as unknown as Record<string, unknown>;
  const preBlockedReason = win.__MINIMOWIKI_ARCHIVE_BLOCKED__;
  if (typeof preBlockedReason === 'string' && preBlockedReason.trim()) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (${preBlockedReason})`,
      layer: 'pre-boot-head-guard',
      checkedAt,
    };
  }

  const userAgent =
    typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const uaBrandsText = (() => {
    try {
      const uaData = (
        navigator as unknown as { userAgentData?: { brands?: Array<{ brand?: string }> } }
      )?.userAgentData;
      return Array.isArray(uaData?.brands)
        ? uaData.brands.map((b) => b.brand ?? '').join(' ')
        : '';
    } catch {
      return '';
    }
  })();

  if (
    PERSONAL_COMM_UA_REGEX.test(userAgent) ||
    PERSONAL_COMM_UA_REGEX.test(uaBrandsText)
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Mecanismo ou navegador de comunicação pessoal bloqueado)`,
      layer: 'personal-comm-ua-shield',
      checkedAt,
    };
  }
  if (
    !isGoogleServiceUserAgent(userAgent) &&
    ARCHIVE_USER_AGENT_REGEX.test(userAgent)
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (User-Agent de rastreador/Wayback Machine bloqueado)`,
      layer: 'user-agent-shield',
      checkedAt,
    };
  }
  if (
    !isGoogleServiceUserAgent(userAgent) &&
    NON_GOOGLE_TRACKER_UA_REGEX.test(userAgent)
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Rastreador de terceiros não autorizado bloqueado)`,
      layer: 'non-google-tracker-ua-shield',
      checkedAt,
    };
  }
  if (WIKIMEDIA_UA_REGEX.test(userAgent)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Rastreador ou produto da Wikimedia Foundation / MediaWiki bloqueado)`,
      layer: 'wikimedia-ua-shield',
      checkedAt,
    };
  }
  if (SOCIAL_BOT_UA_REGEX.test(userAgent)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Rastreador de rede social bloqueado: Reddit/Quora/Social)`,
      layer: 'social-ua-shield',
      checkedAt,
    };
  }

  const loc = window.location;
  if (hasMessagingWebviewRuntime(win, loc)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (WebView ou ambiente embutido de mensageiro pessoal bloqueado)`,
      layer: 'personal-comm-webview-shield',
      checkedAt,
    };
  }
  if (isArchiveHostname(loc.hostname) || ARCHIVE_PROBE_PATH_REGEX.test(loc.pathname)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Domínio ou rota de arquivamento detectada: ${loc.hostname}${loc.pathname})`,
      layer: 'origin-path-shield',
      checkedAt,
    };
  }
  if (MEDIAWIKI_PROBE_PATH_REGEX.test(loc.pathname)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Sonda de ferramenta MediaWiki bloqueada: ${loc.pathname})`,
      layer: 'mediawiki-probe-shield',
      checkedAt,
    };
  }

  if (typeof document !== 'undefined') {
    if (isPersonalCommUrlString(document.referrer)) {
      return {
        allowed: false,
        reason: `${CHRONUS_DENIED_MESSAGE} (Origem vinda de mecanismo de comunicação pessoal bloqueada)`,
        layer: 'personal-comm-referrer-shield',
        checkedAt,
      };
    }
    if (isArchiveUrlString(document.referrer)) {
      return {
        allowed: false,
        reason: `${CHRONUS_DENIED_MESSAGE} (Origem vinda de serviço de arquivamento / Wayback Machine)`,
        layer: 'referrer-shield',
        checkedAt,
      };
    }
    if (isWikimediaUrlString(document.referrer)) {
      return {
        allowed: false,
        reason: `${CHRONUS_DENIED_MESSAGE} (Origem vinculada à Wikimedia Foundation ou MediaWiki)`,
        layer: 'wikimedia-referrer-shield',
        checkedAt,
      };
    }
    if (isSocialRestrictedUrlString(document.referrer)) {
      return {
        allowed: false,
        reason: `${CHRONUS_DENIED_MESSAGE} (Origem vinculada a Reddit, Quora ou rede social rastreadora)`,
        layer: 'social-referrer-shield',
        checkedAt,
      };
    }
  }

  if (loc.ancestorOrigins && loc.ancestorOrigins.length > 0) {
    for (let i = 0; i < loc.ancestorOrigins.length; i += 1) {
      const origin = loc.ancestorOrigins[i];
      if (isPersonalCommUrlString(origin)) {
        return {
          allowed: false,
          reason: `${CHRONUS_DENIED_MESSAGE} (Incorporação bloqueada em mecanismo de comunicação pessoal: ${origin})`,
          layer: 'personal-comm-frame-shield',
          checkedAt,
        };
      }
      if (isArchiveUrlString(origin)) {
        return {
          allowed: false,
          reason: `${CHRONUS_DENIED_MESSAGE} (Incorporação bloqueada em arquivo: ${origin})`,
          layer: 'ancestor-frame-shield',
          checkedAt,
        };
      }
      if (isWikimediaUrlString(origin)) {
        return {
          allowed: false,
          reason: `${CHRONUS_DENIED_MESSAGE} (Incorporação bloqueada na Wikimedia: ${origin})`,
          layer: 'wikimedia-frame-shield',
          checkedAt,
        };
      }
      if (isSocialRestrictedUrlString(origin)) {
        return {
          allowed: false,
          reason: `${CHRONUS_DENIED_MESSAGE} (Incorporação bloqueada em rede social: ${origin})`,
          layer: 'social-frame-shield',
          checkedAt,
        };
      }
    }
  }

  if (hasWaybackGlobalInjection(win)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Camada de reescrita Wombat JS do Wayback Machine detectada)`,
      layer: 'wombat-runtime-shield',
      checkedAt,
    };
  }

  if (typeof document !== 'undefined') {
    if (
      document.getElementById('wm-ipp-base') ||
      document.getElementById('wm-ipp-inside') ||
      document.getElementById('donato') ||
      document.getElementById('__wb_spinning_logo__') ||
      document.querySelector(
        'script[src*="web.archive.org"], script[src*="/_static/js/wombat"], script[src*="pywb"], script[src*="archive.org"], link[href*="web.archive.org/_static"], iframe[src*="web.archive.org"], iframe[src*="archive.today"]'
      )
    ) {
      return {
        allowed: false,
        reason: `${CHRONUS_DENIED_MESSAGE} (Interface ou scripts do Wayback Machine detectados)`,
        layer: 'dom-injection-shield',
        checkedAt,
      };
    }
  }

  return {
    allowed: true,
    reason: null,
    layer: null,
    checkedAt,
  };
}

function installTrackerNetworkGuard(): void {
  if (typeof window === 'undefined' || networkGuardInstalled) return;
  networkGuardInstalled = true;

  // Disable Privacy Sandbox / Topics / FLoC tracking APIs if exposed on document
  try {
    const docRecord = document as unknown as Record<string, unknown>;
    if (typeof docRecord.browsingTopics === 'function') {
      Object.defineProperty(document, 'browsingTopics', {
        value: async () => [],
        configurable: true,
      });
    }
    if (typeof docRecord.interestCohort === 'function') {
      Object.defineProperty(document, 'interestCohort', {
        value: async () => ({ id: '', version: '' }),
        configurable: true,
      });
    }
  } catch {
    // Ignore non-configurable browser properties
  }

  // Block outbound tracking/archive/wikimedia/social beacons via navigator.sendBeacon
  if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    const originalSendBeacon = navigator.sendBeacon.bind(navigator);
    try {
      Object.defineProperty(navigator, 'sendBeacon', {
        value: (url: string | URL, data?: BodyInit | null) => {
          const urlStr = typeof url === 'string' ? url : url.toString();
          if (isTrackerOrArchiveUrl(urlStr)) {
            return false;
          }
          return originalSendBeacon(url, data);
        },
        configurable: true,
      });
    } catch {
      // Ignore non-configurable navigator.sendBeacon
    }
  }

  // Block fetch requests targeting third-party trackers, web archives, Wikimedia, MediaWiki, Reddit, Quora
  if (typeof window.fetch === 'function') {
    const originalFetch = window.fetch.bind(window);
    try {
      window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
        const urlStr =
          typeof input === 'string'
            ? input
            : input instanceof URL
              ? input.toString()
              : input.url;
        if (isTrackerOrArchiveUrl(urlStr)) {
          return Promise.reject(new Error(CHRONUS_DENIED_MESSAGE));
        }
        return originalFetch(input, init);
      };
    } catch {
      // Ignore locked window.fetch
    }
  }

  // Block XMLHttpRequest targeting third-party trackers, web archives, or restricted platforms
  if (typeof window.XMLHttpRequest === 'function') {
    const originalXhrOpen = window.XMLHttpRequest.prototype.open;
    try {
      window.XMLHttpRequest.prototype.open = function (
        method: string,
        url: string | URL,
        asyncFlag?: boolean,
        username?: string | null,
        password?: string | null
      ) {
        const urlStr = typeof url === 'string' ? url : url.toString();
        if (isTrackerOrArchiveUrl(urlStr)) {
          throw new Error(CHRONUS_DENIED_MESSAGE);
        }
        return originalXhrOpen.call(
          this,
          method,
          url,
          asyncFlag ?? true,
          username ?? null,
          password ?? null
        );
      };
    } catch {
      // Ignore locked XMLHttpRequest prototype
    }
  }

  // Block Server-Sent Events (EventSource) targeting Wikimedia EventStreams, trackers, or archives
  if (typeof window.EventSource === 'function') {
    const OriginalEventSource = window.EventSource;
    try {
      const GuardedEventSource = function (
        this: EventSource,
        url: string | URL,
        eventSourceInitDict?: EventSourceInit
      ) {
        const urlStr = typeof url === 'string' ? url : url.toString();
        if (isTrackerOrArchiveUrl(urlStr)) {
          throw new Error(CHRONUS_DENIED_MESSAGE);
        }
        return new OriginalEventSource(url, eventSourceInitDict);
      } as unknown as typeof EventSource;
      GuardedEventSource.prototype = OriginalEventSource.prototype;
      Object.defineProperty(GuardedEventSource, 'CONNECTING', { value: 0 });
      Object.defineProperty(GuardedEventSource, 'OPEN', { value: 1 });
      Object.defineProperty(GuardedEventSource, 'CLOSED', { value: 2 });
      window.EventSource = GuardedEventSource;
    } catch {
      // Ignore non-configurable EventSource
    }
  }
}

export function installAntiTrackingAndArchiveWatchers(
  onArchiveBlocked: (result: ArchiveProtectionResult) => void
): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  stripTrackingQueryParamsFromCurrentLocation();
  installTrackerNetworkGuard();

  const scrubTrackingDomNodes = () => {
    if (typeof document === 'undefined') return;
    const candidates = document.querySelectorAll(
      'script[src], img[src], iframe[src], link[href], source[src], object[data]'
    );
    candidates.forEach((node) => {
      const attr = node.hasAttribute('src')
        ? 'src'
        : node.hasAttribute('data')
          ? 'data'
          : 'href';
      const targetUrl = node.getAttribute(attr);
      if (!targetUrl) return;
      if (isTrackerOrArchiveUrl(targetUrl)) {
        node.remove();
      }
    });

    const anchorCandidates = document.querySelectorAll('a[href]');
    anchorCandidates.forEach((anchor) => {
      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#')) return;
      if (checkRestrictedLinkUrl(href).restricted) {
        anchor.removeAttribute('href');
        anchor.setAttribute('rel', 'nofollow');
        anchor.textContent = CHRONUS_DENIED_MESSAGE;
      }
    });
  };

  scrubTrackingDomNodes();

  let observer: MutationObserver | null = null;
  if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
    observer = new MutationObserver(() => {
      scrubTrackingDomNodes();
      const check = evaluateWaybackProtection();
      if (!check.allowed) {
        onArchiveBlocked(check);
      }
    });
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['src', 'href'],
    });
  }

  return () => {
    if (observer) {
      observer.disconnect();
    }
  };
}

export async function verifyServerNetworkAccess(
  signal?: AbortSignal
): Promise<ArchiveProtectionResult> {
  const checkedAt = Date.now();
  if (typeof window === 'undefined' || typeof window.fetch !== 'function') {
    return { allowed: true, reason: null, layer: null, checkedAt };
  }

  try {
    const res = await window.fetch('/api/network-guard', {
      method: 'GET',
      cache: 'no-store',
      signal,
    });

    if (res.status === 403) {
      let reason = CHRONUS_DENIED_MESSAGE;
      let layer = 'wikimedia-ip-cidr-shield';
      try {
        const payload = (await res.json()) as {
          reason?: unknown;
          layer?: unknown;
        };
        if (typeof payload.reason === 'string' && payload.reason.trim()) {
          reason = payload.reason;
        }
        if (typeof payload.layer === 'string' && payload.layer.trim()) {
          layer = payload.layer;
        }
      } catch {
        // Use default restriction reason
      }
      return { allowed: false, reason, layer, checkedAt };
    }

    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const payload = (await res.json()) as {
        allowed?: unknown;
        reason?: unknown;
        layer?: unknown;
      };
      if (payload.allowed === false) {
        return {
          allowed: false,
          reason:
            typeof payload.reason === 'string' && payload.reason.trim()
              ? payload.reason
              : CHRONUS_DENIED_MESSAGE,
          layer:
            typeof payload.layer === 'string' && payload.layer.trim()
              ? payload.layer
              : 'server-network-guard',
          checkedAt,
        };
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    // Static hosts without backend API fall back to client-side shields cleanly
  }

  return { allowed: true, reason: null, layer: null, checkedAt };
}
