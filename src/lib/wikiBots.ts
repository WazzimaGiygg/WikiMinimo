import type { TalkMessage, WikiPage } from '../types/wiki';
import {
  CHRONUS_DENIED_MESSAGE,
  sanitizeRestrictedLinksInText,
} from './wikimediaNetwork.ts';
import {
  normalizeTemplateKey,
  parseTemplateCall,
  type ParsedTemplateCall,
} from './wikiTemplates.ts';

export type WikiBotRuleId =
  | 'carece-de-fontes'
  | 'esboco'
  | 'revisao'
  | 'aviso-seguranca'
  | 'sem-saida'
  | 'parcial'
  | 'vda'
  | 'wikificar'
  | 'atualizar';

export interface WikiBotDefinition {
  id: WikiBotRuleId;
  botName: string;
  labelPt: string;
  descriptionPt: string;
  templateLabel: string;
}

export const BOT_ACTOR_DISPLAY_NAME = 'MinimoBot · Verificação Automática';

export const WIKI_BOTS: WikiBotDefinition[] = [
  {
    id: 'carece-de-fontes',
    botName: 'FonteBot',
    labelPt: 'Verificador de Fontes',
    descriptionPt:
      'Detecta artigos sem referências bibliográficas, citações ({{Citar web}}/{{Citar livro}}) ou links externos confiáveis.',
    templateLabel: '{{Carece de fontes}}',
  },
  {
    id: 'esboco',
    botName: 'EsbocoBot',
    labelPt: 'Detector de Esboços',
    descriptionPt:
      'Identifica verbetes muito curtos (menos de 45 palavras de conteúdo) e aplica marcação de expansão.',
    templateLabel: '{{Esboço}}',
  },
  {
    id: 'revisao',
    botName: 'EstiloBot',
    labelPt: 'Auditor de Estrutura Wiki',
    descriptionPt:
      'Verifica ausência de categorias ([[Categoria:...]]) ou falta de organização em seções (== Título ==).',
    templateLabel: '{{Revisão|motivo=...}}',
  },
  {
    id: 'aviso-seguranca',
    botName: 'SegurancaBot',
    labelPt: 'Auditor de Links Bloqueados',
    descriptionPt:
      'Detecta tentativas de inserção de links restritos, rastreadores ou bloqueados pelo escudo anti-rastreamento.',
    templateLabel: '{{Aviso|tipo=alerta|...}}',
  },
  {
    id: 'sem-saida',
    botName: 'OrfaoBot',
    labelPt: 'Verificador de Vínculos Internos',
    descriptionPt:
      'Identifica artigos sem nenhum link interno ([[Página]]) conectando o verbete a outros temas da wiki.',
    templateLabel: '{{Sem saída}}',
  },
  {
    id: 'parcial',
    botName: 'NeutralidadeBot',
    labelPt: 'Auditor de Imparcialidade (NPOV)',
    descriptionPt:
      'Detecta linguagem promocional, opinativa em primeira pessoa ou excesso de exclamações fora do tom enciclopédico.',
    templateLabel: '{{Parcial|motivo=...}}',
  },
  {
    id: 'vda',
    botName: 'CopyrightBot',
    labelPt: 'Auditor de Direitos Autorais',
    descriptionPt:
      'Sinaliza indícios de cópia com avisos de copyright restrito ou reprodução proibida sem licença livre.',
    templateLabel: '{{VDA|motivo=...}}',
  },
  {
    id: 'wikificar',
    botName: 'FormataBot',
    labelPt: 'Verificador de Sintaxe Wiki',
    descriptionPt:
      'Detecta tags HTML brutas, URLs soltas não formatadas ou citações sem bloco {{Referências}} correspondente.',
    templateLabel: '{{Wikificar|motivo=...}}',
  },
  {
    id: 'atualizar',
    botName: 'AtualizaBot',
    labelPt: 'Detector de Dados Desatualizados',
    descriptionPt:
      'Identifica expressões temporais antigas marcadas como atuais ou previsões expiradas em anos anteriores.',
    templateLabel: '{{Atualizar}}',
  },
];

export interface BotFinding {
  ruleId: WikiBotRuleId;
  botName: string;
  reasonPt: string;
  templateMarkup: string;
  alreadyOnPage: boolean;
}

export interface ArticleBotInspection {
  pageSlug: string;
  pageTitle: string;
  skippedNamespaceOrDisambig: boolean;
  wordCount: number;
  hasSections: boolean;
  hasCategories: boolean;
  hasSources: boolean;
  findings: BotFinding[];
  missingTemplates: BotFinding[];
  alreadyTaggedFindings: BotFinding[];
}

function fnv1aHex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function buildBotTalkMessageId(
  pageSlug: string,
  ruleIds?: WikiBotRuleId[]
): string {
  const safeSlug = pageSlug
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  const hashSeed =
    ruleIds && ruleIds.length > 0
      ? `${pageSlug}::${[...ruleIds].sort().join(',')}`
      : pageSlug;
  const hash = fnv1aHex(hashSeed);
  const head = safeSlug.slice(0, 100) || 'artigo';
  return `bot_${head}_${hash}`.slice(0, 128);
}

export function buildBotTalkRefMarker(pageSlug: string): string {
  return `bot-verificacao:${pageSlug}`;
}

export function buildBotTalkRuleMarker(
  pageSlug: string,
  ruleId: WikiBotRuleId
): string {
  return `bot-regra:${pageSlug}:${ruleId}`;
}

export function isTemplateNamespaceTitle(title: string): boolean {
  const normalized = normalizeTemplateKey(title);
  return (
    normalized.startsWith('predefinicao:') ||
    normalized.startsWith('template:')
  );
}

export function extractAllTemplateCalls(content: string): ParsedTemplateCall[] {
  const results: ParsedTemplateCall[] = [];
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const cleanLines: string[] = [];
  let inFencedCode = false;

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      inFencedCode = !inFencedCode;
      continue;
    }
    if (!inFencedCode) {
      cleanLines.push(line);
    }
  }

  const text = cleanLines.join('\n');
  let i = 0;
  while (i < text.length - 1) {
    if (text[i] === '{' && text[i + 1] === '{') {
      const start = i;
      let depth = 1;
      i += 2;
      while (i < text.length - 1 && depth > 0) {
        if (text[i] === '{' && text[i + 1] === '{') {
          depth += 1;
          i += 2;
          continue;
        }
        if (text[i] === '}' && text[i + 1] === '}') {
          depth -= 1;
          i += 2;
          continue;
        }
        i += 1;
      }
      if (depth === 0) {
        const raw = text.slice(start, i);
        const parsed = parseTemplateCall(raw);
        if (parsed) {
          results.push(parsed);
        }
      }
    } else {
      i += 1;
    }
  }

  return results;
}

export function isDisambiguationTemplates(
  templates: ParsedTemplateCall[]
): boolean {
  return templates.some((t) => {
    const n = t.normalizedName;
    return (
      n === 'desambiguacao' ||
      n === 'desambig' ||
      n === 'disambiguation' ||
      n === 'disambig'
    );
  });
}

export function hasTemplateForRule(
  templates: ParsedTemplateCall[],
  ruleId: WikiBotRuleId
): boolean {
  return templates.some((tpl) => {
    const n = tpl.normalizedName;
    switch (ruleId) {
      case 'carece-de-fontes':
        return (
          n === 'carece de fontes' ||
          n === 'sem fontes' ||
          n === 'fontes' ||
          n === 'citation needed' ||
          n === 'unreferenced' ||
          n === 'cn'
        );
      case 'esboco':
        return (
          n === 'esboco' ||
          n === 'stub' ||
          n.startsWith('esboco ') ||
          n.startsWith('esboco/')
        );
      case 'revisao':
        return (
          n === 'revisao' ||
          n === 'em revisao' ||
          n === 'revisar' ||
          n === 'cleanup'
        );
      case 'wikificar':
        return n === 'wikificar' || n === 'wikify' || n === 'reciclagem';
      case 'sem-saida':
        return n === 'sem saida' || n === 'dead end' || n === 'deadend';
      case 'parcial':
        return (
          n === 'parcial' ||
          n === 'npov' ||
          n === 'ponto de vista' ||
          n === 'pov'
        );
      case 'vda':
        return (
          n === 'vda' ||
          n === 'direitos autorais' ||
          n === 'copyright' ||
          n === 'copyvio'
        );
      case 'atualizar':
        return n === 'atualizar' || n === 'desatualizado' || n === 'outdated';
      case 'aviso-seguranca': {
        if (
          n !== 'aviso' &&
          n !== 'notice' &&
          n !== 'ambox' &&
          n !== 'caixa de aviso'
        ) {
          return false;
        }
        const tipo = normalizeTemplateKey(
          tpl.named.tipo || tpl.named.type || ''
        );
        const title = normalizeTemplateKey(
          tpl.named.titulo || tpl.named.title || tpl.positional[0] || ''
        );
        const body = normalizeTemplateKey(
          tpl.named.texto || tpl.named.text || tpl.positional[1] || ''
        );
        return (
          (tipo === 'alerta' || tipo === 'alert' || tipo === 'perigo') &&
          (title.includes('verificacao') ||
            title.includes('seguranca') ||
            title.includes('security') ||
            body.includes('segurancabot') ||
            body.includes('bloquead') ||
            body.includes('restricted'))
        );
      }
    }
  });
}

function stripTemplatesAndCode(content: string): string {
  let text = content.replace(/\r\n/g, '\n');
  text = text.replace(/```[\s\S]*?```/g, ' ');
  for (let pass = 0; pass < 8; pass += 1) {
    const stripped = text.replace(/\{\{[^{}]*\}\}/g, ' ');
    if (stripped === text) break;
    text = stripped;
  }
  return text;
}

function countPlainProseWords(content: string): number {
  const text = stripTemplatesAndCode(content)
    .replace(/\[\[(?:Categoria|Category):[^\]]+\]\]/gi, ' ')
    .replace(/\[\[(?:Imagem|Image|Ficheiro|Arquivo|File):[^\]]+\]\]/gi, ' ')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/https?:\/\/[^\s\]]+/gi, ' ')
    .replace(/^={2,3}\s*(.+?)\s*={2,3}$/gm, '$1')
    .replace(/^#{1,3}\s+(.+)$/gm, '$1')
    .replace(/[*_`>#|[\]{}()~]/g, ' ');

  const words = text
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= 2 || /^[a-z0-9]$/i.test(w));
  return words.length;
}

function detectCategoriesInContent(content: string): boolean {
  const clean = stripTemplatesAndCode(content);
  return /\[\[(?:Categoria|Category):([^\]|]+?)\]\]/i.test(clean);
}

function detectSectionsInContent(content: string): boolean {
  const lines = stripTemplatesAndCode(content).split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (
      /^={2,3}\s*.+?\s*={2,3}$/.test(trimmed) ||
      /^#{1,3}\s+.+$/.test(trimmed)
    ) {
      return true;
    }
  }
  return false;
}

function detectInternalLinksInContent(content: string): boolean {
  const clean = stripTemplatesAndCode(content)
    .replace(/\[\[(?:Categoria|Category):[^\]]+\]\]/gi, ' ')
    .replace(/\[\[(?:Imagem|Image|Ficheiro|Arquivo|File):[^\]]+\]\]/gi, ' ');
  return /\[\[[^\]|]+(?:\|[^\]]+)?\]\]/.test(clean);
}

function detectCitationTemplates(templates: ParsedTemplateCall[]): boolean {
  return templates.some((t) => {
    const n = t.normalizedName;
    return (
      n === 'citar web' ||
      n === 'cite web' ||
      n === 'citar livro' ||
      n === 'cite book' ||
      n === 'citar periodico' ||
      n === 'citar jornal' ||
      n === 'cite journal' ||
      n === 'cite news' ||
      n === 'citar video' ||
      n === 'citar audiovisual' ||
      n === 'cite av media' ||
      n === 'citar legislacao' ||
      n === 'citar lei' ||
      n === 'cite act' ||
      n === 'citar tese' ||
      n === 'cite thesis' ||
      n === 'citar conferencia' ||
      n === 'cite conference' ||
      n === 'citar enciclopedia' ||
      n === 'cite encyclopedia' ||
      n === 'citar noticia' ||
      n === 'citar mapa' ||
      n === 'cite map' ||
      n === 'citar revista' ||
      n === 'cite magazine' ||
      n === 'citar discurso' ||
      n === 'cite speech' ||
      n === 'citar entrevista' ||
      n === 'cite interview' ||
      n === 'citar arquivo' ||
      n === 'cite archive' ||
      n === 'citar podcast' ||
      n === 'cite podcast' ||
      n === 'citar jogo' ||
      n === 'cite video game' ||
      n === 'sfn' ||
      n === 'harvnb' ||
      n === 'citar comunicado' ||
      n === 'cite press release' ||
      n === 'citar relatorio' ||
      n === 'cite report' ||
      n === 'citar episodio' ||
      n === 'cite episode' ||
      n === 'citar encarte' ||
      n === 'cite av media notes' ||
      n === 'citar lista' ||
      n === 'cite mailing list' ||
      n === 'citar software' ||
      n === 'cite software' ||
      n === 'citar album' ||
      n === 'cite album' ||
      n === 'citar patente' ||
      n === 'cite patent' ||
      n === 'citar tribunal' ||
      n === 'cite court' ||
      n === 'citar documento' ||
      n === 'cite document' ||
      n === 'citar'
    );
  });
}

function detectReferencesBlock(
  content: string,
  templates: ParsedTemplateCall[]
): boolean {
  if (
    templates.some((t) => {
      const n = t.normalizedName;
      return n === 'referencias' || n === 'reflist' || n === 'references';
    })
  ) {
    return true;
  }
  return /^={2,3}\s*(?:Refer[êe]ncias|References|Fontes|Sources|Bibliografia)\s*={2,3}$/im.test(
    content
  );
}

function detectSourcesInContent(
  content: string,
  templates: ParsedTemplateCall[]
): boolean {
  if (/https?:\/\/[^\s<>\]"')]+/i.test(content)) {
    return true;
  }
  if (detectCitationTemplates(templates)) {
    return true;
  }
  return detectReferencesBlock(content, templates);
}

function detectPromotionalOrNonNeutralText(content: string): string | null {
  const clean = stripTemplatesAndCode(content);
  if (
    /\b(?:compre agora|garanta j[aá]|melhor do mundo|imperd[ií]vel|clique aqui|acesse j[aá]|100% garantido|buy now|click here|best in the world)\b/i.test(
      clean
    )
  ) {
    return 'Detectadas expressões promocionais ou publicitárias fora do estilo enciclopédico';
  }
  if (
    /\b(?:eu acho|na minha opini[aã]o|eu acredito|n[oó]s recomendamos|in my opinion|i believe)\b/i.test(
      clean
    )
  ) {
    return 'Detectado texto opinativo em primeira pessoa em verbete enciclopédico';
  }
  if (/!{2,}/.test(clean)) {
    return 'Uso excessivo de pontos de exclamação em redação informativa';
  }
  return null;
}

function detectCopyrightViolationSignals(content: string): string | null {
  const clean = stripTemplatesAndCode(content);
  if (
    /(?:©\s*\d{4}|todos os direitos reservados|all rights reserved|reprodu[çc][aã]o proibida|c[oó]pia n[aã]o autorizada)/i.test(
      clean
    )
  ) {
    return 'Detectados marcadores de copyright restrito ou aviso de direitos reservados';
  }
  return null;
}

function detectFormattingIssues(
  content: string,
  templates: ParsedTemplateCall[]
): string | null {
  const clean = stripTemplatesAndCode(content);
  if (/<(?:br\s*\/?|font\b|center\b|span\b|b>|i>)/i.test(clean)) {
    return 'Presença de marcações HTML brutas em vez de sintaxe Wiki';
  }
  const hasCitations = detectCitationTemplates(templates);
  const hasRefSection = detectReferencesBlock(content, templates);
  if (hasCitations && !hasRefSection) {
    return 'Uso de predefinição de citação sem seção ou bloco {{Referências}}';
  }
  return null;
}

function detectOutdatedTemporalMarkers(content: string): boolean {
  const clean = stripTemplatesAndCode(content);
  return (
    /\b(?:atualmente em 201\d|hoje em 201\d|previsto para 20(?:1\d|2[0-4])|currently as of 201\d|scheduled for 202[0-4])\b/i.test(
      clean
    )
  );
}

export function inspectArticleWithBots(
  page: Pick<WikiPage, 'slug' | 'title' | 'content' | 'language'>,
  selectedBotIds?: WikiBotRuleId[]
): ArticleBotInspection {
  const activeSet = new Set<WikiBotRuleId>(
    selectedBotIds && selectedBotIds.length > 0
      ? selectedBotIds
      : WIKI_BOTS.map((b) => b.id)
  );
  const isEn = (page.language ?? 'PT').toUpperCase() === 'EN';
  const templates = extractAllTemplateCalls(page.content);
  const isTemplatePage = isTemplateNamespaceTitle(page.title);
  const isDisambig = isDisambiguationTemplates(templates);
  const skippedNamespaceOrDisambig = isTemplatePage || isDisambig;

  const wordCount = countPlainProseWords(page.content);
  const hasSections = detectSectionsInContent(page.content);
  const hasCategories = detectCategoriesInContent(page.content);
  const hasSources = detectSourcesInContent(page.content, templates);
  const hasInternalLinks = detectInternalLinksInContent(page.content);

  const findings: BotFinding[] = [];

  if (!skippedNamespaceOrDisambig) {
    if (activeSet.has('carece-de-fontes') && !hasSources) {
      findings.push({
        ruleId: 'carece-de-fontes',
        botName: 'FonteBot',
        reasonPt:
          'Artigo sem referências externas, {{Citar web}} ou seção de fontes verificáveis.',
        templateMarkup: isEn ? '{{Unreferenced}}' : '{{Carece de fontes}}',
        alreadyOnPage: hasTemplateForRule(templates, 'carece-de-fontes'),
      });
    }

    if (activeSet.has('esboco') && wordCount < 45) {
      findings.push({
        ruleId: 'esboco',
        botName: 'EsbocoBot',
        reasonPt: `Conteúdo muito curto (${wordCount} palavra${wordCount === 1 ? '' : 's'}; mínimo recomendado: 45).`,
        templateMarkup: isEn ? '{{Stub}}' : '{{Esboço}}',
        alreadyOnPage: hasTemplateForRule(templates, 'esboco'),
      });
    }

    if (activeSet.has('revisao')) {
      const missingCats = !hasCategories;
      const missingSec = !hasSections && wordCount >= 25;
      if (missingCats || missingSec) {
        const detail =
          missingCats && missingSec
            ? 'Adicionar seções e categorias ao artigo'
            : missingCats
              ? 'Classificar o artigo em ao menos uma categoria'
              : 'Organizar o artigo em seções estruturadas';
        findings.push({
          ruleId: 'revisao',
          botName: 'EstiloBot',
          reasonPt: detail + '.',
          templateMarkup: isEn
            ? `{{Cleanup|reason=${detail}}}`
            : `{{Revisão|motivo=${detail}}}`,
          alreadyOnPage: hasTemplateForRule(templates, 'revisao'),
        });
      }
    }

    if (activeSet.has('sem-saida') && !hasInternalLinks && wordCount >= 20) {
      findings.push({
        ruleId: 'sem-saida',
        botName: 'OrfaoBot',
        reasonPt:
          'Artigo sem vínculos internos ([[Página]]) ligando a outros verbetes.',
        templateMarkup: isEn ? '{{Dead end}}' : '{{Sem saída}}',
        alreadyOnPage: hasTemplateForRule(templates, 'sem-saida'),
      });
    }

    if (activeSet.has('parcial')) {
      const npovIssue = detectPromotionalOrNonNeutralText(page.content);
      if (npovIssue) {
        findings.push({
          ruleId: 'parcial',
          botName: 'NeutralidadeBot',
          reasonPt: `${npovIssue}.`,
          templateMarkup: isEn
            ? `{{NPOV|reason=${npovIssue}}}`
            : `{{Parcial|motivo=${npovIssue}}}`,
          alreadyOnPage: hasTemplateForRule(templates, 'parcial'),
        });
      }
    }

    if (activeSet.has('vda')) {
      const vdaIssue = detectCopyrightViolationSignals(page.content);
      if (vdaIssue) {
        findings.push({
          ruleId: 'vda',
          botName: 'CopyrightBot',
          reasonPt: `${vdaIssue}.`,
          templateMarkup: isEn
            ? `{{Copyvio|reason=${vdaIssue}}}`
            : `{{VDA|motivo=${vdaIssue}}}`,
          alreadyOnPage: hasTemplateForRule(templates, 'vda'),
        });
      }
    }

    if (activeSet.has('wikificar')) {
      const fmtIssue = detectFormattingIssues(page.content, templates);
      if (fmtIssue) {
        findings.push({
          ruleId: 'wikificar',
          botName: 'FormataBot',
          reasonPt: `${fmtIssue}.`,
          templateMarkup: isEn
            ? `{{Wikify|reason=${fmtIssue}}}`
            : `{{Wikificar|motivo=${fmtIssue}}}`,
          alreadyOnPage: hasTemplateForRule(templates, 'wikificar'),
        });
      }
    }

    if (activeSet.has('atualizar') && detectOutdatedTemporalMarkers(page.content)) {
      findings.push({
        ruleId: 'atualizar',
        botName: 'AtualizaBot',
        reasonPt:
          'Detectadas referências temporais antigas que necessitam atualização.',
        templateMarkup: isEn ? '{{Outdated}}' : '{{Atualizar}}',
        alreadyOnPage: hasTemplateForRule(templates, 'atualizar'),
      });
    }
  }

  if (activeSet.has('aviso-seguranca')) {
    const restrictedScan = sanitizeRestrictedLinksInText(page.content);
    const hasBlockedPlaceholder = page.content.includes(CHRONUS_DENIED_MESSAGE);
    if (restrictedScan.foundCount > 0 || hasBlockedPlaceholder) {
      findings.push({
        ruleId: 'aviso-seguranca',
        botName: 'SegurancaBot',
        reasonPt:
          'Detectado link restrito, rastreador ou domínio bloqueado substituído pela política anti-rastreamento.',
        templateMarkup: isEn
          ? '{{Notice|type=alert|title=Verificação automática|text=SegurancaBot detectou tentativa de vínculo restrito ou bloqueado nesta página.}}'
          : '{{Aviso|tipo=alerta|título=Verificação automática|texto=SegurancaBot detectou e bloqueou referência restrita ou potencialmente perigosa nesta página.}}',
        alreadyOnPage: hasTemplateForRule(templates, 'aviso-seguranca'),
      });
    }
  }

  const missingTemplates = findings.filter((f) => !f.alreadyOnPage);
  const alreadyTaggedFindings = findings.filter((f) => f.alreadyOnPage);

  return {
    pageSlug: page.slug,
    pageTitle: page.title,
    skippedNamespaceOrDisambig,
    wordCount,
    hasSections,
    hasCategories,
    hasSources,
    findings,
    missingTemplates,
    alreadyTaggedFindings,
  };
}

export function prependBotTemplatesToContent(
  content: string,
  templatesToAdd: BotFinding[]
): string {
  if (templatesToAdd.length === 0) return content;

  const existingTemplates = extractAllTemplateCalls(content);
  const uniqueLines: string[] = [];
  for (const item of templatesToAdd) {
    if (!hasTemplateForRule(existingTemplates, item.ruleId)) {
      uniqueLines.push(item.templateMarkup);
    }
  }

  if (uniqueLines.length === 0) return content;

  const trimmed = content.trim();
  return `${uniqueLines.join('\n')}\n\n${trimmed}`;
}

function isTalkMessageForPage(
  m: TalkMessage,
  page: Pick<WikiPage, 'slug' | 'title'>
): boolean {
  const deterministicId = buildBotTalkMessageId(page.slug);
  const refMarker = buildBotTalkRefMarker(page.slug);
  const normalizedTitle = page.title.trim().toLowerCase();

  if (!m.isVisible) return false;
  if (m.id === deterministicId) return true;
  if (m.body.includes(refMarker)) return true;
  if (
    (m.topic.toLowerCase().includes('verificação automática') ||
      m.topic.toLowerCase().includes('aviso automático')) &&
    normalizedTitle.length > 0 &&
    (m.body.toLowerCase().includes(`[[${normalizedTitle}]]`) ||
      m.topic.toLowerCase().includes(normalizedTitle))
  ) {
    return true;
  }
  return false;
}

export function getUnnotifiedBotFindings(
  messages: TalkMessage[],
  page: Pick<WikiPage, 'slug' | 'title'>,
  findings: BotFinding[]
): BotFinding[] {
  if (findings.length === 0) return [];
  const pageMessages = messages.filter((m) => isTalkMessageForPage(m, page));
  if (pageMessages.length === 0) return findings;

  return findings.filter((f) => {
    const ruleMarker = buildBotTalkRuleMarker(page.slug, f.ruleId);
    const tplName = f.templateMarkup.replace(/[{}]/g, '').split('|')[0]?.trim().toLowerCase() ?? '';
    const alreadyCovered = pageMessages.some((m) => {
      if (m.body.includes(ruleMarker)) return true;
      if (m.body.includes(f.botName)) return true;
      if (tplName && m.body.toLowerCase().includes(tplName)) return true;
      return false;
    });
    return !alreadyCovered;
  });
}

export function hasExistingBotTalkNotification(
  messages: TalkMessage[],
  page: Pick<WikiPage, 'slug' | 'title'>,
  findings?: BotFinding[]
): boolean {
  if (findings && findings.length > 0) {
    return getUnnotifiedBotFindings(messages, page, findings).length === 0;
  }
  return messages.some((m) => isTalkMessageForPage(m, page));
}

export function buildBotTalkNotificationPayload(
  page: Pick<WikiPage, 'slug' | 'title'>,
  findings: BotFinding[],
  useRuleBatchId = false
): { messageId: string; topic: string; body: string } {
  const messageId = useRuleBatchId
    ? buildBotTalkMessageId(
        page.slug,
        findings.map((f) => f.ruleId)
      )
    : buildBotTalkMessageId(page.slug);
  const refMarker = buildBotTalkRefMarker(page.slug);
  const topic = `Aviso automático (Bots): ${page.title}`.slice(0, 160);

  const primaryBotNames = Array.from(
    new Set(findings.map((f) => f.botName))
  ).join(', ');
  const addedListText = findings.map((f) => f.templateMarkup).join(', ');
  const summaryReason =
    findings.length === 1
      ? findings[0].reasonPt
      : `${findings.length} predefinições de verificação foram inseridas no artigo.`;

  const lines = findings.map(
    (f) =>
      `* **${f.botName}**: ${f.reasonPt} → Predefinição inserida: \`${f.templateMarkup}\` (${buildBotTalkRuleMarker(page.slug, f.ruleId)})`
  );

  const safeNoticeReason = summaryReason.replace(/\|/g, '/').replace(/[{}]/g, '');
  const safeNoticeTpl = addedListText.replace(/\|/g, '/').replace(/[{}]/g, '');

  const body = [
    `{{Aviso-bot|bot=${primaryBotNames || 'MinimoBot'}|artigo=[[${page.title}]]|motivo=${safeNoticeReason}|predefinição=${safeNoticeTpl}}}`,
    '',
    `Aviso ao criador: ao verificar o artigo [[${page.title}]], os bots do **MinimoWiki** adicionaram automaticamente predefinições de revisão editorial:`,
    '',
    ...lines,
    '',
    `Após ajustar os pontos indicados no artigo, você ou um administrador pode remover as predefinições inseridas.`,
    '',
    `Registro automático: \`${refMarker}\``,
  ]
    .join('\n')
    .slice(0, 5000);

  return { messageId, topic, body };
}
