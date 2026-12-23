import { useState } from "react";
import { Check, Copy } from "lucide-react";

const SAFE_URL = /^(https?:\/\/|mailto:)/i;

function renderInline(text) {
  const parts = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith("`")) {
      parts.push(
        <code
          key={key++}
          className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[12px] text-brand-700 border border-line"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("**")) {
      parts.push(
        <strong key={key++} className="font-semibold text-ink-900">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith("*")) {
      parts.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    } else if (token.startsWith("[")) {
      const sep = token.indexOf("](");
      const label = token.slice(1, sep);
      const href = token.slice(sep + 2, -1).trim();
      if (SAFE_URL.test(href)) {
        parts.push(
          <a
            key={key++}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-brand-600 underline decoration-brand-100 underline-offset-2 hover:text-brand-700"
          >
            {label}
          </a>,
        );
      } else {
        parts.push(label);
      }
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.length > 0 ? parts : text;
}

function CodeBlock({ language, code }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard may be unavailable in non-HTTPS contexts
    }
  };

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-line bg-[#181920] text-[#F1F1F4]">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 text-[11px] text-[#9A9CA8]">
        <span className="font-mono uppercase tracking-wider">
          {language || "code"}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] hover:bg-white/10 hover:text-white transition cursor-pointer"
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-[12.5px] leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

const isSpecialBlockStart = (line) =>
  !line.trim() ||
  line.trimStart().startsWith("```") ||
  /^\s*([-*_])\1{2,}\s*$/.test(line) ||
  /^(#{1,6})\s+/.test(line) ||
  line.trimStart().startsWith("> ") ||
  /^\s*[-*]\s+/.test(line) ||
  /^\s*\d+\.\s+/.test(line);

/**
 * Lightweight, XSS-safe Markdown renderer tailored for study notes & JS snippets.
 * When `onToggleCheck` is supplied, checklist items become clickable in preview.
 */
export default function MarkdownView({ content = "", onToggleCheck }) {
  if (!content.trim()) {
    return (
      <p className="text-sm italic text-ink-400">
        Nothing written yet. Click Edit details to start noting points.
      </p>
    );
  }

  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const startI = i;
    const line = lines[i];

    // Fenced code block
    if (line.trimStart().startsWith("```")) {
      const lang = line.trimStart().slice(3).trim();
      const codeLines = [];
      i += 1;
      while (i < lines.length && !lines[i].trimStart().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1; // skip closing fence
      blocks.push(
        <CodeBlock
          key={`b-${blocks.length}`}
          language={lang}
          code={codeLines.join("\n")}
        />,
      );
      continue;
    }

    // Blank line
    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
      blocks.push(<hr key={`b-${blocks.length}`} className="my-4 border-line" />);
      i += 1;
      continue;
    }

    // Headings (# .. ######, including empty heading lines like "## ")
    const headingMatch = line.match(/^(#{1,6})\s*(.*)$/);
    if (headingMatch && (/^(#{1,6})\s+/.test(line) || /^#{1,6}$/.test(line.trim()))) {
      const level = Math.min(3, headingMatch[1].length);
      const text = headingMatch[2].trim();
      if (text) {
        const cls =
          level === 1
            ? "mt-5 mb-2 text-xl font-bold text-ink-900 first:mt-0"
            : level === 2
              ? "mt-4 mb-1.5 text-base font-bold text-ink-900 border-b border-line pb-1 first:mt-0"
              : "mt-3 mb-1 text-sm font-semibold text-ink-900 first:mt-0";
        const Tag = level === 1 ? "h1" : level === 2 ? "h2" : "h3";
        blocks.push(
          <Tag key={`b-${blocks.length}`} className={cls}>
            {renderInline(text)}
          </Tag>,
        );
      }
      i += 1;
      continue;
    }

    // Blockquote
    if (line.trimStart().startsWith("> ")) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trimStart().startsWith("> ")) {
        quoteLines.push(lines[i].trimStart().slice(2));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`b-${blocks.length}`}
          className="my-3 border-l-3 border-brand-500 bg-brand-50/50 px-3.5 py-2 text-sm text-ink-600 rounded-r-lg"
        >
          {quoteLines.map((ql, idx) => (
            <p key={idx}>{renderInline(ql)}</p>
          ))}
        </blockquote>,
      );
      continue;
    }

    // Task checklist (- [ ] or - [x], even if item text is empty)
    const checkRegex = /^\s*[-*]\s+\[([ xX])\]\s*(.*)$/;
    if (checkRegex.test(line)) {
      const items = [];
      while (i < lines.length) {
        const m = lines[i].match(checkRegex);
        if (!m) break;
        items.push({
          lineIndex: i,
          checked: m[1].toLowerCase() === "x",
          text: m[2],
        });
        i += 1;
      }
      blocks.push(
        <ul key={`b-${blocks.length}`} className="my-2.5 space-y-1.5">
          {items.map((item) => (
            <li key={item.lineIndex} className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={item.checked}
                readOnly={!onToggleCheck}
                onChange={() => onToggleCheck?.(item.lineIndex)}
                className="mt-1 h-4 w-4 rounded border-line text-brand-600 accent-brand-600 cursor-pointer"
              />
              <span
                className={
                  item.checked ? "line-through text-ink-400" : "text-ink-900"
                }
              >
                {renderInline(item.text)}
              </span>
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s*/.test(line) && /^\s*[-*](\s+|$)/.test(line)) {
      const items = [];
      while (
        i < lines.length &&
        /^\s*[-*](\s+|$)/.test(lines[i]) &&
        !checkRegex.test(lines[i])
      ) {
        items.push(lines[i].replace(/^\s*[-*]\s*/, ""));
        i += 1;
      }
      blocks.push(
        <ul
          key={`b-${blocks.length}`}
          className="my-2.5 list-disc space-y-1 pl-5 text-sm text-ink-600"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s*/.test(line) && /^\s*\d+\.(\s+|$)/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.(\s+|$)/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s*/, ""));
        i += 1;
      }
      blocks.push(
        <ol
          key={`b-${blocks.length}`}
          className="my-2.5 list-decimal space-y-1 pl-5 text-sm text-ink-600"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    // Paragraph: always consume at least the current line so `i` strictly advances.
    const paraLines = [lines[i]];
    i += 1;
    while (i < lines.length && !isSpecialBlockStart(lines[i])) {
      paraLines.push(lines[i]);
      i += 1;
    }

    blocks.push(
      <p
        key={`b-${blocks.length}`}
        className="my-2 text-sm leading-relaxed text-ink-600"
      >
        {renderInline(paraLines.join(" "))}
      </p>,
    );

    // Safety invariant: guarantee forward progress on every outer iteration.
    if (i === startI) i += 1;
  }

  return <div className="space-y-0.5">{blocks}</div>;
}
