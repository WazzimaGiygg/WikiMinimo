import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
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
  parseInlineTokens,
  parseWikiContent,
  resolveWikiLinkPage,
  slugifyWikiTitle,
  type InlineToken,
  type TextAlign,
} from '../lib/wikiParser';
import {
  normalizeTemplateKey,
  resolveBuiltInTemplate,
  type ParsedTemplateCall,
  type ResolvedTemplateModel,
} from '../lib/wikiTemplates';
import type { WikiPage } from '../types/wiki';

interface WikiRendererProps {
  content: string;
  pagesBySlug: Map<string, WikiPage>;
  currentLang?: string;
  pageTitle?: string;
  totalArticlesCount?: number;
  transclusionDepth?: number;
  categoriesEnabled?: boolean;
  templatesEnabled?: boolean;
  canCreateMissingPages?: boolean;
  onNavigateSlug: (slug: string) => void;
  onCreateMissingPage: (title: string) => void;
  onNavigateCategory?: (categoryName: string) => void;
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
  try {
    const parsed = new URL(rawUrl.trim());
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
          className="inline-block border border-[#BA0000]/40 bg-[#FEE7E6] text-[#8B0000] px-1.5 py-0.5 text-xs font-mono"
        >
          {CHRONUS_DENIED_MESSAGE}
        </span>
      );
    }
    return (
      <figure className={compact ? 'my-1' : `my-4 ${alignWrapper}`}>
        <div
          role="alert"
          className="border border-[#BA0000]/40 bg-[#FEE7E6] px-4 py-3 text-xs text-[#8B0000] font-mono max-w-lg"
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
          className="text-[#3366CC] hover:underline"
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
        className="inline-block max-h-12 max-w-full align-middle border border-[#EAECF0] bg-[#F8F9FA] mx-1"
      />
    );
  }

  if (failed) {
    return (
      <figure className={compact ? 'my-1' : `my-4 ${alignWrapper}`}>
        <div className="border border-[#EAECF0] bg-[#F8F9FA] px-3 py-2 text-xs text-[#54595D] max-w-lg">
          <span>{alt ? `${alt} — ` : ''}</span>
          <a
            href={stripTrackingParamsFromUrl(url)}
            target="_blank"
            rel="noopener noreferrer nofollow"
            referrerPolicy="no-referrer"
            className="text-[#3366CC] hover:underline break-all"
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
            ? 'bg-white border border-[#EAECF0] p-1.5'
            : 'inline-block border border-[#EAECF0] bg-[#F8F9FA] p-2 max-w-full'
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
              ? 'max-w-full max-h-52 object-contain block mx-auto bg-white'
              : 'max-w-full max-h-[520px] object-contain block mx-auto bg-white'
          }
        />
        {alt && (
          <figcaption className="mt-1.5 px-1 text-xs text-[#54595D] leading-snug text-center max-w-xl mx-auto">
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
  pageTitle,
  totalArticlesCount,
  transclusionDepth = 0,
  categoriesEnabled = true,
  templatesEnabled = true,
  canCreateMissingPages = true,
  onNavigateSlug,
  onCreateMissingPage,
  onNavigateCategory,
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

  const renderWikiLinkButton = (
    target: string,
    label: string,
    key?: string | number
  ) => {
    const { targetSlug, page: resolvedPage } = resolveWikiLinkPage(
      target,
      pagesBySlug,
      currentLang
    );
    const exists = resolvedPage !== undefined;
    if (!exists && !canCreateMissingPages) {
      return (
        <span
          key={key}
          title={`${target} (extensão Nova Página desativada)`}
          className="text-[#54595D]"
        >
          {label}
        </span>
      );
    }
    return (
      <button
        key={key}
        type="button"
        onClick={() =>
          exists ? onNavigateSlug(targetSlug) : onCreateMissingPage(target)
        }
        title={
          exists
            ? `Abrir ${target}`
            : `${target} (página ainda não existe — clique para criar)`
        }
        className={`inline font-normal underline-offset-2 hover:underline cursor-pointer ${
          exists
            ? 'text-[#3366CC] hover:text-[#447FF5]'
            : 'text-[#BA0000] hover:text-[#D33]'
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
            className="inline-block border border-[#BA0000]/40 bg-[#FEE7E6] text-[#8B0000] px-1.5 py-0.5 text-xs font-mono"
          >
            {CHRONUS_DENIED_MESSAGE}
          </span>
        ) : isValidUrl && model.url ? (
          <a
            href={stripTrackingParamsFromUrl(model.url)}
            target="_blank"
            rel="noopener noreferrer nofollow"
            referrerPolicy="no-referrer"
            className="text-[#3366CC] hover:text-[#447FF5] hover:underline"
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
        <span className="text-[0.95em] text-[#202122] bg-[#F8F9FA] border border-[#EAECF0] px-1.5 py-0.5">
          {body}
        </span>
      );
    }
    return (
      <p className="text-sm text-[#202122] border border-[#EAECF0] bg-[#F8F9FA] px-4 py-2.5">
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
            <strong key={idx} className="font-semibold text-[#202122]">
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
              className="font-mono text-[0.875em] bg-[#F8F9FA] border border-[#EAECF0] px-1.5 py-0.5 rounded-xs text-[#202122]"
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
                className="inline-block border border-[#BA0000]/40 bg-[#FEE7E6] text-[#8B0000] px-1.5 py-0.5 text-xs font-mono"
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
              className="text-[#3366CC] hover:text-[#447FF5] hover:underline"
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
              className="inline font-normal text-[#3366CC] hover:text-[#447FF5] hover:underline underline-offset-2 cursor-pointer"
            >
              {token.label}
            </button>
          );
        case 'wikilink':
          return renderWikiLinkButton(token.target, token.label, idx);
        case 'template': {
          if (!templatesEnabled) {
            return <Fragment key={idx}>{token.raw}</Fragment>;
          }
          const model = resolveBuiltInTemplate(token.parsed, currentLang);
          if (model?.kind === 'citation') {
            return <Fragment key={idx}>{renderTemplateCitation(model, true)}</Fragment>;
          }
          if (model?.kind === 'ambox') {
            return (
              <span
                key={idx}
                className="inline-block text-xs font-medium border border-[#A2A9B1] bg-[#F8F9FA] text-[#54595D] px-1.5 py-0.5 mx-0.5"
                title={model.body}
              >
                [{model.badge}]
              </span>
            );
          }
          if (model?.kind === 'quote') {
            return (
              <q key={idx} className="italic text-[#202122]">
                {model.text}
              </q>
            );
          }
          if (model?.kind === 'coord') {
            return (
              <span
                key={idx}
                className="inline-flex items-center gap-1 font-mono text-xs bg-[#F8F9FA] border border-[#EAECF0] px-1.5 py-0.5 text-[#202122]"
                title="Coordenadas geográficas"
              >
                <MapPin className="w-3 h-3 text-[#3366CC] shrink-0" aria-hidden="true" />
                <span>{model.label}</span>
              </span>
            );
          }
          if (model?.kind === 'inline-text') {
            return model.title ? (
              <abbr
                key={idx}
                title={model.title}
                className="no-underline border-b border-dotted border-[#A2A9B1] cursor-help"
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
                className="text-[11px] font-sans font-normal text-[#3366CC] ml-0.5 select-none"
              >
                [<span className="italic">{model.label}</span>]
              </sup>
            );
          }
          if (model?.kind === 'inline-code') {
            return (
              <code
                key={idx}
                className="font-mono text-[0.875em] bg-[#F8F9FA] border border-[#EAECF0] px-1.5 py-0.5 text-[#202122]"
              >
                {model.text}
              </code>
            );
          }
          if (model?.kind === 'ipa') {
            return (
              <span
                key={idx}
                className="font-mono text-xs text-[#202122] bg-[#F8F9FA] border border-[#EAECF0] px-1.5 py-0.5"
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
                className="italic text-[#202122]"
              >
                <span className="not-italic text-xs font-mono text-[#54595D] mr-1">
                  [{model.langCode}]
                </span>
                {model.text}
              </span>
            );
          }
          if (model?.kind === 'clear') {
            return <span key={idx} className="block clear-both" aria-hidden="true" />;
          }
          const tplPageTarget = `Predefinição:${token.parsed.name}`;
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
        <p key={key} className="font-mono text-xs text-[#54595D] whitespace-pre-wrap">
          {parsed.raw}
        </p>
      );
    }
    const model = resolveBuiltInTemplate(parsed, currentLang);

    if (!model) {
      // Attempt local Predefinição:... or Template:... page transclusion
      const candidateNames = [
        `Predefinição:${parsed.name}`,
        `Template:${parsed.name}`,
        parsed.name,
      ];
      for (const candidate of candidateNames) {
        const { page: tplPage } = resolveWikiLinkPage(
          candidate,
          pagesBySlug,
          currentLang
        );
        if (tplPage && transclusionDepth < 2) {
          const expanded = substituteTemplatePlaceholders(tplPage.content, parsed);
          return (
            <div
              key={key}
              className="border border-[#EAECF0] bg-[#F8F9FA]/70 px-4 py-3 my-3"
            >
              <WikiRenderer
                content={expanded}
                pagesBySlug={pagesBySlug}
                currentLang={currentLang}
                pageTitle={pageTitle}
                totalArticlesCount={totalArticlesCount ?? pagesBySlug.size}
                transclusionDepth={transclusionDepth + 1}
                categoriesEnabled={false}
                templatesEnabled={templatesEnabled}
                canCreateMissingPages={canCreateMissingPages}
                onNavigateSlug={onNavigateSlug}
                onCreateMissingPage={onCreateMissingPage}
                onNavigateCategory={onNavigateCategory}
              />
            </div>
          );
        }
      }

      return (
        <div
          key={key}
          className="border border-[#EAECF0] bg-[#F8F9FA] px-3.5 py-2 text-xs text-[#54595D] font-mono"
        >
          {renderWikiLinkButton(
            `Predefinição:${parsed.name}`,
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
            ? 'bg-[#E9F0E6]'
            : model.headerTone === 'bio'
              ? 'bg-[#EFECE4]'
              : model.headerTone === 'geo'
                ? 'bg-[#E8EFF6]'
                : model.headerTone === 'science'
                  ? 'bg-[#E6EEF2]'
                  : model.headerTone === 'tech'
                    ? 'bg-[#EAECEF]'
                    : model.headerTone === 'culture'
                      ? 'bg-[#EFEAF2]'
                      : model.headerTone === 'sport'
                        ? 'bg-[#E8F1EC]'
                        : model.headerTone === 'institution'
                          ? 'bg-[#ECEEE9]'
                          : 'bg-[#EAECF0]';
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
            className="sm:float-right sm:w-72 sm:ml-6 mb-5 clear-right border border-[#A2A9B1] bg-[#F8F9FA] text-sm leading-snug"
          >
            <div className={`${headerBg} px-3.5 py-2.5 text-center border-b border-[#A2A9B1]`}>
              {model.headerLabel && (
                <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#54595D] mb-0.5">
                  {model.headerLabel}
                </div>
              )}
              <div className="font-serif text-base font-semibold text-[#202122]">
                {model.title}
              </div>
              {model.subtitle && (
                <div className="text-xs text-[#54595D] mt-0.5">
                  {renderInlineTokens(parseInlineTokens(model.subtitle))}
                </div>
              )}
            </div>

            {model.imageUrl && isSafeHttpUrl(model.imageUrl) && (
              <div className="p-2.5 border-b border-[#EAECF0] bg-white">
                <ExternalWikiImage
                  url={model.imageUrl}
                  alt={model.imageCaption || model.title}
                  compact
                />
              </div>
            )}

            {rows.length > 0 && (
              <dl className="divide-y divide-[#EAECF0]">
                {rows.map((row, fIdx) =>
                  row.type === 'section' ? (
                    <div
                      key={fIdx}
                      className={`${headerBg} px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#202122] text-center`}
                    >
                      {row.title}
                    </div>
                  ) : (
                    <div
                      key={fIdx}
                      className="grid grid-cols-5 gap-2 px-3 py-2 text-xs"
                    >
                      <dt className="col-span-2 font-semibold text-[#54595D] break-words">
                        {row.label}
                      </dt>
                      <dd className="col-span-3 text-[#202122] break-words">
                        {renderInlineTokens(parseInlineTokens(row.value))}
                      </dd>
                    </div>
                  )
                )}
              </dl>
            )}

            {model.footer && (
              <div className="border-t border-[#A2A9B1] bg-[#EAECF0]/60 px-3 py-2 text-[11px] text-[#54595D] text-center">
                {renderInlineTokens(parseInlineTokens(model.footer))}
              </div>
            )}
          </aside>
        );
      }

      case 'ambox': {
        const toneStyles =
          model.tone === 'alert'
            ? 'border-[#BA0000]/40 bg-[#FEE7E6] text-[#8B0000]'
            : model.tone === 'warning'
              ? 'border-[#B45309]/35 bg-[#FEF6E7] text-[#202122]'
              : model.tone === 'notice'
                ? 'border-[#A2A9B1] bg-[#F8F9FA] text-[#202122]'
                : 'border-[#3366CC]/35 bg-[#F8F9FA] text-[#202122]';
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
            ? 'text-[#BA0000]'
            : model.tone === 'warning'
              ? 'text-[#B45309]'
              : model.tone === 'notice'
                ? 'text-[#54595D]'
                : 'text-[#3366CC]';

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
                <p className="text-xs text-[#54595D] leading-relaxed">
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
            className="pl-4 text-sm italic text-[#54595D] leading-relaxed"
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
            className="my-4 border-y border-[#EAECF0] bg-[#F8F9FA]/70 px-5 py-4 space-y-2"
          >
            <div className="flex items-start gap-2.5">
              <Quote
                className="w-4 h-4 text-[#A2A9B1] shrink-0 mt-1"
                aria-hidden="true"
              />
              <p className="font-serif italic text-[#202122] leading-relaxed">
                {renderInlineTokens(parseInlineTokens(model.text))}
              </p>
            </div>
            {(model.author || model.source) && (
              <footer className="pl-6 text-xs text-[#54595D]">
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
            className="border border-[#EAECF0] bg-[#F8F9FA] px-4 py-3 text-xs text-[#54595D] leading-relaxed"
          >
            {model.title}
          </div>
        );

      case 'navbox':
        return (
          <nav
            key={key}
            aria-label={model.title}
            className="my-6 clear-both border border-[#A2A9B1] bg-white text-xs"
          >
            <div className="bg-[#EAECF0] px-3.5 py-2 text-center font-semibold text-[#202122] border-b border-[#A2A9B1]">
              {model.title}
            </div>
            {model.rows.length > 0 && (
              <table className="w-full border-collapse">
                <tbody>
                  {model.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="border-t border-[#EAECF0] first:border-t-0">
                      <th
                        scope="row"
                        className="bg-[#F8F9FA] px-3 py-2 font-semibold text-[#202122] text-right w-32 sm:w-40 align-top border-r border-[#EAECF0]"
                      >
                        {row.group}
                      </th>
                      <td className="px-3 py-2 text-[#202122] leading-relaxed">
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
            className="inline-flex items-center gap-1.5 border border-[#EAECF0] bg-[#F8F9FA] px-3 py-1.5 text-xs font-mono text-[#202122]"
          >
            <MapPin className="w-3.5 h-3.5 text-[#3366CC] shrink-0" aria-hidden="true" />
            <span>{model.label}</span>
          </div>
        );

      case 'inline-text':
        return (
          <p key={key} className="text-[#202122]">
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
            className="border border-[#EAECF0] bg-[#F8F9FA]/50 p-4 my-3"
          >
            <ul className={`grid ${colGridClass} gap-x-6 gap-y-1.5 list-disc pl-5 text-sm text-[#202122]`}>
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
            className="my-4 border border-[#A2A9B1] bg-white"
          >
            {model.title && (
              <div className="bg-[#EAECF0] px-3.5 py-2 text-xs font-semibold text-[#202122] border-b border-[#A2A9B1]">
                {model.title}
              </div>
            )}
            <ol className="divide-y divide-[#EAECF0]">
              {model.items.map((item, tIdx) => (
                <li
                  key={tIdx}
                  className="grid grid-cols-1 sm:grid-cols-5 gap-2 px-3.5 py-2.5 text-sm"
                >
                  <div className="sm:col-span-1 font-mono text-xs font-semibold text-[#3366CC] tabular-nums">
                    {item.date}
                  </div>
                  <div className="sm:col-span-4 space-y-0.5">
                    <div className="font-medium text-[#202122] leading-snug">
                      {renderInlineTokens(parseInlineTokens(item.title))}
                    </div>
                    {item.description && (
                      <p className="text-xs text-[#54595D] leading-relaxed">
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
            className="my-4 border border-[#A2A9B1] bg-white"
          >
            {model.title && (
              <div className="bg-[#EAECF0] px-3.5 py-2 text-xs font-semibold text-[#202122] border-b border-[#A2A9B1]">
                {model.title}
              </div>
            )}
            <dl className="divide-y divide-[#EAECF0]">
              {model.items.map((item, gIdx) => (
                <div
                  key={gIdx}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-2 px-3.5 py-2.5 text-sm"
                >
                  <dt className="sm:col-span-1 font-semibold text-[#202122] break-words">
                    {renderInlineTokens(parseInlineTokens(item.term))}
                  </dt>
                  <dd className="sm:col-span-3 text-[#202122] text-xs sm:text-sm leading-relaxed">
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
            className="my-4 border border-[#EAECF0] bg-[#F8F9FA] px-3.5 py-2.5 text-xs text-[#54595D] flex flex-wrap items-center gap-x-2 gap-y-1"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#3366CC] shrink-0" aria-hidden="true" />
            <span className="font-semibold text-[#202122]">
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
            className="text-xs italic text-[#3366CC]"
          >
            [{model.label}]
          </p>
        );

      case 'inline-code':
        return (
          <p key={key} className="my-2">
            <code className="font-mono text-xs bg-[#F8F9FA] border border-[#EAECF0] px-2 py-1 text-[#202122]">
              {model.text}
            </code>
          </p>
        );

      case 'legend':
        return (
          <aside
            key={key}
            aria-label={model.title || 'Legenda'}
            className="my-4 border border-[#A2A9B1] bg-white max-w-md"
          >
            {model.title && (
              <div className="bg-[#EAECF0] px-3.5 py-2 text-xs font-semibold text-[#202122] border-b border-[#A2A9B1]">
                {model.title}
              </div>
            )}
            <ul className="divide-y divide-[#EAECF0] px-3.5 py-1.5">
              {model.items.map((item, lIdx) => (
                <li
                  key={lIdx}
                  className="flex items-center gap-2.5 py-1.5 text-xs text-[#202122]"
                >
                  <span
                    className={`w-3.5 h-3.5 shrink-0 border border-[#54595D]/40 ${item.colorClass}`}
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
            className="my-4 border border-[#A2A9B1] bg-white overflow-x-auto"
          >
            {model.title && (
              <div className="bg-[#EAECF0] px-3.5 py-2 text-xs font-semibold text-[#202122] border-b border-[#A2A9B1]">
                {model.title}
              </div>
            )}
            <table className="w-full border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F8F9FA] border-b border-[#A2A9B1] text-left">
                  <th className="px-3.5 py-2 font-semibold text-[#202122] w-1/2 border-r border-[#EAECF0]">
                    {model.leftHeader}
                  </th>
                  <th className="px-3.5 py-2 font-semibold text-[#202122] w-1/2">
                    {model.rightHeader}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECF0]">
                {model.rows.map((row, cIdx) => (
                  <tr key={cIdx}>
                    <td className="px-3.5 py-2 text-[#202122] align-top border-r border-[#EAECF0]">
                      {renderInlineTokens(parseInlineTokens(row.left))}
                    </td>
                    <td className="px-3.5 py-2 text-[#202122] align-top">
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
          <details key={key} className="my-4 border border-[#A2A9B1] bg-white">
            <summary className="bg-[#EAECF0] px-3.5 py-2 text-xs font-semibold text-[#202122] cursor-pointer select-none">
              {model.title}
            </summary>
            <div className="px-4 py-3 text-sm text-[#202122] leading-relaxed border-t border-[#EAECF0]">
              {renderInlineTokens(parseInlineTokens(model.content))}
            </div>
          </details>
        );

      case 'authority':
        return (
          <aside
            key={key}
            aria-label={model.title}
            className="my-4 border border-[#A2A9B1] bg-[#F8F9FA] text-xs"
          >
            <div className="bg-[#EAECF0] px-3.5 py-1.5 font-semibold text-[#202122] border-b border-[#A2A9B1]">
              {model.title}
            </div>
            <dl className="flex flex-wrap gap-x-5 gap-y-1.5 px-3.5 py-2 tabular-nums font-mono">
              {model.entries.map((entry, aIdx) => (
                <div key={aIdx} className="flex items-center gap-1.5">
                  <dt className="font-semibold text-[#54595D]">{entry.label}:</dt>
                  <dd className="text-[#202122]">{entry.value}</dd>
                </div>
              ))}
            </dl>
          </aside>
        );

      case 'lang-span':
        return (
          <p key={key} lang={model.langCode} className="italic text-[#202122]">
            <span className="not-italic text-xs font-mono text-[#54595D] mr-1.5">
              [{model.langCode}]
            </span>
            {model.text}
          </p>
        );

      case 'ipa':
        return (
          <p
            key={key}
            className="font-mono text-xs text-[#202122] bg-[#F8F9FA] border border-[#EAECF0] inline-block px-2.5 py-1"
            title="Alfabeto Fonético Internacional"
          >
            /{model.transcription}/{model.label ? ` (${model.label})` : ''}
          </p>
        );
    }
  };

  return (
    <div className="max-w-3xl text-[#202122] text-[15.5px] leading-[1.7] space-y-4 flow-root">
      {toc.length >= 2 && (
        <nav
          aria-label="Índice do artigo"
          className="bg-[#F8F9FA] border border-[#EAECF0] p-4 max-w-sm my-5"
        >
          <p className="text-xs font-semibold text-[#202122] mb-2">Índice</p>
          <ol className="space-y-1 text-sm tabular-nums">
            {toc.map((entry, idx) => (
              <li
                key={entry.id}
                className={entry.level === 3 ? 'pl-4' : ''}
              >
                <a
                  href={`#${entry.id}`}
                  className="text-[#3366CC] hover:underline"
                >
                  <span className="text-[#54595D] mr-1.5">{idx + 1}.</span>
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
                  className={`font-serif text-[1.45rem] font-normal text-[#202122] border-b border-[#EAECF0] pb-1 pt-4 ${getAlignClass(block.align, false)}`}
                >
                  {block.text}
                </h2>
              );
            }
            return (
              <h3
                key={index}
                id={block.id}
                className={`font-sans text-[1.1rem] font-semibold text-[#202122] pt-2 ${getAlignClass(block.align, false)}`}
              >
                {block.text}
              </h3>
            );
          case 'paragraph':
            return (
              <p
                key={index}
                className={`text-[#202122] ${getAlignClass(block.align, true)}`}
              >
                {renderInlineTokens(block.tokens)}
              </p>
            );
          case 'blockquote':
            return (
              <blockquote
                key={index}
                className={`bg-[#F8F9FA] border border-[#EAECF0] px-5 py-3.5 text-[#54595D] italic ${getAlignClass(block.align, true)}`}
              >
                {renderInlineTokens(block.tokens)}
              </blockquote>
            );
          case 'ul':
            return (
              <ul
                key={index}
                className={`list-disc pl-6 space-y-1.5 text-[#202122] ${getAlignClass(block.align, true)}`}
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
                className={`list-decimal pl-6 space-y-1.5 text-[#202122] tabular-nums ${getAlignClass(block.align, true)}`}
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
                className="font-mono text-xs bg-[#F8F9FA] border border-[#EAECF0] p-4 overflow-x-auto leading-relaxed text-[#202122]"
              >
                <code>{block.code}</code>
              </pre>
            );
          case 'hr':
            return (
              <hr key={index} className="border-0 border-t border-[#EAECF0] my-6" />
            );
        }
      })}

      {categoriesEnabled && (categories.length > 0 || onQuickAddCategory) && (
        <nav
          aria-label={categoriesLabel}
          className="mt-8 clear-both border border-[#EAECF0] bg-[#F8F9FA] px-4 py-3 text-sm space-y-2.5"
        >
          <div className="flex flex-wrap items-center gap-y-1.5">
            <span className="font-semibold text-[#202122] mr-2">
              {categoriesLabel}:
            </span>
            {categories.length === 0 ? (
              <span className="text-xs text-[#54595D] mr-3">—</span>
            ) : (
              categories.map((cat, idx) => (
                <Fragment key={slugifyWikiTitle(cat)}>
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-[#A2A9B1] mx-2">
                      |
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigateCategory?.(cat)}
                    className="text-[#3366CC] hover:text-[#447FF5] hover:underline cursor-pointer"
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
                className="ml-3 text-xs text-[#3366CC] hover:underline whitespace-nowrap cursor-pointer"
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
                className="border border-[#A2A9B1] bg-white px-2.5 py-1 text-xs text-[#202122] focus:outline-none focus:border-[#3366CC] min-w-[210px]"
              />
              <button
                type="submit"
                disabled={savingCat || !newCatName.trim()}
                className="px-3 py-1 text-xs font-medium bg-[#3366CC] text-white hover:bg-[#447FF5] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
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
                className="px-2.5 py-1 text-xs border border-[#A2A9B1] bg-white text-[#202122] hover:bg-[#EAECF0] transition-colors whitespace-nowrap cursor-pointer"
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
