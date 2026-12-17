export interface ParsedTemplateCall {
  raw: string;
  name: string;
  normalizedName: string;
  positional: string[];
  named: Record<string, string>;
  orderedNamed: Array<{ key: string; value: string }>;
}

export type AmboxTone = 'info' | 'warning' | 'notice' | 'alert';

export type InfoboxHeaderTone =
  | 'neutral'
  | 'bio'
  | 'geo'
  | 'science'
  | 'nature'
  | 'culture'
  | 'sport'
  | 'tech'
  | 'institution';

export type InfoboxRow =
  | { type: 'field'; label: string; value: string }
  | { type: 'section'; title: string };

export type ResolvedTemplateModel =
  | {
      kind: 'infobox';
      title: string;
      subtitle?: string;
      headerLabel?: string;
      headerTone?: InfoboxHeaderTone;
      imageUrl?: string;
      imageCaption?: string;
      footer?: string;
      fields: Array<{ label: string; value: string }>;
      rows?: InfoboxRow[];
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
      variant:
        | 'main'
        | 'seealso'
        | 'note'
        | 'distinguish'
        | 'redirect'
        | 'further'
        | 'about'
        | 'for';
      targets: string[];
      text?: string;
      aboutTopic?: string;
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
      extra?: string;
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
    }
  | {
      kind: 'timeline';
      title?: string;
      items: Array<{ date: string; title: string; description?: string }>;
    }
  | {
      kind: 'glossary';
      title?: string;
      items: Array<{ term: string; definition: string }>;
    }
  | {
      kind: 'portal';
      title?: string;
      portals: string[];
    }
  | {
      kind: 'anchor';
      id: string;
    }
  | {
      kind: 'inline-tag';
      label: string;
      title?: string;
    }
  | {
      kind: 'inline-code';
      text: string;
    }
  | {
      kind: 'legend';
      title?: string;
      items: Array<{ colorClass: string; label: string }>;
    }
  | {
      kind: 'comparison';
      title?: string;
      leftHeader: string;
      rightHeader: string;
      rows: Array<{ left: string; right: string }>;
    }
  | {
      kind: 'clear';
    }
  | {
      kind: 'collapse';
      title: string;
      content: string;
    }
  | {
      kind: 'authority';
      title: string;
      entries: Array<{ label: string; value: string }>;
    }
  | {
      kind: 'lang-span';
      langCode: string;
      text: string;
    }
  | {
      kind: 'ipa';
      transcription: string;
      label?: string;
    }
  | {
      kind: 'diff-ref';
      pageTarget: string;
      fromVersion: number;
      toVersion: number;
      label: string;
      note?: string;
    }
  | {
      kind: 'article-ref';
      target: string;
      section?: string;
      label?: string;
      excerpt?: string;
      note?: string;
    }
  | {
      kind: 'user-mention';
      users: string[];
      prefix?: string;
    };

export interface WikipediaTemplatePreset {
  id: string;
  category:
    | 'notices'
    | 'infoboxes'
    | 'boxes'
    | 'hatnotes'
    | 'citations'
    | 'admin'
    | 'bots';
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
    id: 'diff-referencia',
    category: 'citations',
    name: '{{Diff}}',
    syntax: '{{Diff|página=...|de=1|para=2|texto=...}}',
    descriptionPt: 'Cria uma referência clicável direta para a comparação (diff) entre duas revisões de um artigo.',
    descriptionEn: 'Creates a clickable reference to a revision diff comparison between two versions of an article.',
    snippetPt: `{{Diff|página=Página principal|de=1|para=2|texto=Comparar revisão v1 → v2}}`,
    snippetEn: `{{Diff|page=Main Page|from=1|to=2|text=Compare revision v1 → v2}}`,
  },
  {
    id: 'ref-artigo',
    category: 'citations',
    name: '{{Ref-artigo}}',
    syntax: '{{Ref-artigo|artigo=...|seção=...|trecho=...}}',
    descriptionPt: 'Referência enciclopédica para outro artigo (ou seção específica), gerando vínculo bidirecional.',
    descriptionEn: 'Cross-article encyclopedic reference linking directly to a target article and optional section.',
    snippetPt: `{{Ref-artigo|artigo=Nome do artigo|seção=História|trecho=Veja o detalhamento contextualizado nesta seção.}}`,
    snippetEn: `{{Article ref|article=Target article|section=History|excerpt=See the detailed historical context in this section.}}`,
  },
  {
    id: 'ping-usuario',
    category: 'notices',
    name: '{{Ping}}',
    syntax: '{{Ping|Nome do Usuário}}',
    descriptionPt: 'Cita um ou mais usuários no artigo ou discussão e envia notificação automática à página de discussão.',
    descriptionEn: 'Cites one or more contributors and automatically notifies their user talk page.',
    snippetPt: `{{Ping|Nome do Colaborador}}`,
    snippetEn: `{{Ping|Contributor Name}}`,
  },
  {
    id: 'info',
    category: 'infoboxes',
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
    category: 'infoboxes',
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
    category: 'infoboxes',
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
    category: 'infoboxes',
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
  {
    id: 'info-organizacao',
    category: 'infoboxes',
    name: '{{Info/Organização}}',
    syntax: '{{Info/Organização|título=...|fundação=...|sede=...}}',
    descriptionPt: 'Infocaixa para instituições, empresas, associações ou ONGs.',
    descriptionEn: 'Infobox for institutions, organizations, or companies.',
    snippetPt: `{{Info/Organização
| título = Nome da organização
| subtítulo = Natureza institucional
| Fundação = Ano de fundação
| Sede = Cidade, País
| Área de atuação = Escopo principal
| Direção = Liderança ou conselho
}}`,
    snippetEn: `{{Infobox organization
| title = Organization name
| subtitle = Institutional type
| Founded = Founding year
| Headquarters = City, Country
| Scope = Main area of activity
| Leadership = Board or leadership
}}`,
  },
  {
    id: 'info-evento',
    category: 'infoboxes',
    name: '{{Info/Evento}}',
    syntax: '{{Info/Evento|título=...|data=...|local=...}}',
    descriptionPt: 'Infocaixa para acontecimentos históricos, congressos ou marcos.',
    descriptionEn: 'Infobox for historical events, conferences, or milestones.',
    snippetPt: `{{Info/Evento
| título = Nome do evento
| subtítulo = Marco histórico ou encontro
| Data = Período ou data
| Local = Cidade ou região
| Participantes = Entidades ou figuras envolvidas
| Resultado = Consequências documentadas
}}`,
    snippetEn: `{{Infobox event
| title = Event name
| subtitle = Historical milestone or summit
| Date = Date or period
| Location = City or region
| Participants = Key entities involved
| Outcome = Documented outcome
}}`,
  },
  {
    id: 'taxocaixa',
    category: 'infoboxes',
    name: '{{Taxocaixa}}',
    syntax: '{{Taxocaixa|título=...|Reino=...|Família=...|Espécie=...}}',
    descriptionPt: 'Ficha taxonômica clássica para classificação biológica de espécies.',
    descriptionEn: 'Biological classification taxobox for species and taxa.',
    snippetPt: `{{Taxocaixa
| título = Nome popular da espécie
| subtítulo = Nomenclatura binomial
| Reino = Animalia / Plantae
| Filo = Chordata
| Classe = Mammalia
| Ordem = Carnivora
| Família = Felidae
| Gênero = Panthera
| Espécie = P. onca
}}`,
    snippetEn: `{{Taxobox
| title = Common species name
| subtitle = Binomial nomenclature
| Kingdom = Animalia / Plantae
| Phylum = Chordata
| Class = Mammalia
| Order = Carnivora
| Family = Felidae
| Genus = Panthera
| Species = P. onca
}}`,
  },
  {
    id: 'cronologia',
    category: 'boxes',
    name: '{{Cronologia}}',
    syntax: '{{Cronologia|título=...|data1=...|evento1=...|desc1=...}}',
    descriptionPt: 'Linha do tempo vertical estruturada para marcos históricos.',
    descriptionEn: 'Structured vertical timeline for historical milestones.',
    snippetPt: `{{Cronologia
| título = Linha do tempo histórica
| data1 = 1995 | evento1 = Fundação inicial | desc1 = Primeiros registros documentais
| data2 = 2008 | evento2 = Expansão institucional | desc2 = Consolidação de normas técnicas
| data3 = 2026 | evento3 = Marco contemporâneo | desc3 = Publicação da edição atualizada
}}`,
    snippetEn: `{{Timeline
| title = Historical timeline
| date1 = 1995 | event1 = Initial foundation | desc1 = Earliest documented records
| date2 = 2008 | event2 = Institutional expansion | desc2 = Consolidation of technical standards
| date3 = 2026 | event3 = Contemporary milestone | desc3 = Release of updated edition
}}`,
  },
  {
    id: 'glossario',
    category: 'boxes',
    name: '{{Glossário}}',
    syntax: '{{Glossário|título=...|termo1=...|def1=...}}',
    descriptionPt: 'Lista de definições técnicas ou terminologia em formato enciclopédico.',
    descriptionEn: 'Structured glossary table of technical terms and definitions.',
    snippetPt: `{{Glossário
| título = Terminologia essencial
| termo1 = Verbete | def1 = Artigo ou registro enciclopédico dedicado a um conceito específico.
| termo2 = Consenso | def2 = Decisão editorial obtida por argumentação e políticas da comunidade.
}}`,
    snippetEn: `{{Glossary
| title = Essential terminology
| term1 = Entry | def1 = Encyclopedic article dedicated to a specific concept.
| term2 = Consensus | def2 = Editorial agreement reached through policy-grounded discussion.
}}`,
  },
  {
    id: 'portal',
    category: 'boxes',
    name: '{{Portal}}',
    syntax: '{{Portal|Portal 1|Portal 2}}',
    descriptionPt: 'Caixa discreta vinculando o artigo aos portais temáticos correlatos.',
    descriptionEn: 'Subtle box linking the article to related thematic portals.',
    snippetPt: '{{Portal|História|Ciência e Tecnologia}}',
    snippetEn: '{{Portal|History|Science and Technology}}',
  },
  {
    id: 'ancora',
    category: 'boxes',
    name: '{{Âncora}}',
    syntax: '{{Âncora|identificador-da-secao}}',
    descriptionPt: 'Insere marcador de âncora invisível para links diretos de seção.',
    descriptionEn: 'Inserts an invisible anchor target for section links.',
    snippetPt: '{{Âncora|referencia-tecnica}}',
    snippetEn: '{{Anchor|technical-reference}}',
  },
  {
    id: 'info-software',
    category: 'infoboxes',
    name: '{{Info/Software}}',
    syntax: '{{Info/Software|título=...|desenvolvedor=...|licença=...}}',
    descriptionPt: 'Infocaixa técnica para programas, aplicativos e sistemas livres.',
    descriptionEn: 'Technical infobox for software, apps, and open-source tools.',
    snippetPt: `{{Info/Software
| título = Nome do software
| subtítulo = Categoria ou sistema
| Desenvolvedor = Equipe ou organização
| Lançamento = Ano inicial
| Licença = Licença livre / proprietária
| Plataforma = Web / Linux / Multiplataforma
}}`,
    snippetEn: `{{Infobox software
| title = Software name
| subtitle = Category or platform
| Developer = Author or organization
| Initial release = Release year
| License = Open-source / proprietary
| Platform = Web / Linux / Cross-platform
}}`,
  },
  {
    id: 'info-album',
    category: 'infoboxes',
    name: '{{Info/Álbum}}',
    syntax: '{{Info/Álbum|título=...|artista=...|gênero=...|ano=...}}',
    descriptionPt: 'Infocaixa para álbuns musicais, trilhas sonoras ou singles.',
    descriptionEn: 'Infobox for music albums, soundtracks, or singles.',
    snippetPt: `{{Info/Álbum
| título = Título do álbum
| subtítulo = Álbum de estúdio
| Artista = Intérprete ou banda
| Lançamento = Data ou ano
| Gênero = Estilo musical
| Duração = Minutos totais
}}`,
    snippetEn: `{{Infobox album
| title = Album title
| subtitle = Studio album
| Artist = Performer or band
| Released = Release date or year
| Genre = Musical genre
| Length = Total runtime
}}`,
  },
  {
    id: 'info-jogo',
    category: 'infoboxes',
    name: '{{Info/Jogo}}',
    syntax: '{{Info/Jogo|título=...|desenvolvedora=...|plataformas=...}}',
    descriptionPt: 'Infocaixa dedicada a jogos eletrônicos e de tabuleiro.',
    descriptionEn: 'Infobox for video games and tabletop titles.',
    snippetPt: `{{Info/Jogo
| título = Título do jogo
| subtítulo = Gênero do jogo
| Desenvolvedora = Estúdio responsável
| Lançamento = Ano de publicação
| Plataformas = PC / Console / Portátil
| Modos = Um jogador / Multijogador
}}`,
    snippetEn: `{{Infobox video game
| title = Game title
| subtitle = Game genre
| Developer = Studio name
| Released = Release year
| Platforms = PC / Console / Handheld
| Modes = Single-player / Multiplayer
}}`,
  },
  {
    id: 'falecimento-idade',
    category: 'boxes',
    name: '{{Falecimento e idade}}',
    syntax: '{{Falecimento e idade|anoF|mêsF|diaF|anoN|mêsN|diaN}}',
    descriptionPt: 'Formata data de falecimento e calcula automaticamente a idade final.',
    descriptionEn: 'Formats death date and computes age at death automatically.',
    snippetPt: '{{Falecimento e idade|2020|8|10|1945|3|22}}',
    snippetEn: '{{Death date and age|2020|8|10|1945|3|22}}',
  },
  {
    id: 'converter',
    category: 'boxes',
    name: '{{Converter}}',
    syntax: '{{Converter|valor|unidadeOrigem|unidadeDestino}}',
    descriptionPt: 'Converte medidas comuns em linha (km/mi, °C/°F, kg/lb, m/ft, ha/km²).',
    descriptionEn: 'Converts standard measurement units inline (km/mi, C/F, kg/lb, m/ft).',
    snippetPt: '{{Converter|100|km|mi}}',
    snippetEn: '{{Convert|100|km|mi}}',
  },
  {
    id: 'legenda',
    category: 'boxes',
    name: '{{Legenda}}',
    syntax: '{{Legenda|título=...|cor1=azul|texto1=...}}',
    descriptionPt: 'Quadro de legenda visual por cores para mapas, tabelas ou diagramas.',
    descriptionEn: 'Color-coded legend block for maps, charts, or tables.',
    snippetPt: `{{Legenda
| título = Legenda do mapa
| cor1 = azul | texto1 = Região principal analisada
| cor2 = verde | texto2 = Área de preservação ou reserva
| cor3 = cinza | texto3 = Território sem dados disponíveis
}}`,
    snippetEn: `{{Legend
| title = Map legend
| color1 = blue | text1 = Primary analyzed region
| color2 = green | text2 = Protected conservation area
| color3 = gray | text3 = Territory without available data
}}`,
  },
  {
    id: 'tabela-comparativa',
    category: 'boxes',
    name: '{{Tabela comparativa}}',
    syntax: '{{Tabela comparativa|título=...|col1=...|col2=...|esq1=...|dir1=...}}',
    descriptionPt: 'Quadro em duas colunas para comparar aspectos, critérios ou prós e contras.',
    descriptionEn: 'Two-column structured table for comparing aspects or pros and cons.',
    snippetPt: `{{Tabela comparativa
| título = Quadro comparativo
| col1 = Vantagens | col2 = Limitações
| esq1 = Padrão aberto e auditável | dir1 = Requer validação inicial de fontes
| esq2 = Proteção contra rastreadores | dir2 = Restrição de domínios externos inseguros
}}`,
    snippetEn: `{{Comparison
| title = Comparison table
| col1 = Strengths | col2 = Limitations
| left1 = Open and auditable standard | right1 = Requires initial source verification
| left2 = Anti-tracker sanitization | right2 = Restricts unverified external domains
}}`,
  },
  {
    id: 'predef',
    category: 'boxes',
    name: '{{Predef}}',
    syntax: '{{Predef|NomeDaPredefinição|param=valor}}',
    descriptionPt: 'Exibe a chamada de uma predefinição formatada em código para documentação.',
    descriptionEn: 'Displays a formatted template invocation in code for documentation pages.',
    snippetPt: '{{Predef|Info|título=Exemplo}}',
    snippetEn: '{{Tlx|Infobox|title=Example}}',
  },
  {
    id: 'info-pais',
    category: 'infoboxes',
    name: '{{Info/País}}',
    syntax: '{{Info/País|título=...|capital=...|idioma=...|moeda=...}}',
    descriptionPt: 'Infocaixa geopolítica completa para países e territórios soberanos.',
    descriptionEn: 'Geopolitical infobox for sovereign countries and territories.',
    snippetPt: `{{Info/País
| título = Nome do país
| subtítulo = Denominação oficial
| Capital = Cidade capital
| Idioma oficial = Língua nacional
| Governo = Forma de governo
| Moeda = Moeda corrente
| População = Estimativa oficial
}}`,
    snippetEn: `{{Infobox country
| title = Country name
| subtitle = Official state name
| Capital = Capital city
| Official language = National language
| Government = System of government
| Currency = Official currency
| Population = Official estimate
}}`,
  },
  {
    id: 'info-empresa',
    category: 'infoboxes',
    name: '{{Info/Empresa}}',
    syntax: '{{Info/Empresa|título=...|fundação=...|sede=...|setor=...}}',
    descriptionPt: 'Infocaixa corporativa para empresas, cooperativas e companhias abertas.',
    descriptionEn: 'Corporate infobox for companies, enterprises, and public firms.',
    snippetPt: `{{Info/Empresa
| título = Nome da empresa
| subtítulo = Sociedade empresarial
| Fundação = Ano de criação
| Sede = Cidade, País
| Setor = Indústria ou serviço
| Produtos = Principais ofertas
}}`,
    snippetEn: `{{Infobox company
| title = Company name
| subtitle = Corporate entity
| Founded = Founding year
| Headquarters = City, Country
| Industry = Primary sector
| Products = Core offerings
}}`,
  },
  {
    id: 'info-filme',
    category: 'infoboxes',
    name: '{{Info/Filme}}',
    syntax: '{{Info/Filme|título=...|direção=...|elenco=...|ano=...}}',
    descriptionPt: 'Ficha lateral dedicada a longas-metragens, curtas e documentários.',
    descriptionEn: 'Filmography infobox for feature films and documentaries.',
    snippetPt: `{{Info/Filme
| título = Título do filme
| subtítulo = Gênero cinematográfico
| Direção = Nome do diretor
| Roteiro = Roteiristas
| Elenco = Intérpretes principais
| Lançamento = Ano de estreia
| Duração = Minutos
}}`,
    snippetEn: `{{Infobox film
| title = Film title
| subtitle = Film genre
| Director = Director name
| Writer = Screenwriters
| Starring = Main cast
| Release = Release year
| Runtime = Minutes
}}`,
  },
  {
    id: 'info-idioma',
    category: 'infoboxes',
    name: '{{Info/Idioma}}',
    syntax: '{{Info/Idioma|título=...|família=...|falantes=...|iso=...}}',
    descriptionPt: 'Infocaixa linguística para línguas naturais, clássicas ou construídas.',
    descriptionEn: 'Linguistic infobox for natural, classical, or constructed languages.',
    snippetPt: `{{Info/Idioma
| título = Nome do idioma
| subtítulo = Classificação linguística
| Região = Áreas onde é falado
| Falantes = Estimativa de falantes
| Família = Tronco linguístico
| Escrita = Alfabeto ou sistema
| ISO 639 = Código ISO
}}`,
    snippetEn: `{{Infobox language
| title = Language name
| subtitle = Linguistic classification
| Region = Spoken regions
| Speakers = Estimated speakers
| Family = Language family
| Writing system = Script used
| ISO 639 = ISO code
}}`,
  },
  {
    id: 'info-municipio',
    category: 'infoboxes',
    name: '{{Info/Município}}',
    syntax: '{{Info/Município|título=...|estado=...|população=...|área=...}}',
    descriptionPt: 'Infocaixa detalhada para cidades, municípios e distritos urbanos.',
    descriptionEn: 'Detailed settlement infobox for cities, municipalities, and towns.',
    snippetPt: `{{Info/Município
| título = Nome do município
| subtítulo = Município do [[Estado]]
| País = País
| Unidade federativa = Estado ou província
| Fundação = Data de emancipação
| seção1 = Características geográficas
| Área = {{Converter|250|km2|ha}}
| População = Estimativa demográfica
| Densidade = hab./km²
| Clima = Classificação climática
| Fuso horário = UTC−3
}}`,
    snippetEn: `{{Infobox city
| title = City name
| subtitle = Municipality
| Country = Country
| State = State or province
| Founded = Incorporation date
| section1 = Geography & demographics
| Area = {{Convert|250|km2|ha}}
| Population = Census estimate
| Density = /km²
| Climate = Climate type
| Time zone = UTC−3
}}`,
  },
  {
    id: 'info-livro',
    category: 'infoboxes',
    name: '{{Info/Livro}}',
    syntax: '{{Info/Livro|título=...|autor=...|editora=...|isbn=...}}',
    descriptionPt: 'Infocaixa literária para romances, ensaios, livros técnicos e edições históricas.',
    descriptionEn: 'Literary infobox for novels, essays, and non-fiction books.',
    snippetPt: `{{Info/Livro
| título = Título do livro
| subtítulo = Subtítulo ou edição original
| Autor = [[Nome do autor]]
| Gênero = Romance / Ensaio
| Idioma = Português
| Editora = Nome da editora
| Lançamento = Ano de publicação
| Páginas = Número de páginas
| ISBN = 978-0-00-000000-0
}}`,
    snippetEn: `{{Infobox book
| title = Book title
| subtitle = Original title or edition
| Author = [[Author name]]
| Genre = Novel / Non-fiction
| Language = English
| Publisher = Publisher name
| Published = Publication year
| Pages = Page count
| ISBN = 978-0-00-000000-0
}}`,
  },
  {
    id: 'info-serie',
    category: 'infoboxes',
    name: '{{Info/Série}}',
    syntax: '{{Info/Série|título=...|criador=...|temporadas=...|emissora=...}}',
    descriptionPt: 'Ficha técnica para séries de televisão, animações e produções de streaming.',
    descriptionEn: 'Infobox for television series, animations, and streaming shows.',
    snippetPt: `{{Info/Série
| título = Título da série
| subtítulo = Gênero televisivo
| Formato = Série dramática / documental
| Criador = Nome do criador
| Elenco = Intérpretes principais
| Temporadas = 1
| Episódios = 10
| Emissora = Rede ou plataforma
| Exibição = Ano inicial – presente
}}`,
    snippetEn: `{{Infobox television
| title = Series title
| subtitle = Television genre
| Genre = Drama / Documentary
| Creator = Creator name
| Starring = Main cast
| Seasons = 1
| Episodes = 10
| Network = Network or platform
| Original release = Start year – present
}}`,
  },
  {
    id: 'info-musico',
    category: 'infoboxes',
    name: '{{Info/Música/Artista}}',
    syntax: '{{Info/Música/Artista|título=...|origem=...|gênero=...|atividade=...}}',
    descriptionPt: 'Infocaixa biográfica e discográfica para cantores, instrumentistas e bandas.',
    descriptionEn: 'Infobox for solo musicians, composers, and musical groups.',
    snippetPt: `{{Info/Música/Artista
| título = Nome artístico ou banda
| subtítulo = Projeto musical
| Origem = Cidade, País
| Gêneros = Estilo musical
| Instrumentos = Voz, violão, piano
| Período em atividade = Ano – presente
| Gravadora = Selo ou independente
| Integrantes = Nomes dos membros
}}`,
    snippetEn: `{{Infobox musical artist
| title = Artist or band name
| subtitle = Musical act
| Origin = City, Country
| Genres = Musical genres
| Instruments = Vocals, guitar, piano
| Years active = Start year – present
| Labels = Record label
| Members = Band members
}}`,
  },
  {
    id: 'info-cancao',
    category: 'infoboxes',
    name: '{{Info/Canção}}',
    syntax: '{{Info/Canção|título=...|artista=...|álbum=...|duração=...}}',
    descriptionPt: 'Infocaixa dedicada a singles, canções e composições musicais individuais.',
    descriptionEn: 'Infobox for individual songs, singles, and compositions.',
    snippetPt: `{{Info/Canção
| título = Título da canção
| subtítulo = Single de [[Artista]]
| Álbum = [[Nome do álbum]]
| Lançamento = Data ou ano
| Gênero = Estilo musical
| Duração = 3:45
| Composição = Autores da obra
| Gravadora = Selo fonográfico
}}`,
    snippetEn: `{{Infobox song
| title = Song title
| subtitle = Single by [[Artist]]
| Album = [[Album name]]
| Released = Release date or year
| Genre = Musical genre
| Length = 3:45
| Songwriter = Composers
| Label = Record label
}}`,
  },
  {
    id: 'info-atleta',
    category: 'infoboxes',
    name: '{{Info/Atleta}}',
    syntax: '{{Info/Atleta|título=...|modalidade=...|nacionalidade=...|medalhas=...}}',
    descriptionPt: 'Infocaixa esportiva para atletas olímpicos, nadadores, tenistas e competidores.',
    descriptionEn: 'Sports infobox for Olympic and individual discipline athletes.',
    snippetPt: `{{Info/Atleta
| título = Nome do atleta
| subtítulo = Modalidade esportiva
| Nacionalidade = País representado
| Nascimento = Data e local
| Altura = 1,78 m
| Modalidade = Atletismo / Natação
| Equipe = Clube ou seleção
| Principais conquistas = Medalhas e recordes
}}`,
    snippetEn: `{{Infobox sportsperson
| title = Athlete name
| subtitle = Sport discipline
| Nationality = Country
| Birth = Birth date and place
| Height = 1.78 m
| Sport = Athletics / Swimming
| Club = Team or federation
| Honours = Medals and records
}}`,
  },
  {
    id: 'info-futebolista',
    category: 'infoboxes',
    name: '{{Info/Futebolista}}',
    syntax: '{{Info/Futebolista|título=...|posição=...|clube=...|títulos=...}}',
    descriptionPt: 'Infocaixa especializada para jogadores e treinadores de futebol.',
    descriptionEn: 'Specialized football biography infobox for players and managers.',
    snippetPt: `{{Info/Futebolista
| título = Nome do futebolista
| subtítulo = Futebolista profissional
| Nascimento = Data e local
| Nacionalidade = Nacionalidade
| Posição = Atacante / Meio-campista
| Pé preferencial = Direito / Esquerdo
| seção1 = Carreira profissional
| Clube atual = [[Nome do clube]]
| Seleção nacional = Convocações e gols
}}`,
    snippetEn: `{{Infobox football biography
| title = Player name
| subtitle = Association footballer
| Birth = Birth date and place
| Nationality = Nationality
| Position = Forward / Midfielder
| Preferred foot = Right / Left
| section1 = Senior career
| Current club = [[Club name]]
| National team = Caps and goals
}}`,
  },
  {
    id: 'info-clube',
    category: 'infoboxes',
    name: '{{Info/Clube}}',
    syntax: '{{Info/Clube|título=...|fundação=...|estádio=...|liga=...}}',
    descriptionPt: 'Infocaixa institucional para clubes e agremiações esportivas.',
    descriptionEn: 'Infobox for sports clubs, teams, and athletic associations.',
    snippetPt: `{{Info/Clube
| título = Nome do clube
| subtítulo = Clube esportivo
| Nome completo = Denominação oficial
| Fundação = Data de fundação
| Estádio = Nome da arena ou estádio
| Capacidade = Lotação oficial
| Competição = Liga ou divisão atual
| Treinador = Nome do técnico
}}`,
    snippetEn: `{{Infobox football club
| title = Club name
| subtitle = Sports club
| Full name = Official club name
| Founded = Founding date
| Ground = Stadium or arena
| Capacity = Seating capacity
| League = Current league
| Manager = Head coach
}}`,
  },
  {
    id: 'info-politico',
    category: 'infoboxes',
    name: '{{Info/Político}}',
    syntax: '{{Info/Político|título=...|cargo=...|mandato=...|partido=...}}',
    descriptionPt: 'Infocaixa institucional para chefes de Estado, ministros, governadores e parlamentares.',
    descriptionEn: 'Officeholder infobox for heads of state, legislators, and public officials.',
    snippetPt: `{{Info/Político
| título = Nome da autoridade
| subtítulo = Cargo público principal
| Cargo atual = Cargo exercido
| Mandato = Início – término
| Antecessor = [[Nome do antecessor]]
| Sucessor = [[Nome do sucessor]]
| Partido = Afiliação partidária
| Nascimento = Data e local
}}`,
    snippetEn: `{{Infobox officeholder
| title = Officeholder name
| subtitle = Primary public office
| Office = Current or highest office
| Term = Start – end
| Preceded by = [[Predecessor]]
| Succeeded by = [[Successor]]
| Party = Political party
| Birth = Birth date and place
}}`,
  },
  {
    id: 'info-cientista',
    category: 'infoboxes',
    name: '{{Info/Cientista}}',
    syntax: '{{Info/Cientista|título=...|campo=...|instituições=...|prêmios=...}}',
    descriptionPt: 'Infocaixa acadêmica para cientistas, matemáticos, físicos e pesquisadores.',
    descriptionEn: 'Academic infobox for scientists, researchers, and Nobel laureates.',
    snippetPt: `{{Info/Cientista
| título = Nome do cientista
| subtítulo = Área de pesquisa
| Campo = Física / Biologia / Computação
| Instituições = [[Universidade ou instituto]]
| Alma mater = Formação acadêmica
| Conhecido por = Principais descobertas ou teorias
| Prêmios = Honrarias científicas
}}`,
    snippetEn: `{{Infobox scientist
| title = Scientist name
| subtitle = Research discipline
| Fields = Physics / Biology / Computing
| Institutions = [[University or institute]]
| Alma mater = Academic background
| Known for = Major discoveries or theorems
| Awards = Scientific honors
}}`,
  },
  {
    id: 'info-universidade',
    category: 'infoboxes',
    name: '{{Info/Universidade}}',
    syntax: '{{Info/Universidade|título=...|fundação=...|localização=...|reitor=...}}',
    descriptionPt: 'Infocaixa educacional para universidades, faculdades e centros de pesquisa.',
    descriptionEn: 'Infobox for universities, colleges, and higher education institutes.',
    snippetPt: `{{Info/Universidade
| título = Nome da universidade
| subtítulo = Instituição de ensino superior
| Tipo = Pública / Privada sem fins lucrativos
| Fundação = Ano de criação
| Localização = Cidade, País
| Reitor = Dirigente atual
| Estudantes = Total de matriculados
| Lema = Lema institucional
}}`,
    snippetEn: `{{Infobox university
| title = University name
| subtitle = Higher education institution
| Type = Public / Private research
| Established = Founding year
| Location = City, Country
| President = Rector or president
| Students = Total enrollment
| Motto = Institutional motto
}}`,
  },
  {
    id: 'info-museu',
    category: 'infoboxes',
    name: '{{Info/Museu}}',
    syntax: '{{Info/Museu|título=...|tipo=...|inauguração=...|acervo=...}}',
    descriptionPt: 'Infocaixa cultural para museus, galerias de arte e arquivos patrimoniais.',
    descriptionEn: 'Cultural infobox for museums, art galleries, and heritage archives.',
    snippetPt: `{{Info/Museu
| título = Nome do museu
| subtítulo = Instituição cultural
| Tipo = Arte / História Natural / Ciência
| Inauguração = Ano de abertura
| Localização = Cidade, País
| Acervo = Estimativa de obras e peças
| Visitantes = Visitação anual
| Direção = Curadoria ou direção
}}`,
    snippetEn: `{{Infobox museum
| title = Museum name
| subtitle = Cultural institution
| Type = Art / Natural history / Science
| Established = Year opened
| Location = City, Country
| Collection = Collection size
| Visitors = Annual attendance
| Director = Curator or director
}}`,
  },
  {
    id: 'info-edificio',
    category: 'infoboxes',
    name: '{{Info/Edifício}}',
    syntax: '{{Info/Edifício|título=...|arquiteto=...|estilo=...|altura=...}}',
    descriptionPt: 'Infocaixa arquitetônica para monumentos, arranha-céus, pontes e construções.',
    descriptionEn: 'Architectural infobox for buildings, skyscrapers, monuments, and bridges.',
    snippetPt: `{{Info/Edifício
| título = Nome do edifício
| subtítulo = Marco arquitetônico
| Localização = Cidade, País
| Arquiteto = Autor do projeto
| Estilo = Estilo arquitetônico
| Inauguração = Ano de conclusão
| Altura = Altura em metros
| Uso = Uso principal
}}`,
    snippetEn: `{{Infobox building
| title = Building name
| subtitle = Architectural landmark
| Location = City, Country
| Architect = Lead architect
| Architectural style = Style
| Completed = Completion year
| Height = Height in meters
| Use = Primary function
}}`,
  },
  {
    id: 'info-doenca',
    category: 'infoboxes',
    name: '{{Info/Doença}}',
    syntax: '{{Info/Doença|título=...|especialidade=...|sintomas=...|cid10=...}}',
    descriptionPt: 'Infocaixa médica para doenças, síndromes e condições clínicas (com CID-10/CID-11).',
    descriptionEn: 'Medical infobox for diseases, syndromes, and clinical conditions.',
    snippetPt: `{{Info/Doença
| título = Nome da condição médica
| subtítulo = Classificação clínica
| Especialidade = Área médica responsável
| Sintomas = Manifestações principais
| Causas = Etiologia conhecida
| Diagnóstico = Exames e critérios
| Tratamento = Abordagens terapêuticas
| CID-10 = Código CID-10
}}`,
    snippetEn: `{{Infobox medical condition
| title = Condition name
| subtitle = Clinical classification
| Specialty = Medical specialty
| Symptoms = Primary manifestations
| Causes = Known etiology
| Diagnosis = Diagnostic criteria
| Treatment = Therapeutic options
| ICD-10 = ICD-10 code
}}`,
  },
  {
    id: 'info-elemento',
    category: 'infoboxes',
    name: '{{Info/Elemento químico}}',
    syntax: '{{Info/Elemento químico|título=...|símbolo=...|número=...|massa=...}}',
    descriptionPt: 'Ficha físico-química para elementos da tabela periódica e substâncias.',
    descriptionEn: 'Periodic table and chemical property infobox for elements.',
    snippetPt: `{{Info/Elemento químico
| título = Nome do elemento
| subtítulo = Série química
| Símbolo = C / O / Fe
| Número atômico = 6
| Massa atômica = 12,011 u
| Grupo e período = Grupo 14, Período 2
| Estado físico = Sólido / Gasoso
| Configuração eletrônica = [He] 2s² 2p²
}}`,
    snippetEn: `{{Infobox element
| title = Element name
| subtitle = Chemical series
| Symbol = C / O / Fe
| Atomic number = 6
| Atomic weight = 12.011 u
| Group / Period = Group 14, Period 2
| Phase = Solid / Gas
| Electron configuration = [He] 2s² 2p²
}}`,
  },
  {
    id: 'info-planeta',
    category: 'infoboxes',
    name: '{{Info/Planeta}}',
    syntax: '{{Info/Planeta|título=...|tipo=...|massa=...|orbita=...}}',
    descriptionPt: 'Infocaixa astronômica para planetas, exoplanetas, luas e estrelas.',
    descriptionEn: 'Astronomical infobox for planets, moons, stars, and celestial bodies.',
    snippetPt: `{{Info/Planeta
| título = Nome do corpo celeste
| subtítulo = Classificação astronômica
| Descoberta = Data e descobridor
| seção1 = Características orbitais e físicas
| Raio médio = km
| Massa = kg ou massas terrestres
| Período orbital = dias ou anos
| Satélites naturais = Quantidade conhecida
| Atmosfera = Composição principal
}}`,
    snippetEn: `{{Infobox planet
| title = Celestial body name
| subtitle = Astronomical classification
| Discovery = Date and discoverer
| section1 = Orbital & physical characteristics
| Mean radius = km
| Mass = kg or Earth masses
| Orbital period = days or years
| Satellites = Known moons
| Atmosphere = Primary composition
}}`,
  },
  {
    id: 'info-hardware',
    category: 'infoboxes',
    name: '{{Info/Hardware}}',
    syntax: '{{Info/Hardware|título=...|fabricante=...|cpu=...|lançamento=...}}',
    descriptionPt: 'Infocaixa técnica para computadores, consoles, chips e dispositivos eletrônicos.',
    descriptionEn: 'Technical infobox for computers, consoles, processors, and devices.',
    snippetPt: `{{Info/Hardware
| título = Nome do dispositivo
| subtítulo = Categoria de hardware
| Fabricante = Empresa fabricante
| Lançamento = Ano de lançamento
| Arquitetura = x86-64 / ARM / RISC-V
| Processador = Modelo e frequência
| Memória = Capacidade padrão
| Sistema operacional = Compatibilidade
}}`,
    snippetEn: `{{Infobox computer hardware
| title = Device name
| subtitle = Hardware category
| Manufacturer = Manufacturer
| Release date = Release year
| Architecture = x86-64 / ARM / RISC-V
| CPU = Processor model
| Memory = Standard memory
| Operating system = Supported OS
}}`,
  },
  {
    id: 'info-sitio',
    category: 'infoboxes',
    name: '{{Info/Sítio}}',
    syntax: '{{Info/Sítio|título=...|tipo=...|idiomas=...|lançamento=...}}',
    descriptionPt: 'Infocaixa para websites, enciclopédias digitais, portais e serviços online.',
    descriptionEn: 'Infobox for websites, digital encyclopedias, portals, and web platforms.',
    snippetPt: `{{Info/Sítio
| título = Nome do portal ou site
| subtítulo = Tipo de serviço online
| Tipo = Enciclopédia / Repositório / Rede
| Idiomas = Multilíngue / Português
| Mantenedor = Organização ou fundação
| Lançamento = Ano de estreia
| Registro = Opcional / Gratuito
| Situação atual = Ativo
}}`,
    snippetEn: `{{Infobox website
| title = Website name
| subtitle = Online service type
| Type = Encyclopedia / Repository / Portal
| Language = Multilingual / English
| Owner = Foundation or maintainer
| Launched = Launch year
| Registration = Optional / Free
| Current status = Active
}}`,
  },
  {
    id: 'info-automovel',
    category: 'infoboxes',
    name: '{{Info/Automóvel}}',
    syntax: '{{Info/Automóvel|título=...|fabricante=...|produção=...|motor=...}}',
    descriptionPt: 'Ficha técnica para automóveis, locomotivas, embarcações e veículos.',
    descriptionEn: 'Technical specification infobox for automobiles and vehicles.',
    snippetPt: `{{Info/Automóvel
| título = Modelo do veículo
| subtítulo = Categoria automotiva
| Fabricante = Montadora
| Produção = Período de fabricação
| Classe = Sedan / Utilitário / Elétrico
| Motorização = Tipo e potência
| Transmissão = Câmbio e tração
| Comprimento = mm
}}`,
    snippetEn: `{{Infobox automobile
| title = Vehicle model
| subtitle = Automotive segment
| Manufacturer = Automaker
| Production = Production years
| Class = Sedan / SUV / Electric
| Powertrain = Engine or electric motor
| Transmission = Gearbox and layout
| Length = mm
}}`,
  },
  {
    id: 'info-batalha',
    category: 'infoboxes',
    name: '{{Info/Batalha}}',
    syntax: '{{Info/Batalha|título=...|data=...|local=...|resultado=...}}',
    descriptionPt: 'Infocaixa historiográfica para guerras, campanhas, tratados e batalhas.',
    descriptionEn: 'Historical infobox for wars, battles, campaigns, and military conflicts.',
    snippetPt: `{{Info/Batalha
| título = Nome do conflito ou batalha
| subtítulo = Parte de [[Conflito maior]]
| Data = Período ou data
| Local = Região geográfica
| Resultado = Desfecho histórico
| Beligerantes = Partes envolvidas
| Comandantes = Lideranças documentadas
| Consequências = Tratados ou mudanças territoriais
}}`,
    snippetEn: `{{Infobox military conflict
| title = Conflict or battle name
| subtitle = Part of [[Larger conflict]]
| Date = Date or period
| Location = Geographic region
| Result = Historical outcome
| Belligerents = Involved parties
| Commanders = Documented leaders
| Aftermath = Treaties or territorial shifts
}}`,
  },
  {
    id: 'info-premio',
    category: 'infoboxes',
    name: '{{Info/Prêmio}}',
    syntax: '{{Info/Prêmio|título=...|concedido_por=...|país=...|primeira_entrega=...}}',
    descriptionPt: 'Infocaixa para prêmios científicos, literários, cinematográficos e honrarias.',
    descriptionEn: 'Infobox for academic, literary, artistic, and civic awards.',
    snippetPt: `{{Info/Prêmio
| título = Nome do prêmio
| subtítulo = Honraria ou láurea
| Concedido por = Academia ou instituição
| País = País de origem
| Primeira entrega = Ano inaugural
| Periodicidade = Anual / Bienal
| Categorias = Principais categorias
| Primeiro laureado = [[Nome]]
}}`,
    snippetEn: `{{Infobox award
| title = Award name
| subtitle = Honour or distinction
| Awarded for = Recognition scope
| Presented by = Academy or institution
| Country = Country of origin
| First awarded = Inaugural year
| Frequency = Annual / Biennial
| First recipient = [[Name]]
}}`,
  },
  {
    id: 'info-personagem',
    category: 'infoboxes',
    name: '{{Info/Personagem}}',
    syntax: '{{Info/Personagem|título=...|obra=...|criador=...|primeira_aparição=...}}',
    descriptionPt: 'Infocaixa ficcional para personagens da literatura, teatro, cinema ou quadrinhos.',
    descriptionEn: 'Fictional character infobox for literature, film, comics, and games.',
    snippetPt: `{{Info/Personagem
| título = Nome do personagem
| subtítulo = Personagem ficcional
| Obra = [[Título da obra]]
| Criador = Autor ou criador
| Intérprete = Ator ou dublador
| Primeira aparição = Ano e capítulo/obra
| Ocupação na obra = Papel narrativo
| Afiliação = Grupo ou aliança
}}`,
    snippetEn: `{{Infobox character
| title = Character name
| subtitle = Fictional character
| Series = [[Work or franchise]]
| Creator = Author or creator
| Portrayer = Actor or voice cast
| First appearance = Year and work
| Role = Narrative role
| Affiliation = Group or faction
}}`,
  },
  {
    id: 'info-religiao',
    category: 'infoboxes',
    name: '{{Info/Religião}}',
    syntax: '{{Info/Religião|título=...|classificação=...|origem=...|textos=...}}',
    descriptionPt: 'Infocaixa antropológica e histórica para religiões, filosofias e tradições.',
    descriptionEn: 'Historical and comparative infobox for religions and traditions.',
    snippetPt: `{{Info/Religião
| título = Nome da tradição ou religião
| subtítulo = Classificação histórica
| Classificação = Abraâmica / Dhármica / Filosófica
| Origem = Região e período histórico
| Textos sagrados = Escrituras principais
| Ramos principais = Vertentes documentadas
| Adeptos = Estimativa demográfica
}}`,
    snippetEn: `{{Infobox religion
| title = Religion or tradition
| subtitle = Historical classification
| Classification = Tradition family
| Origin = Historical region and era
| Scriptures = Sacred texts
| Branches = Major denominations
| Followers = Estimated adherents
}}`,
  },
  {
    id: 'info-mitologia',
    category: 'infoboxes',
    name: '{{Info/Mitologia}}',
    syntax: '{{Info/Mitologia|título=...|mitologia=...|domínio=...|símbolos=...}}',
    descriptionPt: 'Infocaixa para divindades, heróis e figuras das mitologias clássicas e folclóricas.',
    descriptionEn: 'Infobox for deities, heroes, and mythological figures.',
    snippetPt: `{{Info/Mitologia
| título = Nome da divindade ou figura
| subtítulo = Figura mitológica
| Mitologia = Grega / Nórdica / Tupi / Egípcia
| Domínio = Atributos e domínios simbólicos
| Símbolos = Emblemas tradicionais
| Genealogia = Parentesco mítico
| Equivalentes = Correspondentes culturais
}}`,
    snippetEn: `{{Infobox deity
| title = Deity or figure name
| subtitle = Mythological figure
| Mythology = Greek / Norse / Egyptian
| God of = Domains and attributes
| Symbols = Traditional emblems
| Parents = Mythic lineage
| Equivalents = Cross-cultural counterparts
}}`,
  },
  {
    id: 'info-lei',
    category: 'infoboxes',
    name: '{{Info/Lei}}',
    syntax: '{{Info/Lei|título=...|país=...|promulgação=...|vigência=...}}',
    descriptionPt: 'Infocaixa jurídica para constituições, códigos, leis e atos normativos.',
    descriptionEn: 'Legal infobox for statutes, constitutions, codes, and legislation.',
    snippetPt: `{{Info/Lei
| título = Nome oficial da norma
| subtítulo = Ato normativo ou lei
| País = Jurisdição ou país
| Órgão emissor = Congresso / Parlamento
| Promulgação = Data de publicação
| Vigência = Em vigor / Revogada
| Ementa = Síntese do objeto legal
}}`,
    snippetEn: `{{Infobox legislation
| title = Official statute title
| subtitle = Legislative act
| Jurisdiction = Country or jurisdiction
| Enacted by = Legislature
| Enacted = Enactment date
| Status = In force / Repealed
| Summary = Brief legislative scope
}}`,
  },
  {
    id: 'info-tratado',
    category: 'infoboxes',
    name: '{{Info/Tratado}}',
    syntax: '{{Info/Tratado|título=...|assinatura=...|vigência=...|signatários=...}}',
    descriptionPt: 'Infocaixa diplomática para tratados internacionais, convenções e acordos.',
    descriptionEn: 'Diplomatic infobox for international treaties, accords, and conventions.',
    snippetPt: `{{Info/Tratado
| título = Nome do tratado
| subtítulo = Acordo internacional
| Assinatura = Data de assinatura
| Local = Cidade, País
| Entrada em vigor = Data de vigência
| Signatários = Estados participantes
| Depositário = Organismo depositário
| Idiomas = Idiomas autênticos
}}`,
    snippetEn: `{{Infobox treaty
| title = Treaty name
| subtitle = International agreement
| Signed = Signing date
| Location = City, Country
| Effective = Effective date
| Signatories = Contracting parties
| Depositary = Depositary body
| Languages = Authentic languages
}}`,
  },
  {
    id: 'info-eleicao',
    category: 'infoboxes',
    name: '{{Info/Eleição}}',
    syntax: '{{Info/Eleição|título=...|data=...|comparecimento=...|vencedor=...}}',
    descriptionPt: 'Infocaixa eleitoral para pleitos presidenciais, legislativos e referendos.',
    descriptionEn: 'Electoral infobox for general elections, primaries, and referendums.',
    snippetPt: `{{Info/Eleição
| título = Eleição geral ou pleito
| subtítulo = Cargo ou circunscrição
| País = País
| Data = Data da votação
| Turno = Primeiro turno / Segundo turno
| Comparecimento = Percentual do eleitorado
| Vencedor = [[Nome do eleito]]
| Partido vencedor = [[Nome do partido]]
}}`,
    snippetEn: `{{Infobox election
| title = General election
| subtitle = Office or constituency
| Country = Country
| Date = Election date
| Turnout = Voter turnout percentage
| Winner = [[Elected candidate]]
| Party = [[Winning party]]
}}`,
  },
  {
    id: 'info-partido',
    category: 'infoboxes',
    name: '{{Info/Partido político}}',
    syntax: '{{Info/Partido político|título=...|fundação=...|ideologia=...|espectro=...}}',
    descriptionPt: 'Infocaixa para partidos políticos, frentes parlamentares e coligações.',
    descriptionEn: 'Infobox for political parties, coalitions, and civic movements.',
    snippetPt: `{{Info/Partido político
| título = Nome do partido
| subtítulo = Sigla oficial
| Presidência = Liderança atual
| Fundação = Data de fundação
| Sede = Cidade, País
| Ideologia = Correntes programáticas
| Espectro político = Posicionamento
| Internacional = Afiliação internacional
}}`,
    snippetEn: `{{Infobox political party
| title = Party name
| subtitle = Official abbreviation
| Leader = Current leader
| Founded = Founding date
| Headquarters = City, Country
| Ideology = Core ideology
| Position = Political spectrum
| International = International affiliation
}}`,
  },
  {
    id: 'info-composto',
    category: 'infoboxes',
    name: '{{Info/Composto químico}}',
    syntax: '{{Info/Composto químico|título=...|fórmula=...|massa_molar=...|cas=...}}',
    descriptionPt: 'Ficha físico-química detalhada (Chembox) para moléculas, sais e substâncias.',
    descriptionEn: 'Chemical compound infobox (Chembox) for molecules and reagents.',
    snippetPt: `{{Info/Composto químico
| título = Nome IUPAC ou usual
| subtítulo = Substância química
| Fórmula química = H₂O / NaCl
| Massa molar = g/mol
| Aparência = Estado físico e cor
| seção1 = Propriedades termodinâmicas
| Ponto de fusão = °C
| Ponto de ebulição = °C
| Número CAS = 0000-00-0
}}`,
    snippetEn: `{{Chembox
| title = IUPAC or common name
| subtitle = Chemical compound
| Chemical formula = H₂O / NaCl
| Molar mass = g/mol
| Appearance = Physical state and color
| section1 = Properties
| Melting point = °C
| Boiling point = °C
| CAS Number = 0000-00-0
}}`,
  },
  {
    id: 'info-medicamento',
    category: 'infoboxes',
    name: '{{Info/Medicamento}}',
    syntax: '{{Info/Medicamento|título=...|classe=...|vias=...|atc=...}}',
    descriptionPt: 'Ficha farmacológica (Drugbox) para fármacos, vacinas e princípios ativos.',
    descriptionEn: 'Pharmacological infobox (Drugbox) for medications and active compounds.',
    snippetPt: `{{Info/Medicamento
| título = Denominação comum (DCB/DCI)
| subtítulo = Fármaco / Princípio ativo
| Classe terapêutica = Analgésico / Antibiótico
| Vias de administração = Oral / Intravenosa
| Fórmula química = Fórmula molecular
| Meia-vida biológica = Horas
| Código ATC = Código OMS
}}`,
    snippetEn: `{{Drugbox
| title = International nonproprietary name
| subtitle = Pharmaceutical drug
| Drug class = Analgesic / Antibiotic
| Routes of administration = Oral / Intravenous
| Chemical formula = Molecular formula
| Elimination half-life = Hours
| ATC code = WHO code
}}`,
  },
  {
    id: 'info-anatomia',
    category: 'infoboxes',
    name: '{{Info/Anatomia}}',
    syntax: '{{Info/Anatomia|título=...|sistema=...|artéria=...|nervo=...}}',
    descriptionPt: 'Infocaixa biomédica para órgãos, estruturas ósseas, músculos e nervos.',
    descriptionEn: 'Anatomical infobox for organs, bones, muscles, and neural structures.',
    snippetPt: `{{Info/Anatomia
| título = Nome anatômico
| subtítulo = Estrutura anatômica
| Latim = Terminologia Anatômica
| Sistema = Cardiovascular / Nervoso
| Irrigação arterial = Artéria principal
| Drenagem venosa = Veia principal
| Inervação = Nervo responsável
}}`,
    snippetEn: `{{Infobox anatomy
| title = Anatomical structure
| subtitle = Human anatomy
| Latin = Terminologia Anatomica
| System = Cardiovascular / Nervous
| Artery = Arterial supply
| Vein = Venous drainage
| Nerve = Innervation
}}`,
  },
  {
    id: 'info-algoritmo',
    category: 'infoboxes',
    name: '{{Info/Algoritmo}}',
    syntax: '{{Info/Algoritmo|título=...|classe=...|melhor_caso=...|pior_caso=...}}',
    descriptionPt: 'Infocaixa de ciência da computação com complexidade temporal e espacial.',
    descriptionEn: 'Computer science infobox showing time and space complexity.',
    snippetPt: `{{Info/Algoritmo
| título = Nome do algoritmo
| subtítulo = Algoritmo clássico
| Classe = Ordenação / Busca / Grafos
| Estrutura de dados = Vetor / Árvore / Grafo
| seção1 = Complexidade assintótica
| Pior caso = O(n log n)
| Caso médio = O(n log n)
| Melhor caso = O(n)
| Complexidade de espaço = O(1)
}}`,
    snippetEn: `{{Infobox algorithm
| title = Algorithm name
| subtitle = Classical algorithm
| Class = Sorting / Search / Graph
| Data structure = Array / Tree / Graph
| section1 = Complexity
| Worst-case performance = O(n log n)
| Average performance = O(n log n)
| Best-case performance = O(n)
| Worst-case space complexity = O(1)
}}`,
  },
  {
    id: 'info-linguagem',
    category: 'infoboxes',
    name: '{{Info/Linguagem de programação}}',
    syntax: '{{Info/Linguagem de programação|título=...|paradigma=...|criador=...|tipagem=...}}',
    descriptionPt: 'Infocaixa técnica para linguagens de programação e especificação de software.',
    descriptionEn: 'Technical infobox for programming languages and paradigms.',
    snippetPt: `{{Info/Linguagem de programação
| título = Nome da linguagem
| subtítulo = Linguagem de programação
| Paradigma = Multiparadigma / Funcional / Orientada a objetos
| Criador = Autor ou comitê
| Lançamento = Ano da primeira versão
| Tipagem = Estática / Dinâmica, forte
| Extensões = .ts, .py, .rs
| Influenciada por = Linguagens antecessoras
}}`,
    snippetEn: `{{Infobox programming language
| title = Language name
| subtitle = Programming language
| Paradigm = Multi-paradigm / Functional / OOP
| Designed by = Author or committee
| First appeared = Initial release year
| Typing discipline = Static / Dynamic, strong
| Filename extensions = .ts, .py, .rs
| Influenced by = Predecessor languages
}}`,
  },
  {
    id: 'info-formato-arquivo',
    category: 'infoboxes',
    name: '{{Info/Formato de arquivo}}',
    syntax: '{{Info/Formato de arquivo|título=...|extensão=...|mime=...|padrão=...}}',
    descriptionPt: 'Infocaixa para formatos digitais de áudio, vídeo, documento, imagem e dados.',
    descriptionEn: 'Infobox for digital file formats, MIME types, and open standards.',
    snippetPt: `{{Info/Formato de arquivo
| título = Nome do formato
| subtítulo = Formato de arquivo digital
| Extensão = .ext
| Tipo MIME = application/exemplo
| Desenvolvedor = Organização ou grupo
| Lançamento = Ano de publicação
| Tipo de formato = Texto / Multimídia / Contêiner
| Padrão aberto = Sim / Não
}}`,
    snippetEn: `{{Infobox file format
| title = Format name
| subtitle = Digital file format
| Filename extension = .ext
| Internet media type = application/example
| Developed by = Organization or working group
| Initial release = Year released
| Type of format = Document / Multimedia / Container
| Open format = Yes / No
}}`,
  },
  {
    id: 'info-sistema-operacional',
    category: 'infoboxes',
    name: '{{Info/Sistema operacional}}',
    syntax: '{{Info/Sistema operacional|título=...|família=...|núcleo=...|licença=...}}',
    descriptionPt: 'Infocaixa para sistemas operacionais desktop, móveis e embarcados.',
    descriptionEn: 'Infobox for desktop, mobile, server, and embedded operating systems.',
    snippetPt: `{{Info/Sistema operacional
| título = Nome do sistema
| subtítulo = Sistema operacional
| Família = Unix-like / Linux / BSD
| Desenvolvedor = Comunidade ou empresa
| Lançamento inicial = Ano
| Núcleo = Monolítico / Micronúcleo / Híbrido
| Interface padrão = Gráfica / Linha de comando
| Licença = GPL / MIT / Proprietária
}}`,
    snippetEn: `{{Infobox OS
| title = Operating system name
| subtitle = Operating system
| OS family = Unix-like / Linux / BSD
| Developer = Community or vendor
| Initial release = Year
| Kernel type = Monolithic / Microkernel / Hybrid
| Default user interface = GUI / CLI
| License = GPL / MIT / Proprietary
}}`,
  },
  {
    id: 'info-rio',
    category: 'infoboxes',
    name: '{{Info/Rio}}',
    syntax: '{{Info/Rio|título=...|nascente=...|foz=...|comprimento=...}}',
    descriptionPt: 'Infocaixa hidrográfica para rios, afluentes, bacias e cursos de água.',
    descriptionEn: 'Hydrographic infobox for rivers, tributaries, and watersheds.',
    snippetPt: `{{Info/Rio
| título = Nome do rio
| subtítulo = Curso de água
| País = País ou países
| Nascente = Local e altitude da nascente
| Foz = Oceano ou rio receptor
| Comprimento = {{Converter|1200|km|mi}}
| Bacia hidrográfica = Nome da bacia
| Vazão média = m³/s
}}`,
    snippetEn: `{{Infobox river
| title = River name
| subtitle = Watercourse
| Country = Country or countries
| Source = Headwaters location
| Mouth = Receiving ocean or river
| Length = {{Convert|1200|km|mi}}
| Basin = Drainage basin
| Discharge = m³/s
}}`,
  },
  {
    id: 'info-montanha',
    category: 'infoboxes',
    name: '{{Info/Montanha}}',
    syntax: '{{Info/Montanha|título=...|altitude=...|cordilheira=...|localização=...}}',
    descriptionPt: 'Infocaixa orográfica para picos, serras, cordilheiras e vulcões.',
    descriptionEn: 'Geographical infobox for mountains, peaks, ranges, and volcanoes.',
    snippetPt: `{{Info/Montanha
| título = Nome do pico ou montanha
| subtítulo = Elevação geográfica
| Altitude = {{Converter|2800|m|ft}}
| Proeminência = m
| Localização = Estado, País
| Cordilheira = Cadeia montanhosa
| Coordenadas = {{Coordenadas|lat=-22.37|lon=-44.70}}
| Primeira ascensão = Ano e escaladores
}}`,
    snippetEn: `{{Infobox mountain
| title = Mountain or peak name
| subtitle = Geographic peak
| Elevation = {{Convert|2800|m|ft}}
| Prominence = m
| Location = Region, Country
| Range = Mountain range
| Coordinates = {{Coord|lat=-22.37|lon=-44.70}}
| First ascent = Year and climbers
}}`,
  },
  {
    id: 'info-ilha',
    category: 'infoboxes',
    name: '{{Info/Ilha}}',
    syntax: '{{Info/Ilha|título=...|arquipélago=...|área=...|população=...}}',
    descriptionPt: 'Infocaixa geográfica para ilhas oceânicas, fluviais e arquipélagos.',
    descriptionEn: 'Geographical infobox for islands and archipelagos.',
    snippetPt: `{{Info/Ilha
| título = Nome da ilha
| subtítulo = Ilha / Arquipélago
| Localização = Oceano ou mar
| Arquipélago = Grupo insular
| País = Administração territorial
| Área = {{Converter|120|km2|ha}}
| Ponto mais alto = Pico e altitude
| População = Estimativa demográfica
}}`,
    snippetEn: `{{Infobox islands
| title = Island name
| subtitle = Island / Archipelago
| Location = Ocean or sea
| Archipelago = Island group
| Country = Sovereign state
| Area = {{Convert|120|km2|ha}}
| Highest point = Peak and elevation
| Population = Population estimate
}}`,
  },
  {
    id: 'info-parque',
    category: 'infoboxes',
    name: '{{Info/Área protegida}}',
    syntax: '{{Info/Área protegida|título=...|categoria=...|área=...|bioma=...}}',
    descriptionPt: 'Infocaixa ambiental para parques nacionais, reservas e unidades de conservação.',
    descriptionEn: 'Conservation infobox for national parks and protected areas.',
    snippetPt: `{{Info/Área protegida
| título = Nome do parque ou reserva
| subtítulo = Unidade de conservação
| Categoria UICN = II (Parque Nacional)
| Localização = Estado, País
| Bioma = Mata Atlântica / Amazônia / Cerrado
| Área = {{Converter|500|km2|ha}}
| Criação = Ano de decreto
| Órgão gestor = Instituição responsável
}}`,
    snippetEn: `{{Infobox protected area
| title = Park or reserve name
| subtitle = Protected conservation area
| IUCN category = II (National Park)
| Location = Region, Country
| Biome = Forest / Savanna / Marine
| Area = {{Convert|500|km2|ha}}
| Established = Year established
| Governing body = Management agency
}}`,
  },
  {
    id: 'info-divisao-adm',
    category: 'infoboxes',
    name: '{{Info/Estado}}',
    syntax: '{{Info/Estado|título=...|país=...|capital=...|população=...}}',
    descriptionPt: 'Infocaixa geopolítica para estados, províncias, distritos federais e regiões.',
    descriptionEn: 'Administrative subdivision infobox for states, provinces, and regions.',
    snippetPt: `{{Info/Estado
| título = Nome do estado ou província
| subtítulo = Unidade federativa
| País = País
| Capital = Cidade capital
| Maior cidade = Cidade mais populosa
| seção1 = Geografia e população
| Área = {{Converter|150000|km2|ha}}
| População = Estimativa oficial
| IDH = Índice de Desenvolvimento Humano
}}`,
    snippetEn: `{{Infobox subdivision
| title = State or province name
| subtitle = Administrative division
| Country = Country
| Capital = Capital city
| Largest city = Most populous city
| section1 = Geography & demographics
| Area = {{Convert|150000|km2|ha}}
| Population = Official estimate
| HDI = Human Development Index
}}`,
  },
  {
    id: 'info-pintura',
    category: 'infoboxes',
    name: '{{Info/Pintura}}',
    syntax: '{{Info/Pintura|título=...|artista=...|ano=...|técnica=...|acervo=...}}',
    descriptionPt: 'Infocaixa de história da arte para pinturas, esculturas, murais e gravuras.',
    descriptionEn: 'Art history infobox for paintings, sculptures, and visual artworks.',
    snippetPt: `{{Info/Pintura
| título = Título da obra
| subtítulo = Obra de arte visual
| Artista = [[Nome do artista]]
| Ano = Ano de criação
| Técnica = Óleo sobre tela / Escultura
| Dimensões = Altura × Largura cm
| Movimento = Modernismo / Renascimento
| Acervo = [[Museu ou coleção]]
}}`,
    snippetEn: `{{Infobox artwork
| title = Artwork title
| subtitle = Visual artwork
| Artist = [[Artist name]]
| Year = Year created
| Medium = Oil on canvas / Sculpture
| Dimensions = Height × Width cm
| Movement = Modernism / Renaissance
| Location = [[Museum or collection]]
}}`,
  },
  {
    id: 'info-jornal',
    category: 'infoboxes',
    name: '{{Info/Jornal}}',
    syntax: '{{Info/Jornal|título=...|formato=...|fundação=...|issn=...}}',
    descriptionPt: 'Infocaixa para jornais, revistas científicas, boletins e periódicos.',
    descriptionEn: 'Press infobox for newspapers, magazines, and journals.',
    snippetPt: `{{Info/Jornal
| título = Nome da publicação
| subtítulo = Periódico jornalístico
| Tipo = Jornal diário / Revista mensal
| Formato = Standard / Tabloide / Digital
| Fundação = Ano de fundação
| Sede = Cidade, País
| Idioma = Português
| ISSN = 0000-0000
}}`,
    snippetEn: `{{Infobox newspaper
| title = Publication name
| subtitle = Periodical publication
| Type = Daily newspaper / Magazine
| Format = Broadsheet / Tabloid / Digital
| Founded = Year founded
| Headquarters = City, Country
| Language = English
| ISSN = 0000-0000
}}`,
  },
  {
    id: 'info-emissora',
    category: 'infoboxes',
    name: '{{Info/Emissora}}',
    syntax: '{{Info/Emissora|título=...|país=...|fundação=...|proprietário=...}}',
    descriptionPt: 'Infocaixa de radiodifusão para redes de televisão, canais e estações de rádio.',
    descriptionEn: 'Broadcasting infobox for television networks, channels, and radio stations.',
    snippetPt: `{{Info/Emissora
| título = Nome da emissora
| subtítulo = Rede de comunicação
| País = País de origem
| Área de transmissão = Nacional / Regional
| Fundação = Data de inauguração
| Proprietário = Grupo mantenedor
| Slogan = Lema institucional
| Formato de imagem = HDTV / 4K
}}`,
    snippetEn: `{{Infobox television channel
| title = Channel or network name
| subtitle = Broadcasting network
| Country = Country
| Broadcast area = Nationwide / Regional
| Launched = Launch date
| Owner = Parent organization
| Slogan = Network slogan
| Picture format = HDTV / 4K
}}`,
  },
  {
    id: 'info-teatro',
    category: 'infoboxes',
    name: '{{Info/Peça de teatro}}',
    syntax: '{{Info/Peça de teatro|título=...|dramaturgo=...|estreia=...|atos=...}}',
    descriptionPt: 'Ficha dramatúrgica para peças teatrais, tragédias, comédias e óperas.',
    descriptionEn: 'Dramaturgical infobox for stage plays, musicals, and operas.',
    snippetPt: `{{Info/Peça de teatro
| título = Título da peça
| subtítulo = Obra dramatúrgica
| Dramaturgo = [[Autor da peça]]
| Gênero = Drama / Comédia / Tragédia
| Idioma original = Português
| Estreia = Ano e teatro de estreia
| Estrutura = Número de atos
| Personagens principais = Lista resumida
}}`,
    snippetEn: `{{Infobox play
| title = Play title
| subtitle = Stage play
| Playwright = [[Author name]]
| Genre = Drama / Comedy / Tragedy
| Original language = English
| Date premiered = Premiere year and venue
| Acts = Number of acts
| Characters = Principal characters
}}`,
  },
  {
    id: 'info-quadrinhos',
    category: 'infoboxes',
    name: '{{Info/História em quadrinhos}}',
    syntax: '{{Info/História em quadrinhos|título=...|autor=...|editora=...|volumes=...}}',
    descriptionPt: 'Infocaixa editorial para histórias em quadrinhos, mangás e graphic novels.',
    descriptionEn: 'Publishing infobox for comic books, manga series, and graphic novels.',
    snippetPt: `{{Info/História em quadrinhos
| título = Título da série ou álbum
| subtítulo = História em quadrinhos
| Roteiro = Nome do roteirista
| Arte = Nome do ilustrador
| Editora = Editora original
| Publicação = Período de publicação
| Volumes = Número de edições
| Gênero = Aventura / Ficção científica
}}`,
    snippetEn: `{{Infobox comic book title
| title = Series or graphic novel title
| subtitle = Comic book series
| Writer = Scriptwriter
| Artist = Illustrator
| Publisher = Publishing house
| Schedule = Publication run
| Issues = Issue or volume count
| Genre = Adventure / Sci-fi
}}`,
  },
  {
    id: 'info-podcast',
    category: 'infoboxes',
    name: '{{Info/Podcast}}',
    syntax: '{{Info/Podcast|título=...|apresentador=...|gênero=...|episódios=...}}',
    descriptionPt: 'Infocaixa para podcasts jornalísticos, científicos, narrativos e educativos.',
    descriptionEn: 'Infobox for journalistic, educational, and narrative podcasts.',
    snippetPt: `{{Info/Podcast
| título = Nome do podcast
| subtítulo = Programa em áudio digital
| Apresentação = Apresentadores
| Gênero = Jornalismo / Ciência / História
| Idioma = Português
| Lançamento = Data de estreia
| Episódios = Número de episódios
| Duração média = 45 minutos
}}`,
    snippetEn: `{{Infobox podcast
| title = Podcast name
| subtitle = Digital audio program
| Hosted by = Hosts
| Genre = Journalism / Science / History
| Language = English
| Debut = Premiere date
| Episodes = Episode count
| Length = 45 minutes
}}`,
  },
  {
    id: 'info-aeroporto',
    category: 'infoboxes',
    name: '{{Info/Aeroporto}}',
    syntax: '{{Info/Aeroporto|título=...|iata=...|icao=...|cidade=...}}',
    descriptionPt: 'Infocaixa aeronáutica para aeroportos civis, internacionais e bases aéreas.',
    descriptionEn: 'Aviation infobox for civil airports and airfields with IATA/ICAO codes.',
    snippetPt: `{{Info/Aeroporto
| título = Nome oficial do aeroporto
| subtítulo = Aeroporto internacional
| Código IATA = GRU / GIG
| Código ICAO = SBGR / SBGL
| Cidade atendida = Município e estado
| Inauguração = Ano de abertura
| Altitude = m acima do nível do mar
| Pistas = Dimensões e pavimento
}}`,
    snippetEn: `{{Infobox airport
| title = Official airport name
| subtitle = International airport
| IATA = GRU / LHR
| ICAO = SBGR / EGLL
| Serves = City and region
| Opened = Year opened
| Elevation = m AMSL
| Runways = Dimensions and surface
}}`,
  },
  {
    id: 'info-estacao',
    category: 'infoboxes',
    name: '{{Info/Estação}}',
    syntax: '{{Info/Estação|título=...|linhas=...|inauguração=...|plataformas=...}}',
    descriptionPt: 'Infocaixa de mobilidade para estações de metrô, trem urbano e rodoviárias.',
    descriptionEn: 'Transit infobox for metro, commuter rail, and intercity stations.',
    snippetPt: `{{Info/Estação
| título = Nome da estação
| subtítulo = Estação metroferroviária
| Localização = Bairro, Cidade
| Linhas = Linhas atendidas
| Operadora = Concessionária ou empresa
| Inauguração = Data de abertura
| Plataformas = Quantidade e disposição
| Integração = Modais conectados
}}`,
    snippetEn: `{{Infobox station
| title = Station name
| subtitle = Rail or metro station
| Location = District, City
| Lines = Served lines
| Operated by = Transit operator
| Opened = Opening date
| Platforms = Number of platforms
| Connections = Transit transfers
}}`,
  },
  {
    id: 'info-aeronave',
    category: 'infoboxes',
    name: '{{Info/Aeronave}}',
    syntax: '{{Info/Aeronave|título=...|fabricante=...|primeiro_voo=...|alcance=...}}',
    descriptionPt: 'Ficha aeronáutica para aviões comerciais, planadores, helicópteros e drones.',
    descriptionEn: 'Aerospace infobox for commercial aircraft, helicopters, and gliders.',
    snippetPt: `{{Info/Aeronave
| título = Modelo da aeronave
| subtítulo = Tipo de aeronave
| Fabricante = Indústria aeronáutica
| País de origem = País
| Primeiro voo = Data do voo inaugural
| Introdução = Início de operação
| Unidades produzidas = Quantidade
| Alcance = {{Converter|5000|km|mi}}
}}`,
    snippetEn: `{{Infobox aircraft
| title = Aircraft model
| subtitle = Aircraft type
| Manufacturer = Aerospace manufacturer
| National origin = Country
| First flight = Maiden flight date
| Introduction = Entry into service
| Number built = Units produced
| Range = {{Convert|5000|km|mi}}
}}`,
  },
  {
    id: 'info-navio',
    category: 'infoboxes',
    name: '{{Info/Navio}}',
    syntax: '{{Info/Navio|título=...|classe=...|estaleiro=...|comprimento=...}}',
    descriptionPt: 'Infocaixa naval para navios históricos, embarcações de pesquisa e cargueiros.',
    descriptionEn: 'Maritime infobox for ships, research vessels, and historic fleets.',
    snippetPt: `{{Info/Navio
| título = Nome da embarcação
| subtítulo = Embarcação / Navio
| Classe = Classe naval
| Estaleiro = Construtor
| Lançamento ao mar = Data de lançamento
| Comprimento = {{Converter|120|m|ft}}
| Deslocamento = Toneladas
| Situação = Em serviço / Museu / Descomissionado
}}`,
    snippetEn: `{{Infobox ship
| title = Vessel name
| subtitle = Ship / Vessel
| Class = Ship class
| Builder = Shipyard
| Launched = Launch date
| Length = {{Convert|120|m|ft}}
| Displacement = Tonnes
| Status = Active / Museum ship / Retired
}}`,
  },
  {
    id: 'info-missao-espacial',
    category: 'infoboxes',
    name: '{{Info/Missão espacial}}',
    syntax: '{{Info/Missão espacial|título=...|agência=...|lançamento=...|veículo=...}}',
    descriptionPt: 'Infocaixa astronáutica para sondas, telescópios espaciais e missões tripuladas.',
    descriptionEn: 'Spaceflight infobox for probes, space telescopes, and crewed missions.',
    snippetPt: `{{Info/Missão espacial
| título = Nome da missão
| subtítulo = Missão espacial
| Agência = Agência espacial
| Tipo de missão = Sonda / Observatório / Tripulada
| Lançamento = Data e local de lançamento
| Veículo lançador = Foguete lançador
| Duração = Duração prevista ou total
| Destino = Órbita terrestre / Marte / Ponto L2
}}`,
    snippetEn: `{{Infobox spaceflight
| title = Mission name
| subtitle = Spaceflight mission
| Operator = Space agency
| Mission type = Probe / Observatory / Crewed
| Launch date = Date and launch site
| Rocket = Launch vehicle
| Mission duration = Planned or total duration
| Destination = LEO / Mars / L2 point
}}`,
  },
  {
    id: 'info-alimento',
    category: 'infoboxes',
    name: '{{Info/Alimento}}',
    syntax: '{{Info/Alimento|título=...|origem=...|categoria=...|ingredientes=...}}',
    descriptionPt: 'Infocaixa gastronômica e cultural para pratos típicos, ingredientes e bebidas.',
    descriptionEn: 'Culinary infobox for traditional dishes, ingredients, and beverages.',
    snippetPt: `{{Info/Alimento
| título = Nome do prato ou alimento
| subtítulo = Gastronomia regional
| Categoria = Prato principal / Doce / Bebida
| Origem = País ou região de origem
| Ingredientes principais = Lista de ingredientes
| Temperatura = Quente / Frio
| Variações = Variantes regionais
}}`,
    snippetEn: `{{Infobox food
| title = Dish or food name
| subtitle = Regional cuisine
| Type = Main dish / Pastry / Beverage
| Place of origin = Country or region
| Main ingredients = Key ingredients
| Serving temperature = Hot / Cold
| Variations = Regional variants
}}`,
  },
  {
    id: 'info-campeonato',
    category: 'infoboxes',
    name: '{{Info/Competição esportiva}}',
    syntax: '{{Info/Competição esportiva|título=...|modalidade=...|fundação=...|campeão=...}}',
    descriptionPt: 'Infocaixa esportiva para ligas nacionais, copas continentais e torneios olímpicos.',
    descriptionEn: 'Sports infobox for leagues, championships, and international tournaments.',
    snippetPt: `{{Info/Competição esportiva
| título = Nome da competição
| subtítulo = Torneio esportivo
| Modalidade = Futebol / Basquete / Tênis
| Fundação = Ano da primeira edição
| Confederação = Entidade organizadora
| Participantes = Número de equipes
| Atual campeão = [[Equipe campeã]]
| Maior campeão = [[Equipe recordista]]
}}`,
    snippetEn: `{{Infobox sports league
| title = Competition name
| subtitle = Sports tournament
| Sport = Football / Basketball / Tennis
| Founded = Inaugural year
| Governing body = Organizing federation
| Teams = Number of teams
| Current champion = [[Current champion]]
| Most titles = [[Record holder]]
}}`,
  },
  {
    id: 'info-moeda',
    category: 'infoboxes',
    name: '{{Info/Moeda}}',
    syntax: '{{Info/Moeda|título=...|iso=...|símbolo=...|banco_central=...}}',
    descriptionPt: 'Infocaixa econômica para moedas correntes, sistemas monetários e moedas históricas.',
    descriptionEn: 'Economic infobox for national currencies and historical monetary units.',
    snippetPt: `{{Info/Moeda
| título = Nome da moeda
| subtítulo = Unidade monetária
| Código ISO 4217 = BRL / USD / EUR
| Símbolo = R$ / $ / €
| País emissor = Jurisdição emissora
| Banco central = Autoridade monetária
| Subunidade = 1/100 (centavo)
| Circulação = Em curso / Histórica
}}`,
    snippetEn: `{{Infobox currency
| title = Currency name
| subtitle = Monetary unit
| ISO 4217 = BRL / USD / EUR
| Symbol = R$ / $ / €
| Users = Issuing countries
| Central bank = Monetary authority
| Subunit = 1/100 (cent)
| Status = Active / Historical
}}`,
  },
  {
    id: 'info-escritor',
    category: 'infoboxes',
    name: '{{Info/Escritor}}',
    syntax: '{{Info/Escritor|título=...|movimento=...|gênero=...|obras=...}}',
    descriptionPt: 'Infocaixa biográfica dedicada a escritores, poetas, ensaístas e romancistas.',
    descriptionEn: 'Biographical infobox for writers, poets, novelists, and essayists.',
    snippetPt: `{{Info/Escritor
| título = Nome do escritor
| subtítulo = Escritor / Poeta
| Nascimento = Data e local
| Falecimento = Data e local
| Nacionalidade = Nacionalidade
| Movimento literário = Realismo / Modernismo
| Gênero literário = Romance / Poesia / Ensaio
| Obras notáveis = [[Obra principal]]
| Prêmios = Prêmios literários
}}`,
    snippetEn: `{{Infobox writer
| title = Writer name
| subtitle = Author / Poet
| Born = Birth date and place
| Died = Death date and place
| Nationality = Nationality
| Literary movement = Realism / Modernism
| Genre = Novel / Poetry / Essay
| Notable works = [[Notable work]]
| Awards = Literary awards
}}`,
  },
  {
    id: 'info-filosofo',
    category: 'infoboxes',
    name: '{{Info/Filósofo}}',
    syntax: '{{Info/Filósofo|título=...|época=...|escola=...|ideias=...}}',
    descriptionPt: 'Infocaixa filosófica para pensadores, lógicos e teóricos sociais.',
    descriptionEn: 'Biographical infobox for philosophers, logicians, and thinkers.',
    snippetPt: `{{Info/Filósofo
| título = Nome do filósofo
| subtítulo = Filósofo
| Época = Filosofia moderna / contemporânea
| Escola = Tradição ou escola filosófica
| Principais interesses = Epistemologia / Ética / Lógica
| Ideias notáveis = Conceitos formulados
| Influências = Pensadores anteriores
| Influenciados = Pensadores posteriores
}}`,
    snippetEn: `{{Infobox philosopher
| title = Philosopher name
| subtitle = Philosopher
| Era = Modern / Contemporary philosophy
| School = Philosophical tradition
| Main interests = Epistemology / Ethics / Logic
| Notable ideas = Key concepts
| Influences = Predecessors
| Influenced = Successors
}}`,
  },
  {
    id: 'info-artista',
    category: 'infoboxes',
    name: '{{Info/Artista}}',
    syntax: '{{Info/Artista|título=...|movimento=...|campo=...|obras=...}}',
    descriptionPt: 'Infocaixa para pintores, escultores, arquitetos e artistas visuais.',
    descriptionEn: 'Biographical infobox for painters, sculptors, and visual artists.',
    snippetPt: `{{Info/Artista
| título = Nome do artista
| subtítulo = Artista plástico / visual
| Nascimento = Data e local
| Nacionalidade = Nacionalidade
| Campo = Pintura / Escultura / Gravura
| Movimento estético = Modernismo / Barroco
| Formação = Academia ou mestres
| Obras conhecidas = [[Obra destacada]]
}}`,
    snippetEn: `{{Infobox artist
| title = Artist name
| subtitle = Visual artist
| Born = Birth date and place
| Nationality = Nationality
| Field = Painting / Sculpture / Printmaking
| Movement = Modernism / Baroque
| Education = Academy or mentors
| Notable works = [[Notable artwork]]
}}`,
  },
  {
    id: 'info-monarca',
    category: 'infoboxes',
    name: '{{Info/Monarca}}',
    syntax: '{{Info/Monarca|título=...|reinado=...|antecessor=...|dinastia=...}}',
    descriptionPt: 'Infocaixa historiográfica para monarcas, imperadores, chefes dinásticos e nobres.',
    descriptionEn: 'Historical infobox for monarchs, emperors, and royal houses.',
    snippetPt: `{{Info/Monarca
| título = Nome e título régio
| subtítulo = Monarca / Soberano
| Reinado = Início – término
| Coroação = Data da coroação
| Antecessor = [[Antecessor]]
| Sucessor = [[Sucessor]]
| Casa real = [[Dinastia]]
| Nascimento = Data e local
}}`,
    snippetEn: `{{Infobox royalty
| title = Name and royal title
| subtitle = Monarch / Sovereign
| Reign = Start – end
| Coronation = Coronation date
| Predecessor = [[Predecessor]]
| Successor = [[Successor]]
| House = [[Royal house]]
| Born = Birth date and place
}}`,
  },
  {
    id: 'info-militar',
    category: 'infoboxes',
    name: '{{Info/Militar}}',
    syntax: '{{Info/Militar|título=...|patente=...|ramo=...|batalhas=...}}',
    descriptionPt: 'Infocaixa biográfica para comandantes, generais, almirantes e oficiais.',
    descriptionEn: 'Biographical infobox for military commanders, generals, and officers.',
    snippetPt: `{{Info/Militar
| título = Nome do oficial
| subtítulo = Comandante militar
| Lealdade = País servido
| Ramo = Exército / Marinha / Força Aérea
| Anos de serviço = Período
| Patente = Posto mais alto
| Conflitos = [[Conflito ou campanha]]
| Condecorações = Ordens e medalhas
}}`,
    snippetEn: `{{Infobox military person
| title = Officer name
| subtitle = Military commander
| Allegiance = State served
| Branch = Army / Navy / Air Force
| Years of service = Service span
| Rank = Highest rank
| Battles/wars = [[Conflict or campaign]]
| Awards = Military decorations
}}`,
  },
  {
    id: 'info-santo',
    category: 'infoboxes',
    name: '{{Info/Santo}}',
    syntax: '{{Info/Santo|título=...|veneração=...|festa=...|padroeiro=...}}',
    descriptionPt: 'Infocaixa hagiográfica e histórica para santos, beatos e mártires.',
    descriptionEn: 'Historical infobox for saints, martyrs, and religious figures.',
    snippetPt: `{{Info/Santo
| título = Nome do santo
| subtítulo = Figura religiosa
| Veneração = Tradições que o veneram
| Dia litúrgico = Data celebrada
| Beatificação = Data e pontífice
| Canonização = Data e pontífice
| Padroeiro de = Locais ou ofícios
| Atributos = Símbolos iconográficos
}}`,
    snippetEn: `{{Infobox saint
| title = Saint name
| subtitle = Religious figure
| Venerated in = Denominations
| Feast = Liturgical feast day
| Beatified = Date and authority
| Canonized = Date and authority
| Patronage = Regions or causes
| Attributes = Iconographic symbols
}}`,
  },
  {
    id: 'info-lago',
    category: 'infoboxes',
    name: '{{Info/Lago}}',
    syntax: '{{Info/Lago|título=...|país=...|área=...|profundidade=...}}',
    descriptionPt: 'Infocaixa limnológica para lagos, lagoas, reservatórios e mares interiores.',
    descriptionEn: 'Hydrological infobox for lakes, lagoons, and reservoirs.',
    snippetPt: `{{Info/Lago
| título = Nome do lago ou lagoa
| subtítulo = Corpo de água
| País = País ou fronteira
| Tipo = Tectônico / Glacial / Artificial
| Área de superfície = {{Converter|400|km2|ha}}
| Profundidade máxima = {{Converter|80|m|ft}}
| Afluentes = Principais rios tributários
| Efluentes = Rios emissários
}}`,
    snippetEn: `{{Infobox body of water
| title = Lake or lagoon name
| subtitle = Body of water
| Country = Country or border
| Type = Tectonic / Glacial / Reservoir
| Surface area = {{Convert|400|km2|ha}}
| Max. depth = {{Convert|80|m|ft}}
| Inflow = Primary inflows
| Outflow = Primary outflows
}}`,
  },
  {
    id: 'info-deserto',
    category: 'infoboxes',
    name: '{{Info/Deserto}}',
    syntax: '{{Info/Deserto|título=...|continente=...|área=...|clima=...}}',
    descriptionPt: 'Infocaixa ecológica para desertos, savanas, florestas e ecorregiões.',
    descriptionEn: 'Biogeographical infobox for deserts, biomes, and ecoregions.',
    snippetPt: `{{Info/Deserto
| título = Nome do bioma ou deserto
| subtítulo = Ecorregião terrestre
| Tipo = Deserto árido / Semiárido / Floresta
| Continente = Continente
| País = Países abrangidos
| Área = {{Converter|90000|km2|ha}}
| Clima = Classificação Köppen
| Cobertura vegetal = Flora característica
}}`,
    snippetEn: `{{Infobox ecoregion
| title = Biome or desert name
| subtitle = Terrestrial ecoregion
| Biome = Arid desert / Semi-arid / Forest
| Continent = Continent
| Country = Countries covered
| Area = {{Convert|90000|km2|ha}}
| Climate = Köppen climate type
| Flora = Characteristic vegetation
}}`,
  },
  {
    id: 'info-patrimonio',
    category: 'infoboxes',
    name: '{{Info/Patrimônio Mundial}}',
    syntax: '{{Info/Patrimônio Mundial|título=...|país=...|critérios=...|inscrição=...}}',
    descriptionPt: 'Infocaixa dedicada a sítios culturais e naturais tombados pela UNESCO.',
    descriptionEn: 'Infobox for UNESCO World Heritage cultural and natural sites.',
    snippetPt: `{{Info/Patrimônio Mundial
| título = Nome do sítio tombado
| subtítulo = Patrimônio Mundial da UNESCO
| País = País
| Tipo = Cultural / Natural / Misto
| Critérios = (i), (iii), (iv)
| Referência = Número de registro
| Ano de inscrição = Ano de tombamento
| Região UNESCO = América Latina e Caribe
}}`,
    snippetEn: `{{Infobox UNESCO World Heritage Site
| title = Heritage site name
| subtitle = UNESCO World Heritage Site
| Country = Country
| Type = Cultural / Natural / Mixed
| Criteria = (i), (iii), (iv)
| Reference = Reference number
| Inscription = Year inscribed
| Region = Geographic region
}}`,
  },
  {
    id: 'info-rodovia',
    category: 'infoboxes',
    name: '{{Info/Rodovia}}',
    syntax: '{{Info/Rodovia|título=...|país=...|extensão=...|origem=...|destino=...}}',
    descriptionPt: 'Infocaixa viária para rodovias, autoestradas, ferrovias e corredores logísticos.',
    descriptionEn: 'Transport infobox for highways, motorways, and trunk routes.',
    snippetPt: `{{Info/Rodovia
| título = Identificação da rodovia
| subtítulo = Rodovia federal / estadual
| País = País
| Extensão = {{Converter|650|km|mi}}
| Inauguração = Ano de abertura
| Origem = Município inicial
| Destino = Município terminal
| Principais cidades = Cidades interligadas
}}`,
    snippetEn: `{{Infobox road
| title = Route designation
| subtitle = National highway
| Country = Country
| Length = {{Convert|650|km|mi}}
| Opened = Year opened
| Terminus A = Starting city
| Terminus B = Ending city
| Major cities = Connected cities
}}`,
  },
  {
    id: 'info-ponte',
    category: 'infoboxes',
    name: '{{Info/Ponte}}',
    syntax: '{{Info/Ponte|título=...|transpõe=...|comprimento=...|vão=...}}',
    descriptionPt: 'Infocaixa de engenharia civil para pontes, viadutos, aquedutos e túneis.',
    descriptionEn: 'Civil engineering infobox for bridges, viaducts, and tunnels.',
    snippetPt: `{{Info/Ponte
| título = Nome da ponte ou viaduto
| subtítulo = Obra de infraestrutura
| Transpõe = Rio / Baía / Vale
| Localização = Cidade ou ligação
| Tipo estrutural = Estaiada / Pênsil / Arco
| Comprimento total = {{Converter|1300|m|ft}}
| Maior vão = m
| Inauguração = Data de abertura
}}`,
    snippetEn: `{{Infobox bridge
| title = Bridge or viaduct name
| subtitle = Infrastructure landmark
| Crosses = River / Bay / Valley
| Locale = City or crossing
| Design = Cable-stayed / Suspension / Arch
| Total length = {{Convert|1300|m|ft}}
| Longest span = m
| Opened = Opening date
}}`,
  },
  {
    id: 'info-estrela',
    category: 'infoboxes',
    name: '{{Info/Estrela}}',
    syntax: '{{Info/Estrela|título=...|constelação=...|tipo_espectral=...|distância=...}}',
    descriptionPt: 'Infocaixa astrofísica para estrelas, anãs brancas, pulsares e sistemas binários.',
    descriptionEn: 'Astrophysical infobox for stars, pulsars, and binary star systems.',
    snippetPt: `{{Info/Estrela
| título = Nome ou designação estelar
| subtítulo = Estrela / Sistema estelar
| Constelação = Constelação
| Tipo espectral = G2V / M1
| Magnitude aparente = +1,2
| Distância = Anos-luz (parsecs)
| Massa = Massas solares (M☉)
| Luminosidade = Luminosidades solares (L☉)
}}`,
    snippetEn: `{{Infobox star
| title = Star name or designation
| subtitle = Star / Binary system
| Constellation = Constellation
| Spectral type = G2V / M1
| Apparent magnitude = +1.2
| Distance = Light-years (parsecs)
| Mass = Solar masses (M☉)
| Luminosity = Solar luminosities (L☉)
}}`,
  },
  {
    id: 'info-galaxia',
    category: 'infoboxes',
    name: '{{Info/Galáxia}}',
    syntax: '{{Info/Galáxia|título=...|constelação=...|tipo=...|distância=...}}',
    descriptionPt: 'Infocaixa cosmológica para galáxias, nebulosas, quasares e aglomerados.',
    descriptionEn: 'Extragalactic infobox for galaxies, nebulae, and star clusters.',
    snippetPt: `{{Info/Galáxia
| título = Nome ou catálogo NGC/M
| subtítulo = Galáxia / Objeto de céu profundo
| Constelação = Constelação
| Tipo morfológico = Espiral barrada / Elíptica
| Distância = Megaparsecs (Mly)
| Desvio para o vermelho = z
| Diâmetro aparente = Anos-luz
| Descoberta = Ano e astrônomo
}}`,
    snippetEn: `{{Infobox galaxy
| title = Galaxy name or catalog ID
| subtitle = Galaxy / Deep-sky object
| Constellation = Constellation
| Type = Barred spiral / Elliptical
| Distance = Megaparsecs (Mly)
| Redshift = z
| Size = Diameter in light-years
| Discovery = Year and astronomer
}}`,
  },
  {
    id: 'info-mineral',
    category: 'infoboxes',
    name: '{{Info/Mineral}}',
    syntax: '{{Info/Mineral|título=...|fórmula=...|sistema=...|dureza=...}}',
    descriptionPt: 'Infocaixa mineralógica com sistema cristalino, dureza Mohs e composição.',
    descriptionEn: 'Mineralogy infobox with chemical formula, crystal system, and Mohs hardness.',
    snippetPt: `{{Info/Mineral
| título = Nome do mineral
| subtítulo = Espécie mineral
| Categoria = Silicatos / Óxidos / Carbonatos
| Fórmula química = SiO₂
| Sistema cristalino = Hexagonal / Cúbico
| Dureza Mohs = 7
| Brilho = Vítreo / Metálico
| Cor = Incolor / Variável
}}`,
    snippetEn: `{{Infobox mineral
| title = Mineral name
| subtitle = Mineral species
| Category = Silicate / Oxide / Carbonate
| Formula = SiO₂
| Crystal system = Hexagonal / Cubic
| Mohs hardness = 7
| Luster = Vitreous / Metallic
| Color = Colorless / Variable
}}`,
  },
  {
    id: 'info-unidade',
    category: 'infoboxes',
    name: '{{Info/Unidade}}',
    syntax: '{{Info/Unidade|título=...|sistema=...|grandeza=...|símbolo=...}}',
    descriptionPt: 'Infocaixa metrológica para unidades do Sistema Internacional (SI) e derivadas.',
    descriptionEn: 'Metrology infobox for SI and historical units of measurement.',
    snippetPt: `{{Info/Unidade
| título = Nome da unidade
| subtítulo = Unidade de medida
| Sistema = Sistema Internacional (SI)
| Grandeza física = Comprimento / Energia / Pressão
| Símbolo = m / J / Pa
| Em unidades básicas SI = kg·m²·s⁻²
| Origem do nome = Homenagem científica
}}`,
    snippetEn: `{{Infobox unit
| title = Unit name
| subtitle = Unit of measurement
| Unit system = International System (SI)
| Unit of = Physical quantity
| Symbol = m / J / Pa
| SI base units = kg·m²·s⁻²
| Named after = Eponymous scientist
}}`,
  },
  {
    id: 'info-constante',
    category: 'infoboxes',
    name: '{{Info/Constante física}}',
    syntax: '{{Info/Constante física|título=...|símbolo=...|valor=...|unidade=...}}',
    descriptionPt: 'Infocaixa para constantes fundamentais da física e grandezas matemáticas.',
    descriptionEn: 'Infobox for fundamental physical constants and mathematical quantities.',
    snippetPt: `{{Info/Constante física
| título = Nome da constante
| subtítulo = Constante fundamental
| Símbolo comum = c / h / G
| Valor numérico = Valor CODATA
| Incerteza padrão = Exata / ± erro
| Unidade SI = Unidade dimensional
| Área = Mecânica quântica / Relatividade
}}`,
    snippetEn: `{{Infobox physical quantity
| title = Constant name
| subtitle = Fundamental physical constant
| Common symbols = c / h / G
| Numeric value = CODATA value
| Uncertainty = Exact / ± error
| SI unit = Dimensional unit
| Domain = Quantum mechanics / Relativity
}}`,
  },
  {
    id: 'info-protocolo',
    category: 'infoboxes',
    name: '{{Info/Protocolo de rede}}',
    syntax: '{{Info/Protocolo de rede|título=...|camada=...|porta=...|rfc=...}}',
    descriptionPt: 'Infocaixa de redes de computadores para protocolos de internet, transporte e segurança.',
    descriptionEn: 'Networking infobox for internet, transport, and security protocols.',
    snippetPt: `{{Info/Protocolo de rede
| título = Sigla e nome do protocolo
| subtítulo = Protocolo de comunicação
| Camada OSI = Aplicação / Transporte
| Porta padrão = 443 / 80 / 53
| Transporte = TCP / UDP / QUIC
| Especificação = RFC correspondente
| Finalidade = Transferência / Autenticação
}}`,
    snippetEn: `{{Infobox network protocol
| title = Protocol acronym & name
| subtitle = Communication protocol
| OSI layer = Application / Transport
| Port = 443 / 80 / 53
| Transport = TCP / UDP / QUIC
| Standard = Relevant RFC
| Purpose = Transfer / Encryption
}}`,
  },
  {
    id: 'info-distro',
    category: 'infoboxes',
    name: '{{Info/Distribuição Linux}}',
    syntax: '{{Info/Distribuição Linux|título=...|base=...|pacotes=...|licença=...}}',
    descriptionPt: 'Infocaixa dedicada a distribuições Linux, BSD e sistemas operacionais livres.',
    descriptionEn: 'Infobox for Linux distributions, BSD variants, and free OS projects.',
    snippetPt: `{{Info/Distribuição Linux
| título = Nome da distribuição
| subtítulo = Distribuição Linux
| Baseada em = Debian / Arch / Independente
| Família = GNU/Linux
| Gerenciador de pacotes = APT / DNF / Pacman
| Modelo de atualização = Estável / Contínuo (Rolling)
| Ambiente padrão = GNOME / KDE Plasma
| Licença = GPL e licenças livres
}}`,
    snippetEn: `{{Infobox Linux distribution
| title = Distribution name
| subtitle = Linux distribution
| OS family = GNU/Linux
| Based on = Debian / Arch / Independent
| Package manager = APT / DNF / Pacman
| Update model = Fixed release / Rolling
| Default desktop = GNOME / KDE Plasma
| License = GPL and free licenses
}}`,
  },
  {
    id: 'info-console',
    category: 'infoboxes',
    name: '{{Info/Console}}',
    syntax: '{{Info/Console|título=...|fabricante=...|geração=...|lançamento=...}}',
    descriptionPt: 'Infocaixa técnica para consoles de mesa e portáteis de videogame.',
    descriptionEn: 'Technical infobox for home and handheld video game consoles.',
    snippetPt: `{{Info/Console
| título = Nome do console
| subtítulo = Console de videogame
| Fabricante = Empresa fabricante
| Geração = Oitava / Nona geração
| Lançamento = Ano de estreia
| Mídia = Disco óptico / Cartucho / Digital
| CPU = Arquitetura do processador
| Unidades vendidas = Estimativa global
}}`,
    snippetEn: `{{Infobox video game console
| title = Console name
| subtitle = Video game console
| Manufacturer = Manufacturer
| Generation = Eighth / Ninth generation
| Release date = Launch year
| Media = Optical disc / Cartridge / Digital
| CPU = Processor architecture
| Units sold = Global sales estimate
}}`,
  },
  {
    id: 'info-navegador',
    category: 'infoboxes',
    name: '{{Info/Navegador}}',
    syntax: '{{Info/Navegador|título=...|desenvolvedor=...|motor=...|licença=...}}',
    descriptionPt: 'Infocaixa para navegadores web, motores de renderização e clientes de rede.',
    descriptionEn: 'Software infobox for web browsers and rendering engines.',
    snippetPt: `{{Info/Navegador
| título = Nome do navegador
| subtítulo = Navegador web
| Desenvolvedor = Projeto ou fundação
| Lançamento inicial = Ano
| Motor de renderização = Gecko / Blink / WebKit
| Escrito em = C++, Rust, TypeScript
| Plataformas = Linux, Windows, macOS, Android
| Licença = MPL 2.0 / BSD
}}`,
    snippetEn: `{{Infobox web browser
| title = Browser name
| subtitle = Web browser
| Developer = Project or foundation
| Initial release = Year
| Engine = Gecko / Blink / WebKit
| Written in = C++, Rust, TypeScript
| Operating system = Linux, Windows, macOS, Android
| License = MPL 2.0 / BSD
}}`,
  },
  {
    id: 'info-instrumento',
    category: 'infoboxes',
    name: '{{Info/Instrumento musical}}',
    syntax: '{{Info/Instrumento musical|título=...|classificação=...|origem=...|extensão=...}}',
    descriptionPt: 'Infocaixa organológica para instrumentos musicais acústicos e eletrônicos.',
    descriptionEn: 'Organology infobox for acoustic and electronic musical instruments.',
    snippetPt: `{{Info/Instrumento musical
| título = Nome do instrumento
| subtítulo = Instrumento musical
| Classificação = Cordofone / Aerofone / Percussão
| Hornbostel-Sachs = Código classificatório
| Origem = Região e período histórico
| Extensão sonora = Notas de alcance
| Relacionados = Instrumentos da mesma família
}}`,
    snippetEn: `{{Infobox instrument
| title = Instrument name
| subtitle = Musical instrument
| Classification = Chordophone / Aerophone / Percussion
| Hornbostel-Sachs = Classification code
| Origin = Region and historical era
| Playing range = Pitch range
| Related instruments = Family instruments
}}`,
  },
  {
    id: 'info-genero-musical',
    category: 'infoboxes',
    name: '{{Info/Gênero musical}}',
    syntax: '{{Info/Gênero musical|título=...|origens=...|contexto=...|instrumentos=...}}',
    descriptionPt: 'Infocaixa musicológica para gêneros, ritmos, estilos e movimentos musicais.',
    descriptionEn: 'Musicology infobox for musical genres, styles, and movements.',
    snippetPt: `{{Info/Gênero musical
| título = Nome do gênero
| subtítulo = Gênero musical
| Origens estilísticas = Estilos precursores
| Contexto cultural = Década e região de origem
| Instrumentos típicos = Formação instrumental
| Subgêneros = Vertentes derivadas
| Fusões = Gêneros híbridos
}}`,
    snippetEn: `{{Infobox music genre
| title = Genre name
| subtitle = Music genre
| Stylistic origins = Parent styles
| Cultural origins = Era and region
| Typical instruments = Standard instrumentation
| Subgenres = Derivative styles
| Fusion genres = Hybrid genres
}}`,
  },
  {
    id: 'info-festival',
    category: 'infoboxes',
    name: '{{Info/Festival}}',
    syntax: '{{Info/Festival|título=...|localização=...|fundação=...|gênero=...}}',
    descriptionPt: 'Infocaixa para festivais de cinema, música, literatura e artes cênicas.',
    descriptionEn: 'Cultural infobox for film, music, literary, and arts festivals.',
    snippetPt: `{{Info/Festival
| título = Nome do festival
| subtítulo = Evento cultural
| Localização = Cidade, País
| Fundação = Ano da primeira edição
| Periodicidade = Anual / Bienal
| Gênero = Cinema / Música / Literatura
| Público estimado = Participantes por edição
}}`,
    snippetEn: `{{Infobox festival
| title = Festival name
| subtitle = Cultural event
| Location = City, Country
| Founded = Inaugural year
| Frequency = Annual / Biennial
| Genre = Film / Music / Literature
| Attendance = Estimated attendance
}}`,
  },
  {
    id: 'info-olimpiadas',
    category: 'infoboxes',
    name: '{{Info/Jogos Olímpicos}}',
    syntax: '{{Info/Jogos Olímpicos|título=...|cidade=...|países=...|atletas=...}}',
    descriptionPt: 'Infocaixa histórica para edições dos Jogos Olímpicos, Paralímpicos e Pan-Americanos.',
    descriptionEn: 'Historical infobox for Olympic, Paralympic, and multi-sport Games.',
    snippetPt: `{{Info/Jogos Olímpicos
| título = Edição dos Jogos
| subtítulo = Evento multiesportivo
| Cidade-sede = Cidade, País
| Lema oficial = Lema da edição
| Países participantes = Quantidade de CONs
| Atletas = Número de competidores
| Eventos = Modalidades e provas
| Abertura = Data da cerimônia de abertura
}}`,
    snippetEn: `{{Infobox Olympic games
| title = Games edition
| subtitle = Multi-sport event
| Host city = City, Country
| Motto = Official motto
| Nations = Participating NOCs
| Athletes = Competing athletes
| Events = Disciplines and events
| Opening = Opening ceremony date
}}`,
  },
  {
    id: 'info-estadio',
    category: 'infoboxes',
    name: '{{Info/Estádio}}',
    syntax: '{{Info/Estádio|título=...|localização=...|capacidade=...|inauguração=...}}',
    descriptionPt: 'Infocaixa para estádios, arenas esportivas, autódromos e ginásios.',
    descriptionEn: 'Infobox for stadiums, sports arenas, race tracks, and venues.',
    snippetPt: `{{Info/Estádio
| título = Nome do estádio ou arena
| subtítulo = Praça esportiva
| Localização = Cidade, País
| Inauguração = Data de inauguração
| Capacidade = Lotação oficial
| Superfície = Grama natural / Sintética / Pista
| Mandantes = [[Clube ou seleção]]
}}`,
    snippetEn: `{{Infobox venue
| title = Stadium or arena name
| subtitle = Sports venue
| Location = City, Country
| Opened = Opening date
| Capacity = Seating capacity
| Surface = Grass / Artificial turf / Track
| Tenants = [[Club or national team]]
}}`,
  },
  {
    id: 'info-era-geologica',
    category: 'infoboxes',
    name: '{{Info/Era geológica}}',
    syntax: '{{Info/Era geológica|título=...|éon=...|início=...|término=...}}',
    descriptionPt: 'Infocaixa estratigráfica para éons, eras, períodos e épocas geológicas.',
    descriptionEn: 'Stratigraphic infobox for geological eons, eras, periods, and epochs.',
    snippetPt: `{{Info/Era geológica
| título = Nome do período ou época
| subtítulo = Divisão geocronológica
| Éon = Fanerozoico
| Era = Mesozoico / Cenozoico
| Início = Milhões de anos atrás (Ma)
| Término = Milhões de anos atrás (Ma)
| Marcos biológicos = Radiações ou extinções
}}`,
    snippetEn: `{{Infobox geological period
| title = Period or epoch name
| subtitle = Geochronological unit
| Eon = Phanerozoic
| Era = Mesozoic / Cenozoic
| Start = Million years ago (Ma)
| End = Million years ago (Ma)
| Major events = Radiations or extinctions
}}`,
  },
  {
    id: 'info-sistema-escrita',
    category: 'infoboxes',
    name: '{{Info/Sistema de escrita}}',
    syntax: '{{Info/Sistema de escrita|título=...|tipo=...|idiomas=...|iso15924=...}}',
    descriptionPt: 'Infocaixa paleográfica e linguística para alfabetos, silabários e escritas.',
    descriptionEn: 'Linguistic infobox for alphabets, syllabaries, logographies, and scripts.',
    snippetPt: `{{Info/Sistema de escrita
| título = Nome do alfabeto ou escrita
| subtítulo = Sistema de escrita
| Tipo = Alfabeto / Abjad / Silabário / Logográfico
| Direção = Esquerda para a direita
| Idiomas = Línguas que utilizam o sistema
| Período = Origem histórica
| Sistemas relacionados = Escritas irmãs ou derivadas
| ISO 15924 = Código ISO
}}`,
    snippetEn: `{{Infobox writing system
| title = Script name
| subtitle = Writing system
| Type = Alphabet / Abjad / Syllabary / Logographic
| Direction = Left-to-right
| Languages = Languages using script
| Time period = Historical origin
| Sister systems = Related scripts
| ISO 15924 = ISO code
}}`,
  },
  {
    id: 'info-sindicato',
    category: 'infoboxes',
    name: '{{Info/Sindicato}}',
    syntax: '{{Info/Sindicato|título=...|fundação=...|membros=...|afiliação=...}}',
    descriptionPt: 'Infocaixa institucional para sindicatos, centrais trabalhistas e conselhos de classe.',
    descriptionEn: 'Institutional infobox for labor unions, federations, and guilds.',
    snippetPt: `{{Info/Sindicato
| título = Nome do sindicato ou central
| subtítulo = Organização sindical
| Fundação = Ano de criação
| Sede = Cidade, País
| Membros = Número de filiados
| Categoria = Setor representado
| Afiliação = Central ou confederação
}}`,
    snippetEn: `{{Infobox union
| title = Union or federation name
| subtitle = Labor organization
| Founded = Year founded
| Headquarters = City, Country
| Members = Membership count
| Industry = Represented sector
| Affiliation = Confederation
}}`,
  },
  {
    id: 'info-tribunal',
    category: 'infoboxes',
    name: '{{Info/Tribunal}}',
    syntax: '{{Info/Tribunal|título=...|jurisdição=...|sede=...|composição=...}}',
    descriptionPt: 'Infocaixa jurídica para cortes supremas, tribunais constitucionais e cortes internacionais.',
    descriptionEn: 'Judicial infobox for supreme courts, constitutional courts, and tribunals.',
    snippetPt: `{{Info/Tribunal
| título = Nome da corte ou tribunal
| subtítulo = Órgão do Poder Judiciário
| Jurisdição = Nacional / Internacional
| Sede = Cidade, País
| Criação = Ano ou norma instituidora
| Composição = Número de magistrados
| Presidência = Presidente atual
}}`,
    snippetEn: `{{Infobox court
| title = Court name
| subtitle = Judicial body
| Jurisdiction = National / International
| Location = City, Country
| Established = Year established
| Number of positions = Justices or judges
| Chief judge = Current president
}}`,
  },
  {
    id: 'info-guerra',
    category: 'infoboxes',
    name: '{{Info/Guerra}}',
    syntax: '{{Info/Guerra|título=...|período=...|teatro=...|desfecho=...}}',
    descriptionPt: 'Infocaixa historiográfica para guerras globais, civis e campanhas de longa duração.',
    descriptionEn: 'Historical infobox for multi-theater wars and prolonged conflicts.',
    snippetPt: `{{Info/Guerra
| título = Nome da guerra
| subtítulo = Conflito armado histórico
| Período = Data inicial – data final
| Teatro de operações = Regiões envolvidas
| Desfecho = Resultado e tratados de paz
| Beligerantes = Coalizões e Estados
| Baixas estimadas = Totais documentados
}}`,
    snippetEn: `{{Infobox war
| title = War name
| subtitle = Historical armed conflict
| Date = Start date – end date
| Location = Theaters of operation
| Result = Outcome and peace treaties
| Belligerents = Coalitions and states
| Casualties = Documented totals
}}`,
  },
  {
    id: 'info-hospital',
    category: 'infoboxes',
    name: '{{Info/Hospital}}',
    syntax: '{{Info/Hospital|título=...|localização=...|tipo=...|leitos=...}}',
    descriptionPt: 'Infocaixa institucional para hospitais, centros médicos e complexos clínicos.',
    descriptionEn: 'Institutional infobox for hospitals, clinics, and medical centers.',
    snippetPt: `{{Info/Hospital
| título = Nome do hospital
| subtítulo = Instituição de saúde
| Localização = Cidade, Estado, País
| Mantenedora = Rede pública ou fundação
| Tipo = Geral / Universitário / Especializado
| Leitos = Capacidade instalada
| Fundação = Ano de inauguração
| Emergência = Sim / Não
}}`,
    snippetEn: `{{Infobox hospital
| title = Hospital name
| subtitle = Healthcare facility
| Location = City, Region, Country
| Funding = Public / Teaching / Private
| Type = General / Specialist
| Beds = Bed capacity
| Founded = Year opened
| Emergency department = Yes / No
}}`,
  },
  {
    id: 'info-biblioteca',
    category: 'infoboxes',
    name: '{{Info/Biblioteca}}',
    syntax: '{{Info/Biblioteca|título=...|localização=...|acervo=...|fundação=...}}',
    descriptionPt: 'Infocaixa institucional para bibliotecas nacionais, universitárias e arquivos públicos.',
    descriptionEn: 'Institutional infobox for national, public, and research libraries.',
    snippetPt: `{{Info/Biblioteca
| título = Nome da biblioteca
| subtítulo = Biblioteca e acervo documental
| Localização = Cidade, País
| Tipo = Nacional / Pública / Universitária
| Fundação = Ano de criação
| Acervo = Volume estimado de itens
| Depósito legal = Sim / Não
| Direção = Cargo ou responsável
}}`,
    snippetEn: `{{Infobox library
| title = Library name
| subtitle = Research & archive library
| Location = City, Country
| Type = National / Public / Academic
| Established = Year founded
| Collection size = Estimated holdings
| Legal deposit = Yes / No
| Director = Current director
}}`,
  },
  {
    id: 'info-banco',
    category: 'infoboxes',
    name: '{{Info/Banco}}',
    syntax: '{{Info/Banco|título=...|tipo=...|sede=...|fundação=...}}',
    descriptionPt: 'Infocaixa econômica para bancos centrais, comerciais e instituições financeiras.',
    descriptionEn: 'Financial infobox for central, commercial, and development banks.',
    snippetPt: `{{Info/Banco
| título = Nome da instituição bancária
| subtítulo = Instituição financeira
| Tipo = Banco central / Comercial / Cooperativo
| Sede = Cidade, País
| Fundação = Ano de fundação
| Área de atuação = Nacional / Internacional
| Ativos totais = Valor patrimonial
| Produtos = Crédito, depósitos, câmbio
}}`,
    snippetEn: `{{Infobox bank
| title = Bank name
| subtitle = Financial institution
| Type = Central bank / Commercial / Cooperative
| Headquarters = City, Country
| Founded = Year established
| Area served = National / Global
| Total assets = Reported assets
| Products = Banking, credit, treasury
}}`,
  },
  {
    id: 'info-companhia-aerea',
    category: 'infoboxes',
    name: '{{Info/Companhia aérea}}',
    syntax: '{{Info/Companhia aérea|título=...|iata=...|icao=...|frota=...}}',
    descriptionPt: 'Infocaixa para empresas de transporte aéreo comercial e regional.',
    descriptionEn: 'Aviation infobox for commercial and cargo airlines.',
    snippetPt: `{{Info/Companhia aérea
| título = Nome da companhia aérea
| subtítulo = Empresa de aviação civil
| Código IATA = XX
| Código ICAO = XXX
| Hubs = [[Aeroporto principal]]
| Frota = Número de aeronaves
| Destinos = Quantidade de destinos
| Fundação = Ano de fundação
}}`,
    snippetEn: `{{Infobox airline
| title = Airline name
| subtitle = Commercial air carrier
| IATA = XX
| ICAO = XXX
| Hubs = [[Primary Airport]]
| Fleet size = Number of aircraft
| Destinations = Number of destinations
| Founded = Year founded
}}`,
  },
  {
    id: 'info-constituicao',
    category: 'infoboxes',
    name: '{{Info/Constituição}}',
    syntax: '{{Info/Constituição|título=...|país=...|promulgação=...|vigência=...}}',
    descriptionPt: 'Infocaixa jurídica para cartas constitucionais, códigos fundamentais e estatutos de Estado.',
    descriptionEn: 'Constitutional infobox for national constitutions and fundamental charters.',
    snippetPt: `{{Info/Constituição
| título = Constituição vigente
| subtítulo = Carta constitucional
| Jurisdição = País ou federação
| Promulgação = Data de promulgação
| Vigência = Em vigor / Revogada
| Sistema de governo = República / Monarquia
| Emendas = Número de emendas
| Texto completo = [[Wikisource]]
}}`,
    snippetEn: `{{Infobox constitution
| title = Constitution title
| subtitle = Fundamental national law
| Jurisdiction = Country or federation
| Ratified = Date ratified
| Status = In force / Superseded
| Government system = Republic / Monarchy
| Amendments = Amendment count
| Full text = [[Wikisource]]
}}`,
  },
  {
    id: 'info-ferrovia',
    category: 'infoboxes',
    name: '{{Info/Ferrovia}}',
    syntax: '{{Info/Ferrovia|título=...|extensão=...|bitola=...|inauguração=...}}',
    descriptionPt: 'Infocaixa técnica para linhas férreas, corredores ferroviários e trens regionais.',
    descriptionEn: 'Technical infobox for railway lines, freight corridors, and intercity rail.',
    snippetPt: `{{Info/Ferrovia
| título = Nome da ferrovia ou linha
| subtítulo = Linha ferroviária
| País = País
| Terminais = Estação inicial – Estação final
| Extensão = {{Converter|420|km|mi}}
| Bitola = 1 435 mm / 1 600 mm
| Eletrificação = Corrente contínua / Diesel
| Inauguração = Ano de abertura
}}`,
    snippetEn: `{{Infobox rail line
| title = Railway line name
| subtitle = Rail transport line
| Country = Country
| Termini = Origin – Destination
| Line length = {{Convert|420|km|mi}}
| Track gauge = 1,435 mm standard gauge
| Electrification = Overhead / Diesel
| Opened = Year opened
}}`,
  },
  {
    id: 'info-metro',
    category: 'infoboxes',
    name: '{{Info/Metrô}}',
    syntax: '{{Info/Metrô|título=...|cidade=...|linhas=...|estações=...}}',
    descriptionPt: 'Infocaixa de mobilidade urbana para sistemas de metropolitano e trens urbanos.',
    descriptionEn: 'Transit infobox for rapid transit and urban metro networks.',
    snippetPt: `{{Info/Metrô
| título = Sistema metroviário
| subtítulo = Transporte rápido urbano
| Cidade = Cidade atendida
| Linhas = Quantidade de linhas
| Estações = Número de estações
| Extensão da rede = {{Converter|85|km|mi}}
| Passageiros anuais = Estimativa anual
| Inauguração = Ano de inauguração
}}`,
    snippetEn: `{{Infobox metro
| title = Metro system name
| subtitle = Urban rapid transit
| Locale = City / Metropolitan area
| Number of lines = Line count
| Number of stations = Station count
| System length = {{Convert|85|km|mi}}
| Annual ridership = Annual ridership
| Began operation = Opening year
}}`,
  },
  {
    id: 'info-porto',
    category: 'infoboxes',
    name: '{{Info/Porto}}',
    syntax: '{{Info/Porto|título=...|localização=...|profundidade=...|movimentação=...}}',
    descriptionPt: 'Infocaixa logística para portos marítimos, fluviais e terminais portuários.',
    descriptionEn: 'Maritime infobox for seaports, river ports, and shipping terminals.',
    snippetPt: `{{Info/Porto
| título = Nome do porto
| subtítulo = Complexo portuário
| Localização = Cidade, País
| Corpo de água = Oceano, baía ou rio
| Calado máximo = Profundidade em metros
| Berços = Quantidade de berços
| Movimentação anual = Toneladas ou TEUs
| Inauguração = Ano de abertura
}}`,
    snippetEn: `{{Infobox port
| title = Port name
| subtitle = Maritime port facility
| Location = City, Country
| Body of water = Ocean, bay, or river
| Max draft = Depth in meters
| Berths = Number of berths
| Annual cargo = Tonnage / TEUs
| Opened = Year opened
}}`,
  },
  {
    id: 'info-usina',
    category: 'infoboxes',
    name: '{{Info/Usina elétrica}}',
    syntax: '{{Info/Usina elétrica|título=...|tipo=...|capacidade=...|localização=...}}',
    descriptionPt: 'Infocaixa de engenharia energética para usinas hidrelétricas, solares, eólicas e térmicas.',
    descriptionEn: 'Engineering infobox for hydroelectric, solar, wind, and nuclear power stations.',
    snippetPt: `{{Info/Usina elétrica
| título = Nome da usina
| subtítulo = Central geradora de energia
| Tipo = Hidrelétrica / Solar / Eólica / Nuclear
| Localização = Município, País
| Capacidade instalada = MW ou GW
| Geração anual = GWh ou TWh
| Operadora = Empresa ou consórcio
| Início de operação = Ano
}}`,
    snippetEn: `{{Infobox power station
| title = Power station name
| subtitle = Electrical generating plant
| Type = Hydroelectric / Solar / Wind / Nuclear
| Location = Municipality, Country
| Nameplate capacity = MW or GW
| Annual generation = GWh or TWh
| Operator = Operating utility
| Commissioned = Commissioning year
}}`,
  },
  {
    id: 'info-barragem',
    category: 'infoboxes',
    name: '{{Info/Barragem}}',
    syntax: '{{Info/Barragem|título=...|rio=...|altura=...|reservatório=...}}',
    descriptionPt: 'Infocaixa de infraestrutura hídrica para barragens, represas e diques.',
    descriptionEn: 'Civil engineering infobox for dams, reservoirs, and water barriers.',
    snippetPt: `{{Info/Barragem
| título = Nome da barragem
| subtítulo = Infraestrutura hidráulica
| Rio represado = Curso de água
| Localização = Região, País
| Altura = {{Converter|95|m|ft}}
| Comprimento da crista = m
| Capacidade do reservatório = milhões de m³
| Conclusão = Ano de conclusão
}}`,
    snippetEn: `{{Infobox dam
| title = Dam name
| subtitle = Water impoundment structure
| Impounds = River name
| Location = Region, Country
| Height = {{Convert|95|m|ft}}
| Crest length = m
| Reservoir capacity = million m³
| Opening date = Completion year
}}`,
  },
  {
    id: 'info-rede-social',
    category: 'infoboxes',
    name: '{{Info/Rede social}}',
    syntax: '{{Info/Rede social|título=...|lançamento=...|mantenedor=...|modelo=...}}',
    descriptionPt: 'Infocaixa para redes sociais, plataformas comunitárias e serviços de mensagens.',
    descriptionEn: 'Technology infobox for social networks, community platforms, and messaging apps.',
    snippetPt: `{{Info/Rede social
| título = Nome da plataforma
| subtítulo = Rede social digital
| Lançamento = Data de lançamento
| Desenvolvedor = Organização ou comunidade
| Protocolo = Web / ActivityPub / Proprietário
| Registro = Aberto / Por convite
| Idiomas = Multilíngue
| Sítio oficial = https://exemplo.org
}}`,
    snippetEn: `{{Infobox social network
| title = Platform name
| subtitle = Digital social network
| Launched = Launch date
| Owner = Organization or community
| Protocol = Web / ActivityPub / Proprietary
| Registration = Open / Invite-only
| Available in = Multilingual
| Website = https://example.org
}}`,
  },
  {
    id: 'info-satelite',
    category: 'infoboxes',
    name: '{{Info/Satélite artificial}}',
    syntax: '{{Info/Satélite artificial|título=...|órbita=...|lançamento=...|operador=...}}',
    descriptionPt: 'Infocaixa aeroespacial para satélites artificiais, sondas orbitais e estações.',
    descriptionEn: 'Aerospace infobox for artificial satellites, orbiters, and space probes.',
    snippetPt: `{{Info/Satélite artificial
| título = Nome do satélite
| subtítulo = Satélite artificial
| Tipo de missão = Observação da Terra / Telecomunicações
| Operador = Agência espacial
| Data de lançamento = Data e foguete
| Regime orbital = LEO / MEO / GEO
| Massa = {{Converter|850|kg|lb}}
| Situação = Ativo / Desativado
}}`,
    snippetEn: `{{Infobox spacecraft
| title = Spacecraft name
| subtitle = Artificial satellite
| Mission type = Earth observation / Communications
| Operator = Space agency
| Launch date = Date and launch vehicle
| Orbital regime = LEO / MEO / GEO
| Launch mass = {{Convert|850|kg|lb}}
| Status = Operational / Decommissioned
}}`,
  },
  {
    id: 'info-telescopio',
    category: 'infoboxes',
    name: '{{Info/Telescópio}}',
    syntax: '{{Info/Telescópio|título=...|diâmetro=...|local=...|primeira luz=...}}',
    descriptionPt: 'Infocaixa astronômica para telescópios ópticos, radiotelescópios e instrumentos espaciais.',
    descriptionEn: 'Astronomy infobox for optical, radio, and space telescopes.',
    snippetPt: `{{Info/Telescópio
| título = Nome do telescópio
| subtítulo = Instrumento astronômico
| Organização = Consórcio ou observatório
| Localização = Monte / Órbita espacial
| Diâmetro do espelho = {{Converter|8.2|m|ft}}
| Comprimento de onda = Óptico / Infravermelho / Rádio
| Primeira luz = Ano da primeira observação
}}`,
    snippetEn: `{{Infobox telescope
| title = Telescope name
| subtitle = Astronomical telescope
| Organization = Observatory or consortium
| Location = Site / Space orbit
| Diameter = {{Convert|8.2|m|ft}}
| Wavelength = Optical / Infrared / Radio
| First light = Year of first light
}}`,
  },
  {
    id: 'info-observatorio',
    category: 'infoboxes',
    name: '{{Info/Observatório}}',
    syntax: '{{Info/Observatório|título=...|localização=...|altitude=...|fundação=...}}',
    descriptionPt: 'Infocaixa científica para observatórios astronômicos, atmosféricos e astrofísicos.',
    descriptionEn: 'Scientific infobox for astronomical and geophysical observatories.',
    snippetPt: `{{Info/Observatório
| título = Nome do observatório
| subtítulo = Observatório astronômico
| Código MPC = Código IAU
| Localização = Cidade, País
| Altitude = {{Converter|2400|m|ft}}
| Coordenadas = {{Coordenadas|lat=-24.62|lon=-70.40}}
| Fundação = Ano de fundação
| Telescópios principais = Lista resumida
}}`,
    snippetEn: `{{Infobox observatory
| title = Observatory name
| subtitle = Astronomical observatory
| MPC code = IAU code
| Location = Region, Country
| Altitude = {{Convert|2400|m|ft}}
| Coordinates = {{Coord|lat=-24.62|lon=-70.40}}
| Established = Year established
| Telescopes = Primary instruments
}}`,
  },
  {
    id: 'info-exoplaneta',
    category: 'infoboxes',
    name: '{{Info/Exoplaneta}}',
    syntax: '{{Info/Exoplaneta|título=...|estrela=...|massa=...|período=...}}',
    descriptionPt: 'Infocaixa astrofísica para planetas extrassolares e sistemas planetários.',
    descriptionEn: 'Astrophysics infobox for extrasolar planets and host star systems.',
    snippetPt: `{{Info/Exoplaneta
| título = Nome do exoplaneta
| subtítulo = Planeta extrassolar
| Estrela hospedeira = Nome da estrela
| Constelação = Constelação
| Distância da Terra = Anos-luz / Parsecs
| Massa = Massas terrestres ou jupterianas
| Período orbital = Dias terrestres
| Descoberta = Ano e método (trânsito / velocidade radial)
}}`,
    snippetEn: `{{Infobox exoplanet
| title = Exoplanet designation
| subtitle = Extrasolar planet
| Host star = Parent star
| Constellation = Constellation
| Distance = Light-years / Parsecs
| Mass = Earth or Jupiter masses
| Orbital period = Days
| Discovery = Year and detection method
}}`,
  },
  {
    id: 'info-vacina',
    category: 'infoboxes',
    name: '{{Info/Vacina}}',
    syntax: '{{Info/Vacina|título=...|alvo=...|tipo=...|via=...}}',
    descriptionPt: 'Infocaixa biomédica para imunizantes, plataformas vacinais e indicações clínicas.',
    descriptionEn: 'Biomedical infobox for vaccines, target pathogens, and delivery methods.',
    snippetPt: `{{Info/Vacina
| título = Nome da vacina
| subtítulo = Imunobiológico
| Doença-alvo = Patógeno ou enfermidade
| Tipo = Inativada / Atenuada / mRNA / Vetor viral
| Via de administração = Intramuscular / Oral
| Lista OMS = Medicamentos essenciais
| Notas = {{Aviso médico}}
}}`,
    snippetEn: `{{Infobox vaccine
| title = Vaccine name
| subtitle = Immunization agent
| Target = Target pathogen or disease
| Type = Inactivated / Live-attenuated / mRNA / Subunit
| Route = Intramuscular / Oral
| WHO EML = Essential medicine status
| Notes = {{Medical disclaimer}}
}}`,
  },
  {
    id: 'info-virus',
    category: 'infoboxes',
    name: '{{Info/Vírus}}',
    syntax: '{{Info/Vírus|título=...|grupo=...|família=...|genoma=...}}',
    descriptionPt: 'Infocaixa virológica segundo a taxonomia do ICTV, material genético e hospedeiros.',
    descriptionEn: 'Taxonomic infobox for viruses using ICTV classification and Baltimore group.',
    snippetPt: `{{Info/Vírus
| título = Nome do vírus
| subtítulo = Agente viral (ICTV)
| Grupo Baltimore = Grupo I–VII
| Domínio = Riboviria / Duplodnaviria
| Família = Família viral
| Gênero = Gênero viral
| Genoma = RNA / DNA (fita simples ou dupla)
}}`,
    snippetEn: `{{Infobox virus
| title = Virus name
| subtitle = Viral taxonomy (ICTV)
| Baltimore group = Group I–VII
| Realm = Viral realm
| Family = Viral family
| Genus = Viral genus
| Genome = RNA / DNA structure
}}`,
  },
  {
    id: 'info-bacteria',
    category: 'infoboxes',
    name: '{{Info/Bactéria}}',
    syntax: '{{Info/Bactéria|título=...|filo=...|gram=...|morfologia=...}}',
    descriptionPt: 'Infocaixa microbiológica para espécies e gêneros bacterianos.',
    descriptionEn: 'Microbiology infobox for bacterial species, Gram stain, and morphology.',
    snippetPt: `{{Info/Bactéria
| título = Nome científico em itálico
| subtítulo = Taxonomia bacteriana
| Domínio = Bacteria
| Filo = Filo bacteriano
| Coloração de Gram = Gram-positiva / Gram-negativa
| Morfologia = Coco / Bacilo / Espirilo
| Metabolismo = Aeróbica / Anaeróbica facultativa
}}`,
    snippetEn: `{{Infobox bacteria
| title = Binomial name
| subtitle = Bacterial taxonomy
| Domain = Bacteria
| Phylum = Phylum
| Gram stain = Gram-positive / Gram-negative
| Morphology = Coccus / Bacillus / Spirillum
| Metabolism = Aerobic / Facultative anaerobic
}}`,
  },
  {
    id: 'info-vulcao',
    category: 'infoboxes',
    name: '{{Info/Vulcão}}',
    syntax: '{{Info/Vulcão|título=...|altitude=...|tipo=...|última erupção=...}}',
    descriptionPt: 'Infocaixa vulcanológica para vulcões ativos, dormentes, caldeiras e estratovulcões.',
    descriptionEn: 'Geological infobox for active, dormant, and extinct volcanoes.',
    snippetPt: `{{Info/Vulcão
| título = Nome do vulcão
| subtítulo = Edifício vulcânico
| Localização = Região, País
| Altitude = {{Converter|3200|m|ft}}
| Tipo = Estratovulcão / Vulcão-escudo / Caldeira
| Última erupção = Ano do evento
| Coordenadas = {{Coordenadas|lat=0.0|lon=0.0}}
}}`,
    snippetEn: `{{Infobox volcano
| title = Volcano name
| subtitle = Volcanic landform
| Location = Region, Country
| Elevation = {{Convert|3200|m|ft}}
| Type = Stratovolcano / Shield / Caldera
| Last eruption = Year of last eruption
| Coordinates = {{Coord|lat=0.0|lon=0.0}}
}}`,
  },
  {
    id: 'info-caverna',
    category: 'infoboxes',
    name: '{{Info/Caverna}}',
    syntax: '{{Info/Caverna|título=...|extensão=...|profundidade=...|geologia=...}}',
    descriptionPt: 'Infocaixa espeleológica para cavernas, grutas, abismos e sistemas cársticos.',
    descriptionEn: 'Speleological infobox for caves, caverns, and karst systems.',
    snippetPt: `{{Info/Caverna
| título = Nome da caverna ou gruta
| subtítulo = Cavidade natural subterrânea
| Localização = Município, País
| Extensão mapeada = {{Converter|4500|m|ft}}
| Desnível = Profundidade em metros
| Formação geológica = Calcário / Quartzito / Basalto
| Descoberta = Ano de registro
}}`,
    snippetEn: `{{Infobox cave
| title = Cave name
| subtitle = Subterranean cave system
| Location = Region, Country
| Length = {{Convert|4500|m|ft}}
| Depth = Vertical relief in meters
| Geology = Limestone / Quartzite / Basalt
| Discovery = Recorded year
}}`,
  },
  {
    id: 'info-cachoeira',
    category: 'infoboxes',
    name: '{{Info/Cachoeira}}',
    syntax: '{{Info/Cachoeira|título=...|altura=...|rio=...|localização=...}}',
    descriptionPt: 'Infocaixa hidrográfica para cachoeiras, cataratas e saltos fluviais.',
    descriptionEn: 'Geographical infobox for waterfalls, cascades, and cataracts.',
    snippetPt: `{{Info/Cachoeira
| título = Nome da cachoeira
| subtítulo = Queda de água
| Curso de água = Rio associado
| Localização = Região, País
| Altura total = {{Converter|72|m|ft}}
| Número de quedas = 1 ou mais patamares
| Coordenadas = {{Coordenadas|lat=-25.69|lon=-54.43}}
}}`,
    snippetEn: `{{Infobox waterfall
| title = Waterfall name
| subtitle = River cascade
| Watercourse = Associated river
| Location = Region, Country
| Total height = {{Convert|72|m|ft}}
| Number of drops = Single or multi-tier
| Coordinates = {{Coord|lat=-25.69|lon=-54.43}}
}}`,
  },
  {
    id: 'info-geleira',
    category: 'infoboxes',
    name: '{{Info/Geleira}}',
    syntax: '{{Info/Geleira|título=...|área=...|comprimento=...|localização=...}}',
    descriptionPt: 'Infocaixa glaciológica para glaciares, campos de gelo e calotas polares.',
    descriptionEn: 'Glaciology infobox for glaciers, icefields, and ice sheets.',
    snippetPt: `{{Info/Geleira
| título = Nome da geleira
| subtítulo = Massa glaciar
| Tipo = Glaciar de vale / Campo de gelo
| Localização = Cordilheira ou região polar
| Comprimento = {{Converter|30|km|mi}}
| Área = {{Converter|250|km2|ha}}
| Situação = Em recuo / Equilíbrio
}}`,
    snippetEn: `{{Infobox glacier
| title = Glacier name
| subtitle = Glacial ice body
| Type = Valley glacier / Icefield
| Location = Mountain range or polar region
| Length = {{Convert|30|km|mi}}
| Area = {{Convert|250|km2|ha}}
| Status = Retreating / Stable
}}`,
  },
  {
    id: 'info-oceano',
    category: 'infoboxes',
    name: '{{Info/Oceano}}',
    syntax: '{{Info/Oceano|título=...|área=...|profundidade máxima=...|bacias=...}}',
    descriptionPt: 'Infocaixa oceanográfica para oceanos, mares marginais, golfos e estreitos.',
    descriptionEn: 'Oceanography infobox for oceans, marginal seas, gulfs, and straits.',
    snippetPt: `{{Info/Oceano
| título = Nome do oceano ou mar
| subtítulo = Massa oceânica
| Área superficial = {{Converter|106460000|km2|ha}}
| Volume estimado = milhões de km³
| Profundidade média = {{Converter|3646|m|ft}}
| Profundidade máxima = Fossa oceânica
| Regiões limítrofes = Continentes ou mares
}}`,
    snippetEn: `{{Infobox ocean
| title = Ocean or sea name
| subtitle = Marine body of water
| Surface area = {{Convert|106460000|km2|ha}}
| Water volume = million km³
| Average depth = {{Convert|3646|m|ft}}
| Max depth = Deepest trench
| Bordering regions = Continents or seas
}}`,
  },
  {
    id: 'info-peninsula',
    category: 'infoboxes',
    name: '{{Info/Península}}',
    syntax: '{{Info/Península|título=...|país=...|mares=...|área=...}}',
    descriptionPt: 'Infocaixa geográfica para penínsulas, cabos e promontórios costeiros.',
    descriptionEn: 'Geographical infobox for peninsulas, capes, and coastal headlands.',
    snippetPt: `{{Info/Península
| título = Nome da península
| subtítulo = Formação costeira
| Localização = Continente ou país
| Águas adjacentes = Oceanos ou mares
| Área = {{Converter|580000|km2|ha}}
| Ponto extremo = Cabo principal
| População = Estimativa populacional
}}`,
    snippetEn: `{{Infobox peninsula
| title = Peninsula name
| subtitle = Coastal landform
| Location = Continent or country
| Bodies of water = Surrounding oceans or seas
| Area = {{Convert|580000|km2|ha}}
| Extreme point = Principal cape
| Population = Population estimate
}}`,
  },
  {
    id: 'info-revista',
    category: 'infoboxes',
    name: '{{Info/Revista}}',
    syntax: '{{Info/Revista|título=...|periodicidade=...|editora=...|issn=...}}',
    descriptionPt: 'Infocaixa editorial para revistas culturais, científicas e periódicos ilustrados.',
    descriptionEn: 'Editorial infobox for magazines, journals, and periodical publications.',
    snippetPt: `{{Info/Revista
| título = Título da revista
| subtítulo = Publicação periódica
| Categoria = Científica / Cultural / Informativa
| Periodicidade = Semanal / Mensal / Trimestral
| Editora = Casa editorial ou instituto
| País = País de origem
| Fundação = Ano da primeira edição
| ISSN = {{ISSN|0000-0000}}
}}`,
    snippetEn: `{{Infobox magazine
| title = Magazine title
| subtitle = Periodical publication
| Categories = Scientific / Cultural / News
| Frequency = Weekly / Monthly / Quarterly
| Publisher = Publishing house or society
| Country = Country of origin
| First issue = Inaugural year
| ISSN = {{ISSN|0000-0000}}
}}`,
  },
  {
    id: 'info-familia-linguistica',
    category: 'infoboxes',
    name: '{{Info/Família linguística}}',
    syntax: '{{Info/Família linguística|título=...|região=...|línguas=...|protolíngua=...}}',
    descriptionPt: 'Infocaixa linguística para famílias, troncos e agrupamentos genéticos de idiomas.',
    descriptionEn: 'Linguistic infobox for language families and phylogenetic groupings.',
    snippetPt: `{{Info/Família linguística
| título = Nome da família linguística
| subtítulo = Tronco ou família de idiomas
| Distribuição geográfica = Regiões históricas
| Protolíngua = Língua ancestral reconstruída
| Subdivisões = Principais ramos
| Línguas vivas = Quantidade aproximada
| Classificação = Código Glottolog / ISO 639-5
}}`,
    snippetEn: `{{Infobox language family
| title = Language family name
| subtitle = Phylogenetic language family
| Geographic distribution = Historical regions
| Proto-language = Reconstructed ancestor
| Subdivisions = Primary branches
| Living languages = Approximate count
| Classification = Glottolog / ISO 639-5 code
}}`,
  },
  {
    id: 'info-cineasta',
    category: 'infoboxes',
    name: '{{Info/Cineasta}}',
    syntax: '{{Info/Cineasta|nome=...|nascimento=...|obras notáveis=...|prêmios=...}}',
    descriptionPt: 'Infocaixa biográfica especializada para diretores, roteiristas e produtores de cinema.',
    descriptionEn: 'Biographical infobox specialized for film directors, screenwriters, and producers.',
    snippetPt: `{{Info/Cineasta
| título = Nome do cineasta
| subtítulo = Diretor(a) e roteirista de cinema
| Nascimento = Data e local de nascimento
| Nacionalidade = Nacionalidade
| Período de atividade = Anos de atuação
| Obras notáveis = [[Filme principal]]
| Prêmios = Principais láureas cinematográficas
}}`,
    snippetEn: `{{Infobox filmmaker
| title = Filmmaker name
| subtitle = Film director and screenwriter
| Born = Birth date and birthplace
| Nationality = Nationality
| Years active = Active period
| Notable work = [[Notable Film]]
| Awards = Major film awards
}}`,
  },
  {
    id: 'info-modalidade-esportiva',
    category: 'infoboxes',
    name: '{{Info/Modalidade esportiva}}',
    syntax: '{{Info/Modalidade esportiva|título=...|federação=...|olímpico=...|origem=...}}',
    descriptionPt: 'Infocaixa esportiva para modalidades coletivas, individuais, olímpicas e paralímpicas.',
    descriptionEn: 'Sports infobox for athletic disciplines, federations, and Olympic sports.',
    snippetPt: `{{Info/Modalidade esportiva
| título = Nome do esporte
| subtítulo = Modalidade esportiva
| Entidade máxima = Federação internacional
| Origem = Local e século de criação
| Tipo = Individual / Coletivo
| Equipamento = Equipamento principal
| Programa olímpico = Desde o ano
}}`,
    snippetEn: `{{Infobox sport
| title = Sport name
| subtitle = Athletic discipline
| Highest governing body = International federation
| First played = Origin location and year
| Category = Individual / Team sport
| Equipment = Primary equipment
| Olympic = Olympic inclusion year
}}`,
  },
  {
    id: 'esconder',
    category: 'boxes',
    name: '{{Esconder}}',
    syntax: '{{Esconder|título=...|conteúdo=...}}',
    descriptionPt: 'Caixa recolhível (expandir/ocultar) para anexos, listagens ou registros extensos.',
    descriptionEn: 'Collapsible box for appendices, long lists, or detailed notes.',
    snippetPt: `{{Esconder
| título = Detalhamento técnico complementar (clique para expandir)
| conteúdo = Insira aqui listagens extensas, notas históricas ou dados suplementares.
}}`,
    snippetEn: `{{Collapse
| title = Supplementary technical breakdown (click to expand)
| content = Place extended lists, archival notes, or supplementary details here.
}}`,
  },
  {
    id: 'controle-de-autoridade',
    category: 'boxes',
    name: '{{Controle de autoridade}}',
    syntax: '{{Controle de autoridade|VIAF=...|ORCID=...|ISBN=...}}',
    descriptionPt: 'Bloco padronizado de identificadores bibliográficos e catálogos de autoridade.',
    descriptionEn: 'Standard bibliographic and authority control identifier footer.',
    snippetPt:
      '{{Controle de autoridade|VIAF=00000000|LCCN=n00000000|ORCID=0000-0000-0000-0000|ISNI=0000000000000000}}',
    snippetEn:
      '{{Authority control|VIAF=00000000|LCCN=n00000000|ORCID=0000-0000-0000-0000|ISNI=0000000000000000}}',
  },
  {
    id: 'artigo-destacado',
    category: 'boxes',
    name: '{{Artigo destacado}}',
    syntax: '{{Artigo destacado|motivo=...}}',
    descriptionPt: 'Selo de excelência editorial para artigos revisados com padrão enciclopédico completo.',
    descriptionEn: 'Featured article editorial excellence badge after thorough review.',
    snippetPt:
      '{{Artigo destacado|motivo=Verbete completo, neutro, amplamente referenciado e revisado}}',
    snippetEn:
      '{{Featured article|reason=Comprehensive, neutral, thoroughly referenced, and peer-reviewed}}',
  },
  {
    id: 'artigo-bom',
    category: 'boxes',
    name: '{{Artigo bom}}',
    syntax: '{{Artigo bom|motivo=...}}',
    descriptionPt: 'Reconhecimento de artigo bem escrito, estável e sustentado por fontes confiáveis.',
    descriptionEn: 'Good article editorial quality recognition.',
    snippetPt:
      '{{Artigo bom|motivo=Artigo estável com cobertura equilibrada e referências verificáveis}}',
    snippetEn:
      '{{Good article|reason=Stable article with balanced coverage and verifiable references}}',
  },
  {
    id: 'caixa-citacao',
    category: 'boxes',
    name: '{{Caixa de citação}}',
    syntax: '{{Caixa de citação|título=...|texto=...|autor=...}}',
    descriptionPt: 'Quadro destacado de citação editorial com título e atribuição documental.',
    descriptionEn: 'Framed editorial quote box with title and source attribution.',
    snippetPt:
      '{{Caixa de citação|título=Registro documental|texto=Texto da citação destacada no verbete.|autor=Autor citado|fonte=Obra original}}',
    snippetEn:
      '{{Quote box|title=Documentary excerpt|text=Highlighted editorial quote text.|author=Cited author|source=Original work}}',
  },
  {
    id: 'afi',
    category: 'boxes',
    name: '{{AFI}}',
    syntax: '{{AFI|transcrição-fonética}}',
    descriptionPt: 'Exibe transcrição fonética no Alfabeto Fonético Internacional (IPA).',
    descriptionEn: 'Displays phonetic transcription using the International Phonetic Alphabet (IPA).',
    snippetPt: '{{AFI|mi.ni.moˈwi.ki}}',
    snippetEn: '{{IPA|ˈmɪnɪmoʊˌwɪki}}',
  },
  {
    id: 'lang',
    category: 'boxes',
    name: '{{Lang}}',
    syntax: '{{Lang|código|expressão estrangeira}}',
    descriptionPt: 'Identifica expressão ou termo em idioma estrangeiro em itálico com sigla.',
    descriptionEn: 'Formats a foreign-language phrase with language identifier tag.',
    snippetPt: '{{Lang|fr|Liberté, égalité, fraternité}}',
    snippetEn: '{{Lang|la|Ad fontes}}',
  },
  {
    id: 'sic',
    category: 'boxes',
    name: '{{Sic}}',
    syntax: '{{Sic}}',
    descriptionPt: 'Sinaliza [sic] em transcrições literais para indicar grafia original preservada.',
    descriptionEn: 'Inserts inline [sic] marker showing original verbatim spelling was kept.',
    snippetPt: '{{Sic}}',
    snippetEn: '{{Sic}}',
  },
  {
    id: 'limpar',
    category: 'boxes',
    name: '{{Limpar}}',
    syntax: '{{Limpar}}',
    descriptionPt: 'Limpa alinhamento de infocaixas laterais antes de iniciar a próxima seção.',
    descriptionEn: 'Clears floating infoboxes before starting the next section.',
    snippetPt: '{{Limpar}}',
    snippetEn: '{{Clear}}',
  },
  {
    id: 'nota-rodape',
    category: 'boxes',
    name: '{{Nota de rodapé}}',
    syntax: '{{Nota de rodapé|texto=...|rótulo=nota 1}}',
    descriptionPt: 'Insere marcador explicativo de rodapé em linha distinto das referências bibliográficas.',
    descriptionEn: 'Inserts an inline explanatory footnote marker separate from bibliographic citations.',
    snippetPt: '{{Nota de rodapé|rótulo=nota 1|texto=Explicação complementar sobre o termo.}}',
    snippetEn: '{{Efn|label=note 1|text=Supplementary explanatory note on the term.}}',
  },
  {
    id: 'lista-notas',
    category: 'boxes',
    name: '{{Notas}}',
    syntax: '{{Notas|nota1=...|nota2=...}}',
    descriptionPt: 'Quadro agrupado para listar notas explicativas inseridas ao longo do artigo.',
    descriptionEn: 'Grouped section block listing explanatory footnotes used in the article.',
    snippetPt: `{{Notas
| nota1 = Nota explicativa sobre terminologia histórica.
| nota2 = Esclarecimento metodológico referente aos dados citados.
}}`,
    snippetEn: `{{Notelist
| note1 = Explanatory note on historical terminology.
| note2 = Methodological clarification regarding cited figures.
}}`,
  },
  {
    id: 'correlatos',
    category: 'boxes',
    name: '{{Correlatos}}',
    syntax: '{{Correlatos|commons=...|wikiquote=...|wikcionario=...}}',
    descriptionPt: 'Caixa horizontal interprojetos conectando acervos de mídia, citações, dicionário e fontes.',
    descriptionEn: 'Sister project links box connecting media repositories, quotes, dictionary, and sources.',
    snippetPt: `{{Correlatos
| commons = Acervo multimídia relacionado
| wikiquote = Citações documentadas sobre o tema
| wikisource = Textos originais em domínio público
| wikcionario = Definições etimológicas
}}`,
    snippetEn: `{{Sister project links
| commons = Related media archive
| wikiquote = Documented quotations
| wikisource = Original public-domain texts
| wiktionary = Etymology and lexical entries
}}`,
  },
  {
    id: 'arvore-genealogica',
    category: 'boxes',
    name: '{{Árvore genealógica}}',
    syntax: '{{Árvore genealógica|título=...|geração1=...|geração2=...}}',
    descriptionPt: 'Quadro tabular estruturado para linhagens dinásticas, famílias ou derivações.',
    descriptionEn: 'Structured tabular hierarchy for family lineages, dynasties, or derivations.',
    snippetPt: `{{Árvore genealógica
| título = Linhagem genealógica
| geração1 = Ascendente A · Ascendente B
| geração2 = Descendente 1 · Descendente 2
| geração3 = Ramo contemporâneo
}}`,
    snippetEn: `{{Family tree
| title = Genealogical lineage
| gen1 = Ancestor A · Ancestor B
| gen2 = Descendant 1 · Descendant 2
| gen3 = Contemporary branch
}}`,
  },
  {
    id: 'quadro',
    category: 'boxes',
    name: '{{Quadro}}',
    syntax: '{{Quadro|título=...|texto=...}}',
    descriptionPt: 'Caixa editorial destacada para definições-chave, sínteses didáticas ou observações.',
    descriptionEn: 'Framed callout box for key definitions, summaries, or editorial highlights.',
    snippetPt:
      '{{Quadro|título=Síntese conceitual|texto=Resumo estruturado dos pontos essenciais desta seção.}}',
    snippetEn:
      '{{Box|title=Conceptual summary|text=Structured overview of the core concepts in this section.}}',
  },
  {
    id: 'formula',
    category: 'boxes',
    name: '{{Fórmula}}',
    syntax: '{{Fórmula|expressão|legenda=...}}',
    descriptionPt: 'Exibe fórmula matemática, física ou química destacada em notação técnica.',
    descriptionEn: 'Displays a mathematical, physical, or chemical equation with optional label.',
    snippetPt: '{{Fórmula|E = mc²|legenda=Equivalência massa-energia}}',
    snippetEn: '{{Equation|E = mc²|label=Mass-energy equivalence}}',
  },
  {
    id: 'codigo-fonte',
    category: 'boxes',
    name: '{{Código-fonte}}',
    syntax: '{{Código-fonte|título=...|código=...}}',
    descriptionPt: 'Bloco recolhível em fonte monoespaçada para algoritmos, pseudocódigo ou esquemas.',
    descriptionEn: 'Collapsible monospace block for algorithms, pseudocode, or schemas.',
    snippetPt: `{{Código-fonte
| título = Pseudocódigo do algoritmo (clique para expandir)
| código = funcao buscar(lista, alvo) -> indice
}}`,
    snippetEn: `{{Source
| title = Algorithm pseudocode (click to expand)
| code = function search(list, target) -> index
}}`,
  },
  {
    id: 'epigrafe',
    category: 'boxes',
    name: '{{Epígrafe}}',
    syntax: '{{Epígrafe|texto=...|autor=...|obra=...}}',
    descriptionPt: 'Epígrafe literária ou filosófica posicionada na abertura de um artigo ou capítulo.',
    descriptionEn: 'Literary or philosophical epigraph placed at the opening of an article or section.',
    snippetPt:
      '{{Epígrafe|texto=O saber começa com a curiosidade metódica.|autor=Autor clássico|obra=Tratado}}',
    snippetEn:
      '{{Epigraph|text=Knowledge begins with methodical curiosity.|author=Classical author|work=Treatise}}',
  },
  {
    id: 'titulo-italico',
    category: 'boxes',
    name: '{{Título em itálico}}',
    syntax: '{{Título em itálico|título=...}}',
    descriptionPt: 'Indica convenção tipográfica de título em itálico para obras, periódicos ou táxons.',
    descriptionEn: 'Marks italic title styling convention for creative works, journals, or taxa.',
    snippetPt: '{{Título em itálico|Título da obra ou espécie}}',
    snippetEn: '{{Italic title|Work title or scientific name}}',
  },
  {
    id: 'doi',
    category: 'boxes',
    name: '{{DOI}}',
    syntax: '{{DOI|10.1000/exemplo}}',
    descriptionPt: 'Formata identificador persistente DOI em linha para artigos acadêmicos.',
    descriptionEn: 'Formats an inline Digital Object Identifier (DOI) for scholarly papers.',
    snippetPt: '{{DOI|10.1000/182}}',
    snippetEn: '{{DOI|10.1000/182}}',
  },
  {
    id: 'isbn',
    category: 'boxes',
    name: '{{ISBN}}',
    syntax: '{{ISBN|978-0-00-000000-0}}',
    descriptionPt: 'Formata número padrão internacional de livro (ISBN) em código bibliográfico.',
    descriptionEn: 'Formats an International Standard Book Number (ISBN) inline.',
    snippetPt: '{{ISBN|978-85-359-0277-8}}',
    snippetEn: '{{ISBN|978-0-14-044913-6}}',
  },
  {
    id: 'issn',
    category: 'boxes',
    name: '{{ISSN}}',
    syntax: '{{ISSN|0000-0000}}',
    descriptionPt: 'Formata número internacional normalizado de publicações seriadas (ISSN).',
    descriptionEn: 'Formats an International Standard Serial Number (ISSN) inline.',
    snippetPt: '{{ISSN|0028-0836}}',
    snippetEn: '{{ISSN|0028-0836}}',
  },
  {
    id: 'circa',
    category: 'boxes',
    name: '{{Circa}}',
    syntax: '{{Circa|1450}}',
    descriptionPt: 'Indica data histórica aproximada (c. ano) com legenda explicativa.',
    descriptionEn: 'Formats an approximate historical date (c. year) with explanatory tooltip.',
    snippetPt: '{{Circa|1450}}',
    snippetEn: '{{Circa|1450}}',
  },
  {
    id: 'floruit',
    category: 'boxes',
    name: '{{Fl.}}',
    syntax: '{{Fl.|1220–1250}}',
    descriptionPt: 'Indica o período conhecido de atividade histórica (floruit).',
    descriptionEn: 'Indicates the known active historical period (floruit).',
    snippetPt: '{{Fl.|1220–1250}}',
    snippetEn: '{{Fl.|1220–1250}}',
  },
  {
    id: 'reinado',
    category: 'boxes',
    name: '{{Reinado}}',
    syntax: '{{Reinado|1840–1889}}',
    descriptionPt: 'Formata o intervalo de governo ou reinado (r. início–fim).',
    descriptionEn: 'Formats a monarch or ruler reign span (r. start–end).',
    snippetPt: '{{Reinado|1840–1889}}',
    snippetEn: '{{Reign|1840–1889}}',
  },
  {
    id: 'idade',
    category: 'boxes',
    name: '{{Idade}}',
    syntax: '{{Idade|ano|mês|dia}}',
    descriptionPt: 'Calcula automaticamente a idade em anos entre duas datas ou até hoje.',
    descriptionEn: 'Calculates age in years from a birth date or between two dates.',
    snippetPt: '{{Idade|1990|5|12}}',
    snippetEn: '{{Age|1990|5|12}}',
  },
  {
    id: 'duracao',
    category: 'boxes',
    name: '{{Duração}}',
    syntax: '{{Duração|h=...|m=...|s=...}}',
    descriptionPt: 'Padroniza a exibição de duração de obras audiovisuais ou faixas.',
    descriptionEn: 'Standardizes duration formatting for audiovisual media or tracks.',
    snippetPt: '{{Duração|h=1|m=42|s=15}}',
    snippetEn: '{{Duration|h=1|m=42|s=15}}',
  },
  {
    id: 'fracao',
    category: 'boxes',
    name: '{{Fração}}',
    syntax: '{{Fração|inteiro|numerador|denominador}}',
    descriptionPt: 'Exibe frações numéricas com formatação tipográfica limpa.',
    descriptionEn: 'Displays numeric fractions with clean typographic formatting.',
    snippetPt: '{{Fração|3|1|2}}',
    snippetEn: '{{Frac|3|1|2}}',
  },
  {
    id: 'quimica',
    category: 'boxes',
    name: '{{Química}}',
    syntax: '{{Química|H|2|O}}',
    descriptionPt: 'Formata fórmulas químicas aplicando subscritos estequiométricos.',
    descriptionEn: 'Formats chemical formulas with proper subscript numerals.',
    snippetPt: '{{Química|H|2|SO|4}}',
    snippetEn: '{{Chem|H|2|SO|4}}',
  },
  {
    id: 'val',
    category: 'boxes',
    name: '{{Val}}',
    syntax: '{{Val|valor|incerteza|e=potência|u=unidade}}',
    descriptionPt: 'Apresenta grandezas físicas com incerteza, notação científica e unidade.',
    descriptionEn: 'Formats scientific measurements with uncertainty, exponent, and unit.',
    snippetPt: '{{Val|9.80665|0.00001|u=m/s²}}',
    snippetEn: '{{Val|9.80665|0.00001|u=m/s²}}',
  },
  {
    id: 'site-oficial',
    category: 'boxes',
    name: '{{Site oficial}}',
    syntax: '{{Site oficial|url=https://...|nome=...}}',
    descriptionPt: 'Bloco padronizado para destacar o sítio oficial do tema na seção de ligações externas.',
    descriptionEn: 'Standard block highlighting the official website in External links.',
    snippetPt: '{{Site oficial|url=https://exemplo.org|nome=Página oficial da instituição}}',
    snippetEn: '{{Official website|url=https://example.org|name=Official institutional website}}',
  },
  {
    id: 'commons-cat',
    category: 'boxes',
    name: '{{Commons}}',
    syntax: '{{Commons|Categoria ou Acervo}}',
    descriptionPt: 'Caixa remissiva dedicada ao acervo multimídia relacionado no Wikimedia Commons.',
    descriptionEn: 'Dedicated sister-project box linking to related media on Wikimedia Commons.',
    snippetPt: '{{Commons|Arquitetura do Brasil|descrição=Fotografias e plantas históricas}}',
    snippetEn: '{{Commonscat|Architecture of Brazil|description=Historical photographs and blueprints}}',
  },
  {
    id: 'arxiv',
    category: 'boxes',
    name: '{{arXiv}}',
    syntax: '{{arXiv|2301.00001}}',
    descriptionPt: 'Formata identificador de pré-publicação científica no repositório arXiv.',
    descriptionEn: 'Formats an arXiv scientific preprint identifier inline.',
    snippetPt: '{{arXiv|2301.00001}}',
    snippetEn: '{{arXiv|2301.00001}}',
  },
  {
    id: 'oclc',
    category: 'boxes',
    name: '{{OCLC}}',
    syntax: '{{OCLC|00000000}}',
    descriptionPt: 'Formata identificador bibliográfico no catálogo mundial WorldCat (OCLC).',
    descriptionEn: 'Formats a WorldCat OCLC bibliographic record number inline.',
    snippetPt: '{{OCLC|123456789}}',
    snippetEn: '{{OCLC|123456789}}',
  },
  {
    id: 'faixas',
    category: 'boxes',
    name: '{{Faixas}}',
    syntax: '{{Faixas|título=...|faixa1=...|duração1=...}}',
    descriptionPt: 'Lista estruturada de faixas musicais de álbum ou trilha sonora com durações.',
    descriptionEn: 'Structured track listing box for albums or soundtracks with track durations.',
    snippetPt: '{{Faixas|título=Lado A|faixa1=Abertura|duração1=3:42|faixa2=Interlúdio|duração2=4:18}}',
    snippetEn: '{{Tracklist|title=Side A|track1=Overture|length1=3:42|track2=Interlude|length2=4:18}}',
  },
  {
    id: 'medalhas',
    category: 'boxes',
    name: '{{Medalhas}}',
    syntax: '{{Medalhas|competição=...|ouro=...|prata=...|bronze=...}}',
    descriptionPt: 'Quadro editorial de medalhas conquistadas por atleta ou delegação.',
    descriptionEn: 'Editorial medal record table for athletes or national delegations.',
    snippetPt: '{{Medalhas|competição=Jogos Olímpicos|ouro=2 (2020, 2024)|prata=1 (2016)|bronze=0}}',
    snippetEn: '{{MedalTableTop|competition=Olympic Games|gold=2 (2020, 2024)|silver=1 (2016)|bronze=0}}',
  },
  {
    id: 'lista-horizontal',
    category: 'boxes',
    name: '{{Lista horizontal}}',
    syntax: '{{Lista horizontal|item 1|item 2|item 3}}',
    descriptionPt: 'Exibe itens compactos em sequência horizontal separados por ponto mediano.',
    descriptionEn: 'Displays compact items inline separated by middle dots (flatlist).',
    snippetPt: '{{Lista horizontal|Física|Química|Astronomia|Matemática}}',
    snippetEn: '{{Flatlist|Physics|Chemistry|Astronomy|Mathematics}}',
  },
  {
    id: 'barra-lateral',
    category: 'boxes',
    name: '{{Barra lateral}}',
    syntax: '{{Barra lateral|título=...|grupo1=...|lista1=...}}',
    descriptionPt: 'Caixa lateral temática para conectar série de artigos sobre o mesmo tema.',
    descriptionEn: 'Vertical thematic sidebar box linking a series of related articles.',
    snippetPt: '{{Barra lateral|título=Série: Física Moderna|grupo1=Tópicos|lista1=[[Relatividade]], [[Mecânica quântica]]}}',
    snippetEn: '{{Sidebar|title=Modern Physics Series|group1=Topics|list1=[[Relativity]], [[Quantum mechanics]]}}',
  },
  {
    id: 'sucessao',
    category: 'boxes',
    name: '{{Sucessão}}',
    syntax: '{{Sucessão|antecessor=...|título=...|período=...|sucessor=...}}',
    descriptionPt: 'Caixa cronológica de sucessão indicando antecessor, cargo/título e sucessor.',
    descriptionEn: 'Chronological succession box showing predecessor, office/title, and successor.',
    snippetPt: '{{Sucessão|antecessor=Titular anterior|título=Presidência da Academia|período=2020–2024|sucessor=Titular seguinte}}',
    snippetEn: '{{Succession box|before=Previous holder|title=Academy Presidency|years=2020–2024|after=Next holder}}',
  },
  {
    id: 'elenco',
    category: 'boxes',
    name: '{{Elenco}}',
    syntax: '{{Elenco|título=...|ator1=...|papel1=...}}',
    descriptionPt: 'Lista estruturada de intérpretes e personagens de filmes, séries ou peças.',
    descriptionEn: 'Structured cast and character listing for films, series, or stage works.',
    snippetPt: '{{Elenco|título=Elenco principal|ator1=Intérprete A|papel1=Personagem 1|ator2=Intérprete B|papel2=Personagem 2}}',
    snippetEn: '{{Cast listing|title=Main cast|actor1=Performer A|role1=Character 1|actor2=Performer B|role2=Character 2}}',
  },
  {
    id: 'episodios',
    category: 'boxes',
    name: '{{Episódios}}',
    syntax: '{{Episódios|título=...|ep1=...|data1=...|resumo1=...}}',
    descriptionPt: 'Tabela cronológica resumida de episódios de temporada ou minissérie.',
    descriptionEn: 'Chronological summary table of television season or miniseries episodes.',
    snippetPt: '{{Episódios|título=1.ª Temporada|ep1=Episódio Piloto|data1=2025-03-10|resumo1=Apresentação do cenário principal}}',
    snippetEn: '{{Episode list|title=Season 1|ep1=Pilot Episode|date1=2025-03-10|summary1=Introduction to the main setting}}',
  },
  {
    id: 'audio',
    category: 'boxes',
    name: '{{Áudio}}',
    syntax: '{{Áudio|título=...|duração=...|descrição=...}}',
    descriptionPt: 'Bloco editorial para apresentar gravações sonoras, pronúncias ou trechos musicais.',
    descriptionEn: 'Editorial box presenting spoken pronunciations, audio clips, or musical excerpts.',
    snippetPt: '{{Áudio|título=Pronúncia nativa|duração=0:04|descrição=Registro sonoro em estúdio}}',
    snippetEn: '{{Listen|title=Native pronunciation|duration=0:04|description=Studio voice recording}}',
  },
  {
    id: 'cladograma',
    category: 'boxes',
    name: '{{Cladograma}}',
    syntax: '{{Cladograma|raiz=...|ramo1=...|ramo2=...}}',
    descriptionPt: 'Representação esquemática de relações evolutivas e ramificações taxonômicas.',
    descriptionEn: 'Schematic representation of evolutionary branching and taxonomic clades.',
    snippetPt: '{{Cladograma|raiz=Tetrapoda|ramo1=Amphibia|ramo2=Amniota (Sauropsida · Synapsida)}}',
    snippetEn: '{{Clade|root=Tetrapoda|branch1=Amphibia|branch2=Amniota (Sauropsida · Synapsida)}}',
  },
  {
    id: 'wikiquote',
    category: 'boxes',
    name: '{{Wikiquote}}',
    syntax: '{{Wikiquote|Assunto ou Autor}}',
    descriptionPt: 'Caixa dedicada remetendo à coleção de citações verificadas no Wikiquote.',
    descriptionEn: 'Dedicated sister-project box linking to verified quotations on Wikiquote.',
    snippetPt: '{{Wikiquote|Machado de Assis}}',
    snippetEn: '{{Wikiquote|Machado de Assis}}',
  },
  {
    id: 'wikisource',
    category: 'boxes',
    name: '{{Wikisource}}',
    syntax: '{{Wikisource|Obra ou Documento}}',
    descriptionPt: 'Caixa dedicada remetendo ao texto integral em domínio público no Wikisource.',
    descriptionEn: 'Dedicated sister-project box linking to full-text primary sources on Wikisource.',
    snippetPt: '{{Wikisource|Dom Casmurro}}',
    snippetEn: '{{Wikisource|Dom Casmurro}}',
  },
  {
    id: 'wikcionario',
    category: 'boxes',
    name: '{{Wikcionário}}',
    syntax: '{{Wikcionário|Verbete}}',
    descriptionPt: 'Caixa dedicada remetendo a definições etimológicas e flexionais no Wikcionário.',
    descriptionEn: 'Dedicated sister-project box linking to lexical entries on Wiktionary.',
    snippetPt: '{{Wikcionário|enciclopédia}}',
    snippetEn: '{{Wiktionary|encyclopedia}}',
  },
  {
    id: 'musica',
    category: 'boxes',
    name: '{{Música}}',
    syntax: '{{Música|sustenido|bemol|bequadro}}',
    descriptionPt: 'Insere símbolos musicais tipográficos corretos (♯, ♭, ♮, 𝄞) em linha.',
    descriptionEn: 'Renders crisp typographic musical symbols (♯, ♭, ♮, 𝄞) inline.',
    snippetPt: '{{Música|Fá|sustenido}}',
    snippetEn: '{{Music|F|sharp}}',
  },
  {
    id: 'lccn',
    category: 'boxes',
    name: '{{LCCN}}',
    syntax: '{{LCCN|2024000001}}',
    descriptionPt: 'Formata número de controle bibliográfico da Biblioteca do Congresso (LCCN).',
    descriptionEn: 'Formats a Library of Congress Control Number (LCCN) inline.',
    snippetPt: '{{LCCN|2024000001}}',
    snippetEn: '{{LCCN|2024000001}}',
  },
  {
    id: 'pmid',
    category: 'boxes',
    name: '{{PMID}}',
    syntax: '{{PMID|12345678}}',
    descriptionPt: 'Formata identificador bibliográfico da base biomédica PubMed (PMID).',
    descriptionEn: 'Formats a PubMed biomedical literature identifier (PMID) inline.',
    snippetPt: '{{PMID|12345678}}',
    snippetEn: '{{PMID|12345678}}',
  },
  {
    id: 'wikibooks',
    category: 'boxes',
    name: '{{Wikibooks}}',
    syntax: '{{Wikibooks|Página ou manual}}',
    descriptionPt: 'Liga o artigo a manuais, livros didáticos e apostilas abertas no Wikilivros.',
    descriptionEn: 'Links the article to open textbooks and manuals on Wikibooks.',
    snippetPt: '{{Wikibooks|Manual do tema}}',
    snippetEn: '{{Wikibooks|Topic handbook}}',
  },
  {
    id: 'wikiversity',
    category: 'boxes',
    name: '{{Wikiversity}}',
    syntax: '{{Wikiversity|Curso ou projeto}}',
    descriptionPt: 'Liga o artigo a módulos de aprendizagem e projetos acadêmicos na Wikiversidade.',
    descriptionEn: 'Links the article to learning courses and open research modules on Wikiversity.',
    snippetPt: '{{Wikiversity|Departamento de Estudos}}',
    snippetEn: '{{Wikiversity|School of Studies}}',
  },
  {
    id: 'wikivoyage',
    category: 'boxes',
    name: '{{Wikivoyage}}',
    syntax: '{{Wikivoyage|Destino}}',
    descriptionPt: 'Liga localidades e regiões a guias de viagem livres e roteiros no Wikivoyage.',
    descriptionEn: 'Links geographical articles to free travel guides on Wikivoyage.',
    snippetPt: '{{Wikivoyage|Nome do destino}}',
    snippetEn: '{{Wikivoyage|Destination name}}',
  },
  {
    id: 'wikinews',
    category: 'boxes',
    name: '{{Wikinews}}',
    syntax: '{{Wikinews|Cobertura jornalística}}',
    descriptionPt: 'Liga o verbete a coberturas jornalísticas relacionadas no Wikinotícias.',
    descriptionEn: 'Links the article to related open-source news reports on Wikinews.',
    snippetPt: '{{Wikinews|Categoria ou reportagem}}',
    snippetEn: '{{Wikinews|Related news coverage}}',
  },
  {
    id: 'wikispecies',
    category: 'boxes',
    name: '{{Wikispecies}}',
    syntax: '{{Wikispecies|Táxon científico}}',
    descriptionPt: 'Liga artigos biológicos ao diretório taxonômico livre do Wikispecies.',
    descriptionEn: 'Links biological articles to the taxonomic directory on Wikispecies.',
    snippetPt: '{{Wikispecies|Genus species}}',
    snippetEn: '{{Wikispecies|Genus species}}',
  },
  {
    id: 'progresso',
    category: 'boxes',
    name: '{{Progresso}}',
    syntax: '{{Progresso|total=100|atual=65|rótulo=...}}',
    descriptionPt: 'Exibe barra tabular de progresso ou meta de catalogação editorial.',
    descriptionEn: 'Displays a tabular progress indicator for editorial milestones and goals.',
    snippetPt: '{{Progresso|total=100|atual=65|rótulo=Revisão de verbetes}}',
    snippetEn: '{{Progress bar|total=100|current=65|label=Article review}}',
  },
  {
    id: 'populacao-historica',
    category: 'boxes',
    name: '{{População histórica}}',
    syntax: '{{População histórica|título=...|1991=...|2000=...|2010=...|2022=...}}',
    descriptionPt: 'Quadro estruturado com série censitária histórica de municípios, estados ou países.',
    descriptionEn: 'Structured historical census population table for settlements and regions.',
    snippetPt: `{{População histórica
| título = Evolução demográfica (Censo)
| 1991 = 120 400
| 2000 = 148 900
| 2010 = 182 350
| 2022 = 214 600
}}`,
    snippetEn: `{{Historical populations
| title = Historical census population
| 1990 = 120,400
| 2000 = 148,900
| 2010 = 182,350
| 2020 = 214,600
}}`,
  },
  {
    id: 'transclusao-secao',
    category: 'boxes',
    name: '{{Transclusão de seção}}',
    syntax: '{{Transclusão de seção|artigo=...|seção=...}}',
    descriptionPt: 'Indica incorporação resumida de seção consolidada a partir de outro verbete principal.',
    descriptionEn: 'Marks a structured excerpt transcluded from a dedicated main article section.',
    snippetPt: '{{Transclusão de seção|artigo=[[Artigo principal]]|seção=Contexto histórico}}',
    snippetEn: '{{Excerpt|article=[[Main article]]|section=Historical context}}',
  },
  {
    id: 'bandeira',
    category: 'boxes',
    name: '{{Bandeira}}',
    syntax: '{{Bandeira|país=Brasil|código=BRA}}',
    descriptionPt: 'Formata identificação cívica padronizada de país ou território em listas e quadros.',
    descriptionEn: 'Formats standardized country or territory identification with ISO/IOC code.',
    snippetPt: '{{Bandeira|Brasil|BRA}}',
    snippetEn: '{{Flag|Brazil|BRA}}',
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
  {
    id: 'sem-notas',
    category: 'notices',
    name: '{{Sem notas}}',
    syntax: '{{Sem notas}}',
    descriptionPt: 'O artigo lista fontes gerais, mas carece de notas no corpo do texto.',
    descriptionEn: 'Article lists general sources, but lacks inline citations.',
    snippetPt: '{{Sem notas}}',
    snippetEn: '{{No footnotes}}',
  },
  {
    id: 'esclarecer',
    category: 'notices',
    name: '{{Esclarecer}}',
    syntax: '{{Esclarecer|motivo=...}}',
    descriptionPt: 'Sinaliza trecho ambíguo ou impreciso que necessita esclarecimento.',
    descriptionEn: 'Flags an ambiguous passage requiring clarification.',
    snippetPt: '{{Esclarecer|motivo=Especificar período histórico ou fonte exata da afirmação}}',
    snippetEn: '{{Clarify|reason=Specify exact timeframe or source for this claim}}',
  },
  {
    id: 'conflito-de-interesse',
    category: 'notices',
    name: '{{Conflito de interesse}}',
    syntax: '{{Conflito de interesse|motivo=...}}',
    descriptionPt: 'Alerta que o autor pode possuir vínculo pessoal/institucional com o tema.',
    descriptionEn: 'Flags potential conflict of interest or autobiographical editing.',
    snippetPt: '{{Conflito de interesse|motivo=Revisar neutralidade diante de vínculo direto com o biografado ou entidade}}',
    snippetEn: '{{COI|reason=Verify neutral tone due to close connection to the subject}}',
  },
  {
    id: 'globalizar',
    category: 'notices',
    name: '{{Globalizar}}',
    syntax: '{{Globalizar|região=...}}',
    descriptionPt: 'Indica visão centrada em apenas um país ou região geográfica.',
    descriptionEn: 'Indicates limited geographic or cultural scope requiring global balance.',
    snippetPt: '{{Globalizar|região=Ampliar cobertura para perspectiva internacional}}',
    snippetEn: '{{Globalize|region=Expand coverage for an international perspective}}',
  },
  {
    id: 'expandir-secao',
    category: 'notices',
    name: '{{Expandir seção}}',
    syntax: '{{Expandir seção|motivo=...}}',
    descriptionPt: 'Marca seção específica do verbete que ainda está incompleta.',
    descriptionEn: 'Marks a specific article section as incomplete and needing expansion.',
    snippetPt: '{{Expandir seção|motivo=Detalhar antecedentes e documentação complementar}}',
    snippetEn: '{{Expand section|reason=Provide further documented background details}}',
  },
  {
    id: 'lista-incompleta',
    category: 'notices',
    name: '{{Lista incompleta}}',
    syntax: '{{Lista incompleta}}',
    descriptionPt: 'Informa que a listagem apresentada é dinâmica e pode estar incompleta.',
    descriptionEn: 'Notes that this list is dynamic and may never satisfy completeness standards.',
    snippetPt: '{{Lista incompleta}}',
    snippetEn: '{{Dynamic list}}',
  },
  {
    id: 'dividir',
    category: 'notices',
    name: '{{Dividir}}',
    syntax: '{{Dividir|página=...}}',
    descriptionPt: 'Propõe desmembrar um artigo extenso em verbetes independentes.',
    descriptionEn: 'Proposes splitting a long article into distinct pages.',
    snippetPt: '{{Dividir|página=Novo artigo derivado}}',
    snippetEn: '{{Split|page=New derived article}}',
  },
  {
    id: 'notoriedade',
    category: 'notices',
    name: '{{Notoriedade}}',
    syntax: '{{Notoriedade|motivo=...}}',
    descriptionPt: 'Questiona se o tema atende aos critérios enciclopédicos de relevância.',
    descriptionEn: 'Questions whether the subject meets encyclopedic notability guidelines.',
    snippetPt: '{{Notoriedade|motivo=Demonstrar cobertura significativa em fontes independentes}}',
    snippetEn: '{{Notability|reason=Establish significant coverage in independent reliable sources}}',
  },
  {
    id: 'traducao-automatica',
    category: 'notices',
    name: '{{Tradução automática}}',
    syntax: '{{Tradução automática|idioma=...}}',
    descriptionPt: 'Sinaliza texto gerado por tradutor automático sem revisão humana adequada.',
    descriptionEn: 'Flags unedited machine-translated text needing human cleanup.',
    snippetPt: '{{Tradução automática|idioma=Inglês}}',
    snippetEn: '{{Machine translation|language=Portuguese}}',
  },
  {
    id: 'texto-longo',
    category: 'notices',
    name: '{{Texto longo}}',
    syntax: '{{Texto longo|motivo=...}}',
    descriptionPt: 'Indica que o verbete está excessivamente extenso e pode ser sintetizado.',
    descriptionEn: 'Flags an overly long article that may need splitting or summarizing.',
    snippetPt: '{{Texto longo|motivo=Considerar resumo de seções detalhadas ou subdivisão temática}}',
    snippetEn: '{{Very long|reason=Consider summarizing detailed subsections or splitting topics}}',
  },
  {
    id: 'incompleto',
    category: 'notices',
    name: '{{Incompleto}}',
    syntax: '{{Incompleto|motivo=...}}',
    descriptionPt: 'Sinaliza que faltam partes fundamentais para cobrir o tema integralmente.',
    descriptionEn: 'Indicates essential aspects of the subject are still missing.',
    snippetPt: '{{Incompleto|motivo=Falta abordar desdobramentos históricos recentes}}',
    snippetEn: '{{Incomplete|reason=Recent historical developments are not yet covered}}',
  },
  {
    id: 'formatar-referencias',
    category: 'notices',
    name: '{{Formatar referências}}',
    syntax: '{{Formatar referências}}',
    descriptionPt: 'Alerta para URLs soltas que devem ser convertidas em citações bibliográficas.',
    descriptionEn: 'Flags bare URLs that should be formatted using structured citation templates.',
    snippetPt: '{{Formatar referências}}',
    snippetEn: '{{Link rot}}',
  },
  {
    id: 'aviso-medico',
    category: 'notices',
    name: '{{Aviso médico}}',
    syntax: '{{Aviso médico}}',
    descriptionPt: 'Nota informativa padrão esclarecendo que o conteúdo não substitui orientação clínica.',
    descriptionEn: 'Standard encyclopedic medical disclaimer notice.',
    snippetPt: '{{Aviso médico}}',
    snippetEn: '{{Medical disclaimer}}',
  },
  {
    id: 'carece-de-fontes-inline',
    category: 'notices',
    name: '{{Carece de fontes?}}',
    syntax: '{{Carece de fontes?}}',
    descriptionPt: 'Etiqueta em linha [carece de fontes] colocada ao final de uma frase específica.',
    descriptionEn: 'Inline superscript [citation needed] marker placed after a specific claim.',
    snippetPt: '{{Carece de fontes?}}',
    snippetEn: '{{Fact}}',
  },
  {
    id: 'quem',
    category: 'notices',
    name: '{{Quem?}}',
    syntax: '{{Quem?}}',
    descriptionPt: 'Etiqueta em linha [quem?] cobrando identificação exata de agente citado.',
    descriptionEn: 'Inline superscript [who?] tag flagging vague attribution.',
    snippetPt: '{{Quem?}}',
    snippetEn: '{{Who?}}',
  },
  {
    id: 'quando',
    category: 'notices',
    name: '{{Quando?}}',
    syntax: '{{Quando?}}',
    descriptionPt: 'Etiqueta em linha [quando?] solicitando data ou período exato.',
    descriptionEn: 'Inline superscript [when?] tag requesting a specific date or timeframe.',
    snippetPt: '{{Quando?}}',
    snippetEn: '{{When?}}',
  },
  {
    id: 'onde',
    category: 'notices',
    name: '{{Onde?}}',
    syntax: '{{Onde?}}',
    descriptionPt: 'Etiqueta em linha [onde?] solicitando especificação de lugar.',
    descriptionEn: 'Inline superscript [where?] tag requesting location details.',
    snippetPt: '{{Onde?}}',
    snippetEn: '{{Where?}}',
  },
  {
    id: 'por-que',
    category: 'notices',
    name: '{{Por quê?}}',
    syntax: '{{Por quê?}}',
    descriptionPt: 'Etiqueta em linha [por quê?] solicitando explicação causal.',
    descriptionEn: 'Inline superscript [why?] tag requesting explanation of cause.',
    snippetPt: '{{Por quê?}}',
    snippetEn: '{{Why?}}',
  },
  {
    id: 'qual-fonte',
    category: 'notices',
    name: '{{Qual fonte?}}',
    syntax: '{{Qual fonte?}}',
    descriptionPt: 'Etiqueta em linha [fonte melhor necessária] para referência frágil.',
    descriptionEn: 'Inline superscript [better source needed] tag for weak citations.',
    snippetPt: '{{Qual fonte?}}',
    snippetEn: '{{Better source}}',
  },
  {
    id: 'vago',
    category: 'notices',
    name: '{{Vago}}',
    syntax: '{{Vago}}',
    descriptionPt: 'Etiqueta em linha [vago] indicando expressão imprecisa na frase.',
    descriptionEn: 'Inline superscript [vague] tag marking an imprecise statement.',
    snippetPt: '{{Vago}}',
    snippetEn: '{{Vague}}',
  },
  {
    id: 'sem-categoria',
    category: 'notices',
    name: '{{Sem categoria}}',
    syntax: '{{Sem categoria}}',
    descriptionPt: 'Indica que a página ainda não foi classificada em nenhuma categoria.',
    descriptionEn: 'Flags an article not yet assigned to any category.',
    snippetPt: '{{Sem categoria}}',
    snippetEn: '{{Uncategorized}}',
  },
  {
    id: 'recentismo',
    category: 'notices',
    name: '{{Recentismo}}',
    syntax: '{{Recentismo|motivo=...}}',
    descriptionPt: 'Alerta para foco excessivo em eventos recentes em detrimento da visão histórica.',
    descriptionEn: 'Flags undue weight placed on recent events relative to historical scope.',
    snippetPt: '{{Recentismo|motivo=Equilibrar acontecimentos recentes com contexto histórico amplo}}',
    snippetEn: '{{Recentism|reason=Balance recent news against broader historical context}}',
  },
  {
    id: 'fonte-nao-confiavel',
    category: 'notices',
    name: '{{Fonte não confiável?}}',
    syntax: '{{Fonte não confiável?}}',
    descriptionPt: 'Etiqueta em linha [fonte não confiável?] contestando fiabilidade da fonte citada.',
    descriptionEn: 'Inline superscript [unreliable source?] tag questioning source reliability.',
    snippetPt: '{{Fonte não confiável?}}',
    snippetEn: '{{Unreliable source?}}',
  },
  {
    id: 'mais-fontes',
    category: 'notices',
    name: '{{Mais fontes}}',
    syntax: '{{Mais fontes|tema=...}}',
    descriptionPt: 'Sinaliza que o artigo já possui algumas fontes, mas precisa de citações adicionais.',
    descriptionEn: 'Indicates the article needs additional citations for verification.',
    snippetPt: '{{Mais fontes|tema=Seções sem citação direta}}',
    snippetEn: '{{More citations needed|topic=Uncited sections}}',
  },
  {
    id: 'sem-fontes-bpv',
    category: 'notices',
    name: '{{Sem fontes BPV}}',
    syntax: '{{Sem fontes BPV}}',
    descriptionPt: 'Alerta crítico para biografia de pessoa viva sem fontes secundárias independentes.',
    descriptionEn: 'Urgent notice for a biography of a living person lacking independent citations.',
    snippetPt: '{{Sem fontes BPV}}',
    snippetEn: '{{BLP sources}}',
  },
  {
    id: 'contraditorio',
    category: 'notices',
    name: '{{Contraditório}}',
    syntax: '{{Contraditório|motivo=...}}',
    descriptionPt: 'Aponta contradições internas no texto ou divergência com outros verbetes.',
    descriptionEn: 'Flags internal factual contradictions or conflicts with related articles.',
    snippetPt: '{{Contraditório|motivo=Datas divergentes entre a introdução e a seção histórica}}',
    snippetEn: '{{Contradict|reason=Conflicting dates between lead and history section}}',
  },
  {
    id: 'autobiografia',
    category: 'notices',
    name: '{{Autobiografia}}',
    syntax: '{{Autobiografia}}',
    descriptionPt: 'Sinaliza artigo possivelmente redigido pelo próprio biografado ou entidade.',
    descriptionEn: 'Flags a biographical article that appears to be an autobiography.',
    snippetPt: '{{Autobiografia}}',
    snippetEn: '{{Autobiography}}',
  },
  {
    id: 'revisao-ortografica',
    category: 'notices',
    name: '{{Revisão ortográfica}}',
    syntax: '{{Revisão ortográfica|motivo=...}}',
    descriptionPt: 'Solicita revisão gramatical, ortográfica, de pontuação e coesão estilística.',
    descriptionEn: 'Requests copy editing for grammar, spelling, punctuation, and tone.',
    snippetPt: '{{Revisão ortográfica|motivo=Uniformizar concordância e pontuação}}',
    snippetEn: '{{Copy edit|reason=Improve grammar, punctuation, and encyclopedic tone}}',
  },
  {
    id: 'repetitivo',
    category: 'notices',
    name: '{{Repetitivo}}',
    syntax: '{{Repetitivo|motivo=...}}',
    descriptionPt: 'Indica trechos redundantes que repetem informações já apresentadas no artigo.',
    descriptionEn: 'Flags excessive repetition across sections needing condensation.',
    snippetPt: '{{Repetitivo|motivo=Sintetizar informações duplicadas entre seções}}',
    snippetEn: '{{Repetition|reason=Condense duplicated points across sections}}',
  },
  {
    id: 'especulacao',
    category: 'notices',
    name: '{{Especulação}}',
    syntax: '{{Especulação|motivo=...}}',
    descriptionPt: 'Alerta contra conjecturas, hipóteses não verificadas ou previsões futuras.',
    descriptionEn: 'Warns against unverified speculation, rumors, or future predictions.',
    snippetPt: '{{Especulação|motivo=Remover previsões sem confirmação em fontes secundárias}}',
    snippetEn: '{{Speculation|reason=Remove unverified predictions lacking reliable sources}}',
  },
  {
    id: 'converter-em-prosa',
    category: 'notices',
    name: '{{Converter em prosa}}',
    syntax: '{{Converter em prosa}}',
    descriptionPt: 'Solicita conversão de listas excessivas em tópicos para prosa enciclopédica.',
    descriptionEn: 'Suggests converting bulleted trivia lists into encyclopedic prose.',
    snippetPt: '{{Converter em prosa}}',
    snippetEn: '{{Prose}}',
  },
  {
    id: 'cronologia-confusa',
    category: 'notices',
    name: '{{Cronologia confusa}}',
    syntax: '{{Cronologia confusa}}',
    descriptionPt: 'Marca seção histórica cujo encadeamento temporal não segue ordem cronológica clara.',
    descriptionEn: 'Flags a historical narrative lacking clear chronological ordering.',
    snippetPt: '{{Cronologia confusa}}',
    snippetEn: '{{Chronology}}',
  },
  {
    id: 'resumo-longo',
    category: 'notices',
    name: '{{Resumo longo}}',
    syntax: '{{Resumo longo}}',
    descriptionPt: 'Sinaliza sinopse ou resumo de enredo desproporcionalmente longo para o verbete.',
    descriptionEn: 'Indicates a plot or synopsis section is overly long relative to coverage.',
    snippetPt: '{{Resumo longo}}',
    snippetEn: '{{Plot}}',
  },
  {
    id: 'regionalismo',
    category: 'notices',
    name: '{{Regionalismo}}',
    syntax: '{{Regionalismo|região=...}}',
    descriptionPt: 'Alerta que o texto adota perspectiva ou vocabulário restrito a uma única região.',
    descriptionEn: 'Flags text overly focused on one national or regional perspective.',
    snippetPt: '{{Regionalismo|região=Equilibrar variantes e exemplos lusófonos}}',
    snippetEn: '{{Local|region=Broaden scope beyond a single country}}',
  },
  {
    id: 'explicar-inline',
    category: 'notices',
    name: '{{Explicar?}}',
    syntax: '{{Explicar?}}',
    descriptionPt: 'Marcação em linha [explicar?] para jargão técnico ou conceito não esclarecido.',
    descriptionEn: 'Inline [explain?] tag for unexplained jargon or technical terms.',
    snippetPt: '{{Explicar?}}',
    snippetEn: '{{Explain?}}',
  },
  {
    id: 'desatualizado-inline',
    category: 'notices',
    name: '{{Desatualizado?}}',
    syntax: '{{Desatualizado?}}',
    descriptionPt: 'Marcação em linha [desatualizado?] sinalizando dado ou estatística antiga.',
    descriptionEn: 'Inline [update?] tag marking statistics or claims needing verification.',
    snippetPt: '{{Desatualizado?}}',
    snippetEn: '{{Update inline}}',
  },
  {
    id: 'parcial-inline',
    category: 'notices',
    name: '{{Parcial?}}',
    syntax: '{{Parcial?}}',
    descriptionPt: 'Marcação em linha [parcial?] apontando afirmação com possível viés opinativo.',
    descriptionEn: 'Inline [neutrality disputed?] tag on a potentially biased statement.',
    snippetPt: '{{Parcial?}}',
    snippetEn: '{{POV statement}}',
  },
  {
    id: 'link-quebrado',
    category: 'notices',
    name: '{{Link quebrado}}',
    syntax: '{{Link quebrado|data=2026-12}}',
    descriptionPt: 'Etiqueta em linha [link quebrado] para referência externa indisponível.',
    descriptionEn: 'Inline [dead link] marker for an unavailable external reference URL.',
    snippetPt: '{{Link quebrado|data=2026-12}}',
    snippetEn: '{{Dead link|date=2026-12}}',
  },
  {
    id: 'exemplo-inline',
    category: 'notices',
    name: '{{Exemplo?}}',
    syntax: '{{Exemplo?}}',
    descriptionPt: 'Etiqueta em linha [exemplo necessário] indicando que um exemplo esclareceria o texto.',
    descriptionEn: 'Inline [example needed] tag requesting an illustrative example.',
    snippetPt: '{{Exemplo?}}',
    snippetEn: '{{Example needed}}',
  },
  {
    id: 'tom-inadequado',
    category: 'notices',
    name: '{{Tom inadequado}}',
    syntax: '{{Tom inadequado|data=...}}',
    descriptionPt: 'Sinaliza linguagem coloquial, panfletária ou inadequada ao estilo enciclopédico.',
    descriptionEn: 'Flags informal, conversational, or unencyclopedic tone needing revision.',
    snippetPt: '{{Tom inadequado|data=dezembro de 2026}}',
    snippetEn: '{{Tone|date=December 2026}}',
  },
  {
    id: 'confuso',
    category: 'notices',
    name: '{{Confuso}}',
    syntax: '{{Confuso|motivo=...}}',
    descriptionPt: 'Indica redação obscura ou ambígua que necessita reescrita para maior clareza.',
    descriptionEn: 'Indicates unclear or ambiguous wording that requires copyediting for clarity.',
    snippetPt: '{{Confuso|motivo=Trecho inicial ambíguo sem encadeamento lógico}}',
    snippetEn: '{{Confusing|reason=Opening section is ambiguous and needs clearer structure}}',
  },
  {
    id: 'tecnico',
    category: 'notices',
    name: '{{Técnico}}',
    syntax: '{{Técnico|data=...}}',
    descriptionPt: 'Avisa que o artigo usa jargão excessivo e precisa de explicação acessível ao público geral.',
    descriptionEn: 'Warns that the article is overly technical for general readers.',
    snippetPt: '{{Técnico|data=dezembro de 2026}}',
    snippetEn: '{{Technical|date=December 2026}}',
  },
  {
    id: 'traducao-parcial',
    category: 'notices',
    name: '{{Tradução parcial}}',
    syntax: '{{Tradução parcial|idioma=...}}',
    descriptionPt: 'Indica que partes do artigo ainda permanecem em língua estrangeira sem tradução.',
    descriptionEn: 'Marks an article still containing untranslated foreign-language passages.',
    snippetPt: '{{Tradução parcial|idioma=inglês}}',
    snippetEn: '{{Incompletely translated|language=Portuguese}}',
  },
  {
    id: 'estilo-ensaio',
    category: 'notices',
    name: '{{Estilo ensaístico}}',
    syntax: '{{Estilo ensaístico|data=...}}',
    descriptionPt: 'Sinaliza texto redigido como ensaio opinativo ou reflexão pessoal em vez de verbete neutro.',
    descriptionEn: 'Flags prose written like a personal essay rather than neutral encyclopedic coverage.',
    snippetPt: '{{Estilo ensaístico|data=dezembro de 2026}}',
    snippetEn: '{{Essay-like|date=December 2026}}',
  },
  {
    id: 'curiosidades',
    category: 'notices',
    name: '{{Curiosidades}}',
    syntax: '{{Curiosidades|data=...}}',
    descriptionPt: 'Recomenda integrar listas soltas de curiosidades às seções temáticas do texto.',
    descriptionEn: 'Recommends integrating standalone trivia lists into main encyclopedic sections.',
    snippetPt: '{{Curiosidades|data=dezembro de 2026}}',
    snippetEn: '{{Trivia|date=December 2026}}',
  },
  {
    id: 'em-universo',
    category: 'notices',
    name: '{{Em universo}}',
    syntax: '{{Em universo|obra=...}}',
    descriptionPt: 'Avisa que a obra ficcional está descrita como realidade, devendo adotar perspectiva externa.',
    descriptionEn: 'Notes that fiction is described in-universe rather than from a real-world perspective.',
    snippetPt: '{{Em universo|obra=Obra literária}}',
    snippetEn: '{{In-universe|subject=Literary work}}',
  },
  {
    id: 'enredo-longo',
    category: 'notices',
    name: '{{Enredo longo}}',
    syntax: '{{Enredo longo|data=...}}',
    descriptionPt: 'Indica resumo de enredo excessivamente detalhado em relação à análise e recepção crítica.',
    descriptionEn: 'Flags an overly detailed plot summary disproportionate to critical coverage.',
    snippetPt: '{{Enredo longo|data=dezembro de 2026}}',
    snippetEn: '{{Plot|date=December 2026}}',
  },
  {
    id: 'guia-pratico',
    category: 'notices',
    name: '{{Guia prático}}',
    syntax: '{{Guia prático|data=...}}',
    descriptionPt: 'Marca conteúdo escrito em formato de manual, tutorial ou passo a passo.',
    descriptionEn: 'Marks content written like an instruction manual, tutorial, or how-to guide.',
    snippetPt: '{{Guia prático|data=dezembro de 2026}}',
    snippetEn: '{{How-to|date=December 2026}}',
  },
  {
    id: 'obito-recente',
    category: 'notices',
    name: '{{Óbito recente}}',
    syntax: '{{Óbito recente|nome=...}}',
    descriptionPt: 'Sinaliza biografia de pessoa falecida recentemente, sujeita a rápidas atualizações.',
    descriptionEn: 'Flags the biography of a recently deceased person whose details may rapidly change.',
    snippetPt: '{{Óbito recente|nome=Personalidade}}',
    snippetEn: '{{Recent death|name=Notable person}}',
  },
  {
    id: 'verificar-fonte',
    category: 'notices',
    name: '{{Verificar fonte}}',
    syntax: '{{Verificar fonte|motivo=...}}',
    descriptionPt: 'Etiqueta em linha [verificar fonte] pedindo conferência da referência citada.',
    descriptionEn: 'Inline [verify source] tag asking editors to confirm what the cited source states.',
    snippetPt: '{{Verificar fonte|motivo=Confirmar número exato na publicação original}}',
    snippetEn: '{{Verify source|reason=Confirm exact figure in the original publication}}',
  },
  {
    id: 'falha-verificacao',
    category: 'notices',
    name: '{{Falha na verificação}}',
    syntax: '{{Falha na verificação|motivo=...}}',
    descriptionPt: 'Etiqueta em linha [não consta na fonte] indicando divergência com a fonte citada.',
    descriptionEn: 'Inline [failed verification] tag indicating the cited source does not support the claim.',
    snippetPt: '{{Falha na verificação|motivo=A fonte citada não menciona este dado}}',
    snippetEn: '{{Failed verification|reason=The cited source does not mention this claim}}',
  },
  {
    id: 'pagina-necessaria',
    category: 'notices',
    name: '{{Página necessária}}',
    syntax: '{{Página necessária}}',
    descriptionPt: 'Etiqueta em linha [página necessária] solicitando o número da página em citação de livro.',
    descriptionEn: 'Inline [page needed] tag requesting a specific page number in a book citation.',
    snippetPt: '{{Página necessária}}',
    snippetEn: '{{Page needed}}',
  },
  {
    id: 'fontes-nao-confiaveis',
    category: 'notices',
    name: '{{Sem fontes confiáveis}}',
    syntax: '{{Sem fontes confiáveis|data=...}}',
    descriptionPt: 'Avisa que o verbete se apoia em blogs, redes sociais ou fontes sem revisão editorial.',
    descriptionEn: 'Warns that the article relies predominantly on unreliable or self-published sources.',
    snippetPt: '{{Sem fontes confiáveis|data=dezembro de 2026}}',
    snippetEn: '{{Unreliable sources|date=December 2026}}',
  },
  {
    id: 'citacoes-excesso',
    category: 'notices',
    name: '{{Citações em excesso}}',
    syntax: '{{Citações em excesso|data=...}}',
    descriptionPt: 'Indica uso exagerado de transcrições literais em vez de síntese enciclopédica própria.',
    descriptionEn: 'Flags excessive use of verbatim quotations rather than encyclopedic summary.',
    snippetPt: '{{Citações em excesso|data=dezembro de 2026}}',
    snippetEn: '{{Over-quotation|date=December 2026}}',
  },
  {
    id: 'secao-vazia',
    category: 'notices',
    name: '{{Seção vazia}}',
    syntax: '{{Seção vazia|seção=...}}',
    descriptionPt: 'Marca uma seção aberta sem conteúdo enciclopédico aguardando redação.',
    descriptionEn: 'Marks an empty article section awaiting prose and reliable citations.',
    snippetPt: '{{Seção vazia|seção=Recepção crítica}}',
    snippetEn: '{{Empty section|section=Critical reception}}',
  },
  {
    id: 'sem-infocaixa',
    category: 'notices',
    name: '{{Sem infocaixa}}',
    syntax: '{{Sem infocaixa|tipo=...}}',
    descriptionPt: 'Sugere a inclusão de uma ficha informativa estruturada (Infobox) no topo do artigo.',
    descriptionEn: 'Suggests adding an appropriate structured Infobox at the top of the article.',
    snippetPt: '{{Sem infocaixa|tipo={{Info/Biografia}}}}',
    snippetEn: '{{Missing infobox|type={{Infobox person}}}}',
  },
  {
    id: 'pesquisa-inedita',
    category: 'notices',
    name: '{{Pesquisa inédita}}',
    syntax: '{{Pesquisa inédita|motivo=...}}',
    descriptionPt: 'Alerta que o texto apresenta conclusões ou teorias inéditas não publicadas em fontes fiáveis.',
    descriptionEn: 'Alerts that the text contains unpublished theories or original research.',
    snippetPt: '{{Pesquisa inédita|motivo=Interpretações pessoais sem respaldo em fontes secundárias}}',
    snippetEn: '{{Original research|reason=Unpublished personal conclusions lacking secondary sources}}',
  },
  {
    id: 'sintese-inedita',
    category: 'notices',
    name: '{{Síntese inédita}}',
    syntax: '{{Síntese inédita|data=...}}',
    descriptionPt: 'Sinaliza combinação indevida de fontes distintas para sugerir conclusão não explícita.',
    descriptionEn: 'Flags improper synthesis of separate sources to advance an unstated conclusion.',
    snippetPt: '{{Síntese inédita|data=dezembro de 2026}}',
    snippetEn: '{{Synthesis|date=December 2026}}',
  },
  {
    id: 'aviso-conteudo',
    category: 'notices',
    name: '{{Aviso de conteúdo}}',
    syntax: '{{Aviso de conteúdo|tema=...}}',
    descriptionPt: 'Aviso editorial neutro para verbetes com temas sensíveis ou registros históricos gráficos.',
    descriptionEn: 'Neutral editorial notice for articles covering sensitive or distressing historical topics.',
    snippetPt: '{{Aviso de conteúdo|tema=Relatos históricos de conflitos e violência}}',
    snippetEn: '{{Content warning|topic=Historical documentation of conflict and trauma}}',
  },
  {
    id: 'sobrenome',
    category: 'notices',
    name: '{{Sobrenome}}',
    syntax: '{{Sobrenome|nome=...}}',
    descriptionPt: 'Identifica página de desambiguação dedicada a pessoas que compartilham o mesmo sobrenome.',
    descriptionEn: 'Identifies an index page listing notable people sharing a surname.',
    snippetPt: '{{Sobrenome|nome=Silva}}',
    snippetEn: '{{Surname|name=Smith}}',
  },
  {
    id: 'prenome',
    category: 'notices',
    name: '{{Prenome}}',
    syntax: '{{Prenome|nome=...}}',
    descriptionPt: 'Identifica página de desambiguação dedicada a pessoas com o mesmo nome próprio.',
    descriptionEn: 'Identifies an index page listing notable people sharing a given name.',
    snippetPt: '{{Prenome|nome=Helena}}',
    snippetEn: '{{Given name|name=Helena}}',
  },
  {
    id: 'abreviatura',
    category: 'notices',
    name: '{{Abreviatura}}',
    syntax: '{{Abreviatura|sigla=...}}',
    descriptionPt: 'Identifica página de desambiguação específica para siglas, acrônimos e códigos.',
    descriptionEn: 'Identifies a disambiguation list dedicated to acronyms, abbreviations, and codes.',
    snippetPt: '{{Abreviatura|sigla=ABC}}',
    snippetEn: '{{Acronym|code=ABC}}',
  },
  {
    id: 'melhorar-introducao',
    category: 'notices',
    name: '{{Introdução curta}}',
    syntax: '{{Introdução curta|data=...}}',
    descriptionPt: 'Indica que a introdução do artigo precisa resumir melhor os principais tópicos do corpo.',
    descriptionEn: 'Indicates the lead section is too brief and should summarize key article points.',
    snippetPt: '{{Introdução curta|data=dezembro de 2026}}',
    snippetEn: '{{Lead too short|date=December 2026}}',
  },
  {
    id: 'sem-data-inline',
    category: 'notices',
    name: '{{Sem data?}}',
    syntax: '{{Sem data?}}',
    descriptionPt: 'Marcação em linha para afirmações ou números cujo período temporal não foi informado.',
    descriptionEn: 'Inline tag flagging claims or statistics missing a time reference or date.',
    snippetPt: '{{Sem data?}}',
    snippetEn: '{{Undated}}',
  },
  {
    id: 'et-al',
    category: 'notices',
    name: '{{Et al.}}',
    syntax: '{{Et al.}}',
    descriptionPt: 'Abreviação tipográfica padrão "e outros" para coautorias múltiplas em citações.',
    descriptionEn: 'Standard scholarly inline abbreviation for multiple co-authors.',
    snippetPt: '{{Et al.}}',
    snippetEn: '{{Et al}}',
  },
  {
    id: 'atualizar-apos',
    category: 'notices',
    name: '{{Atualizar após}}',
    syntax: '{{Atualizar após|data=2027-01|motivo=...}}',
    descriptionPt: 'Programa alerta editorial para revisão de dados após uma data futura conhecida.',
    descriptionEn: 'Schedules an editorial reminder to update time-sensitive figures after a target date.',
    snippetPt: '{{Atualizar após|data=2027-01|motivo=Divulgação do próximo balanço oficial}}',
    snippetEn: '{{Update after|date=2027-01|reason=Release of next official census report}}',
  },
  {
    id: 'fontes-terceiras',
    category: 'notices',
    name: '{{Fontes independentes}}',
    syntax: '{{Fontes independentes|data=...}}',
    descriptionPt: 'Solicita referências de terceiros independentes em vez de comunicados institucionais.',
    descriptionEn: 'Requests independent third-party coverage rather than self-published material.',
    snippetPt: '{{Fontes independentes|data=dezembro de 2026}}',
    snippetEn: '{{Third-party|date=December 2026}}',
  },
  {
    id: 'promocional',
    category: 'notices',
    name: '{{Promocional}}',
    syntax: '{{Promocional|motivo=...}}',
    descriptionPt: 'Sinaliza redação com tom publicitário ou panfletário incompatível com a neutralidade.',
    descriptionEn: 'Flags promotional or marketing-style prose incompatible with neutral tone.',
    snippetPt: '{{Promocional|motivo=Substituir adjetivos elogiosos por dados objetivos e verificáveis}}',
    snippetEn: '{{Advert|reason=Replace promotional phrasing with neutral, verifiable facts}}',
  },
  {
    id: 'desatualizado-secao',
    category: 'notices',
    name: '{{Seção desatualizada}}',
    syntax: '{{Seção desatualizada|data=...}}',
    descriptionPt: 'Indica que apenas uma seção específica do verbete necessita atualização recente.',
    descriptionEn: 'Indicates that a specific section requires updated facts or figures.',
    snippetPt: '{{Seção desatualizada|data=dezembro de 2026}}',
    snippetEn: '{{Update section|date=December 2026}}',
  },
  {
    id: 'parcial-secao',
    category: 'notices',
    name: '{{Seção parcial}}',
    syntax: '{{Seção parcial|motivo=...}}',
    descriptionPt: 'Marca seção pontual cuja imparcialidade precisa de contraponto e equilíbrio editorial.',
    descriptionEn: 'Flags a specific section whose neutrality requires balanced coverage.',
    snippetPt: '{{Seção parcial|motivo=Incluir diferentes análises documentadas pela historiografia}}',
    snippetEn: '{{POV section|reason=Include balanced scholarly perspectives on this topic}}',
  },
  {
    id: 'verificar-credibilidade',
    category: 'notices',
    name: '{{Verificar credibilidade}}',
    syntax: '{{Verificar credibilidade}}',
    descriptionPt: 'Marcação em linha solicitando auditoria da autoridade e revisão editorial de uma referência.',
    descriptionEn: 'Inline tag requesting verification of a cited source’s editorial reliability.',
    snippetPt: '{{Verificar credibilidade}}',
    snippetEn: '{{Credibility}}',
  },
  {
    id: 'revisao-especialista',
    category: 'notices',
    name: '{{Revisão por especialista}}',
    syntax: '{{Revisão por especialista|área=...}}',
    descriptionPt: 'Convoca revisão técnica especializada em domínio científico, jurídico ou médico específico.',
    descriptionEn: 'Requests subject-matter expert review for technical terminology or accuracy.',
    snippetPt: '{{Revisão por especialista|área=Ciências exatas|motivo=Conferir notação matemática e unidades}}',
    snippetEn: '{{Expert needed|field=Mathematics|reason=Verify formal notation and proofs}}',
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
  {
    id: 'mais-detalhes',
    category: 'hatnotes',
    name: '{{Mais detalhes}}',
    syntax: '{{Mais detalhes|Página relacionada}}',
    descriptionPt: 'Remete o leitor a uma página com aprofundamento adicional.',
    descriptionEn: 'Directs readers to an article with further information.',
    snippetPt: '{{Mais detalhes|Aprofundamento do tema}}',
    snippetEn: '{{Further|Further information topic}}',
  },
  {
    id: 'sobre',
    category: 'hatnotes',
    name: '{{Sobre}}',
    syntax: '{{Sobre|tema principal|outro uso|Página alvo}}',
    descriptionPt: 'Esclarece o foco do artigo e remete outros significados.',
    descriptionEn: 'Clarifies what this article is about and points to other uses.',
    snippetPt: '{{Sobre|o conceito principal|outros significados|Desambiguação}}',
    snippetEn: '{{About|the primary concept|other uses|Disambiguation}}',
  },
  {
    id: 'outros-usos',
    category: 'hatnotes',
    name: '{{Outros usos}}',
    syntax: '{{Outros usos|Página de desambiguação}}',
    descriptionPt: 'Aponta diretamente para usos alternativos ou homônimos do título.',
    descriptionEn: 'Points directly to other uses or disambiguation pages.',
    snippetPt: '{{Outros usos|Título (desambiguação)}}',
    snippetEn: '{{For|other uses|Title (disambiguation)}}',
  },
  {
    id: 'nota-traducao',
    category: 'hatnotes',
    name: '{{Nota de tradução}}',
    syntax: '{{Nota de tradução|idioma=...|artigo=...}}',
    descriptionPt: 'Registra a procedência de artigo traduzido de outra edição idiomática.',
    descriptionEn: 'Attributes content translated from another language edition.',
    snippetPt: '{{Nota de tradução|idioma=Inglês|artigo=Original article title}}',
    snippetEn: '{{Translated page|language=Portuguese|article=Título do artigo original}}',
  },
  {
    id: 'ver-desambiguacao',
    category: 'hatnotes',
    name: '{{Se procura}}',
    syntax: '{{Se procura|outro significado|Página}}',
    descriptionPt: 'Remissiva direta orientando leitores que buscam outro conceito homônimo.',
    descriptionEn: 'Hatnote guiding readers looking for a different homonymous topic.',
    snippetPt: '{{Se procura|outro significado homônimo|Página de destino}}',
    snippetEn: '{{For2|another homonymous topic|Target page}}',
  },
  {
    id: 'nao-confundir',
    category: 'hatnotes',
    name: '{{Não confundir}}',
    syntax: '{{Não confundir|Termo distinto}}',
    descriptionPt: 'Alerta editorial prevenindo confusão entre termos de grafia semelhante.',
    descriptionEn: 'Prevents confusion between similarly spelled or sounding subjects.',
    snippetPt: '{{Não confundir|Outro conceito semelhante}}',
    snippetEn: '{{Confused|Another similar concept}}',
  },
  {
    id: 'subartigo',
    category: 'hatnotes',
    name: '{{Subartigo}}',
    syntax: '{{Subartigo|Artigo detalhado}}',
    descriptionPt: 'Indica que uma seção resume um verbete subordinado específico.',
    descriptionEn: 'Indicates a section summarizes a dedicated subordinate article.',
    snippetPt: '{{Subartigo|Desdobramento específico do tema}}',
    snippetEn: '{{Details|Dedicated sub-article}}',
  },
  {
    id: 'ver-anexo',
    category: 'hatnotes',
    name: '{{Ver anexo}}',
    syntax: '{{Ver anexo|Anexo:Lista completa}}',
    descriptionPt: 'Remete o leitor a uma lista, tabela ou anexo completo associado ao verbete.',
    descriptionEn: 'Directs readers to a complete list, table, or appendix article.',
    snippetPt: '{{Ver anexo|Lista cronológica completa}}',
    snippetEn: '{{See list|Complete chronological list}}',
  },
  {
    id: 'redireciona-distinguir',
    category: 'hatnotes',
    name: '{{Redireciona-distinguir}}',
    syntax: '{{Redireciona-distinguir|Termo redirecionado|Outro artigo}}',
    descriptionPt: 'Informa redirecionamento e diferencia imediatamente de outro artigo semelhante.',
    descriptionEn: 'Notes a redirect while distinguishing it from another similar article.',
    snippetPt: '{{Redireciona-distinguir|Termo antigo|Outro conceito}}',
    snippetEn: '{{Redirect-distinguish|Old term|Other concept}}',
  },
  {
    id: 'outros-usos-de',
    category: 'hatnotes',
    name: '{{Para outros usos}}',
    syntax: '{{Para outros usos|termo|Desambiguação}}',
    descriptionPt: 'Remissiva de topo para desambiguação de um termo específico.',
    descriptionEn: 'Hatnote pointing to disambiguation for other uses of a specific term.',
    snippetPt: '{{Para outros usos|este termo|Termo (desambiguação)}}',
    snippetEn: '{{Other uses of|this term|Term (disambiguation)}}',
  },
  {
    id: 'lista-principal',
    category: 'hatnotes',
    name: '{{Lista principal}}',
    syntax: '{{Lista principal|Lista completa}}',
    descriptionPt: 'Remete o leitor à lista enciclopédica principal da seção.',
    descriptionEn: 'Directs readers to the main standalone list for a section.',
    snippetPt: '{{Lista principal|Lista de obras completas}}',
    snippetEn: '{{Main list|List of complete works}}',
  },
  {
    id: 'ver-categoria',
    category: 'hatnotes',
    name: '{{Ver categoria}}',
    syntax: '{{Ver categoria|Nome da categoria}}',
    descriptionPt: 'Remissiva discreta direcionando para uma categoria relacionada ao tema.',
    descriptionEn: 'Discreet hatnote pointing readers to a related category.',
    snippetPt: '{{Ver categoria|Ciência}}',
    snippetEn: '{{See also cat|Science}}',
  },
  {
    id: 'tema-amplo',
    category: 'hatnotes',
    name: '{{Tema mais amplo}}',
    syntax: '{{Tema mais amplo|Artigo abrangente}}',
    descriptionPt: 'Remete o leitor ao artigo de escopo mais amplo onde o assunto é contextualizado.',
    descriptionEn: 'Directs readers to a broader overview article covering the wider topic.',
    snippetPt: '{{Tema mais amplo|História da Ciência}}',
    snippetEn: '{{Broader|History of science}}',
  },
  {
    id: 'redireciona-varios',
    category: 'hatnotes',
    name: '{{Redireciona-vários}}',
    syntax: '{{Redireciona-vários|Termo 1|Termo 2|Desambiguação}}',
    descriptionPt: 'Informa que múltiplos termos redirecionam para este artigo e remete à desambiguação.',
    descriptionEn: 'Notes multiple redirects pointing here and links to disambiguation.',
    snippetPt: '{{Redireciona-vários|Termo A|Termo B|Termo (desambiguação)}}',
    snippetEn: '{{Redirect-several|Term A|Term B|Term (disambiguation)}}',
  },
  {
    id: 'autorreferencia',
    category: 'hatnotes',
    name: '{{Autorreferência}}',
    syntax: '{{Autorreferência|Texto editorial}}',
    descriptionPt: 'Nota discreta referente às normas internas da própria enciclopédia.',
    descriptionEn: 'Discreet hatnote referencing internal encyclopedia project pages.',
    snippetPt: '{{Autorreferência|Para políticas editoriais, consulte [[Ajuda:Edição]]}}',
    snippetEn: '{{Selfref|For editorial policies, see [[Help:Editing]]}}',
  },
  {
    id: 'ver-secao',
    category: 'hatnotes',
    name: '{{Ver seção}}',
    syntax: '{{Ver seção|Artigo#Seção}}',
    descriptionPt: 'Remete o leitor diretamente a uma seção específica de outro verbete.',
    descriptionEn: 'Points readers directly to a specific section within another article.',
    snippetPt: '{{Ver seção|Física Clássica#Mecânica}}',
    snippetEn: '{{See section|Classical physics#Mechanics}}',
  },
  {
    id: 'desambig-geo',
    category: 'hatnotes',
    name: '{{Desambiguação geográfica}}',
    syntax: '{{Desambiguação geográfica|Topônimo}}',
    descriptionPt: 'Identifica lista de desambiguação dedicada a localidades e acidentes geográficos homônimos.',
    descriptionEn: 'Marks a disambiguation index specifically listing homonymous places and landmarks.',
    snippetPt: '{{Desambiguação geográfica|Santa Helena}}',
    snippetEn: '{{Geo-dis|Saint Helena}}',
  },
  {
    id: 'desambig-bio',
    category: 'hatnotes',
    name: '{{Desambiguação de homônimos}}',
    syntax: '{{Desambiguação de homônimos|Nome}}',
    descriptionPt: 'Agrupa biografias de personalidades distintas que compartilham o mesmo nome completo.',
    descriptionEn: 'Marks a human-name disambiguation page listing distinct people with identical names.',
    snippetPt: '{{Desambiguação de homônimos|João da Silva}}',
    snippetEn: '{{Hndis|John Smith}}',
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
    id: 'citar-video',
    category: 'citations',
    name: '{{Citar vídeo}}',
    syntax: '{{Citar vídeo|título=...|autor=...|duração=...|data=...}}',
    descriptionPt: 'Referência bibliográfica para documentário, palestra ou obra audiovisual.',
    descriptionEn: 'Formats citation for documentaries, lectures, or AV media.',
    snippetPt:
      '{{Citar vídeo|título=Documentário histórico|autor=Produtora|duração=42 min|publicado=Acervo Público|data=2026}}',
    snippetEn:
      '{{Cite AV media|title=Historical documentary|author=Producer|duration=42 min|publisher=Public Archive|date=2026}}',
  },
  {
    id: 'citar-legislacao',
    category: 'citations',
    name: '{{Citar legislação}}',
    syntax: '{{Citar legislação|título=...|número=...|órgão=...|data=...}}',
    descriptionPt: 'Formata citação oficial de lei, decreto, norma ou estatuto jurídico.',
    descriptionEn: 'Formats official citation for statutes, acts, or legal regulations.',
    snippetPt:
      '{{Citar legislação|título=Estatuto Geral|número=Lei nº 14.000|órgão=Poder Legislativo|data=2025}}',
    snippetEn:
      '{{Cite act|title=General Statute|number=Act No. 14000|publisher=Legislature|date=2025}}',
  },
  {
    id: 'citar-tese',
    category: 'citations',
    name: '{{Citar tese}}',
    syntax: '{{Citar tese|título=...|autor=...|instituição=...|tipo=Tese de doutorado|ano=...}}',
    descriptionPt: 'Referência acadêmica para tese de doutorado, dissertação ou monografia.',
    descriptionEn: 'Academic citation for doctoral thesis or master dissertation.',
    snippetPt:
      '{{Citar tese|título=Estudo enciclopédico aplicado|autor=Pesquisador, A.|instituição=Universidade Federal|tipo=Dissertação de mestrado|data=2025}}',
    snippetEn:
      '{{Cite thesis|title=Applied encyclopedic study|author=Researcher, A.|institution=State University|type=PhD thesis|date=2025}}',
  },
  {
    id: 'citar-conferencia',
    category: 'citations',
    name: '{{Citar conferência}}',
    syntax: '{{Citar conferência|título=...|autor=...|evento=...|ano=...}}',
    descriptionPt: 'Referência a anais de congresso, simpósio ou seminário científico.',
    descriptionEn: 'Citation for conference proceedings, symposiums, or workshops.',
    snippetPt:
      '{{Citar conferência|título=Arquitetura Web Segura|autor=Autor, B.|evento=Anais do Simpósio Anual|data=2026}}',
    snippetEn:
      '{{Cite conference|title=Secure Web Architecture|author=Author, B.|conference=Annual Symposium Proceedings|date=2026}}',
  },
  {
    id: 'citar-enciclopedia',
    category: 'citations',
    name: '{{Citar enciclopédia}}',
    syntax: '{{Citar enciclopédia|título=...|obra=...|editora=...|ano=...}}',
    descriptionPt: 'Formata verbete citado a partir de enciclopédia ou dicionário de referência.',
    descriptionEn: 'Formats citation of an entry from a reference encyclopedia or dictionary.',
    snippetPt:
      '{{Citar enciclopédia|título=Verbete histórico|obra=Enciclopédia Temática|editora=Imprensa Acadêmica|data=2024}}',
    snippetEn:
      '{{Cite encyclopedia|title=Historical entry|encyclopedia=Thematic Encyclopedia|publisher=Academic Press|date=2024}}',
  },
  {
    id: 'citar-noticia',
    category: 'citations',
    name: '{{Citar notícia}}',
    syntax: '{{Citar notícia|título=...|jornal=...|autor=...|data=...|url=...}}',
    descriptionPt: 'Formata referência a reportagem jornalística, agência ou portal de notícias.',
    descriptionEn: 'Formats bibliographic citation to a newspaper or news report.',
    snippetPt:
      '{{Citar notícia|título=Manchete da reportagem|autor=Repórter|jornal=Diário Informativo|url=https://exemplo.org/noticia|data=2026}}',
    snippetEn:
      '{{Cite news|title=Report headline|author=Reporter|publisher=Daily News|url=https://example.org/news|date=2026}}',
  },
  {
    id: 'citar-mapa',
    category: 'citations',
    name: '{{Citar mapa}}',
    syntax: '{{Citar mapa|título=...|autor=...|escala=...|publicado=...|ano=...}}',
    descriptionPt: 'Formata referência cartográfica de atlas, carta geográfica ou levantamento.',
    descriptionEn: 'Formats cartographic citation for maps, atlases, or geographic surveys.',
    snippetPt:
      '{{Citar mapa|título=Carta Geográfica Regional|autor=Instituto Cartográfico|número=Escala 1:50.000|publicado=Atlas Nacional|data=2025}}',
    snippetEn:
      '{{Cite map|title=Regional Geographic Chart|author=Cartographic Institute|number=Scale 1:50,000|publisher=National Atlas|date=2025}}',
  },
  {
    id: 'citar-revista',
    category: 'citations',
    name: '{{Citar revista}}',
    syntax: '{{Citar revista|título=...|revista=...|autor=...|edição=...|data=...}}',
    descriptionPt: 'Formata citação bibliográfica de revistas culturais, semanais ou técnicas.',
    descriptionEn: 'Formats citation for cultural, weekly, or trade magazines.',
    snippetPt:
      '{{Citar revista|título=Reportagem de capa|revista=Revista Científica|autor=Autor|edição=n.º 42|data=2026}}',
    snippetEn:
      '{{Cite magazine|title=Feature article|magazine=Science Magazine|author=Author|issue=42|date=2026}}',
  },
  {
    id: 'citar-discurso',
    category: 'citations',
    name: '{{Citar discurso}}',
    syntax: '{{Citar discurso|título=...|autor=...|evento=...|local=...|data=...}}',
    descriptionPt: 'Formata referência de discursos públicos, palestras inaugurais e pronunciamentos.',
    descriptionEn: 'Formats citation for public speeches, lectures, and official addresses.',
    snippetPt:
      '{{Citar discurso|título=Pronunciamento inaugural|autor=Orador|evento=Assembleia Anual|local=Brasília|data=2025}}',
    snippetEn:
      '{{Cite speech|title=Inaugural address|author=Speaker|event=Annual Assembly|location=Geneva|date=2025}}',
  },
  {
    id: 'citar-entrevista',
    category: 'citations',
    name: '{{Citar entrevista}}',
    syntax: '{{Citar entrevista|título=...|entrevistado=...|entrevistador=...|veículo=...|data=...}}',
    descriptionPt: 'Formata citação de entrevistas concedidas a veículos jornalísticos ou acervos orais.',
    descriptionEn: 'Formats citation for published or archived interviews.',
    snippetPt:
      '{{Citar entrevista|título=Entrevista sobre pesquisa histórica|autor=Entrevistado|publicado=Acervo Oral|data=2025}}',
    snippetEn:
      '{{Cite interview|title=Interview on archival research|author=Interviewee|publisher=Oral History Archive|date=2025}}',
  },
  {
    id: 'citar-arquivo',
    category: 'citations',
    name: '{{Citar arquivo}}',
    syntax: '{{Citar arquivo|título=...|fundo=...|arquivo=...|código=...|data=...}}',
    descriptionPt: 'Formata referência de manuscritos, códices e documentos de arquivos históricos.',
    descriptionEn: 'Formats citation for archival manuscripts, fonds, and historical records.',
    snippetPt:
      '{{Citar arquivo|título=Carta manuscrita de 1889|publicado=Arquivo Nacional|número=Códice 14, fl. 32|data=1889}}',
    snippetEn:
      '{{Cite archive|title=Manuscript letter of 1889|publisher=National Archives|number=Box 14, fol. 32|date=1889}}',
  },
  {
    id: 'citar-podcast',
    category: 'citations',
    name: '{{Citar podcast}}',
    syntax: '{{Citar podcast|título=...|programa=...|autor=...|minuto=...|data=...}}',
    descriptionPt: 'Formata citação de episódios de áudio e podcasts com marcação de tempo.',
    descriptionEn: 'Formats citation for audio episodes and podcasts with timestamp.',
    snippetPt:
      '{{Citar podcast|título=Episódio sobre história da ciência|publicado=Podcast Acadêmico|autor=Apresentador|minuto=12:30|data=2026}}',
    snippetEn:
      '{{Cite podcast|title=Episode on history of science|publisher=Academic Podcast|author=Host|time=12:30|date=2026}}',
  },
  {
    id: 'citar-jogo',
    category: 'citations',
    name: '{{Citar jogo}}',
    syntax: '{{Citar jogo|título=...|desenvolvedor=...|plataforma=...|ano=...}}',
    descriptionPt: 'Formata citação primária de diálogos, créditos ou documentação de jogos.',
    descriptionEn: 'Formats primary citation for video game dialogue, credits, or manuals.',
    snippetPt:
      '{{Citar jogo|título=Título do Jogo|publicado=Estúdio Desenvolvedor|número=Versão 1.2|data=2025}}',
    snippetEn:
      '{{Cite video game|title=Game Title|publisher=Game Studio|number=Version 1.2|date=2025}}',
  },
  {
    id: 'sfn',
    category: 'citations',
    name: '{{Sfn}}',
    syntax: '{{Sfn|Sobrenome|Ano|p=42}}',
    descriptionPt: 'Citação abreviada no estilo autor-ano com indicação de página (nota curta).',
    descriptionEn: 'Shortened author-date footnote citation with page number.',
    snippetPt: '{{Sfn|Silva|2024|p=42}}',
    snippetEn: '{{Sfn|Smith|2024|p=42}}',
  },
  {
    id: 'citar-comunicado',
    category: 'citations',
    name: '{{Citar comunicado}}',
    syntax: '{{Citar comunicado|título=...|agência=...|data=...|url=...}}',
    descriptionPt: 'Formata referência bibliográfica de comunicado oficial à imprensa.',
    descriptionEn: 'Formats a bibliographic citation for an official press release.',
    snippetPt: '{{Citar comunicado|título=Nota oficial à imprensa|agência=Instituição|data=2026-12|url=https://exemplo.org}}',
    snippetEn: '{{Cite press release|title=Official press statement|publisher=Institution|date=2026-12|url=https://example.org}}',
  },
  {
    id: 'citar-relatorio',
    category: 'citations',
    name: '{{Citar relatório}}',
    syntax: '{{Citar relatório|título=...|autor=...|instituição=...|ano=...|url=...}}',
    descriptionPt: 'Formata referência para relatórios técnicos, institucionais ou governamentais.',
    descriptionEn: 'Formats a citation for technical, institutional, or government reports.',
    snippetPt: '{{Citar relatório|título=Relatório Anual de Indicadores|instituição=Instituto Técnico|ano=2026|url=https://exemplo.org}}',
    snippetEn: '{{Cite report|title=Annual Technical Report|publisher=Technical Institute|year=2026|url=https://example.org}}',
  },
  {
    id: 'citar-episodio',
    category: 'citations',
    name: '{{Citar episódio}}',
    syntax: '{{Citar episódio|título=...|série=...|temporada=...|número=...|data=...}}',
    descriptionPt: 'Formata referência para episódio específico de série televisiva ou programa.',
    descriptionEn: 'Formats a citation for a specific television or radio series episode.',
    snippetPt: '{{Citar episódio|título=Episódio Piloto|série=Série Documental|temporada=1|número=1|data=2025}}',
    snippetEn: '{{Cite episode|title=Pilot Episode|series=Documentary Series|season=1|number=1|date=2025}}',
  },
  {
    id: 'citar-encarte',
    category: 'citations',
    name: '{{Citar encarte}}',
    syntax: '{{Citar encarte|título=...|artista=...|gravadora=...|ano=...}}',
    descriptionPt: 'Formata referência extraída de encarte ou livreto de obra musical ou audiovisual.',
    descriptionEn: 'Formats a citation from album liner notes or audiovisual media booklets.',
    snippetPt: '{{Citar encarte|título=Notas da Edição Remasterizada|artista=Orquestra|gravadora=Selo Clássico|ano=2024}}',
    snippetEn: '{{Cite AV media notes|title=Remastered Edition Liner Notes|artist=Orchestra|publisher=Classic Label|year=2024}}',
  },
  {
    id: 'citar-lista',
    category: 'citations',
    name: '{{Citar lista}}',
    syntax: '{{Citar lista|título=...|autor=...|lista=...|data=...|url=...}}',
    descriptionPt: 'Formata referência de mensagem em lista de discussão técnica ou grupo de trabalho.',
    descriptionEn: 'Formats a citation for an archived mailing list or technical working-group post.',
    snippetPt: '{{Citar lista|título=Proposta de especificação|autor=Engenharia|lista=W3C Archive|data=2025|url=https://exemplo.org}}',
    snippetEn: '{{Cite mailing list|title=Specification proposal|author=Engineering|mailinglist=W3C Archive|date=2025|url=https://example.org}}',
  },
  {
    id: 'citar-software',
    category: 'citations',
    name: '{{Citar software}}',
    syntax: '{{Citar software|título=...|versão=...|desenvolvedor=...|ano=...|url=...}}',
    descriptionPt: 'Formata referência bibliográfica de programa de computador, biblioteca ou sistema.',
    descriptionEn: 'Formats a bibliographic citation for software applications, libraries, or releases.',
    snippetPt: '{{Citar software|título=Sistema Aberto|versão=4.2|desenvolvedor=Fundação Livre|ano=2026|url=https://exemplo.org}}',
    snippetEn: '{{Cite software|title=Open System|version=4.2|developer=Free Foundation|year=2026|url=https://example.org}}',
  },
  {
    id: 'citar-album',
    category: 'citations',
    name: '{{Citar álbum}}',
    syntax: '{{Citar álbum|título=...|artista=...|gravadora=...|ano=...}}',
    descriptionPt: 'Formata referência discográfica direta para álbum musical ou fonograma.',
    descriptionEn: 'Formats a discographic citation for a musical album or studio recording.',
    snippetPt: '{{Citar álbum|título=Obras Completas|artista=Conjunto Sinfônico|gravadora=Selo Nacional|ano=2024}}',
    snippetEn: '{{Cite album|title=Complete Works|artist=Symphonic Ensemble|publisher=National Label|year=2024}}',
  },
  {
    id: 'citar-patente',
    category: 'citations',
    name: '{{Citar patente}}',
    syntax: '{{Citar patente|título=...|inventor=...|número=...|país=...|ano=...}}',
    descriptionPt: 'Formata referência oficial de registro de patente tecnológica ou industrial.',
    descriptionEn: 'Formats an official patent citation with inventor, patent number, and country.',
    snippetPt: '{{Citar patente|título=Dispositivo Óptico|inventor=Pesquisador|número=BR1020250001|país=Brasil|ano=2025}}',
    snippetEn: '{{Cite patent|title=Optical Device|inventor=Researcher|number=US11000001|country=US|year=2025}}',
  },
  {
    id: 'citar-tribunal',
    category: 'citations',
    name: '{{Citar tribunal}}',
    syntax: '{{Citar tribunal|título=...|tribunal=...|processo=...|data=...|url=...}}',
    descriptionPt: 'Formata referência jurisprudencial de acórdão, sentença ou decisão judicial.',
    descriptionEn: 'Formats a legal citation for a court ruling, docket decision, or judicial opinion.',
    snippetPt: '{{Citar tribunal|título=Acórdão de Repercussão Geral|tribunal=Supremo Tribunal|processo=RE 123456|data=2025|url=https://exemplo.org}}',
    snippetEn: '{{Cite court|title=Landmark Appellate Ruling|court=Supreme Court|docket=No. 24-101|date=2025|url=https://example.org}}',
  },
  {
    id: 'citar-documento',
    category: 'citations',
    name: '{{Citar documento}}',
    syntax: '{{Citar documento|título=...|autor=...|acervo=...|data=...}}',
    descriptionPt: 'Formata referência de manuscrito histórico, ata oficial ou documento de arquivo.',
    descriptionEn: 'Formats a citation for a historical manuscript, official record, or primary document.',
    snippetPt: '{{Citar documento|título=Ata da Assembleia Inaugural|acervo=Arquivo Histórico|data=1889}}',
    snippetEn: '{{Cite document|title=Inaugural Assembly Minutes|archive=Historical Archive|date=1889}}',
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
  {
    id: 'citar-preprint',
    category: 'citations',
    name: '{{Citar preprint}}',
    syntax: '{{Citar preprint|título=...|autor=...|repositório=...|identificador=...|data=...}}',
    descriptionPt: 'Formata referência bibliográfica de manuscrito acadêmico em repositório preprint.',
    descriptionEn: 'Formats a citation for a scholarly manuscript deposited in a preprint server.',
    snippetPt:
      '{{Citar preprint|título=Estudo preliminar em modelagem computacional|autor=Autor|repositório=arXiv|identificador=2601.00001|data=2026}}',
    snippetEn:
      '{{Cite preprint|title=Preliminary computational modeling study|author=Author|repository=arXiv|id=2601.00001|date=2026}}',
  },
  {
    id: 'citar-post',
    category: 'citations',
    name: '{{Citar publicação}}',
    syntax: '{{Citar publicação|título=...|autor=...|plataforma=...|url=...|data=...}}',
    descriptionPt: 'Formata referência de comunicado oficial publicado em portal institucional ou rede.',
    descriptionEn: 'Formats a verified institutional announcement or primary web post citation.',
    snippetPt:
      '{{Citar publicação|título=Nota oficial de esclarecimento|autor=Instituição Oficial|plataforma=Portal Institucional|url=https://exemplo.org/nota|data=2026}}',
    snippetEn:
      '{{Cite web post|title=Official institutional statement|author=Official Body|platform=Institutional Portal|url=https://example.org/post|date=2026}}',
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
  {
    id: 'semi-protegida',
    category: 'admin',
    name: '{{Semi-protegida}}',
    syntax: '{{Semi-protegida|motivo=...}}',
    descriptionPt: 'Sinaliza proteção parcial contra edições de contas recentes ou não confirmadas.',
    descriptionEn: 'Indicates semi-protection restricting unverified or new accounts.',
    snippetPt:
      '{{Semi-protegida|motivo=Prevenção de alterações em série por contas recentes}}',
    snippetEn:
      '{{Semi-protected|reason=Preventing recurring vandalism from newly registered accounts}}',
  },
  {
    id: 'protecao-criacao',
    category: 'admin',
    name: '{{Proteção contra criação}}',
    syntax: '{{Proteção contra criação|motivo=...}}',
    descriptionPt: 'Impede recriação de título eliminado repetidamente (salting).',
    descriptionEn: 'Prevents recreation of a repeatedly deleted page title (salted).',
    snippetPt:
      '{{Proteção contra criação|motivo=Título bloqueado após sucessivas eliminações administrativas}}',
    snippetEn:
      '{{Salted|reason=Title protected against recreation following repeated deletions}}',
  },
  {
    id: 'checkuser',
    category: 'admin',
    name: '{{CheckUser}}',
    syntax: '{{CheckUser|conta=...|resultado=...|verificador=...}}',
    descriptionPt: 'Registra parecer técnico de verificação de dispositivo e vínculo de contas.',
    descriptionEn: 'Records technical device and multi-account CheckUser conclusion.',
    snippetPt:
      '{{CheckUser|conta=Nome da conta|resultado=Sem vínculo confirmado / Conforme|verificador=Administração}}',
    snippetEn:
      '{{CheckUser|account=Account name|result=No technical match / Cleared|checker=Administration}}',
  },
  {
    id: 'spam',
    category: 'admin',
    name: '{{Aviso-spam}}',
    syntax: '{{Aviso-spam|página=...|nível=...}}',
    descriptionPt: 'Notificação formal contra inserção de links promocionais ou publicidade.',
    descriptionEn: 'Formal warning against promotional links or commercial spam.',
    snippetPt:
      '{{Aviso-spam|página=Artigo editado|nível=Primeiro aviso formal}}',
    snippetEn:
      '{{Uw-spam|page=Edited article|level=First formal warning}}',
  },
  {
    id: 'guerra-edicoes',
    category: 'admin',
    name: '{{Guerra de edições}}',
    syntax: '{{Guerra de edições|página=...|regra=3RR}}',
    descriptionPt: 'Advertência administrativa sobre reversões sucessivas sem consenso.',
    descriptionEn: 'Administrative warning against edit warring and repeated reverts (3RR).',
    snippetPt:
      '{{Guerra de edições|página=Artigo em disputa|regra=Regra das Três Reversões (3RR)}}',
    snippetEn:
      '{{Edit war|page=Disputed article|rule=Three-revert rule (3RR)}}',
  },
  {
    id: 'boas-vindas',
    category: 'admin',
    name: '{{Boas-vindas}}',
    syntax: '{{Boas-vindas|usuário=...}}',
    descriptionPt: 'Saudação institucional de boas-vindas para página de discussão de novos editores.',
    descriptionEn: 'Official welcome notice for newly registered editors talk pages.',
    snippetPt:
      '{{Boas-vindas|usuário=Nome do editor}}',
    snippetEn:
      '{{Welcome|user=Editor name}}',
  },
  {
    id: 'aviso-remocao',
    category: 'admin',
    name: '{{Aviso de remoção}}',
    syntax: '{{Aviso de remoção|página=...}}',
    descriptionPt: 'Alerta contra apagamento ou remoção injustificada de conteúdo enciclopédico.',
    descriptionEn: 'Warning against unexplained blanking or removal of encyclopedic content.',
    snippetPt:
      '{{Aviso de remoção|página=Artigo afetado}}',
    snippetEn:
      '{{Uw-delete|page=Affected article}}',
  },
  {
    id: 'renomear',
    category: 'admin',
    name: '{{Renomear}}',
    syntax: '{{Renomear|novo=...|motivo=...}}',
    descriptionPt: 'Solicitação formal de movimentação ou renomeação do título do verbete.',
    descriptionEn: 'Formal request to rename or move the article title.',
    snippetPt:
      '{{Renomear|novo=Título proposto|motivo=Adequação à grafia oficial ou nomenclatura consolidada}}',
    snippetEn:
      '{{Requested move|new=Proposed title|reason=Alignment with authoritative naming convention}}',
  },
  {
    id: 'restaurar',
    category: 'admin',
    name: '{{Restaurar}}',
    syntax: '{{Restaurar|página=...|motivo=...}}',
    descriptionPt: 'Registro de pedido administrativo de revisão ou restauro de página eliminada.',
    descriptionEn: 'Administrative review request for restoration of a deleted page.',
    snippetPt:
      '{{Restaurar|página=Título eliminado|motivo=Apresentação de novas fontes independentes}}',
    snippetEn:
      '{{Undelete|page=Deleted title|reason=New independent reliable sources available}}',
  },
  {
    id: 'cargo-administrativo',
    category: 'admin',
    name: '{{Cargo administrativo}}',
    syntax: '{{Cargo administrativo|cargo=Administrador|usuário=...}}',
    descriptionPt: 'Credencial oficial exibida em páginas de usuário da equipe administrativa.',
    descriptionEn: 'Official staff credential box for Administrator or Bureaucrat user pages.',
    snippetPt:
      '{{Cargo administrativo|cargo=Administrador|usuário=Nome do gestor|atribuição=Moderação editorial, proteção e auditoria}}',
    snippetEn:
      '{{Admin role|role=Administrator|user=Staff member|scope=Editorial moderation, protection, and auditing}}',
  },
  {
    id: 'filtro-edicoes',
    category: 'admin',
    name: '{{Filtro de edições}}',
    syntax: '{{Filtro de edições|regra=...|ação=...}}',
    descriptionPt: 'Documenta bloqueio preventivo acionado por filtro automático de segurança.',
    descriptionEn: 'Documents an automated AbuseFilter or anti-tracker policy trigger.',
    snippetPt:
      '{{Filtro de edições|regra=Política anti-rastreadores / Domínio restrito|ação=Edição impedida automaticamente}}',
    snippetEn:
      '{{AbuseFilter|rule=Anti-tracker / Restricted domain policy|action=Edit automatically blocked}}',
  },
  {
    id: 'suspensao',
    category: 'admin',
    name: '{{Suspensão}}',
    syntax: '{{Suspensão|usuário=...|escopo=...|prazo=...}}',
    descriptionPt: 'Deliberação formal de restrição temática ou banimento por decisão administrativa.',
    descriptionEn: 'Formal topic restriction or community/administrative ban record.',
    snippetPt:
      '{{Suspensão|usuário=Nome do editor|escopo=Restrição temática / Edição direta|prazo=Indeterminado}}',
    snippetEn:
      '{{Topic ban|user=Editor name|scope=Topic restriction / Direct editing|term=Indefinite}}',
  },
  {
    id: 'desprotegida',
    category: 'admin',
    name: '{{Desprotegida}}',
    syntax: '{{Desprotegida|motivo=...}}',
    descriptionPt: 'Registra a retirada ou expiração de proteção administrativa anterior.',
    descriptionEn: 'Records the removal or expiration of prior page protection.',
    snippetPt:
      '{{Desprotegida|motivo=Estabilização do conteúdo e consenso alcançado}}',
    snippetEn:
      '{{Unprotected|reason=Content stabilized and editorial consensus reached}}',
  },
  {
    id: 'indefinido',
    category: 'admin',
    name: '{{Bloqueio indefinido}}',
    syntax: '{{Bloqueio indefinido|usuário=...|motivo=...}}',
    descriptionPt: 'Notificação formal de bloqueio permanente / por tempo indeterminado de conta.',
    descriptionEn: 'Formal notice of an indefinite / permanent account block.',
    snippetPt:
      '{{Bloqueio indefinido|usuário=Nome da conta|motivo=Abuso reiterado ou conta exclusivamente destinada a vandalismo}}',
    snippetEn:
      '{{Indef|user=Account name|reason=Persistent abuse or vandalism-only account}}',
  },
  {
    id: 'revisao-bloqueio',
    category: 'admin',
    name: '{{Revisão de bloqueio}}',
    syntax: '{{Revisão de bloqueio|status=...|motivo=...}}',
    descriptionPt: 'Registra pedido de desbloqueio e respectivo parecer administrativo.',
    descriptionEn: 'Records an unblock appeal and formal administrative decision.',
    snippetPt:
      '{{Revisão de bloqueio|status=Em análise administrativa|motivo=Solicitação protocolada pelo usuário}}',
    snippetEn:
      '{{Unblock|status=Under administrative review|reason=Appeal submitted by editor}}',
  },
  {
    id: 'pagina-usuario-impropria',
    category: 'admin',
    name: '{{Página de usuário imprópria}}',
    syntax: '{{Página de usuário imprópria|motivo=...}}',
    descriptionPt: 'Sinaliza uso indevido de página pessoal como vitrine comercial ou hospedagem.',
    descriptionEn: 'Flags inappropriate use of a user page as promotion or webhost.',
    snippetPt:
      '{{Página de usuário imprópria|motivo=Conteúdo promocional incompatível com espaço de colaborador}}',
    snippetEn:
      '{{Uw-up|reason=Promotional content outside encyclopedic contributor scope}}',
  },
  {
    id: 'conta-comprometida',
    category: 'admin',
    name: '{{Conta comprometida}}',
    syntax: '{{Conta comprometida|usuário=...|medida=...}}',
    descriptionPt: 'Aviso de bloqueio preventivo por suspeita de acesso não autorizado à conta.',
    descriptionEn: 'Preventive security lock notice due to suspected account compromise.',
    snippetPt:
      '{{Conta comprometida|usuário=Nome da conta|medida=Acesso suspenso preventivamente até verificação do titular}}',
    snippetEn:
      '{{Compromised account|user=Account name|measure=Locked preventively pending owner verification}}',
  },
  {
    id: 'renomeacao-conta',
    category: 'admin',
    name: '{{Renomeação de conta}}',
    syntax: '{{Renomeação de conta|antigo=...|novo=...}}',
    descriptionPt: 'Registro oficial de alteração administrativa de nome de utilizador.',
    descriptionEn: 'Official record of administrative account rename / usurpation.',
    snippetPt:
      '{{Renomeação de conta|antigo=Nome anterior|novo=Nome atual}}',
    snippetEn:
      '{{Renamed user|old=Previous name|new=Current name}}',
  },
  {
    id: 'eliminado',
    category: 'admin',
    name: '{{Eliminado}}',
    syntax: '{{Eliminado|página=...|regra=...|motivo=...}}',
    descriptionPt: 'Registro informativo de página eliminada por decisão da administração.',
    descriptionEn: 'Administrative log notice documenting page deletion.',
    snippetPt:
      '{{Eliminado|página=Título removido|regra=ER / Consenso|motivo=Sem cumprimento dos critérios editoriais}}',
    snippetEn:
      '{{Deleted|page=Removed title|rule=Speedy / Consensus|reason=Did not meet inclusion standards}}',
  },
  {
    id: 'fusao-realizada',
    category: 'admin',
    name: '{{Fusão realizada}}',
    syntax: '{{Fusão realizada|origem=...|destino=...}}',
    descriptionPt: 'Documenta a conclusão administrativa de fusão de conteúdos ou históricos.',
    descriptionEn: 'Documents completed administrative merge of articles or edit histories.',
    snippetPt:
      '{{Fusão realizada|origem=Artigo incorporado|destino=Artigo principal}}',
    snippetEn:
      '{{Merged|from=Source article|to=Target article}}',
  },
  {
    id: 'supervisao',
    category: 'admin',
    name: '{{Supervisão}}',
    syntax: '{{Supervisão|revisão=...|motivo=...}}',
    descriptionPt: 'Registra supressão administrativa de revisão por sigilo, privacidade ou risco.',
    descriptionEn: 'Records administrative oversight suppression of a revision for privacy or safety.',
    snippetPt:
      '{{Supervisão|revisão=Revisão específica|motivo=Remoção de dado sensível ou exposição privada}}',
    snippetEn:
      '{{Oversight|revision=Specific revision|reason=Removal of private or sensitive exposure}}',
  },
  {
    id: 'aviso-assinatura',
    category: 'admin',
    name: '{{Aviso de assinatura}}',
    syntax: '{{Aviso de assinatura|autor=...|data=...}}',
    descriptionPt: 'Atribui autoria a comentário não assinado em discussão ou orienta assinatura.',
    descriptionEn: 'Attributes an unsigned talk-page comment or reminds editor to sign.',
    snippetPt:
      '{{Aviso de assinatura|autor=Editor participante|data={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
    snippetEn:
      '{{Unsigned|author=Participating editor|date={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
  },
  {
    id: 'politica-oficial',
    category: 'admin',
    name: '{{Política oficial}}',
    syntax: '{{Política oficial|escopo=...}}',
    descriptionPt: 'Selo oficial que identifica páginas normativas e políticas do MinimoWiki.',
    descriptionEn: 'Official banner identifying formal site-wide MinimoWiki policies.',
    snippetPt:
      '{{Política oficial|escopo=Norma obrigatória aprovada pela administração e comunidade}}',
    snippetEn:
      '{{Policy|scope=Mandatory policy documented for all contributors}}',
  },
  {
    id: 'recomendacao',
    category: 'admin',
    name: '{{Recomendação}}',
    syntax: '{{Recomendação|escopo=...}}',
    descriptionPt: 'Selo para páginas de diretrizes, recomendações de estilo e boas práticas.',
    descriptionEn: 'Official banner marking style guidelines and editorial best practices.',
    snippetPt:
      '{{Recomendação|escopo=Diretriz editorial recomendada para padronização dos artigos}}',
    snippetEn:
      '{{Guideline|scope=Editorial guideline recommended for article consistency}}',
  },
  {
    id: 'bot-bloqueado',
    category: 'admin',
    name: '{{Bot suspenso}}',
    syntax: '{{Bot suspenso|bot=...|motivo=...}}',
    descriptionPt: 'Aviso administrativo de suspensão preventiva de execução de bot.',
    descriptionEn: 'Administrative notice suspending an automated bot from running edits.',
    snippetPt:
      '{{Bot suspenso|bot=NomeDoBot|motivo=Edições automatizadas anômalas em revisão técnica}}',
    snippetEn:
      '{{Bot blocked|bot=BotName|reason=Anomalous automated edits under technical review}}',
  },
  {
    id: 'protecao-cascata',
    category: 'admin',
    name: '{{Proteção em cascata}}',
    syntax: '{{Proteção em cascata|motivo=...}}',
    descriptionPt: 'Proteção estendida automaticamente a páginas e predefinições transcluídas aqui.',
    descriptionEn: 'Cascading protection extending restrictions to all transcluded subpages.',
    snippetPt:
      '{{Proteção em cascata|motivo=Página principal ou módulo crítico protegido contra alterações em cadeia}}',
    snippetEn:
      '{{Cascading protection|reason=High-visibility page or critical module under cascading protection}}',
  },
  {
    id: 'protecao-movimento',
    category: 'admin',
    name: '{{Proteção de movimento}}',
    syntax: '{{Proteção de movimento|motivo=...}}',
    descriptionPt: 'Impede renomeação ou movimentação do título por contas não administrativas.',
    descriptionEn: 'Restricts page title moves/renames to administrators only.',
    snippetPt:
      '{{Proteção de movimento|motivo=Título consolidado protegido contra movimentações indevidas}}',
    snippetEn:
      '{{Move protection|reason=Established title protected against unauthorized page moves}}',
  },
  {
    id: 'protecao-estendida',
    category: 'admin',
    name: '{{Proteção estendida}}',
    syntax: '{{Proteção estendida|motivo=...}}',
    descriptionPt: 'Restringe edições a colaboradores experientes e confirmados após disputas.',
    descriptionEn: 'Extended confirmed protection allowing edits only by established users.',
    snippetPt:
      '{{Proteção estendida|motivo=Tema sensível restrito a editores experientes e confirmados}}',
    snippetEn:
      '{{Extended confirmed|reason=Sensitive topic restricted to established confirmed contributors}}',
  },
  {
    id: 'aviso-coi',
    category: 'admin',
    name: '{{Aviso COI}}',
    syntax: '{{Aviso COI|página=...|motivo=...}}',
    descriptionPt: 'Notificação administrativa de edição com possível conflito de interesse não declarado.',
    descriptionEn: 'Administrative talk-page notice regarding undisclosed conflict of interest editing.',
    snippetPt:
      '{{Aviso COI|página=Artigo editado|motivo=Indícios de vínculo institucional ou pessoal com o verbete}}',
    snippetEn:
      '{{Uw-coi|page=Edited article|reason=Apparent close personal or institutional affiliation}}',
  },
  {
    id: 'aviso-vda',
    category: 'admin',
    name: '{{Aviso VDA}}',
    syntax: '{{Aviso VDA|página=...|fonte=...}}',
    descriptionPt: 'Notificação formal enviada ao editor contra inserção de texto protegido por copyright.',
    descriptionEn: 'Formal editor warning against pasting copyrighted material without license.',
    snippetPt:
      '{{Aviso VDA|página=Artigo afetado|fonte=Publicação externa protegida}}',
    snippetEn:
      '{{Uw-copyright|page=Affected article|source=External copyrighted work}}',
  },
  {
    id: 'bpv',
    category: 'admin',
    name: '{{BPV}}',
    syntax: '{{BPV|motivo=...}}',
    descriptionPt: 'Regra estrita de Biografia de Pessoa Viva exigindo fontes confiáveis imediatas.',
    descriptionEn: 'Strict Biographies of Living Persons (BLP) policy enforcement banner.',
    snippetPt:
      '{{BPV|motivo=Afirmações sobre pessoa viva devem possuir fontes independentes verificáveis; trechos sem fonte estão sujeitos à remoção imediata}}',
    snippetEn:
      '{{BLP|reason=Content about living persons requires verifiable independent sources; unsourced claims may be removed immediately}}',
  },
  {
    id: 'edicao-remunerada',
    category: 'admin',
    name: '{{Edição remunerada}}',
    syntax: '{{Edição remunerada|usuário=...|contratante=...}}',
    descriptionPt: 'Declaração obrigatória de transparência para contribuições vinculadas ou remuneradas.',
    descriptionEn: 'Mandatory transparency disclosure for connected or compensated editing.',
    snippetPt:
      '{{Edição remunerada|usuário=Nome da conta|contratante=Entidade declarada}}',
    snippetEn:
      '{{Paid|user=Account name|employer=Declared organization}}',
  },
  {
    id: 'historico-dividido',
    category: 'admin',
    name: '{{Histórico dividido}}',
    syntax: '{{Histórico dividido|origem=...|destino=...}}',
    descriptionPt: 'Registro de atribuição de autoria ao copiar ou desmembrar histórico entre artigos.',
    descriptionEn: 'Edit-history attribution log when content is copied or split across pages.',
    snippetPt:
      '{{Histórico dividido|origem=Artigo de origem|destino=Artigo derivado}}',
    snippetEn:
      '{{Copied|from=Source article|to=Target article}}',
  },
  {
    id: 'conta-proposito-unico',
    category: 'admin',
    name: '{{Conta de propósito único}}',
    syntax: '{{Conta de propósito único|usuário=...|tema=...}}',
    descriptionPt: 'Sinalização administrativa em discussões para conta focada exclusivamente em um tema.',
    descriptionEn: 'Discussion note identifying a Single-Purpose Account (SPA).',
    snippetPt:
      '{{Conta de propósito único|usuário=Nome da conta|tema=Atuação concentrada em único tópico}}',
    snippetEn:
      '{{SPA|user=Account name|topic=Edits concentrated on a single topic}}',
  },
  {
    id: 'mediacao',
    category: 'admin',
    name: '{{Mediação}}',
    syntax: '{{Mediação|mediador=...|status=...}}',
    descriptionPt: 'Selo de disputa editorial sob mediação formal da comunidade ou administração.',
    descriptionEn: 'Banner marking an editorial dispute under formal mediation.',
    snippetPt:
      '{{Mediação|mediador=Administração|status=Aberta para consenso fundamentado}}',
    snippetEn:
      '{{Mediation|mediator=Administration|status=Open for grounded consensus building}}',
  },
  {
    id: 'ensaio',
    category: 'admin',
    name: '{{Ensaio}}',
    syntax: '{{Ensaio|autor=...}}',
    descriptionPt: 'Esclarece que a página expressa opinião ou ensaio editorial, não sendo política oficial.',
    descriptionEn: 'Clarifies a page is an editorial essay rather than official Wiki policy.',
    snippetPt:
      '{{Ensaio|autor=Comunidade editorial}}',
    snippetEn:
      '{{Essay|author=Editorial community}}',
  },
  {
    id: 'proposta',
    category: 'admin',
    name: '{{Proposta}}',
    syntax: '{{Proposta|discussão=...|status=...}}',
    descriptionPt: 'Identifica proposta de nova regra, extensão ou política em consulta comunitária.',
    descriptionEn: 'Marks a proposed policy or guideline under community consultation (RFC).',
    snippetPt:
      '{{Proposta|discussão=Consulta comunitária aberta|status=Em deliberação}}',
    snippetEn:
      '{{Proposal|discussion=Open community RFC|status=Under review}}',
  },
  {
    id: 'predefinicao-protegida',
    category: 'admin',
    name: '{{Predefinição protegida}}',
    syntax: '{{Predefinição protegida|uso=Alto risco / Transclusão ampla}}',
    descriptionPt: 'Alerta administrativo em predefinições amplamente usadas que exigem cautela ao editar.',
    descriptionEn: 'High-use warning banner on critical widely transcluded template pages.',
    snippetPt:
      '{{Predefinição protegida|uso=Transcluída em múltiplos verbetes; teste alterações antes de publicar}}',
    snippetEn:
      '{{High-use|usage=Widely transcluded across articles; test edits carefully before publishing}}',
  },
  {
    id: 'solicitacao-administrativa',
    category: 'admin',
    name: '{{Solicitação administrativa}}',
    syntax: '{{Solicitação administrativa|tipo=...|status=Pendente|motivo=...}}',
    descriptionPt: 'Pedido formal protocolado em página protegida ou discussão aguardando administrador.',
    descriptionEn: 'Formal edit/review request queued for administrator action.',
    snippetPt:
      '{{Solicitação administrativa|tipo=Edição em página protegida|status=Pendente|motivo=Atualização com fontes verificadas}}',
    snippetEn:
      '{{Admin help|type=Edit protected request|status=Pending|reason=Update supported by verified citations}}',
  },
  {
    id: 'bloqueio-parcial',
    category: 'admin',
    name: '{{Bloqueio parcial}}',
    syntax: '{{Bloqueio parcial|página=...|duração=...|motivo=...}}',
    descriptionPt: 'Notificação de bloqueio parcial restringindo edições apenas em páginas ou espaços específicos.',
    descriptionEn: 'Notice of partial block restricting editing on specific pages or namespaces only.',
    snippetPt:
      '{{Bloqueio parcial|página=[[Artigo específico]]|duração=14 dias|motivo=Restrição localizada por disputa editorial}}',
    snippetEn:
      '{{Partial block|page=[[Specific article]]|duration=14 days|reason=Scoped restriction due to edit dispute}}',
  },
  {
    id: 'bloqueio-ip',
    category: 'admin',
    name: '{{Bloqueio de IP}}',
    syntax: '{{Bloqueio de IP|duração=...|motivo=...}}',
    descriptionPt: 'Aviso administrativo aplicado a endereço IP anônimo ou compartilhado após vandalismo.',
    descriptionEn: 'Administrative notice applied to an anonymous or shared IP address.',
    snippetPt:
      '{{Bloqueio de IP|duração=48 horas|motivo=Edições disruptivas recorrentes a partir deste endereço}}',
    snippetEn:
      '{{Anonblock|duration=48 hours|reason=Repeated disruptive edits from this IP address}}',
  },
  {
    id: 'protecao-temporaria',
    category: 'admin',
    name: '{{Proteção temporária}}',
    syntax: '{{Proteção temporária|expira=...|motivo=...}}',
    descriptionPt: 'Indica restrição provisória de edição com data de expiração definida.',
    descriptionEn: 'Indicates temporary edit protection with an explicit expiration window.',
    snippetPt:
      '{{Proteção temporária|expira=7 dias|motivo=Estabilização temporária durante evento de alta visibilidade}}',
    snippetEn:
      '{{Pp-temp|expires=7 days|reason=Temporary stabilization during high-visibility event}}',
  },
  {
    id: 'protecao-vandalismo',
    category: 'admin',
    name: '{{Protegida contra vandalismo}}',
    syntax: '{{Protegida contra vandalismo|nível=...|motivo=...}}',
    descriptionPt: 'Sinaliza proteção aplicada especificamente por recorrência de vandalismo.',
    descriptionEn: 'Indicates edit protection applied specifically due to persistent vandalism.',
    snippetPt:
      '{{Protegida contra vandalismo|nível=autoconfirmados|motivo=Vandalismo persistente detectado no histórico}}',
    snippetEn:
      '{{Pp-vandalism|level=autoconfirmed|reason=Persistent vandalism recorded in page history}}',
  },
  {
    id: 'protecao-bpv',
    category: 'admin',
    name: '{{Protegida BPV}}',
    syntax: '{{Protegida BPV|motivo=...}}',
    descriptionPt: 'Proteção reforçada em biografia de pessoa viva para evitar inserções difamatórias.',
    descriptionEn: 'Protection applied to a biography of a living person to prevent unsourced claims.',
    snippetPt:
      '{{Protegida BPV|motivo=Prevenção de conteúdo não referenciado em biografia de pessoa viva}}',
    snippetEn:
      '{{Pp-blp|reason=Preventing unsourced or defamatory edits on a living person biography}}',
  },
  {
    id: 'aviso-3rr',
    category: 'admin',
    name: '{{Aviso-R3R}}',
    syntax: '{{Aviso-R3R|artigo=...|regra=3 reversões}}',
    descriptionPt: 'Advertência formal sobre violação da regra das três reversões em 24 horas.',
    descriptionEn: 'Formal warning regarding violation of the three-revert rule (3RR).',
    snippetPt:
      '{{Aviso-R3R|artigo=[[Página]]|motivo=Múltiplas reversões consecutivas sem consenso na discussão}}',
    snippetEn:
      '{{Uw-3rr|article=[[Page]]|reason=Repeated consecutive reverts without talk-page consensus}}',
  },
  {
    id: 'aviso-ataque',
    category: 'admin',
    name: '{{Aviso-ataque pessoal}}',
    syntax: '{{Aviso-ataque pessoal|motivo=...}}',
    descriptionPt: 'Advertência administrativa contra ataques pessoais, ofensas ou quebra de civilidade.',
    descriptionEn: 'Administrative warning against personal attacks or incivility.',
    snippetPt:
      '{{Aviso-ataque pessoal|motivo=Comente sobre o conteúdo editorial, nunca sobre os editores}}',
    snippetEn:
      '{{Uw-npa|reason=Comment on article content, never on contributors}}',
  },
  {
    id: 'aviso-bpv',
    category: 'admin',
    name: '{{Aviso-BPV}}',
    syntax: '{{Aviso-BPV|artigo=...}}',
    descriptionPt: 'Notificação ao editor sobre inserção de informações sem fontes em BPV.',
    descriptionEn: 'Notice to a contributor regarding unsourced additions to a living person biography.',
    snippetPt:
      '{{Aviso-BPV|artigo=[[Biografia]]}}',
    snippetEn:
      '{{Uw-biog|article=[[Biography]]}}',
  },
  {
    id: 'aviso-propaganda',
    category: 'admin',
    name: '{{Aviso-propaganda}}',
    syntax: '{{Aviso-propaganda|artigo=...}}',
    descriptionPt: 'Notificação por inserção de texto publicitário, promocional ou comercial.',
    descriptionEn: 'Warning regarding promotional, advertising, or marketing edits.',
    snippetPt:
      '{{Aviso-propaganda|artigo=[[Artigo]]}}',
    snippetEn:
      '{{Uw-advert|article=[[Article]]}}',
  },
  {
    id: 'aviso-testes',
    category: 'admin',
    name: '{{Aviso-testes}}',
    syntax: '{{Aviso-testes|artigo=...}}',
    descriptionPt: 'Orientação amigável para novos usuários após edições de teste em artigos.',
    descriptionEn: 'Friendly guidance for newcomers who made test edits in articles.',
    snippetPt:
      '{{Aviso-testes|artigo=[[Artigo]]}}',
    snippetEn:
      '{{Uw-test|article=[[Article]]}}',
  },
  {
    id: 'mantido',
    category: 'admin',
    name: '{{Mantido}}',
    syntax: '{{Mantido|data=...|resultado=Manter|discussão=...}}',
    descriptionPt: 'Registra na página de discussão o encerramento favorável mantendo o artigo.',
    descriptionEn: 'Talk-page banner recording a deletion discussion closed as Keep.',
    snippetPt:
      '{{Mantido|data=2026-12|resultado=Manter por consenso|discussão=WP:EC/Artigo}}',
    snippetEn:
      '{{Kept|date=2026-12|result=Keep by consensus|discussion=AfD/Article}}',
  },
  {
    id: 'pagina-historica',
    category: 'admin',
    name: '{{Página histórica}}',
    syntax: '{{Página histórica|motivo=...}}',
    descriptionPt: 'Identifica política, ensaio ou processo antigo preservado apenas para consulta histórica.',
    descriptionEn: 'Marks an inactive guideline, project page, or debate kept for historical reference.',
    snippetPt:
      '{{Página histórica|motivo=Norma substituída por deliberação comunitária mais recente}}',
    snippetEn:
      '{{Historical|reason=Superseded by a newer community consensus}}',
  },
  {
    id: 'arquivo-discussao',
    category: 'admin',
    name: '{{Arquivo de discussão}}',
    syntax: '{{Arquivo de discussão|índice=Arquivo 1|período=...}}',
    descriptionPt: 'Cabeçalho de preservação para subpáginas arquivadas de discussão ou pedidos.',
    descriptionEn: 'Header banner for archived talk pages and resolved administrative threads.',
    snippetPt:
      '{{Arquivo de discussão|índice=Arquivo 1|período=2025–2026}}',
    snippetEn:
      '{{Talk archive|index=Archive 1|period=2025–2026}}',
  },
  {
    id: 'spi',
    category: 'admin',
    name: '{{SPI}}',
    syntax: '{{SPI|caso=...|status=Em análise}}',
    descriptionPt: 'Marca investigação aberta sobre suspeita de uso múltiplo abusivo de contas.',
    descriptionEn: 'Flags an active Sockpuppet Investigation case for administrative review.',
    snippetPt:
      '{{SPI|caso=Caso Administrativo #01|status=Em verificação técnica}}',
    snippetEn:
      '{{Sockpuppet investigation|case=Admin Case #01|status=Under technical review}}',
  },
  {
    id: 'desbloqueado',
    category: 'admin',
    name: '{{Desbloqueado}}',
    syntax: '{{Desbloqueado|administrador=...|motivo=...}}',
    descriptionPt: 'Registro administrativo confirmando o levantamento do bloqueio após revisão.',
    descriptionEn: 'Administrative record confirming a block was lifted upon review.',
    snippetPt:
      '{{Desbloqueado|administrador=Administração|motivo=Recurso aceito mediante compromisso de cumprimento das normas}}',
    snippetEn:
      '{{Unblocked|admin=Administration|reason=Appeal accepted upon commitment to editorial policies}}',
  },
  {
    id: 'bot-aprovado',
    category: 'admin',
    name: '{{Bot aprovado}}',
    syntax: '{{Bot aprovado|operador=...|tarefa=...}}',
    descriptionPt: 'Certificação administrativa indicando aprovação formal da conta automatizada.',
    descriptionEn: 'Administrative certification confirming formal approval for a bot account.',
    snippetPt:
      '{{Bot aprovado|operador=Administração|tarefa=Verificação periódica de referências e links}}',
    snippetEn:
      '{{Bot approved|operator=Administration|task=Scheduled citation and link auditing}}',
  },
  {
    id: 'burocrata',
    category: 'admin',
    name: '{{Burocrata}}',
    syntax: '{{Burocrata|usuário=...}}',
    descriptionPt: 'Identificação de estatuto de burocrata responsável por permissões e renomeações.',
    descriptionEn: 'Identifies bureaucrat privileges for user-rights management and renames.',
    snippetPt:
      '{{Burocrata|usuário=Coordenação Editorial}}',
    snippetEn:
      '{{Bureaucrat|user=Editorial Coordination}}',
  },
  {
    id: 'er-vazio',
    category: 'admin',
    name: '{{Sem conteúdo}}',
    syntax: '{{Sem conteúdo|código=ER-A1}}',
    descriptionPt: 'Marcação de eliminação rápida específica para páginas vazias ou sem contexto mínimo.',
    descriptionEn: 'Speedy deletion notice specifically for empty or contextless new pages.',
    snippetPt:
      '{{Sem conteúdo|código=ER-A1}}',
    snippetEn:
      '{{Db-empty|code=CSD-A1}}',
  },
  {
    id: 'er-spam',
    category: 'admin',
    name: '{{ER-spam}}',
    syntax: '{{ER-spam|código=ER-G11}}',
    descriptionPt: 'Marcação de eliminação rápida para páginas exclusivamente promocionais ou publicitárias.',
    descriptionEn: 'Speedy deletion notice for unambiguous advertising or promotional pages.',
    snippetPt: '{{ER-spam|código=ER-G11}}',
    snippetEn: '{{Db-spam|code=CSD-G11}}',
  },
  {
    id: 'er-teste',
    category: 'admin',
    name: '{{ER-teste}}',
    syntax: '{{ER-teste|código=ER-G2}}',
    descriptionPt: 'Marcação de eliminação rápida para páginas criadas apenas para testes de edição.',
    descriptionEn: 'Speedy deletion notice for test pages outside sandboxes.',
    snippetPt: '{{ER-teste|código=ER-G2}}',
    snippetEn: '{{Db-test|code=CSD-G2}}',
  },
  {
    id: 'er-vandalismo',
    category: 'admin',
    name: '{{ER-vandalismo}}',
    syntax: '{{ER-vandalismo|código=ER-G3}}',
    descriptionPt: 'Marcação de eliminação rápida para vandalismo evidente ou embuste deliberado.',
    descriptionEn: 'Speedy deletion notice for pure vandalism or blatant hoaxes.',
    snippetPt: '{{ER-vandalismo|código=ER-G3}}',
    snippetEn: '{{Db-vandalism|code=CSD-G3}}',
  },
  {
    id: 'er-autor',
    category: 'admin',
    name: '{{ER-autor}}',
    syntax: '{{ER-autor|código=ER-G7|autor=...}}',
    descriptionPt: 'Marcação de eliminação rápida solicitada formalmente pelo único autor da página.',
    descriptionEn: 'Speedy deletion requested in good faith by the page’s sole contributor.',
    snippetPt: '{{ER-autor|código=ER-G7|autor=Autor original}}',
    snippetEn: '{{Db-author|code=CSD-G7|author=Original author}}',
  },
  {
    id: 'er-recriacao',
    category: 'admin',
    name: '{{ER-recriação}}',
    syntax: '{{ER-recriação|código=ER-G4|discussão=...}}',
    descriptionPt: 'Marcação de eliminação rápida para recriação indevida de conteúdo já eliminado por consenso.',
    descriptionEn: 'Speedy deletion for reposting material previously deleted by community consensus.',
    snippetPt: '{{ER-recriação|código=ER-G4|discussão=WP:EC/Artigo}}',
    snippetEn: '{{Db-repost|code=CSD-G4|discussion=AfD/Article}}',
  },
  {
    id: 'er-redir',
    category: 'admin',
    name: '{{ER-redir}}',
    syntax: '{{ER-redir|código=ER-R1}}',
    descriptionPt: 'Marcação de eliminação rápida para redirecionamento quebrado ou sem destino válido.',
    descriptionEn: 'Speedy deletion for redirects pointing to nonexistent or invalid targets.',
    snippetPt: '{{ER-redir|código=ER-R1}}',
    snippetEn: '{{Db-redirnone|code=CSD-R1}}',
  },
  {
    id: 'protecao-disputa',
    category: 'admin',
    name: '{{Protegida por disputa}}',
    syntax: '{{Protegida por disputa|duração=...|discussão=...}}',
    descriptionPt: 'Informa proteção administrativa temporária em razão de conflito editorial ativo.',
    descriptionEn: 'Indicates temporary protection applied due to an active content dispute.',
    snippetPt: '{{Protegida por disputa|duração=7 dias|discussão=Discussão:Artigo}}',
    snippetEn: '{{Pp-dispute|duration=7 days|talk=Talk:Article}}',
  },
  {
    id: 'protecao-usuario',
    category: 'admin',
    name: '{{Proteção de discussão}}',
    syntax: '{{Proteção de discussão|motivo=...}}',
    descriptionPt: 'Indica proteção da página de discussão de usuário bloqueado por abuso reiterado.',
    descriptionEn: 'Indicates talk-page protection applied to a blocked user abusing talk-page access.',
    snippetPt: '{{Proteção de discussão|motivo=Uso abusivo repetido durante o período de bloqueio}}',
    snippetEn: '{{Pp-usertalk|reason=Repeated abuse of talk-page access while blocked}}',
  },
  {
    id: 'interface-protegida',
    category: 'admin',
    name: '{{Interface protegida}}',
    syntax: '{{Interface protegida|módulo=...}}',
    descriptionPt: 'Avisa que a página de interface/estilo/script só pode ser editada por administradores de interface.',
    descriptionEn: 'Marks a system interface script/stylesheet restricted to Interface Administrators.',
    snippetPt: '{{Interface protegida|módulo=Folha de estilo global}}',
    snippetEn: '{{Interface-protected|module=Global stylesheet}}',
  },
  {
    id: 'pedido-protecao',
    category: 'admin',
    name: '{{Pedido de proteção}}',
    syntax: '{{Pedido de proteção|nível=...|motivo=...}}',
    descriptionPt: 'Registra solicitação formal de proteção administrativa aguardando análise.',
    descriptionEn: 'Flags a formal page-protection request pending administrator review.',
    snippetPt: '{{Pedido de proteção|nível=Semi-proteção|motivo=Vandalismo persistente por contas recentes}}',
    snippetEn: '{{RFPP|level=Semi-protection|reason=Persistent vandalism from newly created accounts}}',
  },
  {
    id: 'desbloqueio-negado',
    category: 'admin',
    name: '{{Desbloqueio negado}}',
    syntax: '{{Desbloqueio negado|administrador=...|motivo=...}}',
    descriptionPt: 'Registra indeferimento administrativo fundamentado de pedido de revisão de bloqueio.',
    descriptionEn: 'Records formal administrative denial of an unblock appeal with rationale.',
    snippetPt: '{{Desbloqueio negado|administrador=Administração|motivo=Ausência de resposta objetiva às violações registradas}}',
    snippetEn: '{{Unblock reviewed|admin=Administration|reason=Appeal does not address the policy violations logged}}',
  },
  {
    id: 'administrador',
    category: 'admin',
    name: '{{Administrador}}',
    syntax: '{{Administrador|usuário=...}}',
    descriptionPt: 'Identificação oficial de conta com privilégios de Administrador (Sysop).',
    descriptionEn: 'Official identification banner for an account holding Administrator (Sysop) permissions.',
    snippetPt: '{{Administrador|usuário=Administração}}',
    snippetEn: '{{Sysop|user=Administration}}',
  },
  {
    id: 'eliminador',
    category: 'admin',
    name: '{{Eliminador}}',
    syntax: '{{Eliminador|usuário=...}}',
    descriptionPt: 'Identificação de usuário habilitado como Eliminador e movimentador avançado.',
    descriptionEn: 'Identifies an editor holding Deletion Closer and Page Mover permissions.',
    snippetPt: '{{Eliminador|usuário=Editor designado}}',
    snippetEn: '{{Page mover|user=Designated editor}}',
  },
  {
    id: 'autorrevisor',
    category: 'admin',
    name: '{{Autorrevisor}}',
    syntax: '{{Autorrevisor|usuário=...}}',
    descriptionPt: 'Identificação de editor experiente com estatuto de edições automaticamente patrulhadas.',
    descriptionEn: 'Identifies a trusted editor holding Autopatrolled permissions.',
    snippetPt: '{{Autorrevisor|usuário=Editor verificado}}',
    snippetEn: '{{Autopatrolled|user=Verified editor}}',
  },
  {
    id: 'reversor',
    category: 'admin',
    name: '{{Reversor}}',
    syntax: '{{Reversor|usuário=...}}',
    descriptionPt: 'Identificação de usuário habilitado com ferramenta rápida de reversão antivandalismo.',
    descriptionEn: 'Identifies an editor holding Rollbacker permissions for anti-vandalism maintenance.',
    snippetPt: '{{Reversor|usuário=Editor patrulheiro}}',
    snippetEn: '{{Rollback|user=Patrol editor}}',
  },
  {
    id: 'mentor',
    category: 'admin',
    name: '{{Mentor}}',
    syntax: '{{Mentor|usuário=...|área=...}}',
    descriptionPt: 'Identificação de mentor comunitário designado para orientar novos editores.',
    descriptionEn: 'Identifies an official community mentor supporting newcomer editors.',
    snippetPt: '{{Mentor|usuário=Tutor Editorial|área=Fontes e formatação}}',
    snippetEn: '{{Tutor|user=Editorial Tutor|area=Citations and formatting}}',
  },
  {
    id: 'aviso-remocao-marcacao',
    category: 'admin',
    name: '{{Aviso-remoção de marcação}}',
    syntax: '{{Aviso-remoção de marcação|artigo=...}}',
    descriptionPt: 'Advertência contra remoção unilateral de predefinições de manutenção ou eliminação.',
    descriptionEn: 'Warning against removing maintenance or deletion tags before resolving issues.',
    snippetPt: '{{Aviso-remoção de marcação|artigo=[[Artigo]]}}',
    snippetEn: '{{Uw-tdel|article=[[Article]]}}',
  },
  {
    id: 'aviso-sockpuppet',
    category: 'admin',
    name: '{{Aviso-sockpuppet}}',
    syntax: '{{Aviso-sockpuppet|motivo=...}}',
    descriptionPt: 'Advertência administrativa sobre uso ilícito de múltiplas contas ou evasão de bloqueio.',
    descriptionEn: 'Administrative warning regarding improper alternate accounts or block evasion.',
    snippetPt: '{{Aviso-sockpuppet|motivo=Evite criar contas alternativas para contornar bloqueios ou simular consenso}}',
    snippetEn: '{{Uw-sock|reason=Do not use alternate accounts to evade blocks or manufacture consensus}}',
  },
  {
    id: 'aviso-disruptivo',
    category: 'admin',
    name: '{{Aviso-disruptivo}}',
    syntax: '{{Aviso-disruptivo|artigo=...}}',
    descriptionPt: 'Advertência contra edições disruptivas, tendenciosas ou recusa reiterada de consenso.',
    descriptionEn: 'Warning against tendentious or disruptive editing and refusal to engage in consensus.',
    snippetPt: '{{Aviso-disruptivo|artigo=[[Artigo]]}}',
    snippetEn: '{{Uw-disruptive|article=[[Article]]}}',
  },
  {
    id: 'aviso-nome-usuario',
    category: 'admin',
    name: '{{Aviso-nome de usuário}}',
    syntax: '{{Aviso-nome de usuário|motivo=...}}',
    descriptionPt: 'Notifica que o nome da conta viola a política de nomes por ser promocional ou impróprio.',
    descriptionEn: 'Notifies an editor that their username violates naming policy (promotional or misleading).',
    snippetPt: '{{Aviso-nome de usuário|motivo=Nomes de contas não podem representar empresas, marcas ou organizações}}',
    snippetEn: '{{Uw-username|reason=Usernames must not represent companies, brands, or organizations}}',
  },
  {
    id: 'bloqueio-faixa',
    category: 'admin',
    name: '{{Bloqueio de faixa}}',
    syntax: '{{Bloqueio de faixa|faixa=...|duração=...|motivo=...}}',
    descriptionPt: 'Informa bloqueio administrativo aplicado a uma faixa CIDR de endereços IP.',
    descriptionEn: 'Notice of an administrative CIDR rangeblock applied to a group of IP addresses.',
    snippetPt: '{{Bloqueio de faixa|faixa=198.51.100.0/24|duração=30 dias|motivo=Vandalismo persistente em múltiplos IPs}}',
    snippetEn: '{{Rangeblock|range=198.51.100.0/24|duration=30 days|reason=Persistent vandalism across rotating IPs}}',
  },
  {
    id: 'bloqueio-proxy',
    category: 'admin',
    name: '{{Bloqueio por proxy}}',
    syntax: '{{Bloqueio por proxy|duração=...}}',
    descriptionPt: 'Notifica bloqueio automático ou administrativo por uso de proxy aberto ou VPN anônima.',
    descriptionEn: 'Notice of a block applied to an open proxy or anonymizing relay IP address.',
    snippetPt: '{{Bloqueio por proxy|duração=1 ano}}',
    snippetEn: '{{Proxy block|duration=1 year}}',
  },
  {
    id: 'arbitragem',
    category: 'admin',
    name: '{{Arbitragem}}',
    syntax: '{{Arbitragem|caso=...|decisão=...}}',
    descriptionPt: 'Aviso de processo formal ou deliberação vinculante do Conselho de Arbitragem.',
    descriptionEn: 'Notice of an active Arbitration Committee proceeding or binding ruling.',
    snippetPt: '{{Arbitragem|caso=Caso #04|decisão=Restrição editorial vinculante aplicada}}',
    snippetEn: '{{ArbCom|case=Case #04|decision=Binding editorial restriction in effect}}',
  },
  {
    id: 'sancao-topico',
    category: 'admin',
    name: '{{Sanção de tópico}}',
    syntax: '{{Sanção de tópico|tópico=...|duração=...}}',
    descriptionPt: 'Registra proibição administrativa de editar tema específico ou área controversa.',
    descriptionEn: 'Records an administrative topic ban restricting edits in a specific subject area.',
    snippetPt: '{{Sanção de tópico|tópico=Biografias contemporâneas|duração=6 meses}}',
    snippetEn: '{{Topic ban|topic=Contemporary biographies|duration=6 months}}',
  },
  {
    id: 'revisao-eliminacao',
    category: 'admin',
    name: '{{Revisão de eliminação}}',
    syntax: '{{Revisão de eliminação|página=...|status=...}}',
    descriptionPt: 'Sinaliza pedido formal de reavaliação administrativa sobre página eliminada.',
    descriptionEn: 'Flags a formal Deletion Review request appealing a prior deletion outcome.',
    snippetPt: '{{Revisão de eliminação|página=[[Artigo]]|status=Em análise administrativa}}',
    snippetEn: '{{DRV|page=[[Article]]|status=Under administrative review}}',
  },
  {
    id: 'er-duplicata',
    category: 'admin',
    name: '{{ER-duplicata}}',
    syntax: '{{ER-duplicata|código=ER-G6|alvo=...}}',
    descriptionPt: 'Marcação de eliminação rápida para página duplicada ou redirecionamento redundante.',
    descriptionEn: 'Speedy deletion notice for duplicate pages or redundant housekeeping cleanup.',
    snippetPt: '{{ER-duplicata|código=ER-G6|alvo=[[Artigo principal]]}}',
    snippetEn: '{{Db-duplicate|code=CSD-G6|target=[[Main article]]}}',
  },
  {
    id: 'er-falso',
    category: 'admin',
    name: '{{ER-embuste}}',
    syntax: '{{ER-embuste|código=ER-G3}}',
    descriptionPt: 'Marcação de eliminação rápida para artigo comprovadamente falso ou inventado (hoax).',
    descriptionEn: 'Speedy deletion notice for blatant hoaxes or fabricated articles.',
    snippetPt: '{{ER-embuste|código=ER-G3}}',
    snippetEn: '{{Db-hoax|code=CSD-G3}}',
  },
  {
    id: 'er-ataque',
    category: 'admin',
    name: '{{ER-ataque}}',
    syntax: '{{ER-ataque|código=ER-G10}}',
    descriptionPt: 'Marcação de eliminação rápida urgente para página criada para difamar ou assediar.',
    descriptionEn: 'Urgent speedy deletion notice for attack pages created to disparage or harass.',
    snippetPt: '{{ER-ataque|código=ER-G10}}',
    snippetEn: '{{Db-attack|code=CSD-G10}}',
  },
  {
    id: 'er-idioma',
    category: 'admin',
    name: '{{ER-idioma}}',
    syntax: '{{ER-idioma|código=ER-A2|idioma=...}}',
    descriptionPt: 'Marcação de eliminação rápida para página integralmente copiada em idioma estrangeiro.',
    descriptionEn: 'Speedy deletion notice for articles left entirely untranslated in a foreign language.',
    snippetPt: '{{ER-idioma|código=ER-A2|idioma=estrangeiro}}',
    snippetEn: '{{Db-foreign|code=CSD-A2|language=foreign}}',
  },
  {
    id: 'er-subpagina',
    category: 'admin',
    name: '{{ER-subpágina}}',
    syntax: '{{ER-subpágina|código=ER-G8}}',
    descriptionPt: 'Marcação de eliminação rápida para subpágina ou discussão órfã sem página-mãe.',
    descriptionEn: 'Speedy deletion notice for orphaned subpages or talk pages lacking a parent page.',
    snippetPt: '{{ER-subpágina|código=ER-G8}}',
    snippetEn: '{{Db-subpage|code=CSD-G8}}',
  },
  {
    id: 'fusao-encerrada',
    category: 'admin',
    name: '{{Fusão encerrada}}',
    syntax: '{{Fusão encerrada|resultado=...|alvo=...}}',
    descriptionPt: 'Registra o encerramento administrativo de uma proposta de fusão entre artigos.',
    descriptionEn: 'Records the formal closure of a merge discussion between articles.',
    snippetPt: '{{Fusão encerrada|resultado=Fundir|alvo=[[Artigo de destino]]}}',
    snippetEn: '{{Merge done|result=Merged|target=[[Target article]]}}',
  },
  {
    id: 'mover-rascunho',
    category: 'admin',
    name: '{{Mover para rascunho}}',
    syntax: '{{Mover para rascunho|motivo=...}}',
    descriptionPt: 'Indica transferência de artigo incipiente para espaço de rascunho sem eliminação sumária.',
    descriptionEn: 'Flags an unready article for transfer into draft space for further development.',
    snippetPt: '{{Mover para rascunho|motivo=Artigo em preparação inicial ainda sem fontes secundárias}}',
    snippetEn: '{{Move to draft|reason=Early-stage article awaiting independent secondary sources}}',
  },
  {
    id: 'redir-protegido',
    category: 'admin',
    name: '{{Redirecionamento protegido}}',
    syntax: '{{Redirecionamento protegido|motivo=...}}',
    descriptionPt: 'Informa proteção administrativa de redirecionamento de alta visibilidade ou histórico preservado.',
    descriptionEn: 'Marks a high-visibility or history-preserving redirect protected from alteration.',
    snippetPt: '{{Redirecionamento protegido|motivo=Alvo consolidado com histórico relevante}}',
    snippetEn: '{{Protected redirect|reason=High-visibility target with preserved history}}',
  },
  {
    id: 'discussao-restrita',
    category: 'admin',
    name: '{{Discussão restrita}}',
    syntax: '{{Discussão restrita|regra=...|motivo=...}}',
    descriptionPt: 'Aplica regime administrativo restrito de civilidade e reversões em página controversa.',
    descriptionEn: 'Enforces special administrative editing and talk-page rules on contentious pages.',
    snippetPt: '{{Discussão restrita|regra=1 reversão a cada 24h|motivo=Tema sob mediação comunitária}}',
    snippetEn: '{{Talk page restriction|rule=1 revert per 24h|reason=Topic under community mediation}}',
  },
  {
    id: 'aviso-autobiografia',
    category: 'admin',
    name: '{{Aviso-autobiografia}}',
    syntax: '{{Aviso-autobiografia|artigo=...}}',
    descriptionPt: 'Orientação sobre conflito de interesses ao editar biografia própria ou de entidade vinculada.',
    descriptionEn: 'Policy guidance on conflict of interest when writing an autobiography or self-promo page.',
    snippetPt: '{{Aviso-autobiografia|artigo=[[Artigo]]}}',
    snippetEn: '{{Uw-autobiography|article=[[Article]]}}',
  },
  {
    id: 'aviso-links-externos',
    category: 'admin',
    name: '{{Aviso-links externos}}',
    syntax: '{{Aviso-links externos|artigo=...}}',
    descriptionPt: 'Advertência contra inserção repetida de links externos promocionais ou irrelevantes.',
    descriptionEn: 'Warning against repeatedly adding promotional, affiliate, or irrelevant external links.',
    snippetPt: '{{Aviso-links externos|artigo=[[Artigo]]}}',
    snippetEn: '{{Uw-links|article=[[Article]]}}',
  },
  {
    id: 'aviso-traducao-automatica',
    category: 'admin',
    name: '{{Aviso-tradução automática}}',
    syntax: '{{Aviso-tradução automática|artigo=...}}',
    descriptionPt: 'Notifica usuário sobre publicação de traduções automáticas sem revisão gramatical.',
    descriptionEn: 'Notifies a user against publishing unreviewed machine-translated articles.',
    snippetPt: '{{Aviso-tradução automática|artigo=[[Artigo]]}}',
    snippetEn: '{{Uw-machinetranslation|article=[[Article]]}}',
  },
  {
    id: 'aviso-branqueamento',
    category: 'admin',
    name: '{{Aviso-branqueamento}}',
    syntax: '{{Aviso-branqueamento|artigo=...}}',
    descriptionPt: 'Advertência contra apagamento injustificado de texto ou seções inteiras sem consenso.',
    descriptionEn: 'Warning against unexplained blanking or deletion of valid encyclopedic content.',
    snippetPt: '{{Aviso-branqueamento|artigo=[[Artigo]]}}',
    snippetEn: '{{Uw-blank|article=[[Article]]}}',
  },
  {
    id: 'aviso-licenca',
    category: 'admin',
    name: '{{Aviso-licença}}',
    syntax: '{{Aviso-licença|arquivo=...}}',
    descriptionPt: 'Notifica envio de imagem ou mídia sem comprovação de licença livre ou origem.',
    descriptionEn: 'Notifies an uploader about media lacking a valid free copyright license or source.',
    snippetPt: '{{Aviso-licença|arquivo=Ficheiro:Exemplo.png}}',
    snippetEn: '{{Uw-upload|file=File:Example.png}}',
  },
  {
    id: 'aviso-criacao',
    category: 'admin',
    name: '{{Aviso-criação}}',
    syntax: '{{Aviso-criação|artigo=...}}',
    descriptionPt: 'Orienta editor contra criação reiterada de páginas sem fontes ou sem relevância enciclopédica.',
    descriptionEn: 'Advises an editor against repeatedly creating unsourced or non-notable articles.',
    snippetPt: '{{Aviso-criação|artigo=[[Novo Artigo]]}}',
    snippetEn: '{{Uw-create|article=[[New Article]]}}',
  },
  {
    id: 'bloqueio-nome',
    category: 'admin',
    name: '{{Bloqueio por nome}}',
    syntax: '{{Bloqueio por nome|motivo=...}}',
    descriptionPt: 'Informa bloqueio preventivo por nome de conta inadequado, orientando novo registro.',
    descriptionEn: 'Notice of a soft block applied solely due to an inappropriate username.',
    snippetPt: '{{Bloqueio por nome|motivo=Crie uma nova conta pessoal com nome em conformidade com as normas}}',
    snippetEn: '{{Username block|reason=Please create a new personal account with a policy-compliant username}}',
  },
  {
    id: 'bloqueio-escolar',
    category: 'admin',
    name: '{{Bloqueio escolar}}',
    syntax: '{{Bloqueio escolar|instituição=...|duração=...}}',
    descriptionPt: 'Informa bloqueio restrito apenas a edições anônimas em rede escolar ou institucional compartilhada.',
    descriptionEn: 'Notice of an anon-only soft block applied to a shared educational or institutional IP.',
    snippetPt: '{{Bloqueio escolar|instituição=Rede compartilhada|duração=6 meses}}',
    snippetEn: '{{Schoolblock|institution=Shared network|duration=6 months}}',
  },
  {
    id: 'conta-verificada',
    category: 'admin',
    name: '{{Conta verificada}}',
    syntax: '{{Conta verificada|entidade=...|data=...}}',
    descriptionPt: 'Registra confirmação de identidade oficial de conta institucional sem privilégio editorial.',
    descriptionEn: 'Records verification of an official institutional account without editorial privilege.',
    snippetPt: '{{Conta verificada|entidade=Instituição Pública|data=2026-12}}',
    snippetEn: '{{Verified account|entity=Public Institution|date=2026-12}}',
  },
  {
    id: 'bloqueio-criacao',
    category: 'admin',
    name: '{{Bloqueio de criação}}',
    syntax: '{{Bloqueio de criação|duração=...|motivo=...}}',
    descriptionPt: 'Restringe temporariamente a criação de novas contas a partir de faixa ou endereço abusivo.',
    descriptionEn: 'Temporarily disables new account creation from an abusive IP or range.',
    snippetPt: '{{Bloqueio de criação|duração=7 dias|motivo=Registro automatizado abusivo de contas}}',
    snippetEn: '{{Create block|duration=7 days|reason=Abusive automated account registrations}}',
  },
  {
    id: 'isencao-ip',
    category: 'admin',
    name: '{{Isenção de bloqueio de IP}}',
    syntax: '{{Isenção de bloqueio de IP|usuário=...}}',
    descriptionPt: 'Registra concessão administrativa de isenção de bloqueio de IP a editor verificado.',
    descriptionEn: 'Records an administrative grant of IP Block Exemption for a verified editor.',
    snippetPt: '{{Isenção de bloqueio de IP|usuário=Editor verificado}}',
    snippetEn: '{{IPBE|user=Verified editor}}',
  },
  {
    id: 'admin-interface',
    category: 'admin',
    name: '{{Administrador de interface}}',
    syntax: '{{Administrador de interface|usuário=...}}',
    descriptionPt: 'Identifica conta com privilégios técnicos de Administrador de Interface (CSS/JS).',
    descriptionEn: 'Identifies an account holding technical Interface Administrator privileges.',
    snippetPt: '{{Administrador de interface|usuário=Administração Técnica}}',
    snippetEn: '{{Interface administrator|user=Technical Administration}}',
  },
  {
    id: 'ouvidoria',
    category: 'admin',
    name: '{{Ombudsman}}',
    syntax: '{{Ombudsman|canal=...}}',
    descriptionPt: 'Informa canal independente de ouvidoria para reclamações sobre privacidade e CheckUser.',
    descriptionEn: 'Provides contact guidance for the independent Ombudsman privacy and CheckUser board.',
    snippetPt: '{{Ombudsman|canal=Comissão de Ouvidoria e Privacidade}}',
    snippetEn: '{{Ombudsman|channel=Privacy and CheckUser Ombudsman Commission}}',
  },
  {
    id: 'protecao-permanente',
    category: 'admin',
    name: '{{Proteção permanente}}',
    syntax: '{{Proteção permanente|motivo=...}}',
    descriptionPt: 'Informa proteção indefinida em página principal, política ou recurso crítico do projeto.',
    descriptionEn: 'Indicates indefinite protection on core policies, main pages, or critical resources.',
    snippetPt: '{{Proteção permanente|motivo=Página estrutural de alta visibilidade}}',
    snippetEn: '{{Pp-permanent|reason=Core high-visibility project page}}',
  },
  {
    id: 'consenso-comunitario',
    category: 'admin',
    name: '{{Consenso comunitário}}',
    syntax: '{{Consenso comunitário|data=...|resultado=...}}',
    descriptionPt: 'Banner oficial registrando decisão comunitária consolidada em consulta pública (RFC).',
    descriptionEn: 'Official banner archiving the outcome of a concluded Request for Comment (RFC).',
    snippetPt: '{{Consenso comunitário|data=2026-12|resultado=Proposta aprovada por consenso}}',
    snippetEn: '{{RFC closed|date=2026-12|outcome=Proposal approved by community consensus}}',
  },
  {
    id: 'er-copyright',
    category: 'admin',
    name: '{{ER-direitos autorais}}',
    syntax: '{{ER-direitos autorais|fonte=...|código=ER-G12}}',
    descriptionPt: 'Marcação administrativa de eliminação rápida por violação inequívoca de direitos autorais.',
    descriptionEn: 'Speedy deletion notice for unambiguous copyright infringement.',
    snippetPt: '{{ER-direitos autorais|fonte=https://exemplo.org/original|código=ER-G12}}',
    snippetEn: '{{Db-copyvio|source=https://example.org/original|code=CSD G12}}',
  },
  {
    id: 'er-sem-uso',
    category: 'admin',
    name: '{{ER-sem uso}}',
    syntax: '{{ER-sem uso|código=ER-F5}}',
    descriptionPt: 'Marcação administrativa para arquivos ou predefinições obsoletas sem qualquer transclusão.',
    descriptionEn: 'Speedy deletion notice for unused or superseded files and obsolete templates.',
    snippetPt: '{{ER-sem uso|código=ER-F5|motivo=Recurso substituído por versão atualizada}}',
    snippetEn: '{{Db-unused|code=CSD F5|reason=Replaced by updated resource}}',
  },
  {
    id: 'aviso-spam-externo',
    category: 'admin',
    name: '{{Aviso-spam externo}}',
    syntax: '{{Aviso-spam externo|artigo=...}}',
    descriptionPt: 'Advertência formal por reinserção persistente de ligações comerciais ou autopromoção.',
    descriptionEn: 'Formal administrative warning for persistent external spam link insertion.',
    snippetPt: '{{Aviso-spam externo|artigo=[[Artigo]]}}',
    snippetEn: '{{Uw-spam3|article=[[Article]]}}',
  },
  {
    id: 'aviso-arquivo-orfao',
    category: 'admin',
    name: '{{Aviso-arquivo órfão}}',
    syntax: '{{Aviso-arquivo órfão|arquivo=...|prazo=7 dias}}',
    descriptionPt: 'Notifica o carregador de mídia sem uso em artigos para regularização ou remoção.',
    descriptionEn: 'Notifies an uploader that an unused media file is scheduled for cleanup.',
    snippetPt: '{{Aviso-arquivo órfão|arquivo=Exemplo.png|prazo=7 dias}}',
    snippetEn: '{{Orphaned file|file=Example.png|grace=7 days}}',
  },
  {
    id: 'alto-risco',
    category: 'admin',
    name: '{{Predefinição de alto risco}}',
    syntax: '{{Predefinição de alto risco|uso=...}}',
    descriptionPt: 'Alerta que a predefinição é transcluída em grande volume de páginas e exige testes prévios.',
    descriptionEn: 'Warns editors that a heavily transcluded template requires sandbox testing before edits.',
    snippetPt: '{{Predefinição de alto risco|uso=Centenas de artigos em produção}}',
    snippetEn: '{{High-risk|uses=Hundreds of production pages}}',
  },
  {
    id: 'pedido-burocrata',
    category: 'admin',
    name: '{{Pedido a burocratas}}',
    syntax: '{{Pedido a burocratas|tipo=...|motivo=...}}',
    descriptionPt: 'Registra solicitação formal encaminhada ao corpo de burocratas (permissões, bots ou renomeação).',
    descriptionEn: 'Tracks a formal administrative request routed to bureaucrats (flags, bots, or renames).',
    snippetPt: '{{Pedido a burocratas|tipo=Aprovação de flag de bot|motivo=Testes concluídos em ambiente controlado}}',
    snippetEn: "{{Bureaucrats' noticeboard|type=Bot flag request|reason=Controlled test edits completed}}",
  },
  {
    id: 'renomeacao-concluida',
    category: 'admin',
    name: '{{Renomeação concluída}}',
    syntax: '{{Renomeação concluída|anterior=...|novo=...}}',
    descriptionPt: 'Registra conclusão administrativa de renomeação de conta com preservação integral do histórico.',
    descriptionEn: 'Records completion of an administrative account rename preserving edit history.',
    snippetPt: '{{Renomeação concluída|anterior=ContaAntiga|novo=ContaAtual}}',
    snippetEn: '{{Renamed|old=OldAccount|new=CurrentAccount}}',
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
  {
    id: 'bot-aviso-criador',
    category: 'bots',
    name: '{{Aviso-criador}}',
    syntax: '{{Aviso-criador|artigo=...|bot=...|predefinições=...}}',
    descriptionPt: 'Notifica o criador da página sempre que um bot inserir marcação automática no artigo.',
    descriptionEn: 'Notifies the page creator whenever automated bots insert maintenance tags.',
    snippetPt:
      '{{Aviso-criador|artigo=[[Artigo]]|bot=FonteBot|predefinições={{Carece de fontes}}}}',
    snippetEn:
      '{{Bot creator notice|article=[[Article]]|bot=FonteBot|templates={{Unreferenced}}}}',
  },
  {
    id: 'bot-exclusao',
    category: 'bots',
    name: '{{Nobots}}',
    syntax: '{{Nobots}} ou {{Bots|deny=...}}',
    descriptionPt: 'Diretiva padrão para restringir ou autorizar edições automatizadas de bots na página.',
    descriptionEn: 'Standard exclusion directive controlling automated bot access on a page.',
    snippetPt: '{{Nobots}}',
    snippetEn: '{{Bots|deny=all}}',
  },
  {
    id: 'bot-arquivamento',
    category: 'bots',
    name: '{{Bot-arquivamento}}',
    syntax: '{{Bot-arquivamento|bot=...|prazo=...|alvo=...}}',
    descriptionPt: 'Configura arquivamento automático de tópicos antigos em páginas de discussão.',
    descriptionEn: 'Configures automated archival of stale threads on talk pages.',
    snippetPt: '{{Bot-arquivamento|bot=ArquivoBot|prazo=30 dias|alvo=Arquivo 1}}',
    snippetEn: '{{Archiver bot|bot=ArchiveBot|age=30 days|target=Archive 1}}',
  },
  {
    id: 'bot-links',
    category: 'bots',
    name: '{{Bot-links}}',
    syntax: '{{Bot-links|bot=...|verificados=...|data=...}}',
    descriptionPt: 'Registra verificação automática de disponibilidade de ligações externas e arquivamento.',
    descriptionEn: 'Records automated bot auditing of external link availability and web archiving.',
    snippetPt: '{{Bot-links|bot=LinkBot|verificados=4 ligações verificadas|data={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
    snippetEn: '{{Dead link bot|bot=LinkBot|checked=4 external links checked|date={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
  },
  {
    id: 'bot-estatisticas',
    category: 'bots',
    name: '{{Bot-estatísticas}}',
    syntax: '{{Bot-estatísticas|bot=...|métrica=...|atualizado=...}}',
    descriptionPt: 'Indica que tabela ou painel numérico é atualizado periodicamente por bot estatístico.',
    descriptionEn: 'Indicates that statistics or tables are periodically refreshed by an automated bot.',
    snippetPt: '{{Bot-estatísticas|bot=StatsBot|métrica=Contagem de artigos por categoria|atualizado={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
    snippetEn: '{{Bot statistics|bot=StatsBot|metric=Category article counts|updated={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
  },
  {
    id: 'bot-categorizacao',
    category: 'bots',
    name: '{{Bot-categorização}}',
    syntax: '{{Bot-categorização|bot=...|categoria=...|critério=...}}',
    descriptionPt: 'Sinaliza organização automática de categorias ou manutenção de índices temáticos por bot.',
    descriptionEn: 'Flags automated category sorting and index maintenance executed by an approved bot.',
    snippetPt: '{{Bot-categorização|bot=CatBot|categoria=[[Categoria:Ciência]]|critério=Padronização de interligações}}',
    snippetEn: '{{Bot categorization|bot=CatBot|category=[[Category:Science]]|criteria=Standardized cross-linking}}',
  },
  {
    id: 'bot-ortografia',
    category: 'bots',
    name: '{{Bot-ortografia}}',
    syntax: '{{Bot-ortografia|bot=...|correções=...|data=...}}',
    descriptionPt: 'Registra revisão ortográfica e tipográfica assistida sem alteração de conteúdo semântico.',
    descriptionEn: 'Logs automated typographic and spelling cleanup without altering article meaning.',
    snippetPt: '{{Bot-ortografia|bot=OrtoBot|correções=Ajustes tipográficos e pontuação|data={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
    snippetEn: '{{Bot spellcheck|bot=OrtoBot|fixes=Typographic and punctuation cleanup|date={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
  },
  // === Novas pré-definições administrativas essenciais ===
  {
    id: 'revisao-por-pares',
    category: 'admin',
    name: '{{Revisão por pares}}',
    syntax: '{{Revisão por pares|status=...|revisor=...|notas=...}}',
    descriptionPt: 'Registra solicitação ou parecer de revisão por pares antes de candidaturas a destaque.',
    descriptionEn: 'Tracks community peer review status and editorial feedback prior to featured nominations.',
    snippetPt: '{{Revisão por pares|status=Em análise|revisor=Editoria|notas=Verificar cobertura bibliográfica e estilo enciclopédico}}',
    snippetEn: '{{Peer review|status=In review|reviewer=Editorial Desk|notes=Verify bibliographic coverage and encyclopedic tone}}',
  },
  {
    id: 'candidato-destaque',
    category: 'admin',
    name: '{{Candidato a destaque}}',
    syntax: '{{Candidato a destaque|candidatura=...|prazo=...|status=...}}',
    descriptionPt: 'Indica que o verbete está em votação aberta para artigo destacado ou bom.',
    descriptionEn: 'Indicates that the article is an active Featured Article Candidate under community evaluation.',
    snippetPt: '{{Candidato a destaque|candidatura=Artigo Destacado|prazo=30 dias|status=Votação aberta}}',
    snippetEn: '{{Featured article candidate|nomination=Featured Article|deadline=30 days|status=Open review}}',
  },
  {
    id: 'arquivo-eliminacao',
    category: 'admin',
    name: '{{Arquivo de eliminação}}',
    syntax: '{{Arquivo de eliminação|resultado=...|data=...|processo=...}}',
    descriptionPt: 'Registra resultado histórico de discussão de eliminação encerrada na página.',
    descriptionEn: 'Documents the archived outcome of a past deletion discussion.',
    snippetPt: '{{Arquivo de eliminação|resultado=Mantido por consenso|data=2026-12-01|processo=PE/2026/042}}',
    snippetEn: '{{Old AfD|result=Kept by consensus|date=2026-12-01|link=AfD/2026/042}}',
  },
  {
    id: 'aviso-bloqueio',
    category: 'admin',
    name: '{{Aviso-bloqueio}}',
    syntax: '{{Aviso-bloqueio|duração=...|motivo=...|administrador=...}}',
    descriptionPt: 'Notifica conta sobre restrição temporária ou definitiva aplicada pela moderação.',
    descriptionEn: 'Notifies a user account of an active administrative block and its stated rationale.',
    snippetPt: '{{Aviso-bloqueio|duração=72 horas|motivo=Guerra de edições recorrente|administrador=Administração}}',
    snippetEn: '{{Uw-block|duration=72 hours|reason=Persistent edit warring|admin=Administration}}',
  },
  {
    id: 'divisao-realizada',
    category: 'admin',
    name: '{{Divisão realizada}}',
    syntax: '{{Divisão realizada|origem=...|data=...}}',
    descriptionPt: 'Atribui histórico de autoria quando este artigo foi desmembrado de outra página.',
    descriptionEn: 'Provides attribution history when content was split from an existing page.',
    snippetPt: '{{Divisão realizada|origem=[[Artigo principal]]|data={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
    snippetEn: '{{Split from|source=[[Main article]]|date={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
  },
  {
    id: 'aviso-plagio',
    category: 'admin',
    name: '{{Aviso-plágio}}',
    syntax: '{{Aviso-plágio|página=...|fonte=...}}',
    descriptionPt: 'Adverte colaborador sobre inserção de texto copiado sem autorização ou atribuição.',
    descriptionEn: 'Warns a contributor against pasting copyrighted or unattributed external material.',
    snippetPt: '{{Aviso-plágio|página=[[Exemplo]]|fonte=Portal externo}}',
    snippetEn: '{{Uw-copyvio|page=[[Example]]|source=External website}}',
  },
  {
    id: 'aviso-sem-fontes',
    category: 'admin',
    name: '{{Aviso-sem fontes}}',
    syntax: '{{Aviso-sem fontes|página=...|orientação=...}}',
    descriptionPt: 'Orienta editor a acrescentar referências fiáveis em novos verbetes ou seções.',
    descriptionEn: 'Reminds contributors to provide verifiable citations in new articles or claims.',
    snippetPt: '{{Aviso-sem fontes|página=[[Exemplo]]|orientação=Inclua referências independentes e publicadas}}',
    snippetEn: '{{Uw-unsourced|page=[[Example]]|guidance=Please add independent published references}}',
  },
  {
    id: 'dominio-publico',
    category: 'admin',
    name: '{{Domínio público}}',
    syntax: '{{Domínio público|motivo=...|jurisdição=...}}',
    descriptionPt: 'Declara que o texto ou arquivo encontra-se em domínio público e livre para reutilização.',
    descriptionEn: 'Marks content or media as belonging to the public domain for unrestricted reuse.',
    snippetPt: '{{Domínio público|motivo=Obra com direitos autorais expirados|jurisdição=Brasil / Internacional}}',
    snippetEn: '{{Public domain|reason=Copyright term expired|jurisdiction=International}}',
  },
  {
    id: 'licenca-cc',
    category: 'admin',
    name: '{{Licença CC}}',
    syntax: '{{Licença CC|licença=...|autor=...|ano=...}}',
    descriptionPt: 'Exibe selo de licenciamento Creative Commons com atribuição e compartilhamento.',
    descriptionEn: 'Displays a Creative Commons Attribution-ShareAlike licensing notice.',
    snippetPt: '{{Licença CC|licença=CC BY-SA 4.0|autor=Colaboradores da Wiki|ano={{CURRENTYEAR}}}}',
    snippetEn: '{{CC-BY-SA|license=CC BY-SA 4.0|author=Wiki Contributors|year={{CURRENTYEAR}}}}',
  },
  {
    id: 'documentacao-predef',
    category: 'admin',
    name: '{{Documentação}}',
    syntax: '{{Documentação|predefinição=...|uso=...}}',
    descriptionPt: 'Delimita a caixa padrão de documentação técnica e parâmetros de uma predefinição.',
    descriptionEn: 'Frames standard technical usage and parameter documentation on template pages.',
    snippetPt: '{{Documentação|predefinição={{PAGENAME}}|uso=Consulte os parâmetros aceitos e exemplos de sintaxe abaixo}}',
    snippetEn: '{{Documentation|template={{PAGENAME}}|usage=See supported parameters and syntax examples below}}',
  },
  {
    id: 'pagina-de-testes',
    category: 'admin',
    name: '{{Página de testes}}',
    syntax: '{{Página de testes|escopo=...}}',
    descriptionPt: 'Sinaliza ambiente seguro para experimentar formatação wiki e predefinições.',
    descriptionEn: 'Marks a sandbox page intended for testing wiki markup and template layouts.',
    snippetPt: '{{Página de testes|escopo=Área livre para ensaios de sintaxe e predefinições}}',
    snippetEn: '{{Sandbox|scope=Open workspace for testing markup and templates}}',
  },
  {
    id: 'er-pagina-usuario',
    category: 'admin',
    name: '{{ER-página de usuário}}',
    syntax: '{{ER-página de usuário|motivo=...}}',
    descriptionPt: 'Solicita eliminação rápida de página de usuário a pedido do próprio titular (critério U1).',
    descriptionEn: 'Requests speedy deletion of a user page at the account owner request (CSD U1).',
    snippetPt: '{{ER-página de usuário|motivo=Solicitação explícita do próprio usuário titular}}',
    snippetEn: '{{Db-u1|reason=Requested by the account owner}}',
  },
  {
    id: 'er-sem-contexto',
    category: 'admin',
    name: '{{ER-sem contexto}}',
    syntax: '{{ER-sem contexto|observação=...}}',
    descriptionPt: 'Marca verbete mínimo sem contexto suficiente para identificar o tema (critério A1).',
    descriptionEn: 'Flags an article lacking sufficient context to identify its subject (CSD A1).',
    snippetPt: '{{ER-sem contexto|observação=Texto insuficiente para identificar o assunto tratado}}',
    snippetEn: '{{Db-a1|note=Insufficient context to identify the subject of the article}}',
  },
  {
    id: 'er-sem-importancia',
    category: 'admin',
    name: '{{ER-sem importância}}',
    syntax: '{{ER-sem importância|assunto=...|observação=...}}',
    descriptionPt: 'Indica ausência de relevância enciclopédica demonstrada para pessoa, grupo ou entidade (critério A7).',
    descriptionEn: 'Flags an article making no credible claim of encyclopedic significance (CSD A7).',
    snippetPt: '{{ER-sem importância|assunto=Entidade ou biografia|observação=Sem indicação de relevância enciclopédica verificável}}',
    snippetEn: '{{Db-a7|subject=Organization or biography|note=No credible assertion of encyclopedic significance}}',
  },
  // === Novas pré-definições não administrativas essenciais ===
  {
    id: 'fonte-unica',
    category: 'notices',
    name: '{{Fonte única}}',
    syntax: '{{Fonte única|data=...}}',
    descriptionPt: 'Alerta que o verbete depende quase exclusivamente de uma única fonte bibliográfica.',
    descriptionEn: 'Flags an article that relies largely or entirely on a single source.',
    snippetPt: '{{Fonte única|data={{CURRENTMONTHNAME}} de {{CURRENTYEAR}}}}',
    snippetEn: '{{One source|date={{CURRENTMONTHNAME}} {{CURRENTYEAR}}}}',
  },
  {
    id: 'faltam-coordenadas',
    category: 'notices',
    name: '{{Faltam coordenadas}}',
    syntax: '{{Faltam coordenadas|região=...}}',
    descriptionPt: 'Solicita adição de coordenadas geográficas precisas para localização ou lugar descrito.',
    descriptionEn: 'Requests geographic latitude and longitude coordinates for a place or landmark.',
    snippetPt: '{{Faltam coordenadas|região=Brasil}}',
    snippetEn: '{{Coord missing|region=International}}',
  },
  {
    id: 'secao-em-construcao',
    category: 'notices',
    name: '{{Seção em construção}}',
    syntax: '{{Seção em construção|editor=...|assunto=...}}',
    descriptionPt: 'Avisa que apenas uma seção específica do artigo passa por ampliação ativa.',
    descriptionEn: 'Indicates that a specific article section is currently undergoing active expansion.',
    snippetPt: '{{Seção em construção|assunto=Desenvolvimento histórico e análise}}',
    snippetEn: '{{Under construction section|topic=Historical development and analysis}}',
  },
  {
    id: 'aviso-juridico',
    category: 'notices',
    name: '{{Aviso jurídico}}',
    syntax: '{{Aviso jurídico|tema=...}}',
    descriptionPt: 'Esclarece que conteúdo legal ou normativo possui caráter informativo, não substituindo advogado.',
    descriptionEn: 'States that legal content is informational and does not constitute professional legal counsel.',
    snippetPt: '{{Aviso jurídico|tema=Informação jurídica de caráter geral}}',
    snippetEn: '{{Legal disclaimer|topic=General legal reference}}',
  },
  {
    id: 'verificar-dados',
    category: 'notices',
    name: '{{Verificar dados}}',
    syntax: '{{Verificar dados|motivo=...|data=...}}',
    descriptionPt: 'Marca afirmação numérica ou estatística em linha que requer confirmação por fonte.',
    descriptionEn: 'Inline tag marking a figure or factual claim that needs independent verification.',
    snippetPt: '{{Verificar dados|motivo=Confirmar série histórica|data={{CURRENTYEAR}}}}',
    snippetEn: '{{Verify data|reason=Confirm statistical series|date={{CURRENTYEAR}}}}',
  },
  {
    id: 'neologismo',
    category: 'notices',
    name: '{{Neologismo}}',
    syntax: '{{Neologismo|termo=...}}',
    descriptionPt: 'Adverte que o termo pode ser neologismo recente sem uso consolidado em fontes secundárias.',
    descriptionEn: 'Warns that a topic may be a recent neologism lacking established secondary-source coverage.',
    snippetPt: '{{Neologismo|termo={{PAGENAME}}}}',
    snippetEn: '{{Neologism|term={{PAGENAME}}}}',
  },
  {
    id: 'porcentagem',
    category: 'boxes',
    name: '{{Porcentagem}}',
    syntax: '{{Porcentagem|parte|total|casas}}',
    descriptionPt: 'Calcula e formata porcentagem em linha a partir de parte, total e casas decimais.',
    descriptionEn: 'Computes and formats an inline percentage from numerator, denominator, and precision.',
    snippetPt: '{{Porcentagem|45|120|1}}',
    snippetEn: '{{Percentage|45|120|1}}',
  },
  {
    id: 'moeda',
    category: 'boxes',
    name: '{{Moeda}}',
    syntax: '{{Moeda|valor|código}}',
    descriptionPt: 'Padroniza apresentação de quantia financeira com símbolo ou código monetário internacional.',
    descriptionEn: 'Formats a monetary amount with standardized currency code or symbol.',
    snippetPt: '{{Moeda|1500|BRL}}',
    snippetEn: '{{Currency|1500|USD}}',
  },
  {
    id: 'teorema',
    category: 'boxes',
    name: '{{Teorema}}',
    syntax: '{{Teorema|título=...|enunciado=...|demonstração=...}}',
    descriptionPt: 'Apresenta caixa destacada para enunciado formal de teorema, lema ou proposição matemática.',
    descriptionEn: 'Displays a structured box for formal mathematical theorems, lemmas, and proofs.',
    snippetPt: '{{Teorema|título=Teorema de Pitágoras|enunciado=Em todo triângulo retângulo, $a^2 + b^2 = c^2$.|demonstração=Válido no plano euclidiano.}}',
    snippetEn: '{{Theorem|title=Pythagorean theorem|statement=In any right triangle, $a^2 + b^2 = c^2$.|proof=Holds in Euclidean geometry.}}',
  },
  {
    id: 'etimologia',
    category: 'boxes',
    name: '{{Etimologia}}',
    syntax: '{{Etimologia|termo=...|origem=...|significado=...}}',
    descriptionPt: 'Resume origem linguística, raízes históricas e evolução semântica de um vocábulo.',
    descriptionEn: 'Presents linguistic origin, historical roots, and semantic evolution of a term.',
    snippetPt: '{{Etimologia|termo=Enciclopédia|origem=Do grego antigo enkyklios paideia|significado=Instrução abrangente em círculo completo}}',
    snippetEn: '{{Etymology|term=Encyclopedia|origin=From Ancient Greek enkyklios paideia|meaning=All-around general education}}',
  },
  {
    id: 'poema',
    category: 'boxes',
    name: '{{Poema}}',
    syntax: '{{Poema|versos=...|autor=...|obra=...}}',
    descriptionPt: 'Exibe estrofe ou fragmento poético preservando quebras de verso, autor e obra.',
    descriptionEn: 'Formats poetic verse while preserving line breaks, author, and work attribution.',
    snippetPt: '{{Poema|versos=No meio do caminho tinha uma pedra / tinha uma pedra no meio do caminho|autor=Carlos Drummond de Andrade|obra=Alguma Poesia (1930)}}',
    snippetEn: '{{Poem|lines=Two roads diverged in a yellow wood, / And sorry I could not travel both|author=Robert Frost|work=Mountain Interval (1916)}}',
  },
  {
    id: 'periodo',
    category: 'boxes',
    name: '{{Período}}',
    syntax: '{{Período|início|fim}}',
    descriptionPt: 'Exibe intervalo cronológico entre dois anos com cálculo automático da duração.',
    descriptionEn: 'Formats a chronological span between two years along with elapsed duration.',
    snippetPt: '{{Período|1989|2026}}',
    snippetEn: '{{Time span|1989|2026}}',
  },
  {
    id: 'secao-principal',
    category: 'hatnotes',
    name: '{{Seção principal}}',
    syntax: '{{Seção principal|Artigo|Seção}}',
    descriptionPt: 'Aponta diretamente para uma seção específica de outro verbete relacionado.',
    descriptionEn: 'Directs readers to a specific section within another encyclopedic article.',
    snippetPt: '{{Seção principal|História da ciência|Revolução científica}}',
    snippetEn: '{{Section link|History of science|Scientific Revolution}}',
  },
  {
    id: 'erro-ortografico',
    category: 'hatnotes',
    name: '{{Erro tipográfico}}',
    syntax: '{{Erro tipográfico|forma incorreta|forma correta}}',
    descriptionPt: 'Explica redirecionamento oriundo de grafia alternativa, arcaica ou erro tipográfico comum.',
    descriptionEn: 'Explains a redirect arriving from a common spelling variant or typographical error.',
    snippetPt: '{{Erro tipográfico|Grafia antiga|Grafia oficial}}',
    snippetEn: '{{Redirect-typo|Common misspelling|Standard title}}',
  },
  {
    id: 'citar-norma',
    category: 'citations',
    name: '{{Citar norma}}',
    syntax: '{{Citar norma|organização=...|código=...|título=...|ano=...|url=...}}',
    descriptionPt: 'Formata referência bibliográfica para normas técnicas ISO, ABNT, IEEE, IETF ou W3C.',
    descriptionEn: 'Formats a bibliographic citation for technical standards (ISO, IEEE, IETF, W3C).',
    snippetPt: '{{Citar norma|organização=ABNT|código=NBR 6023|título=Informação e documentação — Referências|ano=2018|url=https://exemplo.org/norma}}',
    snippetEn: '{{Cite standard|organization=ISO|code=ISO 8601|title=Date and time format|year=2019|url=https://example.org/standard}}',
  },
  {
    id: 'citar-dicionario',
    category: 'citations',
    name: '{{Citar dicionário}}',
    syntax: '{{Citar dicionário|verbete=...|dicionário=...|editora=...|ano=...|url=...}}',
    descriptionPt: 'Referencia entrada lexical em dicionário ou vocabulário ortográfico oficial.',
    descriptionEn: 'Formats a reference to an entry in a dictionary or lexicographical work.',
    snippetPt: '{{Citar dicionário|verbete=Enciclopédia|dicionário=Dicionário Houaiss|editora=Objetiva|ano=2009}}',
    snippetEn: '{{Cite dictionary|entry=Encyclopedia|dictionary=Oxford English Dictionary|publisher=Oxford University Press|year=2023}}',
  },
  {
    id: 'citar-banco-dados',
    category: 'citations',
    name: '{{Citar banco de dados}}',
    syntax: '{{Citar banco de dados|título=...|publicador=...|id=...|data=...|url=...}}',
    descriptionPt: 'Cita registro estruturado em repositório científico, catálogo ou base de dados pública.',
    descriptionEn: 'Cites a structured record in a scientific archive, catalog, or public dataset.',
    snippetPt: '{{Citar banco de dados|título=Catálogo de Séries Históricas|publicador=IBGE|id=SIDRA-2026|data=2026-10-01|url=https://exemplo.org/dados}}',
    snippetEn: '{{Cite database|title=Historical Series Catalog|publisher=Data Archive|id=REC-2026|date=2026-10-01|url=https://example.org/data}}',
  },
  {
    id: 'info-periodico',
    category: 'infoboxes',
    name: '{{Info/Periódico}}',
    syntax: '{{Info/Periódico|título=...|área=...|editora=...|issn=...|frequência=...}}',
    descriptionPt: 'Infobox para revistas científicas, periódicos acadêmicos e boletins revisados por pares.',
    descriptionEn: 'Infobox for peer-reviewed academic journals and scientific periodicals.',
    snippetPt: '{{Info/Periódico|título=Revista Brasileira de Ciência|área=Multidisciplinar|editora=Editora Acadêmica|frequência=Trimestral|issn=0000-0000}}',
    snippetEn: '{{Infobox journal|title=Journal of Modern Science|discipline=Multidisciplinary|publisher=Academic Press|frequency=Quarterly|issn=0000-0000}}',
  },
  {
    id: 'info-movimento-artistico',
    category: 'infoboxes',
    name: '{{Info/Movimento artístico}}',
    syntax: '{{Info/Movimento artístico|nome=...|período=...|origem=...|principais_nomes=...}}',
    descriptionPt: 'Infobox para correntes artísticas, escolas literárias e vanguardas estéticas.',
    descriptionEn: 'Infobox for artistic movements, literary schools, and cultural avant-gardes.',
    snippetPt: '{{Info/Movimento artístico|nome=Modernismo brasileiro|período=1922–1945|origem=São Paulo, Brasil|principais_nomes=Tarsila do Amaral, Mário de Andrade}}',
    snippetEn: '{{Infobox art movement|name=Impressionism|years=1860s–1880s|country=France|major_figures=Claude Monet, Edgar Degas}}',
  },
  {
    id: 'bot-referencias',
    category: 'bots',
    name: '{{Bot-referências}}',
    syntax: '{{Bot-referências|bot=...|preenchidas=...|data=...}}',
    descriptionPt: 'Registra preenchimento automático de títulos e metadados de citações por robô bibliográfico.',
    descriptionEn: 'Logs automated expansion of bare URLs and citation metadata by a reference bot.',
    snippetPt: '{{Bot-referências|bot=RefFillBot|preenchidas=6 citações completadas|data={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
    snippetEn: '{{Bot-refs|bot=RefFillBot|filled=6 bare citations expanded|date={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
  },
  {
    id: 'bot-desambiguacao',
    category: 'bots',
    name: '{{Bot-desambiguação}}',
    syntax: '{{Bot-desambiguação|bot=...|ligações=...|alvo=...}}',
    descriptionPt: 'Sinaliza revisão automática de ligações internas que apontavam para páginas de desambiguação.',
    descriptionEn: 'Flags automated resolution or reporting of internal links targeting disambiguation pages.',
    snippetPt: '{{Bot-desambiguação|bot=DabBot|ligações=3 ligações ajustadas|alvo=[[Artigo específico]]}}',
    snippetEn: '{{Bot-dab|bot=DabBot|links=3 links resolved|target=[[Specific article]]}}',
  },
  // === Novas pré-definições administrativas (governança, moderação e transwiki) ===
  {
    id: 'aviso-teste',
    category: 'admin',
    name: '{{Aviso-teste}}',
    syntax: '{{Aviso-teste|página=...|orientação=...}}',
    descriptionPt: 'Orienta novos editores após edição experimental em artigo, indicando a página de testes.',
    descriptionEn: 'Gently informs newcomers about test edits in articles and points them to the sandbox.',
    snippetPt: '{{Aviso-teste|página=[[Exemplo]]|orientação=Utilize a [[Ajuda:Página de testes]] para ensaios de formatação}}',
    snippetEn: '{{Uw-test1|page=[[Example]]|guidance=Please use the [[Help:Sandbox]] for test edits}}',
  },
  {
    id: 'protegida-criacao',
    category: 'admin',
    name: '{{Página protegida por criação}}',
    syntax: '{{Página protegida por criação|motivo=...|administrador=...}}',
    descriptionPt: 'Indica que o título está bloqueado contra recriação após eliminações sucessivas (Salt).',
    descriptionEn: 'Indicates that a page title has been creation-protected (salted) following repeated deletions.',
    snippetPt: '{{Página protegida por criação|motivo=Recriações sucessivas após consenso de eliminação|administrador=Administração}}',
    snippetEn: '{{Salt|reason=Repeated recreation after deletion consensus|admin=Administration}}',
  },
  {
    id: 'er-repetido',
    category: 'admin',
    name: '{{ER-repetido}}',
    syntax: '{{ER-repetido|processo=...|observação=...}}',
    descriptionPt: 'Solicita eliminação rápida de conteúdo idêntico já eliminado por decisão anterior (critério G4).',
    descriptionEn: 'Requests speedy deletion of substantially identical reposted material previously deleted (CSD G4).',
    snippetPt: '{{ER-repetido|processo=PE/2026/018|observação=Recriação idêntica sem novos argumentos ou fontes}}',
    snippetEn: '{{Db-g4|process=AfD/2026/018|note=Substantially identical repost of previously deleted content}}',
  },
  {
    id: 'er-sem-sentido',
    category: 'admin',
    name: '{{ER-conteúdo não enciclopédico}}',
    syntax: '{{ER-conteúdo não enciclopédico|observação=...}}',
    descriptionPt: 'Marca texto incoerente ou sem sentido lógico para eliminação imediata (critério G1).',
    descriptionEn: 'Flags patent nonsense or incoherent text for speedy deletion (CSD G1).',
    snippetPt: '{{ER-conteúdo não enciclopédico|observação=Sequência aleatória ou texto inteiramente incoerente}}',
    snippetEn: '{{Db-g1|note=Patent nonsense lacking coherent meaning}}',
  },
  {
    id: 'er-pagina-vazia',
    category: 'admin',
    name: '{{ER-página vazia}}',
    syntax: '{{ER-página vazia|observação=...}}',
    descriptionPt: 'Solicita remoção rápida de artigo sem corpo textual ou composto apenas de ligações soltas (critério A3).',
    descriptionEn: 'Requests speedy deletion of an article with no meaningful text content (CSD A3).',
    snippetPt: '{{ER-página vazia|observação=Artigo sem texto informativo além do título ou categorias}}',
    snippetEn: '{{Db-a3|note=Article contains no body text beyond headings or external links}}',
  },
  {
    id: 'er-mudanca-dominio',
    category: 'admin',
    name: '{{ER-mudança de domínio}}',
    syntax: '{{ER-mudança de domínio|alvo=...|observação=...}}',
    descriptionPt: 'Marca página dependente de outra inexistente ou eliminada para limpeza técnica (critério G8).',
    descriptionEn: 'Flags orphaned subpage or talk page dependent on a nonexistent/deleted target (CSD G8).',
    snippetPt: '{{ER-mudança de domínio|alvo=[[Página removida]]|observação=Subpágina ou discussão órfã sem página principal}}',
    snippetEn: '{{Db-g8|target=[[Deleted page]]|note=Dependent subpage or talk page whose parent no longer exists}}',
  },
  {
    id: 'mover-wikcionario',
    category: 'admin',
    name: '{{Mover para Wikcionário}}',
    syntax: '{{Mover para Wikcionário|termo=...|motivo=...}}',
    descriptionPt: 'Propõe transferência de verbete puramente lexical para o Wikcionário.',
    descriptionEn: 'Proposes transwiki transfer of a purely lexical entry to Wiktionary.',
    snippetPt: '{{Mover para Wikcionário|termo={{PAGENAME}}|motivo=Conteúdo restrito à definição dicionarística}}',
    snippetEn: '{{Move to Wiktionary|term={{PAGENAME}}|reason=Entry covers only dictionary definitions}}',
  },
  {
    id: 'mover-wikilivros',
    category: 'admin',
    name: '{{Mover para Wikilivros}}',
    syntax: '{{Mover para Wikilivros|título=...|motivo=...}}',
    descriptionPt: 'Recomenda transwiki de guia passo a passo ou apostila didática para o Wikilivros.',
    descriptionEn: 'Recommends moving a how-to manual or textbook module to Wikibooks.',
    snippetPt: '{{Mover para Wikilivros|título={{PAGENAME}}|motivo=Formato de manual prático e tutorial}}',
    snippetEn: '{{Move to Wikibooks|title={{PAGENAME}}|reason=Instructional textbook or step-by-step guide}}',
  },
  {
    id: 'mover-wikinoticias',
    category: 'admin',
    name: '{{Mover para Wikinotícias}}',
    syntax: '{{Mover para Wikinotícias|título=...|motivo=...}}',
    descriptionPt: 'Indica transferência de relato jornalístico pontual para o Wikinotícias.',
    descriptionEn: 'Proposes moving time-bound breaking news reporting to Wikinews.',
    snippetPt: '{{Mover para Wikinotícias|título={{PAGENAME}}|motivo=Cobertura noticiosa factual sem síntese enciclopédica}}',
    snippetEn: '{{Move to Wikinews|title={{PAGENAME}}|reason=News report better suited for a journalism sister project}}',
  },
  {
    id: 'mover-wikiquote',
    category: 'admin',
    name: '{{Mover para Wikiquote}}',
    syntax: '{{Mover para Wikiquote|título=...|motivo=...}}',
    descriptionPt: 'Propõe deslocamento de coletânea extensa de citações e provérbios para o Wikiquote.',
    descriptionEn: 'Proposes moving an extensive list of quotations or aphorisms to Wikiquote.',
    snippetPt: '{{Mover para Wikiquote|título={{PAGENAME}}|motivo=Acervo composto predominantemente por citações}}',
    snippetEn: '{{Move to Wikiquote|title={{PAGENAME}}|reason=Page consists primarily of collected quotations}}',
  },
  {
    id: 'mover-wikisource',
    category: 'admin',
    name: '{{Mover para Wikisource}}',
    syntax: '{{Mover para Wikisource|obra=...|motivo=...}}',
    descriptionPt: 'Sugere transferência de documento histórico integral ou texto fonte em domínio público ao Wikisource.',
    descriptionEn: 'Suggests moving full primary-source documents in the public domain to Wikisource.',
    snippetPt: '{{Mover para Wikisource|obra={{PAGENAME}}|motivo=Texto integral de documento histórico em domínio público}}',
    snippetEn: '{{Move to Wikisource|work={{PAGENAME}}|reason=Full verbatim primary source in the public domain}}',
  },
  {
    id: 'usuario-renomeado',
    category: 'admin',
    name: '{{Renomeado}}',
    syntax: '{{Renomeado|antigo=...|novo=...|data=...}}',
    descriptionPt: 'Registra mudança oficial de nome de usuário para preservar atribuição e rastreabilidade.',
    descriptionEn: 'Documents an official account rename for attribution continuity.',
    snippetPt: '{{Renomeado|antigo=EditorAntigo|novo=EditorAtual|data={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
    snippetEn: '{{User renamed|old=FormerHandle|new=CurrentHandle|date={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
  },
  {
    id: 'usuario-ausente',
    category: 'admin',
    name: '{{Usuário ausente}}',
    syntax: '{{Usuário ausente|retorno=...|motivo=...}}',
    descriptionPt: 'Informa pausa temporária de colaborador ou administrador (wikiférias).',
    descriptionEn: 'Signals a temporary contributor or administrator wikibreak.',
    snippetPt: '{{Usuário ausente|retorno=Próximo mês|motivo=Pausa programada de edições}}',
    snippetEn: '{{Wikibreak|return=Next month|reason=Scheduled editing break}}',
  },
  {
    id: 'usuario-ativo',
    category: 'admin',
    name: '{{Usuário ativo}}',
    syntax: '{{Usuário ativo|área=...|disponibilidade=...}}',
    descriptionPt: 'Indica conta de editor ou moderador disponível para revisões e atendimento na comunidade.',
    descriptionEn: 'Displays active status and editorial focus areas on a contributor user page.',
    snippetPt: '{{Usuário ativo|área=Patrulha e revisão de fontes|disponibilidade=Diária}}',
    snippetEn: '{{Active user|area=Recent changes patrol and source review|availability=Daily}}',
  },
  {
    id: 'bot-autorizado',
    category: 'admin',
    name: '{{Bot autorizado}}',
    syntax: '{{Bot autorizado|operador=...|função=...|aprovação=...}}',
    descriptionPt: 'Identifica oficialmente uma conta automatizada com bandeira de robô aprovada.',
    descriptionEn: 'Identifies an approved automated bot account, its maintainer, and authorized tasks.',
    snippetPt: '{{Bot autorizado|operador=Equipe Técnica|função=Padronização de referências e arquivamento|aprovação=Aprovado pela burocracia}}',
    snippetEn: '{{Bot flag|operator=Technical Team|task=Citation formatting and archival|approval=Approved by bureaucrats}}',
  },
  {
    id: 'supressor-contas',
    category: 'admin',
    name: '{{Supressor}}',
    syntax: '{{Supressor|escopo=...|contato=...}}',
    descriptionPt: 'Identifica conta com privilégio de supressão (Oversight) para ocultação de dados sensíveis.',
    descriptionEn: 'Identifies an oversighter authorized to suppress sensitive private information from logs.',
    snippetPt: '{{Supressor|escopo=Remoção de dados pessoais expostos e difamação grave|contato=Canal confidencial}}',
    snippetEn: '{{Oversighter|scope=Suppression of private data and severe privacy violations|contact=Confidential queue}}',
  },
  {
    id: 'pendente-revisao',
    category: 'admin',
    name: '{{Pendente de revisão}}',
    syntax: '{{Pendente de revisão|versão=...|motivo=...}}',
    descriptionPt: 'Sinaliza alterações recentes aguardando validação editorial antes de publicação estável.',
    descriptionEn: 'Indicates pending changes awaiting reviewer approval under FlaggedRevs/Pending Changes.',
    snippetPt: '{{Pendente de revisão|versão=Última edição|motivo=Verificação de fontes e conformidade antes da aprovação}}',
    snippetEn: '{{Pending review|revision=Latest edit|reason=Awaiting reviewer confirmation of sources}}',
  },
  {
    id: 'bloqueio-global',
    category: 'admin',
    name: '{{Bloqueio global}}',
    syntax: '{{Bloqueio global|motivo=...|validade=...}}',
    descriptionPt: 'Registra bloqueio aplicado em toda a rede de projetos por stewards.',
    descriptionEn: 'Documents a global account lock or block enforced across all network wikis.',
    snippetPt: '{{Bloqueio global|motivo=Abuso coordenado entre projetos|validade=Indeterminada}}',
    snippetEn: '{{Global block|reason=Cross-wiki coordinated abuse|expiry=Indefinite}}',
  },
  {
    id: 'lista-discussao-cabecalho',
    category: 'admin',
    name: '{{Lista de discussão}}',
    syntax: '{{Lista de discussão|página=...|regras=...}}',
    descriptionPt: 'Exibe cabeçalho padrão de etiqueta, assinatura e arquivamento em páginas de discussão.',
    descriptionEn: 'Displays standard talk page etiquette, signing instructions, and thread guidelines.',
    snippetPt: '{{Lista de discussão|página={{PAGENAME}}|regras=Mantenha o foco no verbete, assine com ~~~~ e presuma boa-fé}}',
    snippetEn: '{{Discussion header|page={{PAGENAME}}|rules=Stay focused on article improvements, sign with ~~~~, and assume good faith}}',
  },
  {
    id: 'historico-fusao',
    category: 'admin',
    name: '{{Histórico de fusão}}',
    syntax: '{{Histórico de fusão|origem=...|data=...}}',
    descriptionPt: 'Registra atribuição histórica de conteúdo incorporado via fusão de outro artigo.',
    descriptionEn: 'Provides required attribution history when content was merged from another article.',
    snippetPt: '{{Histórico de fusão|origem=[[Verbete secundário]]|data={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
    snippetEn: '{{Merged-from|source=[[Secondary article]]|date={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
  },
  // === Novas pré-definições não administrativas ===
  {
    id: 'mapa-necessario',
    category: 'notices',
    name: '{{Mapa necessário}}',
    syntax: '{{Mapa necessário|região=...|assunto=...}}',
    descriptionPt: 'Solicita inclusão de mapa cartográfico ou de localização para ilustrar o tema.',
    descriptionEn: 'Requests a geographic or locator map to illustrate the article.',
    snippetPt: '{{Mapa necessário|região=América do Sul|assunto=Delimitação territorial e hidrografia}}',
    snippetEn: '{{Map requested|region=International|subject=Territorial boundaries and locator map}}',
  },
  {
    id: 'diagrama-necessario',
    category: 'notices',
    name: '{{Diagrama necessário}}',
    syntax: '{{Diagrama necessário|tema=...}}',
    descriptionPt: 'Solicita criação de esquema visual ou diagrama explicativo vetorial.',
    descriptionEn: 'Requests an explanatory schematic diagram or vector illustration.',
    snippetPt: '{{Diagrama necessário|tema=Esquema do funcionamento ou estrutura}}',
    snippetEn: '{{Diagram requested|topic=Structural or process schematic}}',
  },
  {
    id: 'audio-necessario',
    category: 'notices',
    name: '{{Áudio necessário}}',
    syntax: '{{Áudio necessário|tipo=...|idioma=...}}',
    descriptionPt: 'Solicita gravação de áudio de pronúncia, trecho sonoro ou artigo falado.',
    descriptionEn: 'Requests a spoken audio recording or pronunciation sample for the page.',
    snippetPt: '{{Áudio necessário|tipo=Pronúncia e leitura do verbete|idioma=Português}}',
    snippetEn: '{{Audio requested|type=Pronunciation sample|language=English}}',
  },
  {
    id: 'tom-jornalistico',
    category: 'notices',
    name: '{{Tom jornalístico}}',
    syntax: '{{Tom jornalístico|data=...}}',
    descriptionPt: 'Alerta que o texto foi redigido em estilo de comunicado à imprensa ou reportagem, exigindo tom enciclopédico.',
    descriptionEn: 'Flags prose written like a press release or news bulletin requiring encyclopedic neutralization.',
    snippetPt: '{{Tom jornalístico|data={{CURRENTMONTHNAME}} de {{CURRENTYEAR}}}}',
    snippetEn: '{{News release|date={{CURRENTMONTHNAME}} {{CURRENTYEAR}}}}',
  },
  {
    id: 'mais-citacoes-secao',
    category: 'notices',
    name: '{{Mais citações de seção}}',
    syntax: '{{Mais citações de seção|seção=...|data=...}}',
    descriptionPt: 'Solicita referências adicionais especificamente dentro da seção indicada.',
    descriptionEn: 'Requests additional citations to reliable sources within a specific section.',
    snippetPt: '{{Mais citações de seção|seção=Esta seção|data={{CURRENTMONTHNAME}} de {{CURRENTYEAR}}}}',
    snippetEn: '{{More citations needed section|section=This section|date={{CURRENTMONTHNAME}} {{CURRENTYEAR}}}}',
  },
  {
    id: 'secao-sem-fontes',
    category: 'notices',
    name: '{{Seção sem fontes}}',
    syntax: '{{Seção sem fontes|data=...}}',
    descriptionPt: 'Sinaliza que a seção atual não possui nenhuma referência bibliográfica.',
    descriptionEn: 'Flags a section that contains no inline citations or bibliographic sources at all.',
    snippetPt: '{{Seção sem fontes|data={{CURRENTMONTHNAME}} de {{CURRENTYEAR}}}}',
    snippetEn: '{{Unreferenced section|date={{CURRENTMONTHNAME}} {{CURRENTYEAR}}}}',
  },
  {
    id: 'excesso-citacoes',
    category: 'notices',
    name: '{{Excesso de citações}}',
    syntax: '{{Excesso de citações|observação=...}}',
    descriptionPt: 'Recomenda consolidar cadeias excessivas de notas em uma mesma frase (overcitation).',
    descriptionEn: 'Flags excessive inline citation clutter where fewer consolidated references suffice.',
    snippetPt: '{{Excesso de citações|observação=Consolide citações redundantes em notas sintéticas}}',
    snippetEn: '{{Over-cited|note=Consolidate redundant stacked citations for readability}}',
  },
  {
    id: 'exemplo-unico',
    category: 'notices',
    name: '{{Exemplo único}}',
    syntax: '{{Exemplo único|observação=...}}',
    descriptionPt: 'Adverte contra acúmulo indiscriminado de exemplos triviais em vez de síntese analítica.',
    descriptionEn: 'Warns against indiscriminate lists of examples replacing encyclopedic summary.',
    snippetPt: '{{Exemplo único|observação=Substitua listas extensas de exemplos por síntese em prosa}}',
    snippetEn: '{{Example farm|note=Replace indiscriminate example lists with concise prose summary}}',
  },
  {
    id: 'ver-tambem-secao',
    category: 'hatnotes',
    name: '{{Ver também seção}}',
    syntax: '{{Ver também seção|Artigo|Seção}}',
    descriptionPt: 'Indica seção específica de outro verbete como leitura complementar.',
    descriptionEn: 'Points readers to a specific section of another article for further reading.',
    snippetPt: '{{Ver também seção|Ciência|Método científico}}',
    snippetEn: '{{See also section|Science|Scientific method}}',
  },
  {
    id: 'distinguir2',
    category: 'hatnotes',
    name: '{{Distinguir2}}',
    syntax: '{{Distinguir2|texto explicativo de diferenciação}}',
    descriptionPt: 'Exibe nota de desambiguação com redação livre para distinguir termos homônimos.',
    descriptionEn: 'Displays a custom free-text hatnote distinguishing similarly named topics.',
    snippetPt: '{{Distinguir2|o conceito teórico descrito no artigo [[Modelo homônimo]]}}',
    snippetEn: '{{Distinguish2|the related theoretical concept covered in [[Homonymous model]]}}',
  },
  {
    id: 'redir-grafia',
    category: 'hatnotes',
    name: '{{Redirecionamento de grafia}}',
    syntax: '{{Redirecionamento de grafia|variante|título padrão}}',
    descriptionPt: 'Indica redirecionamento a partir de grafia regional, hífen alternativo ou norma ortográfica.',
    descriptionEn: 'Documents a redirect from an alternative regional or historical spelling.',
    snippetPt: '{{Redirecionamento de grafia|Grafia alternativa|Título padronizado}}',
    snippetEn: '{{R from alternative spelling|Alternative spelling|Standardized title}}',
  },
  {
    id: 'redir-sigla',
    category: 'hatnotes',
    name: '{{Redirecionamento de sigla}}',
    syntax: '{{Redirecionamento de sigla|sigla|nome por extenso}}',
    descriptionPt: 'Documenta que a entrada abreviada redireciona para o nome completo da entidade ou conceito.',
    descriptionEn: 'Explains that an acronym or initialism redirects to the full title.',
    snippetPt: '{{Redirecionamento de sigla|ONU|Organização das Nações Unidas}}',
    snippetEn: '{{R from acronym|UN|United Nations}}',
  },
  {
    id: 'quadro-medalhas',
    category: 'boxes',
    name: '{{Quadro de medalhas}}',
    syntax: '{{Quadro de medalhas|título=...|1_país=...|1_ouro=...|1_prata=...|1_bronze=...}}',
    descriptionPt: 'Exibe quadro estruturado de medalhas esportivas por delegação com totalização automática.',
    descriptionEn: 'Displays a structured sports medal tally table with automatic medal totals per team.',
    snippetPt: '{{Quadro de medalhas|título=Quadro de medalhas|1_país=Brasil|1_ouro=3|1_prata=7|1_bronze=10|2_país=Portugal|2_ouro=1|2_prata=2|2_bronze=1}}',
    snippetEn: '{{Medals table|title=Medal table|1_country=Brazil|1_gold=3|1_silver=7|1_bronze=10|2_country=Portugal|2_gold=1|2_silver=2|2_bronze=1}}',
  },
  {
    id: 'classificacao-etaria',
    category: 'boxes',
    name: '{{Classificação etária}}',
    syntax: '{{Classificação etária|sistema|faixa}}',
    descriptionPt: 'Exibe selo compacto em linha de classificação indicativa para jogos, filmes e séries.',
    descriptionEn: 'Displays an inline content rating badge for films, games, or broadcasts.',
    snippetPt: '{{Classificação etária|DJCTQ|12 anos}}',
    snippetEn: '{{Rating|ESRB|T}}',
  },
  {
    id: 'nota-pronuncia',
    category: 'boxes',
    name: '{{Nota de pronúncia}}',
    syntax: '{{Nota de pronúncia|fonética|idioma}}',
    descriptionPt: 'Apresenta guia acessível de pronúncia em linha ao lado de nomes próprios ou estrangeirismos.',
    descriptionEn: 'Displays an accessible pronunciation respelling guide inline beside proper nouns.',
    snippetPt: '{{Nota de pronúncia|vi-qui-pé-di-a|pt}}',
    snippetEn: '{{Respell|WIK-ih-PEE-dee-ə|en}}',
  },
  {
    id: 'linha-do-tempo-vertical',
    category: 'boxes',
    name: '{{Linha do tempo vertical}}',
    syntax: '{{Linha do tempo vertical|título=...|1_ano=...|1_evento=...|2_ano=...|2_evento=...}}',
    descriptionPt: 'Renderiza cronologia vertical estruturada com marcos e descrições breves.',
    descriptionEn: 'Renders a structured vertical timeline of historical dates and events.',
    snippetPt: '{{Linha do tempo vertical|título=Marcos principais|1_ano=1995|1_evento=Fundação inicial|2_ano=2001|2_evento=Expansão nacional|3_ano=2026|3_evento=Consolidação digital}}',
    snippetEn: '{{Vertical timeline|title=Key milestones|1_year=1995|1_event=Initial founding|2_year=2001|2_event=National expansion|3_year=2026|3_event=Digital milestone}}',
  },
  {
    id: 'coordenadas-em-linha',
    category: 'boxes',
    name: '{{Coordenadas em linha}}',
    syntax: '{{Coordenadas em linha|lat|lon|rótulo}}',
    descriptionPt: 'Insere marcador geográfico compacto diretamente no corpo do parágrafo ou tabela.',
    descriptionEn: 'Renders compact inline geographic coordinates inside article prose or tables.',
    snippetPt: '{{Coordenadas em linha|-23.5505|-46.6333|Centro histórico}}',
    snippetEn: '{{Coord inline|51.5072|-0.1276|Historic center}}',
  },
  {
    id: 'citar-arxiv',
    category: 'citations',
    name: '{{Citar arXiv}}',
    syntax: '{{Citar arXiv|autor=...|título=...|arxiv=...|ano=...}}',
    descriptionPt: 'Formata citação científica de pré-impressão indexada no repositório arXiv.',
    descriptionEn: 'Formats a scientific citation for a preprint archived in arXiv.',
    snippetPt: '{{Citar arXiv|autor=Silva, A. B.|título=Estruturas algébricas aplicadas|arxiv=2601.01234|ano=2026}}',
    snippetEn: '{{Cite arXiv|author=Smith, J. R.|title=Applied algebraic structures|arxiv=2601.01234|year=2026}}',
  },
  {
    id: 'citar-biorxiv',
    category: 'citations',
    name: '{{Citar bioRxiv}}',
    syntax: '{{Citar bioRxiv|autor=...|título=...|biorxiv=...|ano=...}}',
    descriptionPt: 'Referencia pré-publicação nas áreas de biologia e ciências da vida no repositório bioRxiv.',
    descriptionEn: 'Cites a life-sciences preprint hosted on bioRxiv.',
    snippetPt: '{{Citar bioRxiv|autor=Costa, M. L.|título=Genômica comparada em ecossistemas tropicais|biorxiv=2026.05.12.501234|ano=2026}}',
    snippetEn: '{{Cite bioRxiv|author=Taylor, L. M.|title=Comparative genomics in tropical ecosystems|biorxiv=2026.05.12.501234|year=2026}}',
  },
  {
    id: 'citar-relatorio-tecnico',
    category: 'citations',
    name: '{{Citar relatório técnico}}',
    syntax: '{{Citar relatório técnico|autor=...|título=...|instituição=...|código=...|ano=...|url=...}}',
    descriptionPt: 'Cita relatório técnico, boletim institucional ou documento de pesquisa oficial.',
    descriptionEn: 'Formats a citation for a technical report, white paper, or institutional research bulletin.',
    snippetPt: '{{Citar relatório técnico|autor=Equipe de Pesquisa|título=Diagnóstico Ambiental Anual|instituição=Instituto Técnico|código=RT-2026-09|ano=2026|url=https://exemplo.org/relatorio}}',
    snippetEn: '{{Cite tech report|author=Research Group|title=Annual Technical Assessment|institution=Technical Institute|number=TR-2026-09|year=2026|url=https://example.org/report}}',
  },
  {
    id: 'info-constelacao',
    category: 'infoboxes',
    name: '{{Info/Constelação}}',
    syntax: '{{Info/Constelação|nome=...|abreviação=...|ascensão_reta=...|declinação=...|estrela_mais_brilhante=...}}',
    descriptionPt: 'Infobox astronômica para constelações celestes, coordenadas e estrelas principais.',
    descriptionEn: 'Astronomical infobox for celestial constellations, coordinates, and brightest stars.',
    snippetPt: '{{Info/Constelação|nome=Cruzeiro do Sul|abreviação=Cru|ascensão_reta=12h|declinação=-60°|estrela_mais_brilhante=Acrux}}',
    snippetEn: '{{Infobox constellation|name=Crux|abbreviation=Cru|ra=12h|dec=-60°|brightest_star=Acrux}}',
  },
  {
    id: 'info-bairro',
    category: 'infoboxes',
    name: '{{Info/Bairro}}',
    syntax: '{{Info/Bairro|nome=...|cidade=...|estado=...|população=...|área=...}}',
    descriptionPt: 'Infobox geográfica para bairros, distritos urbanos e zonas administrativas locais.',
    descriptionEn: 'Geographic infobox for urban neighborhoods, districts, and boroughs.',
    snippetPt: '{{Info/Bairro|nome=Centro|cidade=São Paulo|estado=São Paulo|população=430.000 hab.|área=26,2 km²}}',
    snippetEn: '{{Infobox neighborhood|name=Greenwich Village|city=New York City|state=New York|area=1.6 km²}}',
  },
  {
    id: 'bot-arquivo',
    category: 'bots',
    name: '{{Bot-arquivo}}',
    syntax: '{{Bot-arquivo|bot=...|links=...|data=...}}',
    descriptionPt: 'Registra inserção automática de cópias arquivadas (Wayback Machine / Perma) em ligações externas.',
    descriptionEn: 'Logs automated addition of web-archive fallback snapshots to external references.',
    snippetPt: '{{Bot-arquivo|bot=InternetArchiveBot|links=5 ligações arquivadas|data={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
    snippetEn: '{{Bot-archive|bot=InternetArchiveBot|links=5 external URLs archived|date={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
  },
  {
    id: 'bot-imagens',
    category: 'bots',
    name: '{{Bot-imagens}}',
    syntax: '{{Bot-imagens|bot=...|arquivos=...|ação=...}}',
    descriptionPt: 'Indica verificação automatizada de metadados, resolução ou licença de arquivos multimídia.',
    descriptionEn: 'Flags automated bot auditing of media file metadata, resolution, or licensing tags.',
    snippetPt: '{{Bot-imagens|bot=MediaBot|arquivos=2 arquivos verificados|ação=Metadados e licença conferidos}}',
    snippetEn: '{{Bot-images|bot=MediaBot|files=2 files checked|action=Metadata and license verified}}',
  },
  {
    id: 'bot-interwiki',
    category: 'bots',
    name: '{{Bot-interwiki}}',
    syntax: '{{Bot-interwiki|bot=...|idiomas=...|item=...}}',
    descriptionPt: 'Registra sincronização automática de ligações interlinguísticas com base de conhecimento central.',
    descriptionEn: 'Records automated synchronization of interlanguage sitelinks with a central knowledge graph.',
    snippetPt: '{{Bot-interwiki|bot=InterwikiBot|idiomas=14 idiomas sincronizados|item=Q42}}',
    snippetEn: '{{Bot-interwiki|bot=InterwikiBot|languages=14 language links synced|item=Q42}}',
  },
  // === Novas pré-definições administrativas (eliminação, permissões e avisos) ===
  {
    id: 'er-recriacao-banido',
    category: 'admin',
    name: '{{ER-usuário banido}}',
    syntax: '{{ER-usuário banido|conta=...|observação=...}}',
    descriptionPt: 'Solicita eliminação rápida de página criada por conta banida ou bloqueada contornando sanção (critério G5).',
    descriptionEn: 'Requests speedy deletion of creations made by banned or blocked users in evasion of sanctions (CSD G5).',
    snippetPt: '{{ER-usuário banido|conta=Conta Sancionada|observação=Página criada em contorno a bloqueio vigente}}',
    snippetEn: '{{Db-g5|account=SanctionedUser|note=Page created in evasion of an active block or ban}}',
  },
  {
    id: 'er-redir-quebrado',
    category: 'admin',
    name: '{{ER-redirecionamento quebrado}}',
    syntax: '{{ER-redirecionamento quebrado|alvo=...|observação=...}}',
    descriptionPt: 'Marca redirecionamento que aponta para página inexistente ou eliminada (critério R1).',
    descriptionEn: 'Flags a broken redirect pointing to a nonexistent or deleted target page (CSD R1).',
    snippetPt: '{{ER-redirecionamento quebrado|alvo=[[Página removida]]|observação=Redirecionamento sem destino válido}}',
    snippetEn: '{{Db-r1|target=[[Deleted page]]|note=Redirect points to a nonexistent page}}',
  },
  {
    id: 'er-categoria-vazia',
    category: 'admin',
    name: '{{ER-categoria vazia}}',
    syntax: '{{ER-categoria vazia|observação=...}}',
    descriptionPt: 'Indica categoria vazia sem páginas ou subcategorias associadas há vários dias (critério C1).',
    descriptionEn: 'Flags an unpopulated empty category containing no pages or subcategories (CSD C1).',
    snippetPt: '{{ER-categoria vazia|observação=Categoria deserta sem verbetes ou subcategorias associadas}}',
    snippetEn: '{{Db-c1|note=Unpopulated empty category with no listed articles}}',
  },
  {
    id: 'er-arquivo-duplicado',
    category: 'admin',
    name: '{{ER-arquivo duplicado}}',
    syntax: '{{ER-arquivo duplicado|original=...|observação=...}}',
    descriptionPt: 'Solicita remoção rápida de mídia redundante idêntica a outro arquivo existente (critério F1).',
    descriptionEn: 'Requests speedy deletion of a redundant media file identical to an existing copy (CSD F1).',
    snippetPt: '{{ER-arquivo duplicado|original=[[Ficheiro:Original.png]]|observação=Cópia exata com menor ou igual resolução}}',
    snippetEn: '{{Db-f1|original=[[File:Original.png]]|note=Exact duplicate of an existing file}}',
  },
  {
    id: 'er-arquivo-sem-licenca',
    category: 'admin',
    name: '{{ER-sem licença}}',
    syntax: '{{ER-sem licença|prazo=...|observação=...}}',
    descriptionPt: 'Marca arquivo multimídia enviado sem indicação verificável de autoria ou licença livre (critério F4).',
    descriptionEn: 'Flags an uploaded file lacking verifiable licensing or copyright information (CSD F4).',
    snippetPt: '{{ER-sem licença|prazo=7 dias|observação=Ausência de declaração de licença livre ou domínio público}}',
    snippetEn: '{{Db-f4|deadline=7 days|note=Missing verifiable free license or public domain status}}',
  },
  {
    id: 'aviso-vandalismo-final',
    category: 'admin',
    name: '{{Aviso-vandalismo4}}',
    syntax: '{{Aviso-vandalismo4|página=...|observação=...}}',
    descriptionPt: 'Último aviso formal antes de bloqueio de conta por edições destrutivas reiteradas.',
    descriptionEn: 'Final formal warning prior to account block for repeated unconstructive edits.',
    snippetPt: '{{Aviso-vandalismo4|página=[[Exemplo]]|observação=Nova alteração destrutiva resultará em suspensão imediata}}',
    snippetEn: '{{Uw-vandalism4|page=[[Example]]|note=Further unconstructive edits will result in an immediate block}}',
  },
  {
    id: 'aviso-remocao-conteudo',
    category: 'admin',
    name: '{{Aviso-remoção}}',
    syntax: '{{Aviso-remoção|página=...|orientação=...}}',
    descriptionPt: 'Adverte usuário que removeu trechos relevantes ou referências sem justificativa no sumário.',
    descriptionEn: 'Reminds a contributor not to blank valid encyclopedic sections without explanation.',
    snippetPt: '{{Aviso-remoção|página=[[Exemplo]]|orientação=Justifique remoções de conteúdo no sumário ou página de discussão}}',
    snippetEn: '{{Uw-delete1|page=[[Example]]|guidance=Please explain content removals in the edit summary or talk page}}',
  },
  {
    id: 'aviso-guerra-edicoes',
    category: 'admin',
    name: '{{Aviso-guerra de edições}}',
    syntax: '{{Aviso-guerra de edições|página=...|observação=...}}',
    descriptionPt: 'Notifica editores envolvidos em reversões sucessivas sobre a regra das três reversões (3RR).',
    descriptionEn: 'Cautions editors engaged in repeated reverts about edit warring and the 3RR policy.',
    snippetPt: '{{Aviso-guerra de edições|página=[[Exemplo]]|observação=Interrompa as reversões e busque consenso na discussão}}',
    snippetEn: '{{Uw-ew|page=[[Example]]|note=Stop reverting and seek consensus on the talk page}}',
  },
  {
    id: 'revisor-edicoes',
    category: 'admin',
    name: '{{Revisor}}',
    syntax: '{{Revisor|escopo=...|desde=...}}',
    descriptionPt: 'Identifica colaborador com permissão de revisor de páginas novas e edições pendentes.',
    descriptionEn: 'Identifies an editor granted Reviewer permissions for pending changes and new pages.',
    snippetPt: '{{Revisor|escopo=Validação de edições pendentes e páginas novas|desde=2026}}',
    snippetEn: '{{Reviewer|scope=Pending changes validation and new-page patrol|since=2026}}',
  },
  {
    id: 'patrulhador-paginas',
    category: 'admin',
    name: '{{Patrulhador}}',
    syntax: '{{Patrulhador|fila=...|desde=...}}',
    descriptionPt: 'Sinaliza conta credenciada na patrulha de mudanças recentes e combate a vandalismo.',
    descriptionEn: 'Identifies an accredited Recent Changes Patroller monitoring edits and vandalism.',
    snippetPt: '{{Patrulhador|fila=Mudanças recentes e páginas novas|desde=2026}}',
    snippetEn: '{{Patroller|queue=Recent changes and new page triage|since=2026}}',
  },
  {
    id: 'isento-bloqueio-ip',
    category: 'admin',
    name: '{{Isento de bloqueio de IP}}',
    syntax: '{{Isento de bloqueio de IP|motivo=...|validade=...}}',
    descriptionPt: 'Registra concessão administrativa de isenção de bloqueio de IP (IPBE) para conta legítima.',
    descriptionEn: 'Documents administrative IP Block Exemption (IPBE) granted to a verified account.',
    snippetPt: '{{Isento de bloqueio de IP|motivo=Faixa de IP compartilhada sob restrição de intervalo|validade=Ativa}}',
    snippetEn: '{{IP block exempt|reason=Shared range affected by collateral range block|status=Active}}',
  },
  {
    id: 'protegida-movimentacao',
    category: 'admin',
    name: '{{Proteção de movimentação}}',
    syntax: '{{Proteção de movimentação|nível=...|motivo=...}}',
    descriptionPt: 'Indica que a página pode ser editada normalmente, mas teve a renomeação bloqueada.',
    descriptionEn: 'Indicates that moving/renaming the page title is restricted while editing remains open.',
    snippetPt: '{{Proteção de movimentação|nível=Administradores|motivo=Estabilidade de título após consenso}}',
    snippetEn: '{{Move protected|level=Administrators|reason=Title stability established by consensus}}',
  },
  {
    id: 'conflito-edicao',
    category: 'admin',
    name: '{{Conflito de edição}}',
    syntax: '{{Conflito de edição|observação=...}}',
    descriptionPt: 'Etiqueta em discussões para sinalizar que a resposta foi enviada após conflito simultâneo.',
    descriptionEn: 'Talk-page marker noting a reply was posted after encountering an edit conflict.',
    snippetPt: '{{Conflito de edição|observação=Respondido simultaneamente ao comentário anterior}}',
    snippetEn: '{{Edit conflict|note=Posted concurrently with the preceding comment}}',
  },
  // === Novas pré-definições não administrativas ===
  {
    id: 'idioma-estrangeiro',
    category: 'notices',
    name: '{{Não está em português}}',
    syntax: '{{Não está em português|idioma=...|data=...}}',
    descriptionPt: 'Sinaliza página ou seção ainda redigida em outro idioma aguardando tradução.',
    descriptionEn: 'Flags an article or section written in another language that still requires translation.',
    snippetPt: '{{Não está em português|idioma=Inglês|data={{CURRENTMONTHNAME}} de {{CURRENTYEAR}}}}',
    snippetEn: '{{Not English|language=Portuguese|date={{CURRENTMONTHNAME}} {{CURRENTYEAR}}}}',
  },
  {
    id: 'fusao-secao',
    category: 'notices',
    name: '{{Fundir seção}}',
    syntax: '{{Fundir seção|alvo=...|motivo=...}}',
    descriptionPt: 'Propõe incorporar apenas uma seção específica deste artigo em outra página.',
    descriptionEn: 'Proposes merging a specific section of this page into another article.',
    snippetPt: '{{Fundir seção|alvo=[[Artigo de destino]]|motivo=Sobreposição temática entre seções}}',
    snippetEn: '{{Merge section|target=[[Target article]]|reason=Overlapping section scope}}',
  },
  {
    id: 'dividir-secao',
    category: 'notices',
    name: '{{Dividir seção}}',
    syntax: '{{Dividir seção|novo_artigo=...|motivo=...}}',
    descriptionPt: 'Sugere desmembrar uma seção extensa em um verbete próprio independente.',
    descriptionEn: 'Suggests spinning off an overgrown section into its own standalone article.',
    snippetPt: '{{Dividir seção|novo_artigo=[[Subtema derivado]]|motivo=Seção extensa com relevância autônoma}}',
    snippetEn: '{{Split section|target=[[Derived subtopic]]|reason=Detailed section merits standalone coverage}}',
  },
  {
    id: 'lista-cronologica',
    category: 'notices',
    name: '{{Ordem cronológica}}',
    syntax: '{{Ordem cronológica|observação=...}}',
    descriptionPt: 'Solicita reorganização temporal dos itens ou parágrafos em sequência cronológica clara.',
    descriptionEn: 'Requests chronological reordering of events, releases, or historical sections.',
    snippetPt: '{{Ordem cronológica|observação=Ordene os acontecimentos do mais antigo para o mais recente}}',
    snippetEn: '{{Chronological|note=Reorder entries sequentially from earliest to latest}}',
  },
  {
    id: 'conteudo-oculto',
    category: 'notices',
    name: '{{Alerta de enredo}}',
    syntax: '{{Alerta de enredo|obra=...}}',
    descriptionPt: 'Adverte leitores de que a seção a seguir descreve revelações cruciais da trama.',
    descriptionEn: 'Notifies readers that the following section details key plot developments or endings.',
    snippetPt: '{{Alerta de enredo|obra=Obra literária ou audiovisual}}',
    snippetEn: '{{Spoiler warning|work=Literary or film narrative}}',
  },
  {
    id: 'autopublicado',
    category: 'notices',
    name: '{{Fontes autopublicadas}}',
    syntax: '{{Fontes autopublicadas|data=...}}',
    descriptionPt: 'Alerta para dependência excessiva de blogs, redes sociais ou publicações sem revisão editorial.',
    descriptionEn: 'Flags over-reliance on self-published blogs or non-peer-reviewed outlets.',
    snippetPt: '{{Fontes autopublicadas|data={{CURRENTMONTHNAME}} de {{CURRENTYEAR}}}}',
    snippetEn: '{{Self-published|date={{CURRENTMONTHNAME}} {{CURRENTYEAR}}}}',
  },
  {
    id: 'referencia-circular',
    category: 'notices',
    name: '{{Referência circular}}',
    syntax: '{{Referência circular|fonte=...}}',
    descriptionPt: 'Adverte que o texto cita espelhos ou fontes derivadas da própria enciclopédia.',
    descriptionEn: 'Warns that cited material mirrors or originates from this wiki itself (citogenesis).',
    snippetPt: '{{Referência circular|fonte=Substituir espelho por fonte primária ou acadêmica independente}}',
    snippetEn: '{{Circular|source=Replace wiki mirror with an independent published source}}',
  },
  {
    id: 'sobre-distinguir',
    category: 'hatnotes',
    name: '{{Sobre-distinguir}}',
    syntax: '{{Sobre-distinguir|este tema|termo semelhante|Artigo homônimo}}',
    descriptionPt: 'Combina explicação do escopo atual com desambiguação para termo parecido.',
    descriptionEn: 'Combines an About scope note with a Distinguish hatnote in one line.',
    snippetPt: '{{Sobre-distinguir|o conceito físico|a unidade homônima|Artigo homônimo}}',
    snippetEn: '{{About-distinguish|the physical concept|the similar unit|Homonymous article}}',
  },
  {
    id: 'ver-portal',
    category: 'hatnotes',
    name: '{{Ver portal}}',
    syntax: '{{Ver portal|Nome do Portal}}',
    descriptionPt: 'Nota no topo do artigo ou seção indicando o portal temático correspondente.',
    descriptionEn: 'Top-of-section hatnote directing readers to a related thematic Portal.',
    snippetPt: '{{Ver portal|Ciência e Tecnologia}}',
    snippetEn: '{{Portal hatnote|Science and Technology}}',
  },
  {
    id: 'redir-plural',
    category: 'hatnotes',
    name: '{{Redirecionamento de plural}}',
    syntax: '{{Redirecionamento de plural|plural|singular}}',
    descriptionPt: 'Documenta redirecionamento da forma no plural para o verbete no singular.',
    descriptionEn: 'Explains a redirect from a plural noun form to its singular main article.',
    snippetPt: '{{Redirecionamento de plural|Planetas|Planeta}}',
    snippetEn: '{{R from plural|Planets|Planet}}',
  },
  {
    id: 'redir-sinonimo',
    category: 'hatnotes',
    name: '{{Redirecionamento de sinônimo}}',
    syntax: '{{Redirecionamento de sinônimo|sinônimo|título principal}}',
    descriptionPt: 'Explica redirecionamento oriundo de termo sinônimo ou denominação equivalente.',
    descriptionEn: 'Documents a redirect from a synonymous title or equivalent term.',
    snippetPt: '{{Redirecionamento de sinônimo|Termo equivalente|Título principal}}',
    snippetEn: '{{R from synonym|Equivalent term|Main title}}',
  },
  {
    id: 'cifra-musical',
    category: 'boxes',
    name: '{{Notação musical}}',
    syntax: '{{Notação musical|nota|alteração}}',
    descriptionPt: 'Formata nomes de notas e acidentes musicais em linha com símbolos Unicode nítidos (♯, ♭, ♮).',
    descriptionEn: 'Formats musical pitch names and accidentals inline using clean sharps, flats, and naturals.',
    snippetPt: '{{Notação musical|Fá|#}}',
    snippetEn: '{{Music notation|F|#}}',
  },
  {
    id: 'formula-quimica',
    category: 'boxes',
    name: '{{Fórmula química}}',
    syntax: '{{Fórmula química|expressão}}',
    descriptionPt: 'Converte dígitos em subscritos químicos padronizados em linha (ex.: H₂SO₄, CO₂).',
    descriptionEn: 'Renders chemical formulas with clean Unicode subscripts inline (e.g., H₂SO₄, CO₂).',
    snippetPt: '{{Fórmula química|H2SO4}}',
    snippetEn: '{{Chem2|H2SO4}}',
  },
  {
    id: 'notacao-bra-ket',
    category: 'boxes',
    name: '{{Bra-ket}}',
    syntax: '{{Bra-ket|tipo|esquerda|direita}}',
    descriptionPt: 'Formata notação de Dirac em mecânica quântica (⟨ψ|φ⟩, |ψ⟩, ⟨φ|).',
    descriptionEn: 'Formats Dirac bra-ket quantum notation cleanly inline (⟨ψ|φ⟩, |ψ⟩, ⟨φ|).',
    snippetPt: '{{Bra-ket|braket|ψ|φ}}',
    snippetEn: '{{Bra-ket|braket|ψ|φ}}',
  },
  {
    id: 'tabela-periodica-mini',
    category: 'boxes',
    name: '{{Elemento químico}}',
    syntax: '{{Elemento químico|símbolo|número_atômico|nome}}',
    descriptionPt: 'Exibe etiqueta compacta com símbolo, número atômico e nome do elemento químico.',
    descriptionEn: 'Displays a compact inline chemical element badge with atomic number and symbol.',
    snippetPt: '{{Elemento químico|C|6|Carbono}}',
    snippetEn: '{{Element symbol|C|6|Carbon}}',
  },
  {
    id: 'coordenadas-dms',
    category: 'boxes',
    name: '{{Coord DMS}}',
    syntax: '{{Coord DMS|latG|latM|latS|N/S|lonG|lonM|lonS|E/W|rótulo}}',
    descriptionPt: 'Converte graus, minutos e segundos (DMS) em coordenadas geográficas clicáveis.',
    descriptionEn: 'Converts degrees, minutes, and seconds (DMS) into standardized geographic coordinates.',
    snippetPt: '{{Coord DMS|23|33|02|S|46|38|00|W|São Paulo}}',
    snippetEn: '{{Coord dms|51|30|26|N|0|7|39|W|London}}',
  },
  {
    id: 'pmc-ligacao',
    category: 'boxes',
    name: '{{PMC}}',
    syntax: '{{PMC|código}}',
    descriptionPt: 'Formata identificador bibliográfico em linha para artigos gratuitos no PubMed Central.',
    descriptionEn: 'Formats an inline PubMed Central (PMC) open-access article identifier.',
    snippetPt: '{{PMC|PMC7654321}}',
    snippetEn: '{{PMC|PMC7654321}}',
  },
  {
    id: 'citar-programa-tv',
    category: 'citations',
    name: '{{Citar programa de TV}}',
    syntax: '{{Citar programa de TV|título=...|emissora=...|episódio=...|data=...|url=...}}',
    descriptionPt: 'Cita programa televisivo, série documental ou transmissão jornalística exibida.',
    descriptionEn: 'Cites a television broadcast, serial episode, or documentary program.',
    snippetPt: '{{Citar programa de TV|título=Jornal da Ciência|emissora=TV Cultura|episódio=Energia Solar|data=2026-08-14|url=https://exemplo.org/tv}}',
    snippetEn: '{{Cite serial|title=Science Chronicles|network=Public Broadcasting|episode=Solar Future|date=2026-08-14|url=https://example.org/tv}}',
  },
  {
    id: 'citar-anais',
    category: 'citations',
    name: '{{Citar anais}}',
    syntax: '{{Citar anais|autor=...|título=...|evento=...|editora=...|ano=...|páginas=...}}',
    descriptionPt: 'Referencia artigo publicado em anais de congresso, simpósio ou conferência acadêmica.',
    descriptionEn: 'Formats a bibliographic citation for a paper published in academic conference proceedings.',
    snippetPt: '{{Citar anais|autor=Mendes, R.|título=Redes distribuídas resilientes|evento=Anais do Simpósio Brasileiro de Computação|ano=2026|páginas=112–125}}',
    snippetEn: '{{Cite proceedings|author=Miller, R.|title=Resilient distributed networks|booktitle=Proceedings of the Computing Symposium|year=2026|pages=112–125}}',
  },
  {
    id: 'info-cratera',
    category: 'infoboxes',
    name: '{{Info/Cratera}}',
    syntax: '{{Info/Cratera|nome=...|corpo_celeste=...|diâmetro=...|profundidade=...|descoberta=...}}',
    descriptionPt: 'Infobox para crateras de impacto terrestres, lunares ou planetárias.',
    descriptionEn: 'Infobox for terrestrial, lunar, or planetary impact craters.',
    snippetPt: '{{Info/Cratera|nome=Cratera de Chicxulub|corpo_celeste=Terra|diâmetro=180 km|localização=Península de Iucatã|idade=66 milhões de anos}}',
    snippetEn: '{{Infobox crater|name=Tycho|body=Moon|diameter=85 km|depth=4.8 km|coordinates=43.31°S 11.36°W}}',
  },
  {
    id: 'info-estacao-espacial',
    category: 'infoboxes',
    name: '{{Info/Estação espacial}}',
    syntax: '{{Info/Estação espacial|nome=...|agências=...|lançamento=...|órbita=...|massa=...}}',
    descriptionPt: 'Infobox aeroespacial para estações orbitais, módulos habitáveis e laboratórios espaciais.',
    descriptionEn: 'Aerospace infobox for orbital space stations, habitable modules, and space laboratories.',
    snippetPt: '{{Info/Estação espacial|nome=Estação Espacial Internacional|agências=NASA, Roscosmos, ESA, JAXA, CSA|lançamento=1998|órbita=Órbita terrestre baixa}}',
    snippetEn: '{{Infobox space station|name=International Space Station|agencies=NASA, Roscosmos, ESA, JAXA, CSA|launch=1998|orbit=Low Earth orbit}}',
  },
  {
    id: 'info-cometa',
    category: 'infoboxes',
    name: '{{Info/Cometa}}',
    syntax: '{{Info/Cometa|nome=...|designação=...|descoberta=...|período_orbital=...|periélio=...}}',
    descriptionPt: 'Infobox astronômica para cometas periódicos, não periódicos e objetos cometários.',
    descriptionEn: 'Astronomical infobox for periodic and long-period comets.',
    snippetPt: '{{Info/Cometa|nome=Cometa Halley|designação=1P/Halley|período_orbital=75,3 anos|periélio=0,586 UA|descoberta=Antiguidade}}',
    snippetEn: '{{Infobox comet|name=Halley Comet|designation=1P/Halley|orbital_period=75.3 years|perihelion=0.586 AU}}',
  },
  {
    id: 'info-viaduto',
    category: 'infoboxes',
    name: '{{Info/Viaduto}}',
    syntax: '{{Info/Viaduto|nome=...|localização=...|comprimento=...|vão_principal=...|inauguração=...}}',
    descriptionPt: 'Infobox de engenharia civil para viadutos rodoviários, ferroviários e elevados urbanos.',
    descriptionEn: 'Civil engineering infobox for viaducts, aqueduct bridges, and elevated crossings.',
    snippetPt: '{{Info/Viaduto|nome=Viaduto do Chá|localização=São Paulo, Brasil|comprimento=240 m|inauguração=1892}}',
    snippetEn: '{{Infobox viaduct|name=Millau Viaduct|location=Aveyron, France|length=2,460 m|opened=2004}}',
  },
  {
    id: 'info-museu-virtual',
    category: 'infoboxes',
    name: '{{Info/Museu virtual}}',
    syntax: '{{Info/Museu virtual|nome=...|fundação=...|acervo=...|idioma=...|sítio=...}}',
    descriptionPt: 'Infobox cultural para museus digitais, repositórios patrimoniais e acervos online.',
    descriptionEn: 'Cultural infobox for digital museums, online collections, and virtual archives.',
    snippetPt: '{{Info/Museu virtual|nome=Acervo Histórico Digital|fundação=2018|acervo=120.000 itens digitalizados|sítio=https://exemplo.org/acervo}}',
    snippetEn: '{{Infobox digital museum|name=Digital Heritage Archive|founded=2018|collection=120,000 digitized items|website=https://example.org/archive}}',
  },
  {
    id: 'bot-assinatura',
    category: 'bots',
    name: '{{Bot-assinatura}}',
    syntax: '{{Bot-assinatura|bot=...|usuário=...|data=...}}',
    descriptionPt: 'Identifica acréscimo automático de assinatura em comentários sem assinatura em discussões.',
    descriptionEn: 'Marks an automated signature attribution appended to an unsigned talk page comment.',
    snippetPt: '{{Bot-assinatura|bot=SineBot|usuário=Colaborador|data={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
    snippetEn: '{{SineBot|bot=SineBot|user=Contributor|date={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
  },
  {
    id: 'bot-vandalismo',
    category: 'bots',
    name: '{{Bot-antivandalismo}}',
    syntax: '{{Bot-antivandalismo|bot=...|ação=...|confiança=...}}',
    descriptionPt: 'Registra reversão automática de vandalismo detectado por heurística ou modelo de revisão.',
    descriptionEn: 'Logs automated vandalism reversion performed by real-time heuristic review bots.',
    snippetPt: '{{Bot-antivandalismo|bot=ClueBot NG|ação=Reversão automática aplicada|confiança=98%}}',
    snippetEn: '{{ClueBot NG|bot=ClueBot NG|action=Automated revert applied|confidence=98%}}',
  },
  {
    id: 'bot-boas-vindas',
    category: 'bots',
    name: '{{Bot-boas-vindas}}',
    syntax: '{{Bot-boas-vindas|bot=...|usuário=...|guia=...}}',
    descriptionPt: 'Registra envio automático de mensagem inicial de boas-vindas e guia de edição a novos usuários.',
    descriptionEn: 'Logs an automated welcome message and editing starter guide sent to new contributors.',
    snippetPt: '{{Bot-boas-vindas|bot=BemVindoBot|usuário=NovoEditor|guia=[[Ajuda:Guia de edição]]}}',
    snippetEn: '{{Welcome bot|bot=WelcomeBot|user=NewEditor|guide=[[Help:Editing guide]]}}',
  },
  // === Lote complementar de pré-definições administrativas e editoriais ===
  {
    id: 'terceira-opiniao',
    category: 'admin',
    name: '{{Terceira opinião}}',
    syntax: '{{Terceira opinião|status=...|questão=...|mediador=...}}',
    descriptionPt: 'Registra solicitação ou parecer de terceira opinião neutra para resolver impasses editoriais entre dois editores.',
    descriptionEn: 'Tracks a neutral Third Opinion (3O) request to resolve a two-editor content dispute.',
    snippetPt: '{{Terceira opinião|status=Aberto|questão=Definição do título e fontes secundárias|mediador=Voluntariado}}',
    snippetEn: '{{Third opinion|status=Open|issue=Article scope and secondary sources|mediator=Volunteer 3O}}',
  },
  {
    id: 'arquivo-movimentacao',
    category: 'admin',
    name: '{{Arquivo de movimentação}}',
    syntax: '{{Arquivo de movimentação|resultado=...|título_proposto=...|data=...}}',
    descriptionPt: 'Registra o desfecho arquivado de uma discussão encerrada de renomeação ou movimentação de página.',
    descriptionEn: 'Documents the archived consensus outcome of a past Requested Move discussion.',
    snippetPt: '{{Arquivo de movimentação|resultado=Movido por consenso|título_proposto=[[Título padronizado]]|data={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
    snippetEn: '{{Requested move archive|result=Moved by consensus|target=[[Standardized title]]|date={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
  },
  {
    id: 'aviso-edicao-paga',
    category: 'admin',
    name: '{{Aviso-edição paga}}',
    syntax: '{{Aviso-edição paga|página=...|exigência=...}}',
    descriptionPt: 'Notifica conta sobre obrigatoriedade de declaração explícita de edições remuneradas pelos termos de uso.',
    descriptionEn: 'Notifies a contributor of mandatory paid-contribution disclosure requirements under site terms.',
    snippetPt: '{{Aviso-edição paga|página=[[Exemplo]]|exigência=Declare qualquer vínculo remunerado na página de usuário e discussão}}',
    snippetEn: '{{Uw-paid1|page=[[Example]]|requirement=Disclose any paid affiliation on your user and talk pages}}',
  },
  {
    id: 'redirecionamento-sigla-inv',
    category: 'hatnotes',
    name: '{{R de abreviação}}',
    syntax: '{{R de abreviação|forma abreviada|forma completa}}',
    descriptionPt: 'Indica que o título abreviado ou truncado redireciona para a forma por extenso padronizada.',
    descriptionEn: 'Documents a redirect from a shortened abbreviation to the full canonical article title.',
    snippetPt: '{{R de abreviação|Prof.|Professor}}',
    snippetEn: '{{R from abbreviation|Prof.|Professor}}',
  },
  {
    id: 'traducao-literal',
    category: 'boxes',
    name: '{{Lit}}',
    syntax: '{{Lit|tradução literal}}',
    descriptionPt: 'Indica glosa ou tradução literal em linha de expressão estrangeira.',
    descriptionEn: 'Displays an inline literal translation gloss for foreign phrases or idioms.',
    snippetPt: '{{Lit|em direção às estrelas}}',
    snippetEn: '{{Lit|to the stars}}',
  },
  {
    id: 'citacao-biblica',
    category: 'boxes',
    name: '{{Bíblia}}',
    syntax: '{{Bíblia|livro|capítulo:versículo|versão}}',
    descriptionPt: 'Formata referência canônica a livro, capítulo e versículo em linha.',
    descriptionEn: 'Formats an inline canonical Bible chapter-and-verse citation.',
    snippetPt: '{{Bíblia|Gênesis|1:1|ARA}}',
    snippetEn: '{{Bibleverse|Genesis|1:1|NRSV}}',
  },
  {
    id: 'codigo-morse',
    category: 'boxes',
    name: '{{Morse}}',
    syntax: '{{Morse|código}}',
    descriptionPt: 'Apresenta sequência em código Morse formatada em linha com espaçamento monoespaçado.',
    descriptionEn: 'Formats inline Morse code dot-and-dash signals in monospace typography.',
    snippetPt: '{{Morse|... --- ...}}',
    snippetEn: '{{Morse|... --- ...}}',
  },
  {
    id: 'info-sitio-arqueologico',
    category: 'infoboxes',
    name: '{{Info/Sítio arqueológico}}',
    syntax: '{{Info/Sítio arqueológico|nome=...|localização=...|cultura=...|período=...}}',
    descriptionPt: 'Infobox para sítios arqueológicos, ruínas históricas e áreas de escavação.',
    descriptionEn: 'Infobox for archaeological sites, ancient ruins, and excavation monuments.',
    snippetPt: '{{Info/Sítio arqueológico|nome=Serra da Capivara|localização=Piauí, Brasil|período=Pré-histórico|patrimônio=UNESCO}}',
    snippetEn: '{{Infobox ancient site|name=Pompeii|location=Campania, Italy|period=Roman antiquity|designation=UNESCO}}',
  },
  {
    id: 'info-opera',
    category: 'infoboxes',
    name: '{{Info/Ópera}}',
    syntax: '{{Info/Ópera|título=...|compositor=...|libretista=...|estreia=...|atos=...}}',
    descriptionPt: 'Infobox cultural para óperas, libretos, compositores e estreias líricas.',
    descriptionEn: 'Cultural infobox for operas, librettists, composers, and world premieres.',
    snippetPt: '{{Info/Ópera|título=O Guarani|compositor=Carlos Gomes|libretista=Antonio Scalvini|estreia=1870|atos=4 atos}}',
    snippetEn: '{{Infobox opera|title=La traviata|composer=Giuseppe Verdi|librettist=Francesco Maria Piave|premiere=1853|acts=3 acts}}',
  },
  {
    id: 'info-foguete',
    category: 'infoboxes',
    name: '{{Info/Foguete}}',
    syntax: '{{Info/Foguete|nome=...|fabricante=...|país=...|altura=...|primeiro_voo=...}}',
    descriptionPt: 'Infobox aeroespacial para veículos lançadores, foguetes espaciais e estágios orbitais.',
    descriptionEn: 'Aerospace infobox for orbital launch vehicles, rockets, and booster families.',
    snippetPt: '{{Info/Foguete|nome=Ariane 5|fabricante=ArianeGroup|país=União Europeia|altura=52 m|primeiro_voo=1996}}',
    snippetEn: '{{Infobox rocket|name=Saturn V|manufacturer=Boeing / North American|country=United States|height=110.6 m|maiden_flight=1967}}',
  },
  {
    id: 'bot-redirects',
    category: 'bots',
    name: '{{Bot-redirecionamentos}}',
    syntax: '{{Bot-redirecionamentos|bot=...|corrigidos=...|data=...}}',
    descriptionPt: 'Registra correção automática de redirecionamentos duplos ou quebrados por robô.',
    descriptionEn: 'Logs automated repair of double or broken redirects executed by a maintenance bot.',
    snippetPt: '{{Bot-redirecionamentos|bot=RedirBot|corrigidos=4 redirecionamentos duplos corrigidos|data={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
    snippetEn: '{{Bot-redirect|bot=RedirectBot|fixed=4 double redirects repaired|date={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
  },
  // === Lote expandido de pré-definições administrativas (governança, sanções, proteção e auditoria) ===
  {
    id: 'desnomeacao',
    category: 'admin',
    name: '{{Desnomeação}}',
    syntax: '{{Desnomeação|usuário=...|cargo=...|motivo=...|data=...}}',
    descriptionPt: 'Registra renúncia voluntária ou remoção administrativa de estatuto avançado em arquivo oficial.',
    descriptionEn: 'Documents a voluntary resignation or administrative removal of advanced user rights.',
    snippetPt: '{{Desnomeação|usuário=ContaExemplo|cargo=Administrador|motivo=Renúncia voluntária a pedido do titular|data={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
    snippetEn: '{{Desysop|user=ExampleAccount|right=Administrator|reason=Voluntary resignation at user request|date={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
  },
  {
    id: 'conta-alternativa',
    category: 'admin',
    name: '{{Conta alternativa}}',
    syntax: '{{Conta alternativa|principal=...|finalidade=...}}',
    descriptionPt: 'Declara conta secundária legítima vinculada a usuário principal em conformidade com a política de contas múltiplas.',
    descriptionEn: 'Declares a legitimate alternate account operated by a named primary contributor.',
    snippetPt: '{{Conta alternativa|principal=[[Usuário:ContaPrincipal]]|finalidade=Testes técnicos e manutenção em redes públicas}}',
    snippetEn: '{{Alt account|primary=[[User:MainAccount]]|purpose=Technical testing and edits from public terminals}}',
  },
  {
    id: 'conta-compartilhada',
    category: 'admin',
    name: '{{Conta compartilhada}}',
    syntax: '{{Conta compartilhada|entidade=...|situação=...}}',
    descriptionPt: 'Sinaliza conta operada por mais de uma pessoa ou instituição sujeita à política de uso individual.',
    descriptionEn: 'Flags a role or shared account operated by multiple individuals under single-user policy.',
    snippetPt: '{{Conta compartilhada|entidade=Organização ou departamento|situação=Uso suspenso até adequação para contas nominais individuais}}',
    snippetEn: '{{Shared account|entity=Organization or team|status=Restricted pending migration to individual named accounts}}',
  },
  {
    id: 'steward',
    category: 'admin',
    name: '{{Steward}}',
    syntax: '{{Steward|escopo=...|mandato=...}}',
    descriptionPt: 'Identifica conta com atribuição global de Steward para ações extraordinárias entre projetos.',
    descriptionEn: 'Identifies an elected global Steward authorized for cross-wiki rights and emergency actions.',
    snippetPt: '{{Steward|escopo=Atribuição global de permissões e resposta emergencial entre wikis|mandato={{CURRENTYEAR}}}}',
    snippetEn: '{{Steward|scope=Global user-rights management and cross-wiki emergency response|term={{CURRENTYEAR}}}}',
  },
  {
    id: 'criador-de-contas',
    category: 'admin',
    name: '{{Criador de contas}}',
    syntax: '{{Criador de contas|evento=...|desde=...}}',
    descriptionPt: 'Identifica colaborador autorizado a criar contas em lote para eventos, editatonas e oficinas.',
    descriptionEn: 'Identifies an Account Creator authorized to bypass rate limits during edit-a-thons and workshops.',
    snippetPt: '{{Criador de contas|evento=Oficinas educacionais e editatonas|desde={{CURRENTYEAR}}}}',
    snippetEn: '{{Account creator|event=Educational workshops and edit-a-thons|since={{CURRENTYEAR}}}}',
  },
  {
    id: 'bloqueio-de-email',
    category: 'admin',
    name: '{{Bloqueio de e-mail}}',
    syntax: '{{Bloqueio de e-mail|usuário=...|duração=...|motivo=...}}',
    descriptionPt: 'Registra revogação administrativa da função de envio de correio eletrônico entre usuários.',
    descriptionEn: 'Documents administrative revocation of email-user privileges due to misuse or harassment.',
    snippetPt: '{{Bloqueio de e-mail|usuário=ContaRestrita|duração=Indeterminada|motivo=Uso indevido do recurso de mensagens eletrônicas}}',
    snippetEn: '{{Email block|user=RestrictedAccount|duration=Indefinite|reason=Abuse of inter-user email functionality}}',
  },
  {
    id: 'bloqueio-de-discussao',
    category: 'admin',
    name: '{{Bloqueio de discussão}}',
    syntax: '{{Bloqueio de discussão|usuário=...|duração=...|motivo=...}}',
    descriptionPt: 'Notifica revogação de edição na própria página de discussão durante bloqueio por abuso reiterado.',
    descriptionEn: 'Documents revocation of talk-page editing access during an active block due to ongoing abuse.',
    snippetPt: '{{Bloqueio de discussão|usuário=ContaBloqueada|duração=7 dias|motivo=Ataques e pedidos abusivos repetidos na discussão}}',
    snippetEn: '{{Talk page blocked|user=BlockedAccount|duration=7 days|reason=Repeated abuse of talk-page privileges during block}}',
  },
  {
    id: 'decisao-de-arbitragem',
    category: 'admin',
    name: '{{Decisão de arbitragem}}',
    syntax: '{{Decisão de arbitragem|processo=...|deliberação=...|vigência=...}}',
    descriptionPt: 'Registra resolução formal e medidas vinculantes aprovadas pelo Conselho de Arbitragem.',
    descriptionEn: 'Displays a formal binding Arbitration Committee decision with remedies and effective dates.',
    snippetPt: '{{Decisão de arbitragem|processo=ARB/2026/04|deliberação=Restrição temática aplicada por consenso do comitê|vigência=12 meses}}',
    snippetEn: '{{ArbCom decision|case=ARB/2026/04|remedy=Topic restriction enacted by Arbitration Committee decision|term=12 months}}',
  },
  {
    id: 'proibicao-de-interacao',
    category: 'admin',
    name: '{{Proibição de interação}}',
    syntax: '{{Proibição de interação|conta1=...|conta2=...|escopo=...}}',
    descriptionPt: 'Registra proibição administrativa mútua ou unilateral de interação em discussões, revisões e avisos.',
    descriptionEn: 'Documents a formal mutual or one-way interaction ban between accounts across pages and talks.',
    snippetPt: '{{Proibição de interação|conta1=EditorA|conta2=EditorB|escopo=Proibida resposta direta, menção ou reversão mútua sem mediação}}',
    snippetEn: '{{Interaction ban|user1=EditorA|user2=EditorB|scope=No direct replies, pings, or mutual reverts without mediation}}',
  },
  {
    id: 'revisao-administrativa',
    category: 'admin',
    name: '{{Revisão administrativa}}',
    syntax: '{{Revisão administrativa|resultado=...|administrador=...|data=...}}',
    descriptionPt: 'Documenta análise e conclusão administrativa arquivada em pedidos de incidentes e notificações.',
    descriptionEn: 'Archives an administrator review outcome from an incidents noticeboard or formal escalation.',
    snippetPt: '{{Revisão administrativa|resultado=Caso encerrado com advertência registrada|administrador=Administração|data={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
    snippetEn: '{{Admin review|outcome=Resolved with recorded warning|admin=Administration|date={{CURRENTYEAR}}-{{CURRENTMONTH}}-{{CURRENTDAY}}}}',
  },
  {
    id: 'quadro-de-avisos',
    category: 'admin',
    name: '{{Quadro de avisos}}',
    syntax: '{{Quadro de avisos|nome=...|finalidade=...|prazo=...}}',
    descriptionPt: 'Cabeçalho institucional padronizado para quadros de pedidos à administração e governança.',
    descriptionEn: 'Standard institutional header for administrative noticeboards and community request queues.',
    snippetPt: '{{Quadro de avisos|nome=Pedidos à Administração|finalidade=Solicitações de proteção, bloqueio, fusão e análise técnica|prazo=Atendimento contínuo}}',
    snippetEn: '{{Noticeboard|name=Administrators Noticeboard|purpose=Requests for protection, blocks, merges, and technical review|sla=Ongoing triage}}',
  },
  {
    id: 'aviso-assedio',
    category: 'admin',
    name: '{{Aviso-assédio}}',
    syntax: '{{Aviso-assédio|página=...|orientação=...}}',
    descriptionPt: 'Notificação disciplinar contra assédio, intimidação ou exposição indevida de dados pessoais.',
    descriptionEn: 'Formal disciplinary warning regarding harassment, intimidation, or personal-data exposure.',
    snippetPt: '{{Aviso-assédio|página=[[Discussão]]|orientação=Qualquer nova conduta intimidatória ou exposição de dados acarretará bloqueio imediato}}',
    snippetEn: '{{Uw-harass|page=[[Talk page]]|guidance=Further harassment, intimidation, or outing will result in an immediate block}}',
  },
  {
    id: 'aviso-notoriedade',
    category: 'admin',
    name: '{{Aviso-notoriedade}}',
    syntax: '{{Aviso-notoriedade|página=...|orientação=...}}',
    descriptionPt: 'Orienta criador de página nova sobre critérios enciclopédicos de notoriedade e fontes independentes.',
    descriptionEn: 'Guides a page creator on encyclopedic notability guidelines and independent secondary sourcing.',
    snippetPt: '{{Aviso-notoriedade|página=[[Artigo]]|orientação=Inclua cobertura significativa publicada por fontes independentes e confiáveis}}',
    snippetEn: '{{Uw-notability|page=[[Article]]|guidance=Demonstrate notability with significant coverage in independent reliable sources}}',
  },
  {
    id: 'aviso-comportamental',
    category: 'admin',
    name: '{{Aviso-disruptivo4}}',
    syntax: '{{Aviso-disruptivo4|página=...|observação=...}}',
    descriptionPt: 'Última advertência administrativa antes de sanção por edição disruptiva persistente ou descumprimento de consenso.',
    descriptionEn: 'Final warning before account sanction for persistent disruptive editing or consensus defiance.',
    snippetPt: '{{Aviso-disruptivo4|página=[[Exemplo]]|observação=Nova violação ao consenso comunitário resultará em bloqueio da conta}}',
    snippetEn: '{{Uw-disruptive4|page=[[Example]]|note=Continued disruption against community consensus will lead to an account block}}',
  },
  {
    id: 'arquivo-protegido',
    category: 'admin',
    name: '{{Arquivo protegido}}',
    syntax: '{{Arquivo protegido|registro=...|motivo=...}}',
    descriptionPt: 'Protege página de arquivo histórico ou votação encerrada para preservar integridade documental.',
    descriptionEn: 'Protects a historical archive or concluded voting record against retroactive alterations.',
    snippetPt: '{{Arquivo protegido|registro=Arquivo Histórico 2026|motivo=Registro consolidado e imutável — utilize a discussão ativa para novos pedidos}}',
    snippetEn: '{{Archive protection|record=Archive 2026|reason=Immutable historical record — open new requests on the active talk page}}',
  },
  {
    id: 'protecao-completa',
    category: 'admin',
    name: '{{Proteção completa}}',
    syntax: '{{Proteção completa|motivo=...|validade=...}}',
    descriptionPt: 'Indica proteção em nível máximo permitindo alterações exclusivamente por administradores.',
    descriptionEn: 'Indicates full sysop-level page protection restricting edits exclusively to administrators.',
    snippetPt: '{{Proteção completa|motivo=Página institucional crítica ou disputa recorrente|validade=Indeterminada}}',
    snippetEn: '{{Full protection|reason=High-visibility system page or ongoing edit conflict|expiry=Indefinite}}',
  },
  {
    id: 'er-rascunho-abandonado',
    category: 'admin',
    name: '{{ER-rascunho abandonado}}',
    syntax: '{{ER-rascunho abandonado|prazo=...|observação=...}}',
    descriptionPt: 'Solicita limpeza rápida de rascunho ou página de testes abandonada sem edições prolongadas (critério G13).',
    descriptionEn: 'Requests speedy deletion of an abandoned draft or stale sandbox page with prolonged inactivity (CSD G13).',
    snippetPt: '{{ER-rascunho abandonado|prazo=6 meses sem edições|observação=Rascunho ou página de testes expirada aguardando limpeza}}',
    snippetEn: '{{Db-sandbox|period=6 months inactive|note=Abandoned draft or expired sandbox slated for housekeeping cleanup}}',
  },
  {
    id: 'aviso-eliminacao',
    category: 'admin',
    name: '{{Aviso-eliminação}}',
    syntax: '{{Aviso-eliminação|artigo=...|processo=...|prazo=...}}',
    descriptionPt: 'Notifica o criador principal na página de discussão quando o verbete entra em discussão de eliminação.',
    descriptionEn: 'Notifies the primary author on their talk page when a created article is nominated for deletion.',
    snippetPt: '{{Aviso-eliminação|artigo=[[Exemplo]]|processo=EC/2026/10|prazo=7 dias para argumentação e melhoria de fontes}}',
    snippetEn: '{{Uw-afd|article=[[Example]]|process=AfD/2026/10|deadline=7 days to contribute sources and discussion comments}}',
  },
  // === Lote expandido de pré-definições de edição (infocaixas, formatação, avisos, notas e citações) ===
  {
    id: 'info-editora',
    category: 'infoboxes',
    name: '{{Info/Editora}}',
    syntax: '{{Info/Editora|nome=...|fundação=...|sede=...|gêneros=...|site=...}}',
    descriptionPt: 'Infocaixa para casas editoriais, selos literários e editoras acadêmicas.',
    descriptionEn: 'Infobox for book publishers, imprints, and academic presses.',
    snippetPt: `{{Info/Editora
| nome = Nome da Editora
| tipo_info = Editora
| fundação = 1995
| país = Brasil
| sede = São Paulo
| gêneros = Literatura, Ciências Humanas
| site = https://exemplo.org
}}`,
    snippetEn: `{{Infobox publisher
| name = Publisher Name
| header_label = Publisher
| founded = 1995
| country = United States
| headquarters = New York
| genres = Non-fiction, Academic
| website = https://example.org
}}`,
  },
  {
    id: 'info-agencia-espacial',
    category: 'infoboxes',
    name: '{{Info/Agência espacial}}',
    syntax: '{{Info/Agência espacial|nome=...|sigla=...|fundação=...|sede=...|administrador=...}}',
    descriptionPt: 'Infocaixa científica para agências espaciais nacionais e internacionais.',
    descriptionEn: 'Scientific infobox for national and international space agencies.',
    snippetPt: `{{Info/Agência espacial
| nome = Agência Espacial Exemplo
| sigla = AEE
| fundação = 1994
| sede = Brasília
| orçamento = US$ 1,2 bilhão
| administrador = Diretoria Executiva
| programas = Satélites de observação e lançadores orbitais
}}`,
    snippetEn: `{{Infobox space agency
| name = Example Space Agency
| abbreviation = ESAX
| formed = 1994
| headquarters = Washington, D.C.
| budget = US$ 1.2 billion
| chief = Director General
| programs = Earth observation and orbital launch systems
}}`,
  },
  {
    id: 'info-terremoto',
    category: 'infoboxes',
    name: '{{Info/Terremoto}}',
    syntax: '{{Info/Terremoto|título=...|data=...|magnitude=...|profundidade=...|epicentro=...}}',
    descriptionPt: 'Infocaixa geográfica para sismos, terremotos e maremotos históricos ou recentes.',
    descriptionEn: 'Geographical infobox for earthquakes and major seismic events.',
    snippetPt: `{{Info/Terremoto
| título = Sismo de Exemplo
| data = 12 de janeiro de 2020
| magnitude = 7,1 Mw
| profundidade = 18 km
| epicentro = Coordenadas da região afetada
| réplicas = 42 registradas
| vítimas = Dados confirmados por defesa civil
}}`,
    snippetEn: `{{Infobox earthquake
| title = Example Earthquake
| date = January 12, 2020
| magnitude = 7.1 Mw
| depth = 18 km
| epicenter = Affected region coordinates
| aftershocks = 42 recorded
| casualties = Confirmed civil defense figures
}}`,
  },
  {
    id: 'info-castelo',
    category: 'infoboxes',
    name: '{{Info/Castelo}}',
    syntax: '{{Info/Castelo|nome=...|localização=...|construção=...|estilo=...|condição=...}}',
    descriptionPt: 'Infocaixa arquitetônica para castelos, fortalezas, cidadelas e palácios históricos.',
    descriptionEn: 'Architectural infobox for castles, fortresses, citadels, and historic palaces.',
    snippetPt: `{{Info/Castelo
| nome = Castelo de Exemplo
| tipo_info = Monumento histórico
| localização = Região Histórica
| construção = Século XIII
| estilo = Arquitetura medieval defensiva
| condição = Preservado e aberto à visitação
}}`,
    snippetEn: `{{Infobox castle
| name = Example Castle
| header_label = Historic Fortress
| location = Historic Region
| built = 13th century
| style = Medieval defensive architecture
| condition = Preserved and open to visitors
}}`,
  },
  {
    id: 'info-escultura',
    category: 'infoboxes',
    name: '{{Info/Escultura}}',
    syntax: '{{Info/Escultura|título=...|artista=...|ano=...|material=...|dimensões=...|local=...}}',
    descriptionPt: 'Infocaixa cultural para esculturas, estátuas monumentais e instalações tridimensionais.',
    descriptionEn: 'Cultural infobox for sculptures, monumental statues, and three-dimensional artworks.',
    snippetPt: `{{Info/Escultura
| título = Escultura de Exemplo
| artista = Nome do Escultor
| ano = 1922
| material = Bronze e granito
| dimensões = 320 cm × 140 cm
| local = Museu Nacional
}}`,
    snippetEn: `{{Infobox sculpture
| title = Example Sculpture
| artist = Sculptor Name
| year = 1922
| medium = Bronze and granite
| dimensions = 320 cm × 140 cm
| museum = National Museum
}}`,
  },
  {
    id: 'orcid',
    category: 'boxes',
    name: '{{ORCID}}',
    syntax: '{{ORCID|0000-0002-1825-0097}}',
    descriptionPt: 'Exibe código identificador acadêmico ORCID padronizado para biografias de pesquisadores.',
    descriptionEn: 'Formats a standardized ORCID researcher identifier badge for academic biographies.',
    snippetPt: '{{ORCID|0000-0002-1825-0097}}',
    snippetEn: '{{ORCID|0000-0002-1825-0097}}',
  },
  {
    id: 'tecla',
    category: 'boxes',
    name: '{{Tecla}}',
    syntax: '{{Tecla|Ctrl|Shift|S}}',
    descriptionPt: 'Formata atalhos e combinações de teclas em artigos técnicos e manuais.',
    descriptionEn: 'Formats keyboard keys and shortcut combinations in technical articles.',
    snippetPt: '{{Tecla|Ctrl|Shift|S}}',
    snippetEn: '{{Key press|Ctrl|Shift|S}}',
  },
  {
    id: 'lista-oculta',
    category: 'boxes',
    name: '{{Lista oculta}}',
    syntax: '{{Lista oculta|título=...|itens=...}}',
    descriptionPt: 'Agrupa listas extensas em bloco expansível para manter infocaixas e seções compactas.',
    descriptionEn: 'Wraps long enumerations in a collapsible list block to keep infoboxes compact.',
    snippetPt: '{{Lista oculta|título=Membros e obras notáveis|itens=Item 1; Item 2; Item 3; Item 4}}',
    snippetEn: '{{Collapsible list|title=Notable members and works|items=Item 1; Item 2; Item 3; Item 4}}',
  },
  {
    id: 'avaliacao-editorial',
    category: 'boxes',
    name: '{{Avaliação}}',
    syntax: '{{Avaliação|nota=4.5|escala=5|fonte=...}}',
    descriptionPt: 'Mostra pontuação numérica padronizada de crítica ou avaliação em quadros de recepção.',
    descriptionEn: 'Displays a standardized review score badge for critical reception tables.',
    snippetPt: '{{Avaliação|nota=4,5|escala=5|fonte=Crítica especializada}}',
    snippetEn: '{{Review score|score=4.5|scale=5|source=Critical consensus}}',
  },
  {
    id: 'sem-quebra',
    category: 'boxes',
    name: '{{Sem quebra}}',
    syntax: '{{Sem quebra|25 de dezembro}}',
    descriptionPt: 'Mantém termos curtos, datas ou unidades juntos sem quebra de linha indevida.',
    descriptionEn: 'Prevents awkward line wrapping across short dates, units, or proper names.',
    snippetPt: '{{Sem quebra|14 de julho de 1789}}',
    snippetEn: '{{Nowrap|July 14, 1789}}',
  },
  {
    id: 'sigla-expandida',
    category: 'boxes',
    name: '{{Sigla expandida}}',
    syntax: '{{Sigla expandida|ONU|Organização das Nações Unidas}}',
    descriptionPt: 'Exibe sigla ou abreviação acompanhada da forma por extenso no texto corrido.',
    descriptionEn: 'Displays an abbreviation paired with its full expanded meaning inline.',
    snippetPt: '{{Sigla expandida|ONU|Organização das Nações Unidas}}',
    snippetEn: '{{Abbr|UN|United Nations}}',
  },
  {
    id: 'sem-consenso',
    category: 'notices',
    name: '{{Sem consenso}}',
    syntax: '{{Sem consenso|seção=...|motivo=...|data=...}}',
    descriptionPt: 'Indica que a exatidão factual do artigo ou seção está sob disputa editorial sem consenso.',
    descriptionEn: 'Flags that factual accuracy of an article or section is currently disputed without consensus.',
    snippetPt: '{{Sem consenso|seção=Histórico|motivo=Fontes divergentes sobre datas e atribuição|data={{CURRENTMONTHNAME}} de {{CURRENTYEAR}}}}',
    snippetEn: '{{Disputed|section=History|reason=Conflicting sources over dates and attribution|date={{CURRENTMONTHNAME}} {{CURRENTYEAR}}}}',
  },
  {
    id: 'detalhamento-excessivo',
    category: 'notices',
    name: '{{Detalhamento excessivo}}',
    syntax: '{{Detalhamento excessivo|observação=...|data=...}}',
    descriptionPt: 'Alerta que o verbete possui minúcias desproporcionais ou trivia fora do padrão enciclopédico.',
    descriptionEn: 'Flags excessive trivia or disproportionate detail beyond encyclopedic summary scope.',
    snippetPt: '{{Detalhamento excessivo|observação=Sintetize episódios secundários e remova minúcias triviais|data={{CURRENTMONTHNAME}} de {{CURRENTYEAR}}}}',
    snippetEn: '{{Overly detailed|note=Summarize minor plot details and remove excessive trivia|date={{CURRENTMONTHNAME}} {{CURRENTYEAR}}}}',
  },
  {
    id: 'excesso-links-externos',
    category: 'notices',
    name: '{{Excesso de links externos}}',
    syntax: '{{Excesso de links externos|observação=...|data=...}}',
    descriptionPt: 'Sinaliza seção de ligações externas excessiva, promocional ou sem critério enciclopédico.',
    descriptionEn: 'Flags an external links section that is excessive, promotional, or violates link guidelines.',
    snippetPt: '{{Excesso de links externos|observação=Mantenha apenas portais oficiais e referências enciclopédicas diretas|data={{CURRENTMONTHNAME}} de {{CURRENTYEAR}}}}',
    snippetEn: '{{External links|note=Retain only official portals and essential encyclopedic resources|date={{CURRENTMONTHNAME}} {{CURRENTYEAR}}}}',
  },
  {
    id: 'traducao-necessaria',
    category: 'notices',
    name: '{{Tradução necessária}}',
    syntax: '{{Tradução necessária|idioma=...|artigo=...|data=...}}',
    descriptionPt: 'Sugere expansão do verbete mediante tradução de edição mais completa em outro idioma.',
    descriptionEn: 'Suggests expanding an article by translating material from a more comprehensive language edition.',
    snippetPt: '{{Tradução necessária|idioma=inglês|artigo=Example article|data={{CURRENTMONTHNAME}} de {{CURRENTYEAR}}}}',
    snippetEn: '{{Expand language|lang=Portuguese|article=Artigo exemplo|date={{CURRENTMONTHNAME}} {{CURRENTYEAR}}}}',
  },
  {
    id: 'contestado-inline',
    category: 'notices',
    name: '{{Contestado}}',
    syntax: '{{Contestado|motivo=...}}',
    descriptionPt: 'Marcação em linha para trecho específico cuja veracidade foi contestada na discussão.',
    descriptionEn: 'Inline tag highlighting a specific statement whose factual accuracy is disputed.',
    snippetPt: '{{Contestado|motivo=Dado diverge da fonte primária citada}}',
    snippetEn: '{{Disputed-inline|reason=Figure conflicts with cited primary source}}',
  },
  {
    id: 'ver-lista',
    category: 'hatnotes',
    name: '{{Ver lista}}',
    syntax: '{{Ver lista|Lista de obras relacionadas}}',
    descriptionPt: 'Nota de cabeçalho que remete a uma lista enciclopédica complementar ao tópico.',
    descriptionEn: 'Hatnote pointing readers to a related standalone encyclopedic list.',
    snippetPt: '{{Ver lista|Lista de tópicos relacionados}}',
    snippetEn: '{{List see also|List of related topics}}',
  },
  {
    id: 'redir-sobrenome',
    category: 'hatnotes',
    name: '{{Redirecionamento de sobrenome}}',
    syntax: '{{Redirecionamento de sobrenome|sobrenome=...|destino=...}}',
    descriptionPt: 'Documenta redirecionamento originado a partir do sobrenome de biografado ou família.',
    descriptionEn: 'Categorizes a redirect created from a personal or family surname.',
    snippetPt: '{{Redirecionamento de sobrenome|sobrenome=Silva|destino=[[Silva (desambiguação)]]}}',
    snippetEn: '{{R from surname|surname=Smith|target=[[Smith (disambiguation)]]}}',
  },
  {
    id: 'redir-secao',
    category: 'hatnotes',
    name: '{{Redirecionamento de seção}}',
    syntax: '{{Redirecionamento de seção|destino=...|seção=...}}',
    descriptionPt: 'Documenta redirecionamento que aponta para uma subseção específica de outro verbete.',
    descriptionEn: 'Categorizes a redirect pointing directly to a specific subsection of another article.',
    snippetPt: '{{Redirecionamento de seção|destino=[[História principal]]|seção=Contexto histórico}}',
    snippetEn: '{{R to section|target=[[Main article]]|section=Historical background}}',
  },
  {
    id: 'redir-nome-historico',
    category: 'hatnotes',
    name: '{{Redirecionamento de nome histórico}}',
    syntax: '{{Redirecionamento de nome histórico|antigo=...|atual=...}}',
    descriptionPt: 'Documenta redirecionamento a partir de denominação histórica, antiga ou arcaica.',
    descriptionEn: 'Categorizes a redirect from a former, historic, or archaic name.',
    snippetPt: '{{Redirecionamento de nome histórico|antigo=Nome Histórico|atual=[[Denominação Atual]]}}',
    snippetEn: '{{R from historic name|former=Historic Name|current=[[Modern Name]]}}',
  },
  {
    id: 'citar-decreto',
    category: 'citations',
    name: '{{Citar decreto}}',
    syntax: '{{Citar decreto|número=...|título=...|órgão=...|data=...|url=...}}',
    descriptionPt: 'Referência bibliográfica padronizada para decretos, portarias e atos normativos oficiais.',
    descriptionEn: 'Standardized citation template for executive decrees, regulations, and official orders.',
    snippetPt: '{{Citar decreto|número=Decreto nº 10.000|título=Regulamenta normas administrativas|órgão=Diário Oficial|data=2025-05-10|url=https://exemplo.gov}}',
    snippetEn: '{{Cite decree|number=Executive Order 10000|title=Administrative Standards Regulation|agency=Official Gazette|date=2025-05-10|url=https://example.gov}}',
  },
  {
    id: 'citar-manuscrito',
    category: 'citations',
    name: '{{Citar manuscrito}}',
    syntax: '{{Citar manuscrito|título=...|autor=...|acervo=...|cota=...|data=...}}',
    descriptionPt: 'Citação formal para manuscritos, códices, cartas e documentos históricos não publicados.',
    descriptionEn: 'Formal citation for unpublished manuscripts, codices, letters, and archival folios.',
    snippetPt: '{{Citar manuscrito|título=Códice Histórico de Navegação|autor=Autor Desconhecido|acervo=Biblioteca Nacional|cota=Ms. 142|data=1680}}',
    snippetEn: '{{Cite manuscript|title=Historic Navigation Codex|author=Unknown Author|library=National Library|callnumber=Ms. 142|date=1680}}',
  },
  {
    id: 'citar-partitura',
    category: 'citations',
    name: '{{Citar partitura}}',
    syntax: '{{Citar partitura|título=...|compositor=...|editora=...|ano=...|ismn=...}}',
    descriptionPt: 'Referência bibliográfica padronizada para partituras impressas, edições críticas e arranjos.',
    descriptionEn: 'Standardized bibliographic citation for printed sheet music and critical musical scores.',
    snippetPt: '{{Citar partitura|título=Sonata nº 1 em Ré Menor|compositor=Compositor Exemplo|editora=Edição Musical|ano=1988|ismn=979-0-000-00001-0}}',
    snippetEn: '{{Cite sheet music|title=Sonata No. 1 in D Minor|composer=Example Composer|publisher=Music Press|year=1988|ismn=979-0-000-00001-0}}',
  },
  {
    id: 'citar-boletim',
    category: 'citations',
    name: '{{Citar boletim}}',
    syntax: '{{Citar boletim|título=...|boletim=...|entidade=...|data=...|url=...}}',
    descriptionPt: 'Citação padronizada para boletins informativos, circulares técnicas e informativos periódicos.',
    descriptionEn: 'Standardized citation for newsletters, technical bulletins, and periodic briefings.',
    snippetPt: '{{Citar boletim|título=Boletim Estatístico Trimestral|boletim=Informativo nº 42|entidade=Instituto de Pesquisa|data=2026-03-01|url=https://exemplo.org}}',
    snippetEn: '{{Cite newsletter|title=Quarterly Statistical Bulletin|newsletter=Briefing No. 42|publisher=Research Institute|date=2026-03-01|url=https://example.org}}',
  },
];

export const TEMPLATE_NAMESPACE_PREFIXES = [
  'Predefinição',
  'Predefinicao',
  'Template',
  'Plantilla',
  'Modèle',
  'Modele',
  'Vorlage',
  'Modello',
] as const;

export function getTemplateNamespaceForLang(lang = 'PT'): string {
  switch (lang.toUpperCase()) {
    case 'EN':
      return 'Template';
    case 'ES':
      return 'Plantilla';
    case 'FR':
      return 'Modèle';
    case 'DE':
      return 'Vorlage';
    case 'IT':
      return 'Template';
    default:
      return 'Predefinição';
  }
}

export function isTemplatePageTitle(title: string): boolean {
  return /^(?:predefinição|predefinicao|template|plantilla|modèle|modele|vorlage|modello)\s*:\s*/i.test(
    title.trim()
  );
}

export function extractTemplateBareName(title: string): string {
  return title
    .trim()
    .replace(
      /^(?:predefinição|predefinicao|template|plantilla|modèle|modele|vorlage|modello)\s*:\s*/i,
      ''
    )
    .trim();
}

export function normalizeTemplateKey(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeTemplateSlug(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_\-\s]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

const MULTILINGUAL_TEMPLATE_ALIASES: Record<string, string[]> = {
  esboco: ['stub', 'esbozo', 'ebauche', 'luckenhaft', 'abbozzo'],
  'carece de fontes': ['citation needed', 'unreferenced', 'cita requerida', 'sin referencias', 'references necessaires', 'belege fehlen', 'senza fonti'],
  'em construcao': ['under construction', 'en construccion', 'en travaux', 'in arbeit', 'in corso'],
  desambiguacao: ['disambiguation', 'desambiguacion', 'homonymie', 'begriffsklarung', 'disambigua'],
  'artigo principal': ['main', 'articulo principal', 'article detaille', 'hauptartikel', 'voce principale'],
  'ver tambem': ['see also', 'vease tambien', 'voir aussi', 'siehe auch', 'vedi anche'],
  'mais detalhes': ['further', 'mas detalles', 'pour plus de details', 'weiterfuhrend', 'approfondimento'],
  distinguir: ['distinguish', 'no confundir', 'ne pas confondre', 'nicht verwechseln', 'non confondere'],
  redireciona: ['redirect', 'redirige aqui', 'redirection', 'weiterleitung', 'rinvia'],
  citar: ['cite', 'cita', 'ouvrage', 'zitat', 'cita web'],
  'citar web': ['cite web', 'cita web', 'lien web', 'internetquelle', 'cita pagina web'],
  'citar livro': ['cite book', 'cita libro', 'ouvrage', 'literatur', 'cita libro'],
  referencias: ['references', 'reflist', 'referencias', 'notes et references', 'einzelnachweise', 'note'],
  navbox: ['navegacao', 'caja de navegacion', 'palette', 'navigationsleiste'],
  info: ['infobox', 'ficha', 'infobox', 'infokasten', 'sinottico'],
  'info/biografia': ['infobox person', 'ficha de persona', 'infobox biographie', 'infobox person', 'bio'],
  portal: ['portais', 'portal', 'portail', 'portal', 'portale'],
  glossario: ['glossary', 'glosario', 'glossaire', 'glossar', 'glossario'],
  cronologia: ['timeline', 'cronologia', 'chronologie', 'zeitleiste', 'cronologia'],
  'ref-artigo': ['article ref', 'ref articulo', 'ref article', 'artikelverweis', 'rif articolo'],
  diff: ['diff', 'diff', 'diff', 'diff', 'diff'],
  ping: ['ping', 'ping', 'notification', 'ping', 'ping'],
};

const LANG_PRESET_UI: Record<
  'PT' | 'EN' | 'ES' | 'FR' | 'DE' | 'IT',
  {
    namePrefixes: { info: string; cite: string };
    descReplacements: Array<[RegExp, string]>;
    snippetReplacements: Array<[RegExp, string]>;
  }
> = {
  PT: {
    namePrefixes: { info: 'Info', cite: 'Citar' },
    descReplacements: [],
    snippetReplacements: [],
  },
  EN: {
    namePrefixes: { info: 'Infobox', cite: 'Cite' },
    descReplacements: [],
    snippetReplacements: [],
  },
  ES: {
    namePrefixes: { info: 'Ficha', cite: 'Cita' },
    descReplacements: [
      [/Infobox/gi, 'Ficha técnica'],
      [/Article title/gi, 'Título del artículo'],
      [/Creates a clickable reference to a revision diff comparison between two versions of an article\./i, 'Crea una referencia interactiva a la comparación (diff) entre dos revisiones de un artículo.'],
      [/Cross-article encyclopedic reference linking directly to a target article and optional section\./i, 'Referencia enciclopédica hacia otro artículo (y sección opcional), generando enlace bidireccional.'],
      [/Cites one or more contributors and automatically notifies their user talk page\./i, 'Cita a uno o más usuarios y notifica automáticamente su página de discusión.'],
    ],
    snippetReplacements: [
      [/\{\{Diff\|/gi, '{{Diff|'],
      [/\|page=/g, '|artículo='],
      [/\|from=/g, '|desde='],
      [/\|to=/g, '|hasta='],
      [/\|text=/g, '|texto='],
      [/\{\{Article ref\|/gi, '{{Ref artículo|'],
      [/\|article=/g, '|artículo='],
      [/\|section=/g, '|sección='],
      [/\|excerpt=/g, '|extracto='],
      [/\{\{Infobox/gi, '{{Ficha'],
      [/\{\{Stub/gi, '{{Esbozo'],
      [/\{\{Citation needed/gi, '{{Cita requerida'],
      [/\{\{Under construction/gi, '{{En construcción'],
      [/\{\{Main\|/gi, '{{Artículo principal|'],
      [/\{\{See also\|/gi, '{{Véase también|'],
      [/\{\{Cite web/gi, '{{Cita web'],
      [/\{\{Reflist/gi, '{{Listaref'],
      [/\|title\s*=/g, '|título='],
      [/\|subtitle\s*=/g, '|subtítulo='],
      [/\|image\s*=/g, '|imagen='],
      [/\|caption\s*=/g, '|pie='],
      [/\|author\s*=/g, '|autor='],
      [/\|date\s*=/g, '|fecha='],
      [/\|publisher\s*=/g, '|editorial='],
    ],
  },
  FR: {
    namePrefixes: { info: 'Infobox', cite: 'Lien' },
    descReplacements: [
      [/Infobox/gi, 'Infobox (FR)'],
      [/Creates a clickable reference to a revision diff comparison between two versions of an article\./i, 'Crée un lien interactif vers la comparaison (diff) entre deux révisions d’un article.'],
      [/Cross-article encyclopedic reference linking directly to a target article and optional section\./i, 'Référence encyclopédique vers un autre article (et section facultative).'],
      [/Cites one or more contributors and automatically notifies their user talk page\./i, 'Mentionne un contributeur et envoie automatiquement une notification sur sa page de discussion.'],
    ],
    snippetReplacements: [
      [/\|page=/g, '|article='],
      [/\|from=/g, '|de='],
      [/\|to=/g, '|a='],
      [/\|text=/g, '|texte='],
      [/\{\{Article ref\|/gi, '{{Réf article|'],
      [/\|article=/g, '|article='],
      [/\|section=/g, '|section='],
      [/\|excerpt=/g, '|extrait='],
      [/\{\{Stub/gi, '{{Ébauche'],
      [/\{\{Citation needed/gi, '{{Référence nécessaire'],
      [/\{\{Under construction/gi, '{{En travaux'],
      [/\{\{Main\|/gi, '{{Article détaillé|'],
      [/\{\{See also\|/gi, '{{Voir aussi|'],
      [/\{\{Cite web/gi, '{{Lien web'],
      [/\{\{Reflist/gi, '{{Références'],
      [/\|title\s*=/g, '|titre='],
      [/\|subtitle\s*=/g, '|sous-titre='],
      [/\|caption\s*=/g, '|légende='],
      [/\|author\s*=/g, '|auteur='],
      [/\|date\s*=/g, '|date='],
      [/\|publisher\s*=/g, '|éditeur='],
    ],
  },
  DE: {
    namePrefixes: { info: 'Infobox', cite: 'Literatur' },
    descReplacements: [
      [/Infobox/gi, 'Infobox (DE)'],
      [/Creates a clickable reference to a revision diff comparison between two versions of an article\./i, 'Erstellt einen anklickbaren Verweis auf einen Versionsvergleich (Diff) zwischen zwei Revisionen.'],
      [/Cross-article encyclopedic reference linking directly to a target article and optional section\./i, 'Enzyklopädischer Querverweis auf einen anderen Artikel (mit optionalem Abschnitt).'],
      [/Cites one or more contributors and automatically notifies their user talk page\./i, 'Erwähnt Benutzer und benachrichtigt automatisch deren Diskussionsseite.'],
    ],
    snippetReplacements: [
      [/\|page=/g, '|seite='],
      [/\|from=/g, '|von='],
      [/\|to=/g, '|bis='],
      [/\|text=/g, '|text='],
      [/\{\{Article ref\|/gi, '{{Artikelverweis|'],
      [/\|article=/g, '|artikel='],
      [/\|section=/g, '|abschnitt='],
      [/\|excerpt=/g, '|auszug='],
      [/\{\{Stub/gi, '{{Lückenhaft'],
      [/\{\{Citation needed/gi, '{{Belege fehlen'],
      [/\{\{Under construction/gi, '{{In Arbeit'],
      [/\{\{Main\|/gi, '{{Hauptartikel|'],
      [/\{\{See also\|/gi, '{{Siehe auch|'],
      [/\{\{Cite web/gi, '{{Internetquelle'],
      [/\{\{Reflist/gi, '{{Einzelnachweise'],
      [/\|title\s*=/g, '|titel='],
      [/\|subtitle\s*=/g, '|untertitel='],
      [/\|image\s*=/g, '|bild='],
      [/\|caption\s*=/g, '|beschreibung='],
      [/\|author\s*=/g, '|autor='],
      [/\|date\s*=/g, '|datum='],
      [/\|publisher\s*=/g, '|verlag='],
    ],
  },
  IT: {
    namePrefixes: { info: 'Sinottico', cite: 'Cita' },
    descReplacements: [
      [/Infobox/gi, 'Tabella sinottica'],
      [/Creates a clickable reference to a revision diff comparison between two versions of an article\./i, 'Crea un riferimento interattivo al confronto (diff) tra due revisioni di una voce.'],
      [/Cross-article encyclopedic reference linking directly to a target article and optional section\./i, 'Riferimento enciclopedico a un’altra voce (e sezione facoltativa).'],
      [/Cites one or more contributors and automatically notifies their user talk page\./i, 'Cita uno o più utenti inviando una notifica nella loro pagina di discussione.'],
    ],
    snippetReplacements: [
      [/\|page=/g, '|voce='],
      [/\|from=/g, '|da='],
      [/\|to=/g, '|a='],
      [/\|text=/g, '|testo='],
      [/\{\{Article ref\|/gi, '{{Rif articolo|'],
      [/\|article=/g, '|voce='],
      [/\|section=/g, '|sezione='],
      [/\|excerpt=/g, '|estratto='],
      [/\{\{Stub/gi, '{{Abbozzo'],
      [/\{\{Citation needed/gi, '{{Senza fonti'],
      [/\{\{Under construction/gi, '{{In corso'],
      [/\{\{Main\|/gi, '{{Vedi anche|'],
      [/\{\{See also\|/gi, '{{Vedi anche|'],
      [/\{\{Cite web/gi, '{{Cita web'],
      [/\{\{Reflist/gi, '{{Note'],
      [/\|title\s*=/g, '|titolo='],
      [/\|subtitle\s*=/g, '|sottotitolo='],
      [/\|image\s*=/g, '|immagine='],
      [/\|caption\s*=/g, '|didascalia='],
      [/\|author\s*=/g, '|autore='],
      [/\|date\s*=/g, '|data='],
      [/\|publisher\s*=/g, '|editore='],
    ],
  },
};

export function getLocalizedTemplatePreset(
  preset: WikipediaTemplatePreset,
  lang = 'PT'
): {
  name: string;
  syntax: string;
  description: string;
  snippet: string;
} {
  const upper = (lang.toUpperCase() as 'PT' | 'EN' | 'ES' | 'FR' | 'DE' | 'IT');
  if (upper === 'PT') {
    return {
      name: preset.name,
      syntax: preset.syntax,
      description: preset.descriptionPt,
      snippet: preset.snippetPt,
    };
  }

  const enHeadMatch = /^\{\{([^|}\n]+)/.exec(preset.snippetEn.trim());
  const enName = enHeadMatch ? `{{${enHeadMatch[1].trim()}}}` : preset.name;
  if (upper === 'EN' || !(upper in LANG_PRESET_UI)) {
    return {
      name: enName,
      syntax: preset.syntax.replace(preset.name.replace(/^\{\{|\}\}$/g, ''), enName.replace(/^\{\{|\}\}$/g, '')),
      description: preset.descriptionEn,
      snippet: preset.snippetEn,
    };
  }

  const cfg = LANG_PRESET_UI[upper];
  let snippet = preset.snippetEn;
  for (const [re, rep] of cfg.snippetReplacements) {
    snippet = snippet.replace(re, rep);
  }
  let description = preset.descriptionEn;
  for (const [re, rep] of cfg.descReplacements) {
    description = description.replace(re, rep);
  }
  if (description === preset.descriptionEn) {
    const langTag =
      upper === 'ES'
        ? '[ES]'
        : upper === 'FR'
          ? '[FR]'
          : upper === 'DE'
            ? '[DE]'
            : '[IT]';
    description = `${langTag} ${preset.descriptionEn}`;
  }
  const localizedHeadMatch = /^\{\{([^|}\n]+)/.exec(snippet.trim());
  const localizedName = localizedHeadMatch
    ? `{{${localizedHeadMatch[1].trim()}}}`
    : enName;

  return {
    name: localizedName,
    syntax: preset.syntax.replace(
      preset.name.replace(/^\{\{|\}\}$/g, ''),
      localizedName.replace(/^\{\{|\}\}$/g, '')
    ),
    description,
    snippet,
  };
}

export function resolveLocalTemplatePage<
  T extends { slug: string; title: string; language?: string }
>(
  rawName: string,
  pagesBySlug: Map<string, T>,
  currentLang = 'PT'
): T | undefined {
  const bareTarget = extractTemplateBareName(rawName);
  if (!bareTarget) return undefined;
  const targetNorm = normalizeTemplateKey(bareTarget);
  const targetSlug = normalizeTemplateSlug(bareTarget);
  const cleanLang =
    currentLang
      .toUpperCase()
      .replace(/[^A-Z]/g, '')
      .slice(0, 10) || 'PT';

  // Build equivalent normalized names via multilingual aliases
  const equivalentNorms = new Set<string>([targetNorm]);
  for (const [canonical, aliases] of Object.entries(MULTILINGUAL_TEMPLATE_ALIASES)) {
    const group = [canonical, ...aliases];
    if (group.includes(targetNorm)) {
      group.forEach((item) => equivalentNorms.add(item));
    }
  }

  const templatePages: T[] = [];
  for (const page of pagesBySlug.values()) {
    if (isTemplatePageTitle(page.title)) {
      templatePages.push(page);
    }
  }

  // 1. Exact article-language priority: matching cleanLang first
  const findInCandidates = (candidates: T[]): T | undefined => {
    for (const p of candidates) {
      const pageBare = extractTemplateBareName(p.title);
      const pageNorm = normalizeTemplateKey(pageBare);
      if (pageNorm === targetNorm || normalizeTemplateSlug(pageBare) === targetSlug) {
        return p;
      }
    }
    for (const p of candidates) {
      const pageBare = extractTemplateBareName(p.title);
      const pageNorm = normalizeTemplateKey(pageBare);
      if (equivalentNorms.has(pageNorm)) {
        return p;
      }
    }
    return undefined;
  };

  const langMatched = templatePages.filter(
    (p) => (p.language ?? 'PT').toUpperCase() === cleanLang
  );
  const exactLangHit = findInCandidates(langMatched);
  if (exactLangHit) return exactLangHit;

  // 2. Fallback to direct slug lookup matching article resolution rules
  const prefNs = getTemplateNamespaceForLang(cleanLang);
  const slugCandidates = [
    cleanLang === 'PT'
      ? normalizeTemplateSlug(`${prefNs}:${bareTarget}`)
      : `${cleanLang.toLowerCase()}-${normalizeTemplateSlug(`${prefNs}:${bareTarget}`)}`,
    ...TEMPLATE_NAMESPACE_PREFIXES.map((ns) => normalizeTemplateSlug(`${ns}:${bareTarget}`)),
  ];
  for (const candidateSlug of slugCandidates) {
    const hit = pagesBySlug.get(candidateSlug);
    if (hit && (hit.language ?? 'PT').toUpperCase() === cleanLang) {
      return hit;
    }
  }

  // 3. Fallback across all template languages when currentLang doesn't have a translation yet
  const anyLangHit = findInCandidates(templatePages);
  if (anyLangHit) return anyLangHit;

  for (const candidateSlug of slugCandidates) {
    const hit = pagesBySlug.get(candidateSlug);
    if (hit) return hit;
  }

  return undefined;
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
  const bareName = extractTemplateBareName(rawName) || rawName;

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
    normalizedName: normalizeTemplateKey(bareName),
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
  const monthsByLang: Record<string, string[]> = {
    PT: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
    EN: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    ES: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
    FR: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
    DE: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
    IT: ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'],
  };
  const monthNames = monthsByLang[langUpper] ?? monthsByLang.EN;
  const monthNamesPt = monthsByLang.PT;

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
    currentmonthname: monthNames[now.getMonth()],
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

function formatDeathDateAndAge(
  dYearStr: string | undefined,
  dMonthStr: string | undefined,
  dDayStr: string | undefined,
  bYearStr: string | undefined,
  bMonthStr: string | undefined,
  bDayStr: string | undefined,
  isEn: boolean
): string | null {
  const dy = Number(dYearStr);
  const dm = Number(dMonthStr);
  const dd = Number(dDayStr);
  if (
    !Number.isInteger(dy) ||
    !Number.isInteger(dm) ||
    !Number.isInteger(dd) ||
    dm < 1 ||
    dm > 12 ||
    dd < 1 ||
    dd > 31
  ) {
    return null;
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
    ? `${monthsEn[dm - 1]} ${dd}, ${dy}`
    : `${dd} de ${monthsPt[dm - 1]} de ${dy}`;

  const by = Number(bYearStr);
  const bm = Number(bMonthStr);
  const bd = Number(bDayStr);
  if (
    Number.isInteger(by) &&
    Number.isInteger(bm) &&
    Number.isInteger(bd) &&
    bm >= 1 &&
    bm <= 12 &&
    bd >= 1 &&
    bd <= 31
  ) {
    let age = dy - by;
    if (dm < bm || (dm === bm && dd < bd)) {
      age -= 1;
    }
    if (age >= 0 && age <= 150) {
      return isEn
        ? `${datePart} (aged ${age})`
        : `${datePart} (${age} anos)`;
    }
  }
  return datePart;
}

function convertUnitValue(
  rawVal: string | undefined,
  fromRaw: string | undefined,
  toRaw: string | undefined,
  isEn: boolean
): string | null {
  const val = Number((rawVal ?? '').replace(',', '.'));
  if (!Number.isFinite(val)) return null;
  const from = normalizeTemplateKey(fromRaw ?? '');
  const to = normalizeTemplateKey(toRaw ?? '');

  const fmt = (n: number): string => {
    const rounded = Math.abs(n) >= 100 ? n.toFixed(1) : n.toFixed(2);
    const cleaned = rounded.replace(/\.0+$/, '').replace(/(\.\d)0$/, '$1');
    return isEn ? cleaned : cleaned.replace('.', ',');
  };

  if (from === 'km' && (to === 'mi' || !to)) {
    return `${fmt(val)} km (${fmt(val * 0.621371)} mi)`;
  }
  if (from === 'mi' && (to === 'km' || !to)) {
    return `${fmt(val)} mi (${fmt(val * 1.609344)} km)`;
  }
  if (from === 'm' && (to === 'ft' || !to)) {
    return `${fmt(val)} m (${fmt(val * 3.28084)} ft)`;
  }
  if (from === 'ft' && (to === 'm' || !to)) {
    return `${fmt(val)} ft (${fmt(val * 0.3048)} m)`;
  }
  if (from === 'kg' && (to === 'lb' || !to)) {
    return `${fmt(val)} kg (${fmt(val * 2.20462)} lb)`;
  }
  if (from === 'lb' && (to === 'kg' || !to)) {
    return `${fmt(val)} lb (${fmt(val * 0.453592)} kg)`;
  }
  if ((from === 'c' || from === '°c') && (to === 'f' || to === '°f' || !to)) {
    return `${fmt(val)} °C (${fmt((val * 9) / 5 + 32)} °F)`;
  }
  if ((from === 'f' || from === '°f') && (to === 'c' || to === '°c' || !to)) {
    return `${fmt(val)} °F (${fmt(((val - 32) * 5) / 9)} °C)`;
  }
  if (from === 'ha' && (to === 'km2' || to === 'km²' || !to)) {
    return `${fmt(val)} ha (${fmt(val / 100)} km²)`;
  }
  if ((from === 'km2' || from === 'km²') && (to === 'ha' || !to)) {
    return `${fmt(val)} km² (${fmt(val * 100)} ha)`;
  }
  if (from === 'km/h' && (to === 'mph' || !to)) {
    return `${fmt(val)} km/h (${fmt(val * 0.621371)} mph)`;
  }
  if (to) {
    return `${fmt(val)} ${fromRaw} (${toRaw})`;
  }
  return `${fmt(val)} ${fromRaw}`;
}

function mapLegendColorToken(rawColor: string | undefined): string {
  const key = normalizeTemplateKey(rawColor ?? '');
  switch (key) {
    case 'azul':
    case 'blue':
      return 'bg-[#3366CC]';
    case 'verde':
    case 'green':
      return 'bg-[#14866D]';
    case 'vermelho':
    case 'red':
      return 'bg-[#BA0000]';
    case 'amarelo':
    case 'yellow':
      return 'bg-[#FC3]';
    case 'laranja':
    case 'orange':
      return 'bg-[#D97706]';
    case 'roxo':
    case 'purple':
      return 'bg-[#6B46C1]';
    case 'preto':
    case 'black':
      return 'bg-[#202122]';
    default:
      return 'bg-[#A2A9B1]';
  }
}

type TemplateLocaleMap = {
  pt: string;
  en: string;
  es: string;
  fr: string;
  de: string;
  it: string;
};

function tLang(lang: string, map: TemplateLocaleMap): string {
  switch (lang.toUpperCase()) {
    case 'EN':
      return map.en;
    case 'ES':
      return map.es;
    case 'FR':
      return map.fr;
    case 'DE':
      return map.de;
    case 'IT':
      return map.it;
    default:
      return map.pt;
  }
}

const MULTILINGUAL_DIRECT_ALIAS_MAP: Record<string, string> = {
  esbozo: 'esboco',
  ebauche: 'esboco',
  luckenhaft: 'esboco',
  abbozzo: 'esboco',
  'cita requerida': 'carece de fontes',
  'sin referencias': 'carece de fontes',
  'fuentes': 'carece de fontes',
  'references necessaires': 'carece de fontes',
  'reference necessaire': 'carece de fontes',
  'belege fehlen': 'carece de fontes',
  'quellen fehlen': 'carece de fontes',
  'senza fonti': 'carece de fontes',
  'en construccion': 'em construcao',
  'en travaux': 'em construcao',
  'in arbeit': 'em construcao',
  'in corso': 'em construcao',
  desambiguacion: 'desambiguacao',
  homonymie: 'desambiguacao',
  begriffsklarung: 'desambiguacao',
  disambigua: 'desambiguacao',
  'articulo principal': 'artigo principal',
  'article detaille': 'artigo principal',
  hauptartikel: 'artigo principal',
  'voce principale': 'artigo principal',
  'vease tambien': 'ver tambem',
  'voir aussi': 'ver tambem',
  'siehe auch': 'ver tambem',
  'vedi anche': 'ver tambem',
  'mas detalles': 'mais detalhes',
  'pour plus de details': 'mais detalhes',
  weiterfuhrend: 'mais detalhes',
  approfondimento: 'mais detalhes',
  'no confundir': 'distinguir',
  'ne pas confondre': 'distinguir',
  'nicht verwechseln': 'distinguir',
  'non confondere': 'distinguir',
  'redirige aqui': 'redireciona',
  redirection: 'redireciona',
  weiterleitung: 'redireciona',
  rinvia: 'redireciona',
  citation: 'citacao',
  zitat: 'citacao',
  citazione: 'citacao',
  'cita web': 'citar web',
  'lien web': 'citar web',
  internetquelle: 'citar web',
  'cita pagina web': 'citar web',
  'cita libro': 'citar livro',
  ouvrage: 'citar livro',
  literatur: 'citar livro',
  'cita noticia': 'citar noticia',
  'article': 'citar periodico',
  listaref: 'referencias',
  'notes et references': 'referencias',
  einzelnachweise: 'referencias',
  note: 'referencias',
  'caja de navegacion': 'navbox',
  palette: 'navbox',
  navigationsleiste: 'navbox',
  'control de autoridades': 'controle de autoridade',
  'autorite': 'controle de autoridade',
  normdaten: 'controle de autoridade',
  'controllo di autorita': 'controle de autoridade',
  portail: 'portal',
  portale: 'portal',
  glosario: 'glossario',
  glossaire: 'glossario',
  glossar: 'glossario',
  chronologie: 'cronologia',
  zeitleiste: 'cronologia',
  infokasten: 'info',
  sinottico: 'info',
  'ref articulo': 'ref-artigo',
  'ref article': 'ref-artigo',
  artikelverweis: 'ref-artigo',
  'rif articolo': 'ref-artigo',
};

const EN_BADGE_TRANSLATIONS: Record<string, { es: string; fr: string; de: string; it: string }> = {
  Stub: { es: 'Esbozo', fr: 'Ébauche', de: 'Lückenhaft', it: 'Abbozzo' },
  'In progress': { es: 'En construcción', fr: 'En travaux', de: 'In Arbeit', it: 'In corso' },
  'Citations needed': { es: 'Cita requerida', fr: 'Références nécessaires', de: 'Belege fehlen', it: 'Senza fonti' },
  'Primary sources': { es: 'Fuentes primarias', fr: 'Sources primaires', de: 'Primärquellen', it: 'Fonti primarie' },
  Neutrality: { es: 'Neutralidad', fr: 'Neutralité', de: 'Neutralität', it: 'Neutralità' },
  Context: { es: 'Contextualizar', fr: 'Contexte', de: 'Kontext', it: 'Contesto' },
  Wikify: { es: 'Wikificar', fr: 'À wikifier', de: 'Wikifizieren', it: 'Wikificare' },
  Merge: { es: 'Fusionar', fr: 'Fusion', de: 'Zusammenführen', it: 'Unire' },
  Translation: { es: 'Traducción', fr: 'Traduction', de: 'Übersetzung', it: 'Traduzione' },
  'Current event': { es: 'Evento actual', fr: 'Événement récent', de: 'Aktuelles Ereignis', it: 'Evento in corso' },
  'Dead end': { es: 'Sin enlaces', fr: 'Impasse', de: 'Sackgasse', it: 'Senza uscita' },
  Orphan: { es: 'Huérfano', fr: 'Orphelin', de: 'Verwaist', it: 'Orfana' },
  'Image needed': { es: 'Imagen solicitada', fr: 'Image requise', de: 'Bild gewünscht', it: 'Immagine richiesta' },
  Disambiguation: { es: 'Desambiguación', fr: 'Homonymie', de: 'Begriffsklärung', it: 'Disambigua' },
  'Editorial review': { es: 'Revisión editorial', fr: 'Relecture', de: 'Redaktionelle Prüfung', it: 'Revisione' },
  'Update needed': { es: 'Actualizar', fr: 'Mise à jour', de: 'Veraltet', it: 'Aggiornare' },
  'No footnotes': { es: 'Sin notas al pie', fr: 'Sans notes', de: 'Keine Einzelnachweise', it: 'Senza note' },
  'Clarification needed': { es: 'Aclarar', fr: 'À clarifier', de: 'Klärungsbedarf', it: 'Chiarire' },
  'Featured article': { es: 'Artículo destacado', fr: 'Article de qualité', de: 'Exzellenter Artikel', it: 'Voce in vetrina' },
  'Good article': { es: 'Artículo bueno', fr: 'Bon article', de: 'Lesenswerter Artikel', it: 'Voce di qualità' },
  Uncategorized: { es: 'Sin categoría', fr: 'Sans catégorie', de: 'Unkategorisiert', it: 'Senza categorie' },
  Notice: { es: 'Aviso', fr: 'Avis', de: 'Hinweis', it: 'Avviso' },
  Protected: { es: 'Protegida', fr: 'Protégée', de: 'Geschützt', it: 'Protetta' },
  'Semi-protected': { es: 'Semiprotegida', fr: 'Semi-protégée', de: 'Halbgeschützt', it: 'Semiprotetta' },
  'Authority control': { es: 'Control de autoridades', fr: 'Autorité', de: 'Normdaten', it: 'Controllo di autorità' },
  'citation needed': { es: 'cita requerida', fr: 'réf. nécessaire', de: 'Beleg fehlt', it: 'senza fonte' },
  'who?': { es: '¿quién?', fr: 'qui ?', de: 'wer?', it: 'chi?' },
  'when?': { es: '¿cuándo?', fr: 'quand ?', de: 'wann?', it: 'quando?' },
  'where?': { es: '¿dónde?', fr: 'où ?', de: 'wo?', it: 'dove?' },
  'why?': { es: '¿por qué?', fr: 'pourquoi ?', de: 'warum?', it: 'perché?' },
  vague: { es: 'vago', fr: 'vague', de: 'unklar', it: 'vago' },
  INFOBOX: { es: 'FICHA', fr: 'INFOBOX', de: 'INFOBOX', it: 'SINOTTICO' },
};

function localizeEnStringForLang(value: string, lang: string): string {
  const upper = lang.toUpperCase();
  if (upper !== 'ES' && upper !== 'FR' && upper !== 'DE' && upper !== 'IT') {
    return value;
  }
  const key = upper.toLowerCase() as 'es' | 'fr' | 'de' | 'it';
  if (value in EN_BADGE_TRANSLATIONS) {
    return EN_BADGE_TRANSLATIONS[value][key];
  }
  if (value.startsWith('INFOBOX · ')) {
    const cat = value.slice('INFOBOX · '.length);
    const catMap: Record<string, Record<'es' | 'fr' | 'de' | 'it', string>> = {
      BIOGRAPHY: { es: 'BIOGRAFÍA', fr: 'BIOGRAPHIE', de: 'BIOGRAFIE', it: 'BIOGRAFIA' },
      GEOGRAPHY: { es: 'GEOGRAFÍA', fr: 'GÉOGRAPHIE', de: 'GEOGRAFIE', it: 'GEOGRAFIA' },
      TECHNOLOGY: { es: 'TECNOLOGÍA', fr: 'TECHNOLOGIE', de: 'TECHNOLOGIE', it: 'TECNOLOGIA' },
      SPORTS: { es: 'DEPORTES', fr: 'SPORTS', de: 'SPORT', it: 'SPORT' },
      CULTURE: { es: 'CULTURA', fr: 'CULTURE', de: 'KULTUR', it: 'CULTURA' },
      INSTITUTIONAL: { es: 'INSTITUCIONAL', fr: 'INSTITUTIONNEL', de: 'INSTITUTION', it: 'ISTITUZIONALE' },
      SCIENCE: { es: 'CIENCIA', fr: 'SCIENCE', de: 'WISSENSCHAFT', it: 'SCIENZA' },
      NATURE: { es: 'NATURALEZA', fr: 'NATURE', de: 'NATUR', it: 'NATURA' },
    };
    const localizedCat = catMap[cat]?.[key] ?? cat;
    const prefix = key === 'es' ? 'FICHA' : key === 'it' ? 'SINOTTICO' : 'INFOBOX';
    return `${prefix} · ${localizedCat}`;
  }
  return value;
}

function localizeResolvedTemplateModel(
  model: ResolvedTemplateModel,
  lang: string
): ResolvedTemplateModel {
  const upper = lang.toUpperCase();
  if (upper === 'PT' || upper === 'EN') return model;
  if (model.kind === 'ambox') {
    return {
      ...model,
      badge: localizeEnStringForLang(model.badge, upper),
    };
  }
  if (model.kind === 'infobox') {
    return {
      ...model,
      headerLabel: model.headerLabel
        ? localizeEnStringForLang(model.headerLabel, upper)
        : undefined,
    };
  }
  if (model.kind === 'inline-tag') {
    return {
      ...model,
      label: localizeEnStringForLang(model.label, upper),
    };
  }
  if (model.kind === 'authority') {
    return {
      ...model,
      title: localizeEnStringForLang(model.title, upper),
    };
  }
  if (model.kind === 'references') {
    return {
      ...model,
      title: tLang(upper, {
        pt: model.title,
        en: model.title,
        es: 'Las referencias y fuentes citadas en este artículo siguen las políticas de verificación y protección contra rastreadores de MinimoWiki.',
        fr: 'Les références et sources citées dans cet article respectent les règles de vérification et d’anti-pistage de MinimoWiki.',
        de: 'Die in diesem Artikel angeführten Quellen und Einzelnachweise folgen den Prüf- und Datenschutzregeln von MinimoWiki.',
        it: 'Le fonti e i riferimenti bibliografici citati in questa voce rispettano le norme di verifica e protezione dai tracker di MinimoWiki.',
      }),
    };
  }
  return model;
}

export function resolveBuiltInTemplate(
  parsed: ParsedTemplateCall,
  lang = 'PT'
): ResolvedTemplateModel | null {
  const rawNormalized = parsed.normalizedName;
  const canonicalName =
    MULTILINGUAL_DIRECT_ALIAS_MAP[rawNormalized] ?? rawNormalized;

  // 0A. Referência direta de Diff ({{Diff|página=...|de=1|para=2|texto=...}})
  if (
    canonicalName === 'diff' ||
    canonicalName === 'diff link' ||
    canonicalName === 'comparar revisoes'
  ) {
    const pageTarget =
      pickNamed(parsed, [
        'pagina',
        'página',
        'page',
        'artigo',
        'article',
        'artículo',
        'articulo',
        'seite',
        'voce',
      ]) ||
      parsed.positional[0] ||
      '';
    const rawFrom =
      pickNamed(parsed, ['de', 'from', 'desde', 'von', 'da', 'ant']) ??
      parsed.positional[1];
    const rawTo =
      pickNamed(parsed, ['para', 'to', 'hasta', 'a', 'bis', 'nova']) ??
      parsed.positional[2];
    const toNum = Number(rawTo);
    const fromNum = rawFrom !== undefined ? Number(rawFrom) : Math.max(0, toNum - 1);
    if (Number.isInteger(toNum) && toNum >= 1 && Number.isInteger(fromNum) && fromNum >= 0) {
      const fromVer = Math.min(fromNum, toNum);
      const toVer = Math.max(fromNum, toNum);
      const label =
        pickNamed(parsed, ['texto', 'text', 'rotulo', 'rótulo', 'label', 'texte', 'testo']) ||
        parsed.positional[3] ||
        tLang(lang, {
          pt: `${pageTarget ? `${pageTarget} · ` : ''}Diff v${fromVer} → v${toVer}`,
          en: `${pageTarget ? `${pageTarget} · ` : ''}Diff v${fromVer} → v${toVer}`,
          es: `${pageTarget ? `${pageTarget} · ` : ''}Diff v${fromVer} → v${toVer}`,
          fr: `${pageTarget ? `${pageTarget} · ` : ''}Diff v${fromVer} → v${toVer}`,
          de: `${pageTarget ? `${pageTarget} · ` : ''}Diff v${fromVer} → v${toVer}`,
          it: `${pageTarget ? `${pageTarget} · ` : ''}Diff v${fromVer} → v${toVer}`,
        });
      const note = pickNamed(parsed, ['nota', 'note', 'motivo', 'resumo', 'summary']);
      return {
        kind: 'diff-ref',
        pageTarget,
        fromVersion: fromVer,
        toVersion: toVer,
        label,
        note,
      };
    }
  }

  // 0B. Referência a outro artigo ({{Ref-artigo|artigo=...|seção=...|trecho=...}})
  if (
    canonicalName === 'ref-artigo' ||
    canonicalName === 'ref artigo' ||
    canonicalName === 'article ref' ||
    canonicalName === 'referencia artigo' ||
    canonicalName === 'artigo relacionado'
  ) {
    const target =
      pickNamed(parsed, [
        'artigo',
        'article',
        'artículo',
        'articulo',
        'pagina',
        'página',
        'page',
        'artikel',
        'voce',
      ]) ||
      parsed.positional[0] ||
      '';
    if (target) {
      const section =
        pickNamed(parsed, ['secao', 'seção', 'section', 'sección', 'seccion', 'abschnitt', 'sezione']) ||
        parsed.positional[1];
      const label = pickNamed(parsed, ['rotulo', 'rótulo', 'label', 'titulo', 'título', 'title']);
      const excerpt =
        pickNamed(parsed, ['trecho', 'excerpt', 'extracto', 'extrait', 'auszug', 'estratto', 'texto', 'text']) ||
        parsed.positional[2];
      const note = pickNamed(parsed, ['nota', 'note', 'contexto', 'context']);
      return {
        kind: 'article-ref',
        target,
        section,
        label,
        excerpt,
        note,
      };
    }
  }

  // 0C. Citação de usuário ({{Ping|Nome}}, {{Menção|Nome}}, {{Resposta a|Nome}}, {{Usuário|Nome}})
  if (
    canonicalName === 'ping' ||
    canonicalName === 'mencao' ||
    canonicalName === 'resposta a' ||
    canonicalName === 'reply to' ||
    canonicalName === 'usuario' ||
    canonicalName === 'usuaria' ||
    canonicalName === 'user' ||
    canonicalName === 'u'
  ) {
    const users = [
      ...parsed.positional,
      ...[
        pickNamed(parsed, ['usuario', 'usuário', 'user', 'utilisateur', 'benutzer', 'utente', 'nome', 'name', 'alvo', 'target']) || '',
      ].filter(Boolean),
    ]
      .map((u) => u.trim())
      .filter(Boolean);
    if (users.length > 0) {
      const prefix =
        canonicalName === 'resposta a' || canonicalName === 'reply to'
          ? tLang(lang, {
              pt: 'Em resposta a',
              en: 'Replying to',
              es: 'En respuesta a',
              fr: 'En réponse à',
              de: 'Antwort an',
              it: 'In risposta a',
            })
          : undefined;
      return {
        kind: 'user-mention',
        users,
        prefix,
      };
    }
  }

  const effectiveParsed: ParsedTemplateCall =
    canonicalName === rawNormalized
      ? parsed
      : { ...parsed, normalizedName: canonicalName };
  const resolved = resolveBuiltInTemplateInternal(
    effectiveParsed,
    lang.toUpperCase() === 'PT' ? 'PT' : lang.toUpperCase() === 'EN' ? 'EN' : 'EN'
  );
  if (!resolved) return null;
  return localizeResolvedTemplateModel(resolved, lang);
}

function resolveBuiltInTemplateInternal(
  parsed: ParsedTemplateCall,
  lang = 'PT'
): ResolvedTemplateModel | null {
  const name = parsed.normalizedName;
  const isEn = lang.toUpperCase() === 'EN';

  // 1. Infobox / Caixa de informação (inclui Info/*, Infobox *, Ficha *, Taxocaixa, Chembox, Drugbox, Geobox)
  if (
    name === 'info' ||
    name === 'infocaixa' ||
    name === 'infobox' ||
    name === 'caixa de informacao' ||
    name === 'taxocaixa' ||
    name === 'taxobox' ||
    name === 'speciesbox' ||
    name === 'ficha taxonomica' ||
    name === 'chembox' ||
    name === 'drugbox' ||
    name === 'geobox' ||
    name.startsWith('info/') ||
    name.startsWith('infobox ') ||
    name.startsWith('infobox/') ||
    name.startsWith('ficha ') ||
    name.startsWith('ficha/') ||
    name.startsWith('dados ')
  ) {
    const reservedKeys = new Set([
      'titulo',
      'title',
      'titre',
      'titel',
      'titolo',
      'nome',
      'name',
      'nom',
      'nombre',
      'nome completo',
      'full name',
      'official name',
      'nome oficial',
      'subtitulo',
      'subtitle',
      'sous titre',
      'untertitel',
      'sottotitolo',
      'imagem',
      'image',
      'imagen',
      'bild',
      'immagine',
      'foto',
      'logo',
      'capa',
      'legenda',
      'caption',
      'pie',
      'beschreibung',
      'didascalia',
      'imagem legenda',
      'rodape',
      'footer',
      'notas',
      'tipo info',
      'header label',
    ]);

    const inferInfoboxMeta = (
      rawName: string
    ): {
      defaultTitle: string;
      headerLabel: string;
      headerTone: InfoboxHeaderTone;
    } => {
      if (
        rawName.includes('taxo') ||
        rawName.includes('species') ||
        rawName.includes('virus') ||
        rawName.includes('bacteria') ||
        rawName.includes('area protegida') ||
        rawName.includes('protected area') ||
        rawName.includes('parque') ||
        rawName.includes('deserto') ||
        rawName.includes('ecoregion') ||
        rawName.includes('era geologica') ||
        rawName.includes('geological period')
      ) {
        return {
          defaultTitle: isEn
            ? 'Taxonomic & ecological record'
            : 'Classificação biológica e ambiental',
          headerLabel:
            rawName.includes('taxo') ||
            rawName.includes('species') ||
            rawName.includes('virus') ||
            rawName.includes('bacteria')
              ? isEn
                ? 'TAXOBOX · BIOLOGY'
                : 'TAXOCAIXA · BIOLOGIA'
              : isEn
                ? 'INFOBOX · NATURE'
                : 'INFOCAIXA · NATUREZA',
          headerTone: 'nature',
        };
      }
      if (
        rawName.includes('biografia') ||
        rawName.includes('person') ||
        (rawName.includes('politico') && !rawName.includes('partido')) ||
        rawName.includes('officeholder') ||
        rawName.includes('cientista') ||
        rawName.includes('scientist') ||
        rawName.includes('atleta') ||
        rawName.includes('sportsperson') ||
        rawName.includes('futebolista') ||
        rawName.includes('football biography') ||
        rawName.includes('musico') ||
        rawName.includes('musica/artista') ||
        rawName.includes('musical artist') ||
        rawName.includes('escritor') ||
        rawName.includes('writer') ||
        rawName.includes('filosofo') ||
        rawName.includes('philosopher') ||
        rawName.includes('cineasta') ||
        rawName.includes('filmmaker') ||
        rawName.includes('artista') ||
        rawName === 'infobox artist' ||
        rawName.includes('monarca') ||
        rawName.includes('royalty') ||
        rawName === 'info/militar' ||
        rawName.includes('military person') ||
        rawName.includes('santo') ||
        rawName === 'infobox saint'
      ) {
        return {
          defaultTitle: isEn ? 'Biography' : 'Biografia',
          headerLabel: isEn ? 'INFOBOX · BIOGRAPHY' : 'INFOCAIXA · BIOGRAFIA',
          headerTone: 'bio',
        };
      }
      if (
        rawName.includes('local') ||
        rawName.includes('pais') ||
        rawName.includes('country') ||
        rawName.includes('municipio') ||
        rawName.includes('city') ||
        rawName.includes('settlement') ||
        rawName.includes('geobox') ||
        rawName === 'info/rio' ||
        rawName === 'infobox river' ||
        /\brio\b/.test(rawName) ||
        rawName.includes('montanha') ||
        rawName.includes('mountain') ||
        rawName.includes('ilha') ||
        rawName.includes('islands') ||
        rawName.includes('estado') ||
        rawName.includes('subdivision') ||
        rawName.includes('lago') ||
        rawName.includes('body of water') ||
        rawName.includes('vulcao') ||
        rawName.includes('volcano') ||
        rawName.includes('caverna') ||
        rawName.includes('cave') ||
        rawName.includes('cachoeira') ||
        rawName.includes('waterfall') ||
        rawName.includes('geleira') ||
        rawName.includes('glacier') ||
        rawName.includes('oceano') ||
        rawName.includes('ocean') ||
        rawName.includes('peninsula') ||
        rawName.includes('patrimonio mundial') ||
        rawName.includes('world heritage') ||
        rawName.includes('bairro') ||
        rawName.includes('neighborhood') ||
        rawName.includes('cratera') ||
        rawName.includes('crater') ||
        rawName.includes('sitio arqueologico') ||
        rawName.includes('ancient site') ||
        rawName.includes('terremoto') ||
        rawName.includes('earthquake')
      ) {
        return {
          defaultTitle: isEn ? 'Geography' : 'Localidade',
          headerLabel: isEn ? 'INFOBOX · GEOGRAPHY' : 'INFOCAIXA · GEOGRAFIA',
          headerTone: 'geo',
        };
      }
      if (
        rawName.includes('elemento') ||
        rawName.includes('element') ||
        rawName.includes('composto') ||
        rawName.includes('chembox') ||
        rawName.includes('medicamento') ||
        rawName.includes('drugbox') ||
        rawName.includes('vacina') ||
        rawName.includes('vaccine') ||
        rawName.includes('doenca') ||
        rawName.includes('medical') ||
        rawName.includes('anatomia') ||
        rawName.includes('anatomy') ||
        rawName.includes('planeta') ||
        rawName.includes('planet') ||
        rawName.includes('exoplaneta') ||
        rawName.includes('missao espacial') ||
        rawName.includes('spaceflight') ||
        rawName.includes('satelite') ||
        rawName.includes('spacecraft') ||
        rawName.includes('telescopio') ||
        rawName.includes('telescope') ||
        rawName.includes('observatorio') ||
        rawName.includes('observatory') ||
        rawName.includes('estrela') ||
        rawName === 'infobox star' ||
        rawName.includes('galaxia') ||
        rawName.includes('galaxy') ||
        rawName.includes('mineral') ||
        rawName.includes('unidade') ||
        rawName === 'infobox unit' ||
        rawName.includes('constante fisica') ||
        rawName.includes('physical quantity') ||
        rawName.includes('periodico') ||
        rawName.includes('journal') ||
        rawName.includes('constelacao') ||
        rawName.includes('constellation') ||
        rawName.includes('estacao espacial') ||
        rawName.includes('space station') ||
        rawName.includes('cometa') ||
        rawName.includes('comet') ||
        rawName.includes('agencia espacial') ||
        rawName.includes('space agency')
      ) {
        return {
          defaultTitle: isEn ? 'Scientific record' : 'Ficha científica',
          headerLabel: isEn ? 'INFOBOX · SCIENCE' : 'INFOCAIXA · CIÊNCIA',
          headerTone: 'science',
        };
      }
      if (
        rawName.includes('software') ||
        rawName.includes('hardware') ||
        rawName.includes('sitio') ||
        rawName.includes('website') ||
        rawName.includes('rede social') ||
        rawName.includes('social network') ||
        rawName.includes('automovel') ||
        rawName.includes('automobile') ||
        rawName.includes('algoritmo') ||
        rawName.includes('algorithm') ||
        rawName.includes('linguagem de programacao') ||
        rawName.includes('programming language') ||
        rawName.includes('formato de arquivo') ||
        rawName.includes('file format') ||
        rawName.includes('sistema operacional') ||
        rawName === 'infobox os' ||
        rawName.includes('aeronave') ||
        rawName.includes('aircraft') ||
        rawName.includes('navio') ||
        rawName.includes('ship') ||
        rawName.includes('aeroporto') ||
        rawName.includes('airport') ||
        rawName.includes('estacao') ||
        rawName.includes('station') ||
        rawName.includes('ferrovia') ||
        rawName.includes('rail line') ||
        rawName.includes('metro') ||
        rawName.includes('porto') ||
        rawName === 'infobox port' ||
        rawName.includes('usina') ||
        rawName.includes('power station') ||
        rawName.includes('barragem') ||
        rawName === 'infobox dam' ||
        rawName.includes('protocolo') ||
        rawName.includes('network protocol') ||
        rawName.includes('distribuicao linux') ||
        rawName.includes('linux distribution') ||
        rawName.includes('console') ||
        rawName.includes('navegador') ||
        rawName.includes('web browser') ||
        rawName.includes('rodovia') ||
        rawName === 'infobox road' ||
        rawName.includes('ponte') ||
        rawName.includes('bridge') ||
        rawName.includes('viaduto') ||
        rawName.includes('viaduct') ||
        rawName.includes('foguete') ||
        rawName.includes('rocket')
      ) {
        return {
          defaultTitle: isEn ? 'Technical specs' : 'Ficha técnica',
          headerLabel: isEn ? 'INFOBOX · TECHNOLOGY' : 'INFOCAIXA · TECNOLOGIA',
          headerTone: 'tech',
        };
      }
      if (
        rawName.includes('clube') ||
        rawName.includes('football club') ||
        rawName.includes('esporte') ||
        rawName.includes('modalidade esportiva') ||
        rawName === 'infobox sport' ||
        rawName.includes('competicao esportiva') ||
        rawName.includes('campeonato') ||
        rawName.includes('sports league') ||
        rawName.includes('jogos olimpicos') ||
        rawName.includes('olympic games') ||
        rawName.includes('estadio') ||
        rawName === 'infobox venue'
      ) {
        return {
          defaultTitle: isEn ? 'Sports' : 'Esporte',
          headerLabel: isEn ? 'INFOBOX · SPORTS' : 'INFOCAIXA · ESPORTE',
          headerTone: 'sport',
        };
      }
      if (
        rawName.includes('obra') ||
        rawName.includes('work') ||
        rawName.includes('livro') ||
        rawName.includes('book') ||
        rawName.includes('filme') ||
        rawName.includes('film') ||
        rawName.includes('serie') ||
        rawName.includes('television') ||
        rawName.includes('album') ||
        rawName.includes('cancao') ||
        rawName.includes('song') ||
        rawName.includes('jogo') ||
        rawName.includes('video game') ||
        rawName.includes('personagem') ||
        rawName.includes('character') ||
        rawName.includes('idioma') ||
        rawName.includes('language') ||
        rawName.includes('familia linguistica') ||
        rawName.includes('pintura') ||
        rawName.includes('artwork') ||
        rawName.includes('jornal') ||
        rawName.includes('newspaper') ||
        rawName.includes('revista') ||
        rawName.includes('magazine') ||
        rawName.includes('emissora') ||
        rawName.includes('peca de teatro') ||
        rawName === 'infobox play' ||
        rawName.includes('quadrinhos') ||
        rawName.includes('comic') ||
        rawName.includes('podcast') ||
        rawName.includes('alimento') ||
        rawName.includes('food') ||
        rawName.includes('instrumento musical') ||
        rawName === 'infobox instrument' ||
        rawName.includes('genero musical') ||
        rawName.includes('music genre') ||
        rawName.includes('festival') ||
        rawName.includes('sistema de escrita') ||
        rawName.includes('writing system') ||
        rawName.includes('movimento artistico') ||
        rawName.includes('art movement') ||
        rawName.includes('museu virtual') ||
        rawName.includes('digital museum') ||
        rawName.includes('opera') ||
        rawName.includes('escultura') ||
        rawName.includes('sculpture')
      ) {
        return {
          defaultTitle: isEn ? 'Creative work' : 'Obra e cultura',
          headerLabel: isEn ? 'INFOBOX · CULTURE' : 'INFOCAIXA · CULTURA',
          headerTone: 'culture',
        };
      }
      if (
        rawName.includes('organizacao') ||
        rawName.includes('organization') ||
        rawName.includes('empresa') ||
        rawName.includes('company') ||
        rawName.includes('editora') ||
        rawName.includes('publisher') ||
        rawName.includes('banco') ||
        rawName === 'infobox bank' ||
        rawName.includes('companhia aerea') ||
        rawName.includes('airline') ||
        rawName.includes('hospital') ||
        rawName.includes('biblioteca') ||
        rawName.includes('library') ||
        rawName.includes('constituicao') ||
        rawName.includes('constitution') ||
        rawName.includes('universidade') ||
        rawName.includes('university') ||
        rawName.includes('museu') ||
        rawName.includes('museum') ||
        rawName.includes('edificio') ||
        rawName.includes('building') ||
        rawName.includes('castelo') ||
        rawName.includes('castle') ||
        rawName.includes('evento') ||
        rawName.includes('event') ||
        rawName.includes('batalha') ||
        rawName.includes('military conflict') ||
        rawName.includes('premio') ||
        rawName.includes('award') ||
        rawName.includes('religiao') ||
        rawName.includes('religion') ||
        rawName.includes('mitologia') ||
        rawName.includes('deity') ||
        /\blei\b/.test(rawName) ||
        rawName.includes('legislation') ||
        rawName.includes('tratado') ||
        rawName.includes('treaty') ||
        rawName.includes('eleicao') ||
        rawName.includes('election') ||
        rawName.includes('partido') ||
        rawName.includes('political party') ||
        rawName.includes('moeda') ||
        rawName.includes('currency') ||
        rawName.includes('sindicato') ||
        rawName === 'infobox union' ||
        rawName.includes('tribunal') ||
        rawName === 'infobox court' ||
        /\bguerra\b/.test(rawName) ||
        rawName === 'infobox war'
      ) {
        return {
          defaultTitle: isEn ? 'Institution & history' : 'História e sociedade',
          headerLabel: isEn
            ? 'INFOBOX · INSTITUTIONAL'
            : 'INFOCAIXA · INSTITUCIONAL',
          headerTone: 'institution',
        };
      }
      return {
        defaultTitle: isEn ? 'Information' : 'Ficha informativa',
        headerLabel: isEn ? 'INFOBOX' : 'INFOCAIXA',
        headerTone: 'neutral',
      };
    };

    const meta = inferInfoboxMeta(name);
    const title =
      pickNamed(parsed, [
        'título',
        'titulo',
        'title',
        'titre',
        'titel',
        'titolo',
        'nome',
        'name',
        'nom',
        'nombre',
        'nome completo',
        'full name',
        'nome oficial',
        'official name',
      ]) ||
      parsed.positional[0] ||
      meta.defaultTitle;
    const subtitle = pickNamed(parsed, [
      'subtítulo',
      'subtitulo',
      'subtitle',
      'sous titre',
      'untertitel',
      'sottotitolo',
      'nome nativo',
      'native name',
      'nome original',
      'original name',
    ]);
    const headerLabel =
      pickNamed(parsed, ['tipo info', 'header label']) || meta.headerLabel;
    const imageUrl = pickNamed(parsed, [
      'imagem',
      'image',
      'imagen',
      'bild',
      'immagine',
      'foto',
      'logo',
      'capa',
    ]);
    const imageCaption = pickNamed(parsed, [
      'legenda',
      'caption',
      'pie',
      'beschreibung',
      'didascalia',
      'imagem legenda',
    ]);
    const footer = pickNamed(parsed, ['rodapé', 'rodape', 'footer', 'notas']);

    const isSectionKey = (rawKey: string): boolean => {
      const k = normalizeTemplateKey(rawKey);
      return (
        /^secao\d*$/.test(k) ||
        /^seccion\d*$/.test(k) ||
        /^sezione\d*$/.test(k) ||
        /^abschnitt\d*$/.test(k) ||
        /^section\d*$/.test(k) ||
        /^grupo\d*$/.test(k) ||
        /^cabecalho\d*$/.test(k) ||
        /^heading\d*$/.test(k)
      );
    };

    const rows: InfoboxRow[] = [];
    const fields: Array<{ label: string; value: string }> = [];

    for (const { key, value } of parsed.orderedNamed) {
      const trimmedVal = value.trim();
      if (!trimmedVal) continue;
      if (reservedKeys.has(normalizeTemplateKey(key))) continue;
      if (isSectionKey(key)) {
        rows.push({ type: 'section', title: trimmedVal });
      } else {
        const cleanLabel = key.trim();
        rows.push({ type: 'field', label: cleanLabel, value: trimmedVal });
        fields.push({ label: cleanLabel, value: trimmedVal });
      }
    }

    return {
      kind: 'infobox',
      title,
      subtitle,
      headerLabel,
      headerTone: meta.headerTone,
      imageUrl,
      imageCaption,
      footer,
      fields,
      rows,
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

  // 7b. Novos avisos editoriais (Sem notas, Esclarecer, COI, Globalizar, Expandir seção, Lista incompleta, Dividir)
  if (
    name === 'sem notas' ||
    name === 'sem notas no texto' ||
    name === 'no footnotes' ||
    name === 'more footnotes'
  ) {
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'No footnotes' : 'Sem notas',
      title: isEn
        ? 'This article includes a list of references, but lacks inline citations'
        : 'Este artigo lista referências gerais, mas carece de notas no texto',
      body: isEn
        ? 'Link specific statements in the body prose directly to the listed sources for clearer verification.'
        : 'Associe as afirmações ao longo do texto diretamente às fontes citadas ao final do verbete.',
    };
  }

  if (name === 'esclarecer' || name === 'clarify' || name === 'obscuro') {
    const reason =
      pickNamed(parsed, ['motivo', 'reason', 'texto']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Clarification needed' : 'Esclarecer',
      title: isEn
        ? 'A passage in this article requires clarification'
        : 'Este artigo ou trecho necessita de esclarecimento',
      body:
        reason ||
        (isEn
          ? 'Please rewrite ambiguous statements with precise terminology and context.'
          : 'Reescreva passagens ambíguas especificando termos, datas ou sujeitos exatos.'),
    };
  }

  if (
    name === 'conflito de interesse' ||
    name === 'autobiografia' ||
    name === 'coi' ||
    name === 'autobiography'
  ) {
    const reason =
      pickNamed(parsed, ['motivo', 'reason', 'texto']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Conflict of interest' : 'Conflito de interesse',
      title: isEn
        ? 'A major contributor appears to have a close connection with its subject'
        : 'Possível conflito de interesse ou conteúdo autobiográfico',
      body:
        reason ||
        (isEn
          ? 'Review carefully for neutral point of view and independent secondary sourcing.'
          : 'Recomenda-se revisão independente para garantir neutralidade e fontes sem vínculo direto.'),
    };
  }

  if (
    name === 'globalizar' ||
    name === 'globalize' ||
    name === 'visao regional'
  ) {
    const region =
      pickNamed(parsed, ['regiao', 'região', 'region', 'pais', 'país']) ||
      parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Globalize' : 'Globalizar',
      title: isEn
        ? 'The examples and perspective in this article may not represent a worldwide view'
        : 'Este artigo apresenta enfoque geográfico ou cultural restrito',
      body: region
        ? region
        : isEn
          ? 'Improve this article by adding international context and comparative data.'
          : 'Amplie a abordagem incluindo exemplos, legislação ou dados de outras regiões.',
    };
  }

  if (
    name === 'expandir secao' ||
    name === 'expandir secção' ||
    name === 'expand section'
  ) {
    const reason =
      pickNamed(parsed, ['motivo', 'reason', 'texto']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Expand section' : 'Expandir seção',
      title: isEn
        ? 'This section needs expansion'
        : 'Esta seção encontra-se incompleta e pode ser expandida',
      body:
        reason ||
        (isEn
          ? 'You can help by adding verified facts and citations to this section.'
          : 'Colabore acrescentando informações verificáveis e contexto histórico nesta seção.'),
    };
  }

  if (
    name === 'lista incompleta' ||
    name === 'dynamic list' ||
    name === 'incomplete list'
  ) {
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Incomplete list' : 'Lista incompleta',
      title: isEn
        ? 'This is a dynamic list and may never be able to satisfy particular standards for completeness'
        : 'Esta é uma lista dinâmica e possivelmente incompleta',
      body: isEn
        ? 'You can help by adding missing entries supported by reliable sources.'
        : 'Você pode ajudar adicionando novos itens com referências confiáveis.',
    };
  }

  if (
    name === 'dividir' ||
    name === 'desmembrar' ||
    name === 'split'
  ) {
    const target =
      pickNamed(parsed, ['pagina', 'página', 'page', 'artigo']) ||
      parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Split' : 'Dividir',
      title: isEn
        ? 'It has been suggested that this article be split into multiple articles'
        : 'Foi proposta a divisão deste artigo em verbetes separados',
      body: target
        ? isEn
          ? `Suggested separate page: [[${target}]]. Discuss before separating sections.`
          : `Sugestão de novo verbete derivado: [[${target}]]. Avalie antes de desmembrar as seções.`
        : isEn
          ? 'Consider splitting lengthy independent sections into dedicated articles.'
          : 'Considere separar seções extensas e autônomas em artigos próprios.',
    };
  }

  // 8. Pré-definições de Administração
  if (
    name === 'semi protegida' ||
    name === 'semiprotegida' ||
    name === 'pp semi' ||
    name === 'semi protected'
  ) {
    const reason =
      pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Semi-protected' : 'Semi-protegida',
      title: isEn
        ? 'This page is semi-protected against unverified edits'
        : 'Esta página está semi-protegida',
      body:
        reason ||
        (isEn
          ? 'New or unverified accounts are restricted from editing while semi-protection is active.'
          : 'Contas muito recentes ou não confirmadas estão restritas de editar esta página temporariamente.'),
    };
  }

  if (
    name === 'protegida' ||
    name === 'pagina protegida' ||
    name === 'protected' ||
    name === 'pp'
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

  if (
    name === 'protecao contra criacao' ||
    name === 'salted' ||
    name === 'pp create'
  ) {
    const reason =
      pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Create-protected' : 'Proteção contra criação',
      title: isEn
        ? 'Title protected against recreation'
        : 'Título protegido contra recriação administrativa',
      body:
        reason ||
        (isEn
          ? 'This page title was salted following repeated administrative deletions.'
          : 'Este título foi bloqueado pela administração após sucessivas eliminações.'),
    };
  }

  if (
    name === 'checkuser' ||
    name === 'verificacao tecnica' ||
    name === 'cu'
  ) {
    const account =
      pickNamed(parsed, ['conta', 'account', 'usuario', 'usuário']) ||
      parsed.positional[0];
    const result =
      pickNamed(parsed, ['resultado', 'result', 'status']) ||
      parsed.positional[1];
    const checker = pickNamed(parsed, ['verificador', 'checker', 'admin']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: 'CheckUser',
      title: account
        ? isEn
          ? `CheckUser verification: ${account}`
          : `Verificação técnica (CheckUser): ${account}`
        : isEn
          ? 'CheckUser technical audit record'
          : 'Registro de auditoria técnica (CheckUser)',
      body: [
        result ||
          (isEn
            ? 'Technical device/account audit completed.'
            : 'Auditoria técnica de dispositivo e vínculo concluída.'),
        checker ? (isEn ? `Verified by: ${checker}` : `Verificador: ${checker}`) : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (
    name === 'spam' ||
    name === 'aviso spam' ||
    name === 'uw spam'
  ) {
    const page = pickNamed(parsed, ['pagina', 'página', 'page']) || parsed.positional[0];
    const level = pickNamed(parsed, ['nivel', 'nível', 'level']);
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Spam warning' : 'Aviso-spam',
      title: isEn
        ? 'Notice regarding promotional content or external spam'
        : 'Aviso contra inserção de publicidade ou spam',
      body: [
        page ? `${isEn ? 'Page' : 'Página'}: ${page}` : '',
        level ? `${isEn ? 'Level' : 'Nível'}: ${level}` : '',
        isEn
          ? 'Do not add promotional links, SEO backlinks, or commercial advertisements to articles.'
          : 'Não insira links promocionais, autopromoção ou publicidade comercial nos verbetes.',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (
    name === 'guerra de edicoes' ||
    name === '3rr' ||
    name === 'edit war' ||
    name === 'uw 3rr'
  ) {
    const page = pickNamed(parsed, ['pagina', 'página', 'page']) || parsed.positional[0];
    const rule = pickNamed(parsed, ['regra', 'rule']);
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Edit war notice' : 'Guerra de edições',
      title: isEn
        ? 'Administrative warning against edit warring'
        : 'Advertência contra guerra de edições e reversões sucessivas',
      body: [
        page ? `${isEn ? 'Page' : 'Página'}: ${page}` : '',
        rule ? `${isEn ? 'Rule' : 'Regra'}: ${rule}` : '',
        isEn
          ? 'Use the discussion page to build consensus instead of reverting repeatedly.'
          : 'Utilize a página de discussão para buscar consenso em vez de reverter edições repetidamente.',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (
    name === 'boas vindas' ||
    name === 'bem vindo' ||
    name === 'welcome'
  ) {
    const user =
      pickNamed(parsed, ['usuario', 'usuário', 'user']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Welcome' : 'Boas-vindas',
      title: user
        ? isEn
          ? `Welcome to MinimoWiki, ${user}!`
          : `Boas-vindas ao MinimoWiki, ${user}!`
        : isEn
          ? 'Welcome to MinimoWiki!'
          : 'Boas-vindas ao MinimoWiki!',
      body: isEn
        ? 'Contribute with neutral prose, verifiable independent sources, and clean Wiki markup. Ask administrators in discussions whenever needed.'
        : 'Colabore com redação neutra, fontes verificáveis e formatação limpa em sintaxe Wiki. Em caso de dúvida, consulte a administração.',
    };
  }

  if (
    name === 'aviso de remocao' ||
    name === 'remocao de conteudo' ||
    name === 'uw delete'
  ) {
    const page = pickNamed(parsed, ['pagina', 'página', 'page']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Content removal' : 'Remoção de conteúdo',
      title: isEn
        ? 'Notice regarding unexplained content removal'
        : 'Aviso contra remoção injustificada de conteúdo',
      body: [
        page ? `${isEn ? 'Page' : 'Página'}: ${page}` : '',
        isEn
          ? 'Always justify major deletions in the edit summary or article talk page.'
          : 'Sempre justifique remoções relevantes de texto no resumo da edição ou na página de discussão.',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (
    name === 'renomear' ||
    name === 'mover pagina' ||
    name === 'requested move' ||
    name === 'move'
  ) {
    const newTitle =
      pickNamed(parsed, ['novo', 'new', 'destino', 'target']) ||
      parsed.positional[0];
    const reason =
      pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[1];
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Requested move' : 'Renomear',
      title: newTitle
        ? isEn
          ? `Proposed move to "${newTitle}"`
          : `Proposta de renomeação para «${newTitle}»`
        : isEn
          ? 'Page rename / move request'
          : 'Solicitação de renomeação de página',
      body:
        reason ||
        (isEn
          ? 'Administrators review page title moves to ensure naming consistency.'
          : 'A administração avalia pedidos de movimentação para preservar a coerência dos títulos.'),
    };
  }

  if (
    name === 'restaurar' ||
    name === 'pedido de restauro' ||
    name === 'undelete'
  ) {
    const page = pickNamed(parsed, ['pagina', 'página', 'page']) || parsed.positional[0];
    const reason =
      pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[1];
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Restoration review' : 'Pedido de restauro',
      title: page
        ? isEn
          ? `Deletion review / restoration request: ${page}`
          : `Pedido administrativo de restauro: ${page}`
        : isEn
          ? 'Deletion review / restoration request'
          : 'Pedido administrativo de revisão e restauro',
      body:
        reason ||
        (isEn
          ? 'Pending administrative evaluation of newly submitted sources or relevance criteria.'
          : 'Aguardando avaliação administrativa sobre novas fontes ou critérios de notoriedade.'),
    };
  }

  if (
    name === 'cargo administrativo' ||
    name === 'admin' ||
    name === 'burocrata' ||
    name === 'admin role' ||
    name === 'bureaucrat'
  ) {
    const role =
      pickNamed(parsed, ['cargo', 'role']) ||
      (name === 'burocrata' || name === 'bureaucrat'
        ? isEn
          ? 'Bureaucrat'
          : 'Burocrata'
        : isEn
          ? 'Administrator'
          : 'Administrador');
    const user =
      pickNamed(parsed, ['usuario', 'usuário', 'user']) || parsed.positional[0];
    const scope =
      pickNamed(parsed, ['atribuicao', 'atribuição', 'scope', 'funcao', 'função']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: role,
      title: user
        ? `${role} · ${user}`
        : isEn
          ? `Official Staff Role: ${role}`
          : `Credencial Administrativa: ${role}`,
      body:
        scope ||
        (isEn
          ? 'Account holds administrative permissions for protection, deletion review, and bot governance.'
          : 'Conta com atribuições administrativas de moderação, proteção de páginas e auditoria.'),
    };
  }

  if (
    name === 'filtro de edicoes' ||
    name === 'abusefilter' ||
    name === 'filtro'
  ) {
    const rule = pickNamed(parsed, ['regra', 'rule']) || parsed.positional[0];
    const action = pickNamed(parsed, ['acao', 'ação', 'action']) || parsed.positional[1];
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Edit filter' : 'Filtro de edições',
      title: isEn
        ? 'Automated security / edit filter record'
        : 'Registro de filtro automático de edições',
      body: [
        rule ? `${isEn ? 'Rule' : 'Regra'}: ${rule}` : '',
        action ? `${isEn ? 'Action' : 'Ação'}: ${action}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (
    name === 'suspensao' ||
    name === 'banimento' ||
    name === 'topic ban' ||
    name === 'site ban'
  ) {
    const user =
      pickNamed(parsed, ['usuario', 'usuário', 'user']) || parsed.positional[0];
    const scope = pickNamed(parsed, ['escopo', 'scope', 'tema', 'topic']);
    const term = pickNamed(parsed, ['prazo', 'term', 'duracao', 'duração']);
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Ban / Restriction' : 'Suspensão administrativa',
      title: user
        ? isEn
          ? `Sanction applied to ${user}`
          : `Suspensão ou restrição aplicada a ${user}`
        : isEn
          ? 'Administrative restriction record'
          : 'Registro de suspensão ou banimento administrativo',
      body: [
        scope ? `${isEn ? 'Scope' : 'Escopo'}: ${scope}` : '',
        term ? `${isEn ? 'Term' : 'Prazo'}: ${term}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'desprotegida' || name === 'unprotected' || name === 'pp unprotect') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Unprotected' : 'Desprotegida',
      title: isEn
        ? 'Previous administrative protection lifted'
        : 'Proteção administrativa removida',
      body:
        reason ||
        (isEn
          ? 'Regular editing has been restored following administrative review.'
          : 'Edições regulares restabelecidas após revisão administrativa.'),
    };
  }

  if (
    name === 'bloqueio indefinido' ||
    name === 'indef' ||
    name === 'indefinite block' ||
    name === 'bloqueio infinito'
  ) {
    const user =
      pickNamed(parsed, ['usuario', 'usuário', 'user']) || parsed.positional[0];
    const reason =
      pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[1];
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Indefinite block' : 'Bloqueio indefinido',
      title: user
        ? isEn
          ? `${user} has been blocked indefinitely`
          : `Bloqueio por tempo indeterminado: ${user}`
        : isEn
          ? 'Indefinite administrative block'
          : 'Registro de bloqueio por tempo indeterminado',
      body:
        reason ||
        (isEn
          ? 'Account access blocked indefinitely due to severe or persistent policy violations.'
          : 'Conta bloqueada por tempo indeterminado devido a descumprimento grave ou reiterado das normas.'),
    };
  }

  if (name === 'revisao de bloqueio' || name === 'unblock' || name === 'desbloqueio') {
    const status =
      pickNamed(parsed, ['status', 'resultado', 'result']) ||
      (isEn ? 'Under review' : 'Em análise administrativa');
    const reason =
      pickNamed(parsed, ['motivo', 'reason', 'justificativa']) ||
      parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Unblock review' : 'Revisão de bloqueio',
      title: `${isEn ? 'Block appeal' : 'Pedido de revisão de bloqueio'} · ${status}`,
      body:
        reason ||
        (isEn
          ? 'Awaiting uninvolved administrator evaluation.'
          : 'Aguardando apreciação por administrador não envolvido.'),
    };
  }

  if (
    name === 'pagina de usuario impropria' ||
    name === 'uw up' ||
    name === 'not a webhost'
  ) {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'User page policy' : 'Página pessoal imprópria',
      title: isEn
        ? 'Notice regarding inappropriate user page content'
        : 'Aviso sobre uso inadequado da página de usuário',
      body:
        reason ||
        (isEn
          ? 'User pages must serve encyclopedia collaboration, not personal promotion or web hosting.'
          : 'A página de usuário destina-se à colaboração editorial e não à promoção comercial ou hospedagem pessoal.'),
    };
  }

  if (name === 'conta comprometida' || name === 'compromised account') {
    const user =
      pickNamed(parsed, ['usuario', 'usuário', 'user']) || parsed.positional[0];
    const measure =
      pickNamed(parsed, ['medida', 'action', 'acao', 'ação']) ||
      parsed.positional[1];
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Security lock' : 'Conta comprometida',
      title: user
        ? isEn
          ? `Preventive security lock: ${user}`
          : `Bloqueio preventivo de segurança: ${user}`
        : isEn
          ? 'Account security suspension'
          : 'Suspensão preventiva por comprometimento de conta',
      body:
        measure ||
        (isEn
          ? 'Account temporarily locked pending credential verification.'
          : 'Conta bloqueada preventivamente até confirmação segura de titularidade.'),
    };
  }

  if (
    name === 'renomeacao de conta' ||
    name === 'renamed user' ||
    name === 'usurp'
  ) {
    const oldName =
      pickNamed(parsed, ['antigo', 'old']) || parsed.positional[0] || '';
    const newName =
      pickNamed(parsed, ['novo', 'new']) || parsed.positional[1] || '';
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Account renamed' : 'Renomeação de conta',
      title: isEn
        ? 'Official username migration record'
        : 'Registro administrativo de renomeação de conta',
      body:
        oldName && newName
          ? isEn
            ? `Former handle "${oldName}" migrated to "${newName}".`
            : `Identificador anterior «${oldName}» migrado para «${newName}».`
          : isEn
            ? 'Contributor username updated by bureaucracy.'
            : 'Nome de utilizador atualizado administrativamente pela burocracia.',
    };
  }

  if (name === 'eliminado' || name === 'deleted' || name === 'log de eliminacao') {
    const page = pickNamed(parsed, ['pagina', 'página', 'page']) || parsed.positional[0];
    const rule = pickNamed(parsed, ['regra', 'rule']);
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[1];
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Deleted' : 'Eliminado',
      title: page
        ? isEn
          ? `Page deleted: ${page}`
          : `Registro de eliminação: ${page}`
        : isEn
          ? 'Administrative deletion log'
          : 'Registro administrativo de eliminação',
      body: [
        rule ? `${isEn ? 'Rule' : 'Regra'}: ${rule}` : '',
        reason || '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (
    name === 'fusao realizada' ||
    name === 'merged' ||
    name === 'history merge'
  ) {
    const fromPage = pickNamed(parsed, ['origem', 'from']) || parsed.positional[0];
    const toPage = pickNamed(parsed, ['destino', 'to']) || parsed.positional[1];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Merged' : 'Fusão realizada',
      title: isEn
        ? 'Administrative article / history merge completed'
        : 'Fusão administrativa concluída',
      body:
        fromPage && toPage
          ? isEn
            ? `Content merged from [[${fromPage}]] into [[${toPage}]].`
            : `Conteúdo e histórico integrados de [[${fromPage}]] para [[${toPage}]].`
          : isEn
            ? 'Previous versions integrated into the target article.'
            : 'Versões anteriores consolidadas no artigo de destino.',
    };
  }

  if (name === 'supervisao' || name === 'oversight' || name === 'supressao') {
    const rev = pickNamed(parsed, ['revisao', 'revisão', 'revision']) || parsed.positional[0];
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[1];
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Oversight' : 'Supervisão',
      title: isEn
        ? 'Administrative revision suppression notice'
        : 'Registro de supressão por supervisão administrativa',
      body: [
        rev ? `${isEn ? 'Revision' : 'Revisão'}: ${rev}` : '',
        reason ||
          (isEn
            ? 'Sensitive data hidden by oversight staff.'
            : 'Dados sensíveis ou impróprios suprimidos pela supervisão.'),
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (
    name === 'aviso de assinatura' ||
    name === 'assinatura' ||
    name === 'unsigned' ||
    name === 'uw tilde'
  ) {
    const author = pickNamed(parsed, ['autor', 'author', 'usuario', 'usuário']) || parsed.positional[0];
    const date = pickNamed(parsed, ['data', 'date']) || parsed.positional[1];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Signature' : 'Assinatura',
      title: author
        ? isEn
          ? `Unsigned talk contribution by ${author}`
          : `Contribuição sem assinatura atribuída a ${author}`
        : isEn
          ? 'Please sign comments on talk pages'
          : 'Lembrete para assinar comentários em páginas de discussão',
      body: [
        date ? `${isEn ? 'Date' : 'Data'}: ${date}` : '',
        isEn
          ? 'Remember to sign discussion messages with ~~~~ or your contributor identifier.'
          : 'Utilize ~~~~ ou identificação de autor ao responder em páginas de discussão.',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'politica oficial' || name === 'policy') {
    const scope = pickNamed(parsed, ['escopo', 'scope', 'texto']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Official policy' : 'Política oficial',
      title: isEn
        ? 'This page documents an official MinimoWiki policy'
        : 'Esta página documenta uma política oficial do MinimoWiki',
      body:
        scope ||
        (isEn
          ? 'Widely accepted standard mandatory across articles, discussions, and moderation.'
          : 'Norma institucional consolidada que orienta todos os editores e ações administrativas.'),
    };
  }

  if (name === 'recomendacao' || name === 'guideline') {
    const scope = pickNamed(parsed, ['escopo', 'scope', 'texto']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Guideline' : 'Recomendação',
      title: isEn
        ? 'This page documents an editorial guideline'
        : 'Esta página descreve uma recomendação editorial',
      body:
        scope ||
        (isEn
          ? 'Best practices recommended for clarity, neutrality, and formatting consistency.'
          : 'Diretriz de boas práticas recomendada para clareza, neutralidade e padronização.'),
    };
  }

  if (name === 'bot suspenso' || name === 'bot blocked' || name === 'bot revoked') {
    const bot = pickNamed(parsed, ['bot', 'nome']) || parsed.positional[0] || 'MinimoBot';
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[1];
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Bot suspended' : 'Bot suspenso',
      title: isEn
        ? `Automated bot suspended: ${bot}`
        : `Execução de bot suspensa administrativamente: ${bot}`,
      body:
        reason ||
        (isEn
          ? 'Bot operation paused pending parameter audit by administration.'
          : 'Operação automática interrompida até revisão técnica pela administração.'),
    };
  }

  if (
    name === 'protecao em cascata' ||
    name === 'cascading protection' ||
    name === 'pp cascade'
  ) {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Cascading protection' : 'Proteção em cascata',
      title: isEn
        ? 'Protected under cascading administrative protection'
        : 'Página sob proteção administrativa em cascata',
      body:
        reason ||
        (isEn
          ? 'Protection recursively locks all transcluded templates and dependent entries.'
          : 'Todas as predefinições e subpáginas transcluídas aqui herdam bloqueio administrativo de edição.'),
    };
  }

  if (
    name === 'protecao de movimento' ||
    name === 'move protection' ||
    name === 'pp move'
  ) {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Move protected' : 'Proteção de movimento',
      title: isEn
        ? 'Page title is protected against moves'
        : 'Título protegido contra movimentação ou renomeação',
      body:
        reason ||
        (isEn
          ? 'Only administrators may rename or move this page title.'
          : 'Apenas administradores podem alterar ou mover o título desta página.'),
    };
  }

  if (
    name === 'protecao estendida' ||
    name === 'extended confirmed' ||
    name === 'pp 30 500'
  ) {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Extended confirmed' : 'Proteção estendida',
      title: isEn
        ? 'Page under extended confirmed protection'
        : 'Página sob proteção estendida',
      body:
        reason ||
        (isEn
          ? 'Editing is restricted to established contributors or administrators.'
          : 'Edições limitadas a colaboradores experientes confirmados ou equipe administrativa.'),
    };
  }

  if (name === 'aviso coi' || name === 'uw coi') {
    const page = pickNamed(parsed, ['pagina', 'página', 'page']) || parsed.positional[0];
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[1];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'COI notice' : 'Aviso COI',
      title: isEn
        ? 'Disclosure notice regarding potential conflict of interest'
        : 'Aviso administrativo sobre possível conflito de interesse (COI)',
      body: [
        page ? `${isEn ? 'Page' : 'Página'}: ${page}` : '',
        reason ||
          (isEn
            ? 'Declare any affiliation and use the talk page to propose neutral changes.'
            : 'Declare eventual vínculo e proponha alterações neutras na página de discussão.'),
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'aviso vda' || name === 'uw copyright') {
    const page = pickNamed(parsed, ['pagina', 'página', 'page']) || parsed.positional[0];
    const source = pickNamed(parsed, ['fonte', 'source']) || parsed.positional[1];
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Copyright warning' : 'Aviso VDA',
      title: isEn
        ? 'Warning against uploading copyrighted material'
        : 'Aviso formal sobre direitos autorais (VDA)',
      body: [
        page ? `${isEn ? 'Page' : 'Página'}: ${page}` : '',
        source ? `${isEn ? 'Source' : 'Fonte'}: ${source}` : '',
        isEn
          ? 'Write original prose in your own words; do not copy protected external text.'
          : 'Redija o conteúdo com palavras próprias e não reproduza textos protegidos sem licença livre.',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'bpv' || name === 'blp' || name === 'bpv sem fontes') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'BLP Policy' : 'BPV · Biografia de Pessoa Viva',
      title: isEn
        ? 'Biography of a living person — strict verification policy'
        : 'Biografia de Pessoa Viva — exigência estrita de fontes',
      body:
        reason ||
        (isEn
          ? 'Contentious material about living persons that is unsourced or poorly sourced must be removed immediately.'
          : 'Afirmações controversas sobre pessoas vivas sem fontes fiáveis independentes devem ser removidas imediatamente.'),
    };
  }

  if (
    name === 'edicao remunerada' ||
    name === 'paid' ||
    name === 'connected contributor'
  ) {
    const user = pickNamed(parsed, ['usuario', 'usuário', 'user']) || parsed.positional[0];
    const employer =
      pickNamed(parsed, ['contratante', 'employer', 'entidade']) ||
      parsed.positional[1];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Paid editing' : 'Edição remunerada',
      title: isEn
        ? 'Transparency disclosure: connected or compensated contribution'
        : 'Declaração de transparência: contribuição vinculada ou remunerada',
      body: [
        user ? `${isEn ? 'Contributor' : 'Editor'}: ${user}` : '',
        employer ? `${isEn ? 'Affiliated entity' : 'Entidade'}: ${employer}` : '',
      ]
        .filter(Boolean)
        .join(' · ') ||
        (isEn
          ? 'Contributor declared affiliation with the article subject.'
          : 'Editor declarou vínculo institucional ou remuneração relacionada ao tema.'),
    };
  }

  if (name === 'historico dividido' || name === 'split history' || name === 'copied') {
    const fromPage = pickNamed(parsed, ['origem', 'from']) || parsed.positional[0];
    const toPage = pickNamed(parsed, ['destino', 'to']) || parsed.positional[1];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'History attribution' : 'Atribuição de histórico',
      title: isEn
        ? 'Content attribution & edit history record'
        : 'Registro administrativo de divisão e atribuição de histórico',
      body:
        fromPage && toPage
          ? isEn
            ? `Text copied or split from [[${fromPage}]] to [[${toPage}]] for attribution compliance.`
            : `Trechos transferidos de [[${fromPage}]] para [[${toPage}]] com preservação de histórico.`
          : isEn
            ? 'Original page attribution preserved in edit history.'
            : 'Créditos de autoria preservados entre os históricos dos verbetes.',
    };
  }

  if (
    name === 'conta de proposito unico' ||
    name === 'spa' ||
    name === 'single purpose account'
  ) {
    const user = pickNamed(parsed, ['usuario', 'usuário', 'user']) || parsed.positional[0];
    const topic = pickNamed(parsed, ['tema', 'topic']) || parsed.positional[1];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'SPA' : 'Conta de propósito único',
      title: user
        ? isEn
          ? `Single-purpose account note: ${user}`
          : `Nota administrativa (Conta de propósito único): ${user}`
        : isEn
          ? 'Single-purpose account observation'
          : 'Observação sobre conta de propósito único',
      body:
        topic ||
        (isEn
          ? 'Editor has made little or no edits outside this specific subject.'
          : 'Colaborador apresenta edições concentradas exclusivamente neste tema específico.'),
    };
  }

  if (name === 'mediacao' || name === 'mediation' || name === 'rfm') {
    const mediator = pickNamed(parsed, ['mediador', 'mediator']) || parsed.positional[0];
    const status = pickNamed(parsed, ['status']) || parsed.positional[1];
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Mediation' : 'Mediação',
      title: isEn
        ? 'Editorial dispute under formal mediation'
        : 'Disputa editorial em processo de mediação',
      body: [
        mediator ? `${isEn ? 'Mediator' : 'Mediador'}: ${mediator}` : '',
        status ? `Status: ${status}` : '',
      ]
        .filter(Boolean)
        .join(' · ') ||
        (isEn
          ? 'Active mediation underway to establish neutral consensus.'
          : 'Mediação em andamento visando consenso enciclopédico.'),
    };
  }

  if (name === 'ensaio' || name === 'essay') {
    const author = pickNamed(parsed, ['autor', 'author']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Essay' : 'Ensaio',
      title: isEn
        ? 'This page is an editorial essay, not official policy'
        : 'Esta página é um ensaio, não uma política ou recomendação oficial',
      body: author
        ? isEn
          ? `Author / maintainers: ${author}. Represents advisory perspective rather than mandatory consensus.`
          : `Autoria: ${author}. Expressa interpretação ou reflexão editorial sem força normativa.`
        : isEn
          ? 'Contains editorial commentary rather than binding site-wide rules.'
          : 'Contém reflexões e sugestões editoriais sem caráter normativo obrigatório.',
    };
  }

  if (name === 'proposta' || name === 'proposal' || name === 'rfc') {
    const disc = pickNamed(parsed, ['discussao', 'discussão', 'discussion']) || parsed.positional[0];
    const status = pickNamed(parsed, ['status']) || parsed.positional[1];
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Proposal' : 'Proposta',
      title: isEn
        ? 'Proposed policy or technical standard under review'
        : 'Proposta normativa em consulta comunitária',
      body: [
        disc || '',
        status ? `Status: ${status}` : '',
      ]
        .filter(Boolean)
        .join(' · ') ||
        (isEn
          ? 'Open for community feedback before adoption.'
          : 'Em debate aberto antes de eventual aprovação administrativa.'),
    };
  }

  if (
    name === 'predefinicao protegida' ||
    name === 'high use' ||
    name === 'intricate template'
  ) {
    const usage = pickNamed(parsed, ['uso', 'usage']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'High-use template' : 'Predefinição crítica',
      title: isEn
        ? 'High-risk or widely transcluded template'
        : 'Predefinição de uso intensivo — edite com cautela',
      body:
        usage ||
        (isEn
          ? 'Changes to this template affect multiple pages across the encyclopedia.'
          : 'Alterações nesta predefinição impactam múltiplos artigos simultaneamente; valide a sintaxe antes de salvar.'),
    };
  }

  if (
    name === 'solicitacao administrativa' ||
    name === 'admin help' ||
    name === 'edit protected'
  ) {
    const reqType = pickNamed(parsed, ['tipo', 'type']) || parsed.positional[0];
    const status = pickNamed(parsed, ['status']) || (isEn ? 'Pending' : 'Pendente');
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[1];
    return {
      kind: 'ambox',
      tone: 'info',
      badge: `${isEn ? 'Admin request' : 'Solicitação'} · ${status}`,
      title: reqType
        ? `${isEn ? 'Administrative request' : 'Solicitação administrativa'}: ${reqType}`
        : isEn
          ? 'Administrative review request'
          : 'Solicitação pendente à administração',
      body:
        reason ||
        (isEn
          ? 'Request logged for administrator evaluation and action.'
          : 'Pedido registrado para apreciação e execução pela equipe administrativa.'),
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

  // 15b. Mais detalhes / Further, Sobre / About, Outros usos / Homônimos / For
  if (
    name === 'mais detalhes' ||
    name === 'further' ||
    name === 'ver mais'
  ) {
    const targets = parsed.positional.filter(Boolean);
    const namedTarget = pickNamed(parsed, ['pagina', 'página', 'page', 'artigo']);
    return {
      kind: 'hatnote',
      variant: 'further',
      targets: targets.length > 0 ? targets : namedTarget ? [namedTarget] : [],
    };
  }

  if (name === 'sobre' || name === 'about') {
    const topic =
      pickNamed(parsed, ['tema', 'sobre', 'topic']) || parsed.positional[0] || '';
    const otherUse =
      pickNamed(parsed, ['outro', 'other', 'uso']) ||
      parsed.positional[1] ||
      (isEn ? 'other uses' : 'outros significados');
    const targets = parsed.positional.slice(2).filter(Boolean);
    const namedTarget = pickNamed(parsed, ['pagina', 'página', 'page']);
    return {
      kind: 'hatnote',
      variant: 'about',
      aboutTopic: topic,
      text: otherUse,
      targets:
        targets.length > 0
          ? targets
          : namedTarget
            ? [namedTarget]
            : ['Desambiguação'],
    };
  }

  if (
    name === 'outros usos' ||
    name === 'homonimos' ||
    name === 'for' ||
    name === 'other uses'
  ) {
    const reason =
      parsed.positional.length >= 2
        ? parsed.positional[0]
        : pickNamed(parsed, ['motivo', 'uso', 'for']);
    const targets =
      parsed.positional.length >= 2
        ? parsed.positional.slice(1).filter(Boolean)
        : parsed.positional.filter(Boolean);
    const namedTarget = pickNamed(parsed, ['pagina', 'página', 'page']);
    return {
      kind: 'hatnote',
      variant: 'for',
      text: reason,
      targets:
        targets.length > 0
          ? targets
          : namedTarget
            ? [namedTarget]
            : ['Desambiguação'],
    };
  }

  // 15c. Nota de tradução / Translated page
  if (name === 'nota de traducao' || name === 'translated page') {
    const sourceLang =
      pickNamed(parsed, ['idioma', 'language', 'lang']) ||
      parsed.positional[0] ||
      'EN';
    const sourceArticle =
      pickNamed(parsed, ['artigo', 'article', 'pagina', 'página']) ||
      parsed.positional[1];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Translated page' : 'Nota de tradução',
      title: isEn
        ? 'Attribution of translated content'
        : 'Crédito de tradução enciclopédica',
      body: sourceArticle
        ? isEn
          ? `Originally translated from "${sourceArticle}" (${sourceLang}).`
          : `Este artigo foi inicialmente traduzido a partir do verbete «${sourceArticle}» (idioma: ${sourceLang}).`
        : isEn
          ? `Adapted from the ${sourceLang} edition.`
          : `Conteúdo adaptado a partir da edição em ${sourceLang}.`,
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

  // 17. Citar web / Citar livro / Citar periódico / Citar vídeo / Citar legislação / Citar tese / Citar conferência / Citar enciclopédia
  if (
    name === 'citar web' ||
    name === 'cite web' ||
    name === 'citar livro' ||
    name === 'cite book' ||
    name === 'citar periodico' ||
    name === 'citar jornal' ||
    name === 'cite journal' ||
    name === 'cite news' ||
    name === 'citar video' ||
    name === 'citar audiovisual' ||
    name === 'cite av media' ||
    name === 'citar legislacao' ||
    name === 'citar lei' ||
    name === 'cite act' ||
    name === 'citar tese' ||
    name === 'cite thesis' ||
    name === 'citar conferencia' ||
    name === 'cite conference' ||
    name === 'citar enciclopedia' ||
    name === 'cite encyclopedia' ||
    name === 'citar noticia' ||
    name === 'citar mapa' ||
    name === 'cite map' ||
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
      'orgao',
      'órgão',
      'instituicao',
      'instituição',
      'institution',
      'evento',
      'conference',
      'encyclopedia',
    ]);
    const date = pickNamed(parsed, ['data', 'date', 'ano', 'year']);
    const extraParts = [
      pickNamed(parsed, ['numero', 'número', 'number']),
      pickNamed(parsed, ['duracao', 'duração', 'duration']),
      pickNamed(parsed, ['tipo', 'type', 'grau', 'degree']),
      pickNamed(parsed, ['isbn', 'doi']),
    ].filter(Boolean);
    return {
      kind: 'citation',
      title,
      url,
      author,
      publisher,
      date,
      extra: extraParts.length > 0 ? extraParts.join(' · ') : undefined,
    };
  }

  // 18. Referências / Reflist
  if (
    name === 'referencias' ||
    name === 'reflist' ||
    (name === 'notas' &&
      parsed.orderedNamed.length === 0 &&
      parsed.positional.length === 0) ||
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

  // 23. Cronologia / Linha do tempo / Timeline
  if (name === 'cronologia' || name === 'linha do tempo' || name === 'timeline') {
    const title = pickNamed(parsed, ['título', 'titulo', 'title']);
    const items: Array<{ date: string; title: string; description?: string }> = [];
    for (let idx = 1; idx <= 12; idx += 1) {
      const dateVal =
        pickNamed(parsed, [`data${idx}`, `date${idx}`, `ano${idx}`, `year${idx}`]) || '';
      const eventTitle =
        pickNamed(parsed, [`evento${idx}`, `event${idx}`, `titulo${idx}`, `título${idx}`]) || '';
      const descVal = pickNamed(parsed, [`desc${idx}`, `descricao${idx}`, `descrição${idx}`, `description${idx}`]);
      if (dateVal || eventTitle) {
        items.push({
          date: dateVal || `#${idx}`,
          title: eventTitle || dateVal,
          description: descVal,
        });
      }
    }
    if (items.length === 0 && parsed.positional.length > 0) {
      for (const entry of parsed.positional) {
        const sep = entry.indexOf(':');
        if (sep > 0) {
          items.push({
            date: entry.slice(0, sep).trim(),
            title: entry.slice(sep + 1).trim(),
          });
        } else {
          items.push({ date: '•', title: entry });
        }
      }
    }
    if (items.length > 0) {
      return {
        kind: 'timeline',
        title,
        items,
      };
    }
  }

  // 24. Glossário / Glossary
  if (name === 'glossario' || name === 'glossary') {
    const title = pickNamed(parsed, ['título', 'titulo', 'title']);
    const items: Array<{ term: string; definition: string }> = [];
    for (let idx = 1; idx <= 12; idx += 1) {
      const term = pickNamed(parsed, [`termo${idx}`, `term${idx}`]);
      const def = pickNamed(parsed, [`def${idx}`, `definicao${idx}`, `definição${idx}`, `definition${idx}`]);
      if (term && def) {
        items.push({ term, definition: def });
      }
    }
    if (items.length > 0) {
      return {
        kind: 'glossary',
        title,
        items,
      };
    }
  }

  // 25. Portal
  if (name === 'portal' || name === 'portais') {
    const title = pickNamed(parsed, ['título', 'titulo', 'title']);
    const portals = parsed.positional.filter(Boolean);
    for (let idx = 1; idx <= 6; idx += 1) {
      const p = pickNamed(parsed, [`portal${idx}`]);
      if (p) portals.push(p);
    }
    if (portals.length > 0) {
      return {
        kind: 'portal',
        title,
        portals,
      };
    }
  }

  // 26. Âncora / Anchor
  if (name === 'ancora' || name === 'anchor') {
    const rawId =
      pickNamed(parsed, ['id', 'nome', 'name']) || parsed.positional[0];
    if (rawId) {
      const safeId = rawId
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '');
      if (safeId) {
        return {
          kind: 'anchor',
          id: safeId,
        };
      }
    }
  }

  // 27. Falecimento e idade / Death date and age
  if (
    name === 'falecimento e idade' ||
    name === 'df' ||
    name === 'death date and age'
  ) {
    const formatted = formatDeathDateAndAge(
      parsed.positional[0],
      parsed.positional[1],
      parsed.positional[2],
      parsed.positional[3],
      parsed.positional[4],
      parsed.positional[5],
      isEn
    );
    if (formatted) {
      return {
        kind: 'inline-text',
        text: formatted,
      };
    }
  }

  // 28. Converter / Convert
  if (name === 'converter' || name === 'convert') {
    const formatted = convertUnitValue(
      pickNamed(parsed, ['valor', 'value']) || parsed.positional[0],
      pickNamed(parsed, ['de', 'from']) || parsed.positional[1],
      pickNamed(parsed, ['para', 'to']) || parsed.positional[2],
      isEn
    );
    if (formatted) {
      return {
        kind: 'inline-text',
        text: formatted,
      };
    }
  }

  // 29. Legenda / Legend
  if (name === 'legenda' || name === 'legend') {
    const title = pickNamed(parsed, ['título', 'titulo', 'title']);
    const items: Array<{ colorClass: string; label: string }> = [];
    for (let idx = 1; idx <= 10; idx += 1) {
      const c = pickNamed(parsed, [`cor${idx}`, `color${idx}`]);
      const t = pickNamed(parsed, [`texto${idx}`, `text${idx}`, `label${idx}`]);
      if (t) {
        items.push({ colorClass: mapLegendColorToken(c), label: t });
      }
    }
    if (items.length === 0 && parsed.positional.length > 0) {
      const c = parsed.positional[0];
      const t = parsed.positional.slice(1).join(' ');
      if (t) {
        items.push({ colorClass: mapLegendColorToken(c), label: t });
      }
    }
    if (items.length > 0) {
      return {
        kind: 'legend',
        title,
        items,
      };
    }
  }

  // 30. Tabela comparativa / Prós e contras / Comparison
  if (
    name === 'tabela comparativa' ||
    name === 'pros e contras' ||
    name === 'comparison'
  ) {
    const title = pickNamed(parsed, ['título', 'titulo', 'title']);
    const leftHeader =
      pickNamed(parsed, ['col1', 'esquerda', 'left', 'pros']) ||
      (isEn ? 'Strengths' : 'Vantagens');
    const rightHeader =
      pickNamed(parsed, ['col2', 'direita', 'right', 'contras']) ||
      (isEn ? 'Limitations' : 'Limitações');
    const rows: Array<{ left: string; right: string }> = [];
    for (let idx = 1; idx <= 10; idx += 1) {
      const left =
        pickNamed(parsed, [`esq${idx}`, `left${idx}`, `pro${idx}`]) || '';
      const right =
        pickNamed(parsed, [`dir${idx}`, `right${idx}`, `contra${idx}`]) || '';
      if (left || right) {
        rows.push({ left, right });
      }
    }
    if (rows.length > 0) {
      return {
        kind: 'comparison',
        title,
        leftHeader,
        rightHeader,
        rows,
      };
    }
  }

  // 31. Predef / Tlx (documentação de predefinições)
  if (name === 'predef' || name === 'tl' || name === 'tlx') {
    const tplName = parsed.positional[0] || pickNamed(parsed, ['nome', 'name']);
    if (tplName) {
      const extras = [
        ...parsed.positional.slice(1),
        ...parsed.orderedNamed.map((p) => `${p.key}=${p.value}`),
      ];
      return {
        kind: 'inline-code',
        text:
          extras.length > 0
            ? `{{${tplName}|${extras.join('|')}}}`
            : `{{${tplName}}}`,
      };
    }
  }

  // 32. Novos avisos de bloco (Notoriedade, Tradução automática, Texto longo, Incompleto, Formatar referências, Aviso médico)
  if (
    name === 'notoriedade' ||
    name === 'relevancia' ||
    name === 'nao enciclopedico' ||
    name === 'notability'
  ) {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Notability' : 'Notoriedade',
      title: isEn
        ? 'The topic of this article may not meet general notability guidelines'
        : 'A relevância enciclopédica deste artigo pode não estar comprovada',
      body:
        reason ||
        (isEn
          ? 'Please help establish notability by citing independent reliable secondary sources.'
          : 'Comprove a notoriedade citando fontes independentes com cobertura significativa sobre o tema.'),
    };
  }

  if (
    name === 'traducao automatica' ||
    name === 'ma traducao' ||
    name === 'machine translation'
  ) {
    const langFrom =
      pickNamed(parsed, ['idioma', 'language']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Machine translation' : 'Tradução automática',
      title: isEn
        ? 'This article appears to be poorly translated or machine-generated'
        : 'Este texto aparenta conter tradução automática sem revisão',
      body: langFrom
        ? isEn
          ? `Original language: ${langFrom}. Rewrite naturally and verify cited sources.`
          : `Idioma original: ${langFrom}. Reescreva com fluência natural e confira as fontes citadas.`
        : isEn
          ? 'Please revise unnatural phrasing and check grammar accuracy.'
          : 'Revise expressões literais e adapte a redação para o padrão enciclopédico.',
    };
  }

  if (name === 'texto longo' || name === 'extenso' || name === 'very long') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Very long' : 'Texto longo',
      title: isEn
        ? 'This article may be too long to read comfortably'
        : 'Este artigo encontra-se excessivamente extenso',
      body:
        reason ||
        (isEn
          ? 'Consider summarizing overly detailed passages or splitting subtopics into dedicated entries.'
          : 'Considere sintetizar passagens prolixas ou dividir subtemas em verbetes próprios.'),
    };
  }

  if (name === 'incompleto' || name === 'incomplete') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Incomplete' : 'Incompleto',
      title: isEn
        ? 'This article or list is incomplete'
        : 'Este artigo encontra-se incompleto',
      body:
        reason ||
        (isEn
          ? 'Essential aspects or recent milestones remain missing and require documented expansion.'
          : 'Faltam aspectos essenciais sobre o assunto para cobertura completa e equilibrada.'),
    };
  }

  if (
    name === 'formatar referencias' ||
    name === 'link rot' ||
    name === 'urls soltas'
  ) {
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Format citations' : 'Formatar referências',
      title: isEn
        ? 'This article uses bare URLs instead of full citations'
        : 'Este artigo contém links externos sem formatação bibliográfica',
      body: isEn
        ? 'Convert bare URLs using {{Cite web}} or {{Cite journal}} with title, author, and date.'
        : 'Converta endereços soltos usando {{Citar web}} ou {{Citar periódico}} informando título, autor e data.',
    };
  }

  if (
    name === 'aviso medico' ||
    name === 'medical disclaimer' ||
    name === 'aviso legal'
  ) {
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Disclaimer' : 'Aviso informativo',
      title: isEn
        ? 'Encyclopedic disclaimer — informational use only'
        : 'Aviso informativo — conteúdo exclusivamente enciclopédico',
      body: isEn
        ? 'Content on MinimoWiki does not constitute professional medical, legal, or clinical advice.'
        : 'As informações publicadas têm caráter estritamente enciclopédico e não substituem orientação profissional qualificada.',
    };
  }

  // 33. Etiquetas inline de verificação ([carece de fontes], [quem?], [quando?], [onde?], [por quê?], [fonte melhor necessária], [vago])
  if (
    name === 'carece de fontes?' ||
    name === 'carece de fontes inline' ||
    name === 'fact' ||
    name === 'cn inline'
  ) {
    return {
      kind: 'inline-tag',
      label: isEn ? 'citation needed' : 'carece de fontes',
      title: isEn
        ? 'This specific statement requires an independent citation'
        : 'Esta afirmação específica carece de fonte fiável',
    };
  }
  if (name === 'quem?' || name === 'quem' || name === 'who?' || name === 'who') {
    return {
      kind: 'inline-tag',
      label: isEn ? 'who?' : 'quem?',
      title: isEn
        ? 'Specify which person or organization made this claim'
        : 'Especifique a pessoa ou entidade referida nesta passagem',
    };
  }
  if (name === 'quando?' || name === 'quando' || name === 'when?' || name === 'when') {
    return {
      kind: 'inline-tag',
      label: isEn ? 'when?' : 'quando?',
      title: isEn
        ? 'Specify the exact date or time period'
        : 'Informe a data ou período histórico exato',
    };
  }
  if (name === 'onde?' || name === 'onde' || name === 'where?' || name === 'where') {
    return {
      kind: 'inline-tag',
      label: isEn ? 'where?' : 'onde?',
      title: isEn
        ? 'Specify the geographic location'
        : 'Especifique o local ou região mencionada',
    };
  }
  if (
    name === 'por que?' ||
    name === 'por quê?' ||
    name === 'why?' ||
    name === 'why'
  ) {
    return {
      kind: 'inline-tag',
      label: isEn ? 'why?' : 'por quê?',
      title: isEn
        ? 'Explain the causal reason supported by sources'
        : 'Esclareça o motivo ou explicação documentada',
    };
  }
  if (
    name === 'qual fonte?' ||
    name === 'fonte melhor' ||
    name === 'better source'
  ) {
    return {
      kind: 'inline-tag',
      label: isEn ? 'better source needed' : 'fonte melhor necessária',
      title: isEn
        ? 'A more reliable independent secondary source is needed'
        : 'Necessária referência secundária independente mais confiável',
    };
  }
  if (name === 'vago' || name === 'vague') {
    return {
      kind: 'inline-tag',
      label: isEn ? 'vague' : 'vago',
      title: isEn
        ? 'This wording is overly vague and should be clarified'
        : 'Expressão imprecisa; recomenda-se redação mais objetiva',
    };
  }

  // 34. Esconder / Collapse, Controle de autoridade, Artigos destacados/bons, Caixa de citação, AFI, Lang, Sic, Limpar, Sem categoria, Recentismo, Fonte não confiável
  if (
    name === 'esconder' ||
    name === 'collapse' ||
    name === 'collapse top' ||
    name === 'hidden' ||
    name === 'oculto'
  ) {
    const title =
      pickNamed(parsed, ['título', 'titulo', 'title', '1']) ||
      (parsed.positional.length >= 2 ? parsed.positional[0] : '') ||
      (isEn ? 'Details (click to expand)' : 'Conteúdo recolhido (clique para expandir)');
    const content =
      pickNamed(parsed, ['conteúdo', 'conteudo', 'content', 'texto', 'text', '2']) ||
      (parsed.positional.length >= 2
        ? parsed.positional.slice(1).join('\n')
        : parsed.positional.join('\n')) ||
      '';
    return {
      kind: 'collapse',
      title,
      content,
    };
  }

  if (
    name === 'controle de autoridade' ||
    name === 'authority control' ||
    name === 'autoridade'
  ) {
    const entries = parsed.orderedNamed
      .filter((e) => e.value.trim() !== '')
      .map((e) => ({
        label: e.key.trim().toUpperCase(),
        value: e.value.trim(),
      }));
    return {
      kind: 'authority',
      title: isEn ? 'Authority control' : 'Controle de autoridade',
      entries:
        entries.length > 0
          ? entries
          : parsed.positional.map((v, i) => ({
              label: `ID ${i + 1}`,
              value: v,
            })),
    };
  }

  if (name === 'artigo destacado' || name === 'featured article' || name === 'fa') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Featured article' : 'Artigo destacado',
      title: isEn
        ? 'Featured article — recognized editorial quality'
        : 'Artigo destacado — referência de qualidade enciclopédica',
      body:
        reason ||
        (isEn
          ? 'Reviewed for completeness, neutrality, formatting clarity, and independent citations.'
          : 'Verbete revisado quanto à abrangência, neutralidade, clareza de estilo e fontes verificáveis.'),
    };
  }

  if (name === 'artigo bom' || name === 'good article' || name === 'ga') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Good article' : 'Artigo bom',
      title: isEn
        ? 'Good article — verified quality standard'
        : 'Artigo bom — padrão editorial verificado',
      body:
        reason ||
        (isEn
          ? 'Well-written, factually accurate, neutral, and stable entry.'
          : 'Artigo estável com redação clara, neutralidade e fontes confiáveis.'),
    };
  }

  if (name === 'caixa de citacao' || name === 'quote box') {
    const text =
      pickNamed(parsed, ['texto', 'text', 'quote', 'citacao']) ||
      parsed.positional[0] ||
      '';
    const author = pickNamed(parsed, ['autor', 'author']) || parsed.positional[1];
    const source = pickNamed(parsed, ['fonte', 'source', 'titulo', 'título', 'title']) || parsed.positional[2];
    return {
      kind: 'quote',
      text,
      author,
      source,
    };
  }

  if (name === 'afi' || name === 'ipa') {
    const transcription =
      pickNamed(parsed, ['texto', 'ipa', 'afi']) || parsed.positional[0] || '';
    if (transcription) {
      return {
        kind: 'ipa',
        transcription,
        label: parsed.positional[1] || pickNamed(parsed, ['idioma', 'lang']),
      };
    }
  }

  if (name === 'lang' || name === 'lingua' || name === 'idioma') {
    const langCode = pickNamed(parsed, ['codigo', 'código', 'lang', 'code']) || parsed.positional[0] || '';
    const text = pickNamed(parsed, ['texto', 'text']) || parsed.positional.slice(1).join(' ');
    if (langCode && text) {
      return {
        kind: 'lang-span',
        langCode: langCode.toLowerCase(),
        text,
      };
    }
  }

  if (name === 'sic') {
    return {
      kind: 'inline-tag',
      label: 'sic',
      title: isEn
        ? 'Verbatim spelling preserved from original source'
        : 'Grafia original mantida fielmente conforme a fonte citada',
    };
  }

  if (
    name === 'limpar' ||
    name === 'clear' ||
    parsed.name.trim() === '-'
  ) {
    return {
      kind: 'clear',
    };
  }

  if (name === 'sem categoria' || name === 'uncategorized' || name === 'sem categorias') {
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Uncategorized' : 'Sem categoria',
      title: isEn
        ? 'This article is not assigned to any category'
        : 'Este artigo ainda não pertence a nenhuma categoria',
      body: isEn
        ? 'Please add at least one relevant [[Category:...]] tag so readers can browse related subjects.'
        : 'Adicione ao menos uma marcação [[Categoria:...]] para indexar o verbete tematicamente.',
    };
  }

  if (name === 'recentismo' || name === 'recente' || name === 'recentism') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Recentism' : 'Recentismo',
      title: isEn
        ? 'This article is slanted towards recent events'
        : 'Este artigo apresenta desequilíbrio por recentismo',
      body:
        reason ||
        (isEn
          ? 'Please balance breaking news details with enduring historical perspective.'
          : 'Ajuste o peso dado a fatos recentes em relação ao contexto histórico consolidado.'),
    };
  }

  if (
    name === 'fonte nao confiavel?' ||
    name === 'fonte nao confiavel' ||
    name === 'unreliable source?' ||
    name === 'unreliable source'
  ) {
    return {
      kind: 'inline-tag',
      label: isEn ? 'unreliable source?' : 'fonte não confiável?',
      title: isEn
        ? 'The reliability of this cited source is questioned'
        : 'A fiabilidade editorial desta fonte citada foi contestada',
    };
  }

  // 35. Novas caixas editoriais e identificadores bibliográficos
  if (name === 'nota de rodape' || name === 'efn') {
    const label =
      pickNamed(parsed, ['rótulo', 'rotulo', 'label']) ||
      (isEn ? 'note' : 'nota');
    const text =
      pickNamed(parsed, ['texto', 'text', 'nota', 'note']) ||
      parsed.positional[0] ||
      (isEn ? 'Explanatory footnote' : 'Nota explicativa');
    return {
      kind: 'inline-tag',
      label,
      title: text,
    };
  }

  if (name === 'notas' || name === 'notelist') {
    const items: Array<{ term: string; definition: string }> = [];
    for (const { key, value } of parsed.orderedNamed) {
      if (value.trim()) {
        items.push({ term: key.trim(), definition: value.trim() });
      }
    }
    if (items.length === 0) {
      parsed.positional.forEach((val, idx) => {
        if (val.trim()) {
          items.push({
            term: `${isEn ? 'Note' : 'Nota'} ${idx + 1}`,
            definition: val.trim(),
          });
        }
      });
    }
    return {
      kind: 'glossary',
      title: isEn ? 'Explanatory notes' : 'Notas explicativas',
      items,
    };
  }

  if (
    name === 'correlatos' ||
    name === 'sister project links' ||
    name === 'interprojetos'
  ) {
    const rows: Array<{ group: string; items: string }> = [];
    for (const { key, value } of parsed.orderedNamed) {
      if (value.trim()) {
        const label =
          key.trim().charAt(0).toUpperCase() + key.trim().slice(1);
        rows.push({ group: label, items: value.trim() });
      }
    }
    if (rows.length === 0 && parsed.positional.length > 0) {
      rows.push({
        group: isEn ? 'Projects' : 'Projetos',
        items: parsed.positional.join(' · '),
      });
    }
    return {
      kind: 'navbox',
      title: isEn ? 'Sister projects' : 'Projetos correlatos',
      rows,
    };
  }

  if (name === 'arvore genealogica' || name === 'family tree') {
    const title =
      pickNamed(parsed, ['título', 'titulo', 'title']) ||
      (isEn ? 'Family lineage' : 'Árvore genealógica');
    const rows = parsed.orderedNamed
      .filter(
        ({ key, value }) =>
          !['titulo', 'title'].includes(normalizeTemplateKey(key)) &&
          value.trim() !== ''
      )
      .map(({ key, value }) => ({ group: key.trim(), items: value.trim() }));
    return {
      kind: 'navbox',
      title,
      rows,
    };
  }

  if (name === 'quadro' || name === 'box') {
    const title =
      pickNamed(parsed, ['título', 'titulo', 'title']) ||
      (isEn ? 'Editorial highlight' : 'Quadro informativo');
    const body =
      pickNamed(parsed, ['texto', 'text', 'conteúdo', 'conteudo', 'content']) ||
      parsed.positional.join(' ') ||
      '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Note' : 'Quadro',
      title,
      body,
    };
  }

  if (name === 'formula' || name === 'equation') {
    const expr =
      pickNamed(parsed, ['expressão', 'expressao', 'formula', 'expr']) ||
      parsed.positional[0] ||
      '';
    const label = pickNamed(parsed, ['legenda', 'label', 'descrição', 'descricao']);
    return {
      kind: 'inline-code',
      text: label ? `${expr} — ${label}` : expr,
    };
  }

  if (name === 'codigo fonte' || name === 'source') {
    const title =
      pickNamed(parsed, ['título', 'titulo', 'title']) ||
      (isEn ? 'Source code (click to expand)' : 'Código-fonte (clique para expandir)');
    const content =
      pickNamed(parsed, ['código', 'codigo', 'code', 'conteúdo', 'conteudo']) ||
      parsed.positional.join('\n');
    return {
      kind: 'collapse',
      title,
      content,
    };
  }

  if (name === 'epigrafe' || name === 'epigraph') {
    const text =
      pickNamed(parsed, ['texto', 'text', 'citação', 'citacao']) ||
      parsed.positional[0] ||
      '';
    const author = pickNamed(parsed, ['autor', 'author']) || parsed.positional[1];
    const source = pickNamed(parsed, ['obra', 'work', 'fonte', 'source']);
    return {
      kind: 'quote',
      text,
      author,
      source,
    };
  }

  if (name === 'titulo em italico' || name === 'italic title') {
    const target =
      pickNamed(parsed, ['título', 'titulo', 'title']) ||
      parsed.positional[0] ||
      (isEn ? 'this title' : 'este título');
    return {
      kind: 'hatnote',
      variant: 'note',
      targets: [],
      text: isEn
        ? `Editorial style convention: "${target}" should be rendered in italics.`
        : `Convenção tipográfica: o título "${target}" deve ser grafado em itálico.`,
    };
  }

  if (name === 'doi') {
    const id = parsed.positional[0] || pickNamed(parsed, ['id', 'doi']) || '';
    return {
      kind: 'inline-code',
      text: `doi:${id}`,
    };
  }

  if (name === 'isbn') {
    const id = parsed.positional[0] || pickNamed(parsed, ['id', 'isbn']) || '';
    return {
      kind: 'inline-code',
      text: `ISBN ${id}`,
    };
  }

  if (name === 'issn') {
    const id = parsed.positional[0] || pickNamed(parsed, ['id', 'issn']) || '';
    return {
      kind: 'inline-code',
      text: `ISSN ${id}`,
    };
  }

  // 36. Novos avisos editoriais e marcações inline
  if (name === 'mais fontes' || name === 'more citations needed') {
    const topic = pickNamed(parsed, ['tema', 'topic']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'More citations' : 'Mais fontes',
      title: isEn
        ? 'This article needs additional citations for verification'
        : 'Este artigo necessita de fontes adicionais para verificação',
      body: topic
        ? isEn
          ? `Scope: ${topic}. Help improve this entry by adding citations to reliable sources.`
          : `Foco: ${topic}. Ajude a melhorar este verbete adicionando referências independentes.`
        : isEn
          ? 'Unsourced material may be challenged and removed.'
          : 'Afirmações sem suporte bibliográfico podem ser questionadas ou removidas.',
    };
  }

  if (name === 'sem fontes bpv' || name === 'blp sources') {
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'BLP sources' : 'Sem fontes BPV',
      title: isEn
        ? 'This biography of a living person needs additional citations'
        : 'Esta biografia de pessoa viva carece de fontes secundárias independentes',
      body: isEn
        ? 'Contentious material about living persons that is unsourced or poorly sourced must be removed immediately.'
        : 'Afirmações controversas sobre pessoas vivas sem fontes verificáveis devem ser removidas imediatamente.',
    };
  }

  if (name === 'contraditorio' || name === 'contradict') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Contradiction' : 'Contraditório',
      title: isEn
        ? 'This article appears to contradict itself'
        : 'Este artigo contém informações contraditórias',
      body:
        reason ||
        (isEn
          ? 'Please reconcile conflicting statements using reliable references.'
          : 'Reconcilie as divergências factuais com base em fontes confiáveis.'),
    };
  }

  if (name === 'autobiografia' || name === 'autobiography') {
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Autobiography' : 'Autobiografia',
      title: isEn
        ? 'This article appears to be an autobiography'
        : 'Este artigo aparenta ter sido escrito como autobiografia',
      body: isEn
        ? 'The subject of an article is discouraged from editing it directly to preserve neutrality.'
        : 'Recomenda-se que o biografado não edite o próprio verbete para preservar a imparcialidade.',
    };
  }

  if (name === 'revisao ortografica' || name === 'copy edit') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Copy edit' : 'Revisão ortográfica',
      title: isEn
        ? 'This article may require copy editing for grammar and style'
        : 'Este artigo necessita de revisão ortográfica, gramatical e estilística',
      body:
        reason ||
        (isEn
          ? 'Please polish grammar, spelling, punctuation, and encyclopedic tone.'
          : 'Revise a ortografia, concordância, pontuação e fluidez enciclopédica do texto.'),
    };
  }

  if (name === 'repetitivo' || name === 'repetition') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Repetition' : 'Repetitivo',
      title: isEn
        ? 'This article contains excessive repetition'
        : 'Este artigo apresenta informações excessivamente repetitivas',
      body:
        reason ||
        (isEn
          ? 'Please condense duplicated passages across sections.'
          : 'Sintetize os trechos redundantes para tornar a leitura mais objetiva.'),
    };
  }

  if (name === 'especulacao' || name === 'speculation') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Speculation' : 'Especulação',
      title: isEn
        ? 'This article may contain unverified speculation'
        : 'Este artigo pode conter especulações ou previsões não verificáveis',
      body:
        reason ||
        (isEn
          ? 'Encyclopedias document established facts rather than rumors or future predictions.'
          : 'Verbetes devem registrar apenas fatos documentados por fontes confiáveis.'),
    };
  }

  if (name === 'converter em prosa' || name === 'prose') {
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Prose' : 'Em prosa',
      title: isEn
        ? 'This section is in list format that may read better as prose'
        : 'Esta seção está em formato de tópicos e deve ser convertida em prosa',
      body: isEn
        ? 'You can help by converting bulleted items into cohesive encyclopedic paragraphs.'
        : 'Transforme os itens listados em parágrafos enciclopédicos coesos e bem redigidos.',
    };
  }

  if (name === 'cronologia confusa' || name === 'chronology') {
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Chronology' : 'Cronologia',
      title: isEn
        ? 'The chronological order of events in this section needs clarification'
        : 'A sequência cronológica desta seção precisa de reorganização',
      body: isEn
        ? 'Please order historical events consistently with explicit dates.'
        : 'Organize os acontecimentos em ordem temporal clara com indicação das datas.',
    };
  }

  if (name === 'resumo longo' || name === 'plot') {
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Long plot' : 'Resumo longo',
      title: isEn
        ? 'This plot summary may be too long or excessively detailed'
        : 'O resumo do enredo está excessivamente longo para o verbete',
      body: isEn
        ? 'Please condense the synopsis to emphasize critical reception and historical context.'
        : 'Reduza a sinopse e amplie seções de análise crítica, produção e recepção.',
    };
  }

  if (name === 'regionalismo' || name === 'local') {
    const region = pickNamed(parsed, ['região', 'regiao', 'region']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Regional focus' : 'Regionalismo',
      title: isEn
        ? 'This article focuses excessively on a local or national perspective'
        : 'Este artigo apresenta foco ou terminologia restrita a uma região',
      body:
        region ||
        (isEn
          ? 'Please broaden examples to reflect international context.'
          : 'Amplie os exemplos e o vocabulário para contemplar todas as variantes lusófonas.'),
    };
  }

  if (name === 'explicar?' || name === 'explain?' || name === 'explicar') {
    return {
      kind: 'inline-tag',
      label: isEn ? 'explain?' : 'explicar?',
      title: isEn
        ? 'This technical term or passage requires clearer explanation'
        : 'Termo técnico ou passagem que requer explicação mais clara',
    };
  }

  if (name === 'desatualizado?' || name === 'update inline') {
    return {
      kind: 'inline-tag',
      label: isEn ? 'update?' : 'desatualizado?',
      title: isEn
        ? 'This statistic or claim may be outdated and needs verification'
        : 'Dado ou afirmação possivelmente desatualizada',
    };
  }

  if (name === 'parcial?' || name === 'pov statement') {
    return {
      kind: 'inline-tag',
      label: isEn ? 'neutrality disputed?' : 'parcial?',
      title: isEn
        ? 'The neutrality of this statement is questioned'
        : 'A imparcialidade desta afirmação é contestada',
    };
  }

  if (name === 'link quebrado' || name === 'dead link') {
    const dt = pickNamed(parsed, ['data', 'date']) || parsed.positional[0];
    return {
      kind: 'inline-tag',
      label: isEn ? 'dead link' : 'link quebrado',
      title: dt
        ? isEn
          ? `External link unavailable (flagged ${dt})`
          : `Ligação externa indisponível (verificada em ${dt})`
        : isEn
          ? 'External reference link is currently unavailable'
          : 'Ligação externa indisponível ou expirada',
    };
  }

  if (name === 'exemplo?' || name === 'example needed') {
    return {
      kind: 'inline-tag',
      label: isEn ? 'example needed' : 'exemplo?',
      title: isEn
        ? 'An illustrative example would clarify this concept'
        : 'Recomenda-se incluir um exemplo ilustrativo para esclarecer este ponto',
    };
  }

  // 37. Novas remissivas (Hatnotes)
  if (name === 'se procura' || name === 'for2') {
    const desc = parsed.positional[0] || (isEn ? 'other uses' : 'outros significados');
    const target = parsed.positional[1] || parsed.positional[0] || '';
    return {
      kind: 'hatnote',
      variant: 'for',
      targets: target ? [target] : [],
      text: isEn
        ? `If you are looking for ${desc}, see`
        : `Se procura por ${desc}, veja`,
    };
  }

  if (name === 'nao confundir' || name === 'confused') {
    const targets = parsed.positional.filter(Boolean);
    return {
      kind: 'hatnote',
      variant: 'distinguish',
      targets,
    };
  }

  if (name === 'subartigo' || name === 'details') {
    const targets = parsed.positional.filter(Boolean);
    return {
      kind: 'hatnote',
      variant: 'further',
      targets,
    };
  }

  if (name === 'ver anexo' || name === 'see list') {
    const targets = parsed.positional.filter(Boolean);
    return {
      kind: 'hatnote',
      variant: 'seealso',
      targets,
    };
  }

  // 38. Novas predefinições de citação
  if (
    name === 'citar revista' ||
    name === 'cite magazine' ||
    name === 'citar discurso' ||
    name === 'cite speech' ||
    name === 'citar entrevista' ||
    name === 'cite interview' ||
    name === 'citar arquivo' ||
    name === 'cite archive' ||
    name === 'citar podcast' ||
    name === 'cite podcast' ||
    name === 'citar jogo' ||
    name === 'cite video game'
  ) {
    const title =
      pickNamed(parsed, ['título', 'titulo', 'title']) ||
      parsed.positional[0] ||
      (isEn ? 'Cited source' : 'Fonte citada');
    const url = pickNamed(parsed, ['url', 'link']);
    const author = pickNamed(parsed, ['autor', 'author', 'entrevistado']);
    const publisher = pickNamed(parsed, [
      'revista',
      'magazine',
      'publicado',
      'publisher',
      'evento',
      'event',
      'programa',
    ]);
    const date = pickNamed(parsed, ['data', 'date', 'ano', 'year']);
    const issueOrMin = pickNamed(parsed, [
      'edição',
      'edicao',
      'issue',
      'número',
      'numero',
      'number',
      'minuto',
      'time',
      'local',
      'location',
    ]);
    const extraParts = [issueOrMin].filter(Boolean);
    return {
      kind: 'citation',
      title,
      url,
      author,
      publisher,
      date,
      extra: extraParts.length > 0 ? extraParts.join(' · ') : undefined,
    };
  }

  // 39. Novas predefinições administrativas e de governança
  if (name === 'bloqueio parcial' || name === 'partial block') {
    const page = pickNamed(parsed, ['página', 'pagina', 'page']) || parsed.positional[0];
    const duration = pickNamed(parsed, ['duração', 'duracao', 'duration']);
    const reason = pickNamed(parsed, ['motivo', 'reason']);
    const details = [
      page ? `${isEn ? 'Scope' : 'Página'}: ${page}` : '',
      duration ? `${isEn ? 'Duration' : 'Duração'}: ${duration}` : '',
      reason ? `${isEn ? 'Reason' : 'Motivo'}: ${reason}` : '',
    ]
      .filter(Boolean)
      .join(' · ');
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Partial block' : 'Bloqueio parcial',
      title: isEn
        ? 'Partial editing restriction applied'
        : 'Restrição parcial de edição aplicada',
      body:
        details ||
        (isEn
          ? 'Editing access is temporarily restricted on specified pages.'
          : 'O acesso à edição foi limitado em páginas específicas.'),
    };
  }

  if (name === 'bloqueio de ip' || name === 'anonblock' || name === 'shared ip') {
    const duration = pickNamed(parsed, ['duração', 'duracao', 'duration']);
    const reason = pickNamed(parsed, ['motivo', 'reason']);
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'IP block' : 'Bloqueio de IP',
      title: isEn
        ? 'Anonymous or shared IP editing restricted'
        : 'Edição anônima ou por endereço IP suspensa',
      body: [
        duration ? `${isEn ? 'Duration' : 'Duração'}: ${duration}` : '',
        reason ||
          (isEn
            ? 'Please sign in to a registered account to continue contributing.'
            : 'Entre com uma conta registrada para continuar contribuindo.'),
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'protecao temporaria' || name === 'pp temp') {
    const expires = pickNamed(parsed, ['expira', 'expires']);
    const reason = pickNamed(parsed, ['motivo', 'reason']);
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Temp protection' : 'Proteção temporária',
      title: isEn
        ? 'Temporarily protected page'
        : 'Página sob proteção temporária',
      body: [
        expires ? `${isEn ? 'Expires' : 'Expira em'}: ${expires}` : '',
        reason ||
          (isEn
            ? 'Temporary edit protection applied to maintain stability.'
            : 'Proteção provisória aplicada para estabilização editorial.'),
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'protegida contra vandalismo' || name === 'pp vandalism') {
    const level = pickNamed(parsed, ['nível', 'nivel', 'level']);
    const reason = pickNamed(parsed, ['motivo', 'reason']);
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Vandalism protection' : 'Protegida',
      title: isEn
        ? 'Protected due to persistent vandalism'
        : 'Página protegida contra vandalismo recorrente',
      body: [
        level ? `${isEn ? 'Level' : 'Nível'}: ${level}` : '',
        reason ||
          (isEn
            ? 'Suggest verified edits on the talk page.'
            : 'Sugira melhorias fundamentadas na página de discussão.'),
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'protegida bpv' || name === 'pp blp') {
    const reason = pickNamed(parsed, ['motivo', 'reason']);
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'BLP protection' : 'Protegida BPV',
      title: isEn
        ? 'Biography of a living person protected'
        : 'Biografia de pessoa viva sob proteção administrativa',
      body:
        reason ||
        (isEn
          ? 'All biographical edits require independent, reliable citations.'
          : 'Qualquer alteração biográfica exige fontes secundárias confiáveis.'),
    };
  }

  if (name === 'aviso r3r' || name === 'uw 3rr') {
    const article = pickNamed(parsed, ['artigo', 'article']) || parsed.positional[0];
    const reason = pickNamed(parsed, ['motivo', 'reason']);
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? '3RR Warning' : 'Aviso R3R',
      title: isEn
        ? 'Notice regarding the three-revert rule'
        : 'Advertência sobre a regra das três reversões',
      body: [
        article ? `${isEn ? 'Article' : 'Artigo'}: ${article}` : '',
        reason ||
          (isEn
            ? 'Seek consensus on the talk page rather than reverting repeatedly.'
            : 'Busque consenso na discussão em vez de efetuar reversões consecutivas.'),
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'aviso ataque pessoal' || name === 'uw npa') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Civility warning' : 'Ataque pessoal',
      title: isEn
        ? 'Policy reminder: No personal attacks'
        : 'Advertência de civilidade: não faça ataques pessoais',
      body:
        reason ||
        (isEn
          ? 'Keep discussions respectful and focused strictly on editorial content.'
          : 'Mantenha o debate respeitoso e estritamente focado no conteúdo enciclopédico.'),
    };
  }

  if (name === 'aviso bpv' || name === 'uw biog') {
    const article = pickNamed(parsed, ['artigo', 'article']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'BLP notice' : 'Aviso BPV',
      title: isEn
        ? 'Biographical claims about living persons require citations'
        : 'Notificação sobre biografias de pessoas vivas (BPV)',
      body: article
        ? isEn
          ? `Article: ${article}. Please ensure every biographical claim cites reliable sources.`
          : `Artigo: ${article}. Inclua fontes secundárias confiáveis antes de publicar dados biográficos.`
        : isEn
          ? 'Unsourced contentious claims about living people are removed immediately.'
          : 'Afirmações sem fontes sobre pessoas vivas são removidas imediatamente.',
    };
  }

  if (name === 'aviso propaganda' || name === 'uw advert') {
    const article = pickNamed(parsed, ['artigo', 'article']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Promo notice' : 'Aviso propaganda',
      title: isEn
        ? 'Wikipedia-style encyclopedias are not for advertising or promotion'
        : 'Aviso contra uso promocional ou publicitário',
      body: article
        ? isEn
          ? `Article: ${article}. Please maintain a neutral, non-promotional encyclopedic tone.`
          : `Artigo: ${article}. Redija o texto em tom neutro, imparcial e sem linguagem comercial.`
        : isEn
          ? 'Promotional pages and commercial links may be deleted.'
          : 'Páginas de caráter publicitário estão sujeitas à remoção.',
    };
  }

  if (name === 'aviso testes' || name === 'uw test') {
    const article = pickNamed(parsed, ['artigo', 'article']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Test edit' : 'Aviso testes',
      title: isEn
        ? 'Thank you for experimenting — please use constructive edits'
        : 'Orientação sobre edições de teste',
      body: article
        ? isEn
          ? `Your test edit on ${article} was noted. Please preview changes before publishing.`
          : `Sua edição de teste em ${article} foi registrada. Use o botão Pré-visualizar antes de publicar.`
        : isEn
          ? 'Use the preview tab to test syntax before saving articles.'
          : 'Utilize a aba Pré-visualizar no editor para testar a sintaxe Wiki.',
    };
  }

  if (name === 'mantido' || name === 'kept') {
    const date = pickNamed(parsed, ['data', 'date']);
    const result = pickNamed(parsed, ['resultado', 'result']);
    const discussion = pickNamed(parsed, ['discussão', 'discussao', 'discussion']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Kept' : 'Mantido',
      title: isEn
        ? 'Article retained following deletion discussion'
        : 'Artigo mantido após discussão comunitária',
      body: [
        date ? `${isEn ? 'Date' : 'Data'}: ${date}` : '',
        result ? `${isEn ? 'Outcome' : 'Resultado'}: ${result}` : '',
        discussion ? `${isEn ? 'Record' : 'Registro'}: ${discussion}` : '',
      ]
        .filter(Boolean)
        .join(' · ') ||
        (isEn
          ? 'Community consensus determined to keep this article.'
          : 'O consenso comunitário deliberou pela manutenção do verbete.'),
    };
  }

  if (name === 'pagina historica' || name === 'historical') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Historical' : 'Página histórica',
      title: isEn
        ? 'This page is retained for historical reference'
        : 'Esta página é preservada apenas para registro histórico',
      body:
        reason ||
        (isEn
          ? 'Its contents no longer reflect current active guidelines.'
          : 'As regras ou deliberações aqui descritas não estão mais vigentes.'),
    };
  }

  if (name === 'arquivo de discussao' || name === 'talk archive') {
    const index = pickNamed(parsed, ['índice', 'indice', 'index']);
    const period = pickNamed(parsed, ['período', 'periodo', 'period']);
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Talk archive' : 'Arquivo',
      title: isEn
        ? 'Archived talk page — do not edit'
        : 'Arquivo de página de discussão encerrada',
      body: [
        index || '',
        period ? `${isEn ? 'Period' : 'Período'}: ${period}` : '',
        isEn
          ? 'Open new discussions on the main talk page.'
          : 'Para novos comentários, utilize a página de discussão ativa.',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'spi' || name === 'sockpuppet investigation') {
    const caseName = pickNamed(parsed, ['caso', 'case']) || parsed.positional[0];
    const status = pickNamed(parsed, ['status', 'estado']);
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: 'SPI',
      title: isEn
        ? 'Sockpuppet investigation case active'
        : 'Investigação de uso abusivo de múltiplas contas (SPI)',
      body: [
        caseName ? `${isEn ? 'Case' : 'Caso'}: ${caseName}` : '',
        status ? `${isEn ? 'Status' : 'Situação'}: ${status}` : '',
      ]
        .filter(Boolean)
        .join(' · ') ||
        (isEn
          ? 'Pending verification by authorized CheckUsers or administrators.'
          : 'Aguardando verificação técnica por verificadores ou administradores.'),
    };
  }

  if (name === 'desbloqueado' || name === 'unblocked') {
    const admin = pickNamed(parsed, ['administrador', 'admin']);
    const reason = pickNamed(parsed, ['motivo', 'reason']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Unblocked' : 'Desbloqueado',
      title: isEn
        ? 'Account block lifted after administrative review'
        : 'Bloqueio levantado após revisão administrativa',
      body: [
        admin ? `${isEn ? 'Reviewed by' : 'Administrador'}: ${admin}` : '',
        reason || '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'bot aprovado' || name === 'bot approved') {
    const operator = pickNamed(parsed, ['operador', 'operator']);
    const task = pickNamed(parsed, ['tarefa', 'task']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Approved Bot' : 'Bot aprovado',
      title: isEn
        ? 'Authorized automated bot account'
        : 'Conta automatizada formalmente aprovada',
      body: [
        operator ? `${isEn ? 'Operator' : 'Operador'}: ${operator}` : '',
        task ? `${isEn ? 'Task' : 'Tarefa'}: ${task}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'burocrata' || name === 'bureaucrat') {
    const user = pickNamed(parsed, ['usuário', 'usuario', 'user']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Bureaucrat' : 'Burocrata',
      title: isEn
        ? 'User holds Bureaucrat permissions'
        : 'Identificação de Burocrata da Wiki',
      body: user
        ? isEn
          ? `Account: ${user}. Authorized to grant administrative permissions and process account renames.`
          : `Conta: ${user}. Responsável pela concessão de estatutos administrativos e renomeações.`
        : isEn
          ? 'Authorized to grant administrative permissions and process account renames.'
          : 'Responsável pela concessão de estatutos administrativos e renomeações.',
    };
  }

  if (name === 'sem conteudo' || name === 'db empty') {
    const code = pickNamed(parsed, ['código', 'codigo', 'code']) || 'ER-A1';
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: code,
      title: isEn
        ? 'Speedy deletion candidate: Empty or no context'
        : 'Proposta de eliminação rápida: página vazia ou sem conteúdo mínimo',
      body: isEn
        ? 'Pages created with no substantive encyclopedic content qualify for speedy deletion.'
        : 'Páginas criadas sem definição mínima ou conteúdo enciclopédico estão sujeitas à eliminação rápida.',
    };
  }

  // --- Wave 5: Non-administrative formatters, media/science blocks, hatnotes, citations, notices ---
  if (name === 'circa' || name === 'c.') {
    const val = parsed.positional.filter(Boolean).join('–') || '—';
    return {
      kind: 'inline-text',
      text: `c. ${val}`,
      title: isEn ? 'Circa (approximately)' : 'Circa (aproximadamente)',
    };
  }

  if (name === 'fl.' || name === 'floruit') {
    const val = parsed.positional.filter(Boolean).join('–') || '—';
    return {
      kind: 'inline-text',
      text: `fl. ${val}`,
      title: isEn ? 'Floruit (period of activity)' : 'Floruit (período conhecido de atividade)',
    };
  }

  if (name === 'reinado' || name === 'reign') {
    const val = parsed.positional.filter(Boolean).join('–') || '—';
    return {
      kind: 'inline-text',
      text: `r. ${val}`,
      title: isEn ? 'Reign or tenure' : 'Reinado ou mandato',
    };
  }

  if (name === 'idade' || name === 'age') {
    const nums = parsed.positional.map((v) => Number.parseInt(v, 10)).filter((n) => !Number.isNaN(n));
    const now = new Date();
    let years: number | null = null;
    if (nums.length >= 6) {
      const [y1, m1, d1, y2, m2, d2] = nums;
      years = y2 - y1 - (m2 < m1 || (m2 === m1 && d2 < d1) ? 1 : 0);
    } else if (nums.length === 2 && nums[1] >= 1000) {
      years = nums[1] - nums[0];
    } else if (nums.length >= 1) {
      const y1 = nums[0];
      const m1 = nums[1] ?? 1;
      const d1 = nums[2] ?? 1;
      const cy = now.getFullYear();
      const cm = now.getMonth() + 1;
      const cd = now.getDate();
      years = cy - y1 - (cm < m1 || (cm === m1 && cd < d1) ? 1 : 0);
    }
    const label = years !== null ? `${Math.max(0, years)} ${isEn ? 'years' : 'anos'}` : '—';
    return {
      kind: 'inline-text',
      text: label,
      title: isEn ? 'Calculated age' : 'Idade calculada',
    };
  }

  if (name === 'duracao' || name === 'duration') {
    const h = pickNamed(parsed, ['h', 'horas', 'hours']) || parsed.positional[0];
    const m = pickNamed(parsed, ['m', 'min', 'minutos', 'minutes']) || parsed.positional[1];
    const s = pickNamed(parsed, ['s', 'seg', 'segundos', 'seconds']) || parsed.positional[2];
    const parts = [h ? `${h}h` : '', m ? `${m}m` : '', s ? `${s}s` : ''].filter(Boolean);
    return {
      kind: 'inline-text',
      text: parts.join(' ') || '0s',
      title: isEn ? 'Media duration' : 'Duração total',
    };
  }

  if (name === 'fracao' || name === 'frac') {
    const args = parsed.positional.filter(Boolean);
    const formatted =
      args.length >= 3
        ? `${args[0]} ${args[1]}⁄${args[2]}`
        : args.length === 2
          ? `${args[0]}⁄${args[1]}`
          : args[0] || '—';
    return {
      kind: 'inline-text',
      text: formatted,
    };
  }

  if (name === 'quimica' || name === 'chem') {
    const subMap: Record<string, string> = {
      '0': '₀',
      '1': '₁',
      '2': '₂',
      '3': '₃',
      '4': '₄',
      '5': '₅',
      '6': '₆',
      '7': '₇',
      '8': '₈',
      '9': '₉',
    };
    const toSub = (val: string) => val.replace(/[0-9]/g, (d) => subMap[d] || d);
    const parts = parsed.positional.map((part, idx) =>
      idx % 2 === 1 || /^[0-9]+$/.test(part) ? toSub(part) : part
    );
    return {
      kind: 'inline-text',
      text: parts.join('') || 'H₂O',
      title: isEn ? 'Chemical formula' : 'Fórmula química',
    };
  }

  if (name === 'val' || name === 'notacao cientifica') {
    const val = parsed.positional[0] || '0';
    const unc = parsed.positional[1];
    const exp = pickNamed(parsed, ['e', 'exp']);
    const unit = pickNamed(parsed, ['u', 'unidade', 'unit']);
    const base = unc ? `${val} ± ${unc}` : val;
    const withExp = exp ? `${base} × 10^${exp}` : base;
    return {
      kind: 'inline-code',
      text: [withExp, unit].filter(Boolean).join(' '),
    };
  }

  if (name === 'site oficial' || name === 'official website') {
    const url = pickNamed(parsed, ['url', '1']) || parsed.positional[0];
    const title =
      pickNamed(parsed, ['nome', 'name', 'título', 'titulo', '2']) ||
      parsed.positional[1] ||
      (isEn ? 'Official website' : 'Página oficial');
    return {
      kind: 'citation',
      title,
      url,
      publisher: isEn ? 'Official external website' : 'Ligação oficial externa',
    };
  }

  if (name === 'commons' || name === 'commonscat') {
    const category =
      pickNamed(parsed, ['categoria', 'category', '1']) ||
      parsed.positional[0] ||
      'Wikimedia Commons';
    const desc =
      pickNamed(parsed, ['descrição', 'descricao', 'description']) ||
      (isEn
        ? `Wikimedia Commons hosts multimedia files related to "${category}".`
        : `O Wikimedia Commons reúne arquivos multimídia e fotografias relacionados a "${category}".`);
    return {
      kind: 'glossary',
      title: 'Wikimedia Commons',
      items: [{ term: category, definition: desc }],
    };
  }

  if (name === 'arxiv') {
    const id = parsed.positional[0] || pickNamed(parsed, ['id']) || '0000.00000';
    return { kind: 'inline-code', text: `arXiv:${id}` };
  }

  if (name === 'oclc') {
    const id = parsed.positional[0] || pickNamed(parsed, ['id']) || '000000';
    return { kind: 'inline-code', text: `OCLC ${id}` };
  }

  if (name === 'faixas' || name === 'tracklist') {
    const title =
      pickNamed(parsed, ['título', 'titulo', 'title']) ||
      (isEn ? 'Track listing' : 'Lista de faixas');
    const items: Array<{ term: string; definition: string }> = [];
    for (let i = 1; i <= 25; i += 1) {
      const track = pickNamed(parsed, [`faixa${i}`, `track${i}`, `título${i}`, `title${i}`]);
      const len = pickNamed(parsed, [`duração${i}`, `duracao${i}`, `length${i}`, `tempo${i}`]);
      if (track) {
        items.push({
          term: `${i}. ${track}`,
          definition: len || '—',
        });
      }
    }
    if (items.length === 0 && parsed.positional.length > 0) {
      parsed.positional.forEach((p, idx) =>
        items.push({ term: `${idx + 1}. ${p}`, definition: '—' })
      );
    }
    return {
      kind: 'glossary',
      title,
      items:
        items.length > 0
          ? items
          : [{ term: '1.', definition: isEn ? 'No tracks listed' : 'Nenhuma faixa informada' }],
    };
  }

  if (name === 'medalhas' || name === 'medaltabletop') {
    const comp =
      pickNamed(parsed, ['competição', 'competicao', 'competition', 'evento']) ||
      (isEn ? 'Medal record' : 'Quadro de medalhas');
    const gold = pickNamed(parsed, ['ouro', 'gold']);
    const silver = pickNamed(parsed, ['prata', 'silver']);
    const bronze = pickNamed(parsed, ['bronze']);
    const items: Array<{ term: string; definition: string }> = [];
    if (gold) items.push({ term: isEn ? 'Gold' : 'Ouro', definition: gold });
    if (silver) items.push({ term: isEn ? 'Silver' : 'Prata', definition: silver });
    if (bronze) items.push({ term: 'Bronze', definition: bronze });
    if (items.length === 0) {
      parsed.orderedNamed.forEach(({ key, value }) =>
        items.push({ term: key, definition: value })
      );
    }
    return {
      kind: 'glossary',
      title: comp,
      items:
        items.length > 0
          ? items
          : [{ term: isEn ? 'Summary' : 'Resumo', definition: comp }],
    };
  }

  if (name === 'lista horizontal' || name === 'flatlist' || name === 'hlist') {
    const items = parsed.positional.filter(Boolean);
    return {
      kind: 'inline-text',
      text: items.join(' · ') || '—',
    };
  }

  if (name === 'sfn' || name === 'harvnb') {
    const author = parsed.positional[0] || pickNamed(parsed, ['autor', 'author']) || 'Autor';
    const year = parsed.positional[1] || pickNamed(parsed, ['ano', 'year']);
    const page = pickNamed(parsed, ['p', 'pp', 'página', 'pagina', 'page']) || parsed.positional[2];
    return {
      kind: 'citation',
      author,
      title: year ? `(${year})` : isEn ? 'Short reference' : 'Nota curta',
      extra: page ? `p. ${page}` : undefined,
    };
  }

  if (
    name === 'citar comunicado' ||
    name === 'cite press release' ||
    name === 'citar relatorio' ||
    name === 'cite report' ||
    name === 'citar episodio' ||
    name === 'cite episode' ||
    name === 'citar encarte' ||
    name === 'cite av media notes' ||
    name === 'citar lista' ||
    name === 'cite mailing list'
  ) {
    const title =
      pickNamed(parsed, ['título', 'titulo', 'title']) ||
      parsed.positional[0] ||
      (isEn ? 'Cited work' : 'Fonte citada');
    const url = pickNamed(parsed, ['url', 'link']);
    const author = pickNamed(parsed, ['autor', 'author', 'artista', 'artist']);
    const publisher = pickNamed(parsed, [
      'agência',
      'agencia',
      'instituição',
      'instituicao',
      'série',
      'serie',
      'series',
      'gravadora',
      'lista',
      'mailinglist',
      'publicado',
      'publisher',
    ]);
    const date = pickNamed(parsed, ['data', 'date', 'ano', 'year']);
    const season = pickNamed(parsed, ['temporada', 'season']);
    const epNum = pickNamed(parsed, ['número', 'numero', 'number']);
    const extra = [
      season ? `${isEn ? 'Season' : 'Temp.'} ${season}` : '',
      epNum ? `${isEn ? 'Ep.' : 'Ep.'} ${epNum}` : '',
    ]
      .filter(Boolean)
      .join(' · ');
    return {
      kind: 'citation',
      title,
      url,
      author,
      publisher,
      date,
      extra: extra || undefined,
    };
  }

  if (name === 'redireciona distinguir' || name === 'redirect distinguish') {
    const redir = parsed.positional[0] || 'Termo';
    const other = parsed.positional[1] || 'Outro artigo';
    return {
      kind: 'hatnote',
      variant: 'note',
      targets: [other],
      text: isEn
        ? `"${redir}" redirects here. Not to be confused with [[${other}]].`
        : `"${redir}" redireciona para este artigo. Não confundir com [[${other}]].`,
    };
  }

  if (name === 'para outros usos' || name === 'other uses of') {
    const about = parsed.positional[0] || (isEn ? 'this term' : 'este termo');
    const target = parsed.positional[1] || `${about} (desambiguação)`;
    return {
      kind: 'hatnote',
      variant: 'for',
      targets: [target],
      text: isEn ? `other uses of ${about}` : `outros significados de ${about}`,
    };
  }

  if (name === 'lista principal' || name === 'main list') {
    const targets = parsed.positional.filter(Boolean);
    const listTarget = targets[0] || 'Lista principal';
    return {
      kind: 'hatnote',
      variant: 'note',
      targets,
      text: isEn
        ? `Main list: [[${listTarget}]]`
        : `Lista principal: [[${listTarget}]]`,
    };
  }

  if (name === 'ver categoria' || name === 'see also cat') {
    const cat = parsed.positional[0] || 'Enciclopédia';
    return {
      kind: 'hatnote',
      variant: 'note',
      targets: [`Categoria:${cat}`],
      text: isEn
        ? `See also category: [[Categoria:${cat}]]`
        : `Ver também a categoria: [[Categoria:${cat}]]`,
    };
  }

  if (name === 'tom inadequado' || name === 'tone') {
    const date = pickNamed(parsed, ['data', 'date']);
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Tone' : 'Estilo',
      title: isEn
        ? 'The tone of this article may not reflect encyclopedic standards'
        : 'O tom ou estilo deste artigo pode não ser adequado a uma enciclopédia',
      body: [
        isEn
          ? 'Please rewrite informal or promotional phrasing in neutral prose.'
          : 'Reescreva trechos coloquiais ou opinativos em linguagem formal e imparcial.',
        date ? `(${date})` : '',
      ]
        .filter(Boolean)
        .join(' '),
    };
  }

  if (name === 'confuso' || name === 'confusing') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Confusing' : 'Confuso',
      title: isEn
        ? 'This article or section may be confusing or unclear'
        : 'Este artigo ou seção apresenta redação confusa ou ambígua',
      body:
        reason ||
        (isEn
          ? 'Please help clarify the structure and phrasing for readers.'
          : 'Ajude a reorganizar os períodos para tornar a leitura clara e objetiva.'),
    };
  }

  if (name === 'tecnico' || name === 'technical') {
    const date = pickNamed(parsed, ['data', 'date']);
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Technical' : 'Técnico',
      title: isEn
        ? 'This article may be too technical for most readers to understand'
        : 'Este artigo utiliza jargão excessivamente técnico',
      body: [
        isEn
          ? 'Consider adding accessible explanations without removing technical accuracy.'
          : 'Adicione explicações introdutórias acessíveis ao público geral sem perder rigor.',
        date ? `(${date})` : '',
      ]
        .filter(Boolean)
        .join(' '),
    };
  }

  if (name === 'traducao parcial' || name === 'incompletely translated') {
    const lang = pickNamed(parsed, ['idioma', 'language']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Partial translation' : 'Tradução parcial',
      title: isEn
        ? 'This article contains untranslated passages'
        : 'Este artigo ainda possui trechos sem tradução',
      body: lang
        ? isEn
          ? `Untranslated passages remain from ${lang}.`
          : `Ainda restam seções ou termos em ${lang} que precisam ser traduzidos.`
        : isEn
          ? 'Complete translating remaining foreign-language text.'
          : 'Conclua a tradução dos trechos restantes em língua estrangeira.',
    };
  }

  if (name === 'estilo ensaistico' || name === 'essay like') {
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Essay-like' : 'Estilo ensaístico',
      title: isEn
        ? 'This article is written like a personal reflection or essay'
        : 'Este texto está redigido como ensaio ou opinião pessoal',
      body: isEn
        ? 'Rewrite in an objective, encyclopedic style supported by reliable sources.'
        : 'Adapte o texto para formato enciclopédico neutro fundamentado em fontes fiáveis.',
    };
  }

  if (name === 'curiosidades' || name === 'trivia') {
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Trivia' : 'Curiosidades',
      title: isEn
        ? 'This trivia section should be integrated into the main text'
        : 'Esta seção de curiosidades deve ser incorporada ao texto principal',
      body: isEn
        ? 'Relocate relevant verified facts into thematic sections and remove trivial remarks.'
        : 'Distribua informações relevantes e verificáveis pelas seções temáticas do artigo.',
    };
  }

  if (name === 'em universo' || name === 'in universe') {
    const work = pickNamed(parsed, ['obra', 'subject']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'In-universe' : 'Perspectiva fictícia',
      title: isEn
        ? 'This article describes fiction from an in-universe perspective'
        : 'Este artigo descreve elementos de ficção como se fossem reais',
      body: work
        ? isEn
          ? `Subject: ${work}. Explain creation, publication, and real-world context.`
          : `Tema: ${work}. Reescreva adotando perspectiva externa sobre criação, autoria e recepção.`
        : isEn
          ? 'Adopt a real-world encyclopedic perspective covering creation and reception.'
          : 'Adote perspectiva externa ao universo ficcional, explicando o contexto da obra.',
    };
  }

  if (name === 'enredo longo' || name === 'plot') {
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Plot' : 'Enredo longo',
      title: isEn
        ? 'This article’s plot summary may be too long or excessively detailed'
        : 'O resumo do enredo está excessivamente longo',
      body: isEn
        ? 'Condense minor plot details and balance the article with real-world reception.'
        : 'Sintetize os acontecimentos principais e equilibre o verbete com análise e recepção.',
    };
  }

  if (name === 'guia pratico' || name === 'how to') {
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'How-to' : 'Guia prático',
      title: isEn
        ? 'This article appears to read like an instruction manual or guide'
        : 'Este artigo possui formato de manual, tutorial ou guia prático',
      body: isEn
        ? 'Encyclopedias summarize subjects objectively rather than providing step-by-step instructions.'
        : 'Uma enciclopédia descreve o tema de forma informativa, sem instruções passo a passo.',
    };
  }

  if (name === 'obito recente' || name === 'recent death') {
    const person = pickNamed(parsed, ['nome', 'name']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Recent death' : 'Óbito recente',
      title: isEn
        ? 'This article documents a recently deceased person'
        : 'Esta biografia registra o falecimento recente do biografado',
      body: person
        ? isEn
          ? `Details about ${person} may change rapidly as verified obituaries are published.`
          : `Informações sobre ${person} podem ser atualizadas rapidamente conforme novas fontes oficiais.`
        : isEn
          ? 'Ensure all updates cite reliable obituaries or official announcements.'
          : 'Certifique-se de embasar todas as atualizações em fontes jornalísticas ou oficiais.',
    };
  }

  if (name === 'verificar fonte' || name === 'verify source') {
    const reason = pickNamed(parsed, ['motivo', 'reason']);
    return {
      kind: 'inline-tag',
      label: isEn ? 'verify source' : 'verificar fonte',
      title: reason || (isEn ? 'Source verification requested' : 'Conferência da fonte solicitada'),
    };
  }

  if (name === 'falha na verificacao' || name === 'failed verification') {
    const reason = pickNamed(parsed, ['motivo', 'reason']);
    return {
      kind: 'inline-tag',
      label: isEn ? 'failed verification' : 'não consta na fonte',
      title:
        reason ||
        (isEn
          ? 'Cited source does not confirm this statement'
          : 'A fonte citada não confirma esta afirmação'),
    };
  }

  if (name === 'pagina necessaria' || name === 'page needed') {
    return {
      kind: 'inline-tag',
      label: isEn ? 'page needed' : 'página necessária',
      title: isEn ? 'Specific page number required' : 'Indicar número de página na citação',
    };
  }

  // --- Wave 5: Administrative & Bot Templates ---
  if (name === 'er spam' || name === 'db spam') {
    const code = pickNamed(parsed, ['código', 'codigo', 'code']) || 'ER-G11';
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: code,
      title: isEn
        ? 'Speedy deletion: Unambiguous advertising or promotion'
        : 'Eliminação rápida: propaganda ou publicidade explícita',
      body: isEn
        ? 'Pages created exclusively to promote products, services, or organizations qualify for speedy deletion.'
        : 'Páginas criadas exclusivamente para divulgação comercial ou autopromoção estão sujeitas à eliminação imediata.',
    };
  }

  if (name === 'er teste' || name === 'db test') {
    const code = pickNamed(parsed, ['código', 'codigo', 'code']) || 'ER-G2';
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: code,
      title: isEn
        ? 'Speedy deletion: Test page'
        : 'Eliminação rápida: página de testes',
      body: isEn
        ? 'Editing tests outside user sandboxes are removed promptly.'
        : 'Páginas criadas apenas para testes de formatação fora da zona de testes são eliminadas rapidamente.',
    };
  }

  if (name === 'er vandalismo' || name === 'db vandalism') {
    const code = pickNamed(parsed, ['código', 'codigo', 'code']) || 'ER-G3';
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: code,
      title: isEn
        ? 'Speedy deletion: Pure vandalism or hoax'
        : 'Eliminação rápida: vandalismo ou embuste evidente',
      body: isEn
        ? 'Deliberate vandalism, fabricated hoaxes, and nonsensical attacks are deleted immediately.'
        : 'Conteúdo caracterizado como vandalismo, ataque gratuito ou embuste deliberado é eliminado imediatamente.',
    };
  }

  if (name === 'er autor' || name === 'db author') {
    const code = pickNamed(parsed, ['código', 'codigo', 'code']) || 'ER-G7';
    const author = pickNamed(parsed, ['autor', 'author']);
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: code,
      title: isEn
        ? 'Speedy deletion: Requested by sole author'
        : 'Eliminação rápida: solicitada pelo único autor',
      body: author
        ? isEn
          ? `Author ${author} requested deletion of this page with no other substantive contributors.`
          : `Solicitação formal de ${author}, único editor com contribuições substantivas nesta página.`
        : isEn
          ? 'Deletion requested in good faith by the sole contributor.'
          : 'Eliminação solicitada pelo único autor sem contribuições substanciais de terceiros.',
    };
  }

  if (name === 'er recriacao' || name === 'db repost') {
    const code = pickNamed(parsed, ['código', 'codigo', 'code']) || 'ER-G4';
    const disc = pickNamed(parsed, ['discussão', 'discussao', 'discussion']);
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: code,
      title: isEn
        ? 'Speedy deletion: Repost of deleted material'
        : 'Eliminação rápida: recriação imprópria de página eliminada',
      body: disc
        ? isEn
          ? `Substantially identical to content deleted at ${disc}.`
          : `Conteúdo substancialmente idêntico ao eliminado em ${disc}.`
        : isEn
          ? 'Recreating content previously deleted by community consensus is not permitted.'
          : 'A recriação de conteúdo já eliminado por consenso comunitário é eliminada sumariamente.',
    };
  }

  if (name === 'er redir' || name === 'db redirnone') {
    const code = pickNamed(parsed, ['código', 'codigo', 'code']) || 'ER-R1';
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: code,
      title: isEn
        ? 'Speedy deletion: Broken or invalid redirect'
        : 'Eliminação rápida: redirecionamento quebrado ou inválido',
      body: isEn
        ? 'This redirect points to a nonexistent or deleted target page.'
        : 'Este redirecionamento aponta para página inexistente ou já eliminada.',
    };
  }

  if (name === 'protegida por disputa' || name === 'pp dispute') {
    const duration = pickNamed(parsed, ['duração', 'duracao', 'duration']);
    const talk = pickNamed(parsed, ['discussão', 'discussao', 'talk']);
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Dispute protection' : 'Protegida (disputa)',
      title: isEn
        ? 'Page temporarily protected due to an editorial dispute'
        : 'Página temporariamente protegida devido a disputa editorial',
      body: [
        duration ? `${isEn ? 'Duration' : 'Duração'}: ${duration}` : '',
        talk ? `${isEn ? 'Discussion' : 'Discussão'}: ${talk}` : '',
        isEn
          ? 'Resolve disagreements on the talk page before requesting unprotection.'
          : 'Busque consenso na página de discussão antes de solicitar o desbloqueio.',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'protecao de discussao' || name === 'pp usertalk') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Talk protected' : 'Discussão protegida',
      title: isEn
        ? 'User talk page protected during active block'
        : 'Página de discussão protegida durante bloqueio',
      body:
        reason ||
        (isEn
          ? 'Talk-page editing privileges were revoked due to continued abuse while blocked.'
          : 'A edição da própria discussão foi suspensa por uso abusivo durante o bloqueio.'),
    };
  }

  if (name === 'interface protegida' || name === 'interface protected') {
    const mod = pickNamed(parsed, ['módulo', 'modulo', 'module']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Interface Admin' : 'Interface protegida',
      title: isEn
        ? 'System interface file restricted to Interface Administrators'
        : 'Arquivo de interface restrito a administradores de interface',
      body: mod
        ? `${isEn ? 'Scope' : 'Escopo'}: ${mod}.`
        : isEn
          ? 'Global scripts and stylesheets require elevated review to prevent security regressions.'
          : 'Scripts e estilos globais exigem revisão técnica restrita por motivos de segurança.',
    };
  }

  if (name === 'pedido de protecao' || name === 'rfpp') {
    const level = pickNamed(parsed, ['nível', 'nivel', 'level']);
    const reason = pickNamed(parsed, ['motivo', 'reason']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'RFPP' : 'Pedido de proteção',
      title: isEn
        ? 'Page protection request pending review'
        : 'Solicitação de proteção aguardando análise administrativa',
      body: [
        level ? `${isEn ? 'Requested level' : 'Nível solicitado'}: ${level}` : '',
        reason || '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'desbloqueio negado' || name === 'unblock reviewed') {
    const admin = pickNamed(parsed, ['administrador', 'admin']);
    const reason = pickNamed(parsed, ['motivo', 'reason']);
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Declined' : 'Desbloqueio negado',
      title: isEn
        ? 'Unblock request reviewed and declined'
        : 'Pedido de revisão de bloqueio indeferido',
      body: [
        admin ? `${isEn ? 'Reviewed by' : 'Administrador'}: ${admin}` : '',
        reason || '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'administrador' || name === 'sysop') {
    const user = pickNamed(parsed, ['usuário', 'usuario', 'user']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Administrator' : 'Administrador',
      title: isEn
        ? 'Account holds Administrator (Sysop) permissions'
        : 'Identificação de Administrador (Sysop) da Wiki',
      body: user
        ? isEn
          ? `Account: ${user}. Authorized for page protection, deletion, and user blocks.`
          : `Conta: ${user}. Habilitado para proteção de páginas, eliminações e aplicação de bloqueios.`
        : isEn
          ? 'Authorized for page protection, deletion, and user blocks.'
          : 'Habilitado para proteção de páginas, eliminações e aplicação de bloqueios.',
    };
  }

  if (name === 'eliminador' || name === 'page mover') {
    const user = pickNamed(parsed, ['usuário', 'usuario', 'user']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Page Mover' : 'Eliminador',
      title: isEn
        ? 'Editor holds Deletion Closer / Page Mover permissions'
        : 'Identificação de Eliminador e movimentador avançado',
      body: user
        ? `${isEn ? 'Account' : 'Conta'}: ${user}.`
        : isEn
          ? 'Authorized to close deletion discussions and move complex pages.'
          : 'Habilitado para encerrar processos de eliminação e mover páginas sem redirecionamento.',
    };
  }

  if (name === 'autorrevisor' || name === 'autopatrolled') {
    const user = pickNamed(parsed, ['usuário', 'usuario', 'user']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Autopatrolled' : 'Autorrevisor',
      title: isEn
        ? 'Editor holds Autopatrolled status'
        : 'Identificação de Autorrevisor verificado',
      body: user
        ? isEn
          ? `Account: ${user}. New pages created by this editor are automatically marked as patrolled.`
          : `Conta: ${user}. Páginas criadas por este editor são marcadas automaticamente como patrulhadas.`
        : isEn
          ? 'New pages created by this editor are automatically marked as patrolled.'
          : 'Páginas criadas por este editor são marcadas automaticamente como patrulhadas.',
    };
  }

  if (name === 'reversor' || name === 'rollback') {
    const user = pickNamed(parsed, ['usuário', 'usuario', 'user']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Rollbacker' : 'Reversor',
      title: isEn
        ? 'Editor holds Rollbacker permissions'
        : 'Identificação de Reversor antivandalismo',
      body: user
        ? `${isEn ? 'Account' : 'Conta'}: ${user}.`
        : isEn
          ? 'Authorized to use rapid rollback tools against vandalism.'
          : 'Habilitado para reverter vandalismos rapidamente com a ferramenta de reversão.',
    };
  }

  if (name === 'mentor' || name === 'tutor') {
    const user = pickNamed(parsed, ['usuário', 'usuario', 'user']) || parsed.positional[0];
    const area = pickNamed(parsed, ['área', 'area']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Mentor' : 'Mentor',
      title: isEn
        ? 'Community Mentor for newcomer editors'
        : 'Mentor comunitário de novos editores',
      body: [
        user ? `${isEn ? 'Mentor' : 'Usuário'}: ${user}` : '',
        area ? `${isEn ? 'Focus' : 'Área'}: ${area}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'aviso remocao de marcacao' || name === 'uw tdel') {
    const article = pickNamed(parsed, ['artigo', 'article']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Tag removal' : 'Remoção de marcação',
      title: isEn
        ? 'Do not remove maintenance or deletion tags without resolving the issue'
        : 'Aviso contra remoção indevida de predefinições de manutenção',
      body: article
        ? isEn
          ? `Article: ${article}. Address the underlying editorial concern or discuss on the talk page first.`
          : `Artigo: ${article}. Resolva o problema apontado ou debata na discussão antes de retirar a marcação.`
        : isEn
          ? 'Removing active maintenance or deletion notices without consensus may lead to editing restrictions.'
          : 'Remover avisos de manutenção ou eliminação sem resolver a pendência pode gerar sanções.',
    };
  }

  if (name === 'aviso sockpuppet' || name === 'uw sock') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Sockpuppetry' : 'Múltiplas contas',
      title: isEn
        ? 'Warning regarding abusive use of alternate accounts'
        : 'Advertência sobre uso abusivo de múltiplas contas',
      body:
        reason ||
        (isEn
          ? 'Operating undisclosed alternate accounts to evade scrutiny or blocks is strictly prohibited.'
          : 'É proibido utilizar contas alternativas ocultas para simular consenso ou contornar bloqueios.'),
    };
  }

  if (name === 'aviso disruptivo' || name === 'uw disruptive') {
    const article = pickNamed(parsed, ['artigo', 'article']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Disruptive editing' : 'Edição disruptiva',
      title: isEn
        ? 'Please avoid disruptive or tendentious editing'
        : 'Advertência sobre comportamento editorial disruptivo',
      body: article
        ? isEn
          ? `Article: ${article}. Collaborate constructively with other editors on the talk page.`
          : `Artigo: ${article}. Colabore de forma construtiva na página de discussão antes de insistir em edições contestadas.`
        : isEn
          ? 'Persistent refusal to respect editorial consensus may result in a block.'
          : 'A insistência contínua contra o consenso comunitário pode resultar em bloqueio.',
    };
  }

  if (name === 'aviso nome de usuario' || name === 'uw username') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Username policy' : 'Nome de usuário',
      title: isEn
        ? 'Your username may violate account naming policy'
        : 'Notificação sobre política de nomes de usuário',
      body:
        reason ||
        (isEn
          ? 'Usernames must not appear promotional, misleading, or represent organizations.'
          : 'Nomes de conta não podem ter caráter publicitário, ofensivo ou representar instituições.'),
    };
  }

  if (name === 'bloqueio de faixa' || name === 'rangeblock') {
    const range = pickNamed(parsed, ['faixa', 'range']) || parsed.positional[0];
    const duration = pickNamed(parsed, ['duração', 'duracao', 'duration']);
    const reason = pickNamed(parsed, ['motivo', 'reason']);
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Rangeblock' : 'Bloqueio de faixa',
      title: isEn
        ? 'IP range temporarily blocked from editing'
        : 'Faixa de endereços IP bloqueada administrativamente',
      body: [
        range ? `CIDR: ${range}` : '',
        duration ? `${isEn ? 'Duration' : 'Duração'}: ${duration}` : '',
        reason || '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'bloqueio por proxy' || name === 'proxy block') {
    const duration = pickNamed(parsed, ['duração', 'duracao', 'duration']);
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Proxy block' : 'Bloqueio de proxy',
      title: isEn
        ? 'Open proxy or anonymizing VPN blocked'
        : 'Endereço bloqueado por operar como proxy aberto ou VPN anônima',
      body: [
        duration ? `${isEn ? 'Duration' : 'Duração'}: ${duration}` : '',
        isEn
          ? 'Disable open proxies or sign in with an established account to edit.'
          : 'Desative proxies abertos ou utilize uma conexão direta verificada.',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'arbitragem' || name === 'arbcom') {
    const caseName = pickNamed(parsed, ['caso', 'case']) || parsed.positional[0];
    const decision = pickNamed(parsed, ['decisão', 'decisao', 'decision']);
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Arbitration' : 'Arbitragem',
      title: isEn
        ? 'Arbitration Committee case or binding ruling'
        : 'Processo ou deliberação do Conselho de Arbitragem',
      body: [
        caseName ? `${isEn ? 'Case' : 'Caso'}: ${caseName}` : '',
        decision || '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'sancao de topico' || name === 'topic ban') {
    const topic = pickNamed(parsed, ['tópico', 'topico', 'topic']) || parsed.positional[0];
    const duration = pickNamed(parsed, ['duração', 'duracao', 'duration']);
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Topic ban' : 'Sanção de tópico',
      title: isEn
        ? 'Administrative topic restriction in effect'
        : 'Restrição administrativa de edição em tema específico',
      body: [
        topic ? `${isEn ? 'Topic' : 'Tema'}: ${topic}` : '',
        duration ? `${isEn ? 'Duration' : 'Duração'}: ${duration}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'revisao de eliminacao' || name === 'drv') {
    const page = pickNamed(parsed, ['página', 'pagina', 'page']) || parsed.positional[0];
    const status = pickNamed(parsed, ['status', 'estado']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Deletion Review' : 'Revisão de eliminação',
      title: isEn
        ? 'Administrative deletion review under evaluation'
        : 'Pedido administrativo de revisão de eliminação',
      body: [
        page ? `${isEn ? 'Page' : 'Página'}: ${page}` : '',
        status ? `${isEn ? 'Status' : 'Situação'}: ${status}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'aviso criador' || name === 'bot creator notice') {
    const article = pickNamed(parsed, ['artigo', 'article']) || parsed.positional[0];
    const bot = pickNamed(parsed, ['bot']) || 'MinimoBot';
    const tpls = pickNamed(parsed, ['predefinições', 'predefinicoes', 'templates']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Creator Notice' : 'Aviso ao criador',
      title: isEn
        ? `Automated maintenance notice from ${bot}`
        : `Notificação automática ao criador emitida por ${bot}`,
      body: [
        article ? `${isEn ? 'Article' : 'Artigo'}: ${article}` : '',
        tpls ? `${isEn ? 'Tagged with' : 'Predefinições'}: ${tpls}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'nobots' || name === 'bots') {
    const deny = pickNamed(parsed, ['deny', 'negar']);
    const allow = pickNamed(parsed, ['allow', 'permitir']);
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: name === 'nobots' ? 'Nobots' : 'Bots',
      title: isEn
        ? 'Automated bot exclusion directive active on this page'
        : 'Diretiva de restrição automática de bots ativa nesta página',
      body:
        name === 'nobots'
          ? isEn
            ? 'Automated maintenance bots are instructed not to modify this page.'
            : 'Os bots de manutenção automática estão instruídos a não editar esta página.'
          : [
              deny ? `${isEn ? 'Deny' : 'Bloquear'}: ${deny}` : '',
              allow ? `${isEn ? 'Allow' : 'Permitir'}: ${allow}` : '',
            ]
              .filter(Boolean)
              .join(' · ') ||
            (isEn ? 'Custom bot access policy configured.' : 'Política personalizada de bots configurada.'),
    };
  }

  // --- Wave 6: Additional Non-administrative, Administrative & Bot Templates ---
  if (name === 'barra lateral' || name === 'sidebar') {
    const title =
      pickNamed(parsed, ['título', 'titulo', 'title']) ||
      parsed.positional[0] ||
      (isEn ? 'Related series' : 'Série temática');
    const rows: Array<{ group: string; items: string }> = [];
    for (let i = 1; i <= 10; i += 1) {
      const grp = pickNamed(parsed, [`grupo${i}`, `group${i}`, `cabeçalho${i}`, `heading${i}`]);
      const lst = pickNamed(parsed, [`lista${i}`, `list${i}`, `conteúdo${i}`, `content${i}`]);
      if (lst) {
        rows.push({
          group: grp || (isEn ? `Part ${i}` : `Parte ${i}`),
          items: lst,
        });
      }
    }
    return { kind: 'navbox', title, rows };
  }

  if (name === 'sucessao' || name === 'succession box' || name === 's start' || name === 'caixa de sucessao') {
    const before = pickNamed(parsed, ['antecessor', 'before', 'predecessor']) || parsed.positional[0] || '—';
    const title = pickNamed(parsed, ['título', 'titulo', 'title', 'cargo', 'office']) || parsed.positional[1] || '—';
    const years = pickNamed(parsed, ['período', 'periodo', 'years', 'anos']);
    const after = pickNamed(parsed, ['sucessor', 'after', 'successor']) || parsed.positional[2] || '—';
    const items: Array<{ term: string; definition: string }> = [
      { term: isEn ? 'Preceded by' : 'Antecessor', definition: before },
      { term: isEn ? 'Title / Office' : 'Cargo / Título', definition: years ? `${title} (${years})` : title },
      { term: isEn ? 'Succeeded by' : 'Sucessor', definition: after },
    ];
    return {
      kind: 'glossary',
      title: isEn ? 'Succession' : 'Caixa de sucessão',
      items,
    };
  }

  if (name === 'elenco' || name === 'cast listing') {
    const title =
      pickNamed(parsed, ['título', 'titulo', 'title']) ||
      (isEn ? 'Cast listing' : 'Elenco');
    const items: Array<{ term: string; definition: string }> = [];
    for (let i = 1; i <= 25; i += 1) {
      const actor = pickNamed(parsed, [`ator${i}`, `atriz${i}`, `actor${i}`, `intérprete${i}`]);
      const role = pickNamed(parsed, [`papel${i}`, `personagem${i}`, `role${i}`, `character${i}`]);
      if (actor) {
        items.push({ term: actor, definition: role || '—' });
      }
    }
    if (items.length === 0) {
      parsed.orderedNamed
        .filter(({ key }) => !['titulo', 'título', 'title'].includes(key.toLowerCase()))
        .forEach(({ key, value }) => items.push({ term: key, definition: value }));
    }
    return {
      kind: 'glossary',
      title,
      items: items.length > 0 ? items : [{ term: '—', definition: isEn ? 'No cast listed' : 'Nenhum intérprete informado' }],
    };
  }

  if (name === 'episodios' || name === 'episode list') {
    const title =
      pickNamed(parsed, ['título', 'titulo', 'title']) ||
      (isEn ? 'Episode list' : 'Lista de episódios');
    const items: Array<{ date: string; title: string; description?: string }> = [];
    for (let i = 1; i <= 25; i += 1) {
      const ep = pickNamed(parsed, [`ep${i}`, `título${i}`, `titulo${i}`, `title${i}`]);
      const date = pickNamed(parsed, [`data${i}`, `date${i}`, `exibição${i}`]) || `#${i}`;
      const summary = pickNamed(parsed, [`resumo${i}`, `summary${i}`, `sinopse${i}`]);
      if (ep) {
        items.push({ date, title: `${i}. ${ep}`, description: summary });
      }
    }
    return {
      kind: 'timeline',
      title,
      items: items.length > 0 ? items : [{ date: '#1', title: isEn ? 'Episode 1' : 'Episódio 1' }],
    };
  }

  if (name === 'audio' || name === 'listen') {
    const title =
      pickNamed(parsed, ['título', 'titulo', 'title']) ||
      parsed.positional[0] ||
      (isEn ? 'Audio recording' : 'Arquivo de áudio');
    const duration = pickNamed(parsed, ['duração', 'duracao', 'duration', 'tempo']);
    const desc = pickNamed(parsed, ['descrição', 'descricao', 'description']) || parsed.positional[1];
    return {
      kind: 'glossary',
      title: isEn ? 'Audio' : 'Áudio',
      items: [
        {
          term: duration ? `${title} (${duration})` : title,
          definition: desc || (isEn ? 'Encyclopedic audio reference.' : 'Registro sonoro enciclopédico.'),
        },
      ],
    };
  }

  if (name === 'cladograma' || name === 'clade') {
    const root = pickNamed(parsed, ['raiz', 'root', 'clado', 'clade']) || parsed.positional[0] || 'Clado';
    const items: Array<{ term: string; definition: string }> = [];
    for (let i = 1; i <= 15; i += 1) {
      const branch = pickNamed(parsed, [`ramo${i}`, `branch${i}`, `label${i}`]);
      if (branch) items.push({ term: `↳ ${isEn ? 'Branch' : 'Ramo'} ${i}`, definition: branch });
    }
    if (items.length === 0 && parsed.positional.length > 1) {
      parsed.positional.slice(1).forEach((b, idx) =>
        items.push({ term: `↳ ${isEn ? 'Branch' : 'Ramo'} ${idx + 1}`, definition: b })
      );
    }
    return {
      kind: 'glossary',
      title: `${isEn ? 'Cladogram' : 'Cladograma'}: ${root}`,
      items: items.length > 0 ? items : [{ term: root, definition: isEn ? 'Root taxon' : 'Táxon basal' }],
    };
  }

  if (name === 'wikiquote' || name === 'wikisource' || name === 'wikcionario' || name === 'wiktionary') {
    const target =
      pickNamed(parsed, ['1', 'título', 'titulo', 'title']) ||
      parsed.positional[0] ||
      'Página';
    const projectMap: Record<string, { label: string; descPt: string; descEn: string }> = {
      wikiquote: {
        label: 'Wikiquote',
        descPt: `Citações verificadas e frases atribuídas relacionadas a "${target}".`,
        descEn: `Verified quotations related to "${target}" on Wikiquote.`,
      },
      wikisource: {
        label: 'Wikisource',
        descPt: `Textos integrais e documentos originais relacionados a "${target}".`,
        descEn: `Original full-text documents related to "${target}" on Wikisource.`,
      },
      wikcionario: {
        label: isEn ? 'Wiktionary' : 'Wikcionário',
        descPt: `Definições lexicais, etimologia e flexões para "${target}".`,
        descEn: `Dictionary definitions and etymology for "${target}".`,
      },
      wiktionary: {
        label: isEn ? 'Wiktionary' : 'Wikcionário',
        descPt: `Definições lexicais, etimologia e flexões para "${target}".`,
        descEn: `Dictionary definitions and etymology for "${target}".`,
      },
    };
    const meta = projectMap[name]!;
    return {
      kind: 'glossary',
      title: meta.label,
      items: [{ term: target, definition: isEn ? meta.descEn : meta.descPt }],
    };
  }

  if (name === 'musica' || name === 'music') {
    const symbolMap: Record<string, string> = {
      sustenido: '♯',
      sharp: '♯',
      '#': '♯',
      bemol: '♭',
      flat: '♭',
      bequadro: '♮',
      natural: '♮',
      'clave de sol': '𝄞',
      treble: '𝄞',
      'clave de fa': '𝄢',
      bass: '𝄢',
      'clave de do': '𝄡',
      alto: '𝄡',
    };
    const formatted = parsed.positional
      .map((part) => {
        const key = normalizeTemplateKey(part);
        return symbolMap[key] || part;
      })
      .join('');
    return {
      kind: 'inline-text',
      text: formatted || '♪',
      title: isEn ? 'Musical notation' : 'Notação musical',
    };
  }

  if (name === 'lccn') {
    const id = parsed.positional[0] || pickNamed(parsed, ['id']) || '00000000';
    return { kind: 'inline-code', text: `LCCN ${id}` };
  }

  if (name === 'pmid') {
    const id = parsed.positional[0] || pickNamed(parsed, ['id']) || '00000000';
    return { kind: 'inline-code', text: `PMID ${id}` };
  }

  if (
    name === 'citar software' ||
    name === 'cite software' ||
    name === 'citar album' ||
    name === 'cite album' ||
    name === 'citar patente' ||
    name === 'cite patent' ||
    name === 'citar tribunal' ||
    name === 'cite court' ||
    name === 'citar documento' ||
    name === 'cite document'
  ) {
    const title =
      pickNamed(parsed, ['título', 'titulo', 'title']) ||
      parsed.positional[0] ||
      (isEn ? 'Cited source' : 'Fonte citada');
    const url = pickNamed(parsed, ['url', 'link']);
    const author = pickNamed(parsed, ['autor', 'author', 'inventor', 'artista', 'artist', 'desenvolvedor', 'developer']);
    const publisher = pickNamed(parsed, ['tribunal', 'court', 'gravadora', 'acervo', 'archive', 'país', 'pais', 'country', 'publisher']);
    const date = pickNamed(parsed, ['data', 'date', 'ano', 'year']);
    const extra = [
      pickNamed(parsed, ['versão', 'versao', 'version']) ? `v.${pickNamed(parsed, ['versão', 'versao', 'version'])}` : '',
      pickNamed(parsed, ['número', 'numero', 'number']),
      pickNamed(parsed, ['processo', 'docket']),
    ]
      .filter(Boolean)
      .join(' · ');
    return {
      kind: 'citation',
      title,
      url,
      author,
      publisher,
      date,
      extra: extra || undefined,
    };
  }

  if (name === 'tema mais amplo' || name === 'broader') {
    const target = parsed.positional[0] || 'Tema principal';
    return {
      kind: 'hatnote',
      variant: 'note',
      targets: [target],
      text: isEn
        ? `For broader coverage of this topic, see [[${target}]].`
        : `Para uma cobertura mais ampla deste tema, veja [[${target}]].`,
    };
  }

  if (name === 'redireciona varios' || name === 'redirect several') {
    const args = parsed.positional.filter(Boolean);
    const target = args.length >= 2 ? args[args.length - 1]! : 'Desambiguação';
    const terms = args.length >= 2 ? args.slice(0, -1).map((t) => `"${t}"`).join(', ') : '"Termo"';
    return {
      kind: 'hatnote',
      variant: 'note',
      targets: [target],
      text: isEn
        ? `${terms} redirect here. For other uses, see [[${target}]].`
        : `${terms} redirecionam para este artigo. Para outros significados, veja [[${target}]].`,
    };
  }

  if (name === 'autorreferencia' || name === 'selfref') {
    const text = parsed.positional[0] || pickNamed(parsed, ['texto', 'text']) || '';
    return {
      kind: 'hatnote',
      variant: 'note',
      targets: [],
      text: text || (isEn ? 'Project guidance note.' : 'Nota editorial interna do projeto.'),
    };
  }

  if (name === 'ver secao' || name === 'see section') {
    const target = parsed.positional[0] || 'Artigo#Seção';
    return {
      kind: 'hatnote',
      variant: 'note',
      targets: [target],
      text: isEn
        ? `See section [[${target}]] for further details.`
        : `Veja a seção [[${target}]] para mais detalhes.`,
    };
  }

  if (name === 'sem fontes confiaveis' || name === 'unreliable sources') {
    const date = pickNamed(parsed, ['data', 'date']);
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Unreliable sources' : 'Fontes não confiáveis',
      title: isEn
        ? 'Some citations in this article may rely on unreliable sources'
        : 'Este artigo pode depender de fontes não confiáveis ou sem revisão editorial',
      body: [
        isEn
          ? 'Replace personal blogs, forums, and unverified portals with peer-reviewed or reputable journalistic sources.'
          : 'Substitua blogs pessoais, fóruns ou portais opinativos por publicações acadêmicas ou jornalísticas fiáveis.',
        date ? `(${date})` : '',
      ]
        .filter(Boolean)
        .join(' '),
    };
  }

  if (name === 'citacoes em excesso' || name === 'over quotation') {
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Over-quotation' : 'Citações em excesso',
      title: isEn
        ? 'This article contains too many or overly long verbatim quotations'
        : 'Este artigo contém citações literais em excesso',
      body: isEn
        ? 'Summarize quoted passages in neutral encyclopedic prose while keeping citations.'
        : 'Parafraseie trechos longos em prosa enciclopédica objetiva mantendo as referências.',
    };
  }

  if (name === 'secao vazia' || name === 'empty section') {
    const sec = pickNamed(parsed, ['seção', 'secao', 'section']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Empty section' : 'Seção vazia',
      title: isEn
        ? 'This section is empty and needs content'
        : 'Esta seção está vazia e aguarda conteúdo',
      body: sec
        ? isEn
          ? `Section "${sec}" can be expanded with verified prose and reliable citations.`
          : `A seção "${sec}" pode ser ampliada com texto estruturado e fontes verificáveis.`
        : isEn
          ? 'You can help by adding sourced information to this section.'
          : 'Você pode ajudar expandindo esta seção com informações referenciadas.',
    };
  }

  if (name === 'sem infocaixa' || name === 'missing infobox') {
    const type = pickNamed(parsed, ['tipo', 'type']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Infobox needed' : 'Sem infocaixa',
      title: isEn
        ? 'This article needs an appropriate infobox'
        : 'Este artigo beneficiar-se-ia de uma infocaixa informativa',
      body: type
        ? `${isEn ? 'Suggested' : 'Sugestão'}: ${type}.`
        : isEn
          ? 'Add a structured summary infobox at the top of the article.'
          : 'Insira uma caixa informativa estruturada com os dados principais do verbete.',
    };
  }

  if (name === 'pesquisa inedita' || name === 'original research') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Original research' : 'Pesquisa inédita',
      title: isEn
        ? 'This article may contain original research or unpublished claims'
        : 'Este artigo pode conter pesquisa inédita ou conclusões não publicadas',
      body:
        reason ||
        (isEn
          ? 'Encyclopedias summarize established knowledge documented in reliable secondary sources.'
          : 'Artigos enciclopédicos devem refletir exclusivamente conteúdo já publicado em fontes fiáveis.'),
    };
  }

  if (name === 'sintese inedita' || name === 'synthesis') {
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Synthesis' : 'Síntese inédita',
      title: isEn
        ? 'This article may improperly combine sources to advance a new conclusion'
        : 'Este artigo combina fontes separadas para sugerir síntese não publicada',
      body: isEn
        ? 'Ensure every analytical connection is explicitly stated by a cited reliable source.'
        : 'Cada relação causal ou interpretativa deve estar explicitamente documentada nas fontes citadas.',
    };
  }

  if (name === 'aviso de conteudo' || name === 'content warning') {
    const topic = pickNamed(parsed, ['tema', 'topic']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Editorial note' : 'Nota editorial',
      title: isEn
        ? 'Article covers sensitive historical or clinical material'
        : 'Este verbete aborda temas sensíveis de natureza histórica ou clínica',
      body:
        topic ||
        (isEn
          ? 'Presented objectively for educational and documentary reference.'
          : 'Conteúdo apresentado de maneira objetiva para fins documentais e enciclopédicos.'),
    };
  }

  if (name === 'sobrenome' || name === 'surname') {
    const surname = pickNamed(parsed, ['nome', 'name']) || parsed.positional[0] || '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Surname index' : 'Sobrenome',
      title: isEn
        ? `List of people with the surname ${surname}`.trim()
        : `Lista de pessoas com o sobrenome ${surname}`.trim(),
      body: isEn
        ? 'This name index lists articles about notable individuals sharing the same surname.'
        : 'Esta página agrupa verbetes sobre personalidades que compartilham o mesmo sobrenome.',
    };
  }

  if (name === 'prenome' || name === 'given name') {
    const given = pickNamed(parsed, ['nome', 'name']) || parsed.positional[0] || '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Given name' : 'Prenome',
      title: isEn
        ? `List of people with the given name ${given}`.trim()
        : `Lista de pessoas com o prenome ${given}`.trim(),
      body: isEn
        ? 'This name index lists notable individuals sharing this given name.'
        : 'Esta página lista personalidades conhecidas pelo mesmo nome próprio.',
    };
  }

  if (name === 'abreviatura' || name === 'acronym' || name === 'sigla') {
    const code = pickNamed(parsed, ['sigla', 'code']) || parsed.positional[0] || '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Acronym' : 'Sigla / Abreviatura',
      title: isEn
        ? `Disambiguation for acronym or abbreviation ${code}`.trim()
        : `Desambiguação para a sigla ou abreviatura ${code}`.trim(),
      body: isEn
        ? 'Select the intended article corresponding to the abbreviated term above.'
        : 'Escolha abaixo o verbete correspondente ao significado pretendido da sigla.',
    };
  }

  if (name === 'introducao curta' || name === 'lead too short') {
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Lead section' : 'Introdução curta',
      title: isEn
        ? 'This article’s lead section may be too short to summarize key points'
        : 'A introdução deste artigo está curta demais para resumir o conteúdo',
      body: isEn
        ? 'Expand the opening paragraphs into a concise overview of the entire article.'
        : 'Amplie os parágrafos iniciais resumindo definição, contexto e principais tópicos do artigo.',
    };
  }

  if (name === 'er duplicata' || name === 'db duplicate') {
    const code = pickNamed(parsed, ['código', 'codigo', 'code']) || 'ER-G6';
    const target = pickNamed(parsed, ['alvo', 'target']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: code,
      title: isEn
        ? 'Speedy deletion: Duplicate page or housekeeping cleanup'
        : 'Eliminação rápida: página duplicada ou manutenção técnica',
      body: target
        ? `${isEn ? 'Superseded by' : 'Substituída por'}: ${target}.`
        : isEn
          ? 'Redundant duplicate slated for administrative cleanup.'
          : 'Página redundante ou duplicada destinada à limpeza administrativa.',
    };
  }

  if (name === 'er embuste' || name === 'db hoax') {
    const code = pickNamed(parsed, ['código', 'codigo', 'code']) || 'ER-G3';
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: code,
      title: isEn
        ? 'Speedy deletion: Blatant hoax or fabricated article'
        : 'Eliminação rápida: embuste ou informação fabricada',
      body: isEn
        ? 'Articles created as deliberate hoaxes without factual basis qualify for immediate deletion.'
        : 'Páginas criadas com dados inventados ou embustes deliberados são eliminadas imediatamente.',
    };
  }

  if (name === 'er ataque' || name === 'db attack') {
    const code = pickNamed(parsed, ['código', 'codigo', 'code']) || 'ER-G10';
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: code,
      title: isEn
        ? 'Speedy deletion: Attack page — immediate administrative removal'
        : 'Eliminação rápida: página de ataque ou difamação',
      body: isEn
        ? 'Pages created solely to attack, disparage, or threaten individuals are deleted immediately.'
        : 'Páginas criadas exclusivamente para atacar, difamar ou expor terceiros sofrem remoção imediata.',
    };
  }

  if (name === 'er idioma' || name === 'db foreign') {
    const code = pickNamed(parsed, ['código', 'codigo', 'code']) || 'ER-A2';
    const lang = pickNamed(parsed, ['idioma', 'language']);
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: code,
      title: isEn
        ? 'Speedy deletion: Untranslated foreign-language article'
        : 'Eliminação rápida: conteúdo integral em idioma estrangeiro',
      body: lang
        ? `${isEn ? 'Language' : 'Idioma detectado'}: ${lang}.`
        : isEn
          ? 'Pages copied verbatim in another language without translation qualify for speedy deletion.'
          : 'Páginas copiadas integralmente em outro idioma sem tradução estão sujeitas à eliminação.',
    };
  }

  if (name === 'er subpagina' || name === 'db subpage') {
    const code = pickNamed(parsed, ['código', 'codigo', 'code']) || 'ER-G8';
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: code,
      title: isEn
        ? 'Speedy deletion: Orphaned subpage or talk page'
        : 'Eliminação rápida: subpágina ou discussão órfã',
      body: isEn
        ? 'Dependent subpage or talk page whose parent page no longer exists.'
        : 'Subpágina técnica ou discussão dependente cuja página principal foi eliminada.',
    };
  }

  if (name === 'fusao encerrada' || name === 'merge done') {
    const outcome = pickNamed(parsed, ['resultado', 'result']) || (isEn ? 'Merged' : 'Fundido');
    const target = pickNamed(parsed, ['alvo', 'target']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Merge closed' : 'Fusão encerrada',
      title: isEn
        ? 'Merge proposal resolved and archived'
        : 'Proposta de fusão encerrada administrativamente',
      body: [
        `${isEn ? 'Outcome' : 'Resultado'}: ${outcome}`,
        target ? `${isEn ? 'Target' : 'Destino'}: ${target}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'mover para rascunho' || name === 'move to draft') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Draftify' : 'Mover para rascunho',
      title: isEn
        ? 'Page recommended for transfer to draft space'
        : 'Artigo indicado para transferência ao espaço de rascunho',
      body:
        reason ||
        (isEn
          ? 'Develop the article with independent sources in draft space before mainspace publication.'
          : 'Desenvolva o verbete com fontes independentes em rascunho antes de publicar no domínio principal.'),
    };
  }

  if (name === 'redirecionamento protegido' || name === 'protected redirect') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Protected redirect' : 'Redirecionamento protegido',
      title: isEn
        ? 'This redirect is protected by administrators'
        : 'Este redirecionamento encontra-se protegido administrativamente',
      body:
        reason ||
        (isEn
          ? 'High-visibility redirect locked to preserve links and edit history.'
          : 'Redirecionamento consolidado protegido contra alterações indevidas ou vandalismo.'),
    };
  }

  if (name === 'discussao restrita' || name === 'talk page restriction') {
    const rule = pickNamed(parsed, ['regra', 'rule']);
    const reason = pickNamed(parsed, ['motivo', 'reason']);
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Restricted talk' : 'Discussão restrita',
      title: isEn
        ? 'Administrative editing restrictions apply to this discussion'
        : 'Restrições administrativas aplicam-se a esta página de discussão',
      body: [
        rule ? `${isEn ? 'Rule' : 'Regra'}: ${rule}` : '',
        reason || '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'aviso autobiografia' || name === 'uw autobiography') {
    const article = pickNamed(parsed, ['artigo', 'article']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Autobiography' : 'Aviso autobiografia',
      title: isEn
        ? 'Guidance on writing autobiographies or articles about yourself'
        : 'Orientação contra criação de autobiografias e autopromoção',
      body: article
        ? isEn
          ? `Article: ${article}. Subjects with a direct conflict of interest should propose edits on the talk page.`
          : `Artigo: ${article}. Pessoas ou entidades diretamente ligadas ao tema devem propor alterações na discussão.`
        : isEn
          ? 'Creating an article about yourself violates conflict-of-interest guidelines.'
          : 'Evite criar ou editar verbetes sobre si mesmo ou entidades às quais esteja vinculado.',
    };
  }

  if (name === 'aviso links externos' || name === 'uw links') {
    const article = pickNamed(parsed, ['artigo', 'article']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'External links' : 'Links externos',
      title: isEn
        ? 'Warning regarding inappropriate external links'
        : 'Advertência sobre inserção indevida de ligações externas',
      body: article
        ? isEn
          ? `Article: ${article}. External links must strictly follow encyclopedic relevance criteria.`
          : `Artigo: ${article}. Ligações externas devem atender estritamente aos critérios enciclopédicos.`
        : isEn
          ? 'Do not add promotional, affiliate, or repetitive external links to articles.'
          : 'Não insira links comerciais, promocionais ou irrelevantes no corpo ou rodapé dos artigos.',
    };
  }

  if (name === 'aviso traducao automatica' || name === 'uw machinetranslation') {
    const article = pickNamed(parsed, ['artigo', 'article']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Machine translation' : 'Tradução automática',
      title: isEn
        ? 'Please do not publish unedited machine translations'
        : 'Aviso contra publicação de traduções automáticas sem revisão',
      body: article
        ? isEn
          ? `Article: ${article}. Thoroughly proofread grammar, terminology, and citations before publishing.`
          : `Artigo: ${article}. Revise integralmente a concordância, terminologia e referências antes de publicar.`
        : isEn
          ? 'Raw machine translations are subject to cleanup tagging or deletion.'
          : 'Textos gerados por tradução automática sem revisão humana estão sujeitos à eliminação.',
    };
  }

  if (name === 'aviso branqueamento' || name === 'uw blank') {
    const article = pickNamed(parsed, ['artigo', 'article']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Blanking warning' : 'Branqueamento',
      title: isEn
        ? 'Warning against unexplained removal of encyclopedic content'
        : 'Advertência contra remoção injustificada de conteúdo',
      body: article
        ? isEn
          ? `Article: ${article}. Explain substantial deletions in the edit summary or on the talk page.`
          : `Artigo: ${article}. Justifique remoções extensas no resumo de edição ou debata na discussão.`
        : isEn
          ? 'Repeated blanking of valid sourced content is treated as disruptive editing.'
          : 'O branqueamento recorrente de conteúdo referenciado caracteriza edição disruptiva.',
    };
  }

  if (name === 'aviso licenca' || name === 'uw upload') {
    const file = pickNamed(parsed, ['arquivo', 'file']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Media licensing' : 'Licença de mídia',
      title: isEn
        ? 'Uploaded media missing copyright license or attribution'
        : 'Notificação sobre ausência de licença livre ou autoria de mídia',
      body: file
        ? isEn
          ? `File: ${file}. Provide verifiable author attribution and a compatible free license.`
          : `Arquivo: ${file}. Informe autoria, fonte original e licença livre compatível.`
        : isEn
          ? 'Media files without verified copyright status are removed.'
          : 'Arquivos sem comprovação de domínio público ou licença livre serão removidos.',
    };
  }

  if (name === 'aviso criacao' || name === 'uw create') {
    const article = pickNamed(parsed, ['artigo', 'article']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Page creation' : 'Criação de página',
      title: isEn
        ? 'Guidance on creating new encyclopedic articles'
        : 'Orientação sobre criação de novos verbetes',
      body: article
        ? isEn
          ? `Article: ${article}. Ensure new articles meet notability criteria and include reliable secondary sources.`
          : `Artigo: ${article}. Certifique-se de comprovar relevância enciclopédica com fontes secundárias independentes.`
        : isEn
          ? 'Review notability and sourcing guidelines before creating new pages.'
          : 'Verifique os critérios de notoriedade e fontes fiáveis antes de criar novas páginas.',
    };
  }

  if (name === 'bloqueio por nome' || name === 'username block') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Username block' : 'Bloqueio por nome',
      title: isEn
        ? 'Account blocked due to username policy violation'
        : 'Conta bloqueada preventivamente por nome de usuário inadequado',
      body:
        reason ||
        (isEn
          ? 'You are welcome to create a new personal account with a policy-compliant username.'
          : 'Você pode registrar imediatamente uma nova conta pessoal com nome adequado às regras.'),
    };
  }

  if (name === 'bloqueio escolar' || name === 'schoolblock') {
    const inst = pickNamed(parsed, ['instituição', 'instituicao', 'institution']);
    const duration = pickNamed(parsed, ['duração', 'duracao', 'duration']);
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Shared IP block' : 'Bloqueio escolar',
      title: isEn
        ? 'Anonymous editing restricted on shared institutional IP'
        : 'Edições anônimas suspensas em rede escolar ou institucional compartilhada',
      body: [
        inst ? `${isEn ? 'Network' : 'Rede'}: ${inst}` : '',
        duration ? `${isEn ? 'Duration' : 'Duração'}: ${duration}` : '',
        isEn
          ? 'Registered editors in good standing may continue editing normally.'
          : 'Contas registradas em situação regular podem continuar editando normalmente.',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'conta verificada' || name === 'verified account') {
    const entity = pickNamed(parsed, ['entidade', 'entity']) || parsed.positional[0];
    const date = pickNamed(parsed, ['data', 'date']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Verified account' : 'Conta verificada',
      title: isEn
        ? 'Identity of official institutional account confirmed'
        : 'Identidade de conta institucional formalmente confirmada',
      body: [
        entity ? `${isEn ? 'Entity' : 'Entidade'}: ${entity}` : '',
        date ? `${isEn ? 'Verified' : 'Verificação'}: ${date}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'bloqueio de criacao' || name === 'create block') {
    const duration = pickNamed(parsed, ['duração', 'duracao', 'duration']);
    const reason = pickNamed(parsed, ['motivo', 'reason']);
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Account creation blocked' : 'Bloqueio de criação',
      title: isEn
        ? 'New account registration disabled from this address'
        : 'Criação de novas contas temporariamente bloqueada',
      body: [
        duration ? `${isEn ? 'Duration' : 'Duração'}: ${duration}` : '',
        reason || '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'isencao de bloqueio de ip' || name === 'ipbe') {
    const user = pickNamed(parsed, ['usuário', 'usuario', 'user']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'info',
      badge: 'IPBE',
      title: isEn
        ? 'IP Block Exemption granted by administrators'
        : 'Isenção de bloqueio de IP concedida administrativamente',
      body: user
        ? `${isEn ? 'Account' : 'Conta'}: ${user}.`
        : isEn
          ? 'Authorized to edit through otherwise restricted proxy or shared IP ranges.'
          : 'Autorizado a editar a partir de faixas ou redes com bloqueio preventivo.',
    };
  }

  if (name === 'administrador de interface' || name === 'interface administrator') {
    const user = pickNamed(parsed, ['usuário', 'usuario', 'user']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Interface Admin' : 'Admin. de Interface',
      title: isEn
        ? 'User holds technical Interface Administrator permissions'
        : 'Identificação de Administrador de Interface (CSS/JS)',
      body: user
        ? `${isEn ? 'Account' : 'Conta'}: ${user}.`
        : isEn
          ? 'Authorized to maintain global CSS, JavaScript, and system interface definitions.'
          : 'Habilitado para manutenção segura de folhas de estilo, scripts e mensagens do sistema.',
    };
  }

  if (name === 'ombudsman' || name === 'comissao de ouvidoria') {
    const channel = pickNamed(parsed, ['canal', 'channel']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'info',
      badge: 'Ombudsman',
      title: isEn
        ? 'Independent Ombudsman Commission — Privacy & CheckUser oversight'
        : 'Comissão de Ouvidoria — Auditoria de privacidade e CheckUser',
      body:
        channel ||
        (isEn
          ? 'Independent body reviewing alleged violations of nonpublic data access policies.'
          : 'Canal independente para apuração de irregularidades envolvendo sigilo e dados privados.'),
    };
  }

  if (name === 'protecao permanente' || name === 'pp permanent') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Indefinite protection' : 'Proteção permanente',
      title: isEn
        ? 'This page is indefinitely protected from editing'
        : 'Esta página possui proteção administrativa permanente',
      body:
        reason ||
        (isEn
          ? 'Protected permanently as a foundational policy, main interface, or high-visibility resource.'
          : 'Página estrutural protegida por tempo indeterminado; alterações exigem consenso prévio.'),
    };
  }

  if (name === 'consenso comunitario' || name === 'rfc closed') {
    const date = pickNamed(parsed, ['data', 'date']);
    const outcome = pickNamed(parsed, ['resultado', 'outcome']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'RFC Closed' : 'Consenso comunitário',
      title: isEn
        ? 'Community Request for Comment (RFC) formally closed'
        : 'Consulta pública comunitária encerrada com consenso registrado',
      body: [
        date ? `${isEn ? 'Date' : 'Data'}: ${date}` : '',
        outcome ? `${isEn ? 'Outcome' : 'Resultado'}: ${outcome}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'bot arquivamento' || name === 'archiver bot') {
    const bot = pickNamed(parsed, ['bot']) || 'ArquivoBot';
    const age = pickNamed(parsed, ['prazo', 'age']);
    const target = pickNamed(parsed, ['alvo', 'target']);
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Auto-archive' : 'Arquivamento automático',
      title: isEn
        ? `Automated talk-page archiving configured (${bot})`
        : `Arquivamento automático de tópicos configurado (${bot})`,
      body: [
        age ? `${isEn ? 'After' : 'Prazo'}: ${age}` : '',
        target ? `${isEn ? 'Archive' : 'Destino'}: ${target}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'bot links' || name === 'dead link bot') {
    const bot = pickNamed(parsed, ['bot']) || 'LinkBot';
    const checked = pickNamed(parsed, ['verificados', 'checked']);
    const date = pickNamed(parsed, ['data', 'date']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Link audit' : 'Auditoria de links',
      title: isEn
        ? `External links verified automatically by ${bot}`
        : `Ligações externas auditadas automaticamente por ${bot}`,
      body: [
        checked || '',
        date ? `${isEn ? 'Date' : 'Data'}: ${date}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  // --- Wave 7: Sister projects, editorial boxes, notices, hatnotes, citations, admin & bots ---
  if (
    name === 'wikibooks' ||
    name === 'wikilivros' ||
    name === 'wikiversity' ||
    name === 'wikiversidade' ||
    name === 'wikivoyage' ||
    name === 'wikinews' ||
    name === 'wikinoticias' ||
    name === 'wikispecies'
  ) {
    const target =
      pickNamed(parsed, ['1', 'título', 'titulo', 'title']) ||
      parsed.positional[0] ||
      'Página';
    const metaByProject: Record<
      string,
      { label: string; descPt: string; descEn: string }
    > = {
      wikibooks: {
        label: isEn ? 'Wikibooks' : 'Wikilivros',
        descPt: `Manuais didáticos e obras abertas sobre "${target}" no Wikilivros.`,
        descEn: `Open textbooks and manuals covering "${target}" on Wikibooks.`,
      },
      wikilivros: {
        label: isEn ? 'Wikibooks' : 'Wikilivros',
        descPt: `Manuais didáticos e obras abertas sobre "${target}" no Wikilivros.`,
        descEn: `Open textbooks and manuals covering "${target}" on Wikibooks.`,
      },
      wikiversity: {
        label: isEn ? 'Wikiversity' : 'Wikiversidade',
        descPt: `Cursos abertos e materiais de pesquisa sobre "${target}" na Wikiversidade.`,
        descEn: `Open courses and academic resources covering "${target}" on Wikiversity.`,
      },
      wikiversidade: {
        label: isEn ? 'Wikiversity' : 'Wikiversidade',
        descPt: `Cursos abertos e materiais de pesquisa sobre "${target}" na Wikiversidade.`,
        descEn: `Open courses and academic resources covering "${target}" on Wikiversity.`,
      },
      wikivoyage: {
        label: 'Wikivoyage',
        descPt: `Roteiros turísticos e informações práticas de viagem para "${target}".`,
        descEn: `Free travel guide and destination tips for "${target}" on Wikivoyage.`,
      },
      wikinews: {
        label: isEn ? 'Wikinews' : 'Wikinotícias',
        descPt: `Coberturas jornalísticas relacionadas a "${target}" no Wikinotícias.`,
        descEn: `Independent open-news reports on "${target}" at Wikinews.`,
      },
      wikinoticias: {
        label: isEn ? 'Wikinews' : 'Wikinotícias',
        descPt: `Coberturas jornalísticas relacionadas a "${target}" no Wikinotícias.`,
        descEn: `Independent open-news reports on "${target}" at Wikinews.`,
      },
      wikispecies: {
        label: 'Wikispecies',
        descPt: `Registro taxonômico e nomenclatura científica para "${target}" no Wikispecies.`,
        descEn: `Taxonomic classification and nomenclature for "${target}" on Wikispecies.`,
      },
    };
    const info = metaByProject[name]!;
    return {
      kind: 'glossary',
      title: info.label,
      items: [{ term: target, definition: isEn ? info.descEn : info.descPt }],
    };
  }

  if (name === 'progresso' || name === 'progress bar') {
    const totalNum = Number(pickNamed(parsed, ['total']) || parsed.positional[0] || 100);
    const currentNum = Number(
      pickNamed(parsed, ['atual', 'current', 'concluído', 'concluido']) ||
        parsed.positional[1] ||
        0
    );
    const label =
      pickNamed(parsed, ['rótulo', 'rotulo', 'label', 'título', 'titulo', 'title']) ||
      (isEn ? 'Progress' : 'Progresso');
    const safeTotal = Number.isFinite(totalNum) && totalNum > 0 ? totalNum : 100;
    const safeCurrent = Number.isFinite(currentNum)
      ? Math.max(0, Math.min(safeTotal, currentNum))
      : 0;
    const pct = Math.round((safeCurrent / safeTotal) * 100);
    return {
      kind: 'glossary',
      title: label,
      items: [
        {
          term: `${pct}%`,
          definition: `${safeCurrent} / ${safeTotal} (${pct}% ${
            isEn ? 'completed' : 'concluído'
          })`,
        },
      ],
    };
  }

  if (name === 'populacao historica' || name === 'historical populations') {
    const title =
      pickNamed(parsed, ['título', 'titulo', 'title']) ||
      (isEn ? 'Historical populations' : 'Evolução populacional');
    const items = parsed.orderedNamed
      .filter(({ key }) => !['título', 'titulo', 'title'].includes(key.toLowerCase()))
      .map(({ key, value }) => ({ term: key, definition: value }));
    return {
      kind: 'glossary',
      title,
      items:
        items.length > 0
          ? items
          : [{ term: '—', definition: isEn ? 'No census data provided' : 'Sem dados censitários' }],
    };
  }

  if (name === 'transclusao de secao' || name === 'excerpt') {
    const article = pickNamed(parsed, ['artigo', 'article']) || parsed.positional[0] || 'Artigo';
    const section = pickNamed(parsed, ['seção', 'secao', 'section']) || parsed.positional[1];
    return {
      kind: 'hatnote',
      variant: 'main',
      targets: [article],
      text: section
        ? isEn
          ? `Excerpt from section "${section}" of`
          : `Trecho transcluído da seção "${section}" de`
        : isEn
          ? 'Excerpt transcluded from'
          : 'Conteúdo resumido de',
    };
  }

  if (name === 'bandeira' || name === 'flag') {
    const country = parsed.positional[0] || pickNamed(parsed, ['país', 'pais', 'country']) || 'País';
    const code = parsed.positional[1] || pickNamed(parsed, ['código', 'codigo', 'code']);
    return {
      kind: 'inline-text',
      text: code ? `${country} (${code.toUpperCase()})` : country,
      title: isEn ? 'Country or territory' : 'País ou território',
    };
  }

  if (name === 'sem data?' || name === 'undated') {
    return {
      kind: 'inline-tag',
      label: isEn ? 'when?' : 'sem data?',
      title: isEn
        ? 'Statement lacks a specific date or time reference'
        : 'Afirmação ou estatística sem referência temporal precisa',
    };
  }

  if (name === 'et al.' || name === 'et al') {
    return {
      kind: 'inline-text',
      text: 'et al.',
      title: isEn ? 'and others (co-authors)' : 'e outros (coautores)',
    };
  }

  if (name === 'atualizar apos' || name === 'update after') {
    const date = pickNamed(parsed, ['data', 'date']) || parsed.positional[0] || '';
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[1] || '';
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Scheduled update' : 'Atualização programada',
      title: date
        ? isEn
          ? `Verify and update this content after ${date}`
          : `Verificar e atualizar estes dados após ${date}`
        : isEn
          ? 'Time-sensitive data requires periodic verification'
          : 'Dados sujeitos a atualização periódica programada',
      body:
        reason ||
        (isEn
          ? 'Check official releases and update figures once new data becomes available.'
          : 'Consulte as publicações oficiais assim que o novo período de referência for divulgado.'),
    };
  }

  if (name === 'fontes independentes' || name === 'third party') {
    const date = pickNamed(parsed, ['data', 'date']);
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Third-party sources' : 'Fontes independentes',
      title: isEn
        ? 'This article relies too heavily on sources affiliated with the subject'
        : 'Este artigo baseia-se em fontes ligadas ao próprio tema',
      body: [
        isEn
          ? 'Please add independent, secondary journalistic or academic publications.'
          : 'Inclua publicações jornalísticas ou acadêmicas independentes do biografado ou instituição.',
        date ? `(${date})` : '',
      ]
        .filter(Boolean)
        .join(' '),
    };
  }

  if (name === 'promocional' || name === 'advert') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Promotional' : 'Tom promocional',
      title: isEn
        ? 'This article reads like an advertisement or press release'
        : 'Este artigo apresenta redação com caráter promocional ou publicitário',
      body:
        reason ||
        (isEn
          ? 'Rewrite using neutral encyclopedic prose supported by independent sources.'
          : 'Reescreva com linguagem neutra e factual sustentada por fontes externas fiáveis.'),
    };
  }

  if (name === 'secao desatualizada' || name === 'update section') {
    const date = pickNamed(parsed, ['data', 'date']);
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Outdated section' : 'Seção desatualizada',
      title: isEn
        ? 'This section needs to be updated with recent information'
        : 'Esta seção necessita de atualização com fatos mais recentes',
      body: [
        isEn
          ? 'Please update figures, dates, and events in this section with verifiable sources.'
          : 'Atualize os dados, datas e acontecimentos desta seção citando fontes verificáveis.',
        date ? `(${date})` : '',
      ]
        .filter(Boolean)
        .join(' '),
    };
  }

  if (name === 'secao parcial' || name === 'pov section') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'POV section' : 'Seção parcial',
      title: isEn
        ? 'The neutrality of this section is disputed'
        : 'A imparcialidade desta seção é contestada',
      body:
        reason ||
        (isEn
          ? 'Ensure proportional representation of significant documented viewpoints.'
          : 'Apresente de forma equilibrada os principais pontos de vista respaldados por fontes.'),
    };
  }

  if (name === 'verificar credibilidade' || name === 'credibility') {
    return {
      kind: 'inline-tag',
      label: isEn ? 'reliable source?' : 'verificar credibilidade',
      title: isEn
        ? 'Verify whether this reference meets reliability standards'
        : 'Verificar se a fonte citada possui revisão editorial e confiabilidade',
    };
  }

  if (name === 'revisao por especialista' || name === 'expert needed') {
    const field = pickNamed(parsed, ['área', 'area', 'field']) || parsed.positional[0];
    const reason = pickNamed(parsed, ['motivo', 'reason']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Expert review' : 'Revisão especializada',
      title: field
        ? isEn
          ? `This article needs attention from an expert in ${field}`
          : `Este verbete requer revisão técnica em ${field}`
        : isEn
          ? 'This article requires technical subject-matter review'
          : 'Este artigo necessita de revisão técnica especializada',
      body:
        reason ||
        (isEn
          ? 'Please verify specialized terminology, formulas, and technical accuracy.'
          : 'Verifique a precisão conceitual, terminologia técnica e notações da área.'),
    };
  }

  if (name === 'desambiguacao geografica' || name === 'geo dis') {
    const place = pickNamed(parsed, ['nome', 'name']) || parsed.positional[0] || '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Place index' : 'Desambiguação geográfica',
      title: isEn
        ? `Places and landmarks known as ${place}`.trim()
        : `Localidades e acidentes geográficos denominados ${place}`.trim(),
      body: isEn
        ? 'Select the intended geographical article listed below.'
        : 'Selecione abaixo o artigo correspondente ao topônimo procurado.',
    };
  }

  if (name === 'desambiguacao de homonimos' || name === 'hndis') {
    const person = pickNamed(parsed, ['nome', 'name']) || parsed.positional[0] || '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Personal name index' : 'Homônimos',
      title: isEn
        ? `Notable individuals sharing the name ${person}`.trim()
        : `Personalidades conhecidas pelo nome ${person}`.trim(),
      body: isEn
        ? 'Choose the intended biography from the entries listed on this page.'
        : 'Escolha abaixo a biografia correspondente à pessoa procurada.',
    };
  }

  if (
    name === 'citar preprint' ||
    name === 'cite preprint' ||
    name === 'citar publicacao' ||
    name === 'cite web post'
  ) {
    const title =
      pickNamed(parsed, ['título', 'titulo', 'title']) ||
      parsed.positional[0] ||
      (isEn ? 'Cited publication' : 'Publicação citada');
    const url = pickNamed(parsed, ['url', 'link']);
    const author = pickNamed(parsed, ['autor', 'author']);
    const publisher = pickNamed(parsed, ['repositório', 'repositorio', 'repository', 'plataforma', 'platform', 'publicado', 'publisher']);
    const date = pickNamed(parsed, ['data', 'date', 'ano', 'year']);
    const ident = pickNamed(parsed, ['identificador', 'id']);
    return {
      kind: 'citation',
      title,
      url,
      author,
      publisher,
      date,
      extra: ident ? `ID: ${ident}` : undefined,
    };
  }

  if (name === 'er direitos autorais' || name === 'db copyvio') {
    const code = pickNamed(parsed, ['código', 'codigo', 'code']) || 'ER-G12';
    const source = pickNamed(parsed, ['fonte', 'source']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: code,
      title: isEn
        ? 'Speedy deletion: Unambiguous copyright violation'
        : 'Eliminação rápida: violação inequívoca de direitos autorais',
      body: source
        ? `${isEn ? 'Original source' : 'Fonte original identificada'}: ${source}`
        : isEn
          ? 'Text copied from copyrighted external publications is deleted immediately.'
          : 'Conteúdo reproduzido sem licença livre compatível está sujeito à eliminação imediata.',
    };
  }

  if (name === 'er sem uso' || name === 'db unused') {
    const code = pickNamed(parsed, ['código', 'codigo', 'code']) || 'ER-F5';
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: code,
      title: isEn
        ? 'Speedy deletion: Unused file or obsolete template'
        : 'Eliminação rápida: arquivo ou predefinição sem uso',
      body:
        reason ||
        (isEn
          ? 'Superseded or unreferenced resource queued for administrative cleanup.'
          : 'Recurso substituído ou sem utilização em páginas ativas destinado à limpeza.'),
    };
  }

  if (name === 'aviso spam externo' || name === 'uw spam3') {
    const article = pickNamed(parsed, ['artigo', 'article']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Spam warning' : 'Aviso de spam externo',
      title: isEn
        ? 'Final warning against persistent promotional link insertion'
        : 'Advertência formal contra inserção persistente de spam externo',
      body: article
        ? isEn
          ? `Article: ${article}. Further promotional links may result in account blocking.`
          : `Artigo: ${article}. Novas inserções promocionais poderão resultar em bloqueio.`
        : isEn
          ? 'Do not repeatedly re-insert promotional or commercial external links.'
          : 'Abstenha-se de reinserir ligações comerciais ou promocionais nos verbetes.',
    };
  }

  if (name === 'aviso arquivo orfao' || name === 'orphaned file') {
    const file = pickNamed(parsed, ['arquivo', 'file']) || parsed.positional[0];
    const grace = pickNamed(parsed, ['prazo', 'grace']) || '7 dias';
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Orphaned media' : 'Arquivo órfão',
      title: isEn
        ? 'Unused media file flagged for review'
        : 'Arquivo de mídia não utilizado em nenhum artigo',
      body: [
        file ? `${isEn ? 'File' : 'Arquivo'}: ${file}` : '',
        `${isEn ? 'Grace period' : 'Prazo'}: ${grace}`,
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'predefinicao de alto risco' || name === 'high risk') {
    const uses = pickNamed(parsed, ['uso', 'uses']) || parsed.positional[0];
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'High-risk template' : 'Alto risco',
      title: isEn
        ? 'High-visibility template — test changes thoroughly before saving'
        : 'Predefinição de alto impacto — valide alterações antes de publicar',
      body:
        uses ||
        (isEn
          ? 'Transcluded across many pages; syntax errors can disrupt multiple articles.'
          : 'Transcluída em grande número de verbetes; evite alterações sem validação prévia.'),
    };
  }

  if (name === 'pedido a burocratas' || name === "bureaucrats' noticeboard" || name === 'bureaucrats noticeboard') {
    const reqType = pickNamed(parsed, ['tipo', 'type']) || parsed.positional[0];
    const reason = pickNamed(parsed, ['motivo', 'reason']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Bureaucrat request' : 'Pedido a burocratas',
      title: isEn
        ? 'Formal administrative request submitted to bureaucrats'
        : 'Solicitação formal encaminhada ao corpo de burocratas',
      body: [
        reqType ? `${isEn ? 'Request' : 'Tipo'}: ${reqType}` : '',
        reason || '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'renomeacao concluida' || name === 'renamed') {
    const oldName = pickNamed(parsed, ['anterior', 'old']) || parsed.positional[0] || '';
    const newName = pickNamed(parsed, ['novo', 'new']) || parsed.positional[1] || '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Account renamed' : 'Renomeação concluída',
      title: isEn
        ? 'User account rename completed administratively'
        : 'Renomeação de conta concluída com histórico preservado',
      body: [
        oldName ? `${isEn ? 'Previous' : 'Anterior'}: ${oldName}` : '',
        newName ? `${isEn ? 'Current' : 'Atual'}: ${newName}` : '',
      ]
        .filter(Boolean)
        .join(' → '),
    };
  }

  if (name === 'bot estatisticas' || name === 'bot statistics') {
    const bot = pickNamed(parsed, ['bot']) || 'StatsBot';
    const metric = pickNamed(parsed, ['métrica', 'metrica', 'metric']);
    const updated = pickNamed(parsed, ['atualizado', 'updated']);
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Bot statistics' : 'Estatísticas por bot',
      title: isEn
        ? `Automated statistical table maintained by ${bot}`
        : `Painel estatístico mantido automaticamente por ${bot}`,
      body: [
        metric || '',
        updated ? `${isEn ? 'Updated' : 'Atualizado'}: ${updated}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'bot categorizacao' || name === 'bot categorization') {
    const bot = pickNamed(parsed, ['bot']) || 'CatBot';
    const category = pickNamed(parsed, ['categoria', 'category']);
    const criteria = pickNamed(parsed, ['critério', 'criterio', 'criteria']);
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Bot categorization' : 'Categorização por bot',
      title: isEn
        ? `Category maintenance executed automatically by ${bot}`
        : `Organização de categorias executada por ${bot}`,
      body: [category || '', criteria || ''].filter(Boolean).join(' · '),
    };
  }

  if (name === 'bot ortografia' || name === 'bot spellcheck') {
    const bot = pickNamed(parsed, ['bot']) || 'OrtoBot';
    const fixes = pickNamed(parsed, ['correções', 'correcoes', 'fixes']);
    const date = pickNamed(parsed, ['data', 'date']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Bot copyedit' : 'Revisão ortográfica (Bot)',
      title: isEn
        ? `Automated typographic and spelling cleanup by ${bot}`
        : `Padronização ortográfica e tipográfica assistida por ${bot}`,
      body: [
        fixes || '',
        date ? `${isEn ? 'Date' : 'Data'}: ${date}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  // === Novas pré-definições administrativas ===

  if (name === 'revisao por pares' || name === 'peer review') {
    const status = pickNamed(parsed, ['status', 'estado']) || (isEn ? 'In review' : 'Em análise');
    const reviewer = pickNamed(parsed, ['revisor', 'reviewer']);
    const notes = pickNamed(parsed, ['notas', 'notes']) || parsed.positional[0] || '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Peer review' : 'Revisão por pares',
      title: `${isEn ? 'Editorial peer review' : 'Revisão por pares'}: ${status}`,
      body: [
        reviewer ? `${isEn ? 'Reviewer' : 'Revisor'}: ${reviewer}` : '',
        notes,
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (
    name === 'candidato a destaque' ||
    name === 'featured article candidate' ||
    name === 'fac'
  ) {
    const nomination =
      pickNamed(parsed, ['candidatura', 'nomination']) ||
      (isEn ? 'Featured Article' : 'Artigo Destacado');
    const deadline = pickNamed(parsed, ['prazo', 'deadline']);
    const status = pickNamed(parsed, ['status', 'estado']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'FAC' : 'Candidato a destaque',
      title: isEn
        ? `This page is a candidate for ${nomination}`
        : `Este verbete é candidato a ${nomination}`,
      body: [
        status ? `${isEn ? 'Status' : 'Situação'}: ${status}` : '',
        deadline ? `${isEn ? 'Window' : 'Prazo'}: ${deadline}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'arquivo de eliminacao' || name === 'old afd') {
    const result =
      pickNamed(parsed, ['resultado', 'result']) ||
      parsed.positional[0] ||
      (isEn ? 'Kept' : 'Mantido');
    const date = pickNamed(parsed, ['data', 'date']) || parsed.positional[1] || '';
    const link = pickNamed(parsed, ['processo', 'link']);
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Archived deletion' : 'Arquivo de eliminação',
      title: isEn
        ? `Previous deletion discussion outcome: ${result}`
        : `Resultado da discussão de eliminação anterior: ${result}`,
      body: [
        date ? `${isEn ? 'Date' : 'Data'}: ${date}` : '',
        link ? `${isEn ? 'Record' : 'Processo'}: ${link}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'aviso bloqueio' || name === 'uw block') {
    const duration =
      pickNamed(parsed, ['duração', 'duracao', 'duration']) ||
      parsed.positional[0] ||
      (isEn ? 'Temporary' : 'Temporário');
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[1] || '';
    const admin = pickNamed(parsed, ['administrador', 'admin']);
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Block notice' : 'Aviso de bloqueio',
      title: isEn
        ? `Editing privileges restricted (${duration})`
        : `Privilégios de edição suspensos (${duration})`,
      body: [
        reason ? `${isEn ? 'Reason' : 'Motivo'}: ${reason}` : '',
        admin ? `${isEn ? 'Issued by' : 'Aplicado por'}: ${admin}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'divisao realizada' || name === 'split from') {
    const source = pickNamed(parsed, ['origem', 'source']) || parsed.positional[0] || '';
    const date = pickNamed(parsed, ['data', 'date']) || parsed.positional[1] || '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Split history' : 'Divisão realizada',
      title: isEn
        ? 'Content in this article was split from another page'
        : 'Conteúdo deste verbete foi desmembrado de outra página',
      body: [
        source ? `${isEn ? 'Source page' : 'Página de origem'}: ${source}` : '',
        date ? `${isEn ? 'Date' : 'Data'}: ${date}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'aviso plagio' || name === 'copypaste' || name === 'uw copyvio') {
    const page = pickNamed(parsed, ['página', 'pagina', 'page']) || parsed.positional[0] || '';
    const source = pickNamed(parsed, ['fonte', 'source']) || parsed.positional[1] || '';
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Copyright warning' : 'Aviso de plágio',
      title: isEn
        ? 'Do not copy copyrighted text from external sources'
        : 'Não copie texto protegido por direitos autorais de fontes externas',
      body: [
        page ? `${isEn ? 'Page' : 'Página'}: ${page}` : '',
        source ? `${isEn ? 'Detected source' : 'Fonte identificada'}: ${source}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'aviso sem fontes' || name === 'uw unsourced') {
    const page = pickNamed(parsed, ['página', 'pagina', 'page']) || parsed.positional[0] || '';
    const guidance =
      pickNamed(parsed, ['orientação', 'orientacao', 'guidance']) ||
      (isEn
        ? 'Please cite reliable, published sources when creating or expanding articles.'
        : 'Cite fontes fiáveis e publicadas ao criar ou ampliar verbetes.');
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Citation reminder' : 'Aviso sobre fontes',
      title: isEn
        ? `Missing references${page ? ` on ${page}` : ''}`
        : `Ausência de fontes verificáveis${page ? ` em ${page}` : ''}`,
      body: guidance,
    };
  }

  if (name === 'dominio publico' || name === 'public domain' || name === 'pd') {
    const reason =
      pickNamed(parsed, ['motivo', 'reason']) ||
      parsed.positional[0] ||
      (isEn
        ? 'Copyright restrictions have expired or do not apply.'
        : 'Direitos patrimoniais expirados ou inaplicáveis.');
    const jurisdiction = pickNamed(parsed, ['jurisdição', 'jurisdicao', 'jurisdiction']);
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Public domain' : 'Domínio público',
      title: isEn
        ? 'This material is in the public domain'
        : 'Este conteúdo encontra-se em domínio público',
      body: [
        reason,
        jurisdiction ? `${isEn ? 'Jurisdiction' : 'Jurisdição'}: ${jurisdiction}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'licenca cc' || name === 'cc by sa') {
    const license = pickNamed(parsed, ['licença', 'licenca', 'license']) || 'CC BY-SA 4.0';
    const author = pickNamed(parsed, ['autor', 'author']);
    const year = pickNamed(parsed, ['ano', 'year']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: license,
      title: isEn
        ? `Licensed under Creative Commons (${license})`
        : `Disponibilizado sob licença Creative Commons (${license})`,
      body: [
        author ? `${isEn ? 'Attribution' : 'Atribuição'}: ${author}` : '',
        year ? `${isEn ? 'Year' : 'Ano'}: ${year}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'documentacao' || name === 'documentation') {
    const tplName = pickNamed(parsed, ['predefinição', 'predefinicao', 'template']) || '';
    const usage =
      pickNamed(parsed, ['uso', 'usage']) ||
      parsed.positional[0] ||
      (isEn
        ? 'Template parameters and usage examples are documented below.'
        : 'Os parâmetros suportados e exemplos de uso estão descritos abaixo.');
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Template docs' : 'Documentação',
      title: isEn
        ? `Template documentation${tplName ? `: ${tplName}` : ''}`
        : `Documentação da predefinição${tplName ? `: ${tplName}` : ''}`,
      body: usage,
    };
  }

  if (name === 'pagina de testes' || name === 'sandbox') {
    const scope =
      pickNamed(parsed, ['escopo', 'scope']) ||
      parsed.positional[0] ||
      (isEn
        ? 'Workspace for experimenting with wiki markup and templates.'
        : 'Espaço seguro para experimentar formatação wiki e predefinições.');
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Sandbox' : 'Página de testes',
      title: isEn ? 'Sandbox testing environment' : 'Ambiente de testes e ensaios',
      body: scope,
    };
  }

  if (name === 'er pagina de usuario' || name === 'db u1') {
    const reason =
      pickNamed(parsed, ['motivo', 'reason']) ||
      parsed.positional[0] ||
      (isEn ? 'User request (CSD U1)' : 'Pedido do próprio titular (critério U1)');
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'CSD U1' : 'ER · U1',
      title: isEn
        ? 'Speedy deletion requested for user page'
        : 'Eliminação rápida solicitada para página de usuário',
      body: reason,
    };
  }

  if (name === 'er sem contexto' || name === 'db a1') {
    const note =
      pickNamed(parsed, ['observação', 'observacao', 'note']) ||
      parsed.positional[0] ||
      (isEn
        ? 'Insufficient context to identify the subject (CSD A1).'
        : 'Conteúdo insuficiente para contextualizar o tema do verbete (critério A1).');
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'CSD A1' : 'ER · A1',
      title: isEn
        ? 'Candidate for speedy deletion: lack of context'
        : 'Proposta de eliminação rápida: artigo sem contexto',
      body: note,
    };
  }

  if (name === 'er sem importancia' || name === 'db a7') {
    const subject = pickNamed(parsed, ['assunto', 'subject']);
    const note =
      pickNamed(parsed, ['observação', 'observacao', 'note']) ||
      parsed.positional[0] ||
      (isEn
        ? 'No credible assertion of encyclopedic importance or significance (CSD A7).'
        : 'Sem indicação verificável de relevância enciclopédica (critério A7).');
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'CSD A7' : 'ER · A7',
      title: isEn
        ? 'Candidate for speedy deletion: no indication of significance'
        : 'Proposta de eliminação rápida: ausência de relevância enciclopédica',
      body: [subject ? `${isEn ? 'Subject' : 'Assunto'}: ${subject}` : '', note]
        .filter(Boolean)
        .join(' · '),
    };
  }

  // === Novas pré-definições não administrativas ===

  if (name === 'fonte unica' || name === 'one source') {
    const date = pickNamed(parsed, ['data', 'date']) || parsed.positional[0] || '';
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Single source' : 'Fonte única',
      title: isEn
        ? 'This article relies largely or entirely on a single source'
        : 'Este artigo baseia-se quase exclusivamente em uma única fonte',
      body: [
        isEn
          ? 'Please help improve this article by introducing citations to additional independent sources.'
          : 'Ajude a melhorar o verbete acrescentando referências a fontes secundárias independentes.',
        date ? `(${date})` : '',
      ]
        .filter(Boolean)
        .join(' '),
    };
  }

  if (name === 'faltam coordenadas' || name === 'coord missing') {
    const region = pickNamed(parsed, ['região', 'regiao', 'region']) || parsed.positional[0] || '';
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Coordinates missing' : 'Faltam coordenadas',
      title: isEn
        ? 'Geographic coordinates are missing for this location'
        : 'Faltam coordenadas geográficas para esta localidade',
      body: region
        ? `${isEn ? 'Region' : 'Região'}: ${region}`
        : isEn
          ? 'Add latitude and longitude using {{Coord}}.'
          : 'Insira latitude e longitude utilizando {{Coord}}.',
    };
  }

  if (name === 'secao em construcao' || name === 'under construction section') {
    const topic = pickNamed(parsed, ['assunto', 'topic']) || parsed.positional[0] || '';
    const editor = pickNamed(parsed, ['editor']);
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Section expansion' : 'Seção em construção',
      title: isEn
        ? 'This section is currently under active construction'
        : 'Esta seção encontra-se em ampliação ativa',
      body: [
        topic ? `${isEn ? 'Focus' : 'Escopo'}: ${topic}` : '',
        editor ? `${isEn ? 'Editor' : 'Responsável'}: ${editor}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'aviso juridico' || name === 'legal disclaimer') {
    const topic = pickNamed(parsed, ['tema', 'topic']) || parsed.positional[0] || '';
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Legal notice' : 'Aviso jurídico',
      title: isEn
        ? 'Encyclopedic legal information is not formal legal advice'
        : 'O conteúdo jurídico tem fins exclusivamente informativos',
      body: [
        topic,
        isEn
          ? 'Consult a qualified legal professional for specific legal counsel.'
          : 'Este texto não substitui orientação jurídica profissional.',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'verificar dados' || name === 'verify data') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0] || '';
    const date = pickNamed(parsed, ['data', 'date']);
    const details = [reason, date].filter(Boolean).join(' · ');
    return {
      kind: 'inline-tag',
      label: isEn ? 'verify data' : 'verificar dados',
      title: details || (isEn ? 'Statistical or factual claim needs confirmation' : 'Dado numérico necessita confirmação por fonte'),
    };
  }

  if (name === 'neologismo' || name === 'neologism') {
    const term = pickNamed(parsed, ['termo', 'term']) || parsed.positional[0] || '';
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Neologism' : 'Neologismo',
      title: isEn
        ? `This article may document a recent neologism${term ? `: ${term}` : ''}`
        : `Este verbete pode tratar de um neologismo recente${term ? `: ${term}` : ''}`,
      body: isEn
        ? 'Ensure usage and definition are supported by reliable secondary sources rather than original coinage.'
        : 'Certifique-se de que o uso do termo esteja documentado em fontes secundárias independentes.',
    };
  }

  if (name === 'porcentagem' || name === 'percentage') {
    const part = Number(parsed.positional[0]);
    const total = Number(parsed.positional[1]);
    const rawDecimals = Number(parsed.positional[2] ?? 1);
    const decimals = Number.isFinite(rawDecimals)
      ? Math.min(4, Math.max(0, Math.round(rawDecimals)))
      : 1;
    if (!Number.isFinite(part) || !Number.isFinite(total) || total <= 0) {
      return {
        kind: 'inline-text',
        text: '—%',
        title: isEn ? 'Invalid percentage inputs' : 'Valores inválidos para porcentagem',
      };
    }
    const pct = ((part / total) * 100).toFixed(decimals);
    const formatted = isEn ? `${pct}%` : `${pct.replace('.', ',')}%`;
    return {
      kind: 'inline-text',
      text: formatted,
      title: `${part} / ${total}`,
    };
  }

  if (name === 'moeda' || name === 'currency') {
    const amountRaw = pickNamed(parsed, ['valor', 'amount']) || parsed.positional[0] || '0';
    const codeRaw = (
      pickNamed(parsed, ['código', 'codigo', 'code', 'moeda', 'currency']) ||
      parsed.positional[1] ||
      'BRL'
    ).toUpperCase();
    const numeric = Number(String(amountRaw).replace(',', '.'));
    const formattedAmount = Number.isFinite(numeric)
      ? numeric.toLocaleString(isEn ? 'en-US' : 'pt-BR', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : amountRaw;
    const prefixMap: Record<string, string> = {
      BRL: 'R$',
      USD: 'US$',
      EUR: '€',
      GBP: '£',
      JPY: '¥',
      AOA: 'Kz',
      MZN: 'MT',
    };
    const symbol = prefixMap[codeRaw] || codeRaw;
    return {
      kind: 'inline-text',
      text: `${symbol} ${formattedAmount}`,
      title: codeRaw,
    };
  }

  if (name === 'teorema' || name === 'theorem') {
    const title =
      pickNamed(parsed, ['título', 'titulo', 'title']) ||
      parsed.positional[0] ||
      (isEn ? 'Theorem' : 'Teorema');
    const statement =
      pickNamed(parsed, ['enunciado', 'statement']) || parsed.positional[1] || '';
    const proof = pickNamed(parsed, ['demonstração', 'demonstracao', 'proof']) || '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Theorem' : 'Teorema',
      title,
      body: [
        statement,
        proof ? `${isEn ? 'Note' : 'Demonstração'}: ${proof}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'etimologia' || name === 'etymology') {
    const term =
      pickNamed(parsed, ['termo', 'term']) ||
      parsed.positional[0] ||
      (isEn ? 'Term' : 'Vocábulo');
    const origin = pickNamed(parsed, ['origem', 'origin']) || parsed.positional[1] || '';
    const meaning =
      pickNamed(parsed, ['significado', 'meaning']) || parsed.positional[2] || '';
    return {
      kind: 'glossary',
      title: isEn ? 'Etymology' : 'Etimologia',
      items: [
        {
          term,
          definition: [origin, meaning].filter(Boolean).join(' — '),
        },
      ],
    };
  }

  if (name === 'poema' || name === 'poem') {
    const rawVerses =
      pickNamed(parsed, ['versos', 'lines', 'texto', 'text']) ||
      parsed.positional[0] ||
      '';
    const verses = rawVerses.replace(/\s*\/\s*/g, '\n');
    const author = pickNamed(parsed, ['autor', 'author']) || parsed.positional[1] || '';
    const work = pickNamed(parsed, ['obra', 'work', 'fonte', 'source']) || parsed.positional[2] || '';
    return {
      kind: 'quote',
      text: verses,
      author: author || undefined,
      source: work || undefined,
    };
  }

  if (name === 'periodo' || name === 'time span') {
    const startRaw = pickNamed(parsed, ['início', 'inicio', 'start']) || parsed.positional[0] || '';
    const endRaw = pickNamed(parsed, ['fim', 'end']) || parsed.positional[1] || '';
    const startYear = Number(startRaw);
    const endYear = Number(endRaw);
    const validYears =
      Number.isFinite(startYear) && Number.isFinite(endYear) && endYear >= startYear;
    const durationText = validYears
      ? ` (${endYear - startYear} ${isEn ? 'years' : 'anos'})`
      : '';
    return {
      kind: 'inline-text',
      text: `${startRaw}${endRaw ? `–${endRaw}` : ''}${durationText}`,
    };
  }

  if (name === 'secao principal' || name === 'section link') {
    const article = pickNamed(parsed, ['artigo', 'article']) || parsed.positional[0] || '';
    const section = pickNamed(parsed, ['seção', 'secao', 'section']) || parsed.positional[1] || '';
    const target = section ? `${article} § ${section}` : article;
    return {
      kind: 'hatnote',
      variant: 'main',
      targets: target ? [target] : [],
    };
  }

  if (
    name === 'erro tipografico' ||
    name === 'variante ortografica' ||
    name === 'redirect typo'
  ) {
    const typo = pickNamed(parsed, ['forma incorreta', 'typo']) || parsed.positional[0] || '';
    const correct = pickNamed(parsed, ['forma correta', 'target']) || parsed.positional[1] || '';
    const text = isEn
      ? `Redirected from spelling variant "${typo || 'variant'}"${correct ? ` to ${correct}` : ''}.`
      : `Redirecionamento a partir de grafia alternativa ou erro tipográfico "${typo || 'variante'}"${correct ? ` para ${correct}` : ''}.`;
    return {
      kind: 'hatnote',
      variant: 'redirect',
      targets: correct ? [correct] : [],
      text,
    };
  }

  if (name === 'citar norma' || name === 'cite standard') {
    const org = pickNamed(parsed, ['organização', 'organizacao', 'organization', 'org']);
    const code = pickNamed(parsed, ['código', 'codigo', 'code', 'id']);
    const title =
      pickNamed(parsed, ['título', 'titulo', 'title']) ||
      code ||
      (isEn ? 'Technical standard' : 'Norma técnica');
    const year = pickNamed(parsed, ['ano', 'year', 'data', 'date']);
    const url = pickNamed(parsed, ['url']);
    return {
      kind: 'citation',
      title: code && title !== code ? `${code}: ${title}` : title,
      publisher: org || undefined,
      date: year || undefined,
      url: url || undefined,
      extra: isEn ? 'Technical standard' : 'Norma técnica',
    };
  }

  if (name === 'citar dicionario' || name === 'cite dictionary') {
    const entry = pickNamed(parsed, ['verbete', 'entry', 'título', 'titulo', 'title']);
    const dictionary = pickNamed(parsed, ['dicionário', 'dicionario', 'dictionary']);
    const publisher = pickNamed(parsed, ['editora', 'publisher']);
    const year = pickNamed(parsed, ['ano', 'year', 'data', 'date']);
    const url = pickNamed(parsed, ['url']);
    const fullTitle =
      entry && dictionary
        ? `"${entry}" — ${dictionary}`
        : entry || dictionary || (isEn ? 'Dictionary entry' : 'Verbete de dicionário');
    return {
      kind: 'citation',
      title: fullTitle,
      publisher: publisher || undefined,
      date: year || undefined,
      url: url || undefined,
      extra: isEn ? 'Dictionary' : 'Dicionário',
    };
  }

  if (name === 'citar banco de dados' || name === 'cite database') {
    const title =
      pickNamed(parsed, ['título', 'titulo', 'title']) ||
      (isEn ? 'Database record' : 'Registro em banco de dados');
    const publisher = pickNamed(parsed, ['publicador', 'publisher']);
    const recordId = pickNamed(parsed, ['id', 'código', 'codigo']);
    const date = pickNamed(parsed, ['data', 'date', 'ano', 'year']);
    const url = pickNamed(parsed, ['url']);
    return {
      kind: 'citation',
      title,
      publisher: publisher || undefined,
      date: date || undefined,
      url: url || undefined,
      extra: recordId ? `ID: ${recordId}` : undefined,
    };
  }

  if (name === 'bot referencias' || name === 'bot refs') {
    const bot = pickNamed(parsed, ['bot']) || 'RefFillBot';
    const filled = pickNamed(parsed, ['preenchidas', 'filled']);
    const date = pickNamed(parsed, ['data', 'date']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Reference bot' : 'Bot de referências',
      title: isEn
        ? `Automated citation formatting executed by ${bot}`
        : `Complementação automática de referências executada por ${bot}`,
      body: [
        filled || '',
        date ? `${isEn ? 'Date' : 'Data'}: ${date}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'bot desambiguacao' || name === 'bot dab') {
    const bot = pickNamed(parsed, ['bot']) || 'DabBot';
    const links = pickNamed(parsed, ['ligações', 'ligacoes', 'links']);
    const target = pickNamed(parsed, ['alvo', 'target']);
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Disambiguation bot' : 'Bot de desambiguação',
      title: isEn
        ? `Disambiguation link audit handled by ${bot}`
        : `Verificação de ligações para desambiguação por ${bot}`,
      body: [
        links || '',
        target ? `${isEn ? 'Target' : 'Alvo'}: ${target}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  // === Novas pré-definições administrativas (governança, moderação e transwiki) ===

  if (name === 'aviso teste' || name === 'uw test1') {
    const page = pickNamed(parsed, ['página', 'pagina', 'page']) || parsed.positional[0] || '';
    const guidance =
      pickNamed(parsed, ['orientação', 'orientacao', 'guidance']) ||
      (isEn
        ? 'Your test edit worked, and has now been reverted or removed. Please use the Sandbox for further experiments.'
        : 'Sua edição de teste funcionou e foi revertida. Utilize a Página de testes para novas experiências.');
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Test edit notice' : 'Aviso de teste',
      title: isEn
        ? `Experimental edit note${page ? ` on ${page}` : ''}`
        : `Orientação sobre edição experimental${page ? ` em ${page}` : ''}`,
      body: guidance,
    };
  }

  if (name === 'pagina protegida por criacao' || name === 'salt') {
    const reason =
      pickNamed(parsed, ['motivo', 'reason']) ||
      parsed.positional[0] ||
      (isEn
        ? 'Repeated recreation of previously deleted material.'
        : 'Recriação recorrente após eliminação consensual.');
    const admin = pickNamed(parsed, ['administrador', 'admin']);
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Create-protected' : 'Criação protegida',
      title: isEn
        ? 'This title is protected against recreation (salted)'
        : 'Este título está protegido contra criação pela administração',
      body: [reason, admin ? `${isEn ? 'Admin' : 'Administrador'}: ${admin}` : '']
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'er repetido' || name === 'db g4') {
    const processRef = pickNamed(parsed, ['processo', 'process']) || parsed.positional[0] || '';
    const note =
      pickNamed(parsed, ['observação', 'observacao', 'note']) ||
      parsed.positional[1] ||
      (isEn
        ? 'Substantially identical recreation of content deleted via prior community consensus (CSD G4).'
        : 'Recriação substancialmente idêntica de conteúdo já eliminado por consenso anterior (critério G4).');
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'CSD G4' : 'ER · G4',
      title: isEn
        ? 'Speedy deletion requested: repost of deleted content'
        : 'Eliminação rápida: recriação de conteúdo já eliminado',
      body: [processRef ? `${isEn ? 'Discussion' : 'Processo'}: ${processRef}` : '', note]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'er conteudo nao enciclopedico' || name === 'db g1') {
    const note =
      pickNamed(parsed, ['observação', 'observacao', 'note']) ||
      parsed.positional[0] ||
      (isEn
        ? 'Text lacks coherent encyclopedic meaning or constitutes patent nonsense (CSD G1).'
        : 'Texto sem coerência semântica ou inteiramente alheio a formato enciclopédico (critério G1).');
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'CSD G1' : 'ER · G1',
      title: isEn
        ? 'Speedy deletion requested: patent nonsense'
        : 'Eliminação rápida: texto sem sentido lógico',
      body: note,
    };
  }

  if (name === 'er pagina vazia' || name === 'db a3') {
    const note =
      pickNamed(parsed, ['observação', 'observacao', 'note']) ||
      parsed.positional[0] ||
      (isEn
        ? 'Article contains no body text beyond headings, links, or categories (CSD A3).'
        : 'Verbete sem corpo textual informativo além de título ou categorias (critério A3).');
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'CSD A3' : 'ER · A3',
      title: isEn
        ? 'Speedy deletion requested: no content'
        : 'Eliminação rápida: página vazia',
      body: note,
    };
  }

  if (name === 'er mudanca de dominio' || name === 'db g8') {
    const target = pickNamed(parsed, ['alvo', 'target']) || parsed.positional[0] || '';
    const note =
      pickNamed(parsed, ['observação', 'observacao', 'note']) ||
      parsed.positional[1] ||
      (isEn
        ? 'Dependent subpage or talk page whose parent page no longer exists (CSD G8).'
        : 'Página auxiliar ou discussão dependente de uma página principal inexistente (critério G8).');
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'CSD G8' : 'ER · G8',
      title: isEn
        ? 'Speedy deletion requested: orphaned dependent page'
        : 'Eliminação rápida: dependência técnica inexistente',
      body: [target ? `${isEn ? 'Target' : 'Alvo'}: ${target}` : '', note]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (
    name === 'mover para wikcionario' ||
    name === 'move to wiktionary' ||
    name === 'mover para wikilivros' ||
    name === 'move to wikibooks' ||
    name === 'mover para wikinoticias' ||
    name === 'move to wikinews' ||
    name === 'mover para wikiquote' ||
    name === 'move to wikiquote' ||
    name === 'mover para wikisource' ||
    name === 'move to wikisource'
  ) {
    const projectMap: Array<[string, string, string]> = [
      ['wikcionario', 'Wikcionário', 'Wiktionary'],
      ['wiktionary', 'Wikcionário', 'Wiktionary'],
      ['wikilivros', 'Wikilivros', 'Wikibooks'],
      ['wikibooks', 'Wikilivros', 'Wikibooks'],
      ['wikinoticias', 'Wikinotícias', 'Wikinews'],
      ['wikinews', 'Wikinotícias', 'Wikinews'],
      ['wikiquote', 'Wikiquote', 'Wikiquote'],
      ['wikisource', 'Wikisource', 'Wikisource'],
    ];
    const match = projectMap.find(([k]) => name.includes(k));
    const dest = match ? (isEn ? match[2] : match[1]) : 'Sister Project';
    const subject =
      pickNamed(parsed, ['termo', 'term', 'título', 'titulo', 'title', 'obra', 'work']) ||
      parsed.positional[0] ||
      '';
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[1] || '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? `Transwiki · ${dest}` : `Mover · ${dest}`,
      title: isEn
        ? `Proposed for transfer to ${dest}`
        : `Proposta de transferência para o ${dest}`,
      body: [subject, reason].filter(Boolean).join(' · '),
    };
  }

  if (name === 'renomeado' || name === 'user renamed') {
    const oldName = pickNamed(parsed, ['antigo', 'old']) || parsed.positional[0] || '';
    const newName = pickNamed(parsed, ['novo', 'new']) || parsed.positional[1] || '';
    const date = pickNamed(parsed, ['data', 'date']);
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Account renamed' : 'Conta renomeada',
      title: isEn
        ? `User account renamed${oldName && newName ? `: ${oldName} → ${newName}` : ''}`
        : `Conta de colaborador renomeada${oldName && newName ? `: ${oldName} → ${newName}` : ''}`,
      body: date ? `${isEn ? 'Effective date' : 'Data'}: ${date}` : '',
    };
  }

  if (name === 'usuario ausente' || name === 'wikibreak') {
    const ret = pickNamed(parsed, ['retorno', 'return']) || parsed.positional[0] || '';
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[1] || '';
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Wikibreak' : 'Ausente',
      title: isEn
        ? 'This contributor is temporarily on a wikibreak'
        : 'Este colaborador encontra-se temporariamente ausente',
      body: [
        ret ? `${isEn ? 'Expected return' : 'Previsão de retorno'}: ${ret}` : '',
        reason,
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'usuario ativo' || name === 'active user') {
    const area = pickNamed(parsed, ['área', 'area']) || parsed.positional[0] || '';
    const availability = pickNamed(parsed, ['disponibilidade', 'availability']) || parsed.positional[1] || '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Active editor' : 'Editor ativo',
      title: isEn
        ? 'Active community contributor'
        : 'Colaborador ativo na manutenção da wiki',
      body: [
        area ? `${isEn ? 'Focus' : 'Atuação'}: ${area}` : '',
        availability ? `${isEn ? 'Availability' : 'Disponibilidade'}: ${availability}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'bot autorizado' || name === 'bot flag') {
    const operator = pickNamed(parsed, ['operador', 'operator']) || parsed.positional[0] || '';
    const task = pickNamed(parsed, ['função', 'funcao', 'task']) || parsed.positional[1] || '';
    const approval = pickNamed(parsed, ['aprovação', 'aprovacao', 'approval']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Authorized bot' : 'Robô autorizado',
      title: isEn
        ? 'Official automated bot account with active bot flag'
        : 'Conta automatizada oficial com bandeira de robô aprovada',
      body: [
        operator ? `${isEn ? 'Operator' : 'Operador'}: ${operator}` : '',
        task,
        approval || '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'supressor' || name === 'oversighter') {
    const scope = pickNamed(parsed, ['escopo', 'scope']) || parsed.positional[0] || '';
    const contact = pickNamed(parsed, ['contato', 'contact']) || parsed.positional[1] || '';
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Oversight' : 'Supressor',
      title: isEn
        ? 'Authorized Oversight / revision suppression account'
        : 'Conta com privilégio de supressão (Oversight)',
      body: [scope, contact ? `${isEn ? 'Contact' : 'Contato'}: ${contact}` : '']
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'pendente de revisao' || name === 'pending review') {
    const rev = pickNamed(parsed, ['versão', 'versao', 'revision']) || parsed.positional[0] || '';
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[1] || '';
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Pending review' : 'Pendente de revisão',
      title: isEn
        ? `Edits awaiting editorial review${rev ? ` (${rev})` : ''}`
        : `Alterações aguardando revisão editorial${rev ? ` (${rev})` : ''}`,
      body: reason,
    };
  }

  if (name === 'bloqueio global' || name === 'global block') {
    const reason =
      pickNamed(parsed, ['motivo', 'reason']) ||
      parsed.positional[0] ||
      (isEn ? 'Cross-wiki policy violation' : 'Violação global entre projetos');
    const expiry = pickNamed(parsed, ['validade', 'expiry']) || parsed.positional[1] || '';
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Global lock' : 'Bloqueio global',
      title: isEn
        ? 'This account is globally locked across the wiki network'
        : 'Esta conta possui bloqueio global ativo em toda a rede',
      body: [reason, expiry ? `${isEn ? 'Expiry' : 'Duração'}: ${expiry}` : '']
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'lista de discussao' || name === 'discussion header') {
    const page = pickNamed(parsed, ['página', 'pagina', 'page']) || '';
    const rules =
      pickNamed(parsed, ['regras', 'rules']) ||
      parsed.positional[0] ||
      (isEn
        ? 'Discuss improvements constructively, sign comments with ~~~~, and presume good faith.'
        : 'Debata melhorias de forma construtiva, assine seus comentários com ~~~~ e presuma boa-fé.');
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Talk guidelines' : 'Página de discussão',
      title: isEn
        ? `Discussion page${page ? ` for ${page}` : ''}`
        : `Espaço de discussão${page ? ` — ${page}` : ''}`,
      body: rules,
    };
  }

  if (name === 'historico de fusao' || name === 'merged from') {
    const source = pickNamed(parsed, ['origem', 'source']) || parsed.positional[0] || '';
    const date = pickNamed(parsed, ['data', 'date']) || parsed.positional[1] || '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Merge history' : 'Histórico de fusão',
      title: isEn
        ? 'Material from another article was merged into this page'
        : 'Conteúdo de outro verbete foi fundido nesta página',
      body: [
        source ? `${isEn ? 'Merged from' : 'Origem'}: ${source}` : '',
        date ? `${isEn ? 'Date' : 'Data'}: ${date}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  // === Novas pré-definições não administrativas ===

  if (name === 'mapa necessario' || name === 'map requested') {
    const region = pickNamed(parsed, ['região', 'regiao', 'region']) || parsed.positional[0] || '';
    const subject = pickNamed(parsed, ['assunto', 'subject']) || parsed.positional[1] || '';
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Map requested' : 'Mapa necessário',
      title: isEn
        ? 'A cartographic or locator map is requested for this article'
        : 'Solicita-se um mapa cartográfico ou de localização para este verbete',
      body: [
        region ? `${isEn ? 'Region' : 'Região'}: ${region}` : '',
        subject,
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'diagrama necessario' || name === 'diagram requested') {
    const topic = pickNamed(parsed, ['tema', 'topic']) || parsed.positional[0] || '';
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Diagram requested' : 'Diagrama necessário',
      title: isEn
        ? 'An explanatory diagram or schematic would improve this article'
        : 'Um diagrama explicativo ajudaria a ilustrar este artigo',
      body: topic,
    };
  }

  if (name === 'audio necessario' || name === 'audio requested') {
    const kindLabel = pickNamed(parsed, ['tipo', 'type']) || parsed.positional[0] || '';
    const lang = pickNamed(parsed, ['idioma', 'language']) || parsed.positional[1] || '';
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Audio requested' : 'Áudio necessário',
      title: isEn
        ? 'Spoken audio or pronunciation recording requested'
        : 'Solicita-se gravação de áudio ou pronúncia',
      body: [kindLabel, lang ? `${isEn ? 'Language' : 'Idioma'}: ${lang}` : '']
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'tom jornalistico' || name === 'news release') {
    const date = pickNamed(parsed, ['data', 'date']) || parsed.positional[0] || '';
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Press-release tone' : 'Tom jornalístico',
      title: isEn
        ? 'This article reads like a press release or news announcement'
        : 'Este texto apresenta tom jornalístico ou de comunicado de imprensa',
      body: [
        isEn
          ? 'Please rewrite in neutral, retrospective encyclopedic prose.'
          : 'Reescreva em linguagem enciclopédica neutra, impessoal e atemporal.',
        date ? `(${date})` : '',
      ]
        .filter(Boolean)
        .join(' '),
    };
  }

  if (name === 'mais citacoes de secao' || name === 'more citations needed section') {
    const section = pickNamed(parsed, ['seção', 'secao', 'section']) || parsed.positional[0] || '';
    const date = pickNamed(parsed, ['data', 'date']) || '';
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Section citations' : 'Mais citações (seção)',
      title: isEn
        ? `${section || 'This section'} needs additional citations for verification`
        : `${section || 'Esta seção'} precisa de mais referências verificáveis`,
      body: date ? `(${date})` : '',
    };
  }

  if (name === 'secao sem fontes' || name === 'unreferenced section') {
    const date = pickNamed(parsed, ['data', 'date']) || parsed.positional[0] || '';
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Unsourced section' : 'Seção sem fontes',
      title: isEn
        ? 'This section does not cite any reliable sources'
        : 'Esta seção não apresenta nenhuma fonte bibliográfica',
      body: [
        isEn
          ? 'Unsourced material may be challenged and removed.'
          : 'Afirmações sem referências podem ser questionadas ou removidas.',
        date ? `(${date})` : '',
      ]
        .filter(Boolean)
        .join(' '),
    };
  }

  if (name === 'excesso de citacoes' || name === 'over cited') {
    const note =
      pickNamed(parsed, ['observação', 'observacao', 'note']) ||
      parsed.positional[0] ||
      (isEn
        ? 'Consider bundling or trimming redundant inline citations.'
        : 'Considere agrupar ou reduzir citações redundantes em sequência.');
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Over-cited' : 'Excesso de citações',
      title: isEn
        ? 'This page contains excessive stacked inline citations'
        : 'Este verbete possui acúmulo excessivo de notas em sequência',
      body: note,
    };
  }

  if (name === 'exemplo unico' || name === 'example farm') {
    const note =
      pickNamed(parsed, ['observação', 'observacao', 'note']) ||
      parsed.positional[0] ||
      (isEn
        ? 'Avoid indiscriminate examples; retain only representative cases supported by secondary sources.'
        : 'Evite listas extensas de exemplos triviais; priorize síntese analítica baseada em fontes.');
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Example clutter' : 'Excesso de exemplos',
      title: isEn
        ? 'This article may contain excessive or indiscriminate examples'
        : 'Esta página concentra exemplos em excesso ou pouco representativos',
      body: note,
    };
  }

  if (name === 'ver tambem secao' || name === 'see also section') {
    const article = pickNamed(parsed, ['artigo', 'article']) || parsed.positional[0] || '';
    const section = pickNamed(parsed, ['seção', 'secao', 'section']) || parsed.positional[1] || '';
    const target = section ? `${article} § ${section}` : article;
    return {
      kind: 'hatnote',
      variant: 'seealso',
      targets: target ? [target] : [],
    };
  }

  if (name === 'distinguir2' || name === 'distinguish2') {
    const text = parsed.positional.filter(Boolean).join(' ') || pickNamed(parsed, ['texto', 'text']) || '';
    return {
      kind: 'hatnote',
      variant: 'distinguish',
      targets: [],
      text: text
        ? isEn
          ? `Not to be confused with ${text}.`
          : `Não confundir com ${text}.`
        : undefined,
    };
  }

  if (name === 'redirecionamento de grafia' || name === 'r from alternative spelling') {
    const variant = pickNamed(parsed, ['variante']) || parsed.positional[0] || '';
    const standard = pickNamed(parsed, ['título padrão', 'titulo padrao', 'target']) || parsed.positional[1] || '';
    return {
      kind: 'hatnote',
      variant: 'redirect',
      targets: standard ? [standard] : [],
      text: isEn
        ? `Redirected from alternative spelling "${variant || 'variant'}"${standard ? ` to ${standard}` : ''}.`
        : `Redirecionamento da grafia alternativa "${variant || 'variante'}"${standard ? ` para ${standard}` : ''}.`,
    };
  }

  if (name === 'redirecionamento de sigla' || name === 'r from acronym') {
    const acronym = pickNamed(parsed, ['sigla']) || parsed.positional[0] || '';
    const full = pickNamed(parsed, ['nome por extenso', 'target']) || parsed.positional[1] || '';
    return {
      kind: 'hatnote',
      variant: 'redirect',
      targets: full ? [full] : [],
      text: isEn
        ? `Redirected from acronym ${acronym || 'abbreviation'}${full ? ` to ${full}` : ''}.`
        : `Redirecionamento da sigla ${acronym || 'abreviação'}${full ? ` para ${full}` : ''}.`,
    };
  }

  if (name === 'quadro de medalhas' || name === 'medals table') {
    const title =
      pickNamed(parsed, ['título', 'titulo', 'title']) ||
      (isEn ? 'Medal table' : 'Quadro de medalhas');
    const rows: Array<{ group: string; items: string }> = [];
    for (let i = 1; i <= 12; i++) {
      const country = pickNamed(parsed, [
        `${i}_país`,
        `${i}_pais`,
        `${i}_country`,
        `pais${i}`,
        `country${i}`,
      ]);
      if (!country) continue;
      const g = Number(pickNamed(parsed, [`${i}_ouro`, `${i}_gold`, `ouro${i}`, `gold${i}`]) || 0);
      const s = Number(pickNamed(parsed, [`${i}_prata`, `${i}_silver`, `prata${i}`, `silver${i}`]) || 0);
      const b = Number(pickNamed(parsed, [`${i}_bronze`, `bronze${i}`]) || 0);
      const total = (Number.isFinite(g) ? g : 0) + (Number.isFinite(s) ? s : 0) + (Number.isFinite(b) ? b : 0);
      rows.push({
        group: `${i}. ${country}`,
        items: isEn
          ? `Gold: ${g} · Silver: ${s} · Bronze: ${b} · Total: ${total}`
          : `Ouro: ${g} · Prata: ${s} · Bronze: ${b} · Total: ${total}`,
      });
    }
    return {
      kind: 'navbox',
      title,
      rows,
    };
  }

  if (name === 'classificacao etaria' || name === 'rating') {
    const system = parsed.positional[0] || pickNamed(parsed, ['sistema', 'system']) || '';
    const rating = parsed.positional[1] || pickNamed(parsed, ['faixa', 'rating']) || '';
    const label = [system, rating].filter(Boolean).join(': ') || (isEn ? 'Rated' : 'Classificação');
    return {
      kind: 'inline-tag',
      label,
      title: isEn ? 'Content age classification' : 'Classificação indicativa',
    };
  }

  if (name === 'nota de pronuncia' || name === 'respell') {
    const phonetic = pickNamed(parsed, ['fonética', 'fonetica', 'phonetic']) || parsed.positional[0] || '';
    const lang = pickNamed(parsed, ['idioma', 'lang']) || parsed.positional[1] || '';
    return {
      kind: 'inline-text',
      text: lang ? `[${lang}: ${phonetic}]` : `[${phonetic}]`,
      title: isEn ? 'Pronunciation guide' : 'Guia de pronúncia',
    };
  }

  if (name === 'linha do tempo vertical' || name === 'vertical timeline') {
    const title = pickNamed(parsed, ['título', 'titulo', 'title']) || (isEn ? 'Timeline' : 'Linha do tempo');
    const items: Array<{ date: string; title: string; description?: string }> = [];
    for (let i = 1; i <= 10; i++) {
      const date = pickNamed(parsed, [`${i}_ano`, `${i}_year`, `ano${i}`, `year${i}`]);
      const evt = pickNamed(parsed, [`${i}_evento`, `${i}_event`, `evento${i}`, `event${i}`]);
      if (date || evt) {
        items.push({
          date: date || String(i),
          title: evt || '',
        });
      }
    }
    return {
      kind: 'timeline',
      title,
      items,
    };
  }

  if (name === 'coordenadas em linha' || name === 'coord inline') {
    const lat = pickNamed(parsed, ['lat']) || parsed.positional[0] || '0';
    const lon = pickNamed(parsed, ['lon']) || parsed.positional[1] || '0';
    const label = pickNamed(parsed, ['rótulo', 'rotulo', 'label']) || parsed.positional[2] || '';
    return {
      kind: 'coord',
      lat,
      lon,
      label,
    };
  }

  if (name === 'citar arxiv' || name === 'cite arxiv') {
    const author = pickNamed(parsed, ['autor', 'author']);
    const title = pickNamed(parsed, ['título', 'titulo', 'title']) || 'arXiv preprint';
    const arxivId = pickNamed(parsed, ['arxiv', 'id', 'eprint']) || parsed.positional[0] || '';
    const year = pickNamed(parsed, ['ano', 'year', 'data', 'date']);
    const url = arxivId ? `https://arxiv.org/abs/${arxivId}` : pickNamed(parsed, ['url']);
    return {
      kind: 'citation',
      title,
      author: author || undefined,
      publisher: 'arXiv',
      date: year || undefined,
      url: url || undefined,
      extra: arxivId ? `arXiv:${arxivId}` : undefined,
    };
  }

  if (name === 'citar biorxiv' || name === 'cite biorxiv') {
    const author = pickNamed(parsed, ['autor', 'author']);
    const title = pickNamed(parsed, ['título', 'titulo', 'title']) || 'bioRxiv preprint';
    const bioId = pickNamed(parsed, ['biorxiv', 'id']) || parsed.positional[0] || '';
    const year = pickNamed(parsed, ['ano', 'year', 'data', 'date']);
    const url = bioId ? `https://www.biorxiv.org/content/10.1101/${bioId}` : pickNamed(parsed, ['url']);
    return {
      kind: 'citation',
      title,
      author: author || undefined,
      publisher: 'bioRxiv',
      date: year || undefined,
      url: url || undefined,
      extra: bioId ? `bioRxiv:${bioId}` : undefined,
    };
  }

  if (name === 'citar relatorio tecnico' || name === 'cite tech report') {
    const author = pickNamed(parsed, ['autor', 'author']);
    const title =
      pickNamed(parsed, ['título', 'titulo', 'title']) ||
      (isEn ? 'Technical report' : 'Relatório técnico');
    const institution = pickNamed(parsed, ['instituição', 'instituicao', 'institution', 'publisher']);
    const number = pickNamed(parsed, ['código', 'codigo', 'number', 'id']);
    const year = pickNamed(parsed, ['ano', 'year', 'data', 'date']);
    const url = pickNamed(parsed, ['url']);
    return {
      kind: 'citation',
      title,
      author: author || undefined,
      publisher: institution || undefined,
      date: year || undefined,
      url: url || undefined,
      extra: number || (isEn ? 'Technical report' : 'Relatório técnico'),
    };
  }

  if (name === 'bot arquivo' || name === 'bot archive') {
    const bot = pickNamed(parsed, ['bot']) || 'InternetArchiveBot';
    const links = pickNamed(parsed, ['links', 'ligações', 'ligacoes']);
    const date = pickNamed(parsed, ['data', 'date']);
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Archive bot' : 'Bot de arquivamento',
      title: isEn
        ? `Web archive fallback snapshots maintained by ${bot}`
        : `Cópias arquivadas de segurança mantidas por ${bot}`,
      body: [links || '', date ? `${isEn ? 'Date' : 'Data'}: ${date}` : '']
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'bot imagens' || name === 'bot images') {
    const bot = pickNamed(parsed, ['bot']) || 'MediaBot';
    const files = pickNamed(parsed, ['arquivos', 'files']);
    const action = pickNamed(parsed, ['ação', 'acao', 'action']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Media bot' : 'Bot de imagens',
      title: isEn
        ? `Automated media license and metadata audit by ${bot}`
        : `Verificação automatizada de arquivos multimídia por ${bot}`,
      body: [files || '', action || ''].filter(Boolean).join(' · '),
    };
  }

  if (name === 'bot interwiki') {
    const bot = pickNamed(parsed, ['bot']) || 'InterwikiBot';
    const langs = pickNamed(parsed, ['idiomas', 'languages']);
    const item = pickNamed(parsed, ['item']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Interwiki bot' : 'Bot de interwiki',
      title: isEn
        ? `Interlanguage links synchronized automatically by ${bot}`
        : `Ligações interlinguísticas sincronizadas por ${bot}`,
      body: [langs || '', item ? `ID: ${item}` : ''].filter(Boolean).join(' · '),
    };
  }

  // === Novas pré-definições administrativas (eliminação, permissões e avisos) ===

  if (name === 'er usuario banido' || name === 'db g5') {
    const account = pickNamed(parsed, ['conta', 'account']) || parsed.positional[0] || '';
    const note =
      pickNamed(parsed, ['observação', 'observacao', 'note']) ||
      parsed.positional[1] ||
      (isEn
        ? 'Created by a banned or blocked user in violation of sanctions (CSD G5).'
        : 'Página criada por conta banida ou bloqueada em contorno à sanção vigente (critério G5).');
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'CSD G5' : 'ER · G5',
      title: isEn
        ? 'Speedy deletion requested: evasion of ban or block'
        : 'Eliminação rápida: criação por usuário banido',
      body: [account ? `${isEn ? 'Account' : 'Conta'}: ${account}` : '', note]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'er redirecionamento quebrado' || name === 'db r1') {
    const target = pickNamed(parsed, ['alvo', 'target']) || parsed.positional[0] || '';
    const note =
      pickNamed(parsed, ['observação', 'observacao', 'note']) ||
      parsed.positional[1] ||
      (isEn
        ? 'Redirect points to a nonexistent or deleted target page (CSD R1).'
        : 'Redirecionamento aponta para página inexistente ou já eliminada (critério R1).');
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'CSD R1' : 'ER · R1',
      title: isEn
        ? 'Speedy deletion requested: broken redirect'
        : 'Eliminação rápida: redirecionamento quebrado',
      body: [target ? `${isEn ? 'Target' : 'Alvo'}: ${target}` : '', note]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'er categoria vazia' || name === 'db c1') {
    const note =
      pickNamed(parsed, ['observação', 'observacao', 'note']) ||
      parsed.positional[0] ||
      (isEn
        ? 'Category contains no pages or subcategories (CSD C1).'
        : 'Categoria vazia sem páginas ou subcategorias associadas (critério C1).');
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'CSD C1' : 'ER · C1',
      title: isEn
        ? 'Speedy deletion requested: empty category'
        : 'Eliminação rápida: categoria vazia',
      body: note,
    };
  }

  if (name === 'er arquivo duplicado' || name === 'db f1') {
    const original = pickNamed(parsed, ['original', 'file']) || parsed.positional[0] || '';
    const note =
      pickNamed(parsed, ['observação', 'observacao', 'note']) ||
      parsed.positional[1] ||
      (isEn
        ? 'Redundant media file identical to an existing file (CSD F1).'
        : 'Arquivo redundante idêntico a mídia já existente na wiki (critério F1).');
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'CSD F1' : 'ER · F1',
      title: isEn
        ? 'Speedy deletion requested: duplicate file'
        : 'Eliminação rápida: arquivo duplicado',
      body: [original ? `${isEn ? 'Original' : 'Original'}: ${original}` : '', note]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'er sem licenca' || name === 'db f4') {
    const deadline = pickNamed(parsed, ['prazo', 'deadline']) || parsed.positional[0] || '';
    const note =
      pickNamed(parsed, ['observação', 'observacao', 'note']) ||
      parsed.positional[1] ||
      (isEn
        ? 'Media file lacks verifiable licensing or copyright status (CSD F4).'
        : 'Mídia sem informação verificável de licença livre ou domínio público (critério F4).');
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'CSD F4' : 'ER · F4',
      title: isEn
        ? 'Speedy deletion notice: missing file license'
        : 'Eliminação rápida: arquivo sem licença verificável',
      body: [deadline ? `${isEn ? 'Window' : 'Prazo'}: ${deadline}` : '', note]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'aviso vandalismo4' || name === 'uw vandalism4') {
    const page = pickNamed(parsed, ['página', 'pagina', 'page']) || parsed.positional[0] || '';
    const note =
      pickNamed(parsed, ['observação', 'observacao', 'note']) ||
      parsed.positional[1] ||
      (isEn
        ? 'Final warning: further disruptive edits will result in an immediate block.'
        : 'Último aviso: novas edições destrutivas resultarão em bloqueio imediato.');
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Final warning' : 'Último aviso',
      title: isEn
        ? `Final vandalism notice${page ? ` regarding ${page}` : ''}`
        : `Aviso final sobre vandalismo${page ? ` em ${page}` : ''}`,
      body: note,
    };
  }

  if (name === 'aviso remocao' || name === 'uw delete1') {
    const page = pickNamed(parsed, ['página', 'pagina', 'page']) || parsed.positional[0] || '';
    const guidance =
      pickNamed(parsed, ['orientação', 'orientacao', 'guidance']) ||
      parsed.positional[1] ||
      (isEn
        ? 'Please do not remove encyclopedic content or references without explaining in the edit summary.'
        : 'Não remova conteúdo ou referências sem justificativa no sumário de edição ou discussão.');
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Content removal' : 'Aviso de remoção',
      title: isEn
        ? `Unexplained content removal${page ? ` on ${page}` : ''}`
        : `Remoção injustificada de texto${page ? ` em ${page}` : ''}`,
      body: guidance,
    };
  }

  if (name === 'aviso guerra de edicoes' || name === 'uw ew') {
    const page = pickNamed(parsed, ['página', 'pagina', 'page']) || parsed.positional[0] || '';
    const note =
      pickNamed(parsed, ['observação', 'observacao', 'note']) ||
      parsed.positional[1] ||
      (isEn
        ? 'Repeated reverting (edit warring / 3RR) violates editorial policy. Discuss changes instead.'
        : 'Reversões sucessivas configuram guerra de edições (regra 3RR). Busque consenso na discussão.');
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Edit warring notice' : 'Guerra de edições',
      title: isEn
        ? `Caution regarding edit warring${page ? ` on ${page}` : ''}`
        : `Alerta sobre guerra de edições${page ? ` em ${page}` : ''}`,
      body: note,
    };
  }

  if (name === 'revisor' || name === 'reviewer') {
    const scope = pickNamed(parsed, ['escopo', 'scope']) || parsed.positional[0] || '';
    const since = pickNamed(parsed, ['desde', 'since']) || parsed.positional[1] || '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Reviewer' : 'Revisor',
      title: isEn
        ? 'User holds editorial Reviewer permissions'
        : 'Conta credenciada com estatuto de Revisor',
      body: [scope, since ? `${isEn ? 'Since' : 'Desde'}: ${since}` : '']
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'patrulhador' || name === 'patroller') {
    const queue = pickNamed(parsed, ['fila', 'queue']) || parsed.positional[0] || '';
    const since = pickNamed(parsed, ['desde', 'since']) || parsed.positional[1] || '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Patroller' : 'Patrulhador',
      title: isEn
        ? 'Accredited Recent Changes & New Pages Patroller'
        : 'Patrulhador credenciado de mudanças recentes e páginas novas',
      body: [queue, since ? `${isEn ? 'Since' : 'Desde'}: ${since}` : '']
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'isento de bloqueio de ip' || name === 'ip block exempt') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0] || '';
    const status = pickNamed(parsed, ['validade', 'status']) || parsed.positional[1] || '';
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: 'IPBE',
      title: isEn
        ? 'IP Block Exemption granted to this account'
        : 'Isenção de bloqueio de IP concedida pela administração',
      body: [reason, status ? `${isEn ? 'Status' : 'Situação'}: ${status}` : '']
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'protecao de movimentacao' || name === 'move protected') {
    const level = pickNamed(parsed, ['nível', 'nivel', 'level']) || parsed.positional[0] || '';
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[1] || '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Move-protected' : 'Movimentação protegida',
      title: isEn
        ? `Page renaming restricted${level ? ` (${level})` : ''}`
        : `Título protegido contra movimentação${level ? ` (${level})` : ''}`,
      body: reason,
    };
  }

  if (name === 'conflito de edicao' || name === 'edit conflict') {
    const note =
      pickNamed(parsed, ['observação', 'observacao', 'note']) ||
      parsed.positional[0] ||
      (isEn ? 'Posted following a concurrent edit conflict.' : 'Comentário publicado após conflito simultâneo de edição.');
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Edit conflict' : 'Conflito de edição',
      title: isEn ? 'Concurrent edit notice' : 'Nota de conflito de edição',
      body: note,
    };
  }

  // === Novas pré-definições não administrativas ===

  if (name === 'nao esta em portugues' || name === 'not english') {
    const lang = pickNamed(parsed, ['idioma', 'language']) || parsed.positional[0] || '';
    const date = pickNamed(parsed, ['data', 'date']) || '';
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Translation needed' : 'Idioma estrangeiro',
      title: isEn
        ? `This text is written in ${lang || 'another language'} and needs translation`
        : `Este conteúdo encontra-se em ${lang || 'outro idioma'} e aguarda tradução`,
      body: [
        isEn
          ? 'Please help translate this article or section into standard prose.'
          : 'Ajude a traduzir e adaptar o texto para o português enciclopédico.',
        date ? `(${date})` : '',
      ]
        .filter(Boolean)
        .join(' '),
    };
  }

  if (name === 'fundir secao' || name === 'merge section') {
    const target = pickNamed(parsed, ['alvo', 'target']) || parsed.positional[0] || '';
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[1] || '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Merge section' : 'Fundir seção',
      title: isEn
        ? `Proposed to merge this section into ${target || 'another article'}`
        : `Propõe-se fundir esta seção com ${target || 'outro verbete'}`,
      body: reason,
    };
  }

  if (name === 'dividir secao' || name === 'split section') {
    const target =
      pickNamed(parsed, ['novo_artigo', 'alvo', 'target']) || parsed.positional[0] || '';
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[1] || '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Split section' : 'Dividir seção',
      title: isEn
        ? `Proposed to split this section into ${target || 'a standalone article'}`
        : `Propõe-se desmembrar esta seção para ${target || 'um artigo próprio'}`,
      body: reason,
    };
  }

  if (name === 'ordem cronologica' || name === 'chronological') {
    const note =
      pickNamed(parsed, ['observação', 'observacao', 'note']) ||
      parsed.positional[0] ||
      (isEn
        ? 'Reorganize events and entries in clear chronological sequence.'
        : 'Reorganize os acontecimentos em sequência cronológica clara.');
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Chronology' : 'Ordem cronológica',
      title: isEn
        ? 'This section should follow chronological order'
        : 'Esta seção requer ordenação cronológica',
      body: note,
    };
  }

  if (name === 'alerta de enredo' || name === 'spoiler warning') {
    const work = pickNamed(parsed, ['obra', 'work']) || parsed.positional[0] || '';
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Plot details' : 'Alerta de enredo',
      title: isEn
        ? `The following section reveals plot details${work ? ` for ${work}` : ''}`
        : `O trecho abaixo contém revelações sobre o enredo${work ? ` de ${work}` : ''}`,
      body: isEn
        ? 'Encyclopedic plot summaries describe major narrative developments and endings.'
        : 'Resumos enciclopédicos descrevem integralmente os acontecimentos e o desfecho da obra.',
    };
  }

  if (name === 'fontes autopublicadas' || name === 'self published') {
    const date = pickNamed(parsed, ['data', 'date']) || parsed.positional[0] || '';
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Self-published' : 'Fontes autopublicadas',
      title: isEn
        ? 'This article relies excessively on self-published sources'
        : 'Este artigo baseia-se excessivamente em fontes autopublicadas',
      body: [
        isEn
          ? 'Replace personal blogs or self-published material with independent secondary sources.'
          : 'Substitua blogs e autopublicações por fontes secundárias com revisão editorial independente.',
        date ? `(${date})` : '',
      ]
        .filter(Boolean)
        .join(' '),
    };
  }

  if (name === 'referencia circular' || name === 'circular') {
    const source = pickNamed(parsed, ['fonte', 'source']) || parsed.positional[0] || '';
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Circular reference' : 'Referência circular',
      title: isEn
        ? 'Warning: possible circular citation (citogenesis)'
        : 'Atenção: risco de referência circular',
      body:
        source ||
        (isEn
          ? 'Avoid citing mirrors or publications derived from this wiki itself.'
          : 'Não utilize espelhos ou obras que reproduzam conteúdo oriundo da própria wiki.'),
    };
  }

  if (name === 'sobre distinguir' || name === 'about distinguish') {
    const topic = parsed.positional[0] || '';
    const other = parsed.positional[1] || '';
    const target = parsed.positional[2] || other;
    return {
      kind: 'hatnote',
      variant: 'distinguish',
      aboutTopic: topic || undefined,
      targets: target ? [target] : [],
      text: isEn
        ? `This article is about ${topic || 'this topic'}. Not to be confused with ${other || target || 'the related topic'}.`
        : `Este artigo trata de ${topic || 'este tema'}. Não confundir com ${other || target || 'o termo semelhante'}.`,
    };
  }

  if (name === 'ver portal' || name === 'portal hatnote') {
    const portalName = parsed.positional.filter(Boolean).join(', ') || pickNamed(parsed, ['portal']) || '';
    return {
      kind: 'hatnote',
      variant: 'seealso',
      targets: portalName ? [`Portal:${portalName}`] : [],
      text: isEn
        ? `Related portal: ${portalName || 'Thematic Portal'}.`
        : `Portal relacionado: ${portalName || 'Portal temático'}.`,
    };
  }

  if (name === 'redirecionamento de plural' || name === 'r from plural') {
    const plural = pickNamed(parsed, ['plural']) || parsed.positional[0] || '';
    const singular = pickNamed(parsed, ['singular', 'target']) || parsed.positional[1] || '';
    return {
      kind: 'hatnote',
      variant: 'redirect',
      targets: singular ? [singular] : [],
      text: isEn
        ? `Redirected from plural "${plural || 'plural'}"${singular ? ` to ${singular}` : ''}.`
        : `Redirecionamento da forma no plural "${plural || 'plural'}"${singular ? ` para ${singular}` : ''}.`,
    };
  }

  if (name === 'redirecionamento de sinonimo' || name === 'r from synonym') {
    const syn = pickNamed(parsed, ['sinônimo', 'sinonimo', 'synonym']) || parsed.positional[0] || '';
    const main = pickNamed(parsed, ['título principal', 'titulo principal', 'target']) || parsed.positional[1] || '';
    return {
      kind: 'hatnote',
      variant: 'redirect',
      targets: main ? [main] : [],
      text: isEn
        ? `Redirected from synonym "${syn || 'synonym'}"${main ? ` to ${main}` : ''}.`
        : `Redirecionamento do sinônimo "${syn || 'sinônimo'}"${main ? ` para ${main}` : ''}.`,
    };
  }

  if (name === 'notacao musical' || name === 'music notation') {
    const note = pickNamed(parsed, ['nota', 'note']) || parsed.positional[0] || '';
    const accRaw = (pickNamed(parsed, ['alteração', 'alteracao', 'accidental']) || parsed.positional[1] || '').toLowerCase();
    const accMap: Record<string, string> = {
      '#': '♯',
      sharp: '♯',
      sustenido: '♯',
      b: '♭',
      flat: '♭',
      bemol: '♭',
      natural: '♮',
      bequadro: '♮',
      '##': '𝄪',
      bb: '𝄫',
    };
    const acc = accMap[accRaw] || accRaw;
    return {
      kind: 'inline-text',
      text: `${note}${acc}`,
      title: isEn ? 'Musical pitch notation' : 'Notação musical',
    };
  }

  if (name === 'formula quimica' || name === 'chem2') {
    const rawExpr = pickNamed(parsed, ['expressão', 'expressao', 'formula']) || parsed.positional[0] || '';
    const subDigits: Record<string, string> = {
      '0': '₀',
      '1': '₁',
      '2': '₂',
      '3': '₃',
      '4': '₄',
      '5': '₅',
      '6': '₆',
      '7': '₇',
      '8': '₈',
      '9': '₉',
    };
    const formatted = rawExpr.replace(/([A-Za-z\)])(\d+)/g, (_, prefix: string, digits: string) => {
      const sub = digits.split('').map((d) => subDigits[d] || d).join('');
      return `${prefix}${sub}`;
    });
    return {
      kind: 'inline-text',
      text: formatted || '—',
      title: rawExpr,
    };
  }

  if (name === 'bra ket') {
    const mode = (pickNamed(parsed, ['tipo', 'type']) || parsed.positional[0] || 'ket').toLowerCase();
    const left = pickNamed(parsed, ['esquerda', 'left']) || parsed.positional[1] || 'ψ';
    const right = pickNamed(parsed, ['direita', 'right']) || parsed.positional[2] || 'φ';
    let text = `|${left}⟩`;
    if (mode === 'bra') text = `⟨${left}|`;
    else if (mode === 'braket') text = `⟨${left}|${right}⟩`;
    else if (mode === 'ketbra') text = `|${left}⟩⟨${right}|`;
    return {
      kind: 'inline-text',
      text,
      title: 'Dirac notation',
    };
  }

  if (name === 'elemento quimico' || name === 'element symbol') {
    const symbol = pickNamed(parsed, ['símbolo', 'simbolo', 'symbol']) || parsed.positional[0] || 'X';
    const atomic = pickNamed(parsed, ['número_atômico', 'numero_atomico', 'z']) || parsed.positional[1] || '';
    const elName = pickNamed(parsed, ['nome', 'name']) || parsed.positional[2] || '';
    return {
      kind: 'inline-tag',
      label: [atomic ? `Z=${atomic}` : '', symbol, elName].filter(Boolean).join(' · '),
      title: elName || symbol,
    };
  }

  if (name === 'coord dms') {
    const p = parsed.positional;
    const latDeg = Number(p[0] ?? 0);
    const latMin = Number(p[1] ?? 0);
    const latSec = Number(p[2] ?? 0);
    const latHem = (p[3] || 'N').toUpperCase();
    const lonDeg = Number(p[4] ?? 0);
    const lonMin = Number(p[5] ?? 0);
    const lonSec = Number(p[6] ?? 0);
    const lonHem = (p[7] || 'E').toUpperCase();
    const label = p[8] || pickNamed(parsed, ['rótulo', 'rotulo', 'label']) || '';
    const latDec = (latDeg + latMin / 60 + latSec / 3600) * (latHem === 'S' ? -1 : 1);
    const lonDec = (lonDeg + lonMin / 60 + lonSec / 3600) * (lonHem === 'W' || lonHem === 'O' ? -1 : 1);
    return {
      kind: 'coord',
      lat: Number.isFinite(latDec) ? latDec.toFixed(4) : '0',
      lon: Number.isFinite(lonDec) ? lonDec.toFixed(4) : '0',
      label,
    };
  }

  if (name === 'pmc') {
    const codeRaw = (pickNamed(parsed, ['código', 'codigo', 'id']) || parsed.positional[0] || '').trim();
    const normalized = codeRaw.toUpperCase().startsWith('PMC') ? codeRaw.toUpperCase() : `PMC${codeRaw}`;
    return {
      kind: 'inline-tag',
      label: normalized,
      title: `PubMed Central: ${normalized}`,
    };
  }

  if (name === 'citar programa de tv' || name === 'cite serial') {
    const title = pickNamed(parsed, ['título', 'titulo', 'title']) || (isEn ? 'Broadcast' : 'Programa de TV');
    const network = pickNamed(parsed, ['emissora', 'network']);
    const episode = pickNamed(parsed, ['episódio', 'episodio', 'episode']);
    const date = pickNamed(parsed, ['data', 'date', 'ano', 'year']);
    const url = pickNamed(parsed, ['url']);
    return {
      kind: 'citation',
      title: episode ? `${title} — "${episode}"` : title,
      publisher: network || undefined,
      date: date || undefined,
      url: url || undefined,
      extra: isEn ? 'Broadcast' : 'Transmissão',
    };
  }

  if (name === 'citar anais' || name === 'cite proceedings') {
    const author = pickNamed(parsed, ['autor', 'author']);
    const title = pickNamed(parsed, ['título', 'titulo', 'title']) || (isEn ? 'Conference paper' : 'Trabalho em anais');
    const event = pickNamed(parsed, ['evento', 'booktitle', 'conference']);
    const publisher = pickNamed(parsed, ['editora', 'publisher']);
    const year = pickNamed(parsed, ['ano', 'year', 'data', 'date']);
    const pages = pickNamed(parsed, ['páginas', 'paginas', 'pages']);
    const url = pickNamed(parsed, ['url']);
    return {
      kind: 'citation',
      title,
      author: author || undefined,
      publisher: [event, publisher].filter(Boolean).join(' · ') || undefined,
      date: year || undefined,
      url: url || undefined,
      extra: pages ? `${isEn ? 'pp.' : 'p.'} ${pages}` : undefined,
    };
  }

  if (name === 'bot assinatura' || name === 'sinebot') {
    const bot = pickNamed(parsed, ['bot']) || 'SineBot';
    const user = pickNamed(parsed, ['usuário', 'usuario', 'user']);
    const date = pickNamed(parsed, ['data', 'date']);
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Signature bot' : 'Bot de assinatura',
      title: isEn
        ? `Unsigned comment attributed automatically by ${bot}`
        : `Assinatura adicionada automaticamente por ${bot}`,
      body: [user ? `${isEn ? 'Author' : 'Autor'}: ${user}` : '', date || '']
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'bot antivandalismo' || name === 'cluebot ng') {
    const bot = pickNamed(parsed, ['bot']) || 'ClueBot NG';
    const action = pickNamed(parsed, ['ação', 'acao', 'action']);
    const confidence = pickNamed(parsed, ['confiança', 'confianca', 'confidence']);
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Anti-vandalism bot' : 'Bot antivandalismo',
      title: isEn
        ? `Automated vandalism revert performed by ${bot}`
        : `Reversão automática de vandalismo executada por ${bot}`,
      body: [
        action || '',
        confidence ? `${isEn ? 'Confidence' : 'Confiança'}: ${confidence}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'bot boas vindas' || name === 'welcome bot') {
    const bot = pickNamed(parsed, ['bot']) || 'WelcomeBot';
    const user = pickNamed(parsed, ['usuário', 'usuario', 'user']);
    const guide = pickNamed(parsed, ['guia', 'guide']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Welcome bot' : 'Bot de boas-vindas',
      title: isEn
        ? `Automated newcomer welcome sent by ${bot}`
        : `Mensagem inicial de boas-vindas enviada por ${bot}`,
      body: [user ? `${isEn ? 'Account' : 'Conta'}: ${user}` : '', guide || '']
        .filter(Boolean)
        .join(' · '),
    };
  }

  // === Lote complementar de pré-definições ===

  if (name === 'terceira opiniao' || name === 'third opinion') {
    const status = pickNamed(parsed, ['status', 'estado']) || (isEn ? 'Open' : 'Aberto');
    const issue = pickNamed(parsed, ['questão', 'questao', 'issue']) || parsed.positional[0] || '';
    const mediator = pickNamed(parsed, ['mediador', 'mediator']);
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? '3O' : 'Terceira opinião',
      title: `${isEn ? 'Third Opinion review' : 'Terceira opinião'}: ${status}`,
      body: [
        issue,
        mediator ? `${isEn ? 'Reviewer' : 'Mediador'}: ${mediator}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'arquivo de movimentacao' || name === 'requested move archive') {
    const result =
      pickNamed(parsed, ['resultado', 'result']) ||
      parsed.positional[0] ||
      (isEn ? 'Moved' : 'Movido');
    const target = pickNamed(parsed, ['título_proposto', 'titulo_proposto', 'target']);
    const date = pickNamed(parsed, ['data', 'date']);
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'RM archive' : 'Arquivo de movimentação',
      title: isEn
        ? `Archived move discussion outcome: ${result}`
        : `Desfecho arquivado de movimentação: ${result}`,
      body: [
        target ? `${isEn ? 'Target' : 'Alvo'}: ${target}` : '',
        date ? `${isEn ? 'Date' : 'Data'}: ${date}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'aviso edicao paga' || name === 'uw paid1') {
    const page = pickNamed(parsed, ['página', 'pagina', 'page']) || parsed.positional[0] || '';
    const reqText =
      pickNamed(parsed, ['exigência', 'exigencia', 'requirement']) ||
      (isEn
        ? 'Disclose any paid or compensated affiliation before editing related articles.'
        : 'Declare previamente qualquer edição remunerada ou conflito institucional.');
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Paid editing' : 'Edição remunerada',
      title: isEn
        ? `Mandatory paid-editing disclosure${page ? ` for ${page}` : ''}`
        : `Declaração obrigatória de edição paga${page ? ` em ${page}` : ''}`,
      body: reqText,
    };
  }

  if (name === 'r de abreviacao' || name === 'r from abbreviation') {
    const abbr = parsed.positional[0] || pickNamed(parsed, ['forma abreviada', 'abbr']) || '';
    const full = parsed.positional[1] || pickNamed(parsed, ['forma completa', 'target']) || '';
    return {
      kind: 'hatnote',
      variant: 'redirect',
      targets: full ? [full] : [],
      text: isEn
        ? `Redirected from abbreviation ${abbr || 'form'}${full ? ` to ${full}` : ''}.`
        : `Redirecionamento da abreviação ${abbr || 'forma reduzida'}${full ? ` para ${full}` : ''}.`,
    };
  }

  if (name === 'lit') {
    const gloss = parsed.positional.filter(Boolean).join(' ') || pickNamed(parsed, ['texto', 'text']) || '';
    return {
      kind: 'inline-text',
      text: `${isEn ? 'lit.' : 'lit.'} "${gloss}"`,
      title: isEn ? 'Literal translation' : 'Tradução literal',
    };
  }

  if (name === 'biblia' || name === 'bibleverse') {
    const book = parsed.positional[0] || pickNamed(parsed, ['livro', 'book']) || '';
    const passage = parsed.positional[1] || pickNamed(parsed, ['capítulo', 'capitulo', 'verse']) || '';
    const translation = parsed.positional[2] || pickNamed(parsed, ['versão', 'versao', 'translation']) || '';
    const label = [book, passage, translation ? `(${translation})` : ''].filter(Boolean).join(' ');
    return {
      kind: 'inline-text',
      text: label || (isEn ? 'Bible reference' : 'Referência bíblica'),
      title: isEn ? 'Canonical scripture reference' : 'Referência bíblica canônica',
    };
  }

  if (name === 'morse') {
    const code = parsed.positional.filter(Boolean).join(' ') || pickNamed(parsed, ['código', 'codigo', 'code']) || '';
    return {
      kind: 'inline-code',
      text: code || '··· --- ···',
    };
  }

  if (name === 'bot redirecionamentos' || name === 'bot redirect') {
    const bot = pickNamed(parsed, ['bot']) || 'RedirBot';
    const fixed = pickNamed(parsed, ['corrigidos', 'fixed']);
    const date = pickNamed(parsed, ['data', 'date']);
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Redirect bot' : 'Bot de redirecionamentos',
      title: isEn
        ? `Automated redirect maintenance performed by ${bot}`
        : `Correção automática de redirecionamentos por ${bot}`,
      body: [fixed || '', date ? `${isEn ? 'Date' : 'Data'}: ${date}` : '']
        .filter(Boolean)
        .join(' · '),
    };
  }

  // === Lote expandido de pré-definições administrativas ===

  if (name === 'desnomeacao' || name === 'desysop') {
    const user = pickNamed(parsed, ['usuário', 'usuario', 'user']) || parsed.positional[0] || '';
    const right = pickNamed(parsed, ['cargo', 'right']) || (isEn ? 'Administrator' : 'Administrador');
    const reason = pickNamed(parsed, ['motivo', 'reason']);
    const date = pickNamed(parsed, ['data', 'date']);
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Rights removal' : 'Desnomeação',
      title: isEn
        ? `User rights removed${user ? `: ${user}` : ''} (${right})`
        : `Encerramento de estatuto${user ? `: ${user}` : ''} (${right})`,
      body: [reason || '', date ? `${isEn ? 'Date' : 'Data'}: ${date}` : '']
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'conta alternativa' || name === 'conta secundaria' || name === 'alt account') {
    const primary = pickNamed(parsed, ['principal', 'primary', 'dono']) || parsed.positional[0] || '';
    const purpose = pickNamed(parsed, ['finalidade', 'purpose', 'motivo']) || parsed.positional[1] || '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Alternate account' : 'Conta alternativa',
      title: isEn
        ? `Declared alternate account${primary ? ` of ${primary}` : ''}`
        : `Conta alternativa declarada${primary ? ` de ${primary}` : ''}`,
      body:
        purpose ||
        (isEn
          ? 'Operated legitimately under multiple-account policy without vote stacking or block evasion.'
          : 'Utilizada em conformidade com a política de contas múltiplas, sem sobreposição de votos ou contorno de sanções.'),
    };
  }

  if (name === 'conta compartilhada' || name === 'shared account') {
    const entity = pickNamed(parsed, ['entidade', 'entity', 'organização', 'organizacao']) || parsed.positional[0] || '';
    const status = pickNamed(parsed, ['situação', 'situacao', 'status']) || '';
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Shared account' : 'Conta compartilhada',
      title: isEn
        ? `Shared or role account flag${entity ? `: ${entity}` : ''}`
        : `Aviso de conta compartilhada${entity ? `: ${entity}` : ''}`,
      body:
        status ||
        (isEn
          ? 'Accounts must represent single individuals; shared credentials are subject to administrative restriction.'
          : 'Contas editoriais devem ser estritamente individuais; acessos compartilhados estão sujeitos a bloqueio preventivo.'),
    };
  }

  if (name === 'steward') {
    const scope = pickNamed(parsed, ['escopo', 'scope']) || '';
    const term = pickNamed(parsed, ['mandato', 'term', 'desde', 'since']) || '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: 'Steward',
      title: isEn
        ? 'Global Steward account'
        : 'Conta com mandato global de Steward',
      body: [scope || (isEn ? 'Cross-wiki permissions and global emergency oversight' : 'Gestão global de permissões e intervenções entre projetos'), term]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'criador de contas' || name === 'account creator') {
    const event = pickNamed(parsed, ['evento', 'event', 'escopo', 'scope']) || '';
    const since = pickNamed(parsed, ['desde', 'since']) || '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Account creator' : 'Criador de contas',
      title: isEn
        ? 'Authorized Account Creator privilege'
        : 'Colaborador autorizado como Criador de contas',
      body: [event || (isEn ? 'Authorized for workshop and edit-a-thon onboarding' : 'Autorizado para criação de contas em editatonas e oficinas'), since ? `${isEn ? 'Since' : 'Desde'}: ${since}` : '']
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'bloqueio de e mail' || name === 'bloqueio de email' || name === 'email block') {
    const user = pickNamed(parsed, ['usuário', 'usuario', 'user']) || '';
    const duration = pickNamed(parsed, ['duração', 'duracao', 'duration']) || '';
    const reason = pickNamed(parsed, ['motivo', 'reason']) || '';
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Email blocked' : 'Bloqueio de e-mail',
      title: isEn
        ? `User email privilege disabled${user ? ` (${user})` : ''}`
        : `Envio de e-mail desativado${user ? ` (${user})` : ''}`,
      body: [duration ? `${isEn ? 'Duration' : 'Duração'}: ${duration}` : '', reason]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'bloqueio de discussao' || name === 'talk page blocked') {
    const user = pickNamed(parsed, ['usuário', 'usuario', 'user']) || '';
    const duration = pickNamed(parsed, ['duração', 'duracao', 'duration']) || '';
    const reason = pickNamed(parsed, ['motivo', 'reason']) || '';
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Talk access revoked' : 'Discussão bloqueada',
      title: isEn
        ? `User talk-page access revoked${user ? ` (${user})` : ''}`
        : `Acesso à própria discussão revogado${user ? ` (${user})` : ''}`,
      body: [duration ? `${isEn ? 'Duration' : 'Duração'}: ${duration}` : '', reason]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (
    name === 'decisao de arbitragem' ||
    name === 'conselho de arbitragem' ||
    name === 'arbcom decision'
  ) {
    const caseId = pickNamed(parsed, ['processo', 'case']) || '';
    const remedy = pickNamed(parsed, ['deliberação', 'deliberacao', 'remedy', 'resultado']) || '';
    const term = pickNamed(parsed, ['vigência', 'vigencia', 'term']) || '';
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'ArbCom decision' : 'Decisão de arbitragem',
      title: isEn
        ? `Binding Arbitration Committee ruling${caseId ? ` (${caseId})` : ''}`
        : `Deliberação vinculante de arbitragem${caseId ? ` (${caseId})` : ''}`,
      body: [remedy, term ? `${isEn ? 'Term' : 'Vigência'}: ${term}` : '']
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'proibicao de interacao' || name === 'interaction ban') {
    const u1 = pickNamed(parsed, ['conta1', 'user1']) || '';
    const u2 = pickNamed(parsed, ['conta2', 'user2']) || '';
    const scope = pickNamed(parsed, ['escopo', 'scope']) || '';
    const pair = u1 && u2 ? `${u1} ↔ ${u2}` : u1 || u2;
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Interaction ban' : 'Proibição de interação',
      title: isEn
        ? `Administrative interaction restriction${pair ? `: ${pair}` : ''}`
        : `Restrição administrativa de interação${pair ? `: ${pair}` : ''}`,
      body:
        scope ||
        (isEn
          ? 'Restricted accounts may not reply to, ping, revert, or discuss one another directly.'
          : 'As contas indicadas não devem responder diretamente, mencionar ou reverter uma à outra sem mediação.'),
    };
  }

  if (name === 'revisao administrativa' || name === 'admin review') {
    const outcome = pickNamed(parsed, ['resultado', 'outcome']) || parsed.positional[0] || '';
    const admin = pickNamed(parsed, ['administrador', 'admin']) || '';
    const date = pickNamed(parsed, ['data', 'date']) || '';
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Admin review' : 'Revisão administrativa',
      title: isEn
        ? `Administrative review concluded${outcome ? `: ${outcome}` : ''}`
        : `Parecer administrativo concluído${outcome ? `: ${outcome}` : ''}`,
      body: [admin ? `${isEn ? 'By' : 'Por'}: ${admin}` : '', date]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'quadro de avisos' || name === 'noticeboard') {
    const boardName = pickNamed(parsed, ['nome', 'name']) || (isEn ? 'Administrative Noticeboard' : 'Quadro de avisos administrativo');
    const purpose = pickNamed(parsed, ['finalidade', 'purpose']) || '';
    const sla = pickNamed(parsed, ['prazo', 'sla']) || '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Noticeboard' : 'Quadro administrativo',
      title: boardName,
      body: [purpose, sla].filter(Boolean).join(' · '),
    };
  }

  if (name === 'aviso assedio' || name === 'aviso perseguicao' || name === 'uw harass') {
    const page = pickNamed(parsed, ['página', 'pagina', 'page']) || '';
    const guidance = pickNamed(parsed, ['orientação', 'orientacao', 'guidance']) || '';
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Harassment warning' : 'Aviso-assédio',
      title: isEn
        ? `Disciplinary warning: harassment or personal-data policy${page ? ` (${page})` : ''}`
        : `Advertência formal por conduta intimidatória ou assédio${page ? ` (${page})` : ''}`,
      body:
        guidance ||
        (isEn
          ? 'Harassment, intimidation, or exposure of private contributor information will result in an immediate block.'
          : 'Qualquer prática de intimidação, perseguição ou exposição de dados privados resultará em bloqueio imediato.'),
    };
  }

  if (name === 'aviso notoriedade' || name === 'uw notability') {
    const page = pickNamed(parsed, ['página', 'pagina', 'page']) || '';
    const guidance = pickNamed(parsed, ['orientação', 'orientacao', 'guidance']) || '';
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Notability notice' : 'Aviso-notoriedade',
      title: isEn
        ? `Notability guidance for newly created article${page ? `: ${page}` : ''}`
        : `Orientação de notoriedade enciclopédica${page ? `: ${page}` : ''}`,
      body:
        guidance ||
        (isEn
          ? 'Please cite significant coverage in independent reliable secondary sources to establish encyclopedic notability.'
          : 'Apresente referências independentes e confiáveis com cobertura significativa para comprovar relevância enciclopédica.'),
    };
  }

  if (name === 'aviso disruptivo4' || name === 'uw disruptive4') {
    const page = pickNamed(parsed, ['página', 'pagina', 'page']) || '';
    const note = pickNamed(parsed, ['observação', 'observacao', 'note']) || '';
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Final conduct warning' : 'Último aviso comportamental',
      title: isEn
        ? `Final administrative warning before block${page ? ` on ${page}` : ''}`
        : `Última advertência por edição disruptiva${page ? ` em ${page}` : ''}`,
      body:
        note ||
        (isEn
          ? 'Further disruption or defiance of community consensus will result in an account block.'
          : 'Nova reincidência em comportamento disruptivo ou desrespeito ao consenso acarretará bloqueio da conta.'),
    };
  }

  if (name === 'arquivo protegido' || name === 'protegida por arquivo' || name === 'archive protection') {
    const record = pickNamed(parsed, ['registro', 'record']) || '';
    const reason = pickNamed(parsed, ['motivo', 'reason']) || '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Protected archive' : 'Arquivo protegido',
      title: isEn
        ? `Immutable historical archive${record ? `: ${record}` : ''}`
        : `Arquivo histórico protegido contra alterações${record ? `: ${record}` : ''}`,
      body:
        reason ||
        (isEn
          ? 'This closed record is preserved for reference; start new threads on the active discussion page.'
          : 'Este registro consolidado não deve ser modificado; abra novos tópicos na discussão ativa.'),
    };
  }

  if (name === 'protecao completa' || name === 'full protection') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || '';
    const expiry = pickNamed(parsed, ['validade', 'expiry']) || '';
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: isEn ? 'Full protection' : 'Proteção completa',
      title: isEn
        ? 'Fully protected page — administrators only'
        : 'Página sob proteção completa — edição exclusiva de administradores',
      body: [reason, expiry ? `${isEn ? 'Expiry' : 'Validade'}: ${expiry}` : '']
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (
    name === 'er rascunho abandonado' ||
    name === 'er pagina de testes expirada' ||
    name === 'db sandbox'
  ) {
    const period = pickNamed(parsed, ['prazo', 'period']) || '';
    const note = pickNamed(parsed, ['observação', 'observacao', 'note']) || '';
    return {
      kind: 'ambox',
      tone: 'alert',
      badge: 'ER-G13',
      title: isEn
        ? 'Speedy deletion: Abandoned draft or stale sandbox'
        : 'Eliminação rápida: rascunho ou página de testes abandonada',
      body: [period, note].filter(Boolean).join(' · '),
    };
  }

  if (name === 'aviso eliminacao' || name === 'aviso el' || name === 'uw afd') {
    const article = pickNamed(parsed, ['artigo', 'article', 'página', 'pagina']) || '';
    const process = pickNamed(parsed, ['processo', 'process']) || '';
    const deadline = pickNamed(parsed, ['prazo', 'deadline']) || '';
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Deletion notice' : 'Aviso de eliminação',
      title: isEn
        ? `Article nominated for deletion discussion${article ? `: ${article}` : ''}`
        : `Artigo indicado para eliminação por consenso${article ? `: ${article}` : ''}`,
      body: [
        process ? `${isEn ? 'Discussion' : 'Processo'}: ${process}` : '',
        deadline ? `${isEn ? 'Deadline' : 'Prazo'}: ${deadline}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  // === Resolvers das novas pré-definições de edição (formatação, avisos, notas e citações) ===
  if (name === 'orcid') {
    const id = pickNamed(parsed, ['id', 'código', 'codigo', 'orcid']) || parsed.positional[0] || '';
    return {
      kind: 'inline-code',
      text: id ? `ORCID: ${id}` : 'ORCID',
    };
  }

  if (name === 'tecla' || name === 'key press') {
    const keys = parsed.positional.filter(Boolean);
    const label = keys.length > 0 ? keys.join(' + ') : pickNamed(parsed, ['tecla', 'key']) || 'Ctrl';
    return {
      kind: 'inline-code',
      text: label,
    };
  }

  if (name === 'lista oculta' || name === 'collapsible list') {
    const title = pickNamed(parsed, ['título', 'titulo', 'title']) || parsed.positional[0] || (isEn ? 'Expandable list' : 'Lista expansível');
    const itemsRaw = pickNamed(parsed, ['itens', 'items', 'lista', 'list']) || '';
    const extraPos = parsed.positional.slice(1).filter(Boolean).join(' · ');
    const content = itemsRaw || extraPos || (isEn ? 'List items' : 'Itens da lista');
    return {
      kind: 'collapse',
      title,
      content,
    };
  }

  if (name === 'avaliacao' || name === 'review score') {
    const score = pickNamed(parsed, ['nota', 'score']) || parsed.positional[0] || '—';
    const scale = pickNamed(parsed, ['escala', 'scale']) || parsed.positional[1] || '';
    const source = pickNamed(parsed, ['fonte', 'source']) || '';
    const formatted = scale ? `${score}/${scale}` : score;
    return {
      kind: 'inline-tag',
      label: source ? `${formatted} (${source})` : formatted,
      title: isEn ? 'Review evaluation score' : 'Pontuação editorial de avaliação',
    };
  }

  if (name === 'sem quebra' || name === 'nowrap') {
    const text = pickNamed(parsed, ['texto', 'text']) || parsed.positional[0] || '';
    return {
      kind: 'inline-text',
      text,
      title: isEn ? 'Non-breaking inline span' : 'Trecho contínuo sem quebra de linha',
    };
  }

  if (name === 'sigla expandida' || name === 'abbr') {
    const short = pickNamed(parsed, ['sigla', 'abbr', 'short']) || parsed.positional[0] || '';
    const expanded = pickNamed(parsed, ['significado', 'meaning', 'extenso']) || parsed.positional[1] || '';
    return {
      kind: 'inline-text',
      text: expanded ? `${short} (${expanded})` : short,
      title: expanded || undefined,
    };
  }

  if (name === 'sem consenso' || name === 'disputed') {
    const section = pickNamed(parsed, ['seção', 'secao', 'section']) || '';
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0] || '';
    const date = pickNamed(parsed, ['data', 'date']) || '';
    return {
      kind: 'ambox',
      tone: 'warning',
      badge: isEn ? 'Disputed' : 'Sem consenso',
      title: isEn
        ? `Factual accuracy is disputed${section ? ` (${section})` : ''}`
        : `A exatidão factual deste conteúdo está em disputa${section ? ` (${section})` : ''}`,
      body: [
        reason || (isEn ? 'Statements require verification and talk-page consensus.' : 'Consulte a página de discussão para verificar as fontes divergentes.'),
        date,
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'detalhamento excessivo' || name === 'overly detailed') {
    const note = pickNamed(parsed, ['observação', 'observacao', 'note']) || parsed.positional[0] || '';
    const date = pickNamed(parsed, ['data', 'date']) || '';
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'Overly detailed' : 'Detalhamento excessivo',
      title: isEn
        ? 'Excessive level of detail or trivia'
        : 'Este artigo contém minúcias ou detalhamento excessivo',
      body: [
        note || (isEn ? 'Please summarize minor points to maintain encyclopedic proportion.' : 'Sintetize os pontos secundários mantendo foco enciclopédico.'),
        date,
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'excesso de links externos' || name === 'external links') {
    const note = pickNamed(parsed, ['observação', 'observacao', 'note']) || parsed.positional[0] || '';
    const date = pickNamed(parsed, ['data', 'date']) || '';
    return {
      kind: 'ambox',
      tone: 'notice',
      badge: isEn ? 'External links' : 'Ligações externas',
      title: isEn
        ? 'External links may not follow content guidelines'
        : 'Excesso ou inadequação de ligações externas',
      body: [
        note || (isEn ? 'Remove promotional directories and retain only encyclopedic portals.' : 'Remova links promocionais e mantenha apenas referências oficiais relevantes.'),
        date,
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'traducao necessaria' || name === 'expand language') {
    const sourceLang = pickNamed(parsed, ['idioma', 'lang']) || parsed.positional[0] || '';
    const article = pickNamed(parsed, ['artigo', 'article']) || parsed.positional[1] || '';
    const date = pickNamed(parsed, ['data', 'date']) || '';
    return {
      kind: 'ambox',
      tone: 'info',
      badge: isEn ? 'Expand by translation' : 'Tradução recomendada',
      title: isEn
        ? `Article may be expanded from${sourceLang ? ` ${sourceLang}` : ''} edition`
        : `Este artigo pode ser expandido por tradução${sourceLang ? ` (${sourceLang})` : ''}`,
      body: [article ? `${isEn ? 'Source article' : 'Artigo base'}: ${article}` : '', date]
        .filter(Boolean)
        .join(' · '),
    };
  }

  if (name === 'contestado' || name === 'disputed inline') {
    const reason = pickNamed(parsed, ['motivo', 'reason']) || parsed.positional[0] || '';
    return {
      kind: 'inline-tag',
      label: isEn ? 'disputed' : 'contestado',
      title: reason || (isEn ? 'Factual claim disputed on talk page' : 'Afirmação contestada na discussão'),
    };
  }

  if (name === 'ver lista' || name === 'list see also') {
    const targets = parsed.positional.filter(Boolean);
    const namedTarget = pickNamed(parsed, ['lista', 'list', 'artigo', 'article']);
    return {
      kind: 'hatnote',
      variant: 'seealso',
      targets: targets.length > 0 ? targets : namedTarget ? [namedTarget] : [],
      text: isEn ? 'See related list:' : 'Ver também a lista:',
    };
  }

  if (name === 'redirecionamento de sobrenome' || name === 'r from surname') {
    const surname = pickNamed(parsed, ['sobrenome', 'surname']) || parsed.positional[0] || '';
    const target = pickNamed(parsed, ['destino', 'target']) || parsed.positional[1] || '';
    return {
      kind: 'hatnote',
      variant: 'redirect',
      targets: target ? [target] : [],
      text: isEn
        ? `Redirect from surname${surname ? ` "${surname}"` : ''}`
        : `Redirecionamento a partir do sobrenome${surname ? ` "${surname}"` : ''}`,
    };
  }

  if (name === 'redirecionamento de secao' || name === 'r to section') {
    const target = pickNamed(parsed, ['destino', 'target']) || parsed.positional[0] || '';
    const section = pickNamed(parsed, ['seção', 'secao', 'section']) || parsed.positional[1] || '';
    return {
      kind: 'hatnote',
      variant: 'redirect',
      targets: target ? [section ? `${target}#${section}` : target] : [],
      text: isEn ? 'Redirect to specific article section' : 'Redirecionamento para seção específica',
    };
  }

  if (name === 'redirecionamento de nome historico' || name === 'r from historic name') {
    const former = pickNamed(parsed, ['antigo', 'former']) || parsed.positional[0] || '';
    const current = pickNamed(parsed, ['atual', 'current']) || parsed.positional[1] || '';
    return {
      kind: 'hatnote',
      variant: 'redirect',
      targets: current ? [current] : [],
      text: isEn
        ? `Redirect from historic name${former ? ` "${former}"` : ''}`
        : `Redirecionamento de denominação histórica${former ? ` "${former}"` : ''}`,
    };
  }

  if (name === 'citar decreto' || name === 'cite decree') {
    const num = pickNamed(parsed, ['número', 'numero', 'number']) || '';
    const title = pickNamed(parsed, ['título', 'titulo', 'title']) || parsed.positional[0] || (isEn ? 'Official decree' : 'Ato normativo');
    const agency = pickNamed(parsed, ['órgão', 'orgao', 'agency', 'publisher']) || '';
    const date = pickNamed(parsed, ['data', 'date']) || '';
    const url = pickNamed(parsed, ['url', 'link']);
    return {
      kind: 'citation',
      title: num ? `${num} — ${title}` : title,
      publisher: agency || undefined,
      date: date || undefined,
      url: url || undefined,
      extra: isEn ? 'Official regulatory act' : 'Ato normativo oficial',
    };
  }

  if (name === 'citar manuscrito' || name === 'cite manuscript') {
    const title = pickNamed(parsed, ['título', 'titulo', 'title']) || parsed.positional[0] || (isEn ? 'Archival manuscript' : 'Manuscrito histórico');
    const author = pickNamed(parsed, ['autor', 'author']);
    const library = pickNamed(parsed, ['acervo', 'library', 'archive']) || '';
    const callnumber = pickNamed(parsed, ['cota', 'callnumber']) || '';
    const date = pickNamed(parsed, ['data', 'date']);
    return {
      kind: 'citation',
      title,
      author: author || undefined,
      publisher: library || undefined,
      date: date || undefined,
      extra: callnumber ? `${isEn ? 'Call no.' : 'Cota'}: ${callnumber}` : undefined,
    };
  }

  if (name === 'citar partitura' || name === 'cite sheet music') {
    const title = pickNamed(parsed, ['título', 'titulo', 'title']) || parsed.positional[0] || (isEn ? 'Musical score' : 'Partitura musical');
    const composer = pickNamed(parsed, ['compositor', 'composer', 'autor', 'author']);
    const publisher = pickNamed(parsed, ['editora', 'publisher']);
    const year = pickNamed(parsed, ['ano', 'year', 'data', 'date']);
    const ismn = pickNamed(parsed, ['ismn']) || '';
    return {
      kind: 'citation',
      title,
      author: composer || undefined,
      publisher: publisher || undefined,
      date: year || undefined,
      extra: ismn ? `ISMN ${ismn}` : undefined,
    };
  }

  if (name === 'citar boletim' || name === 'cite newsletter') {
    const title = pickNamed(parsed, ['título', 'titulo', 'title']) || parsed.positional[0] || (isEn ? 'Newsletter briefing' : 'Boletim informativo');
    const newsletter = pickNamed(parsed, ['boletim', 'newsletter']) || '';
    const publisher = pickNamed(parsed, ['entidade', 'publisher', 'órgão', 'orgao']);
    const date = pickNamed(parsed, ['data', 'date']);
    const url = pickNamed(parsed, ['url', 'link']);
    return {
      kind: 'citation',
      title,
      publisher: publisher || undefined,
      date: date || undefined,
      url: url || undefined,
      extra: newsletter || undefined,
    };
  }

  return null;
}

export interface DetectedAdminNotice {
  signature: string;
  canonicalKey: string;
  templateName: string;
  rawCall: string;
  kind: 'speedy-deletion' | 'admin-notice';
  label: string;
  details: string;
}

const SPEEDY_DELETION_KEYS = new Set<string>([
  'er',
  'eliminacao rapida',
  'speedy deletion',
  'speedy delete',
  'eliminacion rapida',
  'suppression immediate',
  'schnellloschantrag',
  'cancella subito',
  'db',
  'csd',
  'esr',
  'eliminacao semirapida',
  'eliminacao semirrápida',
  'proposta de eliminacao',
  'prod',
  'ec',
  'eliminacao por consenso',
  'pe',
  'afd',
  'eliminado',
  'deleted',
  'revisao de eliminacao',
  'deletion review',
  'sem conteudo',
]);

const NON_ALERT_ADMIN_PRESET_KEYS = new Set<string>([
  'boas vindas',
  'welcome',
  'documentacao',
  'documentation',
  'pagina de testes',
  'sandbox',
  'usuario ativo',
  'active user',
]);

const EXTRA_ADMIN_NOTICE_ALIASES: Record<string, string> = {
  'protected': 'Protegida',
  'semi protected': 'Semi-protegida',
  'semi protegida': 'Semi-protegida',
  'protegida': 'Protegida',
  'pagina protegida': 'Protegida',
  'protecao contra criacao': 'Proteção contra criação',
  'protecao criacao': 'Proteção contra criação',
  'salted': 'Proteção contra criação',
  'protecao em cascata': 'Proteção em cascata',
  'cascading protection': 'Proteção em cascata',
  'protecao de movimento': 'Proteção de movimento',
  'protecao de movimentacao': 'Proteção de movimentação',
  'move protection': 'Proteção de movimento',
  'protecao estendida': 'Proteção estendida',
  'extended confirmed': 'Proteção estendida',
  'protecao permanente': 'Proteção permanente',
  'protecao temporaria': 'Proteção temporária',
  'protecao completa': 'Proteção completa',
  'desprotegida': 'Desprotegida',
  'unprotected': 'Desprotegida',
  'aviso administrativo': 'Aviso administrativo',
  'admin notice': 'Aviso administrativo',
  'informacao administrativa': 'Informação administrativa',
  'info administrativa': 'Informação administrativa',
  'aviso admin': 'Aviso administrativo',
  'solicitacao administrativa': 'Solicitação administrativa',
  'admin help': 'Solicitação administrativa',
  'edit protected': 'Solicitação administrativa',
  'vda': 'VDA',
  'copyvio': 'VDA',
  'aviso vda': 'Aviso VDA',
  'uw copyright': 'Aviso VDA',
  'aviso coi': 'Aviso COI',
  'uw coi': 'Aviso COI',
  'vandalismo': 'Vandalismo',
  'uw vandalism': 'Vandalismo',
  'aviso spam': 'Aviso-spam',
  'uw spam': 'Aviso-spam',
  'aviso de remocao': 'Aviso de remoção',
  'aviso remocao': 'Aviso-remoção',
  'uw delete': 'Aviso de remoção',
  'guerra de edicoes': 'Guerra de edições',
  'edit war': 'Guerra de edições',
  'bloqueado': 'Bloqueado',
  'blocked': 'Bloqueado',
  'bloqueio indefinido': 'Bloqueio indefinido',
  'indef': 'Bloqueio indefinido',
  'revisao de bloqueio': 'Revisão de bloqueio',
  'unblock': 'Revisão de bloqueio',
  'fantoche': 'Fantoche',
  'sockpuppet': 'Fantoche',
  'spi': 'SPI',
  'checkuser': 'CheckUser',
  'bpv': 'BPV',
  'blp': 'BPV',
  'politica oficial': 'Política oficial',
  'policy': 'Política oficial',
  'recomendacao': 'Recomendação',
  'guideline': 'Recomendação',
  'mediacao': 'Mediação',
  'mediation': 'Mediação',
  'arbitragem': 'Arbitragem',
  'bot suspenso': 'Bot suspenso',
  'bot blocked': 'Bot suspenso',
  'predefinicao protegida': 'Predefinição protegida',
  'high use': 'Predefinição protegida',
  'aviso eliminacao': 'Aviso-eliminação',
  'aviso bloqueio': 'Aviso-bloqueio',
  'filtro de edicoes': 'Filtro de edições',
  'abusefilter': 'Filtro de edições',
  'fusao realizada': 'Fusão realizada',
  'merged': 'Fusão realizada',
  'supervisao': 'Supervisão',
  'oversight': 'Supervisão',
  'edicao remunerada': 'Edição remunerada',
  'paid': 'Edição remunerada',
  'eliminacao rapida': 'ER',
  'speedy deletion': 'ER',
  'speedy delete': 'ER',
  'eliminacion rapida': 'ER',
  'suppression immediate': 'ER',
  'schnellloschantrag': 'ER',
  'cancella subito': 'ER',
  'db': 'ER',
  'csd': 'ER',
  'esr': 'ESR',
  'prod': 'ESR',
  'ec': 'EC',
  'afd': 'EC',
};

const ADMIN_PRESET_LOOKUP: Map<
  string,
  { kind: 'speedy-deletion' | 'admin-notice'; label: string }
> = (() => {
  const map = new Map<string, { kind: 'speedy-deletion' | 'admin-notice'; label: string }>();

  for (const preset of WIKIPEDIA_TEMPLATE_PRESETS) {
    if (preset.category !== 'admin') continue;
    const ptBare = preset.name.replace(/^\{\{|\}\}$/g, '').trim();
    const ptNorm = normalizeTemplateKey(ptBare);
    if (NON_ALERT_ADMIN_PRESET_KEYS.has(ptNorm)) continue;

    const isSpeedy =
      preset.id === 'er' ||
      preset.id.startsWith('er-') ||
      preset.id === 'esr' ||
      preset.id === 'ec' ||
      preset.id === 'eliminado' ||
      SPEEDY_DELETION_KEYS.has(ptNorm) ||
      ptNorm.startsWith('er ');

    const entry = {
      kind: (isSpeedy ? 'speedy-deletion' : 'admin-notice') as
        | 'speedy-deletion'
        | 'admin-notice',
      label: ptBare,
    };

    if (ptNorm) {
      map.set(ptNorm, entry);
    }

    const enMatch = /^\{\{([^|}\n]+)/.exec(preset.snippetEn.trim());
    if (enMatch?.[1]) {
      const enNorm = normalizeTemplateKey(enMatch[1].trim());
      if (enNorm && !NON_ALERT_ADMIN_PRESET_KEYS.has(enNorm) && !map.has(enNorm)) {
        map.set(enNorm, entry);
      }
    }
  }

  for (const [aliasKey, label] of Object.entries(EXTRA_ADMIN_NOTICE_ALIASES)) {
    const norm = normalizeTemplateKey(aliasKey);
    const isSpeedy =
      SPEEDY_DELETION_KEYS.has(norm) ||
      norm.startsWith('er ') ||
      norm.startsWith('db ');
    if (!map.has(norm)) {
      map.set(norm, {
        kind: isSpeedy ? 'speedy-deletion' : 'admin-notice',
        label,
      });
    }
  }

  return map;
})();

function scanWikitextTemplates(content: string): ParsedTemplateCall[] {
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

export function extractAdministrativeNoticesFromContent(
  content: string
): DetectedAdminNotice[] {
  if (!content.trim()) return [];
  const calls = scanWikitextTemplates(content);
  const detected: DetectedAdminNotice[] = [];
  const seenSignatures = new Set<string>();

  for (const parsed of calls) {
    const rawNorm = parsed.normalizedName;
    const canonical =
      MULTILINGUAL_DIRECT_ALIAS_MAP[rawNorm] ?? rawNorm;
    if (NON_ALERT_ADMIN_PRESET_KEYS.has(canonical)) continue;

    let match = ADMIN_PRESET_LOOKUP.get(canonical) ?? ADMIN_PRESET_LOOKUP.get(rawNorm);

    if (!match) {
      if (
        canonical.startsWith('er ') ||
        canonical.startsWith('db ') ||
        canonical.startsWith('eliminacion rapida') ||
        canonical.startsWith('eliminacao rapida') ||
        canonical.startsWith('speedy delet')
      ) {
        match = {
          kind: 'speedy-deletion',
          label: extractTemplateBareName(parsed.name) || parsed.name,
        };
      } else if (
        canonical.startsWith('aviso admin') ||
        canonical.startsWith('informacao admin') ||
        canonical.startsWith('info admin') ||
        canonical.startsWith('admin notice') ||
        canonical.startsWith('protecao ') ||
        canonical.startsWith('bloqueio ') ||
        ((canonical === 'aviso' || canonical === 'notice' || canonical === 'ambox') &&
          ['alerta', 'alert', 'admin', 'administrativo', 'perigo'].includes(
            normalizeTemplateKey(
              pickNamed(parsed, ['tipo', 'type']) ?? ''
            )
          ))
      ) {
        match = {
          kind: 'admin-notice',
          label: extractTemplateBareName(parsed.name) || parsed.name,
        };
      }
    }

    if (!match) continue;

    const rule = pickNamed(parsed, ['regra', 'rule', 'criterio', 'critério']);
    const reason =
      pickNamed(parsed, [
        'motivo',
        'reason',
        'texto',
        'text',
        'mensagem',
        'body',
        'uso',
        'usage',
        'resultado',
        'result',
        'fonte',
        'source',
        'nivel',
        'nível',
        'level',
        'titulo',
        'título',
        'title',
      ]) ||
      parsed.positional[0] ||
      '';

    const details = [
      rule ? `Regra: ${rule}` : '',
      reason ? reason : '',
    ]
      .filter(Boolean)
      .join(' · ')
      .trim();

    const signature = `${match.kind}:${canonical}:${details.toLowerCase()}`;
    if (seenSignatures.has(signature)) continue;
    seenSignatures.add(signature);

    detected.push({
      signature,
      canonicalKey: canonical,
      templateName: `{{${extractTemplateBareName(parsed.name) || parsed.name}}}`,
      rawCall: parsed.raw,
      kind: match.kind,
      label: match.label,
      details,
    });
  }

  return detected;
}

export function diffDetectedAdminNotices(
  nextContent: string,
  previousContent = ''
): DetectedAdminNotice[] {
  const nextNotices = extractAdministrativeNoticesFromContent(nextContent);
  if (!previousContent.trim()) return nextNotices;

  const prevSignatures = new Set(
    extractAdministrativeNoticesFromContent(previousContent).map(
      (item) => item.signature
    )
  );

  return nextNotices.filter((item) => !prevSignatures.has(item.signature));
}

