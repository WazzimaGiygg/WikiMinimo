import {
  checkRestrictedLinkUrl,
  CHRONUS_DENIED_MESSAGE,
  sanitizeRestrictedLinksInText,
} from './wikimediaNetwork.ts';
import { buildWikiPageSlug, slugifyWikiTitle } from './wikiParser.ts';

const IMPORT_TITLE_MAX = 160;
const IMPORT_CONTENT_MAX = 50000;

const LANGUAGE_DISPLAY_NAMES: Record<string, string> = {
  PT: 'Português (PT)',
  EN: 'English (EN)',
  ES: 'Español (ES)',
  FR: 'Français (FR)',
  DE: 'Deutsch (DE)',
  IT: 'Italiano (IT)',
};

export function formatImportLanguageLabel(language?: string): string {
  const code = (language || 'EN').trim().toUpperCase() || 'EN';
  return LANGUAGE_DISPLAY_NAMES[code] ?? code;
}

export type EnImportProvider =
  | 'crossref'
  | 'devto'
  | 'hn'
  | 'arxiv'
  | 'encyclopedia';

export interface EnArticleSource {
  label: string;
  url: string;
}

export interface PopularEnArticleCandidate {
  id: string;
  provider: EnImportProvider;
  title: string;
  summary: string;
  author: string;
  publisher: string;
  publishedAt: string;
  popularityLabel: string;
  popularityScore: number;
  url: string;
  devtoId?: number;
  sources: EnArticleSource[];
  categories: string[];
  readyWikiContent?: string;
}

export interface ImportedEnArticlePayload {
  title: string;
  summary: string;
  author: string;
  publisher: string;
  publishedAt: string;
  url: string;
  wikiContent: string;
  sources: EnArticleSource[];
  categories: string[];
}

export function isWikipediaOrBlockedImportUrl(rawUrl: string): {
  blocked: boolean;
  message: string | null;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { blocked: false, message: null };
  }

  const check = checkRestrictedLinkUrl(trimmed);
  if (check.restricted) {
    return {
      blocked: true,
      message: `${CHRONUS_DENIED_MESSAGE} Darkweb, Tor/.onion/.i2p, malicious or dangerous URLs, Wikipedia, Wikimedia, MediaWiki, Fandom, Wikidot, social networks, web archives, and personal communication links cannot be imported.`,
    };
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (
      host.includes('wikipedia') ||
      host.includes('wikimedia') ||
      host.includes('mediawiki') ||
      host.includes('wikidata') ||
      host.includes('wiktionary') ||
      host.includes('wikiquote') ||
      host.includes('wikibooks') ||
      host.includes('wikisource') ||
      host.includes('wikinews') ||
      host.includes('wikiversity') ||
      host.includes('wikivoyage') ||
      host.includes('fandom') ||
      host.includes('wikia') ||
      host.includes('nocookie.net') ||
      host.includes('gamepedia') ||
      host.includes('wikidot') ||
      host.includes('wdfiles')
    ) {
      return {
        blocked: true,
        message: `${CHRONUS_DENIED_MESSAGE} Wikipedia, Wikimedia, Fandom, and Wikidot sources are strictly excluded.`,
      };
    }
  } catch {
    if (
      /wikipedia|wikimedia|mediawiki|fandom|wikia|nocookie\.net|gamepedia|wikidot|wdfiles|\.(onion|i2p|loki|lokinet|bit|freenet|zeronet)\b|tor2web|torproject\.org/i.test(
        trimmed
      )
    ) {
      return {
        blocked: true,
        message: `${CHRONUS_DENIED_MESSAGE} Darkweb, Tor, Wikipedia, Wikimedia, Fandom, and Wikidot sources are strictly excluded.`,
      };
    }
  }

  return { blocked: false, message: null };
}

export function filterSafeSources(
  sources: EnArticleSource[]
): EnArticleSource[] {
  const seen = new Set<string>();
  const safe: EnArticleSource[] = [];

  for (const src of sources) {
    const url = src.url.trim();
    if (!url) continue;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') continue;
    } catch {
      continue;
    }
    if (isWikipediaOrBlockedImportUrl(url).blocked) continue;
    const key = url.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    safe.push({
      label: (src.label || url).replace(/[\[\]]/g, '').trim() || url,
      url,
    });
  }

  return safe;
}

function normalizeCategoryTag(raw: string): string {
  return raw
    .replace(/[\[\]|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildWikiMarkdownFromImportedArticle(params: {
  title: string;
  leadSummary?: string;
  bodySectionsText: string;
  author?: string;
  publisher?: string;
  publishedAt?: string;
  primaryUrl: string;
  sources: EnArticleSource[];
  categories: string[];
  language?: string;
}): string {
  const targetLang = (params.language || 'EN').trim().toUpperCase() || 'EN';
  const safeTitle = params.title.trim().slice(0, IMPORT_TITLE_MAX);
  const safeLead = params.leadSummary
    ? sanitizeRestrictedLinksInText(params.leadSummary).sanitized.trim()
    : '';
  const safeBody = sanitizeRestrictedLinksInText(
    params.bodySectionsText
  ).sanitized.trim();

  const safeSources = filterSafeSources([
    {
      label: params.publisher
        ? `${params.publisher} — Original Article`
        : 'Original Article',
      url: params.primaryUrl,
    },
    ...params.sources,
  ]);

  const rawCategories = [
    'English Articles',
    'Imported Articles',
    ...params.categories,
  ];
  const uniqueCategories: string[] = [];
  const seenCatSlugs = new Set<string>();
  for (const c of rawCategories) {
    const clean = normalizeCategoryTag(c);
    if (!clean) continue;
    const catSlug = slugifyWikiTitle(clean);
    if (!seenCatSlugs.has(catSlug)) {
      seenCatSlugs.add(catSlug);
      uniqueCategories.push(clean);
    }
  }

  const lines: string[] = [];

  if (safeLead && !safeBody.startsWith(safeLead.slice(0, 60))) {
    lines.push(safeLead);
    lines.push('');
  }

  if (safeBody) {
    lines.push(safeBody);
    lines.push('');
  } else {
    lines.push(
      `**${safeTitle}** is a reference article imported into MinimoWiki from non-Wikipedia public sources.`
    );
    lines.push('');
  }

  lines.push('== Publication Metadata ==');
  lines.push(`* **Original title:** ${safeTitle}`);
  if (params.author) {
    lines.push(`* **Author(s):** ${params.author.trim()}`);
  }
  if (params.publisher) {
    lines.push(`* **Publisher / Source:** ${params.publisher.trim()}`);
  }
  if (params.publishedAt) {
    lines.push(`* **Published / Updated:** ${params.publishedAt.trim()}`);
  }
  lines.push(`* **Language:** ${formatImportLanguageLabel(targetLang)}`);
  lines.push('');

  lines.push('== Sources and References ==');
  if (safeSources.length > 0) {
    safeSources.forEach((src, index) => {
      lines.push(`${index + 1}. [${src.url} ${src.label}]`);
    });
  } else {
    lines.push('1. No external references extracted.');
  }
  lines.push('');

  for (const cat of uniqueCategories.slice(0, 8)) {
    lines.push(`[[Categoria:${cat}]]`);
  }

  const combined = lines.join('\n').trim();
  if (combined.length <= IMPORT_CONTENT_MAX) {
    return combined;
  }

  // Preserve metadata, sources, and categories if the body is very long
  const footerStart = combined.indexOf('== Publication Metadata ==');
  if (footerStart > 0) {
    const footer = combined.slice(footerStart);
    const maxBodyLen = Math.max(
      1000,
      IMPORT_CONTENT_MAX - footer.length - 80
    );
    const truncatedBody = combined.slice(0, maxBodyLen).trimEnd();
    return `${truncatedBody}\n\n[... Article truncated to fit database size limit ...]\n\n${footer}`.slice(
      0,
      IMPORT_CONTENT_MAX
    );
  }

  return combined.slice(0, IMPORT_CONTENT_MAX);
}

export function rewriteWikiMarkdownLanguage(
  markdown: string,
  language: string
): string {
  const label = formatImportLanguageLabel(language);
  const replacement = `* **Language:** ${label}`;
  if (/^\*\s+\*\*Language:\*\*.*$/im.test(markdown)) {
    return markdown.replace(/^\*\s+\*\*Language:\*\*.*$/im, replacement);
  }
  return markdown;
}

export function getExpectedWikiSlug(title: string, language = 'EN'): string {
  return buildWikiPageSlug(title, language.trim().toUpperCase() || 'EN');
}

export function getExpectedEnSlug(title: string): string {
  return getExpectedWikiSlug(title, 'EN');
}

interface CuratedArticleSeed {
  id: string;
  title: string;
  summary: string;
  author: string;
  publisher: string;
  publishedAt: string;
  popularityLabel: string;
  popularityScore: number;
  url: string;
  categories: string[];
  sources: EnArticleSource[];
  bodySections: string;
}

const CURATED_SEEDS: CuratedArticleSeed[] = [
  {
    id: 'curated-history-of-the-internet',
    title: 'History of the Internet',
    summary:
      'Origins, packet switching, ARPANET, TCP/IP standardization, and the invention of the World Wide Web at CERN.',
    author: 'Barry M. Leiner, Vinton G. Cerf, David D. Clark et al.',
    publisher: 'Internet Society & CERN',
    publishedAt: 'Reference Edition',
    popularityLabel: 'Top Reference · Internet History',
    popularityScore: 99000,
    url: 'https://www.internetsociety.org/internet/history-internet/brief-history-internet/',
    categories: ['History', 'Computing', 'Internet', 'Technology'],
    sources: [
      {
        label: 'Internet Society — Brief History of the Internet',
        url: 'https://www.internetsociety.org/internet/history-internet/brief-history-internet/',
      },
      {
        label: 'CERN — The Birth of the Web',
        url: 'https://home.cern/science/computing/birth-web',
      },
      {
        label: 'W3C — Facts About W3C and Web Standards',
        url: 'https://www.w3.org/History.html',
      },
      {
        label: 'Computer History Museum — Internet History Timeline',
        url: 'https://www.computerhistory.org/internethistory/',
      },
    ],
    bodySections: `The **History of the Internet** spans research into packet-switched networking in the 1960s, the interconnection of heterogeneous academic networks via TCP/IP in the 1980s, and the global expansion sparked by the World Wide Web in the 1990s.

== Early Foundations and ARPANET ==
In the early 1960s, Leonard Kleinrock at MIT, Paul Baran at the RAND Corporation, and Donald Davies at the UK National Physical Laboratory independently developed **packet switching**, breaking data into discrete blocks routed dynamically across shared links.

* **1969:** The U.S. Advanced Research Projects Agency launched **ARPANET**, linking host computers at UCLA, Stanford Research Institute, UC Santa Barbara, and the University of Utah.
* **1971:** Ray Tomlinson implemented networked electronic mail on ARPANET, introducing the \`@\` separator between user and host.
* **1974:** Vinton Cerf and Bob Kahn published the foundational specification for the **Transmission Control Protocol (TCP)**, later split into TCP and IP to separate reliable transport from internetwork packet forwarding.

== Standardization of TCP/IP and NSFNET ==
On **January 1, 1983** ("Flag Day"), ARPANET transitioned its core host protocol from NCP to **TCP/IP**, establishing an open architecture capable of interconnecting independent local networks.

In 1986, the U.S. National Science Foundation deployed **NSFNET**, connecting regional university supercomputing centers at progressively higher backbone speeds. Alongside the **Domain Name System (DNS)** introduced by Paul Mockapetris, these standards enabled scalable global naming and routing.

== Birth of the World Wide Web ==
In 1989, British computer scientist **Tim Berners-Lee** at **CERN** proposed a distributed hypertext information system for high-energy physics researchers. By 1990–1991, he had created the core triad of the **World Wide Web**:

* **URI / URL:** Uniform addresses for locating network resources.
* **HTTP:** The stateless application protocol for retrieving hypertext documents.
* **HTML:** A lightweight markup language linking documents across servers.

In April 1993, CERN placed World Wide Web software in the public domain, and the release of graphical browsers such as Mosaic rapidly accelerated commercial and public adoption worldwide.

== Global Expansion and Modern Architecture ==
During the late 1990s and 2000s, broadband fiber-optic backbones, Wi-Fi wireless networking, and mobile smartphones transformed the Internet into universal civic infrastructure governed through open standards bodies including the **IETF**, **W3C**, and **ICANN**.`,
  },
  {
    id: 'curated-artificial-intelligence',
    title: 'Artificial Intelligence',
    summary:
      'Foundations of machine intelligence, symbolic reasoning, statistical learning, deep neural networks, and modern transformer architectures.',
    author: 'Stanford Encyclopedia & MIT CSAIL Reference',
    publisher: 'Stanford Encyclopedia of Philosophy',
    publishedAt: 'Reference Edition',
    popularityLabel: 'Top Reference · Computer Science',
    popularityScore: 98000,
    url: 'https://plato.stanford.edu/entries/artificial-intelligence/',
    categories: ['Artificial Intelligence', 'Computer Science', 'Mathematics'],
    sources: [
      {
        label: 'Stanford Encyclopedia of Philosophy — Artificial Intelligence',
        url: 'https://plato.stanford.edu/entries/artificial-intelligence/',
      },
      {
        label: 'MIT CSAIL — Artificial Intelligence Research',
        url: 'https://www.csail.mit.edu/research/artificial-intelligence',
      },
      {
        label: 'AAAI — AI Topics Overview',
        url: 'https://aaai.org/',
      },
      {
        label: 'NIST — AI Risk Management Framework',
        url: 'https://www.nist.gov/itl/ai-risk-management-framework',
      },
    ],
    bodySections: `**Artificial Intelligence (AI)** is the field of computer science and cognitive engineering devoted to designing systems capable of performing tasks associated with human intelligence, including perception, reasoning, planning, decision-making, and natural language processing.

== Historical Origins ==
Although formal computation theory began with **Alan Turing** in the 1930s and his 1950 paper *Computing Machinery and Intelligence*, the term "Artificial Intelligence" was coined in 1956 for the **Dartmouth Summer Research Project**, organized by John McCarthy, Marvin Minsky, Nathaniel Rochester, and Claude Shannon.

=== Symbolic AI and Expert Systems ===
Early AI research focused heavily on symbolic manipulation, theorem proving, and heuristic search. During the 1970s and 1980s, rule-based **expert systems** encoded domain knowledge in explicit \`if–then\` inference engines for medical diagnosis and industrial configuration.

== Machine Learning and Neural Networks ==
Rather than hardcoding every rule, **machine learning** enables statistical models to infer patterns directly from empirical data:

* **Supervised learning:** Models learn mappings from labeled input-output pairs (e.g., classification and regression).
* **Unsupervised learning:** Algorithms uncover latent structure, clustering, or density patterns in unlabeled datasets.
* **Reinforcement learning:** Agents optimize cumulative reward through sequential interaction with an environment.

Advances in graphics processing units (GPUs), large annotated datasets, and **backpropagation** fueled the deep learning resurgence of the 2010s across computer vision and speech recognition.

== Transformer Models and Generative Systems ==
Introduced in 2017, the **Transformer** architecture replaced sequential recurrence with **self-attention**, allowing parallel training on massive corpora. Large language models and multimodal systems now support translation, code synthesis, scientific hypothesis exploration, and retrieval-grounded question answering.

== Ethics, Safety, and Governance ==
Modern AI engineering prioritizes interpretability, bias mitigation, privacy preservation, provenance verification, and alignment with human oversight frameworks such as the **NIST AI Risk Management Framework**.`,
  },
  {
    id: 'curated-quantum-computing',
    title: 'Quantum Computing',
    summary:
      'Principles of qubits, superposition, entanglement, quantum gates, error correction, and algorithmic speedups.',
    author: 'NIST & IBM Quantum Reference',
    publisher: 'NIST / National Quantum Initiative',
    publishedAt: 'Reference Edition',
    popularityLabel: 'Top Reference · Physics & Computing',
    popularityScore: 95000,
    url: 'https://www.nist.gov/quantum-information-science',
    categories: ['Quantum Computing', 'Physics', 'Computer Science'],
    sources: [
      {
        label: 'NIST — Quantum Information Science',
        url: 'https://www.nist.gov/quantum-information-science',
      },
      {
        label: 'U.S. National Quantum Initiative',
        url: 'https://www.quantum.gov/',
      },
      {
        label: 'MIT Center for Quantum Engineering',
        url: 'https://cqe.mit.edu/',
      },
      {
        label: 'Caltech — Quantum Science and Technology',
        url: 'https://quantum.caltech.edu/',
      },
    ],
    bodySections: `**Quantum Computing** harnesses quantum-mechanical phenomena—specifically **superposition**, **entanglement**, and **quantum interference**—to process information in ways fundamentally distinct from classical binary computers.

== Qubits vs. Classical Bits ==
A classical computer stores information in bits that take a definite value of \`0\` or \`1\`. A **quantum bit (qubit)** exists in a coherent linear combination (superposition) of basis states \`|0>\` and \`|1>\` until measured.

* **Superposition:** An \`n\`-qubit register spans a \`2^n\`-dimensional complex vector space, enabling interference across computational paths.
* **Entanglement:** Multi-qubit states can exhibit non-classical correlations where the state of one qubit cannot be described independently of its partners.
* **Measurement:** Observing a qubit collapses its state probabilistically according to the squared amplitudes of its wavefunction.

== Landmark Quantum Algorithms ==
1. **Shor's Algorithm (1994):** Factors large integers in polynomial time, threatening classical RSA public-key cryptography and motivating **post-quantum cryptography** standardization.
2. **Grover's Algorithm (1996):** Provides a quadratic speedup for unstructured search problems.
3. **Quantum Simulation:** Models molecular orbitals, catalyst reactions, and strongly correlated materials that are intractable for classical supercomputers.

== Hardware Modalities and Error Correction ==
Current research explores multiple physical qubit platforms, including superconducting transmon circuits, trapped ions, neutral atom arrays, photonic waveguides, and spin qubits in silicon. Because qubits suffer from environmental **decoherence**, scaling to fault-tolerant machines requires **quantum error correction** codes that encode logical qubits across many physical qubits.`,
  },
  {
    id: 'curated-climate-change',
    title: 'Climate Change and Global Warming',
    summary:
      'Physical mechanisms of the greenhouse effect, observed global temperature trends, carbon cycle evidence, and climate mitigation pathways.',
    author: 'NASA Global Climate Change & IPCC',
    publisher: 'NASA / NOAA / IPCC',
    publishedAt: 'Reference Edition',
    popularityLabel: 'Top Reference · Earth Science',
    popularityScore: 96500,
    url: 'https://science.nasa.gov/climate-change/',
    categories: ['Climate Science', 'Earth Sciences', 'Environment'],
    sources: [
      {
        label: 'NASA Science — Global Climate Change',
        url: 'https://science.nasa.gov/climate-change/',
      },
      {
        label: 'IPCC — Sixth Assessment Report (AR6)',
        url: 'https://www.ipcc.ch/assessment-report/ar6/',
      },
      {
        label: 'NOAA — Climate.gov Science & Information',
        url: 'https://www.climate.gov/',
      },
      {
        label: 'Scripps Institution of Oceanography — Keeling Curve',
        url: 'https://keelingcurve.ucsd.edu/',
      },
    ],
    bodySections: `**Climate Change** refers to long-term shifts in global temperatures, precipitation patterns, cryosphere extent, and ocean chemistry. Since the mid-19th century, rapid warming has been driven primarily by anthropogenic emissions of greenhouse gases from fossil fuel combustion, industrial processes, and land-use change.

== Radiative Forcing and the Greenhouse Effect ==
Solar radiation passes largely unobstructed through Earth's atmosphere to warm the surface, which then emits outgoing infrared radiation. Trace gases—primarily **carbon dioxide (CO2)**, **methane (CH4)**, and **nitrous oxide (N2O)**—absorb and re-emit infrared photons, retaining thermal energy in the lower atmosphere.

Continuous measurements started by Charles David Keeling at Mauna Loa Observatory in 1958 document atmospheric CO2 rising from ~315 ppm to over 420 ppm, well above pre-industrial levels of ~280 ppm.

== Observed Physical Indicators ==
* **Surface and ocean warming:** Global mean surface temperature has increased by over 1.1 °C relative to late-19th-century baselines, while oceans absorb more than 90% of excess planetary heat.
* **Cryosphere retreat:** Satellite gravimetry and altimetry record accelerating mass loss in the Greenland and Antarctic ice sheets alongside declining Arctic sea ice.
* **Sea level rise:** Thermal expansion of warming seawater combined with land-ice melt steadily raises global mean sea level.
* **Ocean acidification:** Dissolved CO2 lowers surface ocean pH, altering marine carbonate chemistry.

== Mitigation and Adaptation ==
International assessments by the **IPCC** emphasize rapid decarbonization through renewable electricity generation, grid storage, electrification of transport and heating, industrial efficiency, ecosystem restoration, and resilient coastal and agricultural adaptation.`,
  },
  {
    id: 'curated-crispr-gene-editing',
    title: 'CRISPR Gene Editing',
    summary:
      'Molecular mechanism of CRISPR-Cas9 RNA-guided DNA cleavage, biomedical applications, base editing, and bioethical oversight.',
    author: 'NIH / National Human Genome Research Institute',
    publisher: 'NIH & Broad Institute',
    publishedAt: 'Reference Edition',
    popularityLabel: 'Top Reference · Biotechnology',
    popularityScore: 93000,
    url: 'https://www.genome.gov/genetics-glossary/CRISPR',
    categories: ['Genetics', 'Biotechnology', 'Biology'],
    sources: [
      {
        label: 'NHGRI / NIH — CRISPR Genetics Glossary & Overview',
        url: 'https://www.genome.gov/genetics-glossary/CRISPR',
      },
      {
        label: 'Broad Institute — Questions and Answers about CRISPR',
        url: 'https://www.broadinstitute.org/what-broad/areas-focus/project-spotlight/questions-and-answers-about-crispr',
      },
      {
        label: 'Nobel Prize — Chemistry 2020 Scientific Background',
        url: 'https://www.nobelprize.org/prizes/chemistry/2020/summary/',
      },
      {
        label: 'NIH MedlinePlus — What are genome editing and CRISPR-Cas9?',
        url: 'https://medlineplus.gov/genetics/understanding/genomicresearch/genomeediting/',
      },
    ],
    bodySections: `**CRISPR** (*Clustered Regularly Interspaced Short Palindromic Repeats*) combined with CRISPR-associated proteins (**Cas9**, **Cas12**, and engineered variants) forms a programmable genome-editing platform derived from a bacterial adaptive immune defense against viruses.

== Bacterial Origins ==
Bacteria and archaea capture short fragments of invading bacteriophage DNA and integrate them into CRISPR arrays within their own genomes. Transcribed into **guide RNAs (gRNAs)**, these sequences direct Cas endonucleases to recognize and cleave matching viral DNA upon subsequent infection.

== Programmable Genome Engineering ==
In 2012, **Jennifer Doudna** and **Emmanuelle Charpentier** demonstrated that a single engineered chimeric guide RNA (sgRNA) could program the **Cas9** enzyme to cut virtually any desired DNA locus adjacent to a short Protospacer Adjacent Motif (PAM).

Once Cas9 creates a double-stranded break, cellular DNA repair pathways execute targeted modifications:
* **Non-homologous end joining (NHEJ):** Often introduces small insertions or deletions that disrupt a target gene.
* **Homology-directed repair (HDR):** Uses an introduced DNA template to rewrite specific nucleotides cleanly.

=== Base Editing and Prime Editing ===
Next-generation techniques fuse catalytically impaired Cas9 nickases to deaminases or reverse transcriptases, enabling precise single-letter DNA conversions without creating double-strand breaks.

== Medical and Scientific Impact ==
CRISPR has accelerated functional genomics, agricultural disease resistance, diagnostic assays, and clinical therapies—including approved **ex vivo** gene-editing treatments for sickle cell disease and beta thalassemia.`,
  },
  {
    id: 'curated-theory-of-relativity',
    title: 'Theory of Relativity',
    summary:
      'Special and general relativity, spacetime curvature, equivalence principle, gravitational waves, and experimental tests.',
    author: 'Stanford Encyclopedia of Philosophy & NASA',
    publisher: 'Stanford / NASA / LIGO',
    publishedAt: 'Reference Edition',
    popularityLabel: 'Top Reference · Theoretical Physics',
    popularityScore: 94500,
    url: 'https://www.ligo.caltech.edu/page/what-is-gw',
    categories: ['Physics', 'Astronomy', 'Relativity'],
    sources: [
      {
        label: 'Stanford Encyclopedia of Philosophy — Early Philosophical Interpretations of General Relativity',
        url: 'https://plato.stanford.edu/entries/genrel-early/',
      },
      {
        label: 'LIGO Caltech — Gravitational Waves & General Relativity',
        url: 'https://www.ligo.caltech.edu/page/what-is-gw',
      },
      {
        label: 'NASA — Einstein Theory of Relativity Overview',
        url: 'https://science.nasa.gov/universe/overview/',
      },
    ],
    bodySections: `The **Theory of Relativity**, formulated by **Albert Einstein** between 1905 and 1915, encompasses **Special Relativity** and **General Relativity**, fundamentally revising classical Newtonian concepts of space, time, mass, and gravitation.

== Special Relativity (1905) ==
Special relativity rests on two postulates:
1. The laws of physics take the same form in all **inertial reference frames**.
2. The speed of light in vacuum (\`c\`) is constant for all inertial observers, independent of source motion.

From these postulates emerge **time dilation**, **length contraction**, the relativity of simultaneity, and the mass–energy equivalence relation \`E = mc^2\`.

== General Relativity (1915) ==
Extending relativity to accelerated frames and gravity, Einstein formulated the **equivalence principle**: locally, uniform acceleration is indistinguishable from a uniform gravitational field. Rather than treating gravity as an invisible instantaneous force across flat space, **General Relativity** describes gravity as the **curvature of four-dimensional spacetime** caused by mass-energy and momentum.

== Empirical Confirmations ==
* **Precession of Mercury's perihelion:** Explained the anomalous orbital shift unresolvable by Newtonian mechanics.
* **Gravitational lensing (1919):** Confirmed by Arthur Eddington during a solar eclipse as starlight bent around the Sun's mass.
* **GPS Satellite Timing:** Operational satellite navigation must continuously correct onboard atomic clocks for both special-relativistic velocity shifts and general-relativistic gravitational time dilation.
* **Gravitational Waves (2015):** Direct detection of spacetime ripples from colliding black holes by **LIGO**, a century after Einstein's prediction.`,
  },
  {
    id: 'curated-james-webb-space-telescope',
    title: 'James Webb Space Telescope',
    summary:
      'Infrared space observatory at Sun-Earth L2, segmented beryllium mirror architecture, deep-field cosmology, and exoplanet spectroscopy.',
    author: 'NASA, ESA & Space Telescope Science Institute',
    publisher: 'NASA / ESA / CSA',
    publishedAt: 'Reference Edition',
    popularityLabel: 'Top Reference · Space Exploration',
    popularityScore: 92000,
    url: 'https://science.nasa.gov/mission/webb/',
    categories: ['Astronomy', 'Space Exploration', 'Science'],
    sources: [
      {
        label: 'NASA Science — James Webb Space Telescope Mission',
        url: 'https://science.nasa.gov/mission/webb/',
      },
      {
        label: 'ESA — Webb Space Telescope Overview',
        url: 'https://www.esa.int/Science_Exploration/Space_Science/Webb',
      },
      {
        label: 'STScI — Webb Telescope Science Operations',
        url: 'https://www.stsci.edu/jwst',
      },
    ],
    bodySections: `The **James Webb Space Telescope (JWST)** is an international infrared space observatory developed by **NASA**, the **European Space Agency (ESA)**, and the **Canadian Space Agency (CSA)** to investigate the earliest galaxies, star formation inside dust clouds, and the atmospheric composition of exoplanets.

== Optical Architecture and Sunshield ==
Launched on December 25, 2021 aboard an Ariane 5 rocket, JWST operates in a halo orbit around the **Sun–Earth Lagrange Point L2**, roughly 1.5 million kilometers from Earth.

* **Primary Mirror:** A 6.5-meter aperture composed of 18 hexagonal gold-coated beryllium segments that unfolded autonomously after launch.
* **Five-Layer Sunshield:** A tennis-court-sized Kapton thermal barrier separating the warm spacecraft bus from the cryogenic optics cooled below 50 Kelvin.
* **Instruments:** NIRCam, NIRSpec, MIRI, and FGS/NIRISS spanning wavelengths from 0.6 to 28.5 micrometers.

== Key Scientific Contributions ==
1. **Early Universe Cosmology:** Because cosmic expansion redshifts ultraviolet and visible light from the first galaxies into the infrared, JWST captures galaxies formed within a few hundred million years after the Big Bang.
2. **Stellar Nurseries:** Mid-infrared imaging penetrates dense interstellar dust pillars to reveal protostellar outflows and protoplanetary disks.
3. **Exoplanet Atmospheres:** Transmission spectroscopy detects signatures of water vapor, carbon dioxide, methane, and sulfur dioxide in distant planetary atmospheres.`,
  },
  {
    id: 'curated-human-genome-project',
    title: 'Human Genome Project',
    summary:
      'International scientific effort to map and sequence human DNA, open-data Bermuda Principles, and modern genomic medicine.',
    author: 'National Human Genome Research Institute (NIH)',
    publisher: 'NHGRI / Wellcome Sanger Institute',
    publishedAt: 'Reference Edition',
    popularityLabel: 'Top Reference · Biology & Medicine',
    popularityScore: 91000,
    url: 'https://www.genome.gov/human-genome-project',
    categories: ['Genetics', 'Medicine', 'Biology'],
    sources: [
      {
        label: 'NHGRI — The Human Genome Project Overview',
        url: 'https://www.genome.gov/human-genome-project',
      },
      {
        label: 'Wellcome Sanger Institute — Human Genome Sequencing',
        url: 'https://www.sanger.ac.uk/programme/human-genetics/',
      },
      {
        label: 'NIH NLM — Genomics and Public Data Resources',
        url: 'https://www.ncbi.nlm.nih.gov/',
      },
    ],
    bodySections: `The **Human Genome Project (HGP)** was an international, publicly funded biomedical research initiative conducted between **1990 and 2003** that produced the first reference sequence of the euchromatic human genome—approximately **3 billion DNA base pairs**.

== International Collaboration and Open Data ==
Coordinated by the **U.S. National Institutes of Health (NIH)**, the U.S. Department of Energy, and the **Wellcome Trust** alongside laboratories in the United Kingdom, Japan, France, Germany, and China, the consortium established the **Bermuda Principles** in 1996, mandating public release of raw sequence assemblies within 24 hours.

== Major Findings ==
* **Gene Count:** Rather than the 100,000+ genes once hypothesized, the human genome contains roughly **20,000 protein-coding genes**, with complexity driven largely by alternative splicing and regulatory non-coding sequences.
* **Shared Genetic Heritage:** Any two unrelated humans share roughly 99.9% nucleotide identity.
* **Complete Telomere-to-Telomere Refinement:** Advances in long-read sequencing later enabled the T2T Consortium (2022) to resolve the remaining repetitive centromeric and heterochromatic regions.

== Legacy in Medicine and Technology ==
The HGP catalyzed dramatic reductions in DNA sequencing cost, launching precision oncology, pharmacogenomics, rare-disease diagnostics, and population-scale genomic surveillance.`,
  },
];

export const CURATED_POPULAR_EN_ARTICLES: PopularEnArticleCandidate[] =
  CURATED_SEEDS.map((seed) => ({
    id: seed.id,
    provider: 'encyclopedia',
    title: seed.title,
    summary: seed.summary,
    author: seed.author,
    publisher: seed.publisher,
    publishedAt: seed.publishedAt,
    popularityLabel: seed.popularityLabel,
    popularityScore: seed.popularityScore,
    url: seed.url,
    sources: seed.sources,
    categories: seed.categories,
    readyWikiContent: buildWikiMarkdownFromImportedArticle({
      title: seed.title,
      leadSummary: seed.summary,
      bodySectionsText: seed.bodySections,
      author: seed.author,
      publisher: seed.publisher,
      publishedAt: seed.publishedAt,
      primaryUrl: seed.url,
      sources: seed.sources,
      categories: seed.categories,
    }),
  }));
