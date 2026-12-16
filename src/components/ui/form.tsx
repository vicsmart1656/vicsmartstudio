import { useId, type ComponentProps, type ReactNode } from "react";
import { AlertCircle, ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

/*
 * Form controls. Every control:
 *  - has a visible <label> tied by id,
 *  - links hint and error text through aria-describedby,
 *  - sets aria-invalid when an error is present,
 *  - uses the `outline` border token (≥3:1 contrast, WCAG 1.4.11).
 */

const controlBase =
  "w-full rounded-base border border-outline bg-surface-container-lowest text-on-surface type-body-md " +
  "placeholder:text-on-surface-variant/70 transition-colors duration-(--duration-state) " +
  "hover:border-on-surface-variant focus:border-primary focus:outline-2 focus:outline-offset-0 focus:outline-primary " +
  "disabled:cursor-not-allowed disabled:bg-surface-container-low disabled:opacity-60 " +
  "aria-invalid:border-error aria-invalid:focus:outline-error";

type FieldChrome = {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  /** Hide the label visually but keep it for screen readers. */
  hideLabel?: boolean;
  /** Appends "(optional)" to the label. Required fields stay unmarked; most fields are required. */
  optional?: boolean;
  className?: string;
};

function useFieldIds(id?: string) {
  const generated = useId();
  const fieldId = id ?? generated;
  return { fieldId, hintId: `${fieldId}-hint`, errorId: `${fieldId}-error` };
}

function describedBy(hint: unknown, error: unknown, hintId: string, errorId: string) {
  return [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;
}

function FieldFrame({
  fieldId,
  hintId,
  errorId,
  label,
  hint,
  error,
  hideLabel,
  optional,
  className,
  children,
}: FieldChrome & { fieldId: string; hintId: string; errorId: string; children: ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label
        htmlFor={fieldId}
        className={cn("type-label-lg text-on-surface", hideLabel && "sr-only")}
      >
        {label}
        {optional && <span className="font-normal text-on-surface-variant"> (optional)</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={hintId} className="type-body-sm text-on-surface-variant">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="flex items-start gap-1.5 type-body-sm text-error">
          <AlertCircle aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export function TextField({
  label,
  hint,
  error,
  hideLabel,
  optional,
  className,
  id,
  leadingIcon,
  trailing,
  ...props
}: FieldChrome &
  Omit<ComponentProps<"input">, "className"> & {
    leadingIcon?: ReactNode;
    /** Element inside the right edge, e.g. a password reveal button. */
    trailing?: ReactNode;
  }) {
  const ids = useFieldIds(id);
  return (
    <FieldFrame {...ids} {...{ label, hint, error, hideLabel, optional, className }}>
      <div className="relative">
        {leadingIcon && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-on-surface-variant [&_svg]:size-4"
          >
            {leadingIcon}
          </span>
        )}
        <input
          id={ids.fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(hint, error, ids.hintId, ids.errorId)}
          className={cn(controlBase, "h-11 px-3", leadingIcon && "pl-9", trailing && "pr-11")}
          {...props}
        />
        {trailing && <div className="absolute inset-y-0 right-1 flex items-center">{trailing}</div>}
      </div>
    </FieldFrame>
  );
}

export function TextArea({
  label,
  hint,
  error,
  hideLabel,
  optional,
  className,
  id,
  rows = 4,
  ...props
}: FieldChrome & Omit<ComponentProps<"textarea">, "className">) {
  const ids = useFieldIds(id);
  return (
    <FieldFrame {...ids} {...{ label, hint, error, hideLabel, optional, className }}>
      <textarea
        id={ids.fieldId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(hint, error, ids.hintId, ids.errorId)}
        className={cn(controlBase, "min-h-24 resize-y px-3 py-2.5")}
        {...props}
      />
    </FieldFrame>
  );
}

export function SelectField({
  label,
  hint,
  error,
  hideLabel,
  optional,
  className,
  id,
  options,
  placeholder,
  ...props
}: FieldChrome &
  Omit<ComponentProps<"select">, "className" | "children"> & {
    options: { value: string; label: string; disabled?: boolean }[];
    placeholder?: string;
  }) {
  const ids = useFieldIds(id);
  return (
    <FieldFrame {...ids} {...{ label, hint, error, hideLabel, optional, className }}>
      <div className="relative">
        <select
          id={ids.fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(hint, error, ids.hintId, ids.errorId)}
          className={cn(controlBase, "h-11 appearance-none pr-10 pl-3")}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-on-surface-variant"
        />
      </div>
    </FieldFrame>
  );
}

export function Checkbox({
  label,
  description,
  error,
  className,
  id,
  ...props
}: Omit<ComponentProps<"input">, "type" | "className"> & {
  label: ReactNode;
  description?: ReactNode;
  error?: ReactNode;
  className?: string;
}) {
  const { fieldId, hintId, errorId } = useFieldIds(id);
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div className="flex items-start gap-3">
        <input
          id={fieldId}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(description, error, hintId, errorId)}
          className="mt-0.5 size-4.5 shrink-0 rounded-sm border-outline accent-primary focus-ring"
          {...props}
        />
        <div className="flex flex-col gap-0.5">
          <label htmlFor={fieldId} className="type-body-md text-on-surface">
            {label}
          </label>
          {description && (
            <p id={hintId} className="type-body-sm text-on-surface-variant">
              {description}
            </p>
          )}
        </div>
      </div>
      {error && (
        <p id={errorId} className="flex items-start gap-1.5 pl-7.5 type-body-sm text-error">
          <AlertCircle aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

/**
 * On/off switch built on a native checkbox (works without JS, form-submittable).
 * `role="switch"` makes screen readers announce it as on/off.
 */
export function Switch({
  label,
  description,
  className,
  id,
  ...props
}: Omit<ComponentProps<"input">, "type" | "className" | "role"> & {
  label: ReactNode;
  description?: ReactNode;
  className?: string;
}) {
  const { fieldId, hintId } = useFieldIds(id);
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <div className="flex flex-col gap-0.5">
        <label htmlFor={fieldId} className="type-title-md text-on-surface">
          {label}
        </label>
        {description && (
          <p id={hintId} className="type-body-sm text-on-surface-variant">
            {description}
          </p>
        )}
      </div>
      <span className="relative inline-flex shrink-0">
        <input
          id={fieldId}
          type="checkbox"
          role="switch"
          aria-describedby={description ? hintId : undefined}
          className="peer h-6 w-11 cursor-pointer appearance-none rounded-full bg-outline focus-ring transition-colors duration-(--duration-state) checked:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
          {...props}
        />
        <span
          aria-hidden
          className="pointer-events-none absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-sm transition-transform duration-(--duration-state) peer-checked:translate-x-5"
        />
      </span>
    </div>
  );
}
