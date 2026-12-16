"use client";

import Link from "next/link";
import {
  useId,
  useRef,
  useState,
  type ClipboardEvent,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Info, Lock } from "lucide-react";
import { TextField } from "@/components/ui/form";
import { cn } from "@/lib/cn";

/* ---------------------------------------------------------------- Password */

export function PasswordField({
  label,
  icon = <Lock />,
  labelAction,
  ...props
}: Omit<ComponentProps<typeof TextField>, "type" | "trailing" | "leadingIcon"> & {
  icon?: ReactNode;
  /** Right-aligned element on the label row, e.g. "Forgot password?". */
  labelAction?: ReactNode;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      {labelAction && <div className="absolute top-0 right-0 z-10">{labelAction}</div>}
      <TextField
        {...props}
        label={label}
        type={visible ? "text" : "password"}
        leadingIcon={icon}
        trailing={
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            className="grid size-9 place-items-center rounded-base text-on-surface-variant focus-ring hover:text-on-surface"
          >
            {visible ? (
              <EyeOff aria-hidden className="size-4" />
            ) : (
              <Eye aria-hidden className="size-4" />
            )}
          </button>
        }
      />
    </div>
  );
}

/* ---------------------------------------------------------------- OTP input */

/** The entered digits of an OtpInput value, with empty boxes removed. */
export function otpDigits(value: string) {
  return value.replace(/\D/g, "");
}

/**
 * Six-box one-time code input: auto-advance, paste of the full code, Backspace/arrow
 * navigation, numeric keyboard on mobile, and SMS/email autofill (autocomplete="one-time-code").
 */
export function OtpInput({
  label,
  hint,
  error,
  length = 6,
  value,
  onChange,
  onComplete,
  disabled,
  autoFocus = true,
}: {
  label: string;
  hint?: ReactNode;
  error?: ReactNode;
  length?: number;
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
}) {
  const groupId = useId();
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  // `value` keeps a fixed slot per box; an empty box is a space. Use otpDigits(value) to submit.
  const digits = Array.from({ length }, (_, i) => (value[i] && value[i] !== " " ? value[i] : ""));

  const commit = (arr: string[]) => {
    const next = arr.map((d) => d || " ").join("");
    onChange(next);
    const code = otpDigits(next);
    if (code.length === length) onComplete?.(code);
  };

  const onInput = (index: number, raw: string) => {
    const chars = raw.replace(/\D/g, "");
    if (!chars) return;
    const arr = digits.slice();
    // A full code (autofill) fills every box; otherwise the newest digit replaces this box.
    const full = chars.length >= length;
    const spread = full ? chars.slice(0, length) : chars.slice(-1);
    const start = full ? 0 : index;
    spread.split("").forEach((c, k) => {
      if (start + k < length) arr[start + k] = c;
    });
    commit(arr);
    refs.current[Math.min(start + spread.length, length - 1)]?.focus();
  };

  const onKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const arr = digits.slice();
      if (arr[index]) {
        arr[index] = "";
        commit(arr);
      } else if (index > 0) {
        arr[index - 1] = "";
        commit(arr);
        refs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      refs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < length - 1) {
      refs.current[index + 1]?.focus();
    }
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (!text) return;
    e.preventDefault();
    commit(Array.from({ length }, (_, i) => text[i] ?? ""));
    refs.current[Math.min(text.length, length - 1)]?.focus();
  };

  return (
    <fieldset className="flex flex-col gap-1.5" disabled={disabled}>
      <legend className="mb-1.5 type-label-lg text-on-surface">{label}</legend>
      <div className="grid grid-cols-6 gap-2" role="group" aria-describedby={`${groupId}-desc`}>
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            value={d}
            onChange={(e) => onInput(i, e.target.value)}
            onKeyDown={(e) => onKeyDown(i, e)}
            onPaste={onPaste}
            onFocus={(e) => e.target.select()}
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            autoFocus={autoFocus && i === 0}
            maxLength={length}
            aria-label={`Digit ${i + 1} of ${length}`}
            aria-invalid={error ? true : undefined}
            className="h-12 w-full rounded-base border border-outline bg-surface-container-lowest text-center type-mono-md text-[20px] text-on-surface transition-colors focus:border-primary focus:outline-2 focus:outline-offset-0 focus:outline-primary disabled:opacity-60 aria-invalid:border-error"
          />
        ))}
      </div>
      <div id={`${groupId}-desc`}>
        {error ? (
          <p className="flex items-start gap-1.5 type-body-sm text-error">
            <AlertCircle aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            <span>{error}</span>
          </p>
        ) : (
          hint && <p className="type-body-sm text-on-surface-variant">{hint}</p>
        )}
      </div>
    </fieldset>
  );
}

/* --------------------------------------------------------------- Alerts */

export function FormAlert({
  tone = "error",
  children,
}: {
  tone?: "error" | "success" | "info";
  children: ReactNode;
}) {
  const Icon = tone === "error" ? AlertCircle : tone === "success" ? CheckCircle2 : Info;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 rounded-base px-3 py-2.5 type-body-sm",
        tone === "error" && "bg-error-container text-on-error-container",
        tone === "success" && "bg-success-container text-on-success-container",
        tone === "info" && "bg-info-container text-on-info-container",
      )}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

/* --------------------------------------------------------------- Links */

export function TextLink({ className, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      className={cn(
        "rounded-sm type-label-lg text-primary focus-ring hover:text-primary-hover hover:underline",
        className,
      )}
      {...props}
    />
  );
}

/* --------------------------------------------------------------- Google */

export function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-5">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.43.34-2.1V7.06H2.18A11 11 0 0 0 1 12c0 1.77.42 3.45 1.18 4.94l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.96 10.96 0 0 0 12 1 11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38Z"
      />
    </svg>
  );
}
