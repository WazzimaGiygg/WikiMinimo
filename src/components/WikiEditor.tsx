import { useMemo, useRef, useState } from 'react';
import { BLUEPRINT_LIMITS } from '../lib/firebase';
import { SUPPORTED_LANGUAGES, type TranslationMessages } from '../lib/i18n';
import {
  checkRestrictedLinkUrl,
  CHRONUS_DENIED_MESSAGE,
  sanitizeRestrictedLinksInText,
} from '../lib/wikimediaNetwork';
import {
  addCategoryToContent,
  buildWikiPageSlug,
  extractCategories,
  removeCategoryFromContent,
  slugifyWikiTitle,
} from '../lib/wikiParser';
import {
  WIKIPEDIA_TEMPLATE_PRESETS,
  type WikipediaTemplatePreset,
} from '../lib/wikiTemplates';
import type { WikiPage } from '../types/wiki';
import { WikiRenderer } from './WikiRenderer';

interface WikiEditorProps {
  mode: 'create' | 'edit';
  initialTitle?: string;
  initialCategory?: string;
  activeLang: string;
  msg: TranslationMessages;
  existingPage?: WikiPage | null;
  pagesBySlug: Map<string, WikiPage>;
  categoriesEnabled?: boolean;
  templatesEnabled?: boolean;
  canCreateMissingPages?: boolean;
  onSave: (
    title: string,
    content: string,
    summary: string,
    language: string
  ) => Promise<void>;
  onCancel: () => void;
  onNavigateSlug: (slug: string) => void;
  onCreateMissingPage: (title: string) => void;
  onNavigateCategory?: (categoryName: string) => void;
}

export function WikiEditor({
  mode,
  initialTitle = '',
  initialCategory = '',
  activeLang,
  msg,
  existingPage,
  pagesBySlug,
  categoriesEnabled = true,
  templatesEnabled = true,
  canCreateMissingPages = true,
  onSave,
  onCancel,
  onNavigateSlug,
  onCreateMissingPage,
  onNavigateCategory,
}: WikiEditorProps) {
  const [title, setTitle] = useState(existingPage?.title ?? initialTitle);
  const [content, setContent] = useState(() => {
    if (existingPage?.content) return existingPage.content;
    if (initialCategory.trim()) {
      return `[[Categoria:${initialCategory.trim()}]]`;
    }
    return '';
  });
  const [summary, setSummary] = useState('');
  const [language, setLanguage] = useState(
    (existingPage?.language ?? activeLang).toUpperCase()
  );
  const [activeTab, setActiveTab] = useState<'write' | 'preview'>('write');
  const [showImageForm, setShowImageForm] = useState(false);
  const [showTemplatesPanel, setShowTemplatesPanel] = useState(false);
  const [templateCategory, setTemplateCategory] = useState<
    WikipediaTemplatePreset['category'] | 'local'
  >('notices');
  const [templateSearch, setTemplateSearch] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageCaption, setImageCaption] = useState('');
  const [imageError, setImageError] = useState<string | null>(null);
  const [categoryInput, setCategoryInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const localTemplatePages = useMemo(() => {
    const items: WikiPage[] = [];
    for (const page of pagesBySlug.values()) {
      const lowerTitle = page.title.trim().toLowerCase();
      if (
        lowerTitle.startsWith('predefinição:') ||
        lowerTitle.startsWith('predefinicao:') ||
        lowerTitle.startsWith('template:')
      ) {
        items.push(page);
      }
    }
    return items.sort((a, b) => a.title.localeCompare(b.title));
  }, [pagesBySlug]);

  const filteredPresets = useMemo(() => {
    const query = templateSearch.trim().toLowerCase();
    if (query) {
      return WIKIPEDIA_TEMPLATE_PRESETS.filter((preset) => {
        return (
          preset.name.toLowerCase().includes(query) ||
          preset.syntax.toLowerCase().includes(query) ||
          preset.descriptionPt.toLowerCase().includes(query) ||
          preset.descriptionEn.toLowerCase().includes(query) ||
          preset.snippetPt.toLowerCase().includes(query) ||
          preset.snippetEn.toLowerCase().includes(query)
        );
      });
    }
    return WIKIPEDIA_TEMPLATE_PRESETS.filter(
      (preset) => preset.category === templateCategory
    );
  }, [templateCategory, templateSearch]);

  const filteredLocalTemplatePages = useMemo(() => {
    const query = templateSearch.trim().toLowerCase();
    if (!query) return localTemplatePages;
    return localTemplatePages.filter((page) =>
      page.title.toLowerCase().includes(query)
    );
  }, [localTemplatePages, templateSearch]);

  const insertRawTemplateBlock = (rawSnippet: string) => {
    const el = textareaRef.current;
    const start = el ? el.selectionStart : content.length;
    const end = el ? el.selectionEnd : content.length;
    const prefix = start > 0 && !content.slice(0, start).endsWith('\n') ? '\n' : '';
    const suffix = '\n';
    const insertion = `${prefix}${rawSnippet}${suffix}`;
    const updated = content.slice(0, start) + insertion + content.slice(end);
    setContent(updated.slice(0, BLUEPRINT_LIMITS.CONTENT_MAX));
    setShowTemplatesPanel(false);
    setTemplateSearch('');
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const pos = Math.min(updated.length, start + insertion.length);
      el.setSelectionRange(pos, pos);
    });
  };

  const editorCategories = useMemo(
    () => extractCategories(content),
    [content]
  );

  const restrictedLinksCount = useMemo(
    () =>
      sanitizeRestrictedLinksInText(content).foundCount +
      sanitizeRestrictedLinksInText(summary).foundCount,
    [content, summary]
  );

  const previewSlug =
    mode === 'edit' && existingPage
      ? existingPage.slug
      : buildWikiPageSlug(title || 'nova-pagina', language);

  const languageOptions = SUPPORTED_LANGUAGES.some((l) => l.code === language)
    ? SUPPORTED_LANGUAGES
    : [
        ...SUPPORTED_LANGUAGES,
        { code: language as 'PT', label: language, locale: 'pt-BR' },
      ];

  const insertSnippet = (before: string, after = '', placeholder = '') => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || placeholder;
    const updated =
      content.slice(0, start) + before + selected + after + content.slice(end);
    setContent(updated.slice(0, BLUEPRINT_LIMITS.CONTENT_MAX));
    requestAnimationFrame(() => {
      el.focus();
      const cursorPos = start + before.length + selected.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const handleInsertExternalImage = () => {
    setImageError(null);
    const trimmedUrl = imageUrl.trim();
    if (checkRestrictedLinkUrl(trimmedUrl).restricted) {
      setImageError(CHRONUS_DENIED_MESSAGE);
      return;
    }

    let isValid = false;
    try {
      const parsed = new URL(trimmedUrl);
      isValid = parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      isValid = false;
    }

    if (!isValid) {
      setImageError(msg.invalidImageUrlMsg);
      return;
    }

    const cleanCaption = imageCaption.trim().replace(/[\[\]]/g, '');
    const snippet = `\n![${cleanCaption}](${trimmedUrl})\n`;
    const el = textareaRef.current;
    const start = el ? el.selectionStart : content.length;
    const end = el ? el.selectionEnd : content.length;
    const updated = content.slice(0, start) + snippet + content.slice(end);
    setContent(updated.slice(0, BLUEPRINT_LIMITS.CONTENT_MAX));
    setImageUrl('');
    setImageCaption('');
    setShowImageForm(false);

    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const cursorPos = Math.min(updated.length, start + snippet.length);
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const handleAddCategory = () => {
    const result = addCategoryToContent(content, categoryInput);
    if (!result.categoryName) return;
    setContent(result.content.slice(0, BLUEPRINT_LIMITS.CONTENT_MAX));
    setCategoryInput('');
  };

  const handleRemoveCategory = (catName: string) => {
    setContent(removeCategoryFromContent(content, catName));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!title.trim()) {
      setErrorMessage('Informe um título para a página.');
      return;
    }
    if (!content.trim()) {
      setErrorMessage('Escreva o conteúdo do artigo antes de publicar.');
      return;
    }

    const { sanitized: sanitizedContent, foundCount: contentFound } =
      sanitizeRestrictedLinksInText(content);
    const { sanitized: sanitizedSummary, foundCount: summaryFound } =
      sanitizeRestrictedLinksInText(summary);
    if (contentFound > 0) {
      setContent(sanitizedContent);
    }
    if (summaryFound > 0) {
      setSummary(sanitizedSummary);
    }

    setSaving(true);
    try {
      await onSave(title, sanitizedContent, sanitizedSummary, language);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Não foi possível salvar a página.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
      <div className="border-b border-[var(--wiki-border-strong)] pb-2 flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="font-serif text-[1.9rem] font-normal text-[var(--wiki-text)]">
          {mode === 'create'
            ? msg.createNewPageTitle
            : `${msg.editingPrefix}: ${existingPage?.title ?? title}`}
        </h1>
        <span className="text-xs font-mono text-[var(--wiki-text-muted)] tabular-nums">
          /{previewSlug}
        </span>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="border border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] text-[var(--wiki-alert-text)] px-4 py-3 text-sm"
        >
          {errorMessage}
        </div>
      )}

      {restrictedLinksCount > 0 && (
        <div
          role="alert"
          className="border border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] text-[var(--wiki-alert-text)] px-4 py-3 text-sm font-mono"
        >
          {CHRONUS_DENIED_MESSAGE}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="sm:col-span-3 space-y-1.5">
          <label
            htmlFor="wiki-title-input"
            className="block text-xs font-semibold text-[var(--wiki-text-muted)]"
          >
            {msg.articleTitleLabel}
          </label>
          <input
            id="wiki-title-input"
            type="text"
            value={title}
            maxLength={BLUEPRINT_LIMITS.TITLE_MAX}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={msg.articleTitlePlaceholder}
            className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3.5 py-2.5 text-base font-serif text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] focus:ring-1 focus:ring-[var(--wiki-accent)]"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="wiki-language-select"
            className="block text-xs font-semibold text-[var(--wiki-text-muted)]"
          >
            {msg.articleLanguageLabel}
          </label>
          <select
            id="wiki-language-select"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-2.5 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] focus:ring-1 focus:ring-[var(--wiki-accent)]"
          >
            {languageOptions.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.code} · {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] px-3 py-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('write')}
              className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'write'
                  ? 'bg-[var(--wiki-surface)] text-[var(--wiki-text)] border border-[var(--wiki-border-strong)]'
                  : 'text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)]'
              }`}
            >
              {msg.writeCodeTab}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('preview')}
              className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'preview'
                  ? 'bg-[var(--wiki-surface)] text-[var(--wiki-text)] border border-[var(--wiki-border-strong)]'
                  : 'text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)]'
              }`}
            >
              {msg.previewTab}
            </button>
          </div>

          {activeTab === 'write' && (
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => insertSnippet('\n== ', ' ==\n', 'Seção')}
                className="px-2.5 py-1 text-xs text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {msg.sectionBtn}
              </button>
              <button
                type="button"
                onClick={() => insertSnippet('**', '**', 'texto')}
                className="px-2.5 py-1 text-xs font-semibold text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {msg.boldBtn}
              </button>
              <button
                type="button"
                onClick={() => insertSnippet('*', '*', 'texto')}
                className="px-2.5 py-1 text-xs italic text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {msg.italicBtn}
              </button>
              <button
                type="button"
                onClick={() => insertSnippet('[[', ']]', 'Nome da Página')}
                className="px-2.5 py-1 text-xs text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface-hover)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {msg.linkBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  setImageError(null);
                  setShowTemplatesPanel(false);
                  setShowImageForm((prev) => !prev);
                }}
                className={`px-2.5 py-1 text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                  showImageForm
                    ? 'bg-[var(--wiki-surface-hover)] font-semibold text-[var(--wiki-text)]'
                    : 'text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface-hover)]'
                }`}
              >
                {msg.imageBtn}
              </button>
              {templatesEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    setShowImageForm(false);
                    setShowTemplatesPanel((prev) => !prev);
                  }}
                  className={`px-2.5 py-1 text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                    showTemplatesPanel
                      ? 'bg-[var(--wiki-surface-hover)] font-semibold text-[var(--wiki-text)]'
                      : 'text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface-hover)]'
                  }`}
                >
                  {msg.templatesBtn}
                </button>
              )}
              <button
                type="button"
                onClick={() => insertSnippet('\n- ', '', 'Item da lista')}
                className="px-2.5 py-1 text-xs text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {msg.listBtn}
              </button>
              <button
                type="button"
                onClick={() => insertSnippet('`', '`', 'código')}
                className="px-2.5 py-1 text-xs font-mono text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {msg.codeBtn}
              </button>
            </div>
          )}
        </div>

        {activeTab === 'write' && templatesEnabled && showTemplatesPanel && (
          <div className="border-b border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] px-3.5 py-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[var(--wiki-text)]">
                  {msg.templatesPanelTitle}
                </p>
                <p className="text-[11px] text-[var(--wiki-text-muted)]">
                  {msg.templatesInsertHint}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="search"
                  value={templateSearch}
                  onChange={(e) => setTemplateSearch(e.target.value)}
                  placeholder={
                    language.toUpperCase() === 'EN'
                      ? 'Filter templates...'
                      : 'Filtrar predefinições...'
                  }
                  aria-label={
                    language.toUpperCase() === 'EN'
                      ? 'Filter templates'
                      : 'Filtrar predefinições'
                  }
                  className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] w-44 sm:w-56"
                />
                <button
                  type="button"
                  onClick={() => {
                    setShowTemplatesPanel(false);
                    setTemplateSearch('');
                  }}
                  className="px-2.5 py-1 text-xs border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] whitespace-nowrap cursor-pointer"
                >
                  {msg.close}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1 border-b border-[var(--wiki-border)] pb-2">
              {(
                [
                  ['notices', msg.templatesCatNotices],
                  ['infoboxes', msg.templatesCatInfoboxes],
                  ['boxes', msg.templatesCatBoxes],
                  ['hatnotes', msg.templatesCatHatnotes],
                  ['citations', msg.templatesCatCitations],
                  ['admin', msg.templatesCatAdmin],
                  ['bots', msg.templatesCatBots],
                  ['local', `${msg.templatesCatLocal} (${localTemplatePages.length})`],
                ] as const
              ).map(([catKey, catLabel]) => (
                <button
                  key={catKey}
                  type="button"
                  onClick={() => {
                    setTemplateSearch('');
                    setTemplateCategory(catKey);
                  }}
                  className={`px-2.5 py-1 text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                    templateCategory === catKey && !templateSearch.trim()
                      ? 'bg-[var(--wiki-surface)] border border-[var(--wiki-border-strong)] font-medium text-[var(--wiki-text)]'
                      : 'text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)]'
                  }`}
                >
                  {catLabel}
                </button>
              ))}
            </div>

            {templateCategory === 'local' && !templateSearch.trim() ? (
              filteredLocalTemplatePages.length === 0 ? (
                <p className="text-xs text-[var(--wiki-text-muted)] py-1">
                  {msg.templatesEmptyLocal}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
                  {filteredLocalTemplatePages.map((tplPage) => {
                    const bareName = tplPage.title
                      .replace(/^(?:predefinição|predefinicao|template)\s*:\s*/i, '')
                      .trim();
                    return (
                      <button
                        key={tplPage.id}
                        type="button"
                        onClick={() => insertRawTemplateBlock(`{{${bareName}}}`)}
                        className="text-left border border-[var(--wiki-border)] bg-[var(--wiki-surface)] hover:border-[var(--wiki-accent)] p-2.5 transition-colors cursor-pointer"
                      >
                        <div className="font-mono text-xs font-semibold text-[var(--wiki-accent)]">
                          {`{{${bareName}}}`}
                        </div>
                        <div className="text-[11px] text-[var(--wiki-text-muted)] mt-0.5 truncate">
                          {tplPage.title}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )
            ) : filteredPresets.length === 0 && filteredLocalTemplatePages.length === 0 ? (
              <p className="text-xs text-[var(--wiki-text-muted)] py-1">
                {language.toUpperCase() === 'EN'
                  ? 'No matching templates found.'
                  : 'Nenhuma predefinição encontrada para esta busca.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
                {filteredPresets.map((preset) => {
                  const isEn = language.toUpperCase() === 'EN';
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        insertRawTemplateBlock(
                          isEn ? preset.snippetEn : preset.snippetPt
                        )
                      }
                      className="text-left border border-[var(--wiki-border)] bg-[var(--wiki-surface)] hover:border-[var(--wiki-accent)] p-2.5 transition-colors cursor-pointer"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-[var(--wiki-accent)]">
                          {preset.name}
                        </span>
                        <span className="font-mono text-[10px] text-[var(--wiki-text-muted)] truncate">
                          {preset.syntax}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--wiki-text-muted)] mt-1 leading-snug">
                        {isEn ? preset.descriptionEn : preset.descriptionPt}
                      </p>
                    </button>
                  );
                })}
                {templateSearch.trim() &&
                  filteredLocalTemplatePages.map((tplPage) => {
                    const bareName = tplPage.title
                      .replace(/^(?:predefinição|predefinicao|template)\s*:\s*/i, '')
                      .trim();
                    return (
                      <button
                        key={tplPage.id}
                        type="button"
                        onClick={() => insertRawTemplateBlock(`{{${bareName}}}`)}
                        className="text-left border border-[var(--wiki-border)] bg-[var(--wiki-surface)] hover:border-[var(--wiki-accent)] p-2.5 transition-colors cursor-pointer"
                      >
                        <div className="font-mono text-xs font-semibold text-[var(--wiki-accent)]">
                          {`{{${bareName}}}`}
                        </div>
                        <div className="text-[11px] text-[var(--wiki-text-muted)] mt-0.5 truncate">
                          {tplPage.title}
                        </div>
                      </button>
                    );
                  })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'write' && showImageForm && (
          <div className="border-b border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] px-3 py-3 space-y-2">
            {imageError && (
              <p className="text-xs text-[var(--wiki-red-link)]">{imageError}</p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder={msg.imageUrlPlaceholder}
                className="sm:col-span-3 border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1.5 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
              />
              <input
                type="text"
                value={imageCaption}
                onChange={(e) => setImageCaption(e.target.value)}
                placeholder={msg.imageCaptionPlaceholder}
                className="sm:col-span-2 border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1.5 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleInsertExternalImage}
                className="px-3 py-1 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] transition-colors whitespace-nowrap cursor-pointer"
              >
                {msg.insertImageBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowImageForm(false);
                  setImageError(null);
                }}
                className="px-3 py-1 text-xs border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] transition-colors whitespace-nowrap cursor-pointer"
              >
                {msg.cancel}
              </button>
            </div>
          </div>
        )}

        {activeTab === 'write' ? (
          <textarea
            ref={textareaRef}
            value={content}
            maxLength={BLUEPRINT_LIMITS.CONTENT_MAX}
            onChange={(e) => setContent(e.target.value)}
            rows={16}
            placeholder={msg.editorPlaceholder}
            className="w-full bg-[var(--wiki-surface)] p-4 font-mono text-sm leading-relaxed text-[var(--wiki-text)] focus:outline-none resize-y min-h-[340px]"
          />
        ) : (
          <div className="p-6 min-h-[340px]">
            {content.trim() ? (
              <WikiRenderer
                content={content}
                pagesBySlug={pagesBySlug}
                currentLang={language}
                pageTitle={title}
                totalArticlesCount={pagesBySlug.size}
                categoriesEnabled={categoriesEnabled}
                templatesEnabled={templatesEnabled}
                canCreateMissingPages={canCreateMissingPages}
                onNavigateSlug={onNavigateSlug}
                onCreateMissingPage={onCreateMissingPage}
                onNavigateCategory={onNavigateCategory}
                categoriesLabel={msg.categoriesLabel}
              />
            ) : (
              <p className="text-sm text-[var(--wiki-text-muted)] italic">
                {msg.nothingToPreview}
              </p>
            )}
          </div>
        )}

        <div className="border-t border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] px-3 py-1.5 flex items-center justify-between text-xs text-[var(--wiki-text-muted)] tabular-nums">
          <span>{msg.linkHint}</span>
          <span>
            {content.length.toLocaleString('pt-BR')} /{' '}
            {BLUEPRINT_LIMITS.CONTENT_MAX.toLocaleString('pt-BR')}{' '}
            {msg.charactersLabel}
          </span>
        </div>
      </div>

      {categoriesEnabled && (
      <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--wiki-text-muted)]">
            {msg.articleCategoriesHeading}
          </span>
          <span className="text-xs font-mono text-[var(--wiki-text-muted)]">
            [[Categoria:...]]
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {editorCategories.length === 0 ? (
            <span className="text-xs text-[var(--wiki-text-muted)]">
              {msg.noArticleCategories}
            </span>
          ) : (
            editorCategories.map((cat) => (
              <span
                key={slugifyWikiTitle(cat)}
                className="inline-flex items-center gap-1.5 border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs text-[var(--wiki-text)]"
              >
                <span>{cat}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveCategory(cat)}
                  aria-label={`${msg.deleteMessage} ${cat}`}
                  className="text-[var(--wiki-text-muted)] hover:text-[var(--wiki-red-link)] cursor-pointer leading-none"
                >
                  ×
                </button>
              </span>
            ))
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={categoryInput}
            onChange={(e) => setCategoryInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCategory();
              }
            }}
            placeholder={msg.categoryInputPlaceholder}
            className="flex-1 min-w-[200px] border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3 py-1.5 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
          />
          <button
            type="button"
            onClick={handleAddCategory}
            disabled={!categoryInput.trim()}
            className="px-3 py-1.5 text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            {msg.addCategoryBtn}
          </button>
        </div>
      </div>
      )}

      <div className="space-y-1.5">
        <label
          htmlFor="wiki-summary-input"
          className="block text-xs font-semibold text-[var(--wiki-text-muted)]"
        >
          {msg.editSummaryLabel}
        </label>
        <input
          id="wiki-summary-input"
          type="text"
          value={summary}
          maxLength={BLUEPRINT_LIMITS.SUMMARY_MAX}
          onChange={(e) => setSummary(e.target.value)}
          placeholder={
            mode === 'create'
              ? msg.editSummaryCreatePlaceholder
              : msg.editSummaryUpdatePlaceholder
          }
          className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-3.5 py-2 text-sm text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] focus:ring-1 focus:ring-[var(--wiki-accent)]"
        />
      </div>

      <div className="flex items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 text-sm font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {saving
            ? msg.saving
            : mode === 'create'
              ? msg.publishPage
              : msg.saveChanges}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="px-5 py-2.5 text-sm font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {msg.cancel}
        </button>
      </div>
    </form>
  );
}
