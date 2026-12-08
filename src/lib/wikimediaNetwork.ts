export interface CidrEntry {
  cidr: string;
  label: string;
}

export const WMN_VERSION = 'WMN1.08';
export const WMN_RELEASE_CODE = 'WMN1.08.7E.01';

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
  /(^|\.)(wikimedia\.org|wikipedia\.org|wiktionary\.org|wikiquote\.org|wikibooks\.org|wikisource\.org|wikinews\.org|wikiversity\.org|wikivoyage\.org|wikidata\.org|wikispecies\.org|wikifunctions\.org|wikimania\.org|mediawiki\.org|wmflabs\.org|wmcloud\.org|toolforge\.org|toolserver\.org|wikimediafoundation\.org|restbase\.org|wikimediaenterprise\.com|w\.wiki|wikimedia\.(de|fr|org\.uk|ch|at|it|es|br|ca|pl|se|nl|ru))$/i;

export const WIKIMEDIA_UA_REGEX =
  /wikimedia|wikipedia|mediawiki|wikibase|wikifunctions|wikimediaenterprise|wmf-bot|wmf_|wikipediaapp|wikiedudashboard|internetarchivebot|iabot|toolforge|wmcloud|wmflabs|pywikibot|mwclient|parsoid|restbase|ores|liftwing|quarry|petscan|xtools|huggle|twinkle|autowikibrowser|citoid|cxserver|eventstreams|eventintake|statsv|wikiwho|mediatool/i;

export const MEDIAWIKI_PROBE_PATH_REGEX =
  /^\/(w\/(api|index|load|rest)\.php|api\/rest_v1\/|beacon\/(event|statsv|mediawiki)|wiki\/Special:(Export|RecentChanges|ApiSandbox|AllPages))/i;

export const GOOGLE_SERVICE_DOMAIN_REGEX =
  /(^|\.)(google\.com|google\.[a-z]{2,3}(\.[a-z]{2})?|googleapis\.com|gstatic\.com|googleusercontent\.com|google-analytics\.com|analytics\.google\.com|googletagmanager\.com|googletagservices\.com|googleadservices\.com|googlesyndication\.com|doubleclick\.net|adservice\.google\.com|firebase\.com|firebaseapp\.com|firebaseio\.com|web\.app|youtube\.com|youtu\.be|ytimg\.com|ggpht\.com|g\.co|goo\.gl)$/i;

export const GOOGLE_SERVICE_UA_REGEX =
  /googlebot|google-extended|apis-google|adsbot-google|mediapartners-google|feedfetcher-google|google-inspectiontool|googleother|google-cloudvertexbot|storebot-google|google-safety|googleproducer|duplexweb-google/i;

export const NON_GOOGLE_TRACKER_DOMAIN_REGEX =
  /(^|\.)(connect\.facebook\.net|facebook\.net|pixel\.facebook\.com|an\.facebook\.com|mc\.yandex\.ru|metrika\.yandex\.ru|clarity\.ms|hotjar\.com|hotjar\.io|static\.hotjar\.com|mixpanel\.com|api-js\.mixpanel\.com|segment\.io|segment\.com|cdn\.segment\.com|api\.segment\.io|amplitude\.com|fullstory\.com|rs\.fullstory\.com|mouseflow\.com|crazyegg\.com|quantserve\.com|scorecardresearch\.com|sb\.scorecardresearch\.com|bat\.bing\.com|c\.bing\.com|browser\.events\.data\.microsoft\.com|vortex\.data\.microsoft\.com|dc\.services\.visualstudio\.com|ads\.linkedin\.com|px\.ads\.linkedin\.com|snap\.licdn\.com|analytics\.tiktok\.com|business-api\.tiktok\.com|analytics\.twitter\.com|ads-twitter\.com|events\.reddit\.com|pixel\.reddit\.com|alb\.reddit\.com|out\.reddit\.com|log\.quora\.com|q\.quora\.com|tr\.snapchat\.com|ct\.pinterest\.com|log\.pinterest\.com|plausible\.io|matomo\.org|matomo\.cloud|umami\.is|posthog\.com|count\.ly|chartbeat\.com|chartbeat\.net|parsely\.com|sentry\.io|ingest\.sentry\.io|datadoghq\.com|browser-intake-datadoghq\.com|nr-data\.net|bam\.nr-data\.net|newrelic\.com|bugsnag\.com|rollbar\.com|dynatrace\.com|appdynamics\.com|raygun\.io|trackjs\.com|heapanalytics\.com|logrocket\.com|lr-ingest\.io|pendo\.io|kissmetrics\.com|woopra\.com|inspectlet\.com|smartlook\.com|luckyorange\.com|contentsquare\.net|intercom\.io|hubspot\.com|hs-analytics\.net|hs-scripts\.com|hsadspixel\.net|marketo\.net|mktoresp\.com|pardot\.com|criteo\.com|criteo\.net|taboola\.com|outbrain\.com|adroll\.com|adsrvr\.org|thetradedesk\.com|rubiconproject\.com|pubmatic\.com|openx\.net|appnexus\.com|adnxs\.com|casalemedia\.com|indexww\.com|omtrdc\.net|2o7\.net|demdex\.net|everesttech\.net|krxd\.net|bluekai\.com|rlcdn\.com|liveramp\.com|tapad\.com|addthis\.com|sharethis\.com|fingerprintjs\.com|fpjs\.io|fpnpmcdn\.net|cloudflareinsights\.com|static\.cloudflareinsights\.com|branch\.io|app\.link|adjust\.com|appsflyer\.com|kochava\.com|singular\.net)$/i;

export const NON_GOOGLE_TRACKER_UA_REGEX =
  /hubspot|marketo|pardot|sentry|datadog|newrelic|hotjar|mixpanel|amplitude|segment|fullstory|clarity|matomo|plausible|chartbeat|parsely|criteo|taboola|outbrain|quantcast|comscore|scorecardresearch|nielsen|brandwatch|meltwater|sprout|hootsuite|buzzsumo|semrush|ahrefs|majestic|mj12bot|moz\.com|domcop|sistrix|serpstat|spyfu|similarweb|builtwith|wappalyzer|whatruns|censys|shodan|zgrab|masscan|nuclei|nessus|openvas|nikto|acunetix|sqlmap|curl\/.*track/i;

export const SOCIAL_RESTRICTED_DOMAIN_REGEX =
  /(^|\.)(reddit\.com|redd\.it|redditmedia\.com|redditstatic\.com|redditinc\.com|quora\.com|qr\.ae|quoracdn\.net|facebook\.com|fb\.com|fb\.me|fbsbx\.com|instagram\.com|cdninstagram\.com|twitter\.com|x\.com|t\.co|twimg\.com|linkedin\.com|lnkd\.in|licdn\.com|tiktok\.com|tiktokcdn\.com|pinterest\.com|pin\.it|pinimg\.com|threads\.net|vk\.com|snapchat\.com|sc-static\.net)$/i;

export const SOCIAL_BOT_UA_REGEX =
  /redditbot|reddit|quora|quorabot|facebookexternalhit|facebot|meta-externalagent|twitterbot|linkedinbot|pinterestbot|slackbot|discordbot|telegrambot|whatsapp|snapchat|tiktokbot/i;

export const ARCHIVE_CRAWLER_IPV4_CIDRS: CidrEntry[] = [
  {
    cidr: '207.241.224.0/20',
    label: 'Internet Archive / Wayback Machine Primary ARIN (AS7941)',
  },
  {
    cidr: '208.70.24.0/21',
    label: 'Internet Archive / Wayback Machine Secondary ARIN (AS7941)',
  },
];

export const ARCHIVE_CRAWLER_IPV6_CIDRS: CidrEntry[] = [
  {
    cidr: '2620:0:9c0::/48',
    label: 'Internet Archive / Wayback Machine IPv6 ARIN (AS7941)',
  },
];

export const ARCHIVE_PROBE_PATH_REGEX =
  /^\/(web\/(\d{4,14}|\*)([a-z_]{2}_)?\/https?:|save\/|__wb\/|_static\/|cdx\/search|timemap\/|timegate\/|memento\/|\.well-known\/memento|savepagenow)/i;

export const ARCHIVE_RESTRICTED_DOMAIN_REGEX =
  /(^|\.)(web\.archive\.org|archive\.org|archive\.is|archive\.today|archive\.ph|archive\.vn|archive\.md|archive\.li|archive\.fo|archive-it\.org|wayback\.archive-it\.org|liveweb\.archive\.org|spn\.archive\.org|cdx\.archive\.org|wayback-api\.archive\.org|web\.petabox\.archive\.org|arquivo\.pt|webarchive\.org\.uk|ukwa\.org\.uk|webarchive\.loc\.gov|webarchive\.nla\.gov\.au|archive\.org\.au|swap\.stanford\.edu|veebiarhiiv\.ee|perma\.cc|ghostarchive\.org|megalodon\.jp|cachedview\.com|cachedpages\.com|timetravel\.mementoweb\.org|mementoweb\.org|webcache\.googleusercontent\.com|cc\.bingj\.com|commoncrawl\.org|index\.commoncrawl\.org|data\.commoncrawl\.org|freezepage\.com|freeze-page\.com|webcitation\.org|webrecorder\.io|conifer\.rhizome\.org|browsertrix\.cloud|12ft\.io|removepaywall\.com|smry\.ai|urlscan\.io|check-host\.net)$/i;

export const PERSONAL_COMM_DOMAIN_REGEX =
  /(^|\.)(whatsapp\.com|wa\.me|whatsapp\.net|telegram\.org|t\.me|telegram\.me|tdesktop\.com|telegra\.ph|telesco\.pe|discord\.com|discord\.gg|discordapp\.com|discordapp\.net|discord\.media|slack\.com|slack-edge\.com|slack-imgs\.com|slackb\.com|signal\.org|signal\.me|signal\.group|messenger\.com|m\.me|teams\.microsoft\.com|teams\.live\.com|skype\.com|sfbassets\.com|chat\.google\.com|meet\.google\.com|hangouts\.google\.com|zoom\.us|zoom\.com|zoomgov\.com|webex\.com|whereby\.com|line\.me|lin\.ee|line-scdn\.net|viber\.com|vb\.me|wechat\.com|weixin\.qq\.com|kakao\.com|kakaocorp\.com|threema\.ch|threema\.id|kik\.com|element\.io|matrix\.org|matrix\.to|irccloud\.com|kiwiirc\.com|libera\.chat|teamspeak\.com|guilded\.gg|rocket\.chat|mattermost\.com|zulip\.com|zulipchat\.com|getsession\.org|mail\.google\.com|inbox\.google\.com|outlook\.live\.com|outlook\.office\.com|outlook\.office365\.com|safelinks\.protection\.outlook\.com|mail\.yahoo\.com|mail\.proton\.me|proton\.me|protonmail\.com|tuta\.com|tutanota\.com|mail\.zoho\.com|gmx\.com|gmx\.net|mail\.ru|fastmail\.com|mailchimp\.com|list-manage\.com|sendgrid\.net|mandrillapp\.com|mailgun\.org)$/i;

export const PERSONAL_COMM_UA_REGEX =
  /\bwhatsapp\b|telegrambot|\btelegram\b|tgweb|tdesktop|discordbot|\bdiscord\/|slackbot|slack-imgproxy|\bslack\/|\bsignal\/|signalbot|\bmessenger\b|fb_iab|fban|fbav|skypeuripreview|\bskype\/|microsoftteams|\bteams\/|msteams|\bviber\b|\bline\/|micromessenger|\bwechat\b|kakaotalk|\bkik\/|\bthreema\b|\belement\/|\bthunderbird\b|\bmicrosoft outlook\b|protonmail|zoomus|\bzoom\/|\bwebex\b/i;

export const PERSONAL_COMM_ANDROID_WEBVIEW_PACKAGES =
  /^(com\.whatsapp(\.w4b)?|org\.telegram\.(messenger|plus|web)|tw\.nekomimi\.nekogram|com\.discord|com\.Slack|com\.facebook\.(orca|mlite|katana)|org\.thoughtcrime\.securesms|com\.microsoft\.teams|com\.skype\.(raider|m2)|com\.viber\.voip|jp\.naver\.line\.android|com\.tencent\.mm|com\.kakao\.talk|ch\.threema\.app|im\.vector\.app|us\.zoom\.videomeetings|com\.google\.android\.gm|com\.microsoft\.office\.outlook|ch\.protonmail\.android)$/i;

export const PERSONAL_COMM_SCHEME_REGEX =
  /^(mailto|tel|sms|smsto|mms|whatsapp|tg|sgnl|signal|discord|slack|skype|viber|line|facetime|facetime-audio|callto|sip|sips|xmpp|irc|ircs|matrix|msteams|zoommtg|weixin):/i;

export type RestrictedUrlCategory =
  | 'wikimedia'
  | 'mediawiki'
  | 'social'
  | 'archive'
  | 'personal-comm';

export interface RestrictedUrlCheckResult {
  restricted: boolean;
  category: RestrictedUrlCategory | null;
}

export function checkRestrictedLinkUrl(rawUrl: string): RestrictedUrlCheckResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) return { restricted: false, category: null };

  if (PERSONAL_COMM_SCHEME_REGEX.test(trimmed)) {
    return { restricted: true, category: 'personal-comm' };
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    const pathAndQuery = `${parsed.pathname}${parsed.search}`;

    if (PERSONAL_COMM_SCHEME_REGEX.test(parsed.protocol)) {
      return { restricted: true, category: 'personal-comm' };
    }
    if (PERSONAL_COMM_DOMAIN_REGEX.test(host)) {
      return { restricted: true, category: 'personal-comm' };
    }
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
    if (ARCHIVE_RESTRICTED_DOMAIN_REGEX.test(host) || ARCHIVE_PROBE_PATH_REGEX.test(parsed.pathname)) {
      return { restricted: true, category: 'archive' };
    }
  } catch {
    if (
      /wa\.me|whatsapp\.com|t\.me|telegram\.org|discord\.gg|discord\.com|signal\.org|messenger\.com|teams\.microsoft\.com|zoom\.us|slack\.com|mail\.google\.com|outlook\.live\.com/i.test(
        trimmed
      )
    ) {
      return { restricted: true, category: 'personal-comm' };
    }
    if (
      /web\.archive\.org|archive\.org|archive\.is|archive\.today|archive\.ph|perma\.cc|ghostarchive\.org|arquivo\.pt|mementoweb\.org|commoncrawl\.org|webcitation\.org|conifer\.rhizome\.org/i.test(
        trimmed
      )
    ) {
      return { restricted: true, category: 'archive' };
    }
    if (
      /reddit\.com|redd\.it|quora\.com|qr\.ae|wikimedia\.org|wikipedia\.org|mediawiki\.org|wmcloud\.org|toolforge\.org/i.test(
        trimmed
      )
    ) {
      return { restricted: true, category: 'social' };
    }
  }

  return { restricted: false, category: null };
}

export function isGoogleServiceHostname(hostname: string): boolean {
  if (!hostname) return false;
  return GOOGLE_SERVICE_DOMAIN_REGEX.test(hostname.trim().toLowerCase());
}

export function isGoogleServiceUserAgent(userAgent: string): boolean {
  if (!userAgent) return false;
  return GOOGLE_SERVICE_UA_REGEX.test(userAgent);
}

export function isNonGoogleTrackerUrl(rawUrl: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase();
    if (isGoogleServiceHostname(host)) {
      return false;
    }
    return NON_GOOGLE_TRACKER_DOMAIN_REGEX.test(host);
  } catch {
    return false;
  }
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

    // 3. Markdown links [label](url) including personal communication URI schemes
    out = out.replace(
      /\[([^\]]+)\]\(((?:https?:\/\/|(?:mailto|tel|sms|smsto|mms|whatsapp|tg|sgnl|signal|discord|slack|skype|viber|line|facetime|facetime-audio|callto|sip|sips|xmpp|irc|ircs|matrix|msteams|zoommtg|weixin):)[^)\s]+)\)/gi,
      (full, _label: string, url: string) => {
        if (checkRestrictedLinkUrl(url).restricted) {
          foundCount += 1;
          return CHRONUS_DENIED_MESSAGE;
        }
        return full;
      }
    );

    // 4. MediaWiki external links [https://url label] or [comm:...]
    out = out.replace(
      /\[((?:https?:\/\/|(?:mailto|tel|sms|smsto|mms|whatsapp|tg|sgnl|signal|discord|slack|skype|viber|line|facetime|facetime-audio|callto|sip|sips|xmpp|irc|ircs|matrix|msteams|zoommtg|weixin):)[^\s\]]+)(?:\s+[^\]]+)?\]/gi,
      (full, url: string) => {
        if (checkRestrictedLinkUrl(url).restricted) {
          foundCount += 1;
          return CHRONUS_DENIED_MESSAGE;
        }
        return full;
      }
    );

    // 5. Bare URLs & personal communication URI schemes
    out = out.replace(
      /(?:https?:\/\/|(?:mailto|whatsapp|tg|sgnl|discord|slack|skype|viber|line|facetime|facetime-audio|callto|sip|sips|xmpp|irc|ircs|matrix|msteams|zoommtg|weixin):|(?:tel|sms|smsto|mms):(?=\+?\d))[^\s<>\]"')`]+/gi,
      (url: string) => {
        if (checkRestrictedLinkUrl(url).restricted) {
          foundCount += 1;
          return CHRONUS_DENIED_MESSAGE;
        }
        return url;
      }
    );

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

export function matchArchiveCrawlerIp(rawIp: string): WikimediaIpCheckResult {
  const cleaned = rawIp.trim().replace(/^\[|\]$/g, '');
  if (!cleaned) {
    return { matched: false, cidr: null, label: null };
  }

  const embeddedV4 = extractEmbeddedIpv4(cleaned);
  const v4Candidate =
    embeddedV4 ?? (parseIpv4ToUint32(cleaned) !== null ? cleaned : null);

  if (v4Candidate) {
    for (const entry of ARCHIVE_CRAWLER_IPV4_CIDRS) {
      if (matchIpv4Cidr(v4Candidate, entry.cidr)) {
        return { matched: true, cidr: entry.cidr, label: entry.label };
      }
    }
    return { matched: false, cidr: null, label: null };
  }

  if (cleaned.includes(':')) {
    for (const entry of ARCHIVE_CRAWLER_IPV6_CIDRS) {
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
