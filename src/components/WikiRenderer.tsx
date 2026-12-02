import { Fragment, useMemo } from 'react';
import {
  parseWikiContent,
  slugifyWikiTitle,
  type InlineToken,
} from '../lib/wikiParser';
import type { WikiPage } from '../types/wiki';

interface WikiRendererProps {
  content: string;
  pagesBySlug: Map<string, WikiPage>;
  onNavigateSlug: (slug: string) => void;
  onCreateMissingPage: (title: string) => void;
}

export function WikiRenderer({
  content,
  pagesBySlug,
  onNavigateSlug,
  onCreateMissingPage,
}: WikiRendererProps) {
  const { blocks, toc } = useMemo(() => parseWikiContent(content), [content]);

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
        case 'extlink':
          return (
            <a
              key={idx}
              href={token.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#3366CC] hover:text-[#447FF5] hover:underline"
            >
              {token.label}
            </a>
          );
        case 'wikilink': {
          const targetSlug = slugifyWikiTitle(token.target);
          const exists = pagesBySlug.has(targetSlug);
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
                  className="font-serif text-[1.45rem] font-normal text-[#202122] border-b border-[#EAECF0] pb-1 pt-4"
                >
                  {block.text}
                </h2>
              );
            }
            return (
              <h3
                key={index}
                id={block.id}
                className="font-sans text-[1.1rem] font-semibold text-[#202122] pt-2"
              >
                {block.text}
              </h3>
            );
          case 'paragraph':
            return (
              <p key={index} className="text-[#202122]">
                {renderInlineTokens(block.tokens)}
              </p>
            );
          case 'blockquote':
            return (
              <blockquote
                key={index}
                className="bg-[#F8F9FA] border border-[#EAECF0] px-5 py-3.5 text-[#54595D] italic"
              >
                {renderInlineTokens(block.tokens)}
              </blockquote>
            );
          case 'ul':
            return (
              <ul
                key={index}
                className="list-disc pl-6 space-y-1.5 text-[#202122]"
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
                className="list-decimal pl-6 space-y-1.5 text-[#202122] tabular-nums"
              >
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx}>{renderInlineTokens(item)}</li>
                ))}
              </ol>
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
    </div>
  );
}
