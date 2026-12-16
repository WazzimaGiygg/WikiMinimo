import { useMemo, useRef, useState } from 'react';
import { BLUEPRINT_LIMITS } from '../lib/firebase';
import { SUPPORTED_LANGUAGES, type TranslationMessages } from '../lib/i18n';
import {
  checkRestrictedLinkUrl,
  CHRONUS_DENIED_MESSAGE,
  sanitizeRestrictedLinksInText,
} from '../lib/wikimediaNetwork';
import {
  extractCategories,
  extractHeadingsFromContent,
  addCategoryToContent,
  buildWikiPageSlug,
  removeCategoryFromContent,
  slugifyWikiTitle,
} from '../lib/wikiParser';
import {
  extractTemplateBareName,
  getLocalizedTemplatePreset,
  isTemplatePageTitle,
  WIKIPEDIA_TEMPLATE_PRESETS,
  type WikipediaTemplatePreset,
} from '../lib/wikiTemplates';
import type { WikiPage, WikiUserDirectoryEntry } from '../types/wiki';
import { WikiRenderer } from './WikiRenderer';

interface WikiEditorProps {
  mode: 'create' | 'edit';
  initialTitle?: string;
  initialCategory?: string;
  activeLang: string;
  msg: TranslationMessages;
  existingPage?: WikiPage | null;
  pagesBySlug: Map<string, WikiPage>;
  userDirectory?: WikiUserDirectoryEntry[];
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
  onNavigateSlug: (slug: string, sectionId?: string) => void;
  onCreateMissingPage: (title: string) => void;
  onNavigateCategory?: (categoryName: string) => void;
  onOpenDiff?: (slug: string, fromVersion: number, toVersion: number) => void;
}

export function WikiEditor({
  mode,
  initialTitle = '',
  initialCategory = '',
  activeLang,
  msg,
  existingPage,
  pagesBySlug,
  userDirectory = [],
  categoriesEnabled = true,
  templatesEnabled = true,
  canCreateMissingPages = true,
  onSave,
  onCancel,
  onNavigateSlug,
  onCreateMissingPage,
  onNavigateCategory,
  onOpenDiff,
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
  const [activeTab, setActiveTab] = useState<'write' | 'split' | 'preview'>('write');
  const [showImageForm, setShowImageForm] = useState(false);
  const [showTemplatesPanel, setShowTemplatesPanel] = useState(false);
  const [showReferencePanel, setShowReferencePanel] = useState(false);
  const [refTab, setRefTab] = useState<'article' | 'diff' | 'mention'>('article');
  const [refSearch, setRefSearch] = useState('');
  const [selectedRefSlug, setSelectedRefSlug] = useState<string>('');
  const [diffSlug, setDiffSlug] = useState<string>(existingPage?.slug ?? '');
  const [diffFromVer, setDiffFromVer] = useState<number>(
    existingPage && existingPage.version > 1 ? existingPage.version - 1 : 0
  );
  const [diffToVer, setDiffToVer] = useState<number>(existingPage?.version ?? 1);
  const [diffLabelInput, setDiffLabelInput] = useState('');
  const [mentionSearch, setMentionSearch] = useState('');
  const [templateCategory, setTemplateCategory] = useState<
    WikipediaTemplatePreset['category'] | 'local'
  >('notices');
  const [templateSearch, setTemplateSearch] = useState('');
  const [onlyCurrentLangTemplates, setOnlyCurrentLangTemplates] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [imageCaption, setImageCaption] = useState('');
  const [imageError, setImageError] = useState<string | null>(null);
  const [categoryInput, setCategoryInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const localTemplatePages = useMemo(() => {
    const cleanEditorLang = language.toUpperCase();
    const items: WikiPage[] = [];
    for (const page of pagesBySlug.values()) {
      if (isTemplatePageTitle(page.title)) {
        items.push(page);
      }
    }
    return items.sort((a, b) => {
      const aMatch = (a.language ?? 'PT').toUpperCase() === cleanEditorLang ? 0 : 1;
      const bMatch = (b.language ?? 'PT').toUpperCase() === cleanEditorLang ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
      return a.title.localeCompare(b.title);
    });
  }, [pagesBySlug, language]);

  const localizedPresets = useMemo(() => {
    return WIKIPEDIA_TEMPLATE_PRESETS.map((preset) => ({
      preset,
      localized: getLocalizedTemplatePreset(preset, language),
    }));
  }, [language]);

  const filteredPresets = useMemo(() => {
    const query = templateSearch.trim().toLowerCase();
    if (query) {
      return localizedPresets.filter(({ preset, localized }) => {
        return (
          preset.name.toLowerCase().includes(query) ||
          localized.name.toLowerCase().includes(query) ||
          localized.syntax.toLowerCase().includes(query) ||
          localized.description.toLowerCase().includes(query) ||
          localized.snippet.toLowerCase().includes(query) ||
          preset.descriptionPt.toLowerCase().includes(query) ||
          preset.descriptionEn.toLowerCase().includes(query)
        );
      });
    }
    return localizedPresets.filter(
      ({ preset }) => preset.category === templateCategory
    );
  }, [localizedPresets, templateCategory, templateSearch]);

  const filteredLocalTemplatePages = useMemo(() => {
    const cleanEditorLang = language.toUpperCase();
    const query = templateSearch.trim().toLowerCase();
    return localTemplatePages.filter((page) => {
      if (
        onlyCurrentLangTemplates &&
        (page.language ?? 'PT').toUpperCase() !== cleanEditorLang
      ) {
        return false;
      }
      if (!query) return true;
      return (
        page.title.toLowerCase().includes(query) ||
        extractTemplateBareName(page.title).toLowerCase().includes(query)
      );
    });
  }, [localTemplatePages, onlyCurrentLangTemplates, language, templateSearch]);

  const allPagesSorted = useMemo(() => {
    const cleanEditorLang = language.toUpperCase();
    return Array.from(pagesBySlug.values()).sort((a, b) => {
      const aMatch = (a.language ?? 'PT').toUpperCase() === cleanEditorLang ? 0 : 1;
      const bMatch = (b.language ?? 'PT').toUpperCase() === cleanEditorLang ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
      return a.title.localeCompare(b.title);
    });
  }, [pagesBySlug, language]);

  const filteredRefPages = useMemo(() => {
    const q = refSearch.trim().toLowerCase();
    if (!q) return allPagesSorted;
    return allPagesSorted.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q)
    );
  }, [allPagesSorted, refSearch]);

  const activeRefPage = useMemo(() => {
    if (selectedRefSlug && pagesBySlug.has(selectedRefSlug)) {
      return pagesBySlug.get(selectedRefSlug) ?? null;
    }
    return filteredRefPages[0] ?? null;
  }, [selectedRefSlug, pagesBySlug, filteredRefPages]);

  const activeRefHeadings = useMemo(
    () => (activeRefPage ? extractHeadingsFromContent(activeRefPage.content) : []),
    [activeRefPage]
  );

  const currentDraftHeadings = useMemo(
    () => extractHeadingsFromContent(content),
    [content]
  );

  const activeDiffPage = useMemo(() => {
    if (diffSlug && pagesBySlug.has(diffSlug)) {
      return pagesBySlug.get(diffSlug) ?? null;
    }
    return existingPage ?? allPagesSorted[0] ?? null;
  }, [diffSlug, pagesBySlug, existingPage, allPagesSorted]);

  const knownUsersList = useMemo(() => {
    const map = new Map<string, WikiUserDirectoryEntry>();
    for (const entry of userDirectory) {
      if (entry.uid && entry.displayName) {
        map.set(entry.uid, entry);
      }
    }
    for (const p of pagesBySlug.values()) {
      if (p.authorId && p.authorName && !map.has(p.authorId)) {
        map.set(p.authorId, { uid: p.authorId, displayName: p.authorName });
      }
      if (p.lastEditorId && p.lastEditorName && !map.has(p.lastEditorId)) {
        map.set(p.lastEditorId, { uid: p.lastEditorId, displayName: p.lastEditorName });
      }
    }
    const items = Array.from(map.values()).sort((a, b) =>
      a.displayName.localeCompare(b.displayName)
    );
    const q = mentionSearch.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q)
    );
  }, [userDirectory, pagesBySlug, mentionSearch]);

  const insertRawTemplateBlock = (rawSnippet: string, inline = false) => {
    const el = textareaRef.current;
    const start = el ? el.selectionStart : content.length;
    const end = el ? el.selectionEnd : content.length;
    const insertion = inline
      ? rawSnippet
      : `${start > 0 && !content.slice(0, start).endsWith('\n') ? '\n' : ''}${rawSnippet}\n`;
    const updated = content.slice(0, start) + insertion + content.slice(end);
    setContent(updated.slice(0, BLUEPRINT_LIMITS.CONTENT_MAX));
    setShowTemplatesPanel(false);
    setShowReferencePanel(false);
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

  const isEditorVisible = activeTab === 'write' || activeTab === 'split';

  return (
    <form
      onSubmit={handleSubmit}
      className={`${activeTab === 'split' ? 'max-w-[1360px]' : 'max-w-4xl'} space-y-6`}
    >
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
              onClick={() => setActiveTab('split')}
              className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'split'
                  ? 'bg-[var(--wiki-surface)] text-[var(--wiki-text)] border border-[var(--wiki-border-strong)]'
                  : 'text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)]'
              }`}
            >
              {msg.sideBySideTab}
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

          {isEditorVisible && (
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
                  setShowReferencePanel(false);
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
              <button
                type="button"
                onClick={() => {
                  setShowImageForm(false);
                  setShowTemplatesPanel(false);
                  setShowReferencePanel((prev) => !prev);
                }}
                className={`px-2.5 py-1 text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                  showReferencePanel
                    ? 'bg-[var(--wiki-surface-hover)] font-semibold text-[var(--wiki-text)]'
                    : 'text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface-hover)]'
                }`}
              >
                {msg.mentionBtn}
              </button>
              {templatesEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    setShowImageForm(false);
                    setShowReferencePanel(false);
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

        {isEditorVisible && showReferencePanel && (
          <div className="border-b border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] px-3.5 py-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setRefTab('article')}
                  className={`px-2.5 py-1 text-xs cursor-pointer ${
                    refTab === 'article'
                      ? 'bg-[var(--wiki-surface)] border border-[var(--wiki-border-strong)] font-medium text-[var(--wiki-text)]'
                      : 'text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)]'
                  }`}
                >
                  Artigo / Seção
                </button>
                <button
                  type="button"
                  onClick={() => setRefTab('diff')}
                  className={`px-2.5 py-1 text-xs cursor-pointer ${
                    refTab === 'diff'
                      ? 'bg-[var(--wiki-surface)] border border-[var(--wiki-border-strong)] font-medium text-[var(--wiki-text)]'
                      : 'text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)]'
                  }`}
                >
                  Diff de revisão
                </button>
                <button
                  type="button"
                  onClick={() => setRefTab('mention')}
                  className={`px-2.5 py-1 text-xs cursor-pointer ${
                    refTab === 'mention'
                      ? 'bg-[var(--wiki-surface)] border border-[var(--wiki-border-strong)] font-medium text-[var(--wiki-text)]'
                      : 'text-[var(--wiki-text-muted)] hover:text-[var(--wiki-text)]'
                  }`}
                >
                  Citar usuário (@)
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowReferencePanel(false)}
                className="px-2.5 py-1 text-xs border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] cursor-pointer"
              >
                {msg.close}
              </button>
            </div>

            {refTab === 'article' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <input
                      type="search"
                      value={refSearch}
                      onChange={(e) => setRefSearch(e.target.value)}
                      placeholder="Buscar artigo para referenciar..."
                      className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1.5 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                    />
                    <div className="max-h-40 overflow-y-auto border border-[var(--wiki-border)] bg-[var(--wiki-surface)] divide-y divide-[var(--wiki-border)]">
                      {filteredRefPages.length === 0 ? (
                        <p className="p-2 text-xs text-[var(--wiki-text-muted)]">
                          Nenhum artigo encontrado.
                        </p>
                      ) : (
                        filteredRefPages.slice(0, 40).map((p) => (
                          <button
                            key={p.slug}
                            type="button"
                            onClick={() => setSelectedRefSlug(p.slug)}
                            className={`w-full text-left px-2.5 py-1.5 text-xs flex items-center justify-between gap-2 cursor-pointer ${
                              activeRefPage?.slug === p.slug
                                ? 'bg-[var(--wiki-surface-hover)] font-semibold text-[var(--wiki-text)]'
                                : 'text-[var(--wiki-accent)] hover:bg-[var(--wiki-surface-alt)]'
                            }`}
                          >
                            <span className="truncate">{p.title}</span>
                            <span className="font-mono text-[10px] text-[var(--wiki-text-muted)] shrink-0">
                              {(p.language ?? 'PT').toUpperCase()}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 border border-[var(--wiki-border)] bg-[var(--wiki-surface)] p-2.5">
                    {activeRefPage ? (
                      <>
                        <div className="text-xs font-semibold text-[var(--wiki-text)] truncate">
                          {activeRefPage.title}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              insertRawTemplateBlock(`[[${activeRefPage.title}]]`, true)
                            }
                            className="px-2 py-1 text-[11px] font-mono border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] text-[var(--wiki-accent)] hover:border-[var(--wiki-accent)] cursor-pointer"
                          >
                            {`[[${activeRefPage.title}]]`}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              insertRawTemplateBlock(
                                `{{Ref-artigo|artigo=${activeRefPage.title}}}`,
                                false
                              )
                            }
                            className="px-2 py-1 text-[11px] font-mono border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] text-[var(--wiki-accent)] hover:border-[var(--wiki-accent)] cursor-pointer"
                          >
                            {`{{Ref-artigo|artigo=${activeRefPage.title}}}`}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              insertRawTemplateBlock(
                                `{{Ver também|${activeRefPage.title}}}`,
                                false
                              )
                            }
                            className="px-2 py-1 text-[11px] font-mono border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] text-[var(--wiki-accent)] hover:border-[var(--wiki-accent)] cursor-pointer"
                          >
                            {`{{Ver também|...}}`}
                          </button>
                        </div>

                        {activeRefHeadings.length > 0 && (
                          <div className="pt-1 border-t border-[var(--wiki-border)] space-y-1">
                            <p className="text-[11px] text-[var(--wiki-text-muted)]">
                              Seções de {activeRefPage.title}:
                            </p>
                            <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                              {activeRefHeadings.map((sec) => (
                                <button
                                  key={sec.id}
                                  type="button"
                                  onClick={() =>
                                    insertRawTemplateBlock(
                                      `[[${activeRefPage.title}#${sec.text}|${activeRefPage.title} — ${sec.text}]]`,
                                      true
                                    )
                                  }
                                  className="px-2 py-0.5 text-[11px] border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] text-[var(--wiki-accent)] hover:border-[var(--wiki-accent)] cursor-pointer"
                                >
                                  #{sec.text}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="text-xs text-[var(--wiki-text-muted)]">
                        Selecione um artigo à esquerda.
                      </p>
                    )}

                    {currentDraftHeadings.length > 0 && (
                      <div className="pt-1 border-t border-[var(--wiki-border)] space-y-1">
                        <p className="text-[11px] text-[var(--wiki-text-muted)]">
                          Âncora nesta mesma página:
                        </p>
                        <div className="flex flex-wrap gap-1 max-h-16 overflow-y-auto">
                          {currentDraftHeadings.map((sec) => (
                            <button
                              key={`self-${sec.id}`}
                              type="button"
                              onClick={() =>
                                insertRawTemplateBlock(`[[#${sec.text}|${sec.text}]]`, true)
                              }
                              className="px-2 py-0.5 text-[11px] font-mono border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] text-[var(--wiki-text)] hover:border-[var(--wiki-accent)] cursor-pointer"
                            >
                              [[#{sec.text}]]
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {refTab === 'diff' && (
              <div className="space-y-2.5 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-[var(--wiki-text-muted)] mb-1">
                      Artigo do diff
                    </label>
                    <select
                      value={activeDiffPage?.slug ?? ''}
                      onChange={(e) => {
                        const target = pagesBySlug.get(e.target.value);
                        setDiffSlug(e.target.value);
                        if (target) {
                          setDiffToVer(target.version);
                          setDiffFromVer(target.version > 1 ? target.version - 1 : 0);
                        }
                      }}
                      className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1.5 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                    >
                      {allPagesSorted.map((p) => (
                        <option key={p.slug} value={p.slug}>
                          {p.title} (v{p.version} · {(p.language ?? 'PT').toUpperCase()})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--wiki-text-muted)] mb-1">
                      De revisão
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={Math.max(0, (activeDiffPage?.version ?? 1) - 1)}
                      value={diffFromVer}
                      onChange={(e) => setDiffFromVer(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1.5 text-xs font-mono text-[var(--wiki-text)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--wiki-text-muted)] mb-1">
                      Para revisão
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={activeDiffPage?.version ?? 999}
                      value={diffToVer}
                      onChange={(e) => setDiffToVer(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1.5 text-xs font-mono text-[var(--wiki-text)]"
                    />
                  </div>
                </div>

                {activeDiffPage && (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={diffLabelInput}
                      onChange={(e) => setDiffLabelInput(e.target.value)}
                      placeholder={`Texto opcional (padrão: ${activeDiffPage.title} v${diffFromVer} → v${diffToVer})`}
                      className="flex-1 min-w-[200px] border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1.5 text-xs text-[var(--wiki-text)]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const from = Math.min(diffFromVer, diffToVer);
                        const to = Math.max(1, Math.max(diffFromVer, diffToVer));
                        const textLabel =
                          diffLabelInput.trim() ||
                          `${activeDiffPage.title} (v${from} → v${to})`;
                        insertRawTemplateBlock(
                          `[[Especial:Diff/${activeDiffPage.slug}/${from}/${to}|${textLabel}]]`,
                          true
                        );
                      }}
                      className="px-2.5 py-1.5 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] cursor-pointer"
                    >
                      Inserir [[Especial:Diff/...]]
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const from = Math.min(diffFromVer, diffToVer);
                        const to = Math.max(1, Math.max(diffFromVer, diffToVer));
                        const textLabel =
                          diffLabelInput.trim() ||
                          `Comparar revisão v${from} → v${to}`;
                        insertRawTemplateBlock(
                          `{{Diff|página=${activeDiffPage.slug}|de=${from}|para=${to}|texto=${textLabel}}}`,
                          false
                        );
                      }}
                      className="px-2.5 py-1.5 text-xs font-mono border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-accent)] hover:border-[var(--wiki-accent)] cursor-pointer"
                    >
                      {`{{Diff|...}}`}
                    </button>
                  </div>
                )}
              </div>
            )}

            {refTab === 'mention' && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <input
                    type="search"
                    value={mentionSearch}
                    onChange={(e) => setMentionSearch(e.target.value)}
                    placeholder="Buscar colaborador para citar e notificar..."
                    className="w-full sm:w-72 border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1.5 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)]"
                  />
                  <span className="text-[11px] text-[var(--wiki-text-muted)]">
                    Ao salvar, os usuários citados recebem notificação automática em sua página de discussão.
                  </span>
                </div>

                {knownUsersList.length === 0 ? (
                  <p className="text-xs text-[var(--wiki-text-muted)]">
                    Nenhum usuário encontrado no diretório ainda. Você também pode digitar @"Nome" ou {`{{Ping|Nome}}`}.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                    {knownUsersList.map((u) => (
                      <div
                        key={u.uid}
                        className="flex items-center justify-between gap-2 border border-[var(--wiki-border)] bg-[var(--wiki-surface)] px-2.5 py-1.5 text-xs"
                      >
                        <span className="font-medium text-[var(--wiki-text)] truncate">
                          {u.displayName}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              insertRawTemplateBlock(
                                u.displayName.includes(' ')
                                  ? `@"${u.displayName}"`
                                  : `@${u.displayName}`,
                                true
                              )
                            }
                            className="px-1.5 py-0.5 text-[11px] font-mono border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] text-[var(--wiki-accent)] hover:border-[var(--wiki-accent)] cursor-pointer"
                          >
                            @
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              insertRawTemplateBlock(`{{Ping|${u.displayName}}}`, true)
                            }
                            className="px-1.5 py-0.5 text-[11px] font-mono border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] text-[var(--wiki-accent)] hover:border-[var(--wiki-accent)] cursor-pointer"
                          >
                            {`{{Ping}}`}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              insertRawTemplateBlock(`[[Usuário:${u.displayName}]]`, true)
                            }
                            className="px-1.5 py-0.5 text-[11px] font-mono border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] text-[var(--wiki-text)] hover:border-[var(--wiki-accent)] cursor-pointer"
                          >
                            [[Usuário:]]
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {isEditorVisible && templatesEnabled && showTemplatesPanel && (
          <div className="border-b border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] px-3.5 py-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[var(--wiki-text)]">
                  {msg.templatesPanelTitle} · <span className="font-mono">{language}</span>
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
              <div className="space-y-2">
                <label className="inline-flex items-center gap-2 text-xs text-[var(--wiki-text-muted)] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={onlyCurrentLangTemplates}
                    onChange={(e) => setOnlyCurrentLangTemplates(e.target.checked)}
                    className="accent-[var(--wiki-accent)] cursor-pointer"
                  />
                  <span>
                    {msg.filteringByLanguage}: <strong className="font-mono text-[var(--wiki-text)]">{language}</strong>
                  </span>
                </label>

                {filteredLocalTemplatePages.length === 0 ? (
                  <p className="text-xs text-[var(--wiki-text-muted)] py-1">
                    {msg.templatesEmptyLocal}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
                    {filteredLocalTemplatePages.map((tplPage) => {
                      const bareName = extractTemplateBareName(tplPage.title);
                      return (
                        <button
                          key={tplPage.id}
                          type="button"
                          onClick={() => insertRawTemplateBlock(`{{${bareName}}}`)}
                          className="text-left border border-[var(--wiki-border)] bg-[var(--wiki-surface)] hover:border-[var(--wiki-accent)] p-2.5 transition-colors cursor-pointer"
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-mono text-xs font-semibold text-[var(--wiki-accent)]">
                              {`{{${bareName}}}`}
                            </span>
                            <span className="font-mono text-[10px] text-[var(--wiki-text-muted)] shrink-0">
                              {(tplPage.language ?? 'PT').toUpperCase()}
                            </span>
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
            ) : filteredPresets.length === 0 && filteredLocalTemplatePages.length === 0 ? (
              <p className="text-xs text-[var(--wiki-text-muted)] py-1">
                {language.toUpperCase() === 'EN'
                  ? 'No matching templates found.'
                  : 'Nenhuma predefinição encontrada para esta busca.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
                {filteredPresets.map(({ preset, localized }) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => insertRawTemplateBlock(localized.snippet)}
                    className="text-left border border-[var(--wiki-border)] bg-[var(--wiki-surface)] hover:border-[var(--wiki-accent)] p-2.5 transition-colors cursor-pointer"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[var(--wiki-accent)]">
                        {localized.name}
                      </span>
                      <span className="font-mono text-[10px] text-[var(--wiki-text-muted)] truncate">
                        {localized.syntax}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--wiki-text-muted)] mt-1 leading-snug">
                      {localized.description}
                    </p>
                  </button>
                ))}
                {templateSearch.trim() &&
                  filteredLocalTemplatePages.map((tplPage) => {
                    const bareName = extractTemplateBareName(tplPage.title);
                    return (
                      <button
                        key={tplPage.id}
                        type="button"
                        onClick={() => insertRawTemplateBlock(`{{${bareName}}}`)}
                        className="text-left border border-[var(--wiki-border)] bg-[var(--wiki-surface)] hover:border-[var(--wiki-accent)] p-2.5 transition-colors cursor-pointer"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-[var(--wiki-accent)]">
                            {`{{${bareName}}}`}
                          </span>
                          <span className="font-mono text-[10px] text-[var(--wiki-text-muted)] shrink-0">
                            {(tplPage.language ?? 'PT').toUpperCase()}
                          </span>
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

        {isEditorVisible && showImageForm && (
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
        ) : activeTab === 'split' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[var(--wiki-border-strong)]">
            <div className="flex flex-col">
              <div className="px-3 py-1.5 border-b border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] text-[11px] font-mono text-[var(--wiki-text-muted)]">
                {msg.codeOnlyMode}
              </div>
              <textarea
                ref={textareaRef}
                value={content}
                maxLength={BLUEPRINT_LIMITS.CONTENT_MAX}
                onChange={(e) => setContent(e.target.value)}
                rows={18}
                placeholder={msg.editorPlaceholder}
                className="w-full flex-1 bg-[var(--wiki-surface)] p-4 font-mono text-sm leading-relaxed text-[var(--wiki-text)] focus:outline-none resize-y min-h-[420px]"
              />
            </div>
            <div className="flex flex-col">
              <div className="px-3 py-1.5 border-b border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] text-[11px] font-mono text-[var(--wiki-text-muted)]">
                {msg.formattedOnlyMode}
              </div>
              <div className="p-5 min-h-[420px] max-h-[640px] overflow-y-auto bg-[var(--wiki-surface)]">
                {content.trim() ? (
                  <WikiRenderer
                    content={content}
                    pagesBySlug={pagesBySlug}
                    currentLang={language}
                    currentPageSlug={existingPage?.slug}
                    pageTitle={title}
                    totalArticlesCount={pagesBySlug.size}
                    categoriesEnabled={categoriesEnabled}
                    templatesEnabled={templatesEnabled}
                    canCreateMissingPages={canCreateMissingPages}
                    onNavigateSlug={onNavigateSlug}
                    onCreateMissingPage={onCreateMissingPage}
                    onNavigateCategory={onNavigateCategory}
                    onOpenDiff={onOpenDiff}
                    categoriesLabel={msg.categoriesLabel}
                  />
                ) : (
                  <p className="text-sm text-[var(--wiki-text-muted)] italic">
                    {msg.nothingToPreview}
                  </p>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-6 min-h-[340px]">
            {content.trim() ? (
              <WikiRenderer
                content={content}
                pagesBySlug={pagesBySlug}
                currentLang={language}
                currentPageSlug={existingPage?.slug}
                pageTitle={title}
                totalArticlesCount={pagesBySlug.size}
                categoriesEnabled={categoriesEnabled}
                templatesEnabled={templatesEnabled}
                canCreateMissingPages={canCreateMissingPages}
                onNavigateSlug={onNavigateSlug}
                onCreateMissingPage={onCreateMissingPage}
                onNavigateCategory={onNavigateCategory}
                onOpenDiff={onOpenDiff}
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
