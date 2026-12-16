"use client";

import { useId, useState } from "react";
import { AlertCircle, X } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Chip input for search tags. Enter or comma adds a tag, Backspace on an empty
 * field removes the last one. Tags are lowercased and de-duplicated.
 */
export function TagInput({
  label,
  hint,
  error,
  value,
  onChange,
  max,
  maxLength,
}: {
  label: string;
  hint?: string;
  error?: string;
  value: string[];
  onChange: (tags: string[]) => void;
  max: number;
  maxLength: number;
}) {
  const id = useId();
  const [draft, setDraft] = useState("");
  const full = value.length >= max;

  function add(raw: string) {
    const tag = raw.trim().toLowerCase().replace(/\s+/g, " ");
    setDraft("");
    if (!tag || value.includes(tag) || full) return;
    onChange([...value, tag.slice(0, maxLength)]);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="type-label-lg text-on-surface">
        {label}
      </label>
      <div
        className={cn(
          "flex min-h-11 flex-wrap items-center gap-1.5 rounded-base border bg-surface-container-lowest px-2 py-1.5 focus-within:border-primary focus-within:outline-2 focus-within:outline-primary",
          error ? "border-error" : "border-outline",
        )}
      >
        {value.map((t) => (
          <span
            key={t}
            className="inline-flex items-center gap-1 rounded-full bg-primary-container/50 py-0.5 pr-1 pl-2.5 type-label-md text-on-primary-container"
          >
            {t}
            <button
              type="button"
              onClick={() => onChange(value.filter((x) => x !== t))}
              aria-label={`Remove tag ${t}`}
              className="grid size-5 place-items-center rounded-full focus-ring hover:bg-primary-container"
            >
              <X aria-hidden className="size-3" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          disabled={full}
          maxLength={maxLength}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-hint`}
          placeholder={full ? "" : value.length ? "Add another…" : "e.g. youtube editing"}
          onChange={(e) => {
            const v = e.target.value;
            if (v.includes(",")) v.split(",").forEach(add);
            else setDraft(v);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add(draft);
            } else if (e.key === "Backspace" && !draft && value.length) {
              onChange(value.slice(0, -1));
            }
          }}
          onBlur={() => draft && add(draft)}
          className="h-8 min-w-32 flex-1 bg-transparent px-1 type-body-md text-on-surface outline-none placeholder:text-on-surface-variant/70 disabled:hidden"
        />
      </div>
      <p
        id={`${id}-hint`}
        className={cn("type-body-sm", error ? "text-error" : "text-on-surface-variant")}
      >
        {error ? (
          <span className="flex items-start gap-1.5">
            <AlertCircle aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            {error}
          </span>
        ) : (
          <>
            {hint} {value.length}/{max} used.
          </>
        )}
      </p>
    </div>
  );
}
