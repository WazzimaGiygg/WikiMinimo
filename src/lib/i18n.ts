export type SupportedLangCode = 'PT' | 'EN' | 'ES' | 'FR' | 'DE' | 'IT';

export const SUPPORTED_LANGUAGES: { code: SupportedLangCode; label: string; locale: string }[] = [
  { code: 'PT', label: 'Português', locale: 'pt-BR' },
  { code: 'EN', label: 'English', locale: 'en-US' },
  { code: 'ES', label: 'Español', locale: 'es-ES' },
  { code: 'FR', label: 'Français', locale: 'fr-FR' },
  { code: 'DE', label: 'Deutsch', locale: 'de-DE' },
  { code: 'IT', label: 'Italiano', locale: 'it-IT' },
];

export interface UrlLanguageState {
  lang: string;
  hasExplicitUrlLang: boolean;
}

export function extractLanguageFromUrl(): UrlLanguageState {
  const combined = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  const segments = combined.split(/[/#?&]+/).filter(Boolean);
  const lastSegment = segments[segments.length - 1] ?? '';
  const match = /^idioma:([a-zA-Z]{2,10})$/i.exec(lastSegment);
  if (match) {
    return {
      lang: match[1].toUpperCase(),
      hasExplicitUrlLang: true,
    };
  }
  return {
    lang: 'PT',
    hasExplicitUrlLang: false,
  };
}

export function getLocaleForLang(lang: string): string {
  const upper = lang.toUpperCase();
  const found = SUPPORTED_LANGUAGES.find((l) => l.code === upper);
  return found?.locale ?? 'pt-BR';
}

export function getHtmlLangForCode(lang: string): string {
  const upper = lang.toUpperCase();
  if (upper === 'PT') return 'pt-BR';
  return upper.toLowerCase();
}

export interface TranslationMessages {
  subtitleFallback: string;
  signInWithGoogle: string;
  signingIn: string;
  signOut: string;
  noPagesTitle: string;
  noPagesLoggedOutBody: string;
  noPagesLoggedInBody: string;
  createFirstPage: string;
  homePage: string;
  newPage: string;
  importEnArticles: string;
  randomArticle: string;
  recentArticles: string;
  userPage: string;
  wikiAdmin: string;
  searchLabel: string;
  searchPlaceholder: string;
  navigationHeading: string;
  pagesHeading: string;
  languageHeading: string;
  allLanguages: string;
  filteringByLanguage: string;
  loading: string;
  loadingPages: string;
  noPagesYet: string;
  noPagesFound: string;
  articleIndex: string;
  recentArticlesSubtitle: string;
  noRecentArticles: string;
  readTab: string;
  sourceTab: string;
  editTab: string;
  historyTab: string;
  protectPage: string;
  unprotectPage: string;
  updatingProtection: string;
  pageProtectedNotice: string;
  pageUnprotectedNotice: string;
  deletePage: string;
  confirmDelete: string;
  deleting: string;
  cancel: string;
  fromMinimoWiki: string;
  authorLabel: string;
  lastEditedBy: string;
  onDate: string;
  protectedPage: string;
  protectedNotice: string;
  byLabel: string;
  updatedOn: string;
  summaryLabel: string;
  randomEmptyNotice: string;
  createRestrictedNotice: string;
  close: string;
  // Editor
  createNewPageTitle: string;
  editingPrefix: string;
  articleTitleLabel: string;
  articleTitlePlaceholder: string;
  articleLanguageLabel: string;
  writeCodeTab: string;
  sideBySideTab: string;
  previewTab: string;
  codeOnlyMode: string;
  formattedOnlyMode: string;
  copyCodeBtn: string;
  copiedBtn: string;
  backlinksHeading: string;
  mentionBtn: string;
  sectionBtn: string;
  boldBtn: string;
  italicBtn: string;
  linkBtn: string;
  imageBtn: string;
  imageUrlPlaceholder: string;
  imageCaptionPlaceholder: string;
  insertImageBtn: string;
  invalidImageUrlMsg: string;
  listBtn: string;
  codeBtn: string;
  templatesBtn: string;
  templatesPanelTitle: string;
  templatesCatNotices: string;
  templatesCatInfoboxes: string;
  templatesCatBoxes: string;
  templatesCatHatnotes: string;
  templatesCatCitations: string;
  templatesCatAdmin: string;
  templatesCatBots: string;
  templatesCatLocal: string;
  templatesEmptyLocal: string;
  templatesInsertHint: string;
  editorPlaceholder: string;
  nothingToPreview: string;
  linkHint: string;
  charactersLabel: string;
  editSummaryLabel: string;
  editSummaryCreatePlaceholder: string;
  editSummaryUpdatePlaceholder: string;
  saving: string;
  publishPage: string;
  saveChanges: string;
  // User page
  userPrefix: string;
  userProfileTab: string;
  userTalkTab: string;
  userEditHistoryTab: string;
  groupLabel: string;
  memberSince: string;
  pagesCreatedCount: string;
  editsRecordedCount: string;
  personalPageHeading: string;
  editBio: string;
  createBio: string;
  bioSaved: string;
  bioPlaceholder: string;
  saveUserPage: string;
  noBioYet: string;
  userTalkHeading: string;
  userTalkEmpty: string;
  newTalkTopicTitle: string;
  talkTopicPlaceholder: string;
  talkBodyPlaceholder: string;
  postMessage: string;
  postingMessage: string;
  deleteMessage: string;
  officialDecisionLabel: string;
  permanentRecordNote: string;
  userEditHistoryHeading: string;
  noUserEdits: string;
  actionCreate: string;
  actionEdit: string;
  actionRestore: string;
  columnArticle: string;
  columnAction: string;
  columnVersion: string;
  columnLanguage: string;
  columnSummary: string;
  columnDate: string;
  roleEditor: string;
  roleBureaucrat: string;
  roleAdmin: string;
  welcomeTitle: string;
  welcomeBody: string;
  // Categories
  categoriesLabel: string;
  categoryPrefix: string;
  categorySubtitlePrefix: string;
  noPagesInCategory: string;
  addCategoryBtn: string;
  categoryInputPlaceholder: string;
  articleCategoriesHeading: string;
  noArticleCategories: string;
  createPageInCategory: string;
  footerCategoriesLabel: string;
  // Privacy, LGPD, Marco Civil & GDPR
  privacyPolicyLink: string;
  termsMarcoCivilLink: string;
  cookiePreferencesLink: string;
  cookieBannerText: string;
  cookieAcceptEssential: string;
  cookieConfigureBtn: string;
  userPrivacyTab: string;
  userPrivacyHeading: string;
  userPrivacyIntro: string;
  exportMyDataBtn: string;
  exportMyDataDesc: string;
  deleteAccountHeading: string;
  deleteAccountDesc: string;
  deleteAccountBtn: string;
  confirmDeleteAccountBtn: string;
  deletingAccount: string;
  openPrivacyPolicyBtn: string;
  openTermsBtn: string;
  // User timed blocks
  blockedAccountTitle: string;
  blockedAccountNotice: string;
  blockedUntilLabel: string;
  blockedReasonLabel: string;
  blockedByLabel: string;
  // Extensions loader & pre-extension archive guard
  archiveBlockedTitle: string;
  archiveBlockedDesc: string;
  archiveBlockedReasonLabel: string;
  archiveRetryBtn: string;
  extensionsLoadingTitle: string;
  extensionsLoadingDesc: string;
  extensionsErrorTitle: string;
  extensionsErrorDesc: string;
  extensionsRetryBtn: string;
  privacyDataLgpdLink: string;
  // Themes
  themeHeading: string;
  themeGroupEditorial: string;
  themeGroupWindows: string;
  themeGroupGames: string;
  themeEditorial: string;
  themeArchival: string;
  themeSlate: string;
  themeDark: string;
  themeWin1: string;
  themeWin31: string;
  themeWin95: string;
  themeWin98: string;
  themeWinMe: string;
  themeWin2000: string;
  themeStardew: string;
  themeGenshin: string;
  themeRepo: string;
  themeHalflife: string;
  themeMario: string;
}

const PT: TranslationMessages = {
  subtitleFallback: 'De MinimoWiki, a enciclopédia mínima',
  signInWithGoogle: 'Entrar com Google',
  signingIn: 'Entrando...',
  signOut: 'Sair',
  noPagesTitle: 'Nenhuma página foi criada ainda',
  noPagesLoggedOutBody:
    'O MinimoWiki começa em branco. Faça login com sua conta Google no botão acima para começar a criar e organizar artigos.',
  noPagesLoggedInBody:
    'Este wiki ainda não possui artigos para o filtro atual. Crie uma nova página para iniciar o acervo colaborativo no Firebase.',
  createFirstPage: 'Criar primeira página',
  homePage: 'Página principal',
  newPage: 'Nova Página',
  importEnArticles: 'Importar Artigos',
  randomArticle: 'Artigo Aleatório',
  recentArticles: 'Artigos recentes',
  userPage: 'Página do usuário',
  wikiAdmin: 'Administração do Wiki',
  searchLabel: 'Pesquisar',
  searchPlaceholder: 'Buscar no MinimoWiki...',
  navigationHeading: 'Navegação',
  pagesHeading: 'Páginas',
  languageHeading: 'Idioma na URL',
  allLanguages: 'Todos',
  filteringByLanguage: 'Artigos filtrados pelo idioma',
  loading: 'Carregando...',
  loadingPages: 'Carregando páginas...',
  noPagesYet: 'Nenhuma página criada ainda.',
  noPagesFound: 'Nenhuma página encontrada.',
  articleIndex: 'Índice de artigos',
  recentArticlesSubtitle: 'Páginas ordenadas pela edição mais recente no MinimoWiki',
  noRecentArticles: 'Nenhum artigo publicado encontrado.',
  readTab: 'Ler',
  sourceTab: 'Código e formatado',
  editTab: 'Editar',
  historyTab: 'Ver histórico',
  protectPage: 'Proteger página',
  unprotectPage: 'Desproteger página',
  updatingProtection: 'Atualizando...',
  pageProtectedNotice:
    'Página protegida contra edições de editores comuns.',
  pageUnprotectedNotice:
    'Proteção removida. A página voltou a aceitar edições normais.',
  deletePage: 'Excluir página',
  confirmDelete: 'Confirmar exclusão',
  deleting: 'Excluindo...',
  cancel: 'Cancelar',
  fromMinimoWiki: 'De MinimoWiki',
  authorLabel: 'Autor',
  lastEditedBy: 'Última edição por',
  onDate: 'em',
  protectedPage: 'Página protegida',
  protectedNotice:
    'Esta página está protegida pela administração e só pode ser editada por administradores ou burocratas.',
  byLabel: 'Por',
  updatedOn: 'Atualizada em',
  summaryLabel: 'Resumo',
  randomEmptyNotice:
    'Ainda não existem páginas neste idioma para sortear. Crie um artigo para usar o Artigo Aleatório.',
  createRestrictedNotice:
    'A criação de novas páginas está restrita a administradores e burocratas no momento.',
  close: 'Fechar',
  createNewPageTitle: 'Criar nova página',
  editingPrefix: 'Editando',
  articleTitleLabel: 'Título do artigo',
  articleTitlePlaceholder: 'Ex.: História da Tipografia',
  articleLanguageLabel: 'Idioma do artigo',
  writeCodeTab: 'Editar código',
  sideBySideTab: 'Lado a lado',
  previewTab: 'Pré-visualizar',
  codeOnlyMode: 'Somente código',
  formattedOnlyMode: 'Somente formatado',
  copyCodeBtn: 'Copiar código',
  copiedBtn: 'Copiado!',
  backlinksHeading: 'Artigos que referenciam este artigo',
  mentionBtn: '@ Citar / Refs',
  sectionBtn: 'Seção',
  boldBtn: 'Negrito',
  italicBtn: 'Itálico',
  linkBtn: '[[Link]]',
  imageBtn: 'Imagem',
  imageUrlPlaceholder: 'https://exemplo.com/imagem.jpg',
  imageCaptionPlaceholder: 'Legenda ou descrição da imagem (opcional)',
  insertImageBtn: 'Inserir imagem',
  invalidImageUrlMsg: 'Informe uma URL externa válida iniciada por http:// ou https://.',
  listBtn: 'Lista',
  codeBtn: 'Código',
  templatesBtn: '{{ }} Predefinições',
  templatesPanelTitle: 'Predefinições da Wiki (estilo Wikipédia)',
  templatesCatNotices: 'Avisos & Manutenção',
  templatesCatInfoboxes: 'Infocaixas (Infobox)',
  templatesCatBoxes: 'Caixas & Formatação',
  templatesCatHatnotes: 'Remissivas & Notas',
  templatesCatCitations: 'Referências & Fontes',
  templatesCatAdmin: 'Administração',
  templatesCatBots: 'Bots',
  templatesCatLocal: 'Predefinições locais',
  templatesEmptyLocal:
    'Nenhuma página "Predefinição:Nome" foi criada neste idioma ainda. Crie uma página com o prefixo Predefinição: para reutilizá-la via {{Nome}}.',
  templatesInsertHint: 'Clique para inserir no editor e pré-visualizar',
  editorPlaceholder:
    'Escreva o conteúdo do artigo usando sintaxe Wiki (== Seção ==, [[Link interno]], ![Legenda](https://...), **negrito**, *itálico*)...',
  nothingToPreview: 'Nada para pré-visualizar ainda.',
  linkHint: 'Use [[Título]] para links internos e ![Legenda](https://...) para imagens externas',
  charactersLabel: 'caracteres',
  editSummaryLabel: 'Resumo da edição (opcional)',
  editSummaryCreatePlaceholder: 'Criação inicial da página',
  editSummaryUpdatePlaceholder: 'Descreva brevemente o que foi alterado',
  saving: 'Salvando...',
  publishPage: 'Publicar página',
  saveChanges: 'Salvar alterações',
  userPrefix: 'Usuário',
  userProfileTab: 'Página de usuário',
  userTalkTab: 'Discussão',
  userEditHistoryTab: 'Histórico de edições',
  groupLabel: 'Grupo',
  memberSince: 'Membro desde',
  pagesCreatedCount: 'páginas criadas',
  editsRecordedCount: 'edições registradas',
  personalPageHeading: 'Página pessoal',
  editBio: 'Editar apresentação',
  createBio: 'Criar apresentação',
  bioSaved: 'Apresentação atualizada com sucesso.',
  bioPlaceholder:
    'Escreva uma breve apresentação sobre você e seus interesses no MinimoWiki (suporta sintaxe Wiki, como [[links]] e **negrito**)...',
  saveUserPage: 'Salvar página do usuário',
  noBioYet: 'Esta página de usuário ainda não possui uma apresentação pessoal.',
  userTalkHeading: 'Página de discussão do usuário',
  userTalkEmpty: 'Nenhuma mensagem de discussão registrada ainda.',
  newTalkTopicTitle: 'Novo tópico na discussão',
  talkTopicPlaceholder: 'Assunto da mensagem',
  talkBodyPlaceholder: 'Escreva sua mensagem (suporta sintaxe Wiki)...',
  postMessage: 'Publicar na discussão',
  postingMessage: 'Publicando...',
  deleteMessage: 'Remover',
  officialDecisionLabel: 'Decisão administrativa',
  permanentRecordNote: 'Registro permanente (não removível)',
  userEditHistoryHeading: 'Histórico de edições do usuário',
  noUserEdits: 'Nenhuma edição registrada ainda.',
  actionCreate: 'Criação',
  actionEdit: 'Edição',
  actionRestore: 'Restauração',
  columnArticle: 'Artigo',
  columnAction: 'Ação',
  columnVersion: 'Versão',
  columnLanguage: 'Idioma',
  columnSummary: 'Resumo',
  columnDate: 'Data e hora',
  roleEditor: 'Editor',
  roleBureaucrat: 'Burocrata',
  roleAdmin: 'Administrador',
  welcomeTitle: 'Boas-vindas ao MinimoWiki!',
  welcomeBody:
    'Este é o seu primeiro acesso. Você já pode criar artigos em "Nova Página", conectar temas usando [[links internos]] e conferir sua mensagem de boas-vindas na aba Discussão da sua Página do usuário.',
  categoriesLabel: 'Categorias',
  categoryPrefix: 'Categoria',
  categorySubtitlePrefix: 'Páginas vinculadas a esta categoria',
  noPagesInCategory: 'Nenhuma página vinculada a esta categoria ainda.',
  addCategoryBtn: 'Adicionar categoria',
  categoryInputPlaceholder: 'Nome da categoria (ex.: Tecnologia)',
  articleCategoriesHeading: 'Categorias do artigo',
  noArticleCategories: 'Nenhuma categoria vinculada.',
  createPageInCategory: 'Criar página nesta categoria',
  footerCategoriesLabel: 'Categorias',
  privacyPolicyLink: 'Privacidade (LGPD / RGPD)',
  termsMarcoCivilLink: 'Termos e Marco Civil',
  cookiePreferencesLink: 'Preferências de armazenamento',
  cookieBannerText:
    'O MinimoWiki utiliza apenas armazenamento técnico essencial (sessão Google/Firebase e preferências de idioma), sem cookies de publicidade ou rastreamento, em conformidade com a LGPD, o Marco Civil da Internet e o RGPD europeu.',
  cookieAcceptEssential: 'Entendido (apenas essenciais)',
  cookieConfigureBtn: 'Detalhes e Privacidade',
  userPrivacyTab: 'Privacidade e Dados',
  userPrivacyHeading: 'Seus direitos e dados pessoais (LGPD / RGPD)',
  userPrivacyIntro:
    'Consulte os dados vinculados à sua conta, exporte uma cópia portátil em JSON ou solicite a exclusão do seu perfil privado.',
  exportMyDataBtn: 'Exportar meus dados (JSON)',
  exportMyDataDesc:
    'Baixa um arquivo JSON com seu perfil privado, cargo, histórico de edições, mensagens de discussão e artigos de sua autoria.',
  deleteAccountHeading: 'Exclusão de perfil e conta (Direito ao apagamento)',
  deleteAccountDesc:
    'Remove seu registro de perfil privado (/users) com nome e e-mail e encerra sua conta de acesso. Contribuições colaborativas já publicadas permanecem preservadas no histórico editorial para integridade do Wiki, podendo ter remoção avaliada pelo canal de suporte.',
  deleteAccountBtn: 'Excluir minha conta e perfil',
  confirmDeleteAccountBtn: 'Confirmar exclusão definitiva',
  deletingAccount: 'Excluindo conta...',
  openPrivacyPolicyBtn: 'Ler Política de Privacidade',
  openTermsBtn: 'Ler Termos e Marco Civil',
  blockedAccountTitle: 'Conta bloqueada temporariamente',
  blockedAccountNotice:
    'Sua conta está impedida de criar, editar ou excluir artigos e publicar mensagens de discussão até o término do prazo abaixo.',
  blockedUntilLabel: 'Bloqueio válido até',
  blockedReasonLabel: 'Motivo',
  blockedByLabel: 'Aplicado por',
  archiveBlockedTitle:
    'Acesso bloqueado pela proteção de rede (Wayback Machine / Wikimedia)',
  archiveBlockedDesc:
    'A restrição de acesso foi acionada antes do carregamento das extensões do MinimoWiki. O acesso via Wayback Machine (Internet Archive), faixas de IP da Wikimedia Foundation ou serviços automáticos de arquivamento e rastreamento não é permitido.',
  archiveBlockedReasonLabel: 'Motivo detectado',
  archiveRetryBtn: 'Verificar proteção novamente',
  extensionsLoadingTitle: 'Carregando extensões do MinimoWiki...',
  extensionsLoadingDesc:
    'Aguarde enquanto o sistema verifica e carrega as extensões configuradas pela administração antes de liberar o acesso ao site.',
  extensionsErrorTitle: 'Não foi possível carregar as extensões',
  extensionsErrorDesc:
    'O acesso ao MinimoWiki exige o carregamento prévio das extensões do sistema. Tente novamente em instantes.',
  extensionsRetryBtn: 'Tentar carregar novamente',
  privacyDataLgpdLink: 'Privacidade e Dados (LGPD)',
  themeHeading: 'Tema visual',
  themeGroupEditorial: 'Editoriais',
  themeGroupWindows: 'Windows Clássico',
  themeGroupGames: 'Jogos & Universos',
  themeEditorial: 'Branco Editorial',
  themeArchival: 'Papel Arquivístico',
  themeSlate: 'Ardósia Clássica',
  themeDark: 'Noturno (Tinta)',
  themeWin1: 'Windows 1.0 (1985)',
  themeWin31: 'Windows 3.1 (1992)',
  themeWin95: 'Windows 95',
  themeWin98: 'Windows 98',
  themeWinMe: 'Windows Me',
  themeWin2000: 'Windows 2000',
  themeStardew: 'Stardew Valley',
  themeGenshin: 'Genshin Impact',
  themeRepo: 'R.E.P.O.',
  themeHalflife: 'Half-Life',
  themeMario: 'Super Mario World',
};

const EN: TranslationMessages = {
  subtitleFallback: 'From MinimoWiki, the minimal encyclopedia',
  signInWithGoogle: 'Sign in with Google',
  signingIn: 'Signing in...',
  signOut: 'Sign out',
  noPagesTitle: 'No pages have been created yet',
  noPagesLoggedOutBody:
    'MinimoWiki starts blank. Sign in with your Google account above to start creating and organizing articles.',
  noPagesLoggedInBody:
    'This wiki has no articles matching the active filter yet. Create a new page to start the collaborative archive.',
  createFirstPage: 'Create first page',
  homePage: 'Main page',
  newPage: 'New Page',
  importEnArticles: 'Import Articles',
  randomArticle: 'Random Article',
  recentArticles: 'Recent articles',
  userPage: 'User page',
  wikiAdmin: 'Wiki Administration',
  searchLabel: 'Search',
  searchPlaceholder: 'Search MinimoWiki...',
  navigationHeading: 'Navigation',
  pagesHeading: 'Pages',
  languageHeading: 'URL Language',
  allLanguages: 'All',
  filteringByLanguage: 'Articles filtered by language',
  loading: 'Loading...',
  loadingPages: 'Loading pages...',
  noPagesYet: 'No pages created yet.',
  noPagesFound: 'No pages found.',
  articleIndex: 'Article index',
  recentArticlesSubtitle: 'Pages sorted by most recent edit on MinimoWiki',
  noRecentArticles: 'No published articles found.',
  readTab: 'Read',
  sourceTab: 'Code & formatted',
  editTab: 'Edit',
  historyTab: 'View history',
  protectPage: 'Protect page',
  unprotectPage: 'Unprotect page',
  updatingProtection: 'Updating...',
  pageProtectedNotice:
    'Page protected against edits by standard editors.',
  pageUnprotectedNotice:
    'Protection removed. Standard editing is enabled again.',
  deletePage: 'Delete page',
  confirmDelete: 'Confirm deletion',
  deleting: 'Deleting...',
  cancel: 'Cancel',
  fromMinimoWiki: 'From MinimoWiki',
  authorLabel: 'Author',
  lastEditedBy: 'Last edited by',
  onDate: 'on',
  protectedPage: 'Protected page',
  protectedNotice:
    'This page is protected by administration and can only be edited by administrators or bureaucrats.',
  byLabel: 'By',
  updatedOn: 'Updated on',
  summaryLabel: 'Summary',
  randomEmptyNotice:
    'There are no pages in this language yet to pick at random. Create an article first.',
  createRestrictedNotice:
    'Creating new pages is currently restricted to administrators and bureaucrats.',
  close: 'Close',
  createNewPageTitle: 'Create new page',
  editingPrefix: 'Editing',
  articleTitleLabel: 'Article title',
  articleTitlePlaceholder: 'e.g., History of Typography',
  articleLanguageLabel: 'Article language',
  writeCodeTab: 'Edit source',
  sideBySideTab: 'Side by side',
  previewTab: 'Preview',
  codeOnlyMode: 'Code only',
  formattedOnlyMode: 'Formatted only',
  copyCodeBtn: 'Copy code',
  copiedBtn: 'Copied!',
  backlinksHeading: 'Articles referencing this page',
  mentionBtn: '@ Cite / Refs',
  sectionBtn: 'Section',
  boldBtn: 'Bold',
  italicBtn: 'Italic',
  linkBtn: '[[Link]]',
  imageBtn: 'Image',
  imageUrlPlaceholder: 'https://example.com/image.jpg',
  imageCaptionPlaceholder: 'Image caption or alt text (optional)',
  insertImageBtn: 'Insert image',
  invalidImageUrlMsg: 'Enter a valid external URL starting with http:// or https://.',
  listBtn: 'List',
  codeBtn: 'Code',
  templatesBtn: '{{ }} Templates',
  templatesPanelTitle: 'Wiki Templates (Wikipedia presets)',
  templatesCatNotices: 'Notices & Cleanup',
  templatesCatInfoboxes: 'Infoboxes',
  templatesCatBoxes: 'Boxes & Formatting',
  templatesCatHatnotes: 'Hatnotes',
  templatesCatCitations: 'Citations & Refs',
  templatesCatAdmin: 'Administration',
  templatesCatBots: 'Bots',
  templatesCatLocal: 'Local templates',
  templatesEmptyLocal:
    'No "Predefinição:Name" or "Template:Name" page exists in this language yet.',
  templatesInsertHint: 'Click any preset to insert at cursor',
  editorPlaceholder:
    'Write article content using Wiki syntax (== Section ==, [[Internal link]], ![Caption](https://...), **bold**, *italic*)...',
  nothingToPreview: 'Nothing to preview yet.',
  linkHint: 'Use [[Title]] for internal links and ![Caption](https://...) for external images',
  charactersLabel: 'characters',
  editSummaryLabel: 'Edit summary (optional)',
  editSummaryCreatePlaceholder: 'Initial page creation',
  editSummaryUpdatePlaceholder: 'Briefly describe your changes',
  saving: 'Saving...',
  publishPage: 'Publish page',
  saveChanges: 'Save changes',
  userPrefix: 'User',
  userProfileTab: 'User page',
  userTalkTab: 'Talk',
  userEditHistoryTab: 'Edit history',
  groupLabel: 'Group',
  memberSince: 'Member since',
  pagesCreatedCount: 'pages created',
  editsRecordedCount: 'recorded edits',
  personalPageHeading: 'Personal page',
  editBio: 'Edit presentation',
  createBio: 'Create presentation',
  bioSaved: 'Presentation updated successfully.',
  bioPlaceholder:
    'Write a short introduction about yourself on MinimoWiki (supports Wiki syntax like [[links]] and **bold**)...',
  saveUserPage: 'Save user page',
  noBioYet: 'This user page does not have a personal presentation yet.',
  userTalkHeading: 'User talk page',
  userTalkEmpty: 'No discussion messages posted yet.',
  newTalkTopicTitle: 'New discussion topic',
  talkTopicPlaceholder: 'Message subject',
  talkBodyPlaceholder: 'Write your message (supports Wiki syntax)...',
  postMessage: 'Post to talk page',
  postingMessage: 'Posting...',
  deleteMessage: 'Remove',
  officialDecisionLabel: 'Administrative decision',
  permanentRecordNote: 'Permanent record (cannot be removed)',
  userEditHistoryHeading: 'User edit history',
  noUserEdits: 'No edits recorded yet.',
  actionCreate: 'Create',
  actionEdit: 'Edit',
  actionRestore: 'Restore',
  columnArticle: 'Article',
  columnAction: 'Action',
  columnVersion: 'Version',
  columnLanguage: 'Language',
  columnSummary: 'Summary',
  columnDate: 'Date and time',
  roleEditor: 'Editor',
  roleBureaucrat: 'Bureaucrat',
  roleAdmin: 'Administrator',
  welcomeTitle: 'Welcome to MinimoWiki!',
  welcomeBody:
    'This is your first sign-in. You can create articles via "New Page", connect topics with [[internal links]], and view your welcome message in the Talk tab of your User page.',
  categoriesLabel: 'Categories',
  categoryPrefix: 'Category',
  categorySubtitlePrefix: 'Pages linked to this category',
  noPagesInCategory: 'No pages linked to this category yet.',
  addCategoryBtn: 'Add category',
  categoryInputPlaceholder: 'Category name (e.g., Technology)',
  articleCategoriesHeading: 'Article categories',
  noArticleCategories: 'No categories assigned.',
  createPageInCategory: 'Create page in this category',
  footerCategoriesLabel: 'Categories',
  privacyPolicyLink: 'Privacy (GDPR / LGPD)',
  termsMarcoCivilLink: 'Terms & Marco Civil',
  cookiePreferencesLink: 'Storage preferences',
  cookieBannerText:
    'MinimoWiki uses strictly necessary technical storage only (Google/Firebase authentication session and language preferences), with no advertising or tracking cookies, in compliance with EU GDPR, Brazil LGPD, and Marco Civil da Internet.',
  cookieAcceptEssential: 'Accept essential only',
  cookieConfigureBtn: 'Privacy & Details',
  userPrivacyTab: 'Privacy & Data',
  userPrivacyHeading: 'Your personal data & rights (GDPR / LGPD)',
  userPrivacyIntro:
    'Review the personal data associated with your account, download a portable JSON export, or erase your private profile.',
  exportMyDataBtn: 'Export my data (JSON)',
  exportMyDataDesc:
    'Downloads a JSON file containing your private profile, role, edit history, talk messages, and authored articles.',
  deleteAccountHeading: 'Account & profile erasure (Right to be forgotten)',
  deleteAccountDesc:
    'Deletes your private profile record (name and email) and removes your sign-in account. Published collaborative wiki revisions remain in editorial history for encyclopedia integrity and may be reviewed via our support channel.',
  deleteAccountBtn: 'Delete my account and profile',
  confirmDeleteAccountBtn: 'Confirm permanent deletion',
  deletingAccount: 'Deleting account...',
  openPrivacyPolicyBtn: 'Read Privacy Policy',
  openTermsBtn: 'Read Terms & Legal Notice',
  blockedAccountTitle: 'Account temporarily blocked',
  blockedAccountNotice:
    'Your account is temporarily restricted from creating, editing, or deleting articles and posting talk messages until the expiration time below.',
  blockedUntilLabel: 'Blocked until',
  blockedReasonLabel: 'Reason',
  blockedByLabel: 'Applied by',
  archiveBlockedTitle:
    'Access blocked by network protection (Wayback Machine / Wikimedia)',
  archiveBlockedDesc:
    'Access restriction triggered before loading MinimoWiki extensions. Access from the Wayback Machine (Internet Archive), Wikimedia Foundation IP ranges, or automated archiving and tracking services is blocked.',
  archiveBlockedReasonLabel: 'Detected reason',
  archiveRetryBtn: 'Re-verify protection',
  extensionsLoadingTitle: 'Loading MinimoWiki extensions...',
  extensionsLoadingDesc:
    'Please wait while system extensions configured by site administration are loaded before entering the wiki.',
  extensionsErrorTitle: 'Unable to load site extensions',
  extensionsErrorDesc:
    'Site entry requires loading system extensions first. Please try again.',
  extensionsRetryBtn: 'Retry loading extensions',
  privacyDataLgpdLink: 'Privacy & Data (GDPR / LGPD)',
  themeHeading: 'Visual theme',
  themeGroupEditorial: 'Editorial',
  themeGroupWindows: 'Classic Windows',
  themeGroupGames: 'Games & Worlds',
  themeEditorial: 'Editorial White',
  themeArchival: 'Archival Cream',
  themeSlate: 'Classic Slate',
  themeDark: 'Night Ink (Dark)',
  themeWin1: 'Windows 1.0 (1985)',
  themeWin31: 'Windows 3.1 (1992)',
  themeWin95: 'Windows 95',
  themeWin98: 'Windows 98',
  themeWinMe: 'Windows Me',
  themeWin2000: 'Windows 2000',
  themeStardew: 'Stardew Valley',
  themeGenshin: 'Genshin Impact',
  themeRepo: 'R.E.P.O.',
  themeHalflife: 'Half-Life',
  themeMario: 'Super Mario World',
};

const ES: TranslationMessages = {
  ...EN,
  subtitleFallback: 'De MinimoWiki, la enciclopedia mínima',
  signInWithGoogle: 'Iniciar sesión con Google',
  signingIn: 'Iniciando sesión...',
  signOut: 'Salir',
  noPagesTitle: 'Aún no se ha creado ninguna página',
  noPagesLoggedOutBody:
    'MinimoWiki comienza en blanco. Inicia sesión con tu cuenta de Google arriba para comenzar a crear y organizar artículos.',
  noPagesLoggedInBody:
    'Este wiki aún no tiene artículos para el filtro actual. Crea una nueva página para iniciar el archivo colaborativo.',
  createFirstPage: 'Crear primera página',
  homePage: 'Página principal',
  newPage: 'Nueva Página',
  importEnArticles: 'Importar artículos',
  randomArticle: 'Artículo Aleatorio',
  recentArticles: 'Artículos recientes',
  userPage: 'Página de usuario',
  wikiAdmin: 'Administración del Wiki',
  searchLabel: 'Buscar',
  searchPlaceholder: 'Buscar en MinimoWiki...',
  navigationHeading: 'Navegación',
  pagesHeading: 'Páginas',
  languageHeading: 'Idioma en la URL',
  allLanguages: 'Todos',
  filteringByLanguage: 'Artículos filtrados por idioma',
  loading: 'Cargando...',
  loadingPages: 'Cargando páginas...',
  noPagesYet: 'Aún no hay páginas creadas.',
  noPagesFound: 'No se encontraron páginas.',
  articleIndex: 'Índice de artículos',
  recentArticlesSubtitle: 'Páginas ordenadas por la edición más reciente',
  noRecentArticles: 'No se encontraron artículos publicados.',
  readTab: 'Leer',
  sourceTab: 'Código y formato',
  editTab: 'Editar',
  historyTab: 'Ver historial',
  protectPage: 'Proteger página',
  unprotectPage: 'Desproteger página',
  updatingProtection: 'Actualizando...',
  deletePage: 'Eliminar página',
  confirmDelete: 'Confirmar eliminación',
  deleting: 'Eliminando...',
  cancel: 'Cancelar',
  fromMinimoWiki: 'De MinimoWiki',
  authorLabel: 'Autor',
  lastEditedBy: 'Última edición por',
  onDate: 'el',
  protectedPage: 'Página protegida',
  byLabel: 'Por',
  updatedOn: 'Actualizada el',
  summaryLabel: 'Resumen',
  close: 'Cerrar',
  createNewPageTitle: 'Crear nueva página',
  editingPrefix: 'Editando',
  articleTitleLabel: 'Título del artículo',
  articleLanguageLabel: 'Idioma del artículo',
  writeCodeTab: 'Editar código',
  sideBySideTab: 'Lado a lado',
  previewTab: 'Previsualizar',
  codeOnlyMode: 'Solo código',
  formattedOnlyMode: 'Solo formato',
  copyCodeBtn: 'Copiar código',
  copiedBtn: '¡Copiado!',
  backlinksHeading: 'Artículos que referencian esta página',
  mentionBtn: '@ Citar / Refs',
  templatesBtn: '{{ }} Plantillas',
  templatesPanelTitle: 'Plantillas de Wiki (estilo Wikipedia)',
  templatesCatNotices: 'Avisos y mantenimiento',
  templatesCatInfoboxes: 'Infocaixas (Infobox)',
  templatesCatBoxes: 'Cajas y formato',
  templatesCatHatnotes: 'Notas remissivas',
  templatesCatCitations: 'Citas y referencias',
  templatesCatAdmin: 'Administración',
  templatesCatBots: 'Bots',
  templatesCatLocal: 'Plantillas locales',
  publishPage: 'Publicar página',
  saveChanges: 'Guardar cambios',
  userPrefix: 'Usuario',
  userProfileTab: 'Página de usuario',
  userTalkTab: 'Discusión',
  userEditHistoryTab: 'Historial de ediciones',
  groupLabel: 'Grupo',
  memberSince: 'Miembro desde',
  pagesCreatedCount: 'páginas creadas',
  editsRecordedCount: 'ediciones registradas',
  personalPageHeading: 'Página personal',
  userTalkHeading: 'Página de discusión del usuario',
  userTalkEmpty: 'Aún no hay mensajes de discusión.',
  newTalkTopicTitle: 'Nuevo tema de discusión',
  postMessage: 'Publicar en discusión',
  officialDecisionLabel: 'Decisión administrativa',
  permanentRecordNote: 'Registro permanente (no eliminable)',
  userEditHistoryHeading: 'Historial de ediciones del usuario',
  noUserEdits: 'Aún no hay ediciones registradas.',
  actionCreate: 'Creación',
  actionEdit: 'Edición',
  actionRestore: 'Restauración',
  columnArticle: 'Artículo',
  columnAction: 'Acción',
  columnVersion: 'Versión',
  columnLanguage: 'Idioma',
  columnSummary: 'Resumen',
  columnDate: 'Fecha y hora',
  roleEditor: 'Editor',
  roleBureaucrat: 'Burócrata',
  roleAdmin: 'Administrador',
  welcomeTitle: '¡Te damos la bienvenida a MinimoWiki!',
  welcomeBody:
    'Este es tu primer inicio de sesión. Ya puedes crear artículos en "Nueva Página", conectar temas usando [[enlaces internos]] y revisar tu mensaje de bienvenida en la pestaña Discusión de tu Página de usuario.',
  categoriesLabel: 'Categorías',
  categoryPrefix: 'Categoría',
  categorySubtitlePrefix: 'Páginas vinculadas a esta categoría',
  noPagesInCategory: 'Aún no hay páginas vinculadas a esta categoría.',
  addCategoryBtn: 'Añadir categoría',
  createPageInCategory: 'Crear página en esta categoría',
  footerCategoriesLabel: 'Categorías',
  privacyPolicyLink: 'Privacidad (RGPD / LGPD)',
  termsMarcoCivilLink: 'Términos y Marco Civil',
  cookiePreferencesLink: 'Preferencias de almacenamiento',
  userPrivacyTab: 'Privacidad y Datos',
  exportMyDataBtn: 'Exportar mis datos (JSON)',
  deleteAccountBtn: 'Eliminar mi cuenta y perfil',
  blockedAccountTitle: 'Cuenta bloqueada temporalmente',
  blockedUntilLabel: 'Bloqueo válido hasta',
  blockedReasonLabel: 'Motivo',
  archiveBlockedTitle:
    'Acceso bloqueado por la protección de red (Wayback Machine / Wikimedia)',
  archiveRetryBtn: 'Verificar protección de nuevo',
  extensionsLoadingTitle: 'Cargando extensiones de MinimoWiki...',
  extensionsErrorTitle: 'No se pudieron cargar las extensiones',
  extensionsRetryBtn: 'Reintentar carga',
  privacyDataLgpdLink: 'Privacidad y Datos (RGPD / LGPD)',
  themeHeading: 'Tema visual',
  themeGroupEditorial: 'Editoriales',
  themeGroupWindows: 'Windows Clásico',
  themeGroupGames: 'Juegos y Universos',
  themeEditorial: 'Blanco Editorial',
  themeArchival: 'Papel de Archivo',
  themeSlate: 'Pizarra Clásica',
  themeDark: 'Nocturno (Tinta)',
  themeWin1: 'Windows 1.0 (1985)',
  themeWin31: 'Windows 3.1 (1992)',
  themeWin95: 'Windows 95',
  themeWin98: 'Windows 98',
  themeWinMe: 'Windows Me',
  themeWin2000: 'Windows 2000',
  themeStardew: 'Stardew Valley',
  themeGenshin: 'Genshin Impact',
  themeRepo: 'R.E.P.O.',
  themeHalflife: 'Half-Life',
  themeMario: 'Super Mario World',
};

const FR: TranslationMessages = {
  ...EN,
  subtitleFallback: 'De MinimoWiki, l’encyclopédie minimale',
  signInWithGoogle: 'Se connecter avec Google',
  signingIn: 'Connexion...',
  signOut: 'Déconnexion',
  noPagesTitle: 'Aucune page n’a encore été créée',
  noPagesLoggedOutBody:
    'MinimoWiki commence à blanc. Connectez-vous avec votre compte Google ci-dessus pour créer et organiser des articles.',
  createFirstPage: 'Créer la première page',
  homePage: 'Accueil',
  newPage: 'Nouvelle Page',
  importEnArticles: 'Importer des articles',
  randomArticle: 'Article Aléatoire',
  recentArticles: 'Articles récents',
  userPage: 'Page utilisateur',
  wikiAdmin: 'Administration du Wiki',
  searchLabel: 'Rechercher',
  searchPlaceholder: 'Rechercher dans MinimoWiki...',
  navigationHeading: 'Navigation',
  pagesHeading: 'Pages',
  languageHeading: 'Langue dans l’URL',
  allLanguages: 'Toutes',
  filteringByLanguage: 'Articles filtrés par langue',
  loading: 'Chargement...',
  loadingPages: 'Chargement des pages...',
  articleIndex: 'Index des articles',
  readTab: 'Lire',
  sourceTab: 'Code et rendu',
  editTab: 'Modifier',
  writeCodeTab: 'Code source',
  sideBySideTab: 'Côte à côte',
  previewTab: 'Aperçu',
  codeOnlyMode: 'Code seul',
  formattedOnlyMode: 'Rendu seul',
  copyCodeBtn: 'Copier le code',
  copiedBtn: 'Copié !',
  backlinksHeading: 'Articles référençant cette page',
  mentionBtn: '@ Citer / Réfs',
  templatesBtn: '{{ }} Modèles',
  templatesPanelTitle: 'Modèles Wiki (préréglages Wikipédia)',
  historyTab: 'Voir l’historique',
  protectPage: 'Protéger la page',
  unprotectPage: 'Déprotéger la page',
  updatingProtection: 'Mise à jour...',
  deletePage: 'Supprimer',
  confirmDelete: 'Confirmer',
  cancel: 'Annuler',
  fromMinimoWiki: 'De MinimoWiki',
  userPrefix: 'Utilisateur',
  userProfileTab: 'Page utilisateur',
  userTalkTab: 'Discussion',
  userEditHistoryTab: 'Historique des modifications',
  userTalkHeading: 'Page de discussion utilisateur',
  officialDecisionLabel: 'Décision administrative',
  permanentRecordNote: 'Registre permanent (non supprimable)',
  userEditHistoryHeading: 'Historique des modifications',
  actionCreate: 'Création',
  actionEdit: 'Modification',
  actionRestore: 'Restauration',
  roleBureaucrat: 'Bureaucrate',
  roleAdmin: 'Administrateur',
  welcomeTitle: 'Bienvenue sur MinimoWiki !',
  welcomeBody:
    'Ceci est votre première connexion. Vous pouvez créer des articles via « Nouvelle Page » et consulter votre message de bienvenue dans l’onglet Discussion de votre Page utilisateur.',
  categoriesLabel: 'Catégories',
  categoryPrefix: 'Catégorie',
  footerCategoriesLabel: 'Catégories',
  privacyPolicyLink: 'Confidentialité (RGPD / LGPD)',
  termsMarcoCivilLink: 'Conditions et Marco Civil',
  cookiePreferencesLink: 'Préférences de stockage',
  userPrivacyTab: 'Confidentialité et Données',
  exportMyDataBtn: 'Exporter mes données (JSON)',
  deleteAccountBtn: 'Supprimer mon compte et profil',
  blockedAccountTitle: 'Compte temporairement bloqué',
  blockedUntilLabel: 'Bloqué jusqu’au',
  blockedReasonLabel: 'Motif',
  archiveBlockedTitle:
    'Accès bloqué par la protection réseau (Wayback Machine / Wikimedia)',
  archiveRetryBtn: 'Vérifier à nouveau',
  extensionsLoadingTitle: 'Chargement des extensions MinimoWiki...',
  extensionsErrorTitle: 'Impossible de charger les extensions',
  extensionsRetryBtn: 'Réessayer',
  privacyDataLgpdLink: 'Confidentialité et Données (RGPD)',
  themeHeading: 'Thème visuel',
  themeGroupEditorial: 'Éditoriaux',
  themeGroupWindows: 'Windows Classique',
  themeGroupGames: 'Jeux & Univers',
  themeEditorial: 'Blanc Éditorial',
  themeArchival: 'Papier d’Archive',
  themeSlate: 'Ardoise Classique',
  themeDark: 'Encre Nocturne (Sombre)',
  themeWin1: 'Windows 1.0 (1985)',
  themeWin31: 'Windows 3.1 (1992)',
  themeWin95: 'Windows 95',
  themeWin98: 'Windows 98',
  themeWinMe: 'Windows Me',
  themeWin2000: 'Windows 2000',
  themeStardew: 'Stardew Valley',
  themeGenshin: 'Genshin Impact',
  themeRepo: 'R.E.P.O.',
  themeHalflife: 'Half-Life',
  themeMario: 'Super Mario World',
};

const DE: TranslationMessages = {
  ...EN,
  subtitleFallback: 'Aus MinimoWiki, der minimalen Enzyklopädie',
  signInWithGoogle: 'Mit Google anmelden',
  signingIn: 'Anmelden...',
  signOut: 'Abmelden',
  noPagesTitle: 'Es wurden noch keine Seiten erstellt',
  createFirstPage: 'Erste Seite erstellen',
  homePage: 'Hauptseite',
  newPage: 'Neue Seite',
  importEnArticles: 'Artikel importieren',
  randomArticle: 'Zufälliger Artikel',
  recentArticles: 'Neueste Artikel',
  userPage: 'Benutzerseite',
  wikiAdmin: 'Wiki-Administration',
  searchLabel: 'Suchen',
  searchPlaceholder: 'MinimoWiki durchsuchen...',
  navigationHeading: 'Navigation',
  pagesHeading: 'Seiten',
  languageHeading: 'URL-Sprache',
  allLanguages: 'Alle',
  filteringByLanguage: 'Artikel gefiltert nach Sprache',
  readTab: 'Lesen',
  sourceTab: 'Quelltext & Ansicht',
  editTab: 'Bearbeiten',
  writeCodeTab: 'Quelltext',
  sideBySideTab: 'Nebeneinander',
  previewTab: 'Vorschau',
  codeOnlyMode: 'Nur Quelltext',
  formattedOnlyMode: 'Nur formatiert',
  copyCodeBtn: 'Quelltext kopieren',
  copiedBtn: 'Kopiert!',
  backlinksHeading: 'Artikel, die auf diese Seite verweisen',
  mentionBtn: '@ Erwähnen / Verweise',
  templatesBtn: '{{ }} Vorlagen',
  templatesPanelTitle: 'Wiki-Vorlagen (Wikipedia-Stil)',
  historyTab: 'Versionsgeschichte',
  cancel: 'Abbrechen',
  userPrefix: 'Benutzer',
  userProfileTab: 'Benutzerseite',
  userTalkTab: 'Diskussion',
  userEditHistoryTab: 'Bearbeitungsverlauf',
  userTalkHeading: 'Benutzer-Diskussionsseite',
  officialDecisionLabel: 'Verwaltungsentscheidung',
  permanentRecordNote: 'Dauerhafter Eintrag (nicht entfernbar)',
  userEditHistoryHeading: 'Bearbeitungsverlauf des Benutzers',
  roleBureaucrat: 'Bürokrat',
  welcomeTitle: 'Willkommen bei MinimoWiki!',
  welcomeBody:
    'Dies ist Ihre erste Anmeldung. Sie können über „Neue Seite“ Artikel erstellen und Ihre Willkommensnachricht auf der Diskussionsseite Ihres Benutzerprofils ansehen.',
  themeHeading: 'Erscheinungsbild',
  themeGroupEditorial: 'Redaktionell',
  themeGroupWindows: 'Windows Klassisch',
  themeGroupGames: 'Spiele & Welten',
  themeEditorial: 'Editorial Weiß',
  themeArchival: 'Archiv-Creme',
  themeSlate: 'Klassik Schiefer',
  themeDark: 'Nacht-Tinte (Dunkel)',
  themeWin1: 'Windows 1.0 (1985)',
  themeWin31: 'Windows 3.1 (1992)',
  themeWin95: 'Windows 95',
  themeWin98: 'Windows 98',
  themeWinMe: 'Windows Me',
  themeWin2000: 'Windows 2000',
  themeStardew: 'Stardew Valley',
  themeGenshin: 'Genshin Impact',
  themeRepo: 'R.E.P.O.',
  themeHalflife: 'Half-Life',
  themeMario: 'Super Mario World',
};

const IT: TranslationMessages = {
  ...EN,
  subtitleFallback: 'Da MinimoWiki, l’enciclopedia minima',
  signInWithGoogle: 'Accedi con Google',
  signingIn: 'Accesso...',
  signOut: 'Esci',
  noPagesTitle: 'Nessuna pagina è stata ancora creata',
  createFirstPage: 'Crea la prima pagina',
  homePage: 'Pagina principale',
  newPage: 'Nuova Pagina',
  importEnArticles: 'Importa articoli',
  randomArticle: 'Articolo Casuale',
  recentArticles: 'Articoli recenti',
  userPage: 'Pagina utente',
  wikiAdmin: 'Amministrazione Wiki',
  searchLabel: 'Cerca',
  searchPlaceholder: 'Cerca su MinimoWiki...',
  navigationHeading: 'Navigazione',
  pagesHeading: 'Pagine',
  languageHeading: 'Lingua nell’URL',
  allLanguages: 'Tutte',
  filteringByLanguage: 'Articoli filtrati per lingua',
  readTab: 'Leggi',
  sourceTab: 'Codice e formato',
  editTab: 'Modifica',
  writeCodeTab: 'Modifica codice',
  sideBySideTab: 'Fianco a fianco',
  previewTab: 'Anteprima',
  codeOnlyMode: 'Solo codice',
  formattedOnlyMode: 'Solo formattato',
  copyCodeBtn: 'Copia codice',
  copiedBtn: 'Copiato!',
  backlinksHeading: 'Voci che richiamano questa pagina',
  mentionBtn: '@ Cita / Rif.',
  templatesBtn: '{{ }} Template',
  templatesPanelTitle: 'Template Wiki (modelli Wikipedia)',
  historyTab: 'Cronologia',
  cancel: 'Annulla',
  userPrefix: 'Utente',
  userProfileTab: 'Pagina utente',
  userTalkTab: 'Discussione',
  userEditHistoryTab: 'Cronologia delle modifiche',
  userTalkHeading: 'Pagina di discussione utente',
  officialDecisionLabel: 'Decisione amministrativa',
  permanentRecordNote: 'Registro permanente (non rimovibile)',
  userEditHistoryHeading: 'Cronologia delle modifiche dell’utente',
  roleBureaucrat: 'Burocrate',
  roleAdmin: 'Amministratore',
  welcomeTitle: 'Benvenuto su MinimoWiki!',
  welcomeBody:
    'Questo è il tuo primo accesso. Puoi creare articoli tramite "Nuova Pagina" e leggere il tuo messaggio di benvenuto nella scheda Discussione della tua Pagina utente.',
  themeHeading: 'Tema visivo',
  themeGroupEditorial: 'Editoriali',
  themeGroupWindows: 'Windows Classico',
  themeGroupGames: 'Giochi e Universi',
  themeEditorial: 'Bianco Editoriale',
  themeArchival: 'Carta d’Archivio',
  themeSlate: 'Ardesia Classica',
  themeDark: 'Inchiostro Notturno (Scuro)',
  themeWin1: 'Windows 1.0 (1985)',
  themeWin31: 'Windows 3.1 (1992)',
  themeWin95: 'Windows 95',
  themeWin98: 'Windows 98',
  themeWinMe: 'Windows Me',
  themeWin2000: 'Windows 2000',
  themeStardew: 'Stardew Valley',
  themeGenshin: 'Genshin Impact',
  themeRepo: 'R.E.P.O.',
  themeHalflife: 'Half-Life',
  themeMario: 'Super Mario World',
};

const DICTIONARIES: Record<string, TranslationMessages> = {
  PT,
  EN,
  ES,
  FR,
  DE,
  IT,
};

export function getMessages(lang: string): TranslationMessages {
  const upper = lang.toUpperCase();
  return DICTIONARIES[upper] ?? EN;
}
