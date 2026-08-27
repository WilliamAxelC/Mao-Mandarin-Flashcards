import React from 'react';
import { HanziTooltip } from './HanziTooltip';
import { segmentChineseText } from '../lib/utils';

interface MarkdownMessageProps {
  content: string;
  className?: string;
}

/**
 * Parses inline formatting: Bold, Italic, Inline Code, and embeds HanziTooltips for Chinese characters.
 */
function renderInlineContent(text: string, keyPrefix: string = ''): React.ReactNode[] {
  if (!text) return [];

  // Match: `code`, **bold**, *italic*, or plain text
  const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    const key = `${keyPrefix}-inline-${idx}`;
    if (!part) return null;

    // Inline Code: `code`
    if (part.startsWith('`') && part.endsWith('`') && part.length > 1) {
      const codeContent = part.slice(1, -1);
      return (
        <code
          key={key}
          className="px-1.5 py-0.5 mx-0.5 text-xs font-mono rounded-md bg-temple-gold-500/10 text-temple-red-700 dark:text-temple-gold-300 border border-temple-gold-500/20"
        >
          {codeContent}
        </code>
      );
    }

    // Bold: **text** or __text__
    if (
      (part.startsWith('**') && part.endsWith('**') && part.length > 3) ||
      (part.startsWith('__') && part.endsWith('__') && part.length > 3)
    ) {
      const boldContent = part.slice(2, -2);
      return (
        <strong key={key} className="font-bold text-temple-paper-950 dark:text-temple-night-50">
          {renderChineseWithTooltips(boldContent, `${key}-bold`)}
        </strong>
      );
    }

    // Italic: *text* or _text_
    if (
      (part.startsWith('*') && part.endsWith('*') && part.length > 1) ||
      (part.startsWith('_') && part.endsWith('_') && part.length > 1)
    ) {
      const italicContent = part.slice(1, -1);
      return (
        <em key={key} className="italic text-temple-paper-700 dark:text-temple-night-300">
          {renderChineseWithTooltips(italicContent, `${key}-italic`)}
        </em>
      );
    }

    // Plain text: parse Chinese characters and words for hover tooltips
    return <React.Fragment key={key}>{renderChineseWithTooltips(part, key)}</React.Fragment>;
  });
}

/**
 * Tokenizes text into compound words and wraps Chinese words with HanziTooltip.
 */
function renderChineseWithTooltips(text: string, keyPrefix: string): React.ReactNode[] {
  const segments = segmentChineseText(text);

  return segments.map((seg, idx) => {
    const key = `${keyPrefix}-cn-${idx}`;
    if (!seg.text) return null;

    if (seg.isChinese) {
      return (
        <HanziTooltip
          key={key}
          text={seg.text}
          className="text-temple-paper-950 dark:text-temple-night-50 font-bold transition-colors cursor-pointer hover:text-temple-red-600 dark:hover:text-temple-red-400 select-text"
        >
          {seg.text}
        </HanziTooltip>
      );
    }

    return <span key={key}>{seg.text}</span>;
  });
}

/**
 * Full Markdown block parser for AI Chat responses.
 */
export const MarkdownMessage: React.FC<MarkdownMessageProps> = ({
  content,
  className = '',
}) => {
  if (!content) return null;

  const rawLines = content.split('\n');
  const blocks: React.ReactNode[] = [];

  let inCodeBlock = false;
  let codeBlockLang = '';
  let codeBlockBuffer: string[] = [];

  let currentList: { type: 'ul' | 'ol'; items: React.ReactNode[] } | null = null;

  const flushList = (keySuffix: number) => {
    if (currentList) {
      if (currentList.type === 'ul') {
        blocks.push(
          <ul key={`ul-${keySuffix}`} className="space-y-1.5 my-2 pl-2">
            {currentList.items.map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-sm sm:text-base leading-relaxed">
                <span className="text-temple-gold-500 select-none mt-1 text-xs">◆</span>
                <span className="flex-1">{item}</span>
              </li>
            ))}
          </ul>
        );
      } else {
        blocks.push(
          <ol key={`ol-${keySuffix}`} className="space-y-1.5 my-2 pl-2 list-none">
            {currentList.items.map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-sm sm:text-base leading-relaxed">
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-temple-gold-500/15 text-temple-gold-700 dark:text-temple-gold-300 select-none shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <span className="flex-1">{item}</span>
              </li>
            ))}
          </ol>
        );
      }
      currentList = null;
    }
  };

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    const trimmed = line.trim();

    // Code block start / end
    if (trimmed.startsWith('```')) {
      if (inCodeBlock) {
        // End code block
        blocks.push(
          <div
            key={`codeblock-${i}`}
            className="my-3 rounded-2xl overflow-hidden border border-temple-paper-300 dark:border-temple-night-700 bg-temple-paper-100/90 dark:bg-temple-night-950 font-mono text-xs shadow-sm"
          >
            {codeBlockLang && (
              <div className="px-3 py-1 bg-temple-paper-200/80 dark:bg-temple-night-800 text-[10px] font-semibold tracking-wider uppercase text-temple-paper-600 dark:text-temple-night-400 border-b border-temple-paper-300 dark:border-temple-night-700">
                {codeBlockLang}
              </div>
            )}
            <pre className="p-3 overflow-x-auto text-temple-paper-900 dark:text-temple-night-100 leading-relaxed">
              <code>{codeBlockBuffer.join('\n')}</code>
            </pre>
          </div>
        );
        inCodeBlock = false;
        codeBlockBuffer = [];
        codeBlockLang = '';
      } else {
        flushList(i);
        inCodeBlock = true;
        codeBlockLang = trimmed.substring(3).trim();
        codeBlockBuffer = [];
      }
      continue;
    }

    if (inCodeBlock) {
      codeBlockBuffer.push(line);
      continue;
    }

    // Blank line
    if (!trimmed) {
      flushList(i);
      continue;
    }

    // Headings: #, ##, ###, ####
    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      flushList(i);
      const level = headingMatch[1].length;
      const headingText = headingMatch[2];
      const headingClass =
        level === 1
          ? 'text-base sm:text-lg font-black text-temple-paper-950 dark:text-temple-night-50 pt-2 pb-1 font-chinese border-b border-temple-gold-500/20'
          : level === 2
          ? 'text-sm sm:text-base font-bold text-temple-paper-950 dark:text-temple-night-50 pt-1.5 pb-0.5 font-chinese'
          : 'text-xs sm:text-sm font-bold text-temple-paper-900 dark:text-temple-night-100 pt-1 font-chinese';

      blocks.push(
        <div key={`h-${i}`} className={headingClass}>
          {renderInlineContent(headingText, `h-${i}`)}
        </div>
      );
      continue;
    }

    // Blockquote: > text
    if (line.startsWith('>')) {
      flushList(i);
      const quoteText = line.replace(/^>\s*/, '');
      blocks.push(
        <blockquote
          key={`quote-${i}`}
          className="my-2 pl-3.5 pr-3 py-2 border-l-3 border-temple-gold-500 bg-temple-gold-500/8 dark:bg-temple-gold-950/30 rounded-r-2xl italic text-temple-paper-800 dark:text-temple-night-200 text-sm leading-relaxed"
        >
          {renderInlineContent(quoteText, `quote-${i}`)}
        </blockquote>
      );
      continue;
    }

    // Unordered List: - item or * item
    const ulMatch = line.match(/^[-*]\s+(.*)$/);
    if (ulMatch) {
      if (!currentList || currentList.type !== 'ul') {
        flushList(i);
        currentList = { type: 'ul', items: [] };
      }
      currentList.items.push(renderInlineContent(ulMatch[1], `ul-item-${i}`));
      continue;
    }

    // Ordered List: 1. item
    const olMatch = line.match(/^(\d+)\.\s+(.*)$/);
    if (olMatch) {
      if (!currentList || currentList.type !== 'ol') {
        flushList(i);
        currentList = { type: 'ol', items: [] };
      }
      currentList.items.push(renderInlineContent(olMatch[2], `ol-item-${i}`));
      continue;
    }

    // Standard Paragraph
    flushList(i);
    blocks.push(
      <p key={`p-${i}`} className="text-sm sm:text-base leading-relaxed text-temple-paper-900 dark:text-temple-night-100">
        {renderInlineContent(line, `p-${i}`)}
      </p>
    );
  }

  // Flush any trailing list
  flushList(rawLines.length);

  return <div className={`space-y-2 leading-relaxed ${className}`}>{blocks}</div>;
};
