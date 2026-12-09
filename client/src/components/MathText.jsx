import { useMemo } from 'react';
import katex from 'katex';

/**
 * Renders text containing inline ($...$) or block ($$...$$) LaTeX expressions using KaTeX.
 */
export default function MathText({ text = '', className = '' }) {
  const renderedParts = useMemo(() => {
    if (!text || typeof text !== 'string') return [];

    // Match $$...$$ (display) or $...$ (inline)
    const regex = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push({ type: 'text', content: text.slice(lastIndex, match.index) });
      }
      const token = match[0];
      const isDisplay = token.startsWith('$$') && token.endsWith('$$');
      const formula = isDisplay ? token.slice(2, -2) : token.slice(1, -1);

      try {
        const html = katex.renderToString(formula, {
          displayMode: isDisplay,
          throwOnError: false,
          strict: false,
        });
        parts.push({ type: isDisplay ? 'display' : 'inline', html });
      } catch {
        parts.push({ type: 'text', content: token });
      }

      lastIndex = regex.lastIndex;
    }

    if (lastIndex < text.length) {
      parts.push({ type: 'text', content: text.slice(lastIndex) });
    }

    return parts;
  }, [text]);

  if (!text) return null;

  return (
    <span className={className}>
      {renderedParts.map((part, idx) => {
        if (part.type === 'text') {
          return <span key={idx}>{part.content}</span>;
        }
        if (part.type === 'display') {
          return (
            <span
              key={idx}
              className="block my-2 overflow-x-auto"
              dangerouslySetInnerHTML={{ __html: part.html }}
            />
          );
        }
        return (
          <span
            key={idx}
            dangerouslySetInnerHTML={{ __html: part.html }}
          />
        );
      })}
    </span>
  );
}
