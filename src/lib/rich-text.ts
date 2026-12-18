/*
 * Rich text for service descriptions: paragraphs, bullet lists, **bold** and
 * _italic_. Stored as this small plain-text format (never raw HTML), so what
 * the studio types can't inject markup into public pages.
 *
 *   Paragraph one with **bold** and _italic_.
 *
 *   - A bullet
 *   - Another bullet
 *
 * Blocks are separated by a blank line. `\*`, `\_` and `\\` are literal characters.
 */

export type Inline =
  { type: "text"; text: string } | { type: "bold" | "italic"; children: Inline[] } | { type: "br" };

export type Block = { type: "p"; children: Inline[] } | { type: "ul"; items: Inline[][] };

const ESC = { "*": "\u0001", _: "\u0002", "\\": "\u0003" } as const;
const UNESC: Record<string, string> = { "\u0001": "*", "\u0002": "_", "\u0003": "\\" };

function protect(s: string) {
  return s.replace(/\\([*_\\])/g, (_, c: keyof typeof ESC) => ESC[c]);
}
function restore(s: string) {
  return s.replace(/[\u0001-\u0003]/g, (c) => UNESC[c]);
}

function parseInline(s: string): Inline[] {
  const out: Inline[] = [];
  const re = /\*\*([\s\S]+?)\*\*|_([\s\S]+?)_|\n/;
  let rest = s;
  while (rest) {
    const m = re.exec(rest);
    if (!m) {
      out.push({ type: "text", text: restore(rest) });
      break;
    }
    if (m.index > 0) out.push({ type: "text", text: restore(rest.slice(0, m.index)) });
    if (m[0] === "\n") out.push({ type: "br" });
    else if (m[1] !== undefined) out.push({ type: "bold", children: parseInline(m[1]) });
    else out.push({ type: "italic", children: parseInline(m[2]) });
    rest = rest.slice(m.index + m[0].length);
  }
  return out;
}

export function parseRichText(source: string): Block[] {
  return protect(source.replace(/\r\n?/g, "\n"))
    .split(/\n\s*\n/)
    .map((b) => b.replace(/^\n+|\n+$/g, ""))
    .filter((b) => b.trim())
    .map((block): Block => {
      const lines = block.split("\n");
      if (lines.every((l) => /^\s*[-•]\s+/.test(l))) {
        return { type: "ul", items: lines.map((l) => parseInline(l.replace(/^\s*[-•]\s+/, ""))) };
      }
      return { type: "p", children: parseInline(block) };
    });
}

/** Plain text (for search, meta descriptions and length counts). */
export function richTextToPlain(source: string) {
  const flat = (nodes: Inline[]): string =>
    nodes
      .map((n) => (n.type === "text" ? n.text : n.type === "br" ? " " : flat(n.children)))
      .join("");
  return parseRichText(source)
    .map((b) => (b.type === "p" ? flat(b.children) : b.items.map(flat).join(" · ")))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

/* ------------------------------------------------- Editor conversions */

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function inlineToHtml(nodes: Inline[]): string {
  return nodes
    .map((n) =>
      n.type === "text"
        ? escapeHtml(n.text)
        : n.type === "br"
          ? "<br>"
          : n.type === "bold"
            ? `<b>${inlineToHtml(n.children)}</b>`
            : `<i>${inlineToHtml(n.children)}</i>`,
    )
    .join("");
}

/** Escaped HTML for loading a stored description into the editor. */
export function richTextToHtml(source: string) {
  return parseRichText(source)
    .map((b) =>
      b.type === "p"
        ? `<p>${inlineToHtml(b.children)}</p>`
        : `<ul>${b.items.map((i) => `<li>${inlineToHtml(i)}</li>`).join("")}</ul>`,
    )
    .join("");
}

const escapeText = (s: string) => s.replace(/([*_\\])/g, "\\$1").replace(/ /g, " ");

/** Wrap with a marker, keeping edge spaces outside it (`** x**` wouldn't parse). */
function wrap(inner: string, marker: string) {
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(inner)!;
  return m[2] ? `${m[1]}${marker}${m[2]}${marker}${m[3]}` : inner;
}

function isBold(el: HTMLElement) {
  const w = el.style?.fontWeight;
  return el.tagName === "B" || el.tagName === "STRONG" || w === "bold" || Number(w) >= 600;
}
function isItalic(el: HTMLElement) {
  return el.tagName === "I" || el.tagName === "EM" || el.style?.fontStyle === "italic";
}

function inlineFromDom(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return escapeText(node.textContent ?? "");
  if (!(node instanceof HTMLElement)) return "";
  if (node.tagName === "BR") return "\n";
  let inner = Array.from(node.childNodes).map(inlineFromDom).join("");
  if (isItalic(node)) inner = wrap(inner, "_");
  if (isBold(node)) inner = wrap(inner, "**");
  return inner;
}

const BLOCK = new Set(["P", "DIV", "H1", "H2", "H3", "H4", "BLOCKQUOTE"]);

/** Read the editor's DOM back into the stored format. Runs in the browser only. */
export function domToRichText(root: HTMLElement) {
  const blocks: string[] = [];
  let line = "";
  const flush = () => {
    const text = line.replace(/\n+$/, "");
    if (text.trim()) blocks.push(text);
    line = "";
  };
  const walk = (parent: Node) => {
    for (const node of Array.from(parent.childNodes)) {
      if (node instanceof HTMLElement && (node.tagName === "UL" || node.tagName === "OL")) {
        flush();
        const items = Array.from(node.children)
          .filter((li) => li.tagName === "LI")
          .map((li) => inlineFromDom(li).replace(/\n+/g, " ").trim())
          .filter(Boolean);
        if (items.length) blocks.push(items.map((i) => `- ${i}`).join("\n"));
      } else if (node instanceof HTMLElement && BLOCK.has(node.tagName)) {
        flush();
        // Browsers sometimes nest blocks (a list inside a paragraph): walk into them.
        if (node.querySelector("ul, ol, p, div, h1, h2, h3, h4, blockquote")) walk(node);
        else line = inlineFromDom(node);
        flush();
      } else {
        line += inlineFromDom(node);
      }
    }
  };
  walk(root);
  flush();
  return blocks.join("\n\n");
}
