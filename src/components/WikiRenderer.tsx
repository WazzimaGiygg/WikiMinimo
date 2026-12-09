import { Fragment, useMemo, useState } from 'react';
import { stripTrackingParamsFromUrl } from '../lib/archiveGuard';
import {
  checkRestrictedLinkUrl,
  CHRONUS_DENIED_MESSAGE,
} from '../lib/wikimediaNetwork';
import {
  parseWikiContent,
  resolveWikiLinkPage,
  slugifyWikiTitle,
  type InlineToken,
  type TextAlign,
} from '../lib/wikiParser';
import type { WikiPage } from '../types/wiki';

interface WikiRendererProps {
  content: string;
  pagesBySlug: Map<string, WikiPage>;
  currentLang?: string;
  categoriesEnabled?: boolean;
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

function ExternalWikiImage({
  url,
  alt,
  align,
  inline = false,
}: {
  url: string;
  alt: string;
  align?: TextAlign;
  inline?: boolean;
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
      <figure className={`my-4 ${alignWrapper}`}>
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
      <figure className={`my-4 ${alignWrapper}`}>
        <div className="border border-[#EAECF0] bg-[#F8F9FA] px-4 py-3 text-xs text-[#54595D] max-w-lg">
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
    <figure className={`my-4 ${alignWrapper}`}>
      <div className="inline-block border border-[#EAECF0] bg-[#F8F9FA] p-2 max-w-full">
        <img
          src={stripTrackingParamsFromUrl(url)}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="max-w-full max-h-[520px] object-contain block mx-auto bg-white"
        />
        {alt && (
          <figcaption className="mt-2 px-1 text-xs text-[#54595D] leading-snug text-center max-w-xl mx-auto">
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
  categoriesEnabled = true,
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
    () => parseWikiContent(content),
    [content]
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

  const renderInlineTokens = (tokens: InlineToken[]) =>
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
        case 'wikilink': {
          const { targetSlug, page: resolvedPage } = resolveWikiLinkPage(
            token.target,
            pagesBySlug,
            currentLang
          );
          const exists = resolvedPage !== undefined;
          if (!exists && !canCreateMissingPages) {
            return (
              <span
                key={idx}
                title={`${token.target} (extensão Nova Página desativada)`}
                className="text-[#54595D]"
              >
                {token.label}
              </span>
            );
          }
          return (
            <button
              key={idx}
              type="button"
              onClick={() =>
                exists
                  ? onNavigateSlug(targetSlug)
                  : onCreateMissingPage(token.target)
              }
              title={
                exists
                  ? `Abrir ${token.target}`
                  : `${token.target} (página ainda não existe — clique para criar)`
              }
              className={`inline font-normal underline-offset-2 hover:underline cursor-pointer ${
                exists
                  ? 'text-[#3366CC] hover:text-[#447FF5]'
                  : 'text-[#BA0000] hover:text-[#D33]'
              }`}
            >
              {token.label}
            </button>
          );
        }
      }
    });

  return (
    <div className="max-w-3xl text-[#202122] text-[15.5px] leading-[1.7] space-y-4">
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
          className="mt-8 border border-[#EAECF0] bg-[#F8F9FA] px-4 py-3 text-sm space-y-2.5"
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
