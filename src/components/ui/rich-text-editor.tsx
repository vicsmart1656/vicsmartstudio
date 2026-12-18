"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Bold, Italic, List } from "lucide-react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/cn";
import { domToRichText, richTextToHtml } from "@/lib/rich-text";

type Command = "bold" | "italic" | "insertUnorderedList";

/**
 * Word-style editor: type, then Bold / Italic / Bullets from the toolbar or
 * Ctrl+B / Ctrl+I. Pasted text arrives plain (no stray fonts or colours).
 * `value` is the stored rich-text format (see lib/rich-text).
 */
export function RichTextEditor({
  label,
  hint,
  error,
  optional,
  value,
  onChange,
  maxLength,
  placeholder,
}: {
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  placeholder?: string;
}) {
  const id = useId();
  const editor = useRef<HTMLDivElement>(null);
  const lastEmitted = useRef<string | null>(null);
  const [active, setActive] = useState<Record<Command, boolean>>({
    bold: false,
    italic: false,
    insertUnorderedList: false,
  });

  // Load the stored text into the editor, unless it's what the editor just produced.
  useEffect(() => {
    if (!editor.current || value === lastEmitted.current) return;
    editor.current.innerHTML = richTextToHtml(value);
    lastEmitted.current = value;
  }, [value]);

  useEffect(() => {
    const onSelection = () => {
      if (!editor.current?.contains(document.getSelection()?.anchorNode ?? null)) return;
      setActive({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        insertUnorderedList: document.queryCommandState("insertUnorderedList"),
      });
    };
    document.addEventListener("selectionchange", onSelection);
    return () => document.removeEventListener("selectionchange", onSelection);
  }, []);

  function emit() {
    if (!editor.current) return;
    const next = domToRichText(editor.current);
    lastEmitted.current = next;
    onChange(next);
  }

  function run(command: Command) {
    editor.current?.focus();
    // execCommand is old but still the only built-in way to format a selection.
    document.execCommand(command);
    setActive((a) => ({ ...a, [command]: document.queryCommandState(command) }));
    emit();
  }

  const length = value.length;
  const tools: { command: Command; label: string; keys: string; icon: React.ReactNode }[] = [
    {
      command: "bold",
      label: "Bold",
      keys: "Ctrl+B",
      icon: <Bold aria-hidden className="size-4" />,
    },
    {
      command: "italic",
      label: "Italic",
      keys: "Ctrl+I",
      icon: <Italic aria-hidden className="size-4" />,
    },
    {
      command: "insertUnorderedList",
      label: "Bullet list",
      keys: "",
      icon: <List aria-hidden className="size-4" />,
    },
  ];

  return (
    <div className="flex flex-col gap-1.5">
      <span id={`${id}-label`} className="type-label-lg text-on-surface">
        {label}
        {optional && <span className="font-normal text-on-surface-variant"> (optional)</span>}
      </span>
      <div
        className={cn(
          "overflow-hidden rounded-base border bg-surface-container-lowest transition-colors focus-within:border-primary focus-within:outline-2 focus-within:outline-primary",
          error ? "border-error" : "border-outline hover:border-on-surface-variant",
        )}
      >
        <div
          role="toolbar"
          aria-label="Formatting"
          aria-controls={id}
          className="flex gap-1 border-b border-outline-variant bg-surface-container-low px-1.5 py-1"
        >
          {tools.map((t) => (
            <button
              key={t.command}
              type="button"
              aria-label={t.label}
              aria-pressed={active[t.command]}
              title={t.keys ? `${t.label} (${t.keys})` : t.label}
              onMouseDown={(e) => e.preventDefault()} // keep the text selection
              onClick={() => run(t.command)}
              className={cn(
                "grid size-8 place-items-center rounded-sm text-on-surface-variant focus-ring hover:bg-surface-container hover:text-on-surface",
                active[t.command] && "bg-secondary-container text-on-secondary-container",
              )}
            >
              {t.icon}
            </button>
          ))}
        </div>
        <div
          ref={editor}
          id={id}
          role="textbox"
          aria-multiline="true"
          aria-labelledby={`${id}-label`}
          aria-describedby={`${id}-hint`}
          aria-invalid={error ? true : undefined}
          contentEditable
          suppressContentEditableWarning
          data-placeholder={placeholder}
          onInput={emit}
          onBlur={emit}
          onPaste={(e) => {
            e.preventDefault();
            document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
          }}
          className={cn(
            "min-h-56 px-3 py-2.5 type-body-md text-on-surface outline-none",
            "[&_li]:my-0.5 [&_p]:my-2 [&_p:first-child]:mt-0 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5",
            "[&_b]:font-semibold [&_strong]:font-semibold",
            "empty:before:text-on-surface-variant/70 empty:before:content-[attr(data-placeholder)]",
          )}
        />
      </div>
      <p
        id={`${id}-hint`}
        className={cn(
          "flex items-start gap-1.5 type-body-sm",
          error || length > maxLength ? "text-error" : "text-on-surface-variant",
        )}
      >
        {error && <AlertCircle aria-hidden className="mt-0.5 size-3.5 shrink-0" />}
        <span>
          {error ?? hint} {length}/{maxLength}
        </span>
      </p>
    </div>
  );
}
