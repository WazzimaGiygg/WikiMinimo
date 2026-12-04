import {
  ARCHIVE_RESTRICTED_DOMAIN_REGEX,
  checkRestrictedLinkUrl,
  CHRONUS_DENIED_MESSAGE,
  MEDIAWIKI_PROBE_PATH_REGEX,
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
  /ia_archiver|archive\.org_bot|wayback|heritrix|archive-it|savepagenow|memento|arquivo\.pt|perma\.cc|ghostarchive|httrack|webcopier|teleport|offline explorer|sitegrabber|ahrefsbot|semrushbot|mj12bot|dotbot|blexbot|dataforseobot|bytespider|petalbot|ccbot|gptbot|claudebot|anthropic-ai|diffbot/i;

const TRACKER_DOMAIN_REGEX =
  /(^|\.)(google-analytics\.com|analytics\.google\.com|googletagmanager\.com|googletagservices\.com|doubleclick\.net|googlesyndication\.com|googleadservices\.com|connect\.facebook\.net|facebook\.net|pixel\.facebook\.com|mc\.yandex\.ru|clarity\.ms|hotjar\.com|static\.hotjar\.com|mixpanel\.com|api-js\.mixpanel\.com|segment\.io|cdn\.segment\.com|api\.segment\.io|amplitude\.com|fullstory\.com|rs\.fullstory\.com|mouseflow\.com|crazyegg\.com|quantserve\.com|scorecardresearch\.com|adservice\.google\.com|bat\.bing\.com|ads\.linkedin\.com|snap\.licdn\.com|analytics\.tiktok\.com|events\.reddit\.com|pixel\.reddit\.com|alb\.reddit\.com|out\.reddit\.com|log\.quora\.com|web\.archive\.org|archive\.org|archive\.today|archive\.is|archive\.ph)$/i;

const WAYBACK_PATH_REGEX = /^\/(web\/(\d{4,14}|\*)([a-z_]{2}_)?\/https?:|save\/|__wb\/|_static\/)/i;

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
  'gclid',
  'gbraid',
  'wbraid',
  'dclid',
  'msclkid',
  'yclid',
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
  'wickedid',
  'rdt_cid',
  'share_id',
  'ref_source',
  'ref_campaign',
  '_ga',
  '_gl',
]);

let networkGuardInstalled = false;

function isArchiveHostname(hostname: string): boolean {
  if (!hostname) return false;
  return ARCHIVE_RESTRICTED_DOMAIN_REGEX.test(hostname.toLowerCase());
}

export function isTrackerOrArchiveUrl(rawUrl: string): boolean {
  if (!rawUrl) return false;
  try {
    const base =
      typeof window !== 'undefined' ? window.location.origin : 'https://localhost';
    const parsed = new URL(rawUrl, base);
    const host = parsed.hostname.toLowerCase();
    return (
      TRACKER_DOMAIN_REGEX.test(host) ||
      isArchiveHostname(host) ||
      WAYBACK_PATH_REGEX.test(parsed.pathname) ||
      checkRestrictedLinkUrl(parsed.toString()).restricted
    );
  } catch {
    return /web\.archive\.org|archive\.org|google-analytics\.com|googletagmanager\.com|doubleclick\.net|clarity\.ms|hotjar\.com|reddit\.com|quora\.com|wikimedia\.org|wikipedia\.org|mediawiki\.org/i.test(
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

function isArchiveUrlString(rawUrl: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    if (isArchiveHostname(parsed.hostname)) return true;
    if (WAYBACK_PATH_REGEX.test(parsed.pathname)) return true;
  } catch {
    if (
      /web\.archive\.org|archive\.org\/web\/|archive\.is|archive\.today|archive\.ph|arquivo\.pt|perma\.cc|ghostarchive\.org/i.test(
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
    win.wbinfo !== undefined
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
      /wombat|wb_wombat|__wb_|web\.archive\.org/i.test(fnFetch) ||
      /wombat|wb_wombat|__wb_|web\.archive\.org/i.test(fnPushState)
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
  if (ARCHIVE_USER_AGENT_REGEX.test(userAgent)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (User-Agent de rastreador/Wayback Machine bloqueado)`,
      layer: 'user-agent-shield',
      checkedAt,
    };
  }
  if (WIKIMEDIA_UA_REGEX.test(userAgent)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Ferramenta/cliente Wikimedia Foundation ou MediaWiki bloqueado)`,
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
  if (isArchiveHostname(loc.hostname) || WAYBACK_PATH_REGEX.test(loc.pathname)) {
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
      document.querySelector(
        'script[src*="web.archive.org"], script[src*="/_static/js/wombat"], script[src*="archive.org"], link[href*="web.archive.org/_static"]'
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
      'script[src], img[src], iframe[src], link[href]'
    );
    candidates.forEach((node) => {
      const attr = node.hasAttribute('src') ? 'src' : 'href';
      const targetUrl = node.getAttribute(attr);
      if (!targetUrl) return;
      if (isTrackerOrArchiveUrl(targetUrl)) {
        node.remove();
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
