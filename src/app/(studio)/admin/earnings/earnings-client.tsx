"use client";

import { useRef, useState, useTransition } from "react";
import { Check, Plus, Star, Trash2, X } from "lucide-react";
import { FormAlert } from "@/components/auth/fields";
import { Button, IconButton } from "@/components/ui/button";
import { SelectField, TextField } from "@/components/ui/form";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/format";
import {
  addMethodAction,
  defaultMethodAction,
  removeMethodAction,
  settlePayoutAction,
  withdrawAction,
} from "./actions";

export type MethodView = {
  id: string;
  provider: string;
  providerName: string;
  label: string;
  isDefault: boolean;
};

const PROVIDERS = [
  { value: "PAYONEER", label: "Payoneer" },
  { value: "RAENEST", label: "Raenest" },
  { value: "BANK", label: "Bank account" },
  { value: "OTHER", label: "Other" },
];

/* ------------------------------------------------------------- Withdraw */

export function WithdrawButton({
  availableCents,
  currency,
  methods,
  size = "md",
}: {
  availableCents: number;
  currency: string;
  methods: MethodView[];
  size?: "sm" | "md" | "lg";
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const initial = () => ({
    amount: availableCents ? (availableCents / 100).toFixed(2) : "",
    methodId: methods.find((m) => m.isDefault)?.id ?? methods[0]?.id ?? "",
    reference: "",
    note: "",
  });
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [pending, start] = useTransition();

  const field = (name: keyof typeof values) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (e: { target: { value: string } }) =>
      setValues((v) => ({ ...v, [name]: e.target.value })),
  });

  return (
    <>
      <Button
        size={size}
        onClick={() => {
          setValues(initial());
          setErrors({});
          setFormError(undefined);
          dialog.current?.showModal();
        }}
      >
        Withdraw
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby="withdraw-title"
        className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-md bg-surface-container-lowest p-0 text-on-surface shadow-xl backdrop:bg-deep-navy/50"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setFormError(undefined);
            start(async () => {
              const res = await withdrawAction({ ...values, currency });
              if (res.ok) dialog.current?.close();
              else {
                setErrors(res.fieldErrors ?? {});
                setFormError(
                  res.fieldErrors && Object.keys(res.fieldErrors).length ? undefined : res.error,
                );
              }
            });
          }}
          className="flex flex-col"
        >
          <header className="flex items-center justify-between gap-4 border-b border-outline-variant px-6 py-4">
            <h2 id="withdraw-title" className="type-title-lg">
              Withdraw available balance
            </h2>
            <IconButton label="Close" onClick={() => dialog.current?.close()}>
              <X aria-hidden className="size-5" />
            </IconButton>
          </header>
          <div className="flex flex-col gap-4 px-6 py-5">
            <div className="rounded-base bg-surface-container-low px-4 py-3">
              <p className="type-body-sm text-on-surface-variant">Available balance</p>
              <p className="type-headline-sm text-on-surface tabular-nums">
                {formatMoney(availableCents, currency)}
              </p>
            </div>
            {formError && <FormAlert>{formError}</FormAlert>}
            {methods.length === 0 ? (
              <p className="type-body-md text-on-surface-variant">
                Add a payout method first (Payoneer, Raenest or a bank account) under{" "}
                <strong>Payout methods</strong> on this page.
              </p>
            ) : (
              <>
                <TextField
                  label={`Amount (${currency})`}
                  inputMode="decimal"
                  autoComplete="off"
                  {...field("amount")}
                />
                <SelectField
                  label="Payout destination"
                  options={methods.map((m) => ({
                    value: m.id,
                    label: `${m.providerName} (${m.label})`,
                  }))}
                  {...field("methodId")}
                />
                <TextField
                  label="Reference"
                  optional
                  maxLength={80}
                  hint="The transfer ID from Payoneer, Raenest or your bank, to match it up later."
                  {...field("reference")}
                />
                <p className="type-body-sm text-on-surface-variant">
                  This records the withdrawal you make in your payout account. It shows as{" "}
                  <strong>Pending</strong> and is held back from your balance until you mark it
                  received.
                </p>
              </>
            )}
          </div>
          <footer className="flex justify-end gap-3 border-t border-outline-variant px-6 py-4">
            <Button variant="ghost" onClick={() => dialog.current?.close()}>
              Cancel
            </Button>
            <Button type="submit" loading={pending} disabled={!methods.length || !availableCents}>
              Confirm withdrawal
            </Button>
          </footer>
        </form>
      </dialog>
    </>
  );
}

/* --------------------------------------------------------- Payout rows */

export function PayoutRowActions({ payoutId }: { payoutId: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const act = (to: "SUCCESSFUL" | "CANCELLED") =>
    start(async () => {
      const res = await settlePayoutAction(payoutId, to);
      setError(res.error);
    });
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="secondary" disabled={pending} onClick={() => act("SUCCESSFUL")}>
        <Check aria-hidden className="size-3.5" />
        Mark received
      </Button>
      <Button
        size="sm"
        variant="ghost"
        disabled={pending}
        onClick={() => {
          if (confirm("Cancel this withdrawal? The amount goes back to your available balance."))
            act("CANCELLED");
        }}
      >
        Cancel
      </Button>
      {error && (
        <p role="alert" className="w-full type-body-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------- Payout methods */

export function PayoutMethods({ methods }: { methods: MethodView[] }) {
  const [adding, setAdding] = useState(methods.length === 0);
  const [provider, setProvider] = useState("PAYONEER");
  const [label, setLabel] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const run = (
    fn: () => Promise<{ ok?: boolean; error?: string; fieldErrors?: Record<string, string> }>,
    after?: () => void,
  ) =>
    start(async () => {
      const res = await fn();
      setErrors(res.fieldErrors ?? {});
      setError(res.ok || res.fieldErrors ? undefined : res.error);
      if (res.ok) after?.();
    });

  return (
    <div className="flex flex-col gap-3">
      {error && <FormAlert>{error}</FormAlert>}
      {methods.length > 0 && (
        <ul className="flex flex-col divide-y divide-outline-variant rounded-base border border-outline-variant">
          {methods.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="type-title-md text-on-surface">{m.providerName}</span>
                <span className="truncate type-body-sm text-on-surface-variant">{m.label}</span>
              </div>
              {m.isDefault ? (
                <span className="rounded-full bg-success-container px-2 py-0.5 type-label-sm text-on-success-container">
                  Default
                </span>
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={pending}
                  onClick={() => run(() => defaultMethodAction(m.id))}
                >
                  <Star aria-hidden className="size-3.5" />
                  Make default
                </Button>
              )}
              <IconButton
                label={`Remove ${m.providerName} (${m.label})`}
                size="sm"
                disabled={pending}
                onClick={() => {
                  if (
                    confirm(
                      `Remove ${m.providerName} (${m.label})? Past withdrawals keep their record.`,
                    )
                  )
                    run(() => removeMethodAction(m.id));
                }}
              >
                <Trash2 aria-hidden className="size-4" />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      {adding ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(
              () => addMethodAction(provider, label),
              () => {
                setLabel("");
                setAdding(false);
              },
            );
          }}
          className="flex flex-col gap-3 rounded-base border border-dashed border-outline-variant p-4"
        >
          <SelectField
            label="Provider"
            options={PROVIDERS}
            value={provider}
            error={errors.provider}
            onChange={(e) => setProvider(e.target.value)}
          />
          <TextField
            label="Label"
            maxLength={60}
            placeholder="e.g. USD account ••4821"
            hint="Just enough to recognise it. Never the full account number."
            value={label}
            error={errors.label}
            onChange={(e) => setLabel(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            {methods.length > 0 && (
              <Button variant="ghost" size="sm" onClick={() => setAdding(false)}>
                Cancel
              </Button>
            )}
            <Button type="submit" size="sm" loading={pending}>
              Add method
            </Button>
          </div>
        </form>
      ) : (
        <Button
          variant="secondary"
          size="sm"
          className="self-start"
          onClick={() => setAdding(true)}
        >
          <Plus aria-hidden className="size-4" />
          Add payout method
        </Button>
      )}
    </div>
  );
}

/* ------------------------------------------------------- Monthly chart */

export type MonthPoint = {
  key: string;
  label: string;
  longLabel: string;
  cents: number;
  orders: number;
};

/** One series (earned per month), so one hue and no legend; hover or focus a bar for its value. */
export function RevenueChart({ months, currency }: { months: MonthPoint[]; currency: string }) {
  const [active, setActive] = useState<string | null>(null);
  const max = Math.max(...months.map((m) => m.cents), 0);
  const top = niceCeil(max);
  const ticks = top ? [0, top / 2, top] : [0];
  const shown = months.find((m) => m.key === active);
  const last = months.at(-1);

  return (
    <figure className="flex flex-col gap-3">
      <div
        className="flex h-6 items-baseline gap-2 type-body-sm text-on-surface-variant"
        aria-live="polite"
      >
        {shown ? (
          <>
            <span className="text-on-surface">{shown.longLabel}</span>
            <span className="type-title-md text-on-surface tabular-nums">
              {formatMoney(shown.cents, currency)}
            </span>
            <span>
              · {shown.orders} completed {shown.orders === 1 ? "order" : "orders"}
            </span>
          </>
        ) : (
          <span>Hover or tab to a month for details.</span>
        )}
      </div>
      <div className="relative grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
        <div
          aria-hidden
          className="relative h-48 w-14 type-label-sm text-on-surface-variant tabular-nums"
        >
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute right-0 -translate-y-1/2"
              style={{ top: `${100 - (top ? (t / top) * 100 : 0)}%` }}
            >
              {compactMoney(t, currency)}
            </span>
          ))}
        </div>
        <div className="relative h-48">
          {ticks.map((t) => (
            <div
              key={t}
              aria-hidden
              className={cn(
                "absolute inset-x-0 border-t",
                t === 0 ? "border-outline" : "border-outline-variant/60",
              )}
              style={{ top: `${100 - (top ? (t / top) * 100 : 0)}%` }}
            />
          ))}
          <ol className="absolute inset-0 flex items-end gap-0.5">
            {months.map((m) => {
              const h = top ? (m.cents / top) * 100 : 0;
              const isActive = active === m.key;
              return (
                <li key={m.key} className="flex h-full min-w-0 flex-1 justify-center">
                  <button
                    type="button"
                    aria-label={`${m.longLabel}: ${formatMoney(m.cents, currency)}, ${m.orders} completed orders`}
                    onMouseEnter={() => setActive(m.key)}
                    onMouseLeave={() => setActive(null)}
                    onFocus={() => setActive(m.key)}
                    onBlur={() => setActive(null)}
                    className="group flex h-full w-full max-w-16 items-end justify-center rounded-base focus-ring"
                  >
                    <span
                      className={cn(
                        "w-3/5 max-w-10 rounded-t-[4px] transition-colors",
                        m.key === last?.key ? "bg-primary" : "bg-primary/70",
                        isActive && "bg-primary-hover",
                        m.cents > 0 && "min-h-1",
                      )}
                      style={{ height: `${h}%` }}
                    />
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
        <span />
        <ol aria-hidden className="mt-2 flex gap-0.5 type-label-md text-on-surface-variant">
          {months.map((m, i) => (
            <li
              key={m.key}
              className={cn(
                "min-w-0 flex-1 overflow-hidden text-center",
                m.key === active && "text-on-surface",
                // 12 labels don't fit on a phone: label every other month there.
                months.length > 6 && i % 2 === 1 && "max-sm:invisible",
              )}
            >
              {m.label}
            </li>
          ))}
        </ol>
      </div>
      <figcaption className="sr-only">
        <table>
          <caption>Earned per month ({currency})</caption>
          <thead>
            <tr>
              <th>Month</th>
              <th>Earned</th>
              <th>Completed orders</th>
            </tr>
          </thead>
          <tbody>
            {months.map((m) => (
              <tr key={m.key}>
                <td>{m.longLabel}</td>
                <td>{formatMoney(m.cents, currency)}</td>
                <td>{m.orders}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figcaption>
    </figure>
  );
}

function niceCeil(cents: number) {
  if (cents <= 0) return 0;
  const units = cents / 100;
  const pow = 10 ** Math.floor(Math.log10(units));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * pow >= units)! * pow;
  return Math.round(step * 100);
}

function compactMoney(cents: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(cents / 100);
}
