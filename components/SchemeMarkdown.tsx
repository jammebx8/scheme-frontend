"use client";

import React from "react";
import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Normalizes messy database markdown & compressed inline lists such as:
 * "The Fellowship consists of - (i) An honorarium... (ii) Actual expenses... (iii) In Online Mode: ..."
 * into clean line-separated blocks and structured list items.
 */
function preprocessSchemeText(raw: string): string {
  if (!raw) return "";
  let text = raw.replace(/\r\n/g, "\n").trim();

  // Turn "Intro text - (i) ..." or "Intro text: (i) ..." into a header line + list lines
  text = text.replace(
    /\s*[-–:]\s+(?=\((?:i|ii|iii|iv|v|vi|vii|viii|ix|x|a|b|c|1|2)\)\s+)/gi,
    ":\n"
  );

  // Split inline roman numerals (i), (ii), (iii)... when preceded by whitespace or sentence ending
  text = text.replace(
    /\s+(?=\((?:i|ii|iii|iv|v|vi|vii|viii|ix|x|xi|xii)\)\s+)/gi,
    "\n"
  );

  // Split inline lettered markers (a), (b), (c)... when preceded by sentence punctuation or whitespace
  text = text.replace(
    /(?<=[.;:\-])\s+(?=\([a-z]\)\s+)/gi,
    "\n"
  );

  // Split inline numbered points like ". 1. " or ": 1. " or "; 2) " (avoids splitting Rs. 10.5 or dates)
  text = text.replace(
    /(?<=[.!?;:\-])\s+(?=\d{1,2}[.)]\s+[A-Za-z])/g,
    "\n"
  );

  // Split inline bullet markers " • " or " - " when multiple bullets are packed on one line
  text = text.replace(/\s+(?=•\s+)/g, "\n");
  text = text.replace(/(?<=[.!?;:])\s+(?=-\s+[A-Z])/g, "\n");

  return text;
}

/** Render inline markdown: **bold**, *italic*, `code`, and [link](url) */
function renderInline(line: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)]+\))/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let k = 0;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      tokens.push(line.slice(lastIdx, match.index));
    }
    const tok = match[0];
    if (tok.startsWith("**") && tok.endsWith("**")) {
      tokens.push(
        <strong key={k++} className="font-semibold text-on-surface">
          {tok.slice(2, -2)}
        </strong>
      );
    } else if (tok.startsWith("*") && tok.endsWith("*")) {
      tokens.push(
        <em key={k++} className="italic">
          {tok.slice(1, -1)}
        </em>
      );
    } else if (tok.startsWith("`") && tok.endsWith("`")) {
      tokens.push(
        <code key={k++} className="px-1.5 py-0.5 rounded bg-surface-container text-[12px] font-mono">
          {tok.slice(1, -1)}
        </code>
      );
    } else if (tok.startsWith("[")) {
      const m = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (m) {
        tokens.push(
          <a
            key={k++}
            href={m[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-secondary font-medium underline hover:opacity-80"
          >
            {m[1]}
          </a>
        );
      } else {
        tokens.push(tok);
      }
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < line.length) {
    tokens.push(line.slice(lastIdx));
  }
  return tokens;
}

interface ParsedLine {
  type: "heading" | "list" | "paragraph";
  marker?: string;
  content: string;
}

function parseLine(rawLine: string): ParsedLine | null {
  const line = rawLine.trim();
  if (!line) return null;

  // Markdown headings (#, ##, ###)
  const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
  if (headingMatch) {
    return { type: "heading", content: headingMatch[1].trim() };
  }

  // Bold-only line ending with ':' -> treat as subtle subheading
  if (/^\*\*[^*]+:?\*\*:?$/.test(line)) {
    return { type: "heading", content: line.replace(/\*\*/g, "").trim() };
  }

  // Bullet markers: •, -, *, +
  const bulletMatch = line.match(/^(?:•|-|\*|\+|–|—)\s+(.+)$/);
  if (bulletMatch) {
    return { type: "list", content: bulletMatch[1].trim() };
  }

  // Roman numeral or lettered marker: (i), (ii), (a), (b)
  const parenMarker = line.match(/^(\((?:[ivxlcdm]+|[a-z0-9]{1,2})\))\s+(.+)$/i);
  if (parenMarker) {
    return {
      type: "list",
      marker: parenMarker[1],
      content: parenMarker[2].trim(),
    };
  }

  // Numbered marker: 1. or 1)
  const numMarker = line.match(/^(\d{1,2}[.)])\s+(.+)$/);
  if (numMarker) {
    return {
      type: "list",
      marker: numMarker[1],
      content: numMarker[2].trim(),
    };
  }

  return { type: "paragraph", content: line };
}

export default function SchemeMarkdown({
  text,
  className,
}: {
  text?: string | null;
  className?: string;
}) {
  if (!text) return null;

  const normalized = preprocessSchemeText(text);
  const rawLines = normalized.split("\n");
  const parsed = rawLines.map(parseLine).filter((x): x is ParsedLine => x !== null);

  return (
    <div className={cn("space-y-2.5 text-[13.5px] text-on-surface-variant leading-relaxed", className)}>
      {parsed.map((item, idx) => {
        if (item.type === "heading") {
          return (
            <h4
              key={idx}
              className="font-semibold text-on-surface text-[13.5px] pt-1 first:pt-0"
            >
              {renderInline(item.content)}
            </h4>
          );
        }

        if (item.type === "list") {
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-0.5">
              {item.marker ? (
                <span className="mt-0.5 inline-flex items-center justify-center min-w-[24px] px-1.5 py-0.5 rounded-md bg-secondary/10 text-secondary font-semibold text-[11px] shrink-0">
                  {item.marker}
                </span>
              ) : (
                <CheckCircle2 size={15} className="text-secondary mt-0.5 shrink-0" />
              )}
              <div className="flex-1 text-on-surface-variant leading-relaxed">
                {renderInline(item.content)}
              </div>
            </div>
          );
        }

        return (
          <p key={idx} className="text-on-surface-variant leading-relaxed">
            {renderInline(item.content)}
          </p>
        );
      })}
    </div>
  );
}
