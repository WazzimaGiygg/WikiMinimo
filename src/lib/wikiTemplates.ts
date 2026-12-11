export interface ParsedTemplateCall {
  raw: string;
  name: string;
  normalizedName: string;
  positional: string[];
  named: Record<string, string>;
  orderedNamed: Array<{ key: string; value: string }>;
}

export type AmboxTone = 'info' | 'warning' | 'notice' | 'alert';

export type ResolvedTemplateModel =
  | {
      kind: 'infobox';
      title: string;
      subtitle?: string;
      imageUrl?: string;
      imageCaption?: string;
      fields: Array<{ label: string; value: string }>;
    }
  | {
      kind: 'ambox';
      tone: AmboxTone;
      badge: string;
      title: string;
      body: string;
    }
  | {
      kind: 'hatnote';
      variant: 'main' | 'seealso' | 'note';
      targets: string[];
      text?: string;
    }
  | {
      kind: 'quote';
      text: string;
      author?: string;
      source?: string;
    }
  | {
      kind: 'citation';
      title: string;
      url?: string;
      author?: string;
      publisher?: string;
      date?: string;
    }
  | {
      kind: 'references';
      title: string;
    }
  | {
      kind: 'navbox';
      title: string;
      rows: Array<{ group: string; items: string }>;
    };

export interface WikipediaTemplatePreset {
  id: string;
  category: 'notices' | 'boxes' | 'hatnotes' | 'citations';
  name: string;
  syntax: string;
  descriptionPt: string;
  descriptionEn: string;
  snippetPt: string;
  snippetEn: string;
}

export const WIKIPEDIA_TEMPLATE_PRESETS: WikipediaTemplatePreset[] = [
  {
    id: 'info',
    category: 'boxes',
    name: '{{Info}}',
    syntax: '{{Info|título=...|...}}',
    descriptionPt: 'Infocaixa lateral padrão de artigos (Wikipédia).',
    descriptionEn: 'Standard right-hand article Infobox.',
    snippetPt: `{{Info
| título = Título do verbete
| subtítulo = Classificação ou subtítulo
| imagem =
| legenda = Legenda da imagem
| Tipo = Enciclopédico
| Origem = Local ou contexto
| Data = Ano ou período
| Tema = [[Página relacionada]]
}}`,
    snippetEn: `{{Infobox
| title = Article title
| subtitle = Classification or subtitle
| image =
| caption = Image caption
| Type = Encyclopedic
| Origin = Location or context
| Date = Year or period
| Topic = [[Related Page]]
}}`,
  },
  {
    id: 'esboco',
    category: 'notices',
    name: '{{Esboço}}',
    syntax: '{{Esboço|tema=...}}',
    descriptionPt: 'Marca artigo curto que pode ser expandido.',
    descriptionEn: 'Marks a short article stub that can be expanded.',
    snippetPt: '{{Esboço|tema=Conhecimento geral}}',
    snippetEn: '{{Stub|topic=General knowledge}}',
  },
  {
    id: 'em-construcao',
    category: 'notices',
    name: '{{Em construção}}',
    syntax: '{{Em construção}}',
    descriptionPt: 'Avisa que a página está em edição ativa.',
    descriptionEn: 'Indicates the article is actively under construction.',
    snippetPt: '{{Em construção}}',
    snippetEn: '{{Under construction}}',
  },
  {
    id: 'carece-de-fontes',
    category: 'notices',
    name: '{{Carece de fontes}}',
    syntax: '{{Carece de fontes}}',
    descriptionPt: 'Solicita referências fiáveis para o conteúdo.',
    descriptionEn: 'Flags content needing independent reliable sources.',
    snippetPt: '{{Carece de fontes}}',
    snippetEn: '{{Unreferenced}}',
  },
  {
    id: 'desambiguacao',
    category: 'notices',
    name: '{{Desambiguação}}',
    syntax: '{{Desambiguação}}',
    descriptionPt: 'Identifica página de desambiguação de títulos.',
    descriptionEn: 'Marks a disambiguation page listing similar titles.',
    snippetPt: '{{Desambiguação}}',
    snippetEn: '{{Disambiguation}}',
  },
  {
    id: 'revisao',
    category: 'notices',
    name: '{{Revisão}}',
    syntax: '{{Revisão|motivo=...}}',
    descriptionPt: 'Indica necessidade de revisão editorial ou de estilo.',
    descriptionEn: 'Marks an article requiring editorial review.',
    snippetPt: '{{Revisão|motivo=Verificar formatação e referências}}',
    snippetEn: '{{Cleanup|reason=Review formatting and citations}}',
  },
  {
    id: 'atualizar',
    category: 'notices',
    name: '{{Atualizar}}',
    syntax: '{{Atualizar}}',
    descriptionPt: 'Sinaliza informações que precisam de atualização.',
    descriptionEn: 'Flags information that may be outdated.',
    snippetPt: '{{Atualizar}}',
    snippetEn: '{{Outdated}}',
  },
  {
    id: 'aviso',
    category: 'notices',
    name: '{{Aviso}}',
    syntax: '{{Aviso|tipo=info|título=...|texto=...}}',
    descriptionPt: 'Caixa de aviso editorial configurável (ambox).',
    descriptionEn: 'Configurable editorial notice banner (ambox).',
    snippetPt:
      '{{Aviso|tipo=info|título=Nota editorial|texto=Descreva aqui uma orientação importante para os leitores.}}',
    snippetEn:
      '{{Notice|type=info|title=Editorial note|text=Describe an important note for readers here.}}',
  },
  {
    id: 'artigo-principal',
    category: 'hatnotes',
    name: '{{Artigo principal}}',
    syntax: '{{Artigo principal|Página}}',
    descriptionPt: 'Remete ao artigo principal de uma seção.',
    descriptionEn: 'Links readers to the main article for a section.',
    snippetPt: '{{Artigo principal|História do tema}}',
    snippetEn: '{{Main|History of the topic}}',
  },
  {
    id: 'ver-tambem',
    category: 'hatnotes',
    name: '{{Ver também}}',
    syntax: '{{Ver também|Página 1|Página 2}}',
    descriptionPt: 'Nota remissiva curta para páginas relacionadas.',
    descriptionEn: 'Short hatnote pointing to related pages.',
    snippetPt: '{{Ver também|Tópico A|Tópico B}}',
    snippetEn: '{{See also|Topic A|Topic B}}',
  },
  {
    id: 'nota',
    category: 'hatnotes',
    name: '{{Nota}}',
    syntax: '{{Nota|texto=...}}',
    descriptionPt: 'Cabeçalho explicativo de contexto (hatnote).',
    descriptionEn: 'Contextual italic hatnote above a section.',
    snippetPt:
      '{{Nota|Para outros significados do termo, consulte [[Desambiguação]].}}',
    snippetEn: '{{Hatnote|For other uses of this term, see [[Disambiguation]].}}',
  },
  {
    id: 'citacao',
    category: 'boxes',
    name: '{{Citação}}',
    syntax: '{{Citação|texto=...|autor=...|fonte=...}}',
    descriptionPt: 'Bloco de citação destacada com autor e fonte.',
    descriptionEn: 'Editorial quote block with author and source.',
    snippetPt:
      '{{Citação|texto=Texto citado com fidelidade documental.|autor=Autor da obra|fonte=Título da publicação}}',
    snippetEn:
      '{{Quote|text=Quoted passage with documentary fidelity.|author=Author name|source=Publication title}}',
  },
  {
    id: 'navbox',
    category: 'boxes',
    name: '{{Navbox}}',
    syntax: '{{Navbox|título=...|grupo1=...|itens1=...}}',
    descriptionPt: 'Caixa horizontal de navegação temática ao pé do artigo.',
    descriptionEn: 'Horizontal thematic navigation box at article bottom.',
    snippetPt: `{{Navbox
| título = Tópicos relacionados
| grupo1 = Fundamentos
| itens1 = [[Conceito A]] · [[Conceito B]]
| grupo2 = Referências
| itens2 = [[História]] · [[Cronologia]]
}}`,
    snippetEn: `{{Navbox
| title = Related topics
| group1 = Foundations
| items1 = [[Concept A]] · [[Concept B]]
| group2 = References
| items2 = [[History]] · [[Timeline]]
}}`,
  },
  {
    id: 'citar-web',
    category: 'citations',
    name: '{{Citar web}}',
    syntax: '{{Citar web|título=...|url=...|autor=...|data=...}}',
    descriptionPt: 'Formata referência externa com proteção anti-rastreadores.',
    descriptionEn: 'Formats external web citation with anti-tracker filtering.',
    snippetPt:
      '{{Citar web|título=Documento de referência|url=https://exemplo.org/artigo|autor=Autor|publicado=Publicação|data=2026}}',
    snippetEn:
      '{{Cite web|title=Reference document|url=https://example.org/article|author=Author|publisher=Publisher|date=2026}}',
  },
  {
    id: 'referencias',
    category: 'citations',
    name: '{{Referências}}',
    syntax: '{{Referências}}',
    descriptionPt: 'Bloco padrão de encerramento para seção de referências.',
    descriptionEn: 'Standard editorial closing block for references.',
    snippetPt: '== Referências ==\n{{Referências}}',
    snippetEn: '== References ==\n{{Reflist}}',
  },
];

export function normalizeTemplateKey(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function splitTemplateParts(inner: string): string[] {
  const parts: string[] = [];
  let current = '';
  let squareDepth = 0;
  let curlyDepth = 0;

  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i];
    const next = inner[i + 1];

    if (ch === '[' && next === '[') {
      squareDepth += 1;
      current += '[[';
      i += 1;
      continue;
    }
    if (ch === ']' && next === ']' && squareDepth > 0) {
      squareDepth -= 1;
      current += ']]';
      i += 1;
      continue;
    }
    if (ch === '{' && next === '{') {
      curlyDepth += 1;
      current += '{{';
      i += 1;
      continue;
    }
    if (ch === '}' && next === '}' && curlyDepth > 0) {
      curlyDepth -= 1;
      current += '}}';
      i += 1;
      continue;
    }
    if (ch === '|' && squareDepth === 0 && curlyDepth === 0) {
      parts.push(current);
      current = '';
      continue;
    }
    current += ch;
  }

  parts.push(current);
  return parts;
}

export function parseTemplateCall(rawTemplate: string): ParsedTemplateCall | null {
  const trimmed = rawTemplate.trim();
  if (!trimmed.startsWith('{{') || !trimmed.endsWith('}}')) {
    return null;
  }

  const inner = trimmed.slice(2, -2).trim();
  if (!inner) return null;

  const parts = splitTemplateParts(inner);
  const rawName = (parts[0] ?? '').trim();
  if (!rawName) return null;

  const positional: string[] = [];
  const named: Record<string, string> = {};
  const orderedNamed: Array<{ key: string; value: string }> = [];

  for (let i = 1; i < parts.length; i += 1) {
    const segment = parts[i];
    // Find top-level '=' not inside [[...]] or {{...}}
    let eqIndex = -1;
    let sq = 0;
    let cu = 0;
    for (let j = 0; j < segment.length; j += 1) {
      const c = segment[j];
      const n = segment[j + 1];
      if (c === '[' && n === '[') {
        sq += 1;
        j += 1;
        continue;
      }
      if (c === ']' && n === ']' && sq > 0) {
        sq -= 1;
        j += 1;
        continue;
      }
      if (c === '{' && n === '{') {
        cu += 1;
        j += 1;
        continue;
      }
      if (c === '}' && n === '}' && cu > 0) {
        cu -= 1;
        j += 1;
        continue;
      }
      if (c === '=' && sq === 0 && cu === 0) {
        eqIndex = j;
        break;
      }
    }

    if (eqIndex > 0) {
      const key = segment.slice(0, eqIndex).trim();
      const val = segment.slice(eqIndex + 1).trim();
      const normKey = normalizeTemplateKey(key);
      named[normKey] = val;
      orderedNamed.push({ key, value: val });
    } else {
      const val = segment.trim();
      if (val) positional.push(val);
    }
  }

  return {
    raw: trimmed,
    name: rawName,
    normalizedName: normalizeTemplateKey(rawName),
    positional,
    named,
    orderedNamed,
  };
}

export function resolveMagicWords(
  text: string,
  context: { pageTitle?: string; totalArticlesCount?: number; lang?: string }
): string {
  const now = new Date();
  const isPt = (context.lang ?? 'PT').toUpperCase() === 'PT';
  const monthNamesPt = [
    'janeiro',
    'fevereiro',
    'março',
    'abril',
    'maio',
    'junho',
    'julho',
    'agosto',
    'setembro',
    'outubro',
    'novembro',
    'dezembro',
  ];
  const monthNamesEn = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];

  const replacements: Record<string, string> = {
    sitename: 'MinimoWiki',
    pagename: context.pageTitle?.trim() || 'MinimoWiki',
    currentyear: String(now.getFullYear()),
    anoatual: String(now.getFullYear()),
    currentmonth: String(now.getMonth() + 1).padStart(2, '0'),
    currentmonthname: isPt
      ? monthNamesPt[now.getMonth()]
      : monthNamesEn[now.getMonth()],
    mesatual: monthNamesPt[now.getMonth()],
    currentday: String(now.getDate()),
    diaatual: String(now.getDate()),
    numberofarticles: String(context.totalArticlesCount ?? 0),
    numartigos: String(context.totalArticlesCount ?? 0),
  };

  return text.replace(/\{\{([^{}|]+)\}\}/g, (full, rawKey: string) => {
    const norm = normalizeTemplateKey(rawKey);
    if (norm in replacements) {
      return replacements[norm];
    }
    return full;
  });
}

function pickNamed(
  parsed: ParsedTemplateCall,
  keys: string[]
): string | undefined {
  for (const k of keys) {
    const val = parsed.named[normalizeTemplateKey(k)];
    if (val !== undefined && val.trim() !== '') {
      return val.trim();
    }
  }
  return undefined;
}

export function resolveBuiltInTemplate(
  parsed: ParsedTemplateCall,
  lang = 'PT'
): ResolvedTemplateModel | null {
  const name = parsed.normalizedName;
  const isEn = lang.toUpperCase() === 'EN';

  // 1. Infobox / Caixa de informação
  if (
    name === 'info' ||
    name === 'infocaixa' ||
    name === 'infobox' ||
    name === 'caixa de informacao' ||
    name.startsWith('info/') ||
    name.startsWith('infobox ') ||
    name.startsWith('infobox/')
  ) {
    const reservedKeys = new Set([
      'titulo',
      'title',
      'nome',
      'name',
      'subtitulo',
      'subtitle',
      'imagem',
      'image',
      'legenda',
      'caption',
    ]);
    const title =
      pickNamed(parsed, ['título', 'titulo', 'title', 'nome', 'name']) ||
      parsed.positional[0] ||
      (isEn ? 'Information' : 'Ficha informativa');
    const subtitle = pickNamed(parsed, ['subtítulo', 'subtitulo', 'subtitle']);
    const imageUrl = pickNamed(parsed, ['imagem', 'image']);
    const imageCaption = pickNamed(parsed, ['legenda', 'caption']);

    const fields = parsed.orderedNamed
      .filter(
        ({ key, value }) =>
          !reservedKeys.has(normalizeTemplateKey(key)) && value.trim() !== ''
      )
      .map(({ key, value }) => ({ label: key.trim(), value: value.trim() }));

    return {
      kind: 'infobox',
      title,
      subtitle,
      imageUrl,
      imageCaption,
      fields,
    };
  }

  // 2. Esboço / Stub
  if (
    name === 'esboco' ||
    name === 'stub' ||
    name.startsWith('esboco ') ||
    name.startsWith('esboco/')
  ) {
    const topic =
      pickNamed(parsed, ['tema', 'topic', 'assunto']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Stub' : 'Esboço',
      title: isEn ? 'This article is a stub' : 'Este artigo é um esboço',
      body: topic
        ? isEn
          ? `Topic: ${topic}. You can help MinimoWiki by expanding this page with verifiable details.`
          : `Tema: ${topic}. Você pode ajudar o MinimoWiki expandindo este verbete com mais detalhes.`
        : isEn
          ? 'You can help MinimoWiki by expanding this page with verifiable details.'
          : 'Você pode ajudar o MinimoWiki expandindo este verbete com mais informações e referências.',
    };
  }

  // 3. Em construção / Under construction
  if (
    name === 'em construcao' ||
    name === 'construcao' ||
    name === 'under construction' ||
    name === 'inuse'
  ) {
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'In progress' : 'Em construção',
      title: isEn
        ? 'This article is currently under construction'
        : 'Este artigo encontra-se em construção',
      body: isEn
        ? 'The content is actively being written or reorganized and may undergo frequent revisions.'
        : 'O conteúdo está sendo redigido ou reorganizado ativamente e pode receber alterações recentes.',
    };
  }

  // 4. Carece de fontes / Sem fontes / Citation needed / Unreferenced
  if (
    name === 'carece de fontes' ||
    name === 'sem fontes' ||
    name === 'fontes' ||
    name === 'citation needed' ||
    name === 'unreferenced' ||
    name === 'cn'
  ) {
    const reason =
      pickNamed(parsed, ['motivo', 'reason', 'data', 'date']) ||
      parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Citations needed' : 'Carece de fontes',
      title: isEn
        ? 'This section or article needs additional citations for verification'
        : 'Este artigo ou seção carece de fontes fiáveis',
      body: reason
        ? isEn
          ? `Note: ${reason}. Please help improve this article by adding independent citations.`
          : `Nota: ${reason}. Colabore inserindo referências independentes que comprovem as afirmações.`
        : isEn
          ? 'Please help improve this article by adding reliable, independent citations.'
          : 'Colabore inserindo referências fiáveis e independentes que comprovem as informações apresentadas.',
    };
  }

  // 5. Desambiguação / Disambiguation
  if (
    name === 'desambiguacao' ||
    name === 'desambig' ||
    name === 'disambiguation' ||
    name === 'disambig'
  ) {
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Disambiguation' : 'Desambiguação',
      title: isEn
        ? 'Disambiguation page'
        : 'Esta é uma página de desambiguação',
      body: isEn
        ? 'This page lists articles associated with the same title. Follow the internal links below to reach the intended topic.'
        : 'Esta página lista artigos diferentes que compartilham o mesmo título. Utilize os links internos abaixo para ir ao tópico desejado.',
    };
  }

  // 6. Revisão / Cleanup
  if (
    name === 'revisao' ||
    name === 'em revisao' ||
    name === 'revisar' ||
    name === 'cleanup' ||
    name === 'wikificar'
  ) {
    const reason =
      pickNamed(parsed, ['motivo', 'reason', 'texto']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Editorial review' : 'Revisão',
      title: isEn
        ? 'This article may require editorial cleanup'
        : 'Este artigo necessita de revisão editorial',
      body:
        reason ||
        (isEn
          ? 'Review section formatting, internal links, and encyclopedic tone.'
          : 'Recomenda-se revisar a formatação em sintaxe Wiki, os vínculos internos e o estilo enciclopédico.'),
    };
  }

  // 7. Atualizar / Outdated
  if (name === 'atualizar' || name === 'desatualizado' || name === 'outdated') {
    const reason =
      pickNamed(parsed, ['motivo', 'reason', 'data', 'date']) ||
      parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Update needed' : 'Atualizar',
      title: isEn
        ? 'This article may contain outdated information'
        : 'Este artigo pode conter informações desatualizadas',
      body:
        reason ||
        (isEn
          ? 'Please update events, figures, or references to reflect current records.'
          : 'Atualize os dados, datas ou referências de acordo com os registros mais recentes.'),
    };
  }

  // 8. Generic Aviso / Notice / Ambox
  if (
    name === 'aviso' ||
    name === 'notice' ||
    name === 'ambox' ||
    name === 'caixa de aviso'
  ) {
    const rawTone = normalizeTemplateKey(
      pickNamed(parsed, ['tipo', 'type']) || 'info'
    );
    const tone: AmboxTone =
      rawTone === 'alerta' || rawTone === 'alert' || rawTone === 'perigo'
        ? 'alert'
        : rawTone === 'manutencao' ||
            rawTone === 'warning' ||
            rawTone === 'aviso'
          ? 'warning'
          : rawTone === 'nota' || rawTone === 'notice'
            ? 'notice'
            : 'info';
    const title =
      pickNamed(parsed, ['título', 'titulo', 'title']) ||
      parsed.positional[0] ||
      (isEn ? 'Editorial notice' : 'Aviso editorial');
    const body =
      pickNamed(parsed, ['texto', 'text', 'mensagem', 'body']) ||
      parsed.positional[1] ||
      '';
    return {
      kind: 'ambox',
      tone,
      badge: isEn ? 'Notice' : 'Aviso',
      title,
      body,
    };
  }

  // 9. Artigo principal / Main
  if (
    name === 'artigo principal' ||
    name === 'ver artigo principal' ||
    name === 'main'
  ) {
    const targets = parsed.positional.filter(Boolean);
    return {
      kind: 'hatnote',
      variant: 'main',
      targets: targets.length > 0 ? targets : [pickNamed(parsed, ['artigo', 'page']) || ''],
    };
  }

  // 10. Ver também / See also
  if (
    name === 'ver tambem' ||
    name === 'veja tambem' ||
    name === 'see also'
  ) {
    return {
      kind: 'hatnote',
      variant: 'seealso',
      targets: parsed.positional.filter(Boolean),
    };
  }

  // 11. Nota / Hatnote
  if (name === 'nota' || name === 'hatnote') {
    return {
      kind: 'hatnote',
      variant: 'note',
      targets: [],
      text:
        pickNamed(parsed, ['texto', 'text']) ||
        parsed.positional.join(' · '),
    };
  }

  // 12. Citação / Quote
  if (name === 'citacao' || name === 'quote' || name === 'cita') {
    const text =
      pickNamed(parsed, ['texto', 'text', 'citacao', 'quote']) ||
      parsed.positional[0] ||
      '';
    const author =
      pickNamed(parsed, ['autor', 'author']) || parsed.positional[1];
    const source =
      pickNamed(parsed, ['fonte', 'source', 'obra']) || parsed.positional[2];
    return {
      kind: 'quote',
      text,
      author,
      source,
    };
  }

  // 13. Citar web / Cite web / Citar
  if (
    name === 'citar web' ||
    name === 'cite web' ||
    name === 'citar livro' ||
    name === 'cite book' ||
    name === 'citar'
  ) {
    const title =
      pickNamed(parsed, ['título', 'titulo', 'title']) ||
      parsed.positional[0] ||
      (isEn ? 'Untitled reference' : 'Referência sem título');
    const url = pickNamed(parsed, ['url', 'link']) || parsed.positional[1];
    const author = pickNamed(parsed, ['autor', 'author']);
    const publisher = pickNamed(parsed, [
      'publicado',
      'publisher',
      'obra',
      'website',
    ]);
    const date = pickNamed(parsed, ['data', 'date', 'ano', 'year']);
    return {
      kind: 'citation',
      title,
      url,
      author,
      publisher,
      date,
    };
  }

  // 14. Referências / Reflist
  if (
    name === 'referencias' ||
    name === 'reflist' ||
    name === 'notas' ||
    name === 'references'
  ) {
    return {
      kind: 'references',
      title:
        pickNamed(parsed, ['título', 'titulo', 'title']) ||
        (isEn
          ? 'References and external sources cited in this article follow MinimoWiki verification and anti-tracking rules.'
          : 'As referências e fontes citadas nesta página seguem os filtros de segurança e remoção de rastreadores do MinimoWiki.'),
    };
  }

  // 15. Navbox / Navegação
  if (
    name === 'navbox' ||
    name === 'navegacao' ||
    name === 'caixa de navegacao'
  ) {
    const title =
      pickNamed(parsed, ['título', 'titulo', 'title']) ||
      parsed.positional[0] ||
      (isEn ? 'Related topics' : 'Tópicos relacionados');
    const rows: Array<{ group: string; items: string }> = [];
    for (let idx = 1; idx <= 12; idx += 1) {
      const group = pickNamed(parsed, [`grupo${idx}`, `group${idx}`]);
      const items = pickNamed(parsed, [`itens${idx}`, `items${idx}`, `lista${idx}`, `list${idx}`]);
      if (items) {
        rows.push({ group: group || String(idx), items });
      }
    }
    if (rows.length === 0 && parsed.positional.length > 1) {
      rows.push({
        group: isEn ? 'Links' : 'Links',
        items: parsed.positional.slice(1).join(' · '),
      });
    }
    return {
      kind: 'navbox',
      title,
      rows,
    };
  }

  return null;
}
