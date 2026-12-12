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
      variant: 'main' | 'seealso' | 'note' | 'distinguish' | 'redirect';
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
    }
  | {
      kind: 'coord';
      lat: string;
      lon: string;
      label: string;
    }
  | {
      kind: 'inline-text';
      text: string;
      title?: string;
    }
  | {
      kind: 'columns';
      cols: number;
      items: string[];
    };

export interface WikipediaTemplatePreset {
  id: string;
  category: 'notices' | 'boxes' | 'hatnotes' | 'citations' | 'admin' | 'bots';
  name: string;
  syntax: string;
  descriptionPt: string;
  descriptionEn: string;
  snippetPt: string;
  snippetEn: string;
}

export const WIKIPEDIA_TEMPLATE_PRESETS: WikipediaTemplatePreset[] = [
  // --- Caixas / Infocaixas / Formatação ---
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
    id: 'info-biografia',
    category: 'boxes',
    name: '{{Info/Biografia}}',
    syntax: '{{Info/Biografia|nome=...|nascimento=...|ocupação=...}}',
    descriptionPt: 'Infocaixa biográfica para personalidades, autores e cientistas.',
    descriptionEn: 'Biographical infobox for notable people.',
    snippetPt: `{{Info/Biografia
| título = Nome completo
| subtítulo = Ocupação principal
| imagem =
| legenda = Retrato ou registro
| Nascimento = Data e local de nascimento
| Nacionalidade = Nacionalidade
| Ocupação = Atuação ou profissão
| Obras notáveis = [[Obra principal]]
}}`,
    snippetEn: `{{Infobox person
| title = Full name
| subtitle = Main occupation
| image =
| caption = Portrait or record
| Birth = Birth date and place
| Nationality = Nationality
| Occupation = Role or profession
| Notable works = [[Notable Work]]
}}`,
  },
  {
    id: 'info-local',
    category: 'boxes',
    name: '{{Info/Local}}',
    syntax: '{{Info/Local|título=...|país=...|população=...}}',
    descriptionPt: 'Infocaixa geográfica para cidades, regiões ou países.',
    descriptionEn: 'Geographical settlement and location infobox.',
    snippetPt: `{{Info/Local
| título = Nome do local
| subtítulo = Divisão administrativa
| País = País ou território
| Região = Região ou estado
| Coordenadas = {{Coordenadas|lat=-23.5505|lon=-46.6333}}
| População = Estimativa populacional
}}`,
    snippetEn: `{{Infobox settlement
| title = Place name
| subtitle = Administrative division
| Country = Country or territory
| Region = Region or state
| Coordinates = {{Coord|lat=-23.5505|lon=-46.6333}}
| Population = Estimated population
}}`,
  },
  {
    id: 'info-obra',
    category: 'boxes',
    name: '{{Info/Obra}}',
    syntax: '{{Info/Obra|título=...|autor=...|ano=...}}',
    descriptionPt: 'Ficha lateral para livros, filmes, jogos ou softwares.',
    descriptionEn: 'Infobox for creative works, books, films, or software.',
    snippetPt: `{{Info/Obra
| título = Título da obra
| subtítulo = Gênero ou formato
| Autor = Nome do autor ou criador
| Lançamento = Ano de publicação
| Idioma = Português
| Editora = Publicação original
}}`,
    snippetEn: `{{Infobox work
| title = Work title
| subtitle = Genre or format
| Author = Creator or author
| Released = Publication year
| Language = English
| Publisher = Original publisher
}}`,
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
    id: 'coordenadas',
    category: 'boxes',
    name: '{{Coordenadas}}',
    syntax: '{{Coordenadas|lat=...|lon=...}}',
    descriptionPt: 'Exibe coordenadas geográficas formatadas (latitude/longitude).',
    descriptionEn: 'Displays formatted geographic coordinates.',
    snippetPt: '{{Coordenadas|lat=-23.5505|lon=-46.6333}}',
    snippetEn: '{{Coord|lat=-23.5505|lon=-46.6333}}',
  },
  {
    id: 'nascimento-idade',
    category: 'boxes',
    name: '{{Nascimento e idade}}',
    syntax: '{{Nascimento e idade|ano|mês|dia}}',
    descriptionPt: 'Formata data de nascimento e calcula a idade atual.',
    descriptionEn: 'Formats birth date and automatically computes age.',
    snippetPt: '{{Nascimento e idade|1990|5|15}}',
    snippetEn: '{{Birth date and age|1990|5|15}}',
  },
  {
    id: 'colunas',
    category: 'boxes',
    name: '{{Colunas}}',
    syntax: '{{Colunas|colunas=2|itens=Item A; Item B; Item C}}',
    descriptionPt: 'Organiza uma lista de tópicos em múltiplas colunas.',
    descriptionEn: 'Arranges a list of items across multiple columns.',
    snippetPt:
      '{{Colunas|colunas=2|itens=[[Item 1]]; [[Item 2]]; [[Item 3]]; [[Item 4]]}}',
    snippetEn:
      '{{Columns|cols=2|items=[[Item 1]]; [[Item 2]]; [[Item 3]]; [[Item 4]]}}',
  },

  // --- Avisos e Manutenção ---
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
    id: 'fonte-primaria',
    category: 'notices',
    name: '{{Fonte primária}}',
    syntax: '{{Fonte primária}}',
    descriptionPt: 'Sinaliza dependência excessiva de fontes primárias.',
    descriptionEn: 'Flags heavy reliance on primary sources.',
    snippetPt: '{{Fonte primária}}',
    snippetEn: '{{Primary sources}}',
  },
  {
    id: 'parcial',
    category: 'notices',
    name: '{{Parcial}}',
    syntax: '{{Parcial|motivo=...}}',
    descriptionPt: 'Contesta a neutralidade do ponto de vista (NPOV).',
    descriptionEn: 'Flags neutrality / point-of-view disputes (NPOV).',
    snippetPt: '{{Parcial|motivo=Verificar imparcialidade e tom enciclopédico}}',
    snippetEn: '{{NPOV|reason=Verify neutral point of view and tone}}',
  },
  {
    id: 'contextualizar',
    category: 'notices',
    name: '{{Contextualizar}}',
    syntax: '{{Contextualizar}}',
    descriptionPt: 'Indica que a introdução carece de contexto claro para o leitor.',
    descriptionEn: 'Indicates the lead needs clearer context.',
    snippetPt: '{{Contextualizar}}',
    snippetEn: '{{Context}}',
  },
  {
    id: 'wikificar',
    category: 'notices',
    name: '{{Wikificar}}',
    syntax: '{{Wikificar|motivo=...}}',
    descriptionPt: 'Solicita conversão de texto bruto ou links para sintaxe Wiki.',
    descriptionEn: 'Requests formatting raw prose/URLs into Wiki syntax.',
    snippetPt: '{{Wikificar|motivo=Converter links externos e formatar seções}}',
    snippetEn: '{{Wikify|reason=Format sections and internal links}}',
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
    id: 'fusao',
    category: 'notices',
    name: '{{Fusão}}',
    syntax: '{{Fusão|página=...}}',
    descriptionPt: 'Propõe fundir o artigo com outro verbete semelhante.',
    descriptionEn: 'Proposes merging this article with another page.',
    snippetPt: '{{Fusão|página=Artigo semelhante}}',
    snippetEn: '{{Merge|page=Similar article}}',
  },
  {
    id: 'traduzir',
    category: 'notices',
    name: '{{Traduzir}}',
    syntax: '{{Traduzir|idioma=...}}',
    descriptionPt: 'Marca tradução incompleta ou pendente de revisão linguística.',
    descriptionEn: 'Marks an incomplete or rough translation.',
    snippetPt: '{{Traduzir|idioma=Inglês}}',
    snippetEn: '{{Rough translation|language=Portuguese}}',
  },
  {
    id: 'evento-atual',
    category: 'notices',
    name: '{{Evento atual}}',
    syntax: '{{Evento atual}}',
    descriptionPt: 'Avisa sobre tema em desenvolvimento rápido ou recente.',
    descriptionEn: 'Flags a current event with rapidly changing facts.',
    snippetPt: '{{Evento atual}}',
    snippetEn: '{{Current}}',
  },
  {
    id: 'spoiler',
    category: 'notices',
    name: '{{Spoiler}}',
    syntax: '{{Spoiler}}',
    descriptionPt: 'Alerta para revelações importantes sobre enredo de obra.',
    descriptionEn: 'Warns readers of plot revelations ahead.',
    snippetPt: '{{Spoiler}}',
    snippetEn: '{{Spoiler}}',
  },
  {
    id: 'sem-saida',
    category: 'notices',
    name: '{{Sem saída}}',
    syntax: '{{Sem saída}}',
    descriptionPt: 'Identifica artigo sem links internos para outros verbetes.',
    descriptionEn: 'Flags a dead-end article with no internal links.',
    snippetPt: '{{Sem saída}}',
    snippetEn: '{{Dead end}}',
  },
  {
    id: 'orfao',
    category: 'notices',
    name: '{{Órfão}}',
    syntax: '{{Órfão}}',
    descriptionPt: 'Marca página com poucos ou nenhum artigo apontando para ela.',
    descriptionEn: 'Marks an orphan page with few incoming links.',
    snippetPt: '{{Órfão}}',
    snippetEn: '{{Orphan}}',
  },
  {
    id: 'sem-imagem',
    category: 'notices',
    name: '{{Sem imagem}}',
    syntax: '{{Sem imagem}}',
    descriptionPt: 'Solicita adição de imagem ou ilustração pertinente ao verbete.',
    descriptionEn: 'Requests a relevant image or diagram for the article.',
    snippetPt: '{{Sem imagem}}',
    snippetEn: '{{Image requested}}',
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

  // --- Remissivas e Notas de Topo ---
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
    id: 'distinguir',
    category: 'hatnotes',
    name: '{{Distinguir}}',
    syntax: '{{Distinguir|Página semelhante}}',
    descriptionPt: 'Esclarece que o título não deve ser confundido com outro.',
    descriptionEn: 'Clarifies not to confuse this article with another.',
    snippetPt: '{{Distinguir|Outro termo semelhante}}',
    snippetEn: '{{Distinguish|Another similar term}}',
  },
  {
    id: 'redireciona',
    category: 'hatnotes',
    name: '{{Redireciona}}',
    syntax: '{{Redireciona|Termo|Desambiguação}}',
    descriptionPt: 'Informa que um termo secundário redireciona para este verbete.',
    descriptionEn: 'Notes that a related term redirects to this page.',
    snippetPt: '{{Redireciona|Sigla ou sinônimo|Desambiguação}}',
    snippetEn: '{{Redirect|Alternate term|Disambiguation}}',
  },

  // --- Citações e Referências ---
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
    id: 'citar-livro',
    category: 'citations',
    name: '{{Citar livro}}',
    syntax: '{{Citar livro|título=...|autor=...|editora=...|ano=...}}',
    descriptionPt: 'Formata referência bibliográfica de livro ou monografia.',
    descriptionEn: 'Formats bibliographic citation for a printed or digital book.',
    snippetPt:
      '{{Citar livro|título=Título do livro|autor=Sobrenome, Nome|publicado=Editora|data=2025}}',
    snippetEn:
      '{{Cite book|title=Book title|author=Last, First|publisher=Publisher|date=2025}}',
  },
  {
    id: 'citar-periodico',
    category: 'citations',
    name: '{{Citar periódico}}',
    syntax: '{{Citar periódico|título=...|autor=...|periódico=...|data=...}}',
    descriptionPt: 'Referência a artigo científico, revista ou jornal.',
    descriptionEn: 'Formats citation to a journal, academic paper, or newspaper.',
    snippetPt:
      '{{Citar periódico|título=Título do estudo|autor=Pesquisador|publicado=Revista Científica|data=2026}}',
    snippetEn:
      '{{Cite journal|title=Study title|author=Researcher|publisher=Scientific Journal|date=2026}}',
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

  // --- Administração ---
  {
    id: 'protegida',
    category: 'admin',
    name: '{{Protegida}}',
    syntax: '{{Protegida|nível=administradores|motivo=...}}',
    descriptionPt: 'Sinaliza proteção administrativa contra edições nesta página.',
    descriptionEn: 'Indicates administrative edit protection on this page.',
    snippetPt:
      '{{Protegida|nível=administradores|motivo=Preservação contra edições indevidas ou vandalismo recorrente}}',
    snippetEn:
      '{{Protected|level=administrators|reason=Protected against vandalism or edit warring}}',
  },
  {
    id: 'er',
    category: 'admin',
    name: '{{ER}}',
    syntax: '{{ER|regra=...|motivo=...}}',
    descriptionPt: 'Proposta de Eliminação Rápida por critérios administrativos.',
    descriptionEn: 'Flags page for speedy deletion review by staff.',
    snippetPt:
      '{{ER|regra=ER-1|motivo=Página de teste ou conteúdo sem finalidade enciclopédica}}',
    snippetEn:
      '{{Speedy deletion|rule=G1|reason=Test page or non-encyclopedic content}}',
  },
  {
    id: 'esr',
    category: 'admin',
    name: '{{ESR}}',
    syntax: '{{ESR|motivo=...|prazo=...}}',
    descriptionPt: 'Eliminação Semirrápida para páginas sem notoriedade ou fontes.',
    descriptionEn: 'Proposed deletion (PROD) notice with review justification.',
    snippetPt:
      '{{ESR|motivo=Ausência de fontes independentes que comprovem relevância|prazo=7 dias}}',
    snippetEn:
      '{{PROD|reason=Lacks independent reliable sources establishing notability|term=7 days}}',
  },
  {
    id: 'ec',
    category: 'admin',
    name: '{{EC}}',
    syntax: '{{EC|motivo=...|discussão=...}}',
    descriptionPt: 'Indica discussão aberta de Eliminação por Consenso.',
    descriptionEn: 'Marks a page under community deletion discussion (AfD).',
    snippetPt:
      '{{EC|motivo=Avaliação comunitária de permanência do verbete|discussão=Aberto}}',
    snippetEn:
      '{{AfD|reason=Community discussion regarding article retention|discussion=Open}}',
  },
  {
    id: 'bloqueado',
    category: 'admin',
    name: '{{Bloqueado}}',
    syntax: '{{Bloqueado|usuário=...|duração=...|motivo=...}}',
    descriptionPt: 'Registro administrativo de bloqueio na página do usuário.',
    descriptionEn: 'Administrative notice of account block on user talk page.',
    snippetPt:
      '{{Bloqueado|usuário=Nome do editor|duração=24 horas|motivo=Descumprimento das normas editoriais}}',
    snippetEn:
      '{{Blocked|user=Editor name|duration=24 hours|reason=Violation of editorial policies}}',
  },
  {
    id: 'fantoche',
    category: 'admin',
    name: '{{Fantoche}}',
    syntax: '{{Fantoche|mestre=...|status=em investigação}}',
    descriptionPt: 'Marca suspeita ou confirmação de contas múltiplas (fantoches).',
    descriptionEn: 'Marks suspected or confirmed sockpuppet account check.',
    snippetPt:
      '{{Fantoche|mestre=Conta principal|status=Em verificação administrativa}}',
    snippetEn:
      '{{Sockpuppet|master=Primary account|status=Under administrative investigation}}',
  },
  {
    id: 'vda',
    category: 'admin',
    name: '{{VDA}}',
    syntax: '{{VDA|motivo=...|fonte=...}}',
    descriptionPt: 'Alerta de suspeita de Violação de Direitos Autorais (plágio).',
    descriptionEn: 'Flags potential copyright violation requiring admin review.',
    snippetPt:
      '{{VDA|motivo=Texto com indícios de reprodução literal sem licença livre|fonte=A verificar}}',
    snippetEn:
      '{{Copyvio|reason=Potential unattributed copy-paste requiring review|source=To check}}',
  },
  {
    id: 'vandalismo',
    category: 'admin',
    name: '{{Vandalismo}}',
    syntax: '{{Vandalismo|página=...|nível=aviso}}',
    descriptionPt: 'Notificação formal contra edições destrutivas ou spam.',
    descriptionEn: 'Formal administrative warning against vandalism or spam.',
    snippetPt:
      '{{Vandalismo|página=Artigo afetado|nível=Primeiro aviso formal}}',
    snippetEn:
      '{{Uw-vandalism|page=Affected article|level=First formal warning}}',
  },
  {
    id: 'aviso-admin',
    category: 'admin',
    name: '{{Aviso administrativo}}',
    syntax: '{{Aviso administrativo|título=...|texto=...}}',
    descriptionPt: 'Comunicado oficial de administrador ou burocrata.',
    descriptionEn: 'Official notice published by administrator or bureaucrat.',
    snippetPt:
      '{{Aviso administrativo|título=Determinação da Administração|texto=Descreva aqui a deliberação ou orientação administrativa aplicável.}}',
    snippetEn:
      '{{Admin notice|title=Administrative Determination|text=Describe the applicable administrative decision or guidance here.}}',
  },
  {
    id: 'discussao-encerrada',
    category: 'admin',
    name: '{{Discussão encerrada}}',
    syntax: '{{Discussão encerrada|resultado=...}}',
    descriptionPt: 'Sinaliza conclusão e arquivamento de debate administrativo.',
    descriptionEn: 'Marks a closed and archived administrative discussion.',
    snippetPt:
      '{{Discussão encerrada|resultado=Consenso registrado pela administração}}',
    snippetEn:
      '{{Closed discussion|result=Consensus recorded by administration}}',
  },

  // --- Bots ---
  {
    id: 'bot',
    category: 'bots',
    name: '{{Bot}}',
    syntax: '{{Bot|nome=...|operador=...|função=...|status=ativo}}',
    descriptionPt: 'Caixa identificadora oficial de conta ou módulo de bot.',
    descriptionEn: 'Official identification box for an automated wiki bot.',
    snippetPt:
      '{{Bot|nome=MinimoBot|operador=Administração|função=Auditoria automática de qualidade e referências|status=Ativo}}',
    snippetEn:
      '{{Bot|name=MinimoBot|operator=Administration|function=Automated quality and citation auditing|status=Active}}',
  },
  {
    id: 'aviso-bot',
    category: 'bots',
    name: '{{Aviso-bot}}',
    syntax: '{{Aviso-bot|bot=...|artigo=...|motivo=...|predefinição=...}}',
    descriptionPt: 'Caixa padrão de notificação emitida automaticamente por bots.',
    descriptionEn: 'Standard automated notice box posted by verification bots.',
    snippetPt:
      '{{Aviso-bot|bot=FonteBot|artigo=[[Artigo]]|motivo=Artigo sem referências verificáveis|predefinição={{Carece de fontes}}}}',
    snippetEn:
      '{{Bot notice|bot=FonteBot|article=[[Article]]|reason=Article missing verifiable references|template={{Unreferenced}}}}',
  },
  {
    id: 'verificado-por-bot',
    category: 'bots',
    name: '{{Verificado por bot}}',
    syntax: '{{Verificado por bot|bot=...|data=...|resultado=conforme}}',
    descriptionPt: 'Registro de auditoria automática concluída sem irregularidades.',
    descriptionEn: 'Records automated bot verification passed without issues.',
    snippetPt:
      '{{Verificado por bot|bot=MinimoBot|data={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}|resultado=Conforme}}',
    snippetEn:
      '{{Bot verified|bot=MinimoBot|date={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}|result=Passed}}',
  },
  {
    id: 'bot-manutencao',
    category: 'bots',
    name: '{{Bot-manutenção}}',
    syntax: '{{Bot-manutenção|bot=...|regra=...|ação=...}}',
    descriptionPt: 'Sinaliza intervenção automatizada de manutenção por bot.',
    descriptionEn: 'Flags automated maintenance intervention by a bot.',
    snippetPt:
      '{{Bot-manutenção|bot=FormataBot|regra=Sintaxe Wiki|ação=Inserção de marcação de revisão automática}}',
    snippetEn:
      '{{Bot maintenance|bot=FormataBot|rule=Wiki syntax|action=Automated cleanup tag inserted}}',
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
  const langUpper = (context.lang ?? 'PT').toUpperCase();
  const isPt = langUpper === 'PT';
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

  const pageTitle = context.pageTitle?.trim() || 'MinimoWiki';
  const yyyy = String(now.getFullYear());
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');

  const replacements: Record<string, string> = {
    sitename: 'MinimoWiki',
    pagename: pageTitle,
    pagenamee: encodeURIComponent(pageTitle.replace(/\s+/g, '_')),
    sitelang: langUpper,
    idioma: langUpper,
    currentyear: yyyy,
    revisionyear: yyyy,
    anoatual: yyyy,
    currentmonth: mm,
    currentmonthname: isPt
      ? monthNamesPt[now.getMonth()]
      : monthNamesEn[now.getMonth()],
    mesatual: monthNamesPt[now.getMonth()],
    currentday: String(now.getDate()),
    diaatual: String(now.getDate()),
    currenttimestamp: `${yyyy}${mm}${dd}${hh}${min}${ss}`,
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

function formatBirthDateAndAge(
  yearStr: string | undefined,
  monthStr: string | undefined,
  dayStr: string | undefined,
  isEn: boolean
): string | null {
  const y = Number(yearStr);
  const m = Number(monthStr);
  const d = Number(dayStr);
  if (
    !Number.isInteger(y) ||
    !Number.isInteger(m) ||
    !Number.isInteger(d) ||
    m < 1 ||
    m > 12 ||
    d < 1 ||
    d > 31
  ) {
    return null;
  }
  const now = new Date();
  let age = now.getFullYear() - y;
  if (
    now.getMonth() + 1 < m ||
    (now.getMonth() + 1 === m && now.getDate() < d)
  ) {
    age -= 1;
  }
  const monthsPt = [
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
  const monthsEn = [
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
  const datePart = isEn
    ? `${monthsEn[m - 1]} ${d}, ${y}`
    : `${d} de ${monthsPt[m - 1]} de ${y}`;
  if (age >= 0 && age <= 150) {
    return isEn ? `${datePart} (age ${age})` : `${datePart} (${age} anos)`;
  }
  return datePart;
}

export function resolveBuiltInTemplate(
  parsed: ParsedTemplateCall,
  lang = 'PT'
): ResolvedTemplateModel | null {
  const name = parsed.normalizedName;
  const isEn = lang.toUpperCase() === 'EN';

  // 1. Infobox / Caixa de informação (inclui Info/Biografia, Info/Local, Info/Obra, etc.)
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

  // 4. Carece de fontes / Sem fontes / Unreferenced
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

  // 4b. Fonte primária / Primary sources
  if (
    name === 'fonte primaria' ||
    name === 'fontes primarias' ||
    name === 'primary sources'
  ) {
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Primary sources' : 'Fonte primária',
      title: isEn
        ? 'This article relies excessively on references to primary sources'
        : 'Este artigo depende excessivamente de fontes primárias',
      body: isEn
        ? 'Please improve this article by adding secondary or tertiary reliable independent sources.'
        : 'Melhore este verbete acrescentando referências secundárias ou terciárias independentes.',
    };
  }

  // 4c. Parcial / NPOV
  if (
    name === 'parcial' ||
    name === 'npov' ||
    name === 'ponto de vista' ||
    name === 'pov'
  ) {
    const reason =
      pickNamed(parsed, ['motivo', 'reason', 'texto']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Neutrality' : 'Parcial',
      title: isEn
        ? 'The neutrality of this article is disputed'
        : 'A imparcialidade deste artigo foi contestada',
      body:
        reason ||
        (isEn
          ? 'Please ensure the text reflects a neutral, encyclopedic point of view without promotional claims.'
          : 'Verifique se a redação mantém ponto de vista neutro, sem adjetivação promocional ou opinativa.'),
    };
  }

  // 4d. Contextualizar / Context
  if (name === 'contextualizar' || name === 'context' || name === 'sem contexto') {
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Context' : 'Contextualizar',
      title: isEn
        ? 'This article provides insufficient context for readers'
        : 'Este artigo necessita de maior contextualização inicial',
      body: isEn
        ? 'Clarify the topic scope, time period, and subject definition in the opening paragraph.'
        : 'Esclareça na introdução o escopo, a definição e o contexto histórico ou temático do assunto.',
    };
  }

  // 4e. Wikificar / Wikify
  if (name === 'wikificar' || name === 'wikify' || name === 'reciclagem') {
    const reason =
      pickNamed(parsed, ['motivo', 'reason', 'texto']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Wikify' : 'Wikificar',
      title: isEn
        ? 'This article requires Wiki syntax formatting'
        : 'Este artigo precisa ser formatado no padrão Wiki',
      body:
        reason ||
        (isEn
          ? 'Organize headings, internal links ([[Page]]), and clean references using Wiki markup.'
          : 'Organize seções (== Título ==), links internos ([[Página]]) e referências padronizadas.'),
    };
  }

  // 4f. Fusão / Merge
  if (
    name === 'fusao' ||
    name === 'fundir' ||
    name === 'fundir com' ||
    name === 'merge'
  ) {
    const target =
      pickNamed(parsed, ['pagina', 'page', 'artigo', 'com']) ||
      parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Merge' : 'Fusão',
      title: isEn
        ? 'It has been suggested that this article be merged'
        : 'Foi proposta a fusão deste artigo',
      body: target
        ? isEn
          ? `Suggested merge target: [[${target}]]. Discuss before unifying overlapping content.`
          : `Sugestão de fusão com [[${target}]]. Avalie a unificação dos conteúdos redundantes.`
        : isEn
          ? 'Content may overlap with another existing article.'
          : 'O conteúdo pode coincidir com outro verbete já existente.',
    };
  }

  // 4g. Traduzir / Rough translation
  if (name === 'traduzir' || name === 'traducao' || name === 'rough translation') {
    const fromLang =
      pickNamed(parsed, ['idioma', 'language', 'lingua']) ||
      parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Translation' : 'Traduzir',
      title: isEn
        ? 'This article may need translation review'
        : 'Este artigo contém tradução incompleta ou a revisar',
      body: fromLang
        ? isEn
          ? `Source language: ${fromLang}. Review terminology and fluency.`
          : `Idioma de origem: ${fromLang}. Revise a terminologia e a fluência da redação.`
        : isEn
          ? 'Review terminology and sentence clarity against the original source.'
          : 'Revise a terminologia técnica e a clareza do texto traduzido.',
    };
  }

  // 4h. Evento atual / Evento futuro / Current
  if (
    name === 'evento atual' ||
    name === 'evento futuro' ||
    name === 'current' ||
    name === 'future'
  ) {
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Current event' : 'Evento atual',
      title: isEn
        ? 'This article documents a current or developing event'
        : 'Este artigo trata de um evento recente ou em desenvolvimento',
      body: isEn
        ? 'Information may change rapidly as verified developments are published.'
        : 'As informações podem mudar rapidamente conforme novos dados verificados forem divulgados.',
    };
  }

  // 4i. Spoiler
  if (name === 'spoiler' || name === 'revelacoes sobre o enredo') {
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: 'Spoiler',
      title: isEn
        ? 'Plot details and spoilers follow'
        : 'Aviso: revelações sobre o enredo adiante',
      body: isEn
        ? 'The following sections may disclose key plot twists or endings of the work.'
        : 'As seções a seguir podem revelar acontecimentos decisivos ou o desfecho da obra.',
    };
  }

  // 4j. Sem saída / Dead end
  if (name === 'sem saida' || name === 'dead end' || name === 'deadend') {
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Dead end' : 'Sem saída',
      title: isEn
        ? 'This article has few or no links to other articles'
        : 'Este artigo não possui links internos para outras páginas',
      body: isEn
        ? 'Add relevant [[internal links]] connecting key concepts to other MinimoWiki pages.'
        : 'Adicione vínculos internos ([[Página]]) conectando conceitos importantes a outros verbetes.',
    };
  }

  // 4k. Órfão / Orphan
  if (name === 'orfao' || name === 'orphan') {
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Orphan' : 'Órfão',
      title: isEn
        ? 'This article is an orphan'
        : 'Este artigo é uma página órfã',
      body: isEn
        ? 'Few or no other articles link to this page. Consider adding links from related entries.'
        : 'Poucos ou nenhum outro verbete aponta para esta página. Inclua remissões em artigos relacionados.',
    };
  }

  // 4l. Sem imagem / Image requested
  if (name === 'sem imagem' || name === 'image requested' || name === 'foto') {
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Image needed' : 'Sem imagem',
      title: isEn
        ? 'This article would benefit from an illustration or photograph'
        : 'Este artigo necessita de imagem ou ilustração',
      body: isEn
        ? 'Include a verified external image URL using Wikimedia-safe links in Markdown syntax.'
        : 'Adicione uma imagem externa verificada e permitida pela política do portal.',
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
    name === 'cleanup'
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

  // 8. Pré-definições de Administração
  if (
    name === 'protegida' ||
    name === 'pagina protegida' ||
    name === 'protected' ||
    name === 'pp' ||
    name === 'semi protegida'
  ) {
    const level =
      pickNamed(parsed, ['nivel', 'nível', 'level']) ||
      (isEn ? 'administrators' : 'administradores');
    const reason =
      pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Protected' : 'Protegida',
      title: isEn
        ? `This page is protected (${level})`
        : `Esta página encontra-se protegida (${level})`,
      body:
        reason ||
        (isEn
          ? 'Only authorized staff may edit this page while protection remains active.'
          : 'Apenas administradores ou burocratas podem editar esta página enquanto a proteção estiver ativa.'),
    };
  }

  if (
    name === 'er' ||
    name === 'eliminacao rapida' ||
    name === 'speedy deletion' ||
    name === 'db'
  ) {
    const rule = pickNamed(parsed, ['regra', 'rule', 'criterio']);
    const reason =
      pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Speedy deletion' : 'ER · Eliminação rápida',
      title: isEn
        ? 'Nominated for speedy deletion'
        : 'Página proposta para Eliminação Rápida (ER)',
      body: [
        rule ? (isEn ? `Rule: ${rule}` : `Regra: ${rule}`) : '',
        reason ||
          (isEn
            ? 'Pending immediate administrative review.'
            : 'Aguardando verificação e deliberação administrativa.'),
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (
    name === 'esr' ||
    name === 'eliminacao semirapida' ||
    name === 'eliminacao semirrápida' ||
    name === 'proposta de eliminacao' ||
    name === 'prod'
  ) {
    const reason =
      pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    const term = pickNamed(parsed, ['prazo', 'term', 'data']);
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'PROD' : 'ESR · Eliminação semirrápida',
      title: isEn
        ? 'Proposed deletion (PROD)'
        : 'Proposta de Eliminação Semirrápida (ESR)',
      body: [
        reason ||
          (isEn
            ? 'This page does not currently meet inclusion or sourcing criteria.'
            : 'Esta página pode ser eliminada caso não apresente fontes ou relevância enciclopédica.'),
        term ? (isEn ? `Review window: ${term}` : `Prazo: ${term}`) : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (
    name === 'ec' ||
    name === 'eliminacao por consenso' ||
    name === 'pe' ||
    name === 'afd'
  ) {
    const reason =
      pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    const disc = pickNamed(parsed, ['discussao', 'discussão', 'discussion']);
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'AfD' : 'EC · Consenso',
      title: isEn
        ? 'This article is under deletion discussion'
        : 'Este artigo está em discussão de Eliminação por Consenso',
      body: [
        reason ||
          (isEn
            ? 'Editorial consensus will determine whether to keep or delete this entry.'
            : 'A permanência ou remoção deste verbete será decidida por consenso editorial.'),
        disc ? (isEn ? `Status: ${disc}` : `Situação: ${disc}`) : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (
    name === 'bloqueado' ||
    name === 'usuario bloqueado' ||
    name === 'aviso de bloqueio' ||
    name === 'blocked'
  ) {
    const user = pickNamed(parsed, ['usuario', 'usuário', 'user']);
    const duration = pickNamed(parsed, ['duracao', 'duração', 'duration']);
    const reason =
      pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Account blocked' : 'Conta bloqueada',
      title: user
        ? isEn
          ? `Editorial block applied to ${user}`
          : `Bloqueio administrativo aplicado a ${user}`
        : isEn
          ? 'Administrative editorial block'
          : 'Aviso administrativo de bloqueio',
      body: [
        duration ? (isEn ? `Duration: ${duration}` : `Duração: ${duration}`) : '',
        reason ? (isEn ? `Reason: ${reason}` : `Motivo: ${reason}`) : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (
    name === 'fantoche' ||
    name === 'sockpuppet' ||
    name === 'verificacao de contas'
  ) {
    const master = pickNamed(parsed, ['mestre', 'master', 'conta']);
    const status = pickNamed(parsed, ['status', 'situacao', 'situação']);
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Sockpuppet check' : 'Verificação de contas',
      title: isEn
        ? 'Account verification / multiple-account notice'
        : 'Registro de verificação de contas (fantoches)',
      body: [
        master ? (isEn ? `Primary account: ${master}` : `Conta principal: ${master}`) : '',
        status ||
          (isEn
            ? 'Reviewed by CheckUser / administration.'
            : 'Caso analisado na verificação administrativa de contas.'),
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (
    name === 'vda' ||
    name === 'direitos autorais' ||
    name === 'copyright' ||
    name === 'copyvio'
  ) {
    const reason =
      pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    const source = pickNamed(parsed, ['fonte', 'source', 'url']);
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Copyright' : 'VDA · Direitos autorais',
      title: isEn
        ? 'Suspected copyright infringement'
        : 'Suspeita de Violação de Direitos Autorais (VDA)',
      body: [
        reason ||
          (isEn
            ? 'Text may infringe copyright or reproduce restricted material without attribution.'
            : 'O conteúdo apresenta indícios de cópia sem licença livre e aguarda revisão editorial.'),
        source ? (isEn ? `Source: ${source}` : `Referência: ${source}`) : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (
    name === 'vandalismo' ||
    name === 'aviso vandalismo' ||
    name === 'uw vandalism'
  ) {
    const page = pickNamed(parsed, ['pagina', 'página', 'page']);
    const level = pickNamed(parsed, ['nivel', 'nível', 'level']);
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Vandalism warning' : 'Aviso de vandalismo',
      title: isEn
        ? 'Notice regarding unconstructive edits'
        : 'Aviso contra edições impróprias ou vandalismo',
      body: [
        page ? (isEn ? `Page: ${page}` : `Página: ${page}`) : '',
        level ? (isEn ? `Level: ${level}` : `Nível: ${level}`) : '',
        isEn
          ? 'Please refrain from destructive edits, blanking, or promotional spam.'
          : 'Evite edições destrutivas, apagamento injustificado ou inserção de spam.',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (
    name === 'aviso administrativo' ||
    name === 'decisao administrativa' ||
    name === 'admin notice'
  ) {
    const title =
      pickNamed(parsed, ['titulo', 'título', 'title']) ||
      (isEn ? 'Administrative notice' : 'Comunicado da Administração');
    const body =
      pickNamed(parsed, ['texto', 'text', 'decisao', 'decisão']) ||
      parsed.positional[0] ||
      '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Administration' : 'Administração',
      title,
      body,
    };
  }

  if (
    name === 'discussao encerrada' ||
    name === 'arquivo' ||
    name === 'closed discussion'
  ) {
    const result =
      pickNamed(parsed, ['resultado', 'result']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Archived' : 'Encerrada',
      title: isEn
        ? 'Administrative discussion closed'
        : 'Discussão encerrada e arquivada',
      body:
        result ||
        (isEn
          ? 'Do not modify this archived decision record.'
          : 'Este debate foi encerrado pela administração; preserve o registro histórico.'),
    };
  }

  // 9. Pré-definições de Bots
  if (name === 'bot') {
    const botName =
      pickNamed(parsed, ['nome', 'name', 'bot']) ||
      parsed.positional[0] ||
      'MinimoBot';
    const operator =
      pickNamed(parsed, ['operador', 'operator']) ||
      (isEn ? 'Administration' : 'Administração');
    const fn =
      pickNamed(parsed, ['funcao', 'função', 'function', 'tarefa', 'task']) ||
      (isEn
        ? 'Automated editorial maintenance and verification'
        : 'Manutenção e auditoria automatizada de artigos');
    const status =
      pickNamed(parsed, ['status', 'situacao', 'situação']) ||
      (isEn ? 'Active' : 'Ativo');
    return {
      kind: 'ambox',
      tone: 'info',
      badge: 'Bot',
      title: `${botName} · ${isEn ? 'Automated Bot' : 'Conta de Bot Automatizado'}`,
      body: `${isEn ? 'Operator' : 'Operador'}: ${operator} · ${isEn ? 'Task' : 'Função'}: ${fn} · Status: ${status}`,
    };
  }

  if (
    name === 'aviso bot' ||
    name === 'bot notice' ||
    name === 'notificacao automatica'
  ) {
    const botName =
      pickNamed(parsed, ['bot', 'autor']) || 'MinimoBot';
    const article = pickNamed(parsed, ['artigo', 'article', 'pagina', 'página']);
    const reason =
      pickNamed(parsed, ['motivo', 'reason', 'texto']) || parsed.positional[0];
    const tpl = pickNamed(parsed, ['predefinicao', 'predefinição', 'template']);
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Bot notice' : 'Aviso automático de Bot',
      title: article
        ? `${botName} — ${article}`
        : isEn
          ? `Automated verification by ${botName}`
          : `Aviso automático de verificação (${botName})`,
      body: [
        reason || '',
        tpl
          ? isEn
            ? `Template added to article: ${tpl}`
            : `Predefinição inserida no artigo: ${tpl}`
          : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'verificado por bot' || name === 'bot verified' || name === 'bot ok') {
    const botName = pickNamed(parsed, ['bot']) || 'MinimoBot';
    const date = pickNamed(parsed, ['data', 'date']);
    const result =
      pickNamed(parsed, ['resultado', 'result']) ||
      (isEn ? 'Passed' : 'Conforme');
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Bot checked' : 'Verificado por bot',
      title: isEn
        ? `Automated audit completed by ${botName}`
        : `Verificação automática concluída por ${botName}`,
      body: [
        `${isEn ? 'Result' : 'Resultado'}: ${result}`,
        date ? `${isEn ? 'Date' : 'Data'}: ${date}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'bot manutencao' || name === 'bot maintenance') {
    const botName = pickNamed(parsed, ['bot']) || 'MinimoBot';
    const rule = pickNamed(parsed, ['regra', 'rule']);
    const action = pickNamed(parsed, ['acao', 'ação', 'action']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Bot maintenance' : 'Bot · Manutenção',
      title: isEn
        ? `Automated bot maintenance (${botName})`
        : `Intervenção automática de manutenção (${botName})`,
      body: [
        rule ? `${isEn ? 'Rule' : 'Regra'}: ${rule}` : '',
        action ? `${isEn ? 'Action' : 'Ação'}: ${action}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  // 10. Generic Aviso / Notice / Ambox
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

  // 11. Artigo principal / Main
  if (
    name === 'artigo principal' ||
    name === 'ver artigo principal' ||
    name === 'main'
  ) {
    const targets = parsed.positional.filter(Boolean);
    return {
      kind: 'hatnote',
      variant: 'main',
      targets:
        targets.length > 0
          ? targets
          : [pickNamed(parsed, ['artigo', 'page']) || ''],
    };
  }

  // 12. Ver também / See also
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

  // 13. Nota / Hatnote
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

  // 14. Distinguir / Distinguish
  if (name === 'distinguir' || name === 'distinguish' || name === 'nao confundir') {
    const targets = parsed.positional.filter(Boolean);
    const namedTarget = pickNamed(parsed, ['pagina', 'página', 'page', 'artigo']);
    return {
      kind: 'hatnote',
      variant: 'distinguish',
      targets: targets.length > 0 ? targets : namedTarget ? [namedTarget] : [],
    };
  }

  // 15. Redireciona / Redirect
  if (name === 'redireciona' || name === 'redirect' || name === 'redir') {
    const term =
      pickNamed(parsed, ['termo', 'term']) || parsed.positional[0] || '';
    const target =
      pickNamed(parsed, ['pagina', 'página', 'page', 'destino']) ||
      parsed.positional[1] ||
      'Desambiguação';
    return {
      kind: 'hatnote',
      variant: 'redirect',
      targets: [target],
      text: term,
    };
  }

  // 16. Citação / Quote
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

  // 17. Citar web / Citar livro / Citar periódico / Cite
  if (
    name === 'citar web' ||
    name === 'cite web' ||
    name === 'citar livro' ||
    name === 'cite book' ||
    name === 'citar periodico' ||
    name === 'citar jornal' ||
    name === 'cite journal' ||
    name === 'cite news' ||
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
      'editora',
      'periodico',
      'periódico',
      'jornal',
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

  // 18. Referências / Reflist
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

  // 19. Navbox / Navegação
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
      const items = pickNamed(parsed, [
        `itens${idx}`,
        `items${idx}`,
        `lista${idx}`,
        `list${idx}`,
      ]);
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

  // 20. Coordenadas / Coord
  if (name === 'coordenadas' || name === 'coord') {
    const lat = pickNamed(parsed, ['lat', 'latitude']) || parsed.positional[0] || '0';
    const lon = pickNamed(parsed, ['lon', 'lng', 'longitude']) || parsed.positional[1] || '0';
    return {
      kind: 'coord',
      lat,
      lon,
      label: `${lat}, ${lon}`,
    };
  }

  // 21. Nascimento e idade / Birth date and age
  if (
    name === 'nascimento e idade' ||
    name === 'dn' ||
    name === 'birth date and age' ||
    name === 'birthdate'
  ) {
    const year = pickNamed(parsed, ['ano', 'year']) || parsed.positional[0];
    const month = pickNamed(parsed, ['mes', 'mês', 'month']) || parsed.positional[1];
    const day = pickNamed(parsed, ['dia', 'day']) || parsed.positional[2];
    const formatted = formatBirthDateAndAge(year, month, day, isEn);
    if (formatted) {
      return {
        kind: 'inline-text',
        text: formatted,
      };
    }
  }

  // 22. Colunas / Div col / Columns
  if (name === 'colunas' || name === 'columns' || name === 'div col') {
    const colsNum = Math.min(
      4,
      Math.max(2, Number(pickNamed(parsed, ['colunas', 'cols', 'count']) || parsed.positional[0] || 2) || 2)
    );
    const rawItems =
      pickNamed(parsed, ['itens', 'items', 'lista', 'list']) ||
      parsed.positional.slice(1).join(';');
    const items = rawItems
      .split(/[;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length > 0) {
      return {
        kind: 'columns',
        cols: colsNum,
        items,
      };
    }
  }

  return null;
}
