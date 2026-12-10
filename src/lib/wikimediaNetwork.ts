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
  /(^|\.)(wikimedia\.org|wikipedia\.org|wikipedia\.com|wiktionary\.org|wiktionary\.com|wikiquote\.org|wikibooks\.org|wikisource\.org|wikisource\.com|wikinews\.org|wikiversity\.org|wikivoyage\.org|wikidata\.org|wikispecies\.org|wikifunctions\.org|wikimania\.org|mediawiki\.org|mediawiki\.com|wmflabs\.org|wmcloud\.org|toolforge\.org|toolserver\.org|wikimediafoundation\.org|wikimedia-foundation\.org|restbase\.org|wikimediaenterprise\.com|wikiedu\.org|w\.wiki|wikimedia\.(de|fr|org\.uk|ch|at|it|es|br|ca|pl|se|nl|ru))$/i;

export const WIKIMEDIA_UA_REGEX =
  /wikimedia|wikipedia|mediawiki|wikibase|wikifunctions|wikimediaenterprise|wmf-bot|wmf_|wikipediaapp|wikipedia-ios|wikipedia-android|commons-app|wikiedudashboard|internetarchivebot|iabot|toolforge|wmcloud|wmflabs|pywikibot|mwclient|parsoid|restbase|ores|liftwing|quarry|petscan|xtools|huggle|twinkle|autowikibrowser|citoid|cxserver|mathoid|eventstreams|eventintake|eventlogging|intake-analytics|wikimedia-analytics|wikistats|aqs-analytics|statsv|wikiwho|mediatool|thumbor-wikimedia/i;

export const MEDIAWIKI_PROBE_PATH_REGEX =
  /^\/(w\/(api|index|load|rest|thumb|img_auth|opensearch_desc)\.php|api\/rest_v1\/|api\/v1\/events|beacon\/(event|eventlogging|intake|statsv|mediawiki)|evt-1|__mediawiki\/|mw-config\/|wiki\/Special:(Export|RecentChanges|ApiSandbox|AllPages|Metrics|Analytics|Statistics|Version|SiteMatrix|CentralAuth))/i;

export const FANDOM_DOMAIN_REGEX =
  /(^|\.)(fandom\.com|wikia\.com|wikia\.org|wikia-inc\.com|wikia-beacon\.com|wikia\.services|fandom\.services|fandom-dev\.us|fandom-dev\.pl|nocookie\.net|gamepedia\.com|cursecdn\.com)$/i;

export const FANDOM_UA_REGEX =
  /\b(fandom|fandombot|fandom-app|fandom-analytics|fandom-beacon|fandom-services|wikia|wikiabot|wikia-bot|wikia-scraper|wikia-nirvana|cursecrawler|gamepedia)\b/i;

export const WIKIDOT_DOMAIN_REGEX =
  /(^|\.)(wikidot\.com|wikidot\.org|wikidot\.net|wdfiles\.com)$/i;

export const WIKIDOT_UA_REGEX =
  /\b(wikidot|wikidotbot|wikidot-bot|wikidot-crawler|wikidot-feed|wdfiles)\b/i;

export const THIRD_PARTY_WIKI_PROBE_PATH_REGEX =
  /^\/(wikia\.php|__wikia\/|beacon\/wikia|fandom[-_]beacon|wikia[-_]beacon|nirvana\/|ajax-module-connector\.php|quickmodule\.php|default--flow\/|common--(?:javascript|theme|images)\/|local--(?:files|code)\/|__wikidot\/)/i;

export const GOOGLE_SERVICE_DOMAIN_REGEX =
  /(^|\.)(google\.com|google\.[a-z]{2,3}(\.[a-z]{2})?|googleapis\.com|gstatic\.com|googleusercontent\.com|google-analytics\.com|analytics\.google\.com|googletagmanager\.com|googletagservices\.com|googleadservices\.com|googlesyndication\.com|doubleclick\.net|adservice\.google\.com|firebase\.com|firebaseapp\.com|firebaseio\.com|web\.app|youtube\.com|youtu\.be|ytimg\.com|ggpht\.com|g\.co|goo\.gl)$/i;

export const GOOGLE_SERVICE_UA_REGEX =
  /google-extended|apis-google|adsbot-google|mediapartners-google|feedfetcher-google|google-safety|googleproducer|duplexweb-google/i;

export const SEARCH_ENGINE_UA_REGEX =
  /\b(googlebot|google-inspectiontool|storebot-google|googleother|google-cloudvertexbot|bingbot|msnbot|bingpreview|adidxbot|duckduckbot|duckduckgo-favicons-bot|slurp|yahoo!\s*slurp|yandexbot|yandeximages|yandexmobilebot|yandexaccessibilitybot|yandex\w*bot|baiduspider|sogou|exabot|petalbot|qwantify|qwantbot|seznambot|mojeekbot|applebot|kagibot|naverbot|yeti|daumoa|zumbot|coccocbot|360spider|sosospider|youdaobot|sputnikbot|mail\.ru_bot|gigabot|blekkoscout|ecosia|startpage|bravesearch|swisscows|marginalia|stractbot|teoma)\b/i;

export const TRACKER_PROBE_PATH_REGEX =
  /^\/(matomo\.(php|js)|piwik\.(php|js)|__utm\.gif|fbevents\.js|g\/collect|j\/collect|_vercel\/(?:insights|speed-insights)|cdn-cgi\/(?:rum|bm\/cv|trace))/i;

export const DANGEROUS_SCHEME_REGEX =
  /^(javascript|vbscript|data|file|blob|about|filesystem|intent|market|itms-services|ms-msdt|search-ms|shell|cmd|powershell):/i;

export const DARKWEB_SCHEME_REGEX =
  /^(tor|onion|i2p|freenet|hyphanet|zeronet|loki|lokinet|ipfs|ipns|dat|hyper|cabal|ssb|tox):/i;

export const DARKWEB_AND_TOR_DOMAIN_REGEX =
  /(^|\.)(torproject\.org|check\.torproject\.org|tb-manual\.torproject\.org|bridges\.torproject\.org|metrics\.torproject\.org|tails\.net|tails\.boum\.org|whonix\.org|qubes-os\.org|geti2p\.net|i2p2\.de|i2p\.rocks|i2pd\.website|lokinet\.org|oxen\.io|freenetproject\.org|hyphanet\.org|zeronet\.io|zeronet\.dev|ahmia\.fi|torchsearch\.org|dark\.fail|tor\.taxi|taxi\.fail|tortaxi\.org|daunt\.link|dread\.fail|hiddenwiki\.org|thehiddenwiki\.org|onion\.live|tor2web\.org|tor2web\.fi|tor2web\.xyz|tor2web\.io|tor2web\.su|tor2web\.sh|tor2web\.cc|tor2web\.blutmagie\.de|onion\.ws|onion\.ly|onion\.pet|onion\.cab|onion\.direct|onion\.link|onion\.to|onion\.city|onion\.top|onion\.sh|onion\.nu|onion\.in\.net|onion\.foundation|onion\.dog|onion\.cafe|darkweb\.link|tor\.link|mullvad\.net)$|\.(onion|i2p|b32\.i2p|loki|lokinet|bit|freenet|gnunet|ygg|zite|zeronet|clos|anon|tor|exit|relay|darknet|darkweb)$/i;

export const TOR_AND_ANONYMIZER_UA_REGEX =
  /\b(torbrowser|tor-browser|tor\s+browser|onionbrowser|orbot|orfox|torsocks|torify|tor-client|arti|txsocksx|i2p|i2pd|kovri|freenet|hyphanet|zeronet|lokinet|tails|whonix|mullvad\s*browser|snowflake-proxy|obfs4|shadowsocks|v2ray|xray-core|psiphon|ultrasurf|lantern|freegate|anonbrowser)\b|\btor\/\d/i;

export const DARKWEB_PROBE_PATH_REGEX =
  /^\/(tor\/(?:status-vote|server|micro|keys|bytes)|onion-location|\.well-known\/(?:tor|onion|i2p|lokinet|darkweb)|hidden-service|hs_ed25519|i2p\/|zeronet\/|freenet\/|lokinet\/)/i;

export const TOR_NETWORK_IPV4_CIDRS: CidrEntry[] = [
  { cidr: '128.31.0.34/32', label: 'Tor Directory Authority (moria1)' },
  { cidr: '86.59.21.38/32', label: 'Tor Directory Authority (tor26)' },
  { cidr: '194.109.206.212/32', label: 'Tor Directory Authority (dizum)' },
  { cidr: '131.188.40.189/32', label: 'Tor Directory Authority (gabelmoo)' },
  { cidr: '193.23.244.244/32', label: 'Tor Directory Authority (dannenberg)' },
  { cidr: '171.25.193.0/24', label: 'Tor Exit & Directory Infrastructure (DFRI / AS198093)' },
  { cidr: '154.35.175.225/32', label: 'Tor Directory Authority (faravahar)' },
  { cidr: '199.58.81.140/32', label: 'Tor Directory Authority (longclaw)' },
  { cidr: '204.13.164.118/32', label: 'Tor Directory Authority (bastet)' },
  { cidr: '45.66.33.45/32', label: 'Tor Bridge Authority (Serge)' },
  { cidr: '116.202.120.165/32', label: 'Tor Project Infrastructure Host' },
  { cidr: '116.202.120.166/32', label: 'Tor Project Infrastructure Host' },
  { cidr: '204.8.96.0/24', label: 'The Tor Project, Inc. (AS204843)' },
  { cidr: '185.220.100.0/22', label: 'Zwiebelfreunde / Torservers Tor Exits (AS205100)' },
  { cidr: '185.100.84.0/22', label: 'Nos Oignons / Tor Exit Network' },
  { cidr: '199.249.230.0/24', label: 'Emerald Onion Tor Exits (AS396507)' },
  { cidr: '192.42.116.0/22', label: 'Applied Privacy Tor Exits (AS210731)' },
  { cidr: '109.70.100.0/24', label: 'Foundation for Applied Privacy Tor Exits' },
  { cidr: '185.129.62.0/24', label: 'Quintex Tor Exit Infrastructure' },
  { cidr: '198.96.155.0/24', label: 'University of Waterloo CS Tor Exit Block' },
];

export const TOR_NETWORK_IPV6_CIDRS: CidrEntry[] = [
  { cidr: '2a0b:f4c0::/29', label: 'Applied Privacy & European Tor Exits IPv6' },
  { cidr: '2001:67c:289c::/48', label: 'DFRI Tor Exits IPv6 (AS198093)' },
  { cidr: '2620:7:6001::/48', label: 'Emerald Onion Tor Exits IPv6 (AS396507)' },
  { cidr: '2620:13:4000::/48', label: 'The Tor Project IPv6' },
];

export const MALICIOUS_OR_DANGEROUS_DOMAIN_REGEX =
  /(^|\.)(grabify\.link|iplogger\.org|iplogger\.com|iplogger\.ru|2no\.co|yip\.su|blasze\.com|blasze\.tk|ps3cfw\.com|ezstat\.ru|bmwforum\.co|yo\.gy|lovebird\.guru|trulove\.guru|dateing\.club|otherhalf\.life|shrekis\.life|headshot\.media|gaming-at-my\.best|progaming\.monster|yourmy\.monster|screenshare\.host|imageshare\.best|screenshot\.best|gamingfun\.me|catsnthing\.com|curiouscat\.club|joinmy\.site|fortnitechat\.site|fortnight\.space|stopify\.co|leancoding\.co|spottyfly\.com|canarytokens\.com|oastify\.com|oast\.pro|oast\.live|oast\.site|oast\.online|oast\.fun|oast\.me|interact\.sh|interactsh\.com|burpcollaborator\.net|dnslog\.cn|ceye\.io|requestbin\.net|webhook\.site|beeceptor\.com|pipedream\.net|ngrok-free\.app|ngrok\.io|trycloudflare\.com|localtunnel\.me|serveo\.net|tor2web\.org|tor2web\.fi|tor2web\.xyz|tor2web\.io|onion\.ws|onion\.ly|onion\.pet|onion\.cab|onion\.direct|onion\.link|onion\.to)$|\.(onion|i2p|bit)$/i;

export const MALICIOUS_SCANNER_UA_REGEX =
  /\b(zgrab|masscan|nuclei|nessus|openvas|nikto|acunetix|sqlmap|nmap|dirbuster|gobuster|ffuf|feroxbuster|wpscan|joomscan|skipfish|wapiti|arachni|vega|xsstrike|commix|hydra|medusa|metasploit|cobaltstrike|havoc|sliver|burpsuite|owasp|zap|httpx|subfinder|amass|shodan|censys|censysinspect|binaryedge|zoomeye|fofa|leakix|criminalip|driftnet|projectdiscovery|libwww-perl)\b/i;

export const MALICIOUS_PROBE_PATH_REGEX =
  /^\/(\.env(?:\.|$)|\.git(?:\/|$)|\.svn(?:\/|$)|\.hg(?:\/|$)|\.bzr(?:\/|$)|\.ds_store|\.htaccess|\.htpasswd|\.aws\/|\.ssh\/|\.docker(?:\/|$)|wp-login\.php|wp-admin(?:\/|$)|wp-content\/|wp-includes\/|xmlrpc\.php|phpmyadmin(?:\/|$)|pma(?:\/|$)|adminer\.php|phpinfo\.php|cgi-bin\/|actuator(?:\/|$)|server-status|server-info|boaform\/|hnap1|solr\/admin|vendor\/phpunit|eval-stdin\.php|console\/login\.action|autodiscover\/|remote\/fgt_lang|dana-na\/|owa\/auth\/)/i;

export const DANGEROUS_URL_PAYLOAD_REGEX =
  /((?:\.\.|%2e%2e)(?:[\/\\]|%2f|%5c)|%00|\\x00|<script\b|%3cscript|javascript:|vbscript:|data:text\/html|\bon(?:error|load|mouseover|focus)\s*=)/i;

export function isSuspiciousRawIpOrObfuscatedHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase();
  if (!host) return false;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return true;
  if (/^(0x[0-9a-f]+|\d{7,12})$/i.test(host)) return true;
  if (host.startsWith('[') && host.endsWith(']')) return true;
  if (/(^|\.)xn--/i.test(host)) return true;
  if (/[^\x20-\x7e]/.test(host)) return true;
  return false;
}

export const NON_GOOGLE_TRACKER_DOMAIN_REGEX =
  /(^|\.)(connect\.facebook\.net|facebook\.net|pixel\.facebook\.com|an\.facebook\.com|mc\.yandex\.ru|mc\.yandex\.com|metrika\.yandex\.ru|clarity\.ms|hotjar\.com|hotjar\.io|static\.hotjar\.com|mixpanel\.com|api-js\.mixpanel\.com|cdn\.mxpnl\.com|segment\.io|segment\.com|cdn\.segment\.com|api\.segment\.io|amplitude\.com|api2\.amplitude\.com|cdn\.amplitude\.com|fullstory\.com|rs\.fullstory\.com|mouseflow\.com|crazyegg\.com|quantserve\.com|quantcast\.com|scorecardresearch\.com|sb\.scorecardresearch\.com|comscore\.com|bat\.bing\.com|c\.bing\.com|browser\.events\.data\.microsoft\.com|vortex\.data\.microsoft\.com|dc\.services\.visualstudio\.com|ads\.linkedin\.com|px\.ads\.linkedin\.com|snap\.licdn\.com|analytics\.tiktok\.com|business-api\.tiktok\.com|analytics\.twitter\.com|ads-twitter\.com|events\.reddit\.com|pixel\.reddit\.com|alb\.reddit\.com|out\.reddit\.com|log\.quora\.com|q\.quora\.com|tr\.snapchat\.com|ct\.pinterest\.com|log\.pinterest\.com|plausible\.io|usefathom\.com|cdn\.usefathom\.com|simpleanalytics\.com|queue\.simpleanalyticscdn\.com|splitbee\.io|pirsch\.io|goatcounter\.com|matomo\.org|matomo\.cloud|piwik\.org|piwik\.pro|umami\.is|cloud\.umami\.is|posthog\.com|app\.posthog\.com|us\.i\.posthog\.com|eu\.i\.posthog\.com|count\.ly|stats\.wp\.com|pixel\.wp\.com|chartbeat\.com|chartbeat\.net|parsely\.com|sentry\.io|ingest\.sentry\.io|datadoghq\.com|browser-intake-datadoghq\.com|nr-data\.net|bam\.nr-data\.net|bam-cell\.nr-data\.net|js-agent\.newrelic\.com|newrelic\.com|bugsnag\.com|sessions\.bugsnag\.com|notify\.bugsnag\.com|rollbar\.com|loggly\.com|honeycomb\.io|speedcurve\.com|lux\.speedcurve\.com|rum-static\.pingdom\.net|dynatrace\.com|js-cdn\.dynatrace\.com|appdynamics\.com|raygun\.io|trackjs\.com|heapanalytics\.com|logrocket\.com|lr-ingest\.io|pendo\.io|kissmetrics\.com|woopra\.com|inspectlet\.com|smartlook\.com|luckyorange\.com|contentsquare\.net|intercom\.io|hubspot\.com|hs-analytics\.net|hs-scripts\.com|hsadspixel\.net|marketo\.net|mktoresp\.com|pardot\.com|klaviyo\.com|static\.klaviyo\.com|a\.klaviyo\.com|braze\.com|onesignal\.com|cdn\.onesignal\.com|customer\.io|track\.customer\.io|iterable\.com|getdrip\.com|trackcmp\.net|js\.driftt\.com|optimizely\.com|cdn\.optimizely\.com|dev\.visualwebsiteoptimizer\.com|abtasty\.com|kameleoon\.com|events\.launchdarkly\.com|criteo\.com|criteo\.net|taboola\.com|outbrain\.com|adroll\.com|perfectaudience\.com|revcontent\.com|mgid\.com|zemanta\.com|mediavine\.com|adthrive\.com|raptive\.com|ezoic\.net|mediamath\.com|mathtag\.com|teads\.tv|smartadserver\.com|equativ\.com|spotxchange\.com|spotx\.tv|innovid\.com|serving-sys\.com|flashtalking\.com|adsrvr\.org|thetradedesk\.com|rubiconproject\.com|pubmatic\.com|openx\.net|appnexus\.com|adnxs\.com|casalemedia\.com|indexww\.com|sharethrough\.com|triplelift\.com|33across\.com|sovrn\.com|lijit\.com|bidswitch\.net|smaato\.net|inmobi\.com|applovin\.com|unityads\.unity3d\.com|vungle\.com|chartboost\.com|ironsrc\.com|tapjoy\.com|flurry\.com|omtrdc\.net|2o7\.net|demdex\.net|everesttech\.net|krxd\.net|bluekai\.com|bkrtx\.com|exelator\.com|agkn\.com|eyeota\.net|lotame\.com|crwdcntrl\.net|rlcdn\.com|liveramp\.com|pippio\.com|tapad\.com|addthis\.com|sharethis\.com|doubleverify\.com|moatads\.com|adsafeprotected\.com|integralads\.com|wunderkind\.co|bounceexchange\.com|blueconic\.net|tags\.tiqcdn\.com|tealiumiq\.com|ensighten\.com|commandersact\.com|tagcommander\.com|adform\.net|fingerprint\.com|fingerprintjs\.com|fpjs\.io|fpnpmcdn\.net|h\.online-metrix\.net|threatmetrix\.com|iovation\.com|ipinfo\.io|ipapi\.co|ip-api\.com|cloudflareinsights\.com|static\.cloudflareinsights\.com|branch\.io|app\.link|adjust\.com|appsflyer\.com|kochava\.com|singular\.net|skimlinks\.com|skimresources\.com|viglink\.com|awin1\.com|shareasale\.com|linksynergy\.com|partnerize\.com)$/i;

export const NON_GOOGLE_TRACKER_UA_REGEX =
  /hubspot|marketo|pardot|klaviyo|braze|sentry|datadog|newrelic|dynatrace|bugsnag|rollbar|hotjar|mixpanel|amplitude|segment|fullstory|clarity|matomo|piwik|plausible|fathom|umami|posthog|chartbeat|parsely|criteo|taboola|outbrain|quantcast|comscore|scorecardresearch|doubleverify|moat|integralads|nielsen|brandwatch|meltwater|sprout|hootsuite|buzzsumo|semrush|ahrefs|majestic|mj12bot|moz\.com|domcop|sistrix|serpstat|spyfu|similarweb|builtwith|wappalyzer|whatruns|censys|shodan|zgrab|masscan|nuclei|nessus|openvas|nikto|acunetix|sqlmap|curl\/.*track/i;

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

export const ARCHIVE_UA_REGEX =
  /ia_archiver|archive\.org_bot|archive-org|internetarchive|wayback|wayback machine live record|heritrix|archive-it|savepagenow|spn2|memento|pywb|browsertrix|brozzler|webrecorder|conifer|replayweb|warcprox|special_archiver|archive_bot|warc|arquivo\.pt|perma\.cc|ghostarchive|webcitation|megalodon/i;

export const ARCHIVE_PROBE_PATH_REGEX =
  /^\/(web\/(\d{4,14}|\*)([a-z_]{2}_)?\/https?:|web\/(?:timemap|calendarcaptures)|save\/|spn2?\/|__wb\/|_static\/|cdx\/(?:search|api)|timemap\/|timegate\/|memento\/|\.well-known\/memento|savepagenow|wayback\/|replay\/|coll\/)/i;

export const ARCHIVE_RESTRICTED_DOMAIN_REGEX =
  /(^|\.)(web\.archive\.org|archive\.org|archive\.is|archive\.today|archive\.ph|archive\.vn|archive\.md|archive\.li|archive\.fo|archive-it\.org|wayback\.archive-it\.org|partner\.archive-it\.org|liveweb\.archive\.org|spn\.archive\.org|cdx\.archive\.org|wayback-api\.archive\.org|web\.petabox\.archive\.org|waybackmachine\.org|replayweb\.page|wayback\.vefsafn\.is|wayback\.bibalex\.org|web\.archive\.bibalex\.org|arquivo\.pt|webarchive\.org\.uk|webarchive\.nationalarchives\.gov\.uk|webarchive\.proni\.gov\.uk|ukwa\.org\.uk|webarchive\.loc\.gov|webarchive\.nla\.gov\.au|archive\.org\.au|swap\.stanford\.edu|veebiarhiiv\.ee|perma\.cc|ghostarchive\.org|megalodon\.jp|cachedview\.com|cachedpages\.com|timetravel\.mementoweb\.org|mementoweb\.org|webcache\.googleusercontent\.com|cc\.bingj\.com|commoncrawl\.org|index\.commoncrawl\.org|data\.commoncrawl\.org|freezepage\.com|freeze-page\.com|webcitation\.org|webrecorder\.io|conifer\.rhizome\.org|browsertrix\.cloud|12ft\.io|removepaywall\.com|smry\.ai|urlscan\.io|check-host\.net)$/i;

export const ARCHIVE_QUERY_PROBE_REGEX =
  /(?:^|[?&](?:url|uri|target|src|archive|wb|wb_url|next|redirect)=)[^&]*(?:web\.archive\.org|archive\.org\/web|archive-it\.org|archive\.today|archive\.is|archive\.ph|perma\.cc|ghostarchive\.org|mementoweb\.org|replayweb\.page)|(?:^|[?&])(?:__wb_method|wb_replay|wb_playback|timemap|timegate)=/i;

export function isArchiveQueryOrPath(rawUrlOrPath: string): boolean {
  if (!rawUrlOrPath) return false;
  let decoded = rawUrlOrPath;
  try {
    decoded = decodeURIComponent(rawUrlOrPath);
  } catch {
    // Use raw value if malformed URI sequences appear
  }
  return (
    ARCHIVE_PROBE_PATH_REGEX.test(rawUrlOrPath) ||
    ARCHIVE_PROBE_PATH_REGEX.test(decoded) ||
    ARCHIVE_QUERY_PROBE_REGEX.test(rawUrlOrPath) ||
    ARCHIVE_QUERY_PROBE_REGEX.test(decoded)
  );
}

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
  | 'fandom'
  | 'wikidot'
  | 'darkweb'
  | 'malicious'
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

  if (DARKWEB_SCHEME_REGEX.test(trimmed)) {
    return { restricted: true, category: 'darkweb' };
  }

  if (
    DANGEROUS_SCHEME_REGEX.test(trimmed) ||
    DANGEROUS_URL_PAYLOAD_REGEX.test(trimmed)
  ) {
    return { restricted: true, category: 'malicious' };
  }

  if (PERSONAL_COMM_SCHEME_REGEX.test(trimmed)) {
    return { restricted: true, category: 'personal-comm' };
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    const pathAndQuery = `${parsed.pathname}${parsed.search}`;

    if (
      DARKWEB_SCHEME_REGEX.test(parsed.protocol) ||
      DARKWEB_AND_TOR_DOMAIN_REGEX.test(host) ||
      DARKWEB_PROBE_PATH_REGEX.test(parsed.pathname)
    ) {
      return { restricted: true, category: 'darkweb' };
    }

    if (
      parsed.username ||
      parsed.password ||
      DANGEROUS_SCHEME_REGEX.test(parsed.protocol) ||
      MALICIOUS_OR_DANGEROUS_DOMAIN_REGEX.test(host) ||
      isSuspiciousRawIpOrObfuscatedHost(host) ||
      MALICIOUS_PROBE_PATH_REGEX.test(parsed.pathname) ||
      DANGEROUS_URL_PAYLOAD_REGEX.test(pathAndQuery)
    ) {
      return { restricted: true, category: 'malicious' };
    }
    if (PERSONAL_COMM_SCHEME_REGEX.test(parsed.protocol)) {
      return { restricted: true, category: 'personal-comm' };
    }
    if (PERSONAL_COMM_DOMAIN_REGEX.test(host)) {
      return { restricted: true, category: 'personal-comm' };
    }
    if (WIKIMEDIA_DOMAIN_REGEX.test(host)) {
      if (host.includes('mediawiki.org') || host.includes('mediawiki.com')) {
        return { restricted: true, category: 'mediawiki' };
      }
      return { restricted: true, category: 'wikimedia' };
    }
    if (MEDIAWIKI_PROBE_PATH_REGEX.test(parsed.pathname) || /\/w\/api\.php/i.test(pathAndQuery)) {
      return { restricted: true, category: 'mediawiki' };
    }
    if (FANDOM_DOMAIN_REGEX.test(host) || /^\/(wikia\.php|__wikia\/|fandom[-_]beacon|wikia[-_]beacon|nirvana\/)/i.test(parsed.pathname)) {
      return { restricted: true, category: 'fandom' };
    }
    if (WIKIDOT_DOMAIN_REGEX.test(host) || /^\/(ajax-module-connector\.php|quickmodule\.php|default--flow\/|__wikidot\/)/i.test(parsed.pathname)) {
      return { restricted: true, category: 'wikidot' };
    }
    if (SOCIAL_RESTRICTED_DOMAIN_REGEX.test(host)) {
      return { restricted: true, category: 'social' };
    }
    if (
      ARCHIVE_RESTRICTED_DOMAIN_REGEX.test(host) ||
      isArchiveQueryOrPath(pathAndQuery)
    ) {
      return { restricted: true, category: 'archive' };
    }
    for (const val of parsed.searchParams.values()) {
      if (
        DARKWEB_SCHEME_REGEX.test(val.trim()) ||
        DARKWEB_AND_TOR_DOMAIN_REGEX.test(val.trim()) ||
        /\.(onion|i2p|loki|lokinet|bit|freenet|zeronet)\b|tor2web|torproject\.org|ahmia\.fi/i.test(
          val
        )
      ) {
        return { restricted: true, category: 'darkweb' };
      }
      if (
        DANGEROUS_SCHEME_REGEX.test(val.trim()) ||
        DANGEROUS_URL_PAYLOAD_REGEX.test(val) ||
        MALICIOUS_OR_DANGEROUS_DOMAIN_REGEX.test(val.trim())
      ) {
        return { restricted: true, category: 'malicious' };
      }
      if (
        /web\.archive\.org|archive\.org\/web|archive-it\.org|archive\.today|archive\.is|archive\.ph|perma\.cc|ghostarchive\.org|mementoweb\.org|replayweb\.page/i.test(
          val
        )
      ) {
        return { restricted: true, category: 'archive' };
      }
    }
  } catch {
    if (
      /\.(onion|i2p|loki|lokinet|bit|freenet|gnunet|ygg|zeronet)\b|tor2web|torproject\.org|geti2p\.net|ahmia\.fi|dark\.fail|tor\.taxi|daunt\.link/i.test(
        trimmed
      )
    ) {
      return { restricted: true, category: 'darkweb' };
    }
    if (
      /grabify\.link|iplogger\.|canarytokens\.com|oastify\.com|interact\.sh|burpcollaborator\.net|dnslog\.cn|ceye\.io/i.test(
        trimmed
      )
    ) {
      return { restricted: true, category: 'malicious' };
    }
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
      /fandom\.com|wikia\.com|wikia\.org|nocookie\.net|gamepedia\.com|cursecdn\.com/i.test(
        trimmed
      )
    ) {
      return { restricted: true, category: 'fandom' };
    }
    if (/wikidot\.com|wikidot\.org|wikidot\.net|wdfiles\.com/i.test(trimmed)) {
      return { restricted: true, category: 'wikidot' };
    }
    if (
      /reddit\.com|redd\.it|quora\.com|qr\.ae|wikimedia\.org|wikipedia\.org|wikipedia\.com|mediawiki\.org|wmcloud\.org|toolforge\.org/i.test(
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

export function matchTorOrDarkwebIp(rawIp: string): WikimediaIpCheckResult {
  const cleaned = rawIp.trim().replace(/^\[|\]$/g, '');
  if (!cleaned) {
    return { matched: false, cidr: null, label: null };
  }

  const embeddedV4 = extractEmbeddedIpv4(cleaned);
  const v4Candidate =
    embeddedV4 ?? (parseIpv4ToUint32(cleaned) !== null ? cleaned : null);

  if (v4Candidate) {
    for (const entry of TOR_NETWORK_IPV4_CIDRS) {
      if (matchIpv4Cidr(v4Candidate, entry.cidr)) {
        return { matched: true, cidr: entry.cidr, label: entry.label };
      }
    }
    return { matched: false, cidr: null, label: null };
  }

  if (cleaned.includes(':')) {
    for (const entry of TOR_NETWORK_IPV6_CIDRS) {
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
