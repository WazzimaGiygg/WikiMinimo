import type { User } from 'firebase/auth';
import { Lock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { normalizeWikiThemeId, saveWikiExtensions } from '../lib/wikiService';
import type {
  WikiExtensionKey,
  WikiExtensionsConfig,
  WikiRoleName,
  WikiThemeId,
} from '../types/wiki';

interface WikiExtensionsPanelProps {
  user: User;
  userRole: WikiRoleName;
  extensionsConfig: WikiExtensionsConfig;
  onNotify: (message: string) => void;
  onError: (message: string) => void;
}

interface ExtensionItemMeta {
  key: WikiExtensionKey;
  label: string;
  description: string;
  note?: string;
}

const EDITORIAL_THEME_OPTIONS: { id: WikiThemeId; label: string }[] = [
  { id: 'editorial', label: 'Branco Editorial (padrão)' },
  { id: 'archival', label: 'Papel Arquivístico (creme)' },
  { id: 'slate', label: 'Ardósia Clássica (cinza frio)' },
  { id: 'dark', label: 'Noturno / Tinta (escuro)' },
];

const WINDOWS_THEME_OPTIONS: { id: WikiThemeId; label: string }[] = [
  { id: 'win1', label: 'Windows 1.0 (1985)' },
  { id: 'win31', label: 'Windows 3.1 (1992)' },
  { id: 'win95', label: 'Windows 95' },
  { id: 'win98', label: 'Windows 98' },
  { id: 'winme', label: 'Windows Me' },
  { id: 'win2k', label: 'Windows 2000' },
];

const GAME_THEME_OPTIONS: { id: WikiThemeId; label: string }[] = [
  { id: 'stardew', label: 'Stardew Valley (Pelican Town)' },
  { id: 'genshin', label: 'Genshin Impact (Teyvat)' },
  { id: 'repo', label: 'R.E.P.O. (Semibot Terminal)' },
  { id: 'halflife', label: 'Half-Life (Black Mesa HEV)' },
  { id: 'mario', label: 'Super Mario World (Dinosaur Land)' },
];

const EXTENSION_ITEMS: ExtensionItemMeta[] = [
  {
    key: 'categories',
    label: 'Categorias',
    description:
      'Ativa o sistema completo de categorias nos artigos, no editor, no rodapé do site e nas páginas de listagem por categoria.',
  },
  {
    key: 'newPageLink',
    label: 'Link "Nova Página"',
    description:
      'Ativa os links e botões "Nova Página", "Criar primeira página" e criação por links vermelhos.',
  },
  {
    key: 'randomArticleLink',
    label: 'Link "Artigo Aleatório"',
    description:
      'Ativa o link "Artigo Aleatório" no cabeçalho e no menu lateral para sortear páginas publicadas.',
  },
  {
    key: 'recentArticlesLink',
    label: 'Link "Artigos recentes"',
    description:
      'Ativa o link e a listagem cronológica de "Artigos recentes".',
  },
  {
    key: 'userPageLink',
    label: 'Página do usuário (exceto para o burocrata)',
    description:
      'Ativa o link e as abas editoriais da "Página do usuário" (apresentação pessoal, discussão e histórico de edições) para editores comuns.',
    note: 'Para burocratas permanece sempre ativa. Os recursos LGPD nunca são desativados.',
  },
  {
    key: 'sidebarCategoriesList',
    label: 'Lista das categorias no menu esquerdo',
    description:
      'Exibe a lista de categorias na barra lateral esquerda (depende também da extensão "Categorias" ativa).',
  },
  {
    key: 'sidebarPagesList',
    label: 'Lista de páginas no menu esquerdo',
    description:
      'Exibe a lista de páginas publicadas na barra lateral esquerda.',
  },
  {
    key: 'sidebarLanguagesList',
    label: 'Lista de idiomas no menu esquerdo',
    description:
      'Exibe o seletor "Idioma na URL" (PT, EN, ES, FR, DE, IT e Todos) na barra lateral esquerda.',
  },
  {
    key: 'navigationMenu',
    label: 'Menu de navegação',
    description:
      'Exibe os menus de navegação no cabeçalho superior e na seção "Navegação" do menu lateral esquerdo.',
    note: 'O acesso administrativo da equipe e o portal LGPD permanecem disponíveis mesmo com o menu desativado.',
  },
  {
    key: 'searchBox',
    label: 'Caixa de busca',
    description:
      'Exibe o campo de pesquisa na barra lateral esquerda para filtrar artigos.',
  },
  {
    key: 'templates',
    label: 'Predefinições',
    description:
      'Ativa o sistema de predefinições estilo Wikipédia ({{Info}}, {{Esboço}}, {{Carece de fontes}}, {{Citação}}, {{Navbox}}, transclusão de Predefinição:... e o botão {{ }} no editor).',
    note: 'Quando desativada, o seletor de predefinições é ocultado no editor e chamadas {{...}} são exibidas apenas como texto.',
  },
  {
    key: 'botVerification',
    label: 'Bots de verificação automática',
    description:
      'Ativa os bots automáticos (FonteBot, EsbocoBot, EstiloBot e SegurancaBot) na criação de artigos e a aba "Verificação por Bots" na administração.',
    note: 'Quando desativada, novos artigos não recebem verificação automática nem notificações na discussão do criador.',
  },
  {
    key: 'themes',
    label: 'Temas visuais do Wiki-site',
    description:
      'Ativa o tema global configurado exclusivamente nesta tela administrativa (Editoriais e Windows Clássico: 1.0, 3.1, 95, 98, Me e 2000) para todos os usuários pelas extensões carregadas.',
    note: 'Quando desativada, todos os usuários permanecem no tema Branco Editorial padrão.',
  },
];

const NON_DISABLEABLE_LGPD_ITEMS = [
  {
    id: 'lgpd-export',
    label: 'Exportar meus dados (JSON)',
    description:
      'Direito de portabilidade e acesso aos dados pessoais (Art. 18 LGPD / Art. 20 RGPD).',
  },
  {
    id: 'lgpd-delete',
    label: 'Pedido de exclusão de perfil e conta',
    description:
      'Direito ao apagamento dos dados privados cadastrais e encerramento da conta (Art. 18, VI LGPD / Art. 17 RGPD).',
  },
  {
    id: 'lgpd-legal',
    label: 'Política de Privacidade, Termos (Marco Civil) e Preferências',
    description:
      'Informações legais obrigatórias, transparência sobre armazenamento essencial e canal oficial de suporte.',
  },
  {
    id: 'wayback-guard',
    label:
      'Blindagem anti-rastreamento, Wayback Machine, Wikimedia/MediaWiki, redes sociais e comunicação pessoal',
    description:
      'Camadas ativas no servidor e no cliente antes das extensões: bloqueio de faixas IPv4/IPv6 da Wikimedia Foundation (AS14907/AS43821) e do Internet Archive / Wayback Machine (AS7941), cabeçalhos Memento/CDX e X-Robots-Tag explícitos, sondas e cabeçalhos do MediaWiki (/w/api.php, RESTBase, Parsoid, Toolforge, X-Wikimedia-Debug), mecanismos de comunicação pessoal (WhatsApp, Telegram, Discord, Slack, Signal, Messenger, Teams, Skype, Zoom, Webmail, WebViews In-App e esquemas mailto:/tel:/whatsapp:/tg:), redes sociais (Reddit, Quora, Meta, X, LinkedIn, TikTok), arquivadores (Wayback Machine, pywb, Browsertrix, archive.today, CCBot, GPTBot), limpeza de parâmetros de rastreio, firewall em fetch/XMLHttpRequest/sendBeacon e neutralização de links restritos com "Dont\' play fool Chronus. Denied acess.".',
  },
];

export function WikiExtensionsPanel({
  user,
  userRole,
  extensionsConfig,
  onNotify,
  onError,
}: WikiExtensionsPanelProps) {
  const [draft, setDraft] = useState<Record<WikiExtensionKey, boolean>>({
    categories: extensionsConfig.categories,
    newPageLink: extensionsConfig.newPageLink,
    randomArticleLink: extensionsConfig.randomArticleLink,
    recentArticlesLink: extensionsConfig.recentArticlesLink,
    userPageLink: extensionsConfig.userPageLink,
    sidebarCategoriesList: extensionsConfig.sidebarCategoriesList,
    sidebarPagesList: extensionsConfig.sidebarPagesList,
    sidebarLanguagesList: extensionsConfig.sidebarLanguagesList,
    navigationMenu: extensionsConfig.navigationMenu,
    searchBox: extensionsConfig.searchBox,
    templates: extensionsConfig.templates,
    botVerification: extensionsConfig.botVerification,
    themes: extensionsConfig.themes,
  });
  const [defaultTheme, setDefaultTheme] = useState<WikiThemeId>(
    normalizeWikiThemeId(extensionsConfig.defaultTheme)
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft({
      categories: extensionsConfig.categories,
      newPageLink: extensionsConfig.newPageLink,
      randomArticleLink: extensionsConfig.randomArticleLink,
      recentArticlesLink: extensionsConfig.recentArticlesLink,
      userPageLink: extensionsConfig.userPageLink,
      sidebarCategoriesList: extensionsConfig.sidebarCategoriesList,
      sidebarPagesList: extensionsConfig.sidebarPagesList,
      sidebarLanguagesList: extensionsConfig.sidebarLanguagesList,
      navigationMenu: extensionsConfig.navigationMenu,
      searchBox: extensionsConfig.searchBox,
      templates: extensionsConfig.templates,
      botVerification: extensionsConfig.botVerification,
      themes: extensionsConfig.themes,
    });
    setDefaultTheme(normalizeWikiThemeId(extensionsConfig.defaultTheme));
  }, [extensionsConfig]);

  const activeCount = EXTENSION_ITEMS.filter((item) => draft[item.key]).length;

  const handleToggle = (key: WikiExtensionKey) => {
    setDraft((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleEnableAll = () => {
    setDraft({
      categories: true,
      newPageLink: true,
      randomArticleLink: true,
      recentArticlesLink: true,
      userPageLink: true,
      sidebarCategoriesList: true,
      sidebarPagesList: true,
      sidebarLanguagesList: true,
      navigationMenu: true,
      searchBox: true,
      templates: true,
      botVerification: true,
      themes: true,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    onError('');
    setSaving(true);
    try {
      await saveWikiExtensions(user, userRole, draft, defaultTheme);
      onNotify(
        'Extensões do MinimoWiki atualizadas. Todos os usuários e visitantes passam a visualizar o tema e a configuração carregados imediatamente.'
      );
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar as configurações de extensões.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] px-4 py-3 text-xs text-[var(--wiki-text)] space-y-1">
        <p className="font-semibold">
          Sistema de Extensões Carregadas na Entrada do Site
        </p>
        <p className="text-[var(--wiki-text-muted)] leading-relaxed">
          As extensões abaixo são carregadas automaticamente assim que qualquer usuário acessa o MinimoWiki. O acesso ao site só é liberado após o carregamento deste módulo. Burocratas e administradores podem ativar ou desativar extensões em tempo real.
        </p>
        {extensionsConfig.updatedByName && (
          <p className="text-[var(--wiki-text-muted)] pt-1 tabular-nums">
            Última alteração por <strong>{extensionsConfig.updatedByName}</strong>
            {extensionsConfig.updatedAt
              ? ` em ${extensionsConfig.updatedAt.toDate().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}`
              : ''}
            .
          </p>
        )}
      </div>

      <form onSubmit={(e) => void handleSave(e)} className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--wiki-border)] pb-2">
          <div>
            <h2 className="font-serif text-[1.45rem] font-normal text-[var(--wiki-text)]">
              Extensões configuráveis ({activeCount}/{EXTENSION_ITEMS.length}{' '}
              ativas)
            </h2>
            <p className="text-xs text-[var(--wiki-text-muted)] mt-0.5">
              Marque ou desmarque as extensões desejadas e clique em "Salvar extensões".
            </p>
          </div>
          <button
            type="button"
            onClick={handleEnableAll}
            className="px-3 py-1.5 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] transition-colors whitespace-nowrap cursor-pointer"
          >
            Ativar todas
          </button>
        </div>

        <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface)] divide-y divide-[var(--wiki-border)]">
          {EXTENSION_ITEMS.map((item) => {
            const isEnabled = draft[item.key];
            const inputId = `ext-toggle-${item.key}`;
            return (
              <label
                key={item.key}
                htmlFor={inputId}
                className="flex items-start justify-between gap-4 px-4 py-3.5 hover:bg-[var(--wiki-surface-alt)] cursor-pointer"
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-[var(--wiki-text)]">
                      {item.label}
                    </span>
                    <span
                      className={`text-xs font-medium ${
                        isEnabled
                          ? 'text-[var(--wiki-success-text)]'
                          : 'text-[var(--wiki-red-link)]'
                      }`}
                    >
                      {isEnabled ? 'Ativa' : 'Desativada'}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--wiki-text-muted)] leading-relaxed">
                    {item.description}
                  </p>
                  {item.note && (
                    <p className="text-[11px] text-[var(--wiki-accent)]">{item.note}</p>
                  )}
                </div>

                <input
                  id={inputId}
                  type="checkbox"
                  checked={isEnabled}
                  onChange={() => handleToggle(item.key)}
                  className="mt-1 h-4 w-4 accent-[var(--wiki-accent)] shrink-0 cursor-pointer"
                />
              </label>
            );
          })}
        </div>

        <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <label
              htmlFor="ext-default-theme"
              className="block text-sm font-medium text-[var(--wiki-text)]"
            >
              Tema global do Wiki-site
            </label>
            <p className="text-xs text-[var(--wiki-text-muted)]">
              Alteração exclusiva da administração. Ao salvar, todos os usuários passam a visualizar exatamente o mesmo tema pelas extensões carregadas.
            </p>
          </div>
          <select
            id="ext-default-theme"
            value={defaultTheme}
            disabled={!draft.themes}
            onChange={(e) => setDefaultTheme(normalizeWikiThemeId(e.target.value))}
            className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] px-3 py-1.5 text-sm disabled:opacity-50 focus:outline-none focus:border-[var(--wiki-accent)]"
          >
            <optgroup label="Editoriais">
              {EDITORIAL_THEME_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Windows Clássico">
              {WINDOWS_THEME_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Jogos & Universos">
              {GAME_THEME_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-sm font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {saving ? 'Salvando extensões...' : 'Salvar extensões'}
          </button>
        </div>
      </form>

      <section className="space-y-3">
        <div className="border-b border-[var(--wiki-border)] pb-1">
          <h2 className="font-serif text-[1.35rem] font-normal text-[var(--wiki-text)]">
            Recursos obrigatórios de privacidade e LGPD (não desativáveis)
          </h2>
          <p className="text-xs text-[var(--wiki-text-muted)] mt-0.5">
            Em conformidade com a LGPD, o Marco Civil da Internet e o RGPD europeu, os recursos abaixo permanecem permanentemente ativos para todos os usuários.
          </p>
        </div>

        <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] divide-y divide-[var(--wiki-border)]">
          {NON_DISABLEABLE_LGPD_ITEMS.map((item) => (
            <div
              key={item.id}
              className="flex items-start justify-between gap-4 px-4 py-3.5"
            >
              <div className="space-y-1 max-w-2xl">
                <div className="flex items-center gap-2">
                  <Lock
                    className="w-3.5 h-3.5 text-[var(--wiki-text-muted)] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="text-sm font-medium text-[var(--wiki-text)]">
                    {item.label}
                  </span>
                  <span className="text-xs text-[var(--wiki-success-text)] font-medium">
                    Sempre ativa
                  </span>
                </div>
                <p className="text-xs text-[var(--wiki-text-muted)] leading-relaxed">
                  {item.description}
                </p>
              </div>
              <input
                type="checkbox"
                checked
                disabled
                aria-label={`${item.label} (obrigatório pela LGPD)`}
                className="mt-1 h-4 w-4 accent-[var(--wiki-accent)] shrink-0 opacity-60 cursor-not-allowed"
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
