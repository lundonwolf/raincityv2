import { Fragment } from 'react';
import { parseBlogBlocks, parseInlineTokens } from '../utils/blogUtils';

interface BlogArticleBodyProps {
  content: string;
}

function renderInline(text: string) {
  const tokens = parseInlineTokens(text);
  return tokens.map((token, idx) => {
    if (token.type === 'bold') {
      return (
        <strong key={idx} className="font-semibold text-[#F8FAFC]">
          {token.value}
        </strong>
      );
    }
    if (token.type === 'code') {
      return (
        <code
          key={idx}
          className="font-mono text-[0.875em] tabular-nums text-accent-soft bg-white/[0.06] border border-[#E2EEFF]/12 rounded px-1.5 py-0.5"
        >
          {token.value}
        </code>
      );
    }
    return <Fragment key={idx}>{token.value}</Fragment>;
  });
}

export function BlogArticleBody({ content }: BlogArticleBodyProps) {
  const blocks = parseBlogBlocks(content);

  if (blocks.length === 0) {
    return (
      <p className="text-sm text-[#94A3B8] italic">
        No article content yet.
      </p>
    );
  }

  return (
    <div className="space-y-5 text-[15px] sm:text-base leading-[1.72] text-[#CBD5E1] max-w-[68ch]">
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'h2':
            return (
              <h2
                key={index}
                className="text-xl sm:text-2xl font-semibold tracking-tight text-[#F8FAFC] pt-4 first:pt-0 text-balance"
              >
                {block.text}
              </h2>
            );

          case 'h3':
            return (
              <h3
                key={index}
                className="text-base sm:text-lg font-semibold tracking-tight text-[#EEF4FF] pt-2"
              >
                {block.text}
              </h3>
            );

          case 'paragraph':
            return (
              <p key={index} className="text-[#CBD5E1]">
                {renderInline(block.text)}
              </p>
            );

          case 'ul':
            return (
              <ul key={index} className="space-y-2.5 pl-5 list-disc marker:text-accent-soft">
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx} className="pl-1">
                    {renderInline(item)}
                  </li>
                ))}
              </ul>
            );

          case 'ol':
            return (
              <ol
                key={index}
                className="space-y-2.5 pl-5 list-decimal marker:font-mono marker:text-accent-soft marker:text-sm"
              >
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx} className="pl-1">
                    {renderInline(item)}
                  </li>
                ))}
              </ol>
            );

          case 'codeblock':
            return (
              <pre
                key={index}
                className="rounded-xl bg-[#070B12] border border-[#E2EEFF]/12 p-4 sm:p-5 overflow-x-auto font-mono text-xs sm:text-[13px] leading-relaxed text-[#E2E8F0] tabular-nums"
              >
                <code>{block.lines.join('\n')}</code>
              </pre>
            );

          case 'callout':
            return (
              <aside
                key={index}
                className="rounded-xl bg-white/[0.04] border border-[#E2EEFF]/14 p-4 sm:p-5 text-sm text-[#E2E8F0] leading-relaxed"
              >
                {renderInline(block.text)}
              </aside>
            );

          default:
            return null;
        }
      })}
    </div>
  );
}
