import { Fragment, type ReactNode } from "react";
import { parseRichText, type Inline } from "@/lib/rich-text";
import { cn } from "@/lib/cn";

function renderInline(nodes: Inline[]): ReactNode {
  return nodes.map((n, i) =>
    n.type === "text" ? (
      <Fragment key={i}>{n.text}</Fragment>
    ) : n.type === "br" ? (
      <br key={i} />
    ) : n.type === "bold" ? (
      <strong key={i} className="font-semibold text-on-surface">
        {renderInline(n.children)}
      </strong>
    ) : (
      <em key={i}>{renderInline(n.children)}</em>
    ),
  );
}

/** Shows a description written in the rich-text editor (bold, italic, bullets). */
export function RichText({ source, className }: { source: string; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {parseRichText(source).map((b, i) =>
        b.type === "p" ? (
          <p key={i}>{renderInline(b.children)}</p>
        ) : (
          <ul key={i} className="list-disc space-y-1 pl-5">
            {b.items.map((item, j) => (
              <li key={j}>{renderInline(item)}</li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}
