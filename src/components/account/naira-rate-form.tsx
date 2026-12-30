"use client";

import { useState } from "react";
import { FormAlert } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/form";
import { saveNairaRate } from "./actions";

/** Studio: the exchange rate USD prices are charged at (Paystack settles in naira). */
export function NairaRateForm({ initial }: { initial: string }) {
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [error, setError] = useState<string>();
  const [status, setStatus] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(undefined);
    const res = await saveNairaRate(value);
    setBusy(false);
    if (!res.ok) return setError(res.errors?.ngnPerUsd ?? res.error);
    setError(undefined);
    setValue(res.value);
    setSaved(res.value);
    setStatus(res.message);
  }

  const n = Number(value.replace(/[,\s₦]/g, ""));
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <TextField
        label="Naira per $1"
        inputMode="numeric"
        placeholder="e.g. 1550"
        value={value}
        error={error}
        onChange={(e) => {
          setValue(e.target.value);
          setStatus(undefined);
          setError(undefined);
        }}
        hint={
          n > 0
            ? `A $100 order is charged ₦${(n * 100).toLocaleString("en-US")}.`
            : "Clients see USD prices and pay the naira amount on Paystack."
        }
      />
      {status && <FormAlert tone="success">{status}</FormAlert>}
      <div className="flex justify-end">
        <Button type="submit" loading={busy} disabled={value.trim() === saved}>
          Save rate
        </Button>
      </div>
    </form>
  );
}
