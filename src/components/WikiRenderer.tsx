import {
  AlertCircle,
  AlertTriangle,
  AtSign,
  BookOpen,
  FileText,
  GitCompareArrows,
  Info,
  MapPin,
  Quote,
} from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';
import { stripTrackingParamsFromUrl } from '../lib/archiveGuard';
import {
  checkRestrictedLinkUrl,
  CHRONUS_DENIED_MESSAGE,
} from '../lib/wikimediaNetwork';
import {
  parseDiffLinkTarget,
  parseInlineTokens,
  parseUserLinkTarget,
  parseWikiContent,
  resolveWikiLinkPage,
  slugifyWikiTitle,
  type InlineToken,
  type TextAlign,
} from '../lib/wikiParser';
import {
  getTemplateNamespaceForLang,
  normalizeTemplateKey,
  resolveBuiltInTemplate,
  resolveLocalTemplatePage,
  type ParsedTemplateCall,
  type ResolvedTemplateModel,
} from '../lib/wikiTemplates';
import type { WikiPage } from '../types/wiki';

interface WikiRendererProps {
  content: string;
  pagesBySlug: Map<string, WikiPage>;
  currentLang?: string;
  currentPageSlug?: string;
  pageTitle?: string;
  totalArticlesCount?: number;
  transclusionDepth?: number;
  categoriesEnabled?: boolean;
  templatesEnabled?: boolean;
  canCreateMissingPages?: boolean;
  referencingPages?: WikiPage[];
  backlinksHeading?: string;
  onNavigateSlug: (slug: string, sectionId?: string) => void;
  onCreateMissingPage: (title: string) => void;
  onNavigateCategory?: (categoryName: string) => void;
  onOpenDiff?: (slug: string, fromVersion: number, toVersion: number) => void;
  onMentionClick?: (userName: string) => void;
  onQuickAddCategory?: (categoryName: string) => Promise<void>;
  categoriesLabel?: string;
  addCategoryLabel?: string;
  categoryPlaceholder?: string;
}

function getAlignClass(align?: TextAlign, defaultJustify = true): string {
  switch (align) {
    case 'left':
      return 'text-left';
    case 'center':
      return 'text-center';
    case 'right':
      return 'text-right';
    case 'justify':
      return 'text-justify';
    default:
      return defaultJustify ? 'text-justify' : '';
  }
}

function isSafeHttpUrl(rawUrl?: string): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048 || /[\u0000-\u001f\u007f\s]/.test(trimmed)) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.username || parsed.password) {
      return false;
    }
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function substituteTemplatePlaceholders(
  source: string,
  parsed: ParsedTemplateCall
): string {
  return source.replace(
    /\{\{\{([^{}|]+?)(?:\|([^{}]*))?\}\}\}/g,
    (_full, rawParam: string, defaultVal?: string) => {
      const cleanParam = rawParam.trim();
      const idx = Number(cleanParam);
      if (Number.isInteger(idx) && idx >= 1 && parsed.positional[idx - 1]) {
        return parsed.positional[idx - 1];
      }
      const namedVal = parsed.named[normalizeTemplateKey(cleanParam)];
      if (namedVal !== undefined && namedVal !== '') {
        return namedVal;
      }
      return defaultVal ?? '';
    }
  );
}

function ExternalWikiImage({
  url,
  alt,
  align,
  inline = false,
  compact = false,
}: {
  url: string;
  alt: string;
  align?: TextAlign;
  inline?: boolean;
  compact?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const restriction = checkRestrictedLinkUrl(url);

  const alignWrapper =
    align === 'center'
      ? 'flex justify-center'
      : align === 'right'
        ? 'flex justify-end'
        : 'flex justify-start';

  if (restriction.restricted) {
    if (inline) {
      return (
        <span
          role="alert"
          className="inline-block border border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] text-[var(--wiki-alert-text)] px-1.5 py-0.5 text-xs font-mono"
        >
          {CHRONUS_DENIED_MESSAGE}
        </span>
      );
    }
    return (
      <figure className={compact ? 'my-1' : `my-4 ${alignWrapper}`}>
        <div
          role="alert"
          className="border border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] px-4 py-3 text-xs text-[var(--wiki-alert-text)] font-mono max-w-lg"
        >
          {CHRONUS_DENIED_MESSAGE}
        </div>
      </figure>
    );
  }

  if (inline) {
    if (failed) {
      return (
        <a
          href={stripTrackingParamsFromUrl(url)}
          target="_blank"
          rel="noopener noreferrer nofollow"
          referrerPolicy="no-referrer"
          className="text-[var(--wiki-accent)] hover:underline"
        >
          {alt || url}
        </a>
      );
    }
    return (
      <img
        src={stripTrackingParamsFromUrl(url)}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="inline-block max-h-12 max-w-full align-middle border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] mx-1"
      />
    );
  }

  if (failed) {
    return (
      <figure className={compact ? 'my-1' : `my-4 ${alignWrapper}`}>
        <div className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] px-3 py-2 text-xs text-[var(--wiki-text-muted)] max-w-lg">
          <span>{alt ? `${alt} — ` : ''}</span>
          <a
            href={stripTrackingParamsFromUrl(url)}
            target="_blank"
            rel="noopener noreferrer nofollow"
            referrerPolicy="no-referrer"
            className="text-[var(--wiki-accent)] hover:underline break-all"
          >
            {url}
          </a>
        </div>
      </figure>
    );
  }

  return (
    <figure className={compact ? 'my-0' : `my-4 ${alignWrapper}`}>
      <div
        className={
          compact
            ? 'bg-[var(--wiki-surface)] border border-[var(--wiki-border)] p-1.5'
            : 'inline-block border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-2 max-w-full'
        }
      >
        <img
          src={stripTrackingParamsFromUrl(url)}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={
            compact
              ? 'max-w-full max-h-52 object-contain block mx-auto bg-[var(--wiki-surface)]'
              : 'max-w-full max-h-[520px] object-contain block mx-auto bg-[var(--wiki-surface)]'
          }
        />
        {alt && (
          <figcaption className="mt-1.5 px-1 text-xs text-[var(--wiki-text-muted)] leading-snug text-center max-w-xl mx-auto">
            {alt}
          </figcaption>
        )}
      </div>
    </figure>
  );
}

export function WikiRenderer({
  content,
  pagesBySlug,
  currentLang = 'PT',
  currentPageSlug,
  pageTitle,
  totalArticlesCount,
  transclusionDepth = 0,
  categoriesEnabled = true,
  templatesEnabled = true,
  canCreateMissingPages = true,
  referencingPages,
  backlinksHeading = 'Artigos que referenciam este artigo',
  onNavigateSlug,
  onCreateMissingPage,
  onNavigateCategory,
  onOpenDiff,
  onMentionClick,
  onQuickAddCategory,
  categoriesLabel = 'Categorias',
  addCategoryLabel = 'Adicionar categoria',
  categoryPlaceholder = 'Nome da categoria...',
}: WikiRendererProps) {
  const { blocks, toc, categories } = useMemo(
    () =>
      parseWikiContent(content, {
        pageTitle,
        totalArticlesCount: totalArticlesCount ?? pagesBySlug.size,
        lang: currentLang,
        templatesEnabled,
      }),
    [content, pageTitle, totalArticlesCount, pagesBySlug.size, currentLang, templatesEnabled]
  );
  const [addingCat, setAddingCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [savingCat, setSavingCat] = useState(false);

  const handleQuickAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onQuickAddCategory || !newCatName.trim()) return;
    setSavingCat(true);
    try {
      await onQuickAddCategory(newCatName.trim());
      setNewCatName('');
      setAddingCat(false);
    } finally {
      setSavingCat(false);
    }
  };

  const scrollToSectionId = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const renderDiffReference = (
    slug: string | null,
    fromVer: number,
    toVer: number,
    label: string,
    key?: string | number
  ) => {
    const targetSlug = (slug || currentPageSlug || '').trim();
    if (!targetSlug) {
      return (
        <span key={key} className="text-[var(--wiki-text-muted)] font-mono text-[0.92em]">
          {label}
        </span>
      );
    }
    const targetPage = pagesBySlug.get(targetSlug);
    const href = `#/pagina/${encodeURIComponent(targetSlug)}/diff/${fromVer}/${toVer}`;
    const titleText = targetPage
      ? `Comparar revisões v${fromVer} → v${toVer} em ${targetPage.title}`
      : `Comparar revisões v${fromVer} → v${toVer} em ${targetSlug}`;

    if (onOpenDiff) {
      return (
        <a
          key={key}
          href={href}
          onClick={(e) => {
            e.preventDefault();
            onOpenDiff(targetSlug, fromVer, toVer);
          }}
          title={titleText}
          className="inline-flex items-center gap-1 font-normal text-[var(--wiki-accent)] hover:text-[var(--wiki-accent-hover)] hover:underline underline-offset-2 cursor-pointer"
        >
          <GitCompareArrows className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </a>
      );
    }

    return (
      <button
        key={key}
        type="button"
        onClick={() => onNavigateSlug(targetSlug)}
        title={titleText}
        className="inline-flex items-center gap-1 font-normal text-[var(--wiki-accent)] hover:text-[var(--wiki-accent-hover)] hover:underline underline-offset-2 cursor-pointer"
      >
        <GitCompareArrows className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </button>
    );
  };

  const renderUserMention = (
    username: string,
    label: string,
    key?: string | number
  ) => {
    const titleText = `Usuário citado: ${username} (notificado na página de discussão)`;
    if (onMentionClick) {
      return (
        <button
          key={key}
          type="button"
          onClick={() => onMentionClick(username)}
          title={titleText}
          className="inline-flex items-center gap-0.5 font-medium text-[var(--wiki-accent)] bg-[var(--wiki-surface-alt)] border border-[var(--wiki-border)] px-1 text-[0.92em] hover:border-[var(--wiki-accent)] hover:underline cursor-pointer"
        >
          {label}
        </button>
      );
    }
    return (
      <span
        key={key}
        title={titleText}
        className="inline-flex items-center gap-0.5 font-medium text-[var(--wiki-accent)] bg-[var(--wiki-surface-alt)] border border-[var(--wiki-border)] px-1 text-[0.92em]"
      >
        {label}
      </span>
    );
  };

  const renderWikiLinkButton = (
    target: string,
    label: string,
    key?: string | number
  ) => {
    const diffRef = parseDiffLinkTarget(target, currentPageSlug);
    if (diffRef) {
      return renderDiffReference(
        diffRef.slug,
        diffRef.from,
        diffRef.to,
        label,
        key
      );
    }

    const mentionedUser = parseUserLinkTarget(target);
    if (mentionedUser) {
      return renderUserMention(mentionedUser, label, key);
    }

    const { targetSlug, page: resolvedPage, sectionId, sectionTitle } =
      resolveWikiLinkPage(target, pagesBySlug, currentLang);

    if (targetSlug === '' && sectionId) {
      return (
        <a
          key={key}
          href={`#${sectionId}`}
          onClick={(e) => {
            e.preventDefault();
            scrollToSectionId(sectionId);
          }}
          title={sectionTitle ? `Ir para a seção: ${sectionTitle}` : undefined}
          className="inline font-normal text-[var(--wiki-accent)] hover:text-[var(--wiki-accent-hover)] hover:underline underline-offset-2 cursor-pointer"
        >
          {label}
        </a>
      );
    }

    const exists = resolvedPage !== undefined;
    if (!exists && !canCreateMissingPages) {
      return (
        <span
          key={key}
          title={`${target} (extensão Nova Página desativada)`}
          className="text-[var(--wiki-text-muted)]"
        >
          {label}
        </span>
      );
    }
    const cleanCreateTitle = target.split('#')[0].trim() || target;
    return (
      <button
        key={key}
        type="button"
        onClick={() =>
          exists
            ? onNavigateSlug(targetSlug, sectionId)
            : onCreateMissingPage(cleanCreateTitle)
        }
        title={
          exists
            ? sectionTitle
              ? `Abrir ${resolvedPage.title} — seção ${sectionTitle}`
              : `Abrir ${resolvedPage.title}`
            : `${cleanCreateTitle} (página ainda não existe — clique para criar)`
        }
        className={`inline font-normal underline-offset-2 hover:underline cursor-pointer ${
          exists
            ? 'text-[var(--wiki-accent)] hover:text-[var(--wiki-accent-hover)]'
            : 'text-[var(--wiki-red-link)] hover:text-[var(--wiki-red-link-hover)]'
        }`}
      >
        {label}
      </button>
    );
  };

  const renderTemplateCitation = (
    model: Extract<ResolvedTemplateModel, { kind: 'citation' }>,
    inline = false
  ) => {
    const isBlocked = model.url ? checkRestrictedLinkUrl(model.url).restricted : false;
    const isValidUrl = isSafeHttpUrl(model.url);
    const body = (
      <>
        {model.author && <span>{model.author}. </span>}
        {isBlocked ? (
          <span
            role="alert"
            className="inline-block border border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] text-[var(--wiki-alert-text)] px-1.5 py-0.5 text-xs font-mono"
          >
            {CHRONUS_DENIED_MESSAGE}
          </span>
        ) : isValidUrl && model.url ? (
          <a
            href={stripTrackingParamsFromUrl(model.url)}
            target="_blank"
            rel="noopener noreferrer nofollow"
            referrerPolicy="no-referrer"
            className="text-[var(--wiki-accent)] hover:text-[var(--wiki-accent-hover)] hover:underline"
          >
            «{model.title}»
          </a>
        ) : (
          <span>«{model.title}»</span>
        )}
        {model.publisher && <span className="italic">. {model.publisher}</span>}
        {model.extra && <span> · {model.extra}</span>}
        {model.date && <span> ({model.date})</span>}
        <span>.</span>
      </>
    );

    if (inline) {
      return (
        <span className="text-[0.95em] text-[var(--wiki-text)] bg-[var(--wiki-surface-alt)] border border-[var(--wiki-border)] px-1.5 py-0.5">
          {body}
        </span>
      );
    }
    return (
      <p className="text-sm text-[var(--wiki-text)] border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] px-4 py-2.5">
        {body}
      </p>
    );
  };

  const renderInlineTokens = (tokens: InlineToken[]): React.ReactNode =>
    tokens.map((token, idx) => {
      switch (token.type) {
        case 'text':
          return <Fragment key={idx}>{token.value}</Fragment>;
        case 'bold':
          return (
            <strong key={idx} className="font-semibold text-[var(--wiki-text)]">
              {token.value}
            </strong>
          );
        case 'italic':
          return (
            <em key={idx} className="italic">
              {token.value}
            </em>
          );
        case 'code':
          return (
            <code
              key={idx}
              className="font-mono text-[0.875em] bg-[var(--wiki-surface-alt)] border border-[var(--wiki-border)] px-1.5 py-0.5 rounded-xs text-[var(--wiki-text)]"
            >
              {token.value}
            </code>
          );
        case 'extlink': {
          if (checkRestrictedLinkUrl(token.url).restricted) {
            return (
              <span
                key={idx}
                role="alert"
                className="inline-block border border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] text-[var(--wiki-alert-text)] px-1.5 py-0.5 text-xs font-mono"
              >
                {CHRONUS_DENIED_MESSAGE}
              </span>
            );
          }
          if (!/^https?:\/\//i.test(token.url)) {
            return <Fragment key={idx}>{token.label}</Fragment>;
          }
          return (
            <a
              key={idx}
              href={stripTrackingParamsFromUrl(token.url)}
              target="_blank"
              rel="noopener noreferrer nofollow"
              referrerPolicy="no-referrer"
              className="text-[var(--wiki-accent)] hover:text-[var(--wiki-accent-hover)] hover:underline"
            >
              {token.label}
            </a>
          );
        }
        case 'image':
          return (
            <ExternalWikiImage
              key={idx}
              url={token.url}
              alt={token.alt}
              inline
            />
          );
        case 'categorylink':
          if (!categoriesEnabled) {
            return <Fragment key={idx}>{token.label}</Fragment>;
          }
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onNavigateCategory?.(token.name)}
              className="inline font-normal text-[var(--wiki-accent)] hover:text-[var(--wiki-accent-hover)] hover:underline underline-offset-2 cursor-pointer"
            >
              {token.label}
            </button>
          );
        case 'wikilink':
          return renderWikiLinkButton(token.target, token.label, idx);
        case 'mention':
          return renderUserMention(token.username, token.label, idx);
        case 'template': {
          if (!templatesEnabled) {
            return <Fragment key={idx}>{token.raw}</Fragment>;
          }
          const model = resolveBuiltInTemplate(token.parsed, currentLang);
          if (model?.kind === 'citation') {
            return <Fragment key={idx}>{renderTemplateCitation(model, true)}</Fragment>;
          }
          if (model?.kind === 'diff-ref') {
            return (
              <Fragment key={idx}>
                {renderDiffReference(
                  model.pageTarget || currentPageSlug || null,
                  model.fromVersion,
                  model.toVersion,
                  model.label,
                  idx
                )}
              </Fragment>
            );
          }
          if (model?.kind === 'article-ref') {
            const artTarget = model.section
              ? `${model.target}#${model.section}`
              : model.target;
            return (
              <Fragment key={idx}>
                {renderWikiLinkButton(artTarget, model.label || artTarget, idx)}
              </Fragment>
            );
          }
          if (model?.kind === 'user-mention') {
            return (
              <span key={idx} className="inline-flex flex-wrap items-center gap-1">
                {model.prefix && (
                  <span className="text-[var(--wiki-text-muted)]">
                    {model.prefix}{' '}
                  </span>
                )}
                {model.users.map((u, uIdx) => (
                  <Fragment key={uIdx}>
                    {uIdx > 0 && ', '}
                    {renderUserMention(u, `@${u}`, `inline-mention-${idx}-${uIdx}`)}
                  </Fragment>
                ))}
              </span>
            );
          }
          if (model?.kind === 'ambox') {
            return (
              <span
                key={idx}
                className="inline-block text-xs font-medium border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] text-[var(--wiki-text-muted)] px-1.5 py-0.5 mx-0.5"
                title={model.body}
              >
                [{model.badge}]
              </span>
            );
          }
          if (model?.kind === 'quote') {
            return (
              <q key={idx} className="italic text-[var(--wiki-text)]">
                {model.text}
              </q>
            );
          }
          if (model?.kind === 'coord') {
            return (
              <span
                key={idx}
                className="inline-flex items-center gap-1 font-mono text-xs bg-[var(--wiki-surface-alt)] border border-[var(--wiki-border)] px-1.5 py-0.5 text-[var(--wiki-text)]"
                title="Coordenadas geográficas"
              >
                <MapPin className="w-3 h-3 text-[var(--wiki-accent)] shrink-0" aria-hidden="true" />
                <span>{model.label}</span>
              </span>
            );
          }
          if (model?.kind === 'inline-text') {
            return model.title ? (
              <abbr
                key={idx}
                title={model.title}
                className="no-underline border-b border-dotted border-[var(--wiki-border-strong)] cursor-help"
              >
                {model.text}
              </abbr>
            ) : (
              <Fragment key={idx}>{model.text}</Fragment>
            );
          }
          if (model?.kind === 'anchor') {
            return <span key={idx} id={model.id} className="scroll-mt-16" />;
          }
          if (model?.kind === 'inline-tag') {
            return (
              <sup
                key={idx}
                title={model.title}
                className="text-[11px] font-sans font-normal text-[var(--wiki-accent)] ml-0.5 select-none"
              >
                [<span className="italic">{model.label}</span>]
              </sup>
            );
          }
          if (model?.kind === 'inline-code') {
            return (
              <code
                key={idx}
                className="font-mono text-[0.875em] bg-[var(--wiki-surface-alt)] border border-[var(--wiki-border)] px-1.5 py-0.5 text-[var(--wiki-text)]"
              >
                {model.text}
              </code>
            );
          }
          if (model?.kind === 'ipa') {
            return (
              <span
                key={idx}
                className="font-mono text-xs text-[var(--wiki-text)] bg-[var(--wiki-surface-alt)] border border-[var(--wiki-border)] px-1.5 py-0.5"
                title="Alfabeto Fonético Internacional"
              >
                /{model.transcription}/{model.label ? ` (${model.label})` : ''}
              </span>
            );
          }
          if (model?.kind === 'lang-span') {
            return (
              <span
                key={idx}
                lang={model.langCode}
                className="italic text-[var(--wiki-text)]"
              >
                <span className="not-italic text-xs font-mono text-[var(--wiki-text-muted)] mr-1">
                  [{model.langCode}]
                </span>
                {model.text}
              </span>
            );
          }
          if (model?.kind === 'clear') {
            return <span key={idx} className="block clear-both" aria-hidden="true" />;
          }
          const localInlineTpl = resolveLocalTemplatePage(
            token.parsed.name,
            pagesBySlug,
            currentLang
          );
          if (
            localInlineTpl &&
            transclusionDepth < 2 &&
            !localInlineTpl.content.includes('\n')
          ) {
            const expandedInline = substituteTemplatePlaceholders(
              localInlineTpl.content,
              token.parsed
            );
            return (
              <Fragment key={idx}>
                {renderInlineTokens(parseInlineTokens(expandedInline))}
              </Fragment>
            );
          }
          const tplPageTarget =
            localInlineTpl?.title ??
            `${getTemplateNamespaceForLang(currentLang)}:${token.parsed.name}`;
          return renderWikiLinkButton(tplPageTarget, token.raw, idx);
        }
      }
    });

  const renderTemplateBlock = (
    parsed: ParsedTemplateCall,
    key: number
  ): React.ReactNode => {
    if (!templatesEnabled) {
      return (
        <p key={key} className="font-mono text-xs text-[var(--wiki-text-muted)] whitespace-pre-wrap">
          {parsed.raw}
        </p>
      );
    }
    const model = resolveBuiltInTemplate(parsed, currentLang);

    if (!model) {
      const tplPage = resolveLocalTemplatePage(
        parsed.name,
        pagesBySlug,
        currentLang
      );
      if (tplPage && transclusionDepth < 2) {
        const expanded = substituteTemplatePlaceholders(tplPage.content, parsed);
        return (
          <div
            key={key}
            className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] px-4 py-3 my-3"
          >
            <WikiRenderer
              content={expanded}
              pagesBySlug={pagesBySlug}
              currentLang={tplPage.language ?? currentLang}
              currentPageSlug={currentPageSlug}
              pageTitle={pageTitle}
              totalArticlesCount={totalArticlesCount ?? pagesBySlug.size}
              transclusionDepth={transclusionDepth + 1}
              categoriesEnabled={false}
              templatesEnabled={templatesEnabled}
              canCreateMissingPages={canCreateMissingPages}
              onNavigateSlug={onNavigateSlug}
              onCreateMissingPage={onCreateMissingPage}
              onNavigateCategory={onNavigateCategory}
              onOpenDiff={onOpenDiff}
              onMentionClick={onMentionClick}
            />
          </div>
        );
      }

      const missingPrefix = getTemplateNamespaceForLang(currentLang);
      return (
        <div
          key={key}
          className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] px-3.5 py-2 text-xs text-[var(--wiki-text-muted)] font-mono"
        >
          {renderWikiLinkButton(
            `${missingPrefix}:${parsed.name}`,
            parsed.raw,
            `tpl-missing-${key}`
          )}
        </div>
      );
    }

    switch (model.kind) {
      case 'infobox': {
        const headerBg =
          model.headerTone === 'nature'
            ? 'bg-[var(--wiki-info-nature)]'
            : model.headerTone === 'bio'
              ? 'bg-[var(--wiki-info-bio)]'
              : model.headerTone === 'geo'
                ? 'bg-[var(--wiki-info-geo)]'
                : model.headerTone === 'science'
                  ? 'bg-[var(--wiki-info-science)]'
                  : model.headerTone === 'tech'
                    ? 'bg-[var(--wiki-info-tech)]'
                    : model.headerTone === 'culture'
                      ? 'bg-[var(--wiki-info-culture)]'
                      : model.headerTone === 'sport'
                        ? 'bg-[var(--wiki-info-sport)]'
                        : model.headerTone === 'institution'
                          ? 'bg-[var(--wiki-info-institution)]'
                          : 'bg-[var(--wiki-info-neutral)]';
        const rows =
          model.rows && model.rows.length > 0
            ? model.rows
            : model.fields.map((f) => ({
                type: 'field' as const,
                label: f.label,
                value: f.value,
              }));

        return (
          <aside
            key={key}
            aria-label={model.title}
            className="sm:float-right sm:w-72 sm:ml-6 mb-5 clear-right border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] text-sm leading-snug"
          >
            <div className={`${headerBg} px-3.5 py-2.5 text-center border-b border-[var(--wiki-border-strong)]`}>
              {model.headerLabel && (
                <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--wiki-text-muted)] mb-0.5">
                  {model.headerLabel}
                </div>
              )}
              <div className="font-serif text-base font-semibold text-[var(--wiki-text)]">
                {model.title}
              </div>
              {model.subtitle && (
                <div className="text-xs text-[var(--wiki-text-muted)] mt-0.5">
                  {renderInlineTokens(parseInlineTokens(model.subtitle))}
                </div>
              )}
            </div>

            {model.imageUrl && isSafeHttpUrl(model.imageUrl) && (
              <div className="p-2.5 border-b border-[var(--wiki-border)] bg-[var(--wiki-surface)]">
                <ExternalWikiImage
                  url={model.imageUrl}
                  alt={model.imageCaption || model.title}
                  compact
                />
              </div>
            )}

            {rows.length > 0 && (
              <dl className="divide-y divide-[var(--wiki-border)]">
                {rows.map((row, fIdx) =>
                  row.type === 'section' ? (
                    <div
                      key={fIdx}
                      className={`${headerBg} px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--wiki-text)] text-center`}
                    >
                      {row.title}
                    </div>
                  ) : (
                    <div
                      key={fIdx}
                      className="grid grid-cols-5 gap-2 px-3 py-2 text-xs"
                    >
                      <dt className="col-span-2 font-semibold text-[var(--wiki-text-muted)] break-words">
                        {row.label}
                      </dt>
                      <dd className="col-span-3 text-[var(--wiki-text)] break-words">
                        {renderInlineTokens(parseInlineTokens(row.value))}
                      </dd>
                    </div>
                  )
                )}
              </dl>
            )}

            {model.footer && (
              <div className="border-t border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-hover)] px-3 py-2 text-[11px] text-[var(--wiki-text-muted)] text-center">
                {renderInlineTokens(parseInlineTokens(model.footer))}
              </div>
            )}
          </aside>
        );
      }

      case 'ambox': {
        const toneStyles =
          model.tone === 'alert'
            ? 'border-[var(--wiki-alert-border)] bg-[var(--wiki-alert-bg)] text-[var(--wiki-alert-text)]'
            : model.tone === 'warning'
              ? 'border-[var(--wiki-warn-border)] bg-[var(--wiki-warn-bg)] text-[var(--wiki-text)]'
              : model.tone === 'notice'
                ? 'border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] text-[var(--wiki-text)]'
                : 'border-[var(--wiki-accent)]/40 bg-[var(--wiki-surface-alt)] text-[var(--wiki-text)]';
        const Icon =
          model.tone === 'alert'
            ? AlertCircle
            : model.tone === 'warning'
              ? AlertTriangle
              : model.tone === 'notice'
                ? BookOpen
                : Info;
        const iconColor =
          model.tone === 'alert'
            ? 'text-[var(--wiki-red-link)]'
            : model.tone === 'warning'
              ? 'text-[var(--wiki-warn-text)]'
              : model.tone === 'notice'
                ? 'text-[var(--wiki-text-muted)]'
                : 'text-[var(--wiki-accent)]';

        return (
          <div
            key={key}
            role="note"
            className={`border px-4 py-3 flex items-start gap-3 ${toneStyles}`}
          >
            <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} aria-hidden="true" />
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-semibold leading-snug">{model.title}</p>
              {model.body && (
                <p className="text-xs text-[var(--wiki-text-muted)] leading-relaxed">
                  {renderInlineTokens(parseInlineTokens(model.body))}
                </p>
              )}
            </div>
          </div>
        );
      }

      case 'hatnote': {
        const isEn = currentLang.toUpperCase() === 'EN';
        return (
          <p
            key={key}
            className="pl-4 text-sm italic text-[var(--wiki-text-muted)] leading-relaxed"
          >
            {model.variant === 'main' && (
              <>
                <span>{isEn ? 'Main article: ' : 'Artigo principal: '}</span>
                {model.targets.map((t, tIdx) => (
                  <Fragment key={tIdx}>
                    {tIdx > 0 && ', '}
                    {renderWikiLinkButton(t, t, `hat-${key}-${tIdx}`)}
                  </Fragment>
                ))}
              </>
            )}
            {model.variant === 'seealso' && (
              <>
                <span>{isEn ? 'See also: ' : 'Ver também: '}</span>
                {model.targets.map((t, tIdx) => (
                  <Fragment key={tIdx}>
                    {tIdx > 0 && ', '}
                    {renderWikiLinkButton(t, t, `see-${key}-${tIdx}`)}
                  </Fragment>
                ))}
              </>
            )}
            {model.variant === 'note' && model.text && (
              <>{renderInlineTokens(parseInlineTokens(model.text))}</>
            )}
            {model.variant === 'distinguish' && (
              <>
                <span>
                  {isEn
                    ? 'Not to be confused with '
                    : 'Não confundir com '}
                </span>
                {model.targets.map((t, tIdx) => (
                  <Fragment key={tIdx}>
                    {tIdx > 0 && ', '}
                    {renderWikiLinkButton(t, t, `dist-${key}-${tIdx}`)}
                  </Fragment>
                ))}
                <span>.</span>
              </>
            )}
            {model.variant === 'redirect' && (
              <>
                <span>
                  {isEn
                    ? `"${model.text || ''}" redirects here. For other uses, see `
                    : `"${model.text || ''}" redireciona para este artigo. Para outros significados, veja `}
                </span>
                {model.targets.map((t, tIdx) => (
                  <Fragment key={tIdx}>
                    {tIdx > 0 && ', '}
                    {renderWikiLinkButton(t, t, `redir-${key}-${tIdx}`)}
                  </Fragment>
                ))}
                <span>.</span>
              </>
            )}
            {model.variant === 'further' && (
              <>
                <span>{isEn ? 'Further information: ' : 'Mais detalhes: '}</span>
                {model.targets.map((t, tIdx) => (
                  <Fragment key={tIdx}>
                    {tIdx > 0 && ', '}
                    {renderWikiLinkButton(t, t, `further-${key}-${tIdx}`)}
                  </Fragment>
                ))}
              </>
            )}
            {model.variant === 'about' && (
              <>
                <span>
                  {model.aboutTopic
                    ? isEn
                      ? `This article is about ${model.aboutTopic}. For ${model.text || 'other uses'}, see `
                      : `Este artigo é sobre ${model.aboutTopic}. Para ${model.text || 'outros significados'}, veja `
                    : isEn
                      ? `For ${model.text || 'other uses'}, see `
                      : `Para ${model.text || 'outros significados'}, veja `}
                </span>
                {model.targets.map((t, tIdx) => (
                  <Fragment key={tIdx}>
                    {tIdx > 0 && ', '}
                    {renderWikiLinkButton(t, t, `about-${key}-${tIdx}`)}
                  </Fragment>
                ))}
                <span>.</span>
              </>
            )}
            {model.variant === 'for' && (
              <>
                <span>
                  {model.text
                    ? isEn
                      ? `For ${model.text}, see `
                      : `Para ${model.text}, veja `
                    : isEn
                      ? 'For other uses, see '
                      : 'Para outros significados, veja '}
                </span>
                {model.targets.map((t, tIdx) => (
                  <Fragment key={tIdx}>
                    {tIdx > 0 && ', '}
                    {renderWikiLinkButton(t, t, `for-${key}-${tIdx}`)}
                  </Fragment>
                ))}
                <span>.</span>
              </>
            )}
          </p>
        );
      }

      case 'quote':
        return (
          <blockquote
            key={key}
            className="my-4 border-y border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] px-5 py-4 space-y-2"
          >
            <div className="flex items-start gap-2.5">
              <Quote
                className="w-4 h-4 text-[var(--wiki-border-strong)] shrink-0 mt-1"
                aria-hidden="true"
              />
              <p className="font-serif italic text-[var(--wiki-text)] leading-relaxed">
                {renderInlineTokens(parseInlineTokens(model.text))}
              </p>
            </div>
            {(model.author || model.source) && (
              <footer className="pl-6 text-xs text-[var(--wiki-text-muted)]">
                — {[model.author, model.source].filter(Boolean).join(', ')}
              </footer>
            )}
          </blockquote>
        );

      case 'citation':
        return <Fragment key={key}>{renderTemplateCitation(model, false)}</Fragment>;

      case 'references':
        return (
          <div
            key={key}
            className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] px-4 py-3 text-xs text-[var(--wiki-text-muted)] leading-relaxed"
          >
            {model.title}
          </div>
        );

      case 'navbox':
        return (
          <nav
            key={key}
            aria-label={model.title}
            className="my-6 clear-both border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-xs"
          >
            <div className="bg-[var(--wiki-surface-hover)] px-3.5 py-2 text-center font-semibold text-[var(--wiki-text)] border-b border-[var(--wiki-border-strong)]">
              {model.title}
            </div>
            {model.rows.length > 0 && (
              <table className="w-full border-collapse">
                <tbody>
                  {model.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="border-t border-[var(--wiki-border)] first:border-t-0">
                      <th
                        scope="row"
                        className="bg-[var(--wiki-surface-alt)] px-3 py-2 font-semibold text-[var(--wiki-text)] text-right w-32 sm:w-40 align-top border-r border-[var(--wiki-border)]"
                      >
                        {row.group}
                      </th>
                      <td className="px-3 py-2 text-[var(--wiki-text)] leading-relaxed">
                        {renderInlineTokens(parseInlineTokens(row.items))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </nav>
        );

      case 'coord':
        return (
          <div
            key={key}
            className="inline-flex items-center gap-1.5 border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] px-3 py-1.5 text-xs font-mono text-[var(--wiki-text)]"
          >
            <MapPin className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0" aria-hidden="true" />
            <span>{model.label}</span>
          </div>
        );

      case 'inline-text':
        return (
          <p key={key} className="text-[var(--wiki-text)]">
            {model.text}
          </p>
        );

      case 'columns': {
        const colGridClass =
          model.cols >= 4
            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
            : model.cols === 3
              ? 'grid-cols-1 sm:grid-cols-3'
              : 'grid-cols-1 sm:grid-cols-2';
        return (
          <div
            key={key}
            className="border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] p-4 my-3"
          >
            <ul className={`grid ${colGridClass} gap-x-6 gap-y-1.5 list-disc pl-5 text-sm text-[var(--wiki-text)]`}>
              {model.items.map((item, cIdx) => (
                <li key={cIdx}>{renderInlineTokens(parseInlineTokens(item))}</li>
              ))}
            </ul>
          </div>
        );
      }

      case 'timeline':
        return (
          <section
            key={key}
            aria-label={model.title || 'Cronologia'}
            className="my-4 border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)]"
          >
            {model.title && (
              <div className="bg-[var(--wiki-surface-hover)] px-3.5 py-2 text-xs font-semibold text-[var(--wiki-text)] border-b border-[var(--wiki-border-strong)]">
                {model.title}
              </div>
            )}
            <ol className="divide-y divide-[var(--wiki-border)]">
              {model.items.map((item, tIdx) => (
                <li
                  key={tIdx}
                  className="grid grid-cols-1 sm:grid-cols-5 gap-2 px-3.5 py-2.5 text-sm"
                >
                  <div className="sm:col-span-1 font-mono text-xs font-semibold text-[var(--wiki-accent)] tabular-nums">
                    {item.date}
                  </div>
                  <div className="sm:col-span-4 space-y-0.5">
                    <div className="font-medium text-[var(--wiki-text)] leading-snug">
                      {renderInlineTokens(parseInlineTokens(item.title))}
                    </div>
                    {item.description && (
                      <p className="text-xs text-[var(--wiki-text-muted)] leading-relaxed">
                        {renderInlineTokens(parseInlineTokens(item.description))}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        );

      case 'glossary':
        return (
          <section
            key={key}
            aria-label={model.title || 'Glossário'}
            className="my-4 border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)]"
          >
            {model.title && (
              <div className="bg-[var(--wiki-surface-hover)] px-3.5 py-2 text-xs font-semibold text-[var(--wiki-text)] border-b border-[var(--wiki-border-strong)]">
                {model.title}
              </div>
            )}
            <dl className="divide-y divide-[var(--wiki-border)]">
              {model.items.map((item, gIdx) => (
                <div
                  key={gIdx}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-2 px-3.5 py-2.5 text-sm"
                >
                  <dt className="sm:col-span-1 font-semibold text-[var(--wiki-text)] break-words">
                    {renderInlineTokens(parseInlineTokens(item.term))}
                  </dt>
                  <dd className="sm:col-span-3 text-[var(--wiki-text)] text-xs sm:text-sm leading-relaxed">
                    {renderInlineTokens(parseInlineTokens(item.definition))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        );

      case 'portal': {
        const isEn = currentLang.toUpperCase() === 'EN';
        return (
          <nav
            key={key}
            aria-label={model.title || (isEn ? 'Portals' : 'Portais')}
            className="my-4 border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] px-3.5 py-2.5 text-xs text-[var(--wiki-text-muted)] flex flex-wrap items-center gap-x-2 gap-y-1"
          >
            <BookOpen className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0" aria-hidden="true" />
            <span className="font-semibold text-[var(--wiki-text)]">
              {model.title || (isEn ? 'Related portals:' : 'Portais relacionados:')}
            </span>
            {model.portals.map((portalName, pIdx) => (
              <Fragment key={pIdx}>
                {pIdx > 0 && <span aria-hidden="true">·</span>}
                {renderWikiLinkButton(`Portal:${portalName}`, portalName, `portal-${key}-${pIdx}`)}
              </Fragment>
            ))}
          </nav>
        );
      }

      case 'anchor':
        return <span key={key} id={model.id} className="block scroll-mt-16" />;

      case 'inline-tag':
        return (
          <p
            key={key}
            title={model.title}
            className="text-xs italic text-[var(--wiki-accent)]"
          >
            [{model.label}]
          </p>
        );

      case 'inline-code':
        return (
          <p key={key} className="my-2">
            <code className="font-mono text-xs bg-[var(--wiki-surface-alt)] border border-[var(--wiki-border)] px-2 py-1 text-[var(--wiki-text)]">
              {model.text}
            </code>
          </p>
        );

      case 'legend':
        return (
          <aside
            key={key}
            aria-label={model.title || 'Legenda'}
            className="my-4 border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] max-w-md"
          >
            {model.title && (
              <div className="bg-[var(--wiki-surface-hover)] px-3.5 py-2 text-xs font-semibold text-[var(--wiki-text)] border-b border-[var(--wiki-border-strong)]">
                {model.title}
              </div>
            )}
            <ul className="divide-y divide-[var(--wiki-border)] px-3.5 py-1.5">
              {model.items.map((item, lIdx) => (
                <li
                  key={lIdx}
                  className="flex items-center gap-2.5 py-1.5 text-xs text-[var(--wiki-text)]"
                >
                  <span
                    className={`w-3.5 h-3.5 shrink-0 border border-[var(--wiki-border-strong)] ${item.colorClass}`}
                    aria-hidden="true"
                  />
                  <span>{renderInlineTokens(parseInlineTokens(item.label))}</span>
                </li>
              ))}
            </ul>
          </aside>
        );

      case 'comparison':
        return (
          <section
            key={key}
            aria-label={model.title || 'Tabela comparativa'}
            className="my-4 border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] overflow-x-auto"
          >
            {model.title && (
              <div className="bg-[var(--wiki-surface-hover)] px-3.5 py-2 text-xs font-semibold text-[var(--wiki-text)] border-b border-[var(--wiki-border-strong)]">
                {model.title}
              </div>
            )}
            <table className="w-full border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[var(--wiki-surface-alt)] border-b border-[var(--wiki-border-strong)] text-left">
                  <th className="px-3.5 py-2 font-semibold text-[var(--wiki-text)] w-1/2 border-r border-[var(--wiki-border)]">
                    {model.leftHeader}
                  </th>
                  <th className="px-3.5 py-2 font-semibold text-[var(--wiki-text)] w-1/2">
                    {model.rightHeader}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--wiki-border)]">
                {model.rows.map((row, cIdx) => (
                  <tr key={cIdx}>
                    <td className="px-3.5 py-2 text-[var(--wiki-text)] align-top border-r border-[var(--wiki-border)]">
                      {renderInlineTokens(parseInlineTokens(row.left))}
                    </td>
                    <td className="px-3.5 py-2 text-[var(--wiki-text)] align-top">
                      {renderInlineTokens(parseInlineTokens(row.right))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        );

      case 'clear':
        return <div key={key} className="clear-both h-0" aria-hidden="true" />;

      case 'collapse':
        return (
          <details key={key} className="my-4 border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)]">
            <summary className="bg-[var(--wiki-surface-hover)] px-3.5 py-2 text-xs font-semibold text-[var(--wiki-text)] cursor-pointer select-none">
              {model.title}
            </summary>
            <div className="px-4 py-3 text-sm text-[var(--wiki-text)] leading-relaxed border-t border-[var(--wiki-border)]">
              {renderInlineTokens(parseInlineTokens(model.content))}
            </div>
          </details>
        );

      case 'authority':
        return (
          <aside
            key={key}
            aria-label={model.title}
            className="my-4 border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] text-xs"
          >
            <div className="bg-[var(--wiki-surface-hover)] px-3.5 py-1.5 font-semibold text-[var(--wiki-text)] border-b border-[var(--wiki-border-strong)]">
              {model.title}
            </div>
            <dl className="flex flex-wrap gap-x-5 gap-y-1.5 px-3.5 py-2 tabular-nums font-mono">
              {model.entries.map((entry, aIdx) => (
                <div key={aIdx} className="flex items-center gap-1.5">
                  <dt className="font-semibold text-[var(--wiki-text-muted)]">{entry.label}:</dt>
                  <dd className="text-[var(--wiki-text)]">{entry.value}</dd>
                </div>
              ))}
            </dl>
          </aside>
        );

      case 'lang-span':
        return (
          <p key={key} lang={model.langCode} className="italic text-[var(--wiki-text)]">
            <span className="not-italic text-xs font-mono text-[var(--wiki-text-muted)] mr-1.5">
              [{model.langCode}]
            </span>
            {model.text}
          </p>
        );

      case 'ipa':
        return (
          <p
            key={key}
            className="font-mono text-xs text-[var(--wiki-text)] bg-[var(--wiki-surface-alt)] border border-[var(--wiki-border)] inline-block px-2.5 py-1"
            title="Alfabeto Fonético Internacional"
          >
            /{model.transcription}/{model.label ? ` (${model.label})` : ''}
          </p>
        );

      case 'diff-ref': {
        const resolvedSlug = model.pageTarget || currentPageSlug || null;
        return (
          <aside
            key={key}
            aria-label={model.label}
            className="my-3 border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface-alt)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
          >
            <div className="flex flex-wrap items-center gap-2">
              {renderDiffReference(
                resolvedSlug,
                model.fromVersion,
                model.toVersion,
                model.label,
                `block-diff-${key}`
              )}
              {model.note && (
                <span className="text-[var(--wiki-text-muted)]">— {model.note}</span>
              )}
            </div>
            {resolvedSlug && (
              <span className="font-mono text-[11px] text-[var(--wiki-text-muted)] tabular-nums">
                {resolvedSlug} · v{model.fromVersion}→v{model.toVersion}
              </span>
            )}
          </aside>
        );
      }

      case 'article-ref': {
        const fullTarget = model.section
          ? `${model.target}#${model.section}`
          : model.target;
        return (
          <aside
            key={key}
            aria-label={model.label || model.target}
            className="my-3 border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] px-4 py-2.5 space-y-1 text-sm"
          >
            <div className="flex flex-wrap items-center gap-2">
              <FileText
                className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0"
                aria-hidden="true"
              />
              {renderWikiLinkButton(
                fullTarget,
                model.label || (model.section ? `${model.target} — ${model.section}` : model.target),
                `art-ref-${key}`
              )}
              {model.note && (
                <span className="text-xs text-[var(--wiki-text-muted)]">
                  ({model.note})
                </span>
              )}
            </div>
            {model.excerpt && (
              <p className="text-xs text-[var(--wiki-text-muted)] pl-5 leading-relaxed">
                {renderInlineTokens(parseInlineTokens(model.excerpt))}
              </p>
            )}
          </aside>
        );
      }

      case 'user-mention':
        return (
          <p
            key={key}
            className="my-2 text-sm text-[var(--wiki-text)] flex flex-wrap items-center gap-1.5"
          >
            <AtSign
              className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0"
              aria-hidden="true"
            />
            {model.prefix && (
              <span className="text-[var(--wiki-text-muted)]">{model.prefix}</span>
            )}
            {model.users.map((u, uIdx) => (
              <Fragment key={uIdx}>
                {uIdx > 0 && ','}
                {renderUserMention(u, `@${u}`, `block-mention-${key}-${uIdx}`)}
              </Fragment>
            ))}
          </p>
        );
    }
  };

  return (
    <div className="max-w-3xl text-[var(--wiki-text)] text-[15.5px] leading-[1.7] space-y-4 flow-root">
      {toc.length >= 2 && (
        <nav
          aria-label="Índice do artigo"
          className="bg-[var(--wiki-surface-alt)] border border-[var(--wiki-border)] p-4 max-w-sm my-5"
        >
          <p className="text-xs font-semibold text-[var(--wiki-text)] mb-2">Índice</p>
          <ol className="space-y-1 text-sm tabular-nums">
            {toc.map((entry, idx) => (
              <li
                key={entry.id}
                className={entry.level === 3 ? 'pl-4' : ''}
              >
                <a
                  href={`#${entry.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSectionId(entry.id);
                  }}
                  className="text-[var(--wiki-accent)] hover:underline"
                >
                  <span className="text-[var(--wiki-text-muted)] mr-1.5">{idx + 1}.</span>
                  {entry.text}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      )}

      {blocks.map((block, index) => {
        switch (block.type) {
          case 'template':
            return renderTemplateBlock(block.parsed, index);
          case 'heading':
            if (block.level === 2) {
              return (
                <h2
                  key={index}
                  id={block.id}
                  className={`font-serif text-[1.45rem] font-normal text-[var(--wiki-text)] border-b border-[var(--wiki-border)] pb-1 pt-4 ${getAlignClass(block.align, false)}`}
                >
                  {block.text}
                </h2>
              );
            }
            return (
              <h3
                key={index}
                id={block.id}
                className={`font-sans text-[1.1rem] font-semibold text-[var(--wiki-text)] pt-2 ${getAlignClass(block.align, false)}`}
              >
                {block.text}
              </h3>
            );
          case 'paragraph':
            return (
              <p
                key={index}
                className={`text-[var(--wiki-text)] ${getAlignClass(block.align, true)}`}
              >
                {renderInlineTokens(block.tokens)}
              </p>
            );
          case 'blockquote':
            return (
              <blockquote
                key={index}
                className={`bg-[var(--wiki-surface-alt)] border border-[var(--wiki-border)] px-5 py-3.5 text-[var(--wiki-text-muted)] italic ${getAlignClass(block.align, true)}`}
              >
                {renderInlineTokens(block.tokens)}
              </blockquote>
            );
          case 'ul':
            return (
              <ul
                key={index}
                className={`list-disc pl-6 space-y-1.5 text-[var(--wiki-text)] ${getAlignClass(block.align, true)}`}
              >
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx}>{renderInlineTokens(item)}</li>
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol
                key={index}
                className={`list-decimal pl-6 space-y-1.5 text-[var(--wiki-text)] tabular-nums ${getAlignClass(block.align, true)}`}
              >
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx}>{renderInlineTokens(item)}</li>
                ))}
              </ol>
            );
          case 'image':
            return (
              <ExternalWikiImage
                key={index}
                url={block.url}
                alt={block.alt}
                align={block.align}
              />
            );
          case 'codeblock':
            return (
              <pre
                key={index}
                className="font-mono text-xs bg-[var(--wiki-surface-alt)] border border-[var(--wiki-border)] p-4 overflow-x-auto leading-relaxed text-[var(--wiki-text)]"
              >
                <code>{block.code}</code>
              </pre>
            );
          case 'hr':
            return (
              <hr key={index} className="border-0 border-t border-[var(--wiki-border)] my-6" />
            );
        }
      })}

      {referencingPages && referencingPages.length > 0 && (
        <section
          aria-label={backlinksHeading}
          className="mt-8 clear-both border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] px-4 py-3 text-sm space-y-2"
        >
          <h2 className="text-xs font-semibold text-[var(--wiki-text)] flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-[var(--wiki-accent)] shrink-0" aria-hidden="true" />
            <span>
              {backlinksHeading} ({referencingPages.length})
            </span>
          </h2>
          <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
            {referencingPages.map((refPage) => (
              <li key={refPage.slug} className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onNavigateSlug(refPage.slug)}
                  className="text-[var(--wiki-accent)] hover:text-[var(--wiki-accent-hover)] hover:underline cursor-pointer"
                >
                  {refPage.title}
                </button>
                <span className="font-mono text-[10px] text-[var(--wiki-text-muted)]">
                  ({(refPage.language ?? 'PT').toUpperCase()})
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {categoriesEnabled && (categories.length > 0 || onQuickAddCategory) && (
        <nav
          aria-label={categoriesLabel}
          className="mt-6 clear-both border border-[var(--wiki-border)] bg-[var(--wiki-surface-alt)] px-4 py-3 text-sm space-y-2.5"
        >
          <div className="flex flex-wrap items-center gap-y-1.5">
            <span className="font-semibold text-[var(--wiki-text)] mr-2">
              {categoriesLabel}:
            </span>
            {categories.length === 0 ? (
              <span className="text-xs text-[var(--wiki-text-muted)] mr-3">—</span>
            ) : (
              categories.map((cat, idx) => (
                <Fragment key={slugifyWikiTitle(cat)}>
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-[var(--wiki-border-strong)] mx-2">
                      |
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigateCategory?.(cat)}
                    className="text-[var(--wiki-accent)] hover:text-[var(--wiki-accent-hover)] hover:underline cursor-pointer"
                  >
                    {cat}
                  </button>
                </Fragment>
              ))
            )}
            {onQuickAddCategory && !addingCat && (
              <button
                type="button"
                onClick={() => setAddingCat(true)}
                className="ml-3 text-xs text-[var(--wiki-accent)] hover:underline whitespace-nowrap cursor-pointer"
              >
                + {addCategoryLabel}
              </button>
            )}
          </div>

          {onQuickAddCategory && addingCat && (
            <form
              onSubmit={(e) => void handleQuickAddSubmit(e)}
              className="flex flex-wrap items-center gap-2 pt-1"
            >
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder={categoryPlaceholder}
                disabled={savingCat}
                className="border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] px-2.5 py-1 text-xs text-[var(--wiki-text)] focus:outline-none focus:border-[var(--wiki-accent)] min-w-[210px]"
              />
              <button
                type="submit"
                disabled={savingCat || !newCatName.trim()}
                className="px-3 py-1 text-xs font-medium bg-[var(--wiki-accent-btn)] text-white hover:bg-[var(--wiki-accent-btn-hover)] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                {savingCat ? '...' : addCategoryLabel}
              </button>
              <button
                type="button"
                disabled={savingCat}
                onClick={() => {
                  setAddingCat(false);
                  setNewCatName('');
                }}
                className="px-2.5 py-1 text-xs border border-[var(--wiki-border-strong)] bg-[var(--wiki-surface)] text-[var(--wiki-text)] hover:bg-[var(--wiki-surface-hover)] transition-colors whitespace-nowrap cursor-pointer"
              >
                ×
              </button>
            </form>
          )}
        </nav>
      )}
    </div>
  );
}
