export interface ArchiveProtectionResult {
  allowed: boolean;
  reason: string | null;
  checkedAt: number;
}

const ARCHIVE_USER_AGENT_REGEX =
  /ia_archiver|archive\.org_bot|wayback|heritrix|archive-it|savepagenow|memento|archive\.today|archive\.ph/i;

const ARCHIVE_DOMAIN_REGEX =
  /(^|\.)(web\.archive\.org|archive\.org|archive\.is|archive\.today|archive\.ph|archive\.vn|archive\.md|archive\.li|archive\.fo|archive-it\.org|timetravel\.mementoweb\.org|webcache\.googleusercontent\.com|cc\.bingj\.com)$/i;

const WAYBACK_PATH_REGEX = /^\/web\/(\d{4,14}|\*)([a-z_]{2}_)?\/https?:/i;

function isArchiveHostname(hostname: string): boolean {
  if (!hostname) return false;
  return ARCHIVE_DOMAIN_REGEX.test(hostname.toLowerCase());
}

function isArchiveUrlString(rawUrl: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    if (isArchiveHostname(parsed.hostname)) return true;
    if (WAYBACK_PATH_REGEX.test(parsed.pathname)) return true;
  } catch {
    if (
      /web\.archive\.org|archive\.org\/web\/|archive\.is|archive\.today|archive\.ph/i.test(
        rawUrl
      )
    ) {
      return true;
    }
  }
  return false;
}

export function evaluateWaybackProtection(): ArchiveProtectionResult {
  const checkedAt = Date.now();

  if (typeof window === 'undefined') {
    return { allowed: true, reason: null, checkedAt };
  }

  const win = window as unknown as Record<string, unknown>;
  const preBlockedReason = win.__MINIMOWIKI_ARCHIVE_BLOCKED__;
  if (typeof preBlockedReason === 'string' && preBlockedReason.trim()) {
    return {
      allowed: false,
      reason: preBlockedReason,
      checkedAt,
    };
  }

  const userAgent =
    typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  if (ARCHIVE_USER_AGENT_REGEX.test(userAgent)) {
    return {
      allowed: false,
      reason: 'User-Agent de rastreador/arquivador web (Wayback Machine / Internet Archive).',
      checkedAt,
    };
  }

  const loc = window.location;
  if (isArchiveHostname(loc.hostname) || WAYBACK_PATH_REGEX.test(loc.pathname)) {
    return {
      allowed: false,
      reason: `Domínio ou rota de arquivamento detectada (${loc.hostname}${loc.pathname}).`,
      checkedAt,
    };
  }

  if (typeof document !== 'undefined' && isArchiveUrlString(document.referrer)) {
    return {
      allowed: false,
      reason: 'Origem de navegação vinda de serviço de arquivamento (Wayback Machine / Archive).',
      checkedAt,
    };
  }

  if (loc.ancestorOrigins && loc.ancestorOrigins.length > 0) {
    for (let i = 0; i < loc.ancestorOrigins.length; i += 1) {
      const origin = loc.ancestorOrigins[i];
      if (isArchiveUrlString(origin)) {
        return {
          allowed: false,
          reason: `Incorporação bloqueada em domínio de arquivo (${origin}).`,
          checkedAt,
        };
      }
    }
  }

  if (
    win.__wm !== undefined ||
    win._wb_wombat !== undefined ||
    win.__WB_pmw !== undefined ||
    win.WB_wombat_Init !== undefined ||
    win.__wb_top_frame !== undefined ||
    win.WM_ARCHIVE_URL !== undefined
  ) {
    return {
      allowed: false,
      reason: 'Camada de reescrita do Wayback Machine (Wombat JS) detectada no ambiente.',
      checkedAt,
    };
  }

  if (typeof document !== 'undefined') {
    if (
      document.getElementById('wm-ipp-base') ||
      document.getElementById('wm-ipp-inside') ||
      document.querySelector(
        'script[src*="web.archive.org"], script[src*="/_static/js/wombat"], link[href*="web.archive.org/_static"]'
      )
    ) {
      return {
        allowed: false,
        reason: 'Interface ou scripts do Wayback Machine detectados no documento.',
        checkedAt,
      };
    }
  }

  return {
    allowed: true,
    reason: null,
    checkedAt,
  };
}
