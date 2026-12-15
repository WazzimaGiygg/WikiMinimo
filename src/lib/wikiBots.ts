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
  | 'sem-notas'
  | 'formatar-referencias'
  | 'pesquisa-inedita'
  | 'esboco'
  | 'sem-categoria'
  | 'sem-saida'
  | 'revisao'
  | 'secao-vazia'
  | 'introducao-curta'
  | 'sem-infocaixa'
  | 'wikificar'
  | 'curiosidades'
  | 'converter-em-prosa'
  | 'guia-pratico'
  | 'atualizar'
  | 'parcial'
  | 'promocional'
  | 'conflito-interesse'
  | 'vda'
  | 'aviso-seguranca';

export type WikiBotCategory = 'sources' | 'structure' | 'style' | 'conduct';

export interface WikiBotDefinition {
  id: WikiBotRuleId;
  botName: string;
  category: WikiBotCategory;
  labelPt: string;
  descriptionPt: string;
  templateLabel: string;
  checkOnNewArticles?: boolean;
}

export type BotSearchProfileId =
  | 'all'
  | 'new-articles'
  | 'sources'
  | 'structure-style'
  | 'conduct-safety'
  | 'none';

export interface BotSearchProfilePreset {
  id: BotSearchProfileId;
  labelPt: string;
  descriptionPt: string;
  ruleIds: WikiBotRuleId[];
}

export type ArticleQueuePresetId =
  | 'all'
  | 'new-created'
  | 'pending'
  | 'sources'
  | 'structure'
  | 'style'
  | 'conduct'
  | 'tagged'
  | 'clean';

export interface ArticleQueuePreset {
  id: ArticleQueuePresetId;
  labelPt: string;
}

export const BOT_ACTOR_DISPLAY_NAME = 'MinimoBot · Verificação Automática';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export const WIKI_BOTS: WikiBotDefinition[] = [
  {
    id: 'carece-de-fontes',
    botName: 'FonteBot',
    category: 'sources',
    labelPt: 'Verificador de Fontes',
    descriptionPt:
      'Detecta artigos sem referências bibliográficas, citações ({{Citar web}}/{{Citar livro}}) ou links externos confiáveis.',
    templateLabel: '{{Carece de fontes}}',
    checkOnNewArticles: true,
  },
  {
    id: 'sem-notas',
    botName: 'NotasBot',
    category: 'sources',
    labelPt: 'Auditor de Notas no Texto',
    descriptionPt:
      'Detecta artigos com seção de referências ou fontes gerais (60+ palavras) sem citações ligadas ao corpo do texto.',
    templateLabel: '{{Sem notas}}',
    checkOnNewArticles: true,
  },
  {
    id: 'formatar-referencias',
    botName: 'LinkBot',
    category: 'sources',
    labelPt: 'Detector de URLs Soltas',
    descriptionPt:
      'Identifica endereços http/https colados diretamente fora de citações ({{Citar web}}) ou links Wiki/Markdown.',
    templateLabel: '{{Formatar referências}}',
    checkOnNewArticles: true,
  },
  {
    id: 'pesquisa-inedita',
    botName: 'IneditoBot',
    category: 'sources',
    labelPt: 'Auditor de Pesquisa Inédita',
    descriptionPt:
      'Sinaliza hipóteses próprias, teses pessoais ou experimentos não publicados em fontes secundárias.',
    templateLabel: '{{Pesquisa inédita|motivo=...}}',
    checkOnNewArticles: true,
  },
  {
    id: 'esboco',
    botName: 'EsbocoBot',
    category: 'structure',
    labelPt: 'Detector de Esboços',
    descriptionPt:
      'Identifica verbetes muito curtos (menos de 45 palavras de conteúdo) e aplica marcação de expansão.',
    templateLabel: '{{Esboço}}',
    checkOnNewArticles: true,
  },
  {
    id: 'sem-categoria',
    botName: 'CategoriaBot',
    category: 'structure',
    labelPt: 'Verificador de Categorias',
    descriptionPt:
      'Detecta artigos publicados sem nenhuma marcação temática [[Categoria:...]] para indexação na enciclopédia.',
    templateLabel: '{{Sem categoria}}',
    checkOnNewArticles: true,
  },
  {
    id: 'sem-saida',
    botName: 'OrfaoBot',
    category: 'structure',
    labelPt: 'Verificador de Vínculos Internos',
    descriptionPt:
      'Identifica artigos sem nenhum link interno ([[Página]]) conectando o verbete a outros temas da wiki.',
    templateLabel: '{{Sem saída}}',
    checkOnNewArticles: true,
  },
  {
    id: 'revisao',
    botName: 'EstiloBot',
    category: 'structure',
    labelPt: 'Auditor de Estrutura Wiki',
    descriptionPt:
      'Verifica falta de organização em seções (== Título ==) em artigos com 25 ou mais palavras.',
    templateLabel: '{{Revisão|motivo=...}}',
    checkOnNewArticles: true,
  },
  {
    id: 'secao-vazia',
    botName: 'SecaoBot',
    category: 'structure',
    labelPt: 'Detector de Seções Vazias',
    descriptionPt:
      'Localiza subtítulos abertos (== Seção ==) que ficaram sem conteúdo editorial ou predefinições.',
    templateLabel: '{{Seção vazia|seção=...}}',
    checkOnNewArticles: true,
  },
  {
    id: 'introducao-curta',
    botName: 'IntroBot',
    category: 'structure',
    labelPt: 'Verificador de Introdução',
    descriptionPt:
      'Detecta artigos longos e divididos em seções cuja introdução inicial tem menos de 15 palavras ou está ausente.',
    templateLabel: '{{Introdução curta}}',
    checkOnNewArticles: true,
  },
  {
    id: 'sem-infocaixa',
    botName: 'InfoboxBot',
    category: 'structure',
    labelPt: 'Sugestor de Infocaixa',
    descriptionPt:
      'Identifica verbetes estruturados (65+ palavras e seções) sem ficha informativa {{Info}} ou {{Taxocaixa}}.',
    templateLabel: '{{Sem infocaixa}}',
    checkOnNewArticles: true,
  },
  {
    id: 'wikificar',
    botName: 'FormataBot',
    category: 'style',
    labelPt: 'Verificador de Sintaxe Wiki',
    descriptionPt:
      'Detecta tags HTML brutas ou predefinições de citação sem bloco {{Referências}} correspondente.',
    templateLabel: '{{Wikificar|motivo=...}}',
    checkOnNewArticles: true,
  },
  {
    id: 'curiosidades',
    botName: 'CuriosidadeBot',
    category: 'style',
    labelPt: 'Detector de Seção de Curiosidades',
    descriptionPt:
      'Identifica seções soltas de "Curiosidades" ou "Você sabia?" que devem ser integradas ao texto principal.',
    templateLabel: '{{Curiosidades}}',
    checkOnNewArticles: true,
  },
  {
    id: 'converter-em-prosa',
    botName: 'ProsaBot',
    category: 'style',
    labelPt: 'Auditor de Listas Excessivas',
    descriptionPt:
      'Detecta artigos compostos majoritariamente por tópicos em lista em vez de prosa enciclopédica coesa.',
    templateLabel: '{{Converter em prosa}}',
    checkOnNewArticles: true,
  },
  {
    id: 'guia-pratico',
    botName: 'ManualBot',
    category: 'style',
    labelPt: 'Detector de Tom Tutorial',
    descriptionPt:
      'Sinaliza textos redigidos como manual passo a passo ou guia de instruções em vez de síntese enciclopédica.',
    templateLabel: '{{Guia prático}}',
    checkOnNewArticles: true,
  },
  {
    id: 'atualizar',
    botName: 'AtualizaBot',
    category: 'style',
    labelPt: 'Detector de Dados Desatualizados',
    descriptionPt:
      'Identifica expressões temporais antigas marcadas como atuais ou previsões expiradas em anos anteriores.',
    templateLabel: '{{Atualizar}}',
    checkOnNewArticles: true,
  },
  {
    id: 'parcial',
    botName: 'NeutralidadeBot',
    category: 'conduct',
    labelPt: 'Auditor de Imparcialidade (NPOV)',
    descriptionPt:
      'Detecta linguagem opinativa em primeira pessoa, adjetivação exagerada ou excesso de exclamações.',
    templateLabel: '{{Parcial|motivo=...}}',
    checkOnNewArticles: true,
  },
  {
    id: 'promocional',
    botName: 'PublicidadeBot',
    category: 'conduct',
    labelPt: 'Detector de Conteúdo Promocional',
    descriptionPt:
      'Identifica linguagem comercial, chamadas de venda, campanhas de marketing ou parâmetros de rastreio UTM.',
    templateLabel: '{{Promocional|motivo=...}}',
    checkOnNewArticles: true,
  },
  {
    id: 'conflito-interesse',
    botName: 'InteresseBot',
    category: 'conduct',
    labelPt: 'Auditor de Conflito de Interesses',
    descriptionPt:
      'Sinaliza indícios de autobiografia, autoria institucional ("minha empresa", "fundei") ou autopromoção.',
    templateLabel: '{{Conflito de interesse|motivo=...}}',
    checkOnNewArticles: true,
  },
  {
    id: 'vda',
    botName: 'CopyrightBot',
    category: 'conduct',
    labelPt: 'Auditor de Direitos Autorais',
    descriptionPt:
      'Sinaliza indícios de cópia com avisos de copyright restrito ou reprodução proibida sem licença livre.',
    templateLabel: '{{VDA|motivo=...}}',
    checkOnNewArticles: true,
  },
  {
    id: 'aviso-seguranca',
    botName: 'SegurancaBot',
    category: 'conduct',
    labelPt: 'Auditor de Links Bloqueados',
    descriptionPt:
      'Detecta tentativas de inserção de links restritos, rastreadores ou bloqueados pelo escudo anti-rastreamento.',
    templateLabel: '{{Aviso|tipo=alerta|...}}',
    checkOnNewArticles: true,
  },
];

export const ALL_BOT_RULE_IDS: WikiBotRuleId[] = WIKI_BOTS.map((b) => b.id);

export const BOT_CATEGORY_LABELS: Record<WikiBotCategory, string> = {
  sources: 'Fontes e verificabilidade',
  structure: 'Estrutura e indexação',
  style: 'Estilo e redação',
  conduct: 'Neutralidade, conduta e segurança',
};

export const BOT_PROFILE_PRESETS: BotSearchProfilePreset[] = [
  {
    id: 'all',
    labelPt: `Todos os bots (${WIKI_BOTS.length})`,
    descriptionPt: 'Executa todas as verificações disponíveis na wiki.',
    ruleIds: ALL_BOT_RULE_IDS,
  },
  {
    id: 'new-articles',
    labelPt: 'Patrulha de artigos novos',
    descriptionPt:
      'Conjunto essencial para verbetes recém-criados: fontes, esboço, categoria, vínculos, estrutura, NPOV e segurança.',
    ruleIds: [
      'carece-de-fontes',
      'formatar-referencias',
      'esboco',
      'sem-categoria',
      'sem-saida',
      'revisao',
      'secao-vazia',
      'wikificar',
      'parcial',
      'promocional',
      'conflito-interesse',
      'vda',
      'aviso-seguranca',
    ],
  },
  {
    id: 'sources',
    labelPt: 'Fontes e referências',
    descriptionPt:
      'Audita ausência de fontes, falta de notas inline, URLs soltas e pesquisa inédita.',
    ruleIds: WIKI_BOTS.filter((b) => b.category === 'sources').map((b) => b.id),
  },
  {
    id: 'structure-style',
    labelPt: 'Estrutura, estilo e prosa',
    descriptionPt:
      'Verifica seções, categorias, introdução, infocaixa, listas, curiosidades e manuais.',
    ruleIds: WIKI_BOTS.filter(
      (b) => b.category === 'structure' || b.category === 'style'
    ).map((b) => b.id),
  },
  {
    id: 'conduct-safety',
    labelPt: 'NPOV, COI, VDA e segurança',
    descriptionPt:
      'Detecta promoção, parcialidade, conflito de interesses, violação autoral e links bloqueados.',
    ruleIds: WIKI_BOTS.filter((b) => b.category === 'conduct').map((b) => b.id),
  },
  {
    id: 'none',
    labelPt: 'Limpar seleção',
    descriptionPt: 'Desmarca todos os bots para seleção manual.',
    ruleIds: [],
  },
];

export const ARTICLE_QUEUE_PRESETS: ArticleQueuePreset[] = [
  { id: 'all', labelPt: 'Todos os artigos' },
  { id: 'new-created', labelPt: 'Artigos novos criados' },
  { id: 'pending', labelPt: 'Pendentes de marcação' },
  { id: 'sources', labelPt: 'Fontes e referências' },
  { id: 'structure', labelPt: 'Estrutura e categorias' },
  { id: 'style', labelPt: 'Estilo e formatação' },
  { id: 'conduct', labelPt: 'NPOV, COI, VDA e alertas' },
  { id: 'tagged', labelPt: 'Já marcados' },
  { id: 'clean', labelPt: 'Conformes' },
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

export function isNewlyCreatedArticle(
  page: Pick<WikiPage, 'version' | 'createdAt' | 'lastEditorName'>,
  nowMs = Date.now()
): boolean {
  if (page.version === 1) return true;
  if (page.createdAt && typeof page.createdAt.toMillis === 'function') {
    const createdMs = page.createdAt.toMillis();
    if (nowMs - createdMs <= SEVEN_DAYS_MS) {
      return true;
    }
  }
  return false;
}

export function matchesArticleQueuePreset(
  page: Pick<WikiPage, 'version' | 'createdAt' | 'lastEditorName'>,
  inspection: ArticleBotInspection,
  presetId: ArticleQueuePresetId,
  nowMs = Date.now()
): boolean {
  switch (presetId) {
    case 'all':
      return true;
    case 'new-created':
      return isNewlyCreatedArticle(page, nowMs);
    case 'pending':
      return inspection.missingTemplates.length > 0;
    case 'sources':
      return inspection.findings.some((f) =>
        [
          'carece-de-fontes',
          'sem-notas',
          'formatar-referencias',
          'pesquisa-inedita',
        ].includes(f.ruleId)
      );
    case 'structure':
      return inspection.findings.some((f) =>
        [
          'esboco',
          'sem-categoria',
          'sem-saida',
          'revisao',
          'secao-vazia',
          'introducao-curta',
          'sem-infocaixa',
        ].includes(f.ruleId)
      );
    case 'style':
      return inspection.findings.some((f) =>
        [
          'wikificar',
          'curiosidades',
          'converter-em-prosa',
          'guia-pratico',
          'atualizar',
        ].includes(f.ruleId)
      );
    case 'conduct':
      return inspection.findings.some((f) =>
        [
          'parcial',
          'promocional',
          'conflito-interesse',
          'vda',
          'aviso-seguranca',
        ].includes(f.ruleId)
      );
    case 'tagged':
      return (
        inspection.findings.length > 0 &&
        inspection.missingTemplates.length === 0
      );
    case 'clean':
      return inspection.findings.length === 0;
  }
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
          n === 'cn' ||
          n === 'mais fontes' ||
          n === 'more citations needed'
        );
      case 'sem-notas':
        return (
          n === 'sem notas' ||
          n === 'sem notas no texto' ||
          n === 'no footnotes' ||
          n === 'more footnotes'
        );
      case 'formatar-referencias':
        return (
          n === 'formatar referencias' ||
          n === 'link rot' ||
          n === 'urls soltas'
        );
      case 'pesquisa-inedita':
        return (
          n === 'pesquisa inedita' ||
          n === 'original research' ||
          n === 'sintese inedita' ||
          n === 'synthesis'
        );
      case 'esboco':
        return (
          n === 'esboco' ||
          n === 'stub' ||
          n.startsWith('esboco ') ||
          n.startsWith('esboco/')
        );
      case 'sem-categoria':
        return (
          n === 'sem categoria' ||
          n === 'uncategorized' ||
          n === 'sem categorias'
        );
      case 'revisao':
        return (
          n === 'revisao' ||
          n === 'em revisao' ||
          n === 'revisar' ||
          n === 'cleanup'
        );
      case 'secao-vazia':
        return n === 'secao vazia' || n === 'empty section';
      case 'introducao-curta':
        return (
          n === 'introducao curta' ||
          n === 'lead too short' ||
          n === 'contextualizar' ||
          n === 'context'
        );
      case 'sem-infocaixa':
        return n === 'sem infocaixa' || n === 'missing infobox';
      case 'wikificar':
        return n === 'wikificar' || n === 'wikify' || n === 'reciclagem';
      case 'curiosidades':
        return n === 'curiosidades' || n === 'trivia';
      case 'converter-em-prosa':
        return n === 'converter em prosa' || n === 'prose';
      case 'guia-pratico':
        return n === 'guia pratico' || n === 'how to';
      case 'sem-saida':
        return n === 'sem saida' || n === 'dead end' || n === 'deadend';
      case 'parcial':
        return (
          n === 'parcial' ||
          n === 'npov' ||
          n === 'ponto de vista' ||
          n === 'pov'
        );
      case 'promocional':
        return n === 'promocional' || n === 'advert';
      case 'conflito-interesse':
        return (
          n === 'conflito de interesse' ||
          n === 'autobiografia' ||
          n === 'coi' ||
          n === 'autobiography'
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

function stripFencedCodeOnly(content: string): string {
  return content.replace(/\r\n/g, '\n').replace(/```[\s\S]*?```/g, ' ');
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

function countSectionsInContent(content: string): number {
  const lines = stripTemplatesAndCode(content).split('\n');
  let count = 0;
  for (const line of lines) {
    const trimmed = line.trim();
    if (
      /^={2,3}\s*.+?\s*={2,3}$/.test(trimmed) ||
      /^#{1,3}\s+.+$/.test(trimmed)
    ) {
      count += 1;
    }
  }
  return count;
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
      n === 'citar norma' ||
      n === 'cite standard' ||
      n === 'citar dicionario' ||
      n === 'cite dictionary' ||
      n === 'citar banco de dados' ||
      n === 'cite database' ||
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

function detectBareUrlsOutsideCitations(content: string): boolean {
  const withoutTemplatesAndCode = stripTemplatesAndCode(content)
    .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
    .replace(/\[[^\]]+\]\(https?:\/\/[^)]+\)/gi, ' ')
    .replace(/\[https?:\/\/[^\s\]]+\s+[^\]]+\]/gi, ' ');
  return /https?:\/\/[^\s<>\]"')]+/i.test(withoutTemplatesAndCode);
}

function splitBeforeReferencesSection(content: string): string {
  const lines = stripFencedCodeOnly(content).split('\n');
  const bodyLines: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (
      /^(?:={2,3}|#{1,3})\s*(?:Refer[êe]ncias|References|Fontes|Sources|Bibliografia|Notas|Liga[çc][õo]es externas|External links)\b/i.test(
        trimmed
      )
    ) {
      break;
    }
    bodyLines.push(line);
  }
  return bodyLines.join('\n');
}

function detectLackOfInlineFootnotes(
  content: string,
  templates: ParsedTemplateCall[],
  wordCount: number,
  hasSources: boolean
): boolean {
  if (!hasSources || wordCount < 60) return false;
  if (!detectReferencesBlock(content, templates)) return false;

  const bodyBeforeRefs = splitBeforeReferencesSection(content);
  const bodyWordCount = countPlainProseWords(bodyBeforeRefs);
  if (bodyWordCount < 45) return false;

  const bodyTemplates = extractAllTemplateCalls(bodyBeforeRefs);
  if (detectCitationTemplates(bodyTemplates)) return false;
  if (
    bodyTemplates.some((t) => {
      const n = t.normalizedName;
      return n === 'nota de rodape' || n === 'efn';
    })
  ) {
    return false;
  }
  if (/<ref[\s>]/i.test(bodyBeforeRefs)) return false;
  if (/\[\d+\]/.test(bodyBeforeRefs)) return false;
  if (/\[[^\]]+\]\(https?:\/\/[^)]+\)/i.test(bodyBeforeRefs)) return false;

  return true;
}

function detectEmptySectionTitle(content: string): string | null {
  const lines = stripFencedCodeOnly(content).split('\n');
  let activeHeading: { title: string; hasContent: boolean } | null = null;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    const wikiHeading = trimmed.match(/^={2,3}\s*(.+?)\s*={2,3}$/);
    const mdHeading = trimmed.match(/^#{1,3}\s+(.+)$/);
    const headingTitle = (wikiHeading?.[1] || mdHeading?.[1] || '').trim();

    if (headingTitle) {
      if (activeHeading && !activeHeading.hasContent) {
        return activeHeading.title;
      }
      activeHeading = { title: headingTitle, hasContent: false };
      continue;
    }

    if (!activeHeading) continue;
    if (!trimmed) continue;
    if (/^\[\[(?:Categoria|Category):[^\]]+\]\]$/i.test(trimmed)) {
      continue;
    }
    activeHeading.hasContent = true;
  }

  if (activeHeading && !activeHeading.hasContent) {
    const normTitle = normalizeTemplateKey(activeHeading.title);
    if (
      normTitle !== 'referencias' &&
      normTitle !== 'references' &&
      normTitle !== 'ver tambem' &&
      normTitle !== 'see also'
    ) {
      return activeHeading.title;
    }
  }
  return null;
}

function detectShortLeadSection(
  content: string,
  sectionCount: number,
  wordCount: number
): boolean {
  if (sectionCount < 2 || wordCount < 80) return false;
  const lines = stripFencedCodeOnly(content).split('\n');
  const leadLines: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (/^={2,3}\s*.+?\s*={2,3}$/.test(trimmed) || /^#{1,3}\s+.+$/.test(trimmed)) {
      break;
    }
    leadLines.push(line);
  }
  const leadWords = countPlainProseWords(leadLines.join('\n'));
  return leadWords < 15;
}

function detectInfoboxTemplate(templates: ParsedTemplateCall[]): boolean {
  return templates.some((t) => {
    const n = t.normalizedName;
    return (
      n === 'info' ||
      n.startsWith('info/') ||
      n === 'infobox' ||
      n.startsWith('infobox ') ||
      n === 'taxocaixa' ||
      n === 'taxobox' ||
      n === 'ficha' ||
      n.startsWith('ficha/')
    );
  });
}

function detectTriviaSection(content: string): boolean {
  const clean = stripTemplatesAndCode(content);
  return /^(?:={2,3}|#{1,3})\s*(?:Curiosidades|Fatos curiosos|Fatos diversos|Voc[êe] sabia\??|Trivia|Fun facts)\s*(?:={2,3})?$/im.test(
    clean
  );
}

function detectBulletDominatedList(
  content: string,
  wordCount: number
): boolean {
  if (wordCount < 35) return false;
  const body = stripTemplatesAndCode(splitBeforeReferencesSection(content));
  const lines = body
    .split('\n')
    .map((l) => l.trim())
    .filter(
      (l) =>
        l.length > 0 &&
        !/^={2,3}\s*.+?\s*={2,3}$/.test(l) &&
        !/^#{1,3}\s+.+$/.test(l) &&
        !/^\[\[(?:Categoria|Category|Imagem|Image|Ficheiro|Arquivo|File):/i.test(
          l
        )
    );

  if (lines.length < 6) return false;
  const bulletCount = lines.filter((l) => /^(?:\*|-\s+|•\s+)/.test(l)).length;
  return bulletCount / lines.length >= 0.65;
}

function detectHowToManualStyle(content: string): boolean {
  const clean = stripTemplatesAndCode(content);
  return (
    /(?:passo\s*1[\s\S]{0,400}passo\s*2|step\s*1[\s\S]{0,400}step\s*2|tutorial passo a passo|siga (?:os passos|as instru[çc][õo]es) abaixo|guia passo a passo|how-to guide|follow these steps below)/i.test(
      clean
    )
  );
}

function detectPromotionalOrNonNeutralText(content: string): string | null {
  const clean = stripTemplatesAndCode(content);
  if (
    /\b(?:eu acho|na minha opini[aã]o|eu acredito|n[oó]s recomendamos|in my opinion|i believe|o melhor de todos os tempos|sem d[úu]vida o maior)\b/i.test(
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

function detectCommercialPromotionalText(content: string): string | null {
  const clean = stripTemplatesAndCode(content);
  if (
    /\b(?:compre agora|garanta j[aá]|imperd[ií]vel|clique aqui|acesse j[aá]|100% garantido|solicite um or[çc]amento|entre em contato conosco|cadastre-se j[aá]|teste gr[aá]tis|l[ií]der absoluto de mercado|solu[çc][ãa]o inovadora|buy now|click here|request a quote|contact us today|free trial|sign up now|market leader)\b/i.test(
      clean
    )
  ) {
    return 'Detectadas expressões comerciais ou chamadas publicitárias fora do tom enciclopédico';
  }
  if (/(?:\?|&)(?:utm_source|utm_medium|utm_campaign|ref=affiliate)=/i.test(content)) {
    return 'Detectados parâmetros de rastreio promocional ou campanha em links';
  }
  return null;
}

function detectConflictOfInterestSignals(content: string): string | null {
  const clean = stripTemplatesAndCode(content);
  if (
    /\b(?:sou o fundador|sou fundador|sou a fundadora|minha empresa|nossa empresa|nosso projeto|meu trabalho|minha trajet[óo]ria|fundei a empresa|criei este projeto|em minha carreira|my company|our company|our startup|i founded|my biography|i am the founder|we launched our)\b/i.test(
      clean
    )
  ) {
    return 'Detectados indícios de vínculo pessoal, institucional ou autobiografia (COI)';
  }
  return null;
}

function detectOriginalResearchSignals(content: string): string | null {
  const clean = stripTemplatesAndCode(content);
  if (
    /\b(?:segundo minha teoria|propomos neste artigo|em nossa hip[óo]tese|pesquisa pr[óo]pria in[ée]dita|experimento pessoal|conclus[ãa]o pr[óo]pria|in my own theory|we propose in this article|unpublished hypothesis|original personal study)\b/i.test(
      clean
    )
  ) {
    return 'Detectadas formulações sugestivas de teoria própria ou pesquisa inédita';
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
    selectedBotIds !== undefined ? selectedBotIds : ALL_BOT_RULE_IDS
  );
  const isEn = (page.language ?? 'PT').toUpperCase() === 'EN';
  const templates = extractAllTemplateCalls(page.content);
  const isTemplatePage = isTemplateNamespaceTitle(page.title);
  const isDisambig = isDisambiguationTemplates(templates);
  const skippedNamespaceOrDisambig = isTemplatePage || isDisambig;

  const wordCount = countPlainProseWords(page.content);
  const hasSections = detectSectionsInContent(page.content);
  const sectionCount = countSectionsInContent(page.content);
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

    if (
      activeSet.has('sem-notas') &&
      detectLackOfInlineFootnotes(page.content, templates, wordCount, hasSources)
    ) {
      findings.push({
        ruleId: 'sem-notas',
        botName: 'NotasBot',
        reasonPt:
          'Artigo lista referências finais, mas carece de notas ou citações vinculadas ao texto.',
        templateMarkup: isEn ? '{{No footnotes}}' : '{{Sem notas}}',
        alreadyOnPage: hasTemplateForRule(templates, 'sem-notas'),
      });
    }

    if (
      activeSet.has('formatar-referencias') &&
      detectBareUrlsOutsideCitations(page.content)
    ) {
      findings.push({
        ruleId: 'formatar-referencias',
        botName: 'LinkBot',
        reasonPt:
          'Detectados endereços HTTP/HTTPS soltos sem formatação em {{Citar web}} ou link descritivo.',
        templateMarkup: isEn ? '{{Link rot}}' : '{{Formatar referências}}',
        alreadyOnPage: hasTemplateForRule(templates, 'formatar-referencias'),
      });
    }

    if (activeSet.has('pesquisa-inedita')) {
      const orIssue = detectOriginalResearchSignals(page.content);
      if (orIssue) {
        findings.push({
          ruleId: 'pesquisa-inedita',
          botName: 'IneditoBot',
          reasonPt: `${orIssue}.`,
          templateMarkup: isEn
            ? `{{Original research|reason=${orIssue}}}`
            : `{{Pesquisa inédita|motivo=${orIssue}}}`,
          alreadyOnPage: hasTemplateForRule(templates, 'pesquisa-inedita'),
        });
      }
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

    if (activeSet.has('sem-categoria') && !hasCategories) {
      findings.push({
        ruleId: 'sem-categoria',
        botName: 'CategoriaBot',
        reasonPt:
          'Artigo sem nenhuma marcação [[Categoria:...]] para classificação temática.',
        templateMarkup: isEn ? '{{Uncategorized}}' : '{{Sem categoria}}',
        alreadyOnPage: hasTemplateForRule(templates, 'sem-categoria'),
      });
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

    if (activeSet.has('revisao')) {
      const missingCatsFallback =
        !hasCategories && !activeSet.has('sem-categoria');
      const missingSec = !hasSections && wordCount >= 25;
      if (missingCatsFallback || missingSec) {
        const detail =
          missingCatsFallback && missingSec
            ? 'Adicionar seções e categorias ao artigo'
            : missingCatsFallback
              ? 'Classificar o artigo em ao menos uma categoria'
              : 'Organizar o artigo em seções estruturadas';
        findings.push({
          ruleId: 'revisao',
          botName: 'EstiloBot',
          reasonPt: `${detail}.`,
          templateMarkup: isEn
            ? `{{Cleanup|reason=${detail}}}`
            : `{{Revisão|motivo=${detail}}}`,
          alreadyOnPage: hasTemplateForRule(templates, 'revisao'),
        });
      }
    }

    if (activeSet.has('secao-vazia')) {
      const emptySecTitle = detectEmptySectionTitle(page.content);
      if (emptySecTitle) {
        const safeSec = emptySecTitle.replace(/\|/g, '/').replace(/[{}]/g, '');
        findings.push({
          ruleId: 'secao-vazia',
          botName: 'SecaoBot',
          reasonPt: `A seção "${safeSec}" está aberta sem conteúdo enciclopédico.`,
          templateMarkup: isEn
            ? `{{Empty section|section=${safeSec}}}`
            : `{{Seção vazia|seção=${safeSec}}}`,
          alreadyOnPage: hasTemplateForRule(templates, 'secao-vazia'),
        });
      }
    }

    if (
      activeSet.has('introducao-curta') &&
      detectShortLeadSection(page.content, sectionCount, wordCount)
    ) {
      findings.push({
        ruleId: 'introducao-curta',
        botName: 'IntroBot',
        reasonPt:
          'Artigo dividido em seções com introdução muito curta para resumir o verbete.',
        templateMarkup: isEn ? '{{Lead too short}}' : '{{Introdução curta}}',
        alreadyOnPage: hasTemplateForRule(templates, 'introducao-curta'),
      });
    }

    if (
      activeSet.has('sem-infocaixa') &&
      wordCount >= 65 &&
      hasSections &&
      !detectInfoboxTemplate(templates)
    ) {
      findings.push({
        ruleId: 'sem-infocaixa',
        botName: 'InfoboxBot',
        reasonPt:
          'Verbete estruturado sem ficha informativa lateral ({{Info}} ou {{Taxocaixa}}).',
        templateMarkup: isEn ? '{{Missing infobox}}' : '{{Sem infocaixa}}',
        alreadyOnPage: hasTemplateForRule(templates, 'sem-infocaixa'),
      });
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

    if (activeSet.has('curiosidades') && detectTriviaSection(page.content)) {
      findings.push({
        ruleId: 'curiosidades',
        botName: 'CuriosidadeBot',
        reasonPt:
          'Detectada seção solta de "Curiosidades" que deve ser incorporada ao texto principal.',
        templateMarkup: isEn ? '{{Trivia}}' : '{{Curiosidades}}',
        alreadyOnPage: hasTemplateForRule(templates, 'curiosidades'),
      });
    }

    if (
      activeSet.has('converter-em-prosa') &&
      detectBulletDominatedList(page.content, wordCount)
    ) {
      findings.push({
        ruleId: 'converter-em-prosa',
        botName: 'ProsaBot',
        reasonPt:
          'Texto estruturado majoritariamente em listas de tópicos; recomenda-se conversão em prosa.',
        templateMarkup: isEn ? '{{Prose}}' : '{{Converter em prosa}}',
        alreadyOnPage: hasTemplateForRule(templates, 'converter-em-prosa'),
      });
    }

    if (
      activeSet.has('guia-pratico') &&
      detectHowToManualStyle(page.content)
    ) {
      findings.push({
        ruleId: 'guia-pratico',
        botName: 'ManualBot',
        reasonPt:
          'Detectado formato de tutorial ou manual passo a passo incompatível com estilo enciclopédico.',
        templateMarkup: isEn ? '{{How-to}}' : '{{Guia prático}}',
        alreadyOnPage: hasTemplateForRule(templates, 'guia-pratico'),
      });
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

    if (activeSet.has('promocional')) {
      const promoIssue = detectCommercialPromotionalText(page.content);
      if (promoIssue) {
        findings.push({
          ruleId: 'promocional',
          botName: 'PublicidadeBot',
          reasonPt: `${promoIssue}.`,
          templateMarkup: isEn
            ? `{{Advert|reason=${promoIssue}}}`
            : `{{Promocional|motivo=${promoIssue}}}`,
          alreadyOnPage: hasTemplateForRule(templates, 'promocional'),
        });
      }
    }

    if (activeSet.has('conflito-interesse')) {
      const coiIssue = detectConflictOfInterestSignals(page.content);
      if (coiIssue) {
        findings.push({
          ruleId: 'conflito-interesse',
          botName: 'InteresseBot',
          reasonPt: `${coiIssue}.`,
          templateMarkup: isEn
            ? `{{COI|reason=${coiIssue}}}`
            : `{{Conflito de interesse|motivo=${coiIssue}}}`,
          alreadyOnPage: hasTemplateForRule(templates, 'conflito-interesse'),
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
    const tplName =
      f.templateMarkup.replace(/[{}]/g, '').split('|')[0]?.trim().toLowerCase() ??
      '';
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
