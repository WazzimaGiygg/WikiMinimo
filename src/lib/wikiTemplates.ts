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

export function resolveBuiltInTemplate(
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
      'nome',
      'name',
      'nome completo',
      'full name',
      'official name',
      'nome oficial',
      'subtitulo',
      'subtitle',
      'imagem',
      'image',
      'foto',
      'logo',
      'capa',
      'legenda',
      'caption',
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
        rawName.includes('area protegida') ||
        rawName.includes('protected area') ||
        rawName.includes('parque')
      ) {
        return {
          defaultTitle: isEn
            ? 'Taxonomic & ecological record'
            : 'Classificação biológica e ambiental',
          headerLabel:
            rawName.includes('taxo') || rawName.includes('species')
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
        rawName.includes('musical artist')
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
        rawName.includes('subdivision')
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
        rawName.includes('doenca') ||
        rawName.includes('medical') ||
        rawName.includes('anatomia') ||
        rawName.includes('anatomy') ||
        rawName.includes('planeta') ||
        rawName.includes('planet') ||
        rawName.includes('missao espacial') ||
        rawName.includes('spaceflight')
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
        rawName.includes('station')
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
        rawName.includes('competicao esportiva') ||
        rawName.includes('campeonato') ||
        rawName.includes('sports league')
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
        rawName.includes('pintura') ||
        rawName.includes('artwork') ||
        rawName.includes('jornal') ||
        rawName.includes('newspaper') ||
        rawName.includes('emissora') ||
        rawName.includes('peca de teatro') ||
        rawName === 'infobox play' ||
        rawName.includes('quadrinhos') ||
        rawName.includes('comic') ||
        rawName.includes('podcast') ||
        rawName.includes('alimento') ||
        rawName.includes('food')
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
        rawName.includes('universidade') ||
        rawName.includes('university') ||
        rawName.includes('museu') ||
        rawName.includes('museum') ||
        rawName.includes('edificio') ||
        rawName.includes('building') ||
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
        rawName.includes('currency')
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
        'nome',
        'name',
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
      'nome nativo',
      'native name',
      'nome original',
      'original name',
    ]);
    const headerLabel =
      pickNamed(parsed, ['tipo info', 'header label']) || meta.headerLabel;
    const imageUrl = pickNamed(parsed, ['imagem', 'image', 'foto', 'logo', 'capa']);
    const imageCaption = pickNamed(parsed, [
      'legenda',
      'caption',
      'imagem legenda',
    ]);
    const footer = pickNamed(parsed, ['rodapé', 'rodape', 'footer', 'notas']);

    const isSectionKey = (rawKey: string): boolean => {
      const k = normalizeTemplateKey(rawKey);
      return (
        /^secao\d*$/.test(k) ||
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

  return null;
}
