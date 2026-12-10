import {
  ARCHIVE_PROBE_PATH_REGEX,
  ARCHIVE_RESTRICTED_DOMAIN_REGEX,
  ARCHIVE_UA_REGEX,
  checkRestrictedLinkUrl,
  CHRONUS_DENIED_MESSAGE,
  DANGEROUS_SCHEME_REGEX,
  DANGEROUS_URL_PAYLOAD_REGEX,
  DARKWEB_AND_TOR_DOMAIN_REGEX,
  DARKWEB_PROBE_PATH_REGEX,
  DARKWEB_SCHEME_REGEX,
  FANDOM_DOMAIN_REGEX,
  FANDOM_UA_REGEX,
  isArchiveQueryOrPath,
  isGoogleServiceHostname,
  isGoogleServiceUserAgent,
  isNonGoogleTrackerUrl,
  MALICIOUS_OR_DANGEROUS_DOMAIN_REGEX,
  MALICIOUS_PROBE_PATH_REGEX,
  MALICIOUS_SCANNER_UA_REGEX,
  MEDIAWIKI_PROBE_PATH_REGEX,
  NON_GOOGLE_TRACKER_DOMAIN_REGEX,
  NON_GOOGLE_TRACKER_UA_REGEX,
  PERSONAL_COMM_DOMAIN_REGEX,
  PERSONAL_COMM_SCHEME_REGEX,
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
} from './wikimediaNetwork';

export interface ArchiveProtectionResult {
  allowed: boolean;
  reason: string | null;
  layer: string | null;
  checkedAt: number;
}

const ARCHIVE_USER_AGENT_REGEX = new RegExp(
  `${ARCHIVE_UA_REGEX.source}|webcopier|teleport|offline explorer|sitegrabber|ahrefsbot|semrushbot|mj12bot|dotbot|blexbot|dataforseobot|bytespider|petalbot|ccbot|commoncrawl|gptbot|chatgpt-user|oai-searchbot|claudebot|anthropic-ai|diffbot|perplexitybot|amazonbot|applebot-extended|yandexbot|baiduspider|sogou|rogerbot|screaming frog|sitebulb|oncrawl|netcraft|coccocbot|barkrowler|megaindex|seokicks|censysinspect|shodan|scrapy|nutch`,
  'i'
);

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
  'wmf_key',
  'wmf_token',
  'centralauthtoken',
  'centralauthlogin',
  'fandom_id',
  'fandom_ref',
  'wikia_beacon',
  'wikia_source',
  'wikidot_token7',
  'wikidot_ref',
  'wd_token',
  'klaviyo',
  '_kx',
  'hsa_acc',
  'hsa_cam',
  'hsa_grp',
  'hsa_ad',
  'hsa_src',
  'hsa_net',
  'hsa_ver',
  'pk_campaign',
  'pk_kwd',
  'mtm_campaign',
  'mtm_source',
  'mtm_medium',
  'mtm_kwd',
  'piwik_campaign',
  'piwik_kwd',
  'irclickid',
  'cjevent',
  'awc',
  'fb_action_ids',
  'fb_action_types',
  'fb_source',
  'dm_i',
  'ml_subscriber',
  'ml_subscriber_hash',
  'ysclid',
  '_branch_match_id',
  'amp',
]);

let networkGuardInstalled = false;

function isArchiveHostname(hostname: string): boolean {
  if (!hostname) return false;
  return ARCHIVE_RESTRICTED_DOMAIN_REGEX.test(hostname.toLowerCase());
}

export function isTrackerOrArchiveUrl(rawUrl: string): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  if (
    DARKWEB_SCHEME_REGEX.test(trimmed) ||
    DANGEROUS_SCHEME_REGEX.test(trimmed) ||
    DANGEROUS_URL_PAYLOAD_REGEX.test(trimmed) ||
    PERSONAL_COMM_SCHEME_REGEX.test(trimmed)
  ) {
    return true;
  }
  try {
    const base =
      typeof window !== 'undefined' ? window.location.origin : 'https://localhost';
    const parsed = new URL(trimmed, base);
    const host = parsed.hostname.toLowerCase();
    const pathAndQuery = `${parsed.pathname}${parsed.search}`;

    if (typeof window !== 'undefined' && parsed.origin === window.location.origin) {
      return (
        TRACKER_PROBE_PATH_REGEX.test(parsed.pathname) ||
        THIRD_PARTY_WIKI_PROBE_PATH_REGEX.test(parsed.pathname) ||
        ARCHIVE_PROBE_PATH_REGEX.test(parsed.pathname) ||
        MEDIAWIKI_PROBE_PATH_REGEX.test(parsed.pathname) ||
        DARKWEB_PROBE_PATH_REGEX.test(parsed.pathname) ||
        MALICIOUS_PROBE_PATH_REGEX.test(parsed.pathname) ||
        DANGEROUS_URL_PAYLOAD_REGEX.test(pathAndQuery) ||
        isArchiveQueryOrPath(pathAndQuery)
      );
    }

    // Exempt Google services from third-party tracker blocking (WMN1.08.M1.01)
    if (
      isGoogleServiceHostname(host) &&
      !PERSONAL_COMM_DOMAIN_REGEX.test(host)
    ) {
      return false;
    }
    return (
      Boolean(parsed.username || parsed.password) ||
      DARKWEB_AND_TOR_DOMAIN_REGEX.test(host) ||
      DARKWEB_PROBE_PATH_REGEX.test(parsed.pathname) ||
      MALICIOUS_OR_DANGEROUS_DOMAIN_REGEX.test(host) ||
      MALICIOUS_PROBE_PATH_REGEX.test(parsed.pathname) ||
      DANGEROUS_URL_PAYLOAD_REGEX.test(pathAndQuery) ||
      NON_GOOGLE_TRACKER_DOMAIN_REGEX.test(host) ||
      TRACKER_PROBE_PATH_REGEX.test(parsed.pathname) ||
      THIRD_PARTY_WIKI_PROBE_PATH_REGEX.test(parsed.pathname) ||
      WIKIMEDIA_DOMAIN_REGEX.test(host) ||
      FANDOM_DOMAIN_REGEX.test(host) ||
      WIKIDOT_DOMAIN_REGEX.test(host) ||
      isNonGoogleTrackerUrl(parsed.toString()) ||
      isArchiveHostname(host) ||
      isArchiveQueryOrPath(pathAndQuery) ||
      ARCHIVE_PROBE_PATH_REGEX.test(parsed.pathname) ||
      MEDIAWIKI_PROBE_PATH_REGEX.test(parsed.pathname) ||
      checkRestrictedLinkUrl(parsed.toString()).restricted
    );
  } catch {
    return /web\.archive\.org|archive\.org|archive-it\.org|replayweb\.page|clarity\.ms|hotjar\.com|mixpanel\.com|segment\.io|amplitude\.com|fullstory\.com|matomo\.org|plausible\.io|usefathom\.com|simpleanalytics\.com|klaviyo\.com|optimizely\.com|doubleverify\.com|moatads\.com|integralads\.com|fingerprint\.com|threatmetrix\.com|adform\.net|sentry\.io|datadoghq\.com|reddit\.com|quora\.com|wikimedia\.org|wikipedia\.org|wikipedia\.com|mediawiki\.org|fandom\.com|wikia\.com|nocookie\.net|gamepedia\.com|cursecdn\.com|wikidot\.com|wdfiles\.com|grabify\.link|iplogger\.|canarytokens\.com|oastify\.com|interact\.sh|burpcollaborator\.net|dnslog\.cn|ceye\.io|\.(onion|i2p|loki|lokinet|bit|freenet|gnunet|ygg|zeronet)\b|tor2web|torproject\.org|geti2p\.net|ahmia\.fi|dark\.fail|tor\.taxi|daunt\.link|wa\.me|whatsapp\.com|t\.me|telegram\.org|discord\.com|discord\.gg|signal\.org|messenger\.com|slack\.com/i.test(
      trimmed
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

function isFandomUrlString(rawUrl: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    return FANDOM_DOMAIN_REGEX.test(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function isWikidotUrlString(rawUrl: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    return WIKIDOT_DOMAIN_REGEX.test(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function isMaliciousUrlString(rawUrl: string): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  if (
    DANGEROUS_SCHEME_REGEX.test(trimmed) ||
    DANGEROUS_URL_PAYLOAD_REGEX.test(trimmed)
  ) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return (
      Boolean(parsed.username || parsed.password) ||
      MALICIOUS_OR_DANGEROUS_DOMAIN_REGEX.test(parsed.hostname.toLowerCase())
    );
  } catch {
    return false;
  }
}

function isDarkwebUrlString(rawUrl: string): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  if (DARKWEB_SCHEME_REGEX.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return (
      DARKWEB_SCHEME_REGEX.test(parsed.protocol) ||
      DARKWEB_AND_TOR_DOMAIN_REGEX.test(parsed.hostname.toLowerCase()) ||
      DARKWEB_PROBE_PATH_REGEX.test(parsed.pathname)
    );
  } catch {
    return /\.(onion|i2p|loki|lokinet|bit|freenet|gnunet|ygg|zeronet)\b|tor2web|torproject\.org|geti2p\.net|ahmia\.fi|dark\.fail|tor\.taxi|daunt\.link/i.test(
      trimmed
    );
  }
}

function isTorBrowserFingerprint(
  win: Record<string, unknown>,
  userAgent: string
): boolean {
  if (win.__tor !== undefined || win.TorBrowser !== undefined) {
    return true;
  }

  try {
    if (typeof navigator === 'undefined' || typeof document === 'undefined') {
      return false;
    }

    const isGeckoFirefox =
      /\bGecko\/\d+/i.test(userAgent) &&
      /\bFirefox\/\d+/i.test(userAgent) &&
      Boolean(
        'MozAppearance' in document.documentElement.style ||
          (typeof CSS !== 'undefined' &&
            typeof CSS.supports === 'function' &&
            CSS.supports('-moz-appearance', 'none'))
      );

    if (!isGeckoFirefox) {
      return false;
    }

    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const tzOffset = new Date().getTimezoneOffset();
    if (tz !== 'UTC' || tzOffset !== 0) {
      return false;
    }

    const nav = navigator as unknown as {
      hardwareConcurrency?: number;
      plugins?: { length: number };
      language?: string;
      connection?: unknown;
    };
    const lowHardware =
      typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 2;
    const zeroPlugins = (nav.plugins?.length ?? 0) === 0;
    const noNetInfo = !('connection' in navigator);
    const englishRfpLocale =
      nav.language === 'en-US' || nav.language === 'en';

    if (!(lowHardware && zeroPlugins && noNetInfo && englishRfpLocale)) {
      return false;
    }

    // Tor Browser Safest / NoScript disables WebAssembly on Gecko
    if (typeof WebAssembly === 'undefined') {
      return true;
    }

    // Tor Browser masks WebGL renderer strictly to "Mozilla" or disables WebGL
    try {
      const canvas = document.createElement('canvas');
      const gl =
        canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) {
        return true;
      }
      const glCtx = gl as WebGLRenderingContext;
      const renderer = String(glCtx.getParameter(glCtx.RENDERER) || '');
      if (renderer === 'Mozilla' || renderer === '') {
        return true;
      }
    } catch {
      return true;
    }

    // Tor Browser top-level window letterboxing sets screen dimensions equal to inner viewport
    if (
      typeof window !== 'undefined' &&
      window.top === window.self &&
      window.screen.width === window.innerWidth &&
      window.screen.height === window.innerHeight &&
      window.screen.width === window.screen.availWidth
    ) {
      return true;
    }
  } catch {
    // Ignore restricted environment checks
  }

  return false;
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
    win._WBWombat !== undefined ||
    win.__WB_pmw !== undefined ||
    win.WB_wombat_Init !== undefined ||
    win.WB_wombat_location !== undefined ||
    win.WB_wombat_top !== undefined ||
    win.__wb_top_frame !== undefined ||
    win.WM_ARCHIVE_URL !== undefined ||
    win.__wb_replay_prefix !== undefined ||
    win.wbinfo !== undefined ||
    win.Wombat !== undefined ||
    win.__pw_init !== undefined ||
    win.___wb !== undefined ||
    win.__wb_location !== undefined ||
    win.__wb_hack_send !== undefined ||
    win.__wb_orig_fetch !== undefined ||
    win.__wb_orig_open !== undefined ||
    win.__ait !== undefined ||
    win.__archive_it !== undefined ||
    win.__wb_window !== undefined ||
    win.wb_playback !== undefined ||
    win.$WB !== undefined
  ) {
    return true;
  }

  try {
    if (typeof document !== 'undefined') {
      const docUrlIndicators = [
        document.baseURI || '',
        document.URL || '',
        document.documentURI || '',
      ];
      for (const indicator of docUrlIndicators) {
        if (
          /(web\.archive\.org|archive\.org\/web\/|archive-it\.org\/web\/|\/_static\/js\/wombat|replayweb\.page|perma\.cc|ghostarchive\.org|archive\.today|archive\.is|archive\.ph)/i.test(
            indicator
          ) ||
          isArchiveQueryOrPath(indicator)
        ) {
          return true;
        }
      }
      if (document.location && window.location && document.location !== window.location) {
        return true;
      }
    }
  } catch {
    // Ignore restricted document inspection
  }

  try {
    const fnFetch = typeof window.fetch === 'function' ? window.fetch.toString() : '';
    const fnXhrOpen =
      typeof window.XMLHttpRequest === 'function'
        ? window.XMLHttpRequest.prototype.open.toString()
        : '';
    const fnPushState =
      typeof window.history?.pushState === 'function'
        ? window.history.pushState.toString()
        : '';
    const fnSendBeacon =
      typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function'
        ? navigator.sendBeacon.toString()
        : '';
    const hrefDesc =
      typeof HTMLAnchorElement !== 'undefined'
        ? Object.getOwnPropertyDescriptor(HTMLAnchorElement.prototype, 'href')
        : null;
    const fnAnchorSet = hrefDesc?.set ? hrefDesc.set.toString() : '';

    const wombatSig = /wombat|wb_wombat|__wb_|pywb|web\.archive\.org|ait-client-rewrite|wb_rewrite/i;
    if (
      wombatSig.test(fnFetch) ||
      wombatSig.test(fnXhrOpen) ||
      wombatSig.test(fnPushState) ||
      wombatSig.test(fnSendBeacon) ||
      wombatSig.test(fnAnchorSet)
    ) {
      return true;
    }
  } catch {
    // Ignore cross-origin function inspection errors
  }

  try {
    if (
      typeof navigator !== 'undefined' &&
      'serviceWorker' in navigator &&
      navigator.serviceWorker?.controller?.scriptURL
    ) {
      if (
        /archive\.org|wayback|replayweb|pywb|archive-it/i.test(
          navigator.serviceWorker.controller.scriptURL
        )
      ) {
        return true;
      }
    }
  } catch {
    // Ignore restricted serviceWorker access
  }

  try {
    if (window.parent && window.parent !== window) {
      const parentHref = String(window.parent.location?.href || '');
      if (parentHref && isArchiveUrlString(parentHref)) {
        return true;
      }
    }
  } catch {
    // Expected SecurityError on normal cross-origin embeds (e.g., AI Studio iframe)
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
    SEARCH_ENGINE_UA_REGEX.test(userAgent) ||
    SEARCH_ENGINE_UA_REGEX.test(uaBrandsText)
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Motor de busca / rastreador de indexação bloqueado)`,
      layer: 'search-engine-ua-shield',
      checkedAt,
    };
  }
  if (
    !isGoogleServiceUserAgent(userAgent) &&
    (ARCHIVE_USER_AGENT_REGEX.test(userAgent) ||
      ARCHIVE_UA_REGEX.test(uaBrandsText))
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
      reason: `${CHRONUS_DENIED_MESSAGE} (Rastreador ou produto da Wikipedia / Wikimedia Foundation / MediaWiki bloqueado)`,
      layer: 'wikimedia-ua-shield',
      checkedAt,
    };
  }
  if (
    FANDOM_UA_REGEX.test(userAgent) ||
    FANDOM_UA_REGEX.test(uaBrandsText)
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Rastreador ou telemetria do Fandom / Wikia bloqueado)`,
      layer: 'fandom-ua-shield',
      checkedAt,
    };
  }
  if (
    WIKIDOT_UA_REGEX.test(userAgent) ||
    WIKIDOT_UA_REGEX.test(uaBrandsText)
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Rastreador ou telemetria do Wikidot bloqueado)`,
      layer: 'wikidot-ua-shield',
      checkedAt,
    };
  }
  if (
    TOR_AND_ANONYMIZER_UA_REGEX.test(userAgent) ||
    TOR_AND_ANONYMIZER_UA_REGEX.test(uaBrandsText)
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Navegador Tor, I2P ou rede anônima bloqueada)`,
      layer: 'tor-anonymizer-ua-shield',
      checkedAt,
    };
  }
  if (isTorBrowserFingerprint(win, userAgent)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Assinatura de navegador anônimo tipo Tor Browser detectada)`,
      layer: 'tor-browser-fingerprint-shield',
      checkedAt,
    };
  }
  if (
    MALICIOUS_SCANNER_UA_REGEX.test(userAgent) ||
    MALICIOUS_SCANNER_UA_REGEX.test(uaBrandsText)
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Scanner ofensivo ou ferramenta maliciosa bloqueada)`,
      layer: 'malicious-scanner-ua-shield',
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
  if (
    isArchiveHostname(loc.hostname) ||
    isArchiveQueryOrPath(`${loc.pathname}${loc.search}`)
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Domínio ou rota de arquivamento detectada: ${loc.hostname}${loc.pathname})`,
      layer: 'origin-path-shield',
      checkedAt,
    };
  }
  if (TRACKER_PROBE_PATH_REGEX.test(loc.pathname)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Rota de rastreador bloqueada: ${loc.pathname})`,
      layer: 'tracker-probe-shield',
      checkedAt,
    };
  }
  if (MEDIAWIKI_PROBE_PATH_REGEX.test(loc.pathname)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Sonda de ferramenta Wikimedia / MediaWiki bloqueada: ${loc.pathname})`,
      layer: 'mediawiki-probe-shield',
      checkedAt,
    };
  }
  if (THIRD_PARTY_WIKI_PROBE_PATH_REGEX.test(loc.pathname)) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Rota de rastreador Fandom / Wikidot bloqueada: ${loc.pathname})`,
      layer: 'wiki-tracker-probe-shield',
      checkedAt,
    };
  }
  if (
    DARKWEB_AND_TOR_DOMAIN_REGEX.test(loc.hostname) ||
    DARKWEB_PROBE_PATH_REGEX.test(loc.pathname)
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Acesso via domínio ou rota da darkweb / Tor bloqueado: ${loc.hostname}${loc.pathname})`,
      layer: 'darkweb-origin-path-shield',
      checkedAt,
    };
  }
  if (
    MALICIOUS_PROBE_PATH_REGEX.test(loc.pathname) ||
    DANGEROUS_URL_PAYLOAD_REGEX.test(`${loc.pathname}${loc.search}`)
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Sonda ou rota maliciosa bloqueada: ${loc.pathname})`,
      layer: 'malicious-probe-shield',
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
    if (isDarkwebUrlString(document.referrer)) {
      return {
        allowed: false,
        reason: `${CHRONUS_DENIED_MESSAGE} (Origem vinda de site da darkweb, Tor ou I2P bloqueada)`,
        layer: 'darkweb-referrer-shield',
        checkedAt,
      };
    }
    if (isMaliciousUrlString(document.referrer)) {
      return {
        allowed: false,
        reason: `${CHRONUS_DENIED_MESSAGE} (Origem ou rastreador de site malicioso bloqueado)`,
        layer: 'malicious-referrer-shield',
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
        reason: `${CHRONUS_DENIED_MESSAGE} (Origem vinculada à Wikipedia / Wikimedia Foundation / MediaWiki)`,
        layer: 'wikimedia-referrer-shield',
        checkedAt,
      };
    }
    if (isFandomUrlString(document.referrer)) {
      return {
        allowed: false,
        reason: `${CHRONUS_DENIED_MESSAGE} (Origem vinculada ao Fandom / Wikia)`,
        layer: 'fandom-referrer-shield',
        checkedAt,
      };
    }
    if (isWikidotUrlString(document.referrer)) {
      return {
        allowed: false,
        reason: `${CHRONUS_DENIED_MESSAGE} (Origem vinculada ao Wikidot)`,
        layer: 'wikidot-referrer-shield',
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
          reason: `${CHRONUS_DENIED_MESSAGE} (Incorporação bloqueada na Wikipedia / Wikimedia: ${origin})`,
          layer: 'wikimedia-frame-shield',
          checkedAt,
        };
      }
      if (isFandomUrlString(origin)) {
        return {
          allowed: false,
          reason: `${CHRONUS_DENIED_MESSAGE} (Incorporação bloqueada no Fandom / Wikia: ${origin})`,
          layer: 'fandom-frame-shield',
          checkedAt,
        };
      }
      if (isWikidotUrlString(origin)) {
        return {
          allowed: false,
          reason: `${CHRONUS_DENIED_MESSAGE} (Incorporação bloqueada no Wikidot: ${origin})`,
          layer: 'wikidot-frame-shield',
          checkedAt,
        };
      }
      if (isDarkwebUrlString(origin)) {
        return {
          allowed: false,
          reason: `${CHRONUS_DENIED_MESSAGE} (Incorporação bloqueada em site da darkweb ou Tor: ${origin})`,
          layer: 'darkweb-frame-shield',
          checkedAt,
        };
      }
      if (isMaliciousUrlString(origin)) {
        return {
          allowed: false,
          reason: `${CHRONUS_DENIED_MESSAGE} (Incorporação bloqueada em site malicioso ou perigoso: ${origin})`,
          layer: 'malicious-frame-shield',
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

  if (
    win.Wikia !== undefined ||
    win.wgWikia !== undefined ||
    win.Fandom !== undefined ||
    win.WIKIDOT !== undefined
  ) {
    return {
      allowed: false,
      reason: `${CHRONUS_DENIED_MESSAGE} (Objeto global de rastreamento Fandom / Wikidot detectado)`,
      layer: 'wiki-tracker-runtime-shield',
      checkedAt,
    };
  }

  if (typeof document !== 'undefined') {
    if (
      document.getElementById('wm-ipp-base') ||
      document.getElementById('wm-ipp-inside') ||
      document.getElementById('wm-toolbar') ||
      document.getElementById('wm-graph-anchor') ||
      document.getElementById('donato') ||
      document.getElementById('__wb_spinning_logo__') ||
      document.querySelector(
        '[id^="wm-ipp"], script[src*="web.archive.org"], script[src*="ait-client-rewrite"], script[src*="bundle-playback"], script[src*="playback.bundle"], script[src*="/_static/js/wombat"], script[src*="pywb"], script[src*="archive.org"], link[href*="banner-styles.css"], link[href*="iconochive.css"], link[href*="web.archive.org/_static"], iframe[src*="web.archive.org"], iframe[src*="archive.today"], iframe[src*="archive.is"], iframe[src*="archive.ph"], iframe[src*="perma.cc"], script[src*="fandom.com"], script[src*="nocookie.net"], script[src*="wikidot.com"], script[src*="wdfiles.com"], script[src*="wikimedia.org"], script[src*=".onion"], iframe[src*=".onion"], link[rel~="onion-location" i], meta[http-equiv="onion-location" i], meta[name="onion-location" i]'
      )
    ) {
      return {
        allowed: false,
        reason: `${CHRONUS_DENIED_MESSAGE} (Interface ou scripts de darkweb / arquivamento / rastreamento detectados)`,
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

  // Disable Privacy Sandbox / Topics / FLoC / Ad-Auction tracking APIs if exposed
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
    if (typeof navigator !== 'undefined') {
      const navRecord = navigator as unknown as Record<string, unknown>;
      for (const apiName of [
        'runAdAuction',
        'joinAdInterestGroup',
        'leaveAdInterestGroup',
        'clearOriginJoinedAdInterestGroups',
      ] as const) {
        if (typeof navRecord[apiName] === 'function') {
          Object.defineProperty(navigator, apiName, {
            value: async () => null,
            configurable: true,
          });
        }
      }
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

  // Block WebSocket telemetry/tracking sockets while leaving app/Firebase sockets untouched
  if (typeof window.WebSocket === 'function') {
    const OriginalWebSocket = window.WebSocket;
    try {
      const GuardedWebSocket = function (
        this: WebSocket,
        url: string | URL,
        protocols?: string | string[]
      ) {
        const urlStr = typeof url === 'string' ? url : url.toString();
        const normalizedHttpUrl = urlStr.replace(/^ws/i, 'http');
        if (isTrackerOrArchiveUrl(normalizedHttpUrl)) {
          throw new Error(CHRONUS_DENIED_MESSAGE);
        }
        return protocols !== undefined
          ? new OriginalWebSocket(url, protocols)
          : new OriginalWebSocket(url);
      } as unknown as typeof WebSocket;
      GuardedWebSocket.prototype = OriginalWebSocket.prototype;
      Object.defineProperty(GuardedWebSocket, 'CONNECTING', { value: 0 });
      Object.defineProperty(GuardedWebSocket, 'OPEN', { value: 1 });
      Object.defineProperty(GuardedWebSocket, 'CLOSING', { value: 2 });
      Object.defineProperty(GuardedWebSocket, 'CLOSED', { value: 3 });
      window.WebSocket = GuardedWebSocket;
    } catch {
      // Ignore non-configurable WebSocket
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
      'script[src], img[src], iframe[src], link[href], source[src], object[data], embed[src]'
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

    const formCandidates = document.querySelectorAll('form[action]');
    formCandidates.forEach((form) => {
      const actionUrl = form.getAttribute('action');
      if (!actionUrl) return;
      if (
        DARKWEB_SCHEME_REGEX.test(actionUrl.trim()) ||
        DANGEROUS_SCHEME_REGEX.test(actionUrl.trim()) ||
        isTrackerOrArchiveUrl(actionUrl) ||
        checkRestrictedLinkUrl(actionUrl).restricted
      ) {
        form.removeAttribute('action');
      }
    });

    document
      .querySelectorAll(
        'meta[http-equiv="refresh" i], meta[http-equiv="onion-location" i], meta[name="onion-location" i], link[rel~="onion-location" i]'
      )
      .forEach((metaNode) => {
        metaNode.remove();
      });

    const anchorCandidates = document.querySelectorAll('a[href]');
    anchorCandidates.forEach((anchor) => {
      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#')) return;
      if (
        DARKWEB_SCHEME_REGEX.test(href.trim()) ||
        DANGEROUS_SCHEME_REGEX.test(href.trim()) ||
        checkRestrictedLinkUrl(href).restricted
      ) {
        anchor.removeAttribute('href');
        anchor.setAttribute('rel', 'noopener noreferrer nofollow');
        anchor.textContent = CHRONUS_DENIED_MESSAGE;
        return;
      }
      if (/^https?:\/\//i.test(href.trim())) {
        anchor.setAttribute('rel', 'noopener noreferrer nofollow');
        if (!anchor.hasAttribute('referrerpolicy')) {
          anchor.setAttribute('referrerpolicy', 'no-referrer');
        }
      }
    });

    const pingCandidates = document.querySelectorAll('a[ping], area[ping]');
    pingCandidates.forEach((node) => {
      node.removeAttribute('ping');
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
      attributeFilter: ['src', 'href', 'data'],
    });
  }

  return () => {
    if (observer) {
      observer.disconnect();
    }
  };
}

export function hasServerApiRuntime(): boolean {
  if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
    return true;
  }
  if (typeof document !== 'undefined') {
    return Boolean(
      document.querySelector('meta[name="mw-runtime"][content="server"]')
    );
  }
  return false;
}

export async function verifyServerNetworkAccess(
  signal?: AbortSignal
): Promise<ArchiveProtectionResult> {
  const checkedAt = Date.now();
  if (
    typeof window === 'undefined' ||
    typeof window.fetch !== 'function' ||
    !hasServerApiRuntime()
  ) {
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
