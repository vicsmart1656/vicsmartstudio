"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import { FormAlert } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { Checkbox, SelectField, TextArea } from "@/components/ui/form";
import { startCheckout, type CheckoutState } from "../actions";

type Requirement = {
  question: string;
  type: "TEXT" | "MULTIPLE_CHOICE";
  options: string[];
  required: boolean;
};

export function CheckoutForm({
  slug,
  tier,
  price,
  simulated,
  requirements,
}: {
  slug: string;
  tier: string;
  price: string;
  simulated: boolean;
  requirements: Requirement[];
}) {
  // onSubmit + transition instead of <form action>: React resets an action
  // form after submit, which would wipe the answers when validation fails.
  const [state, setState] = useState<CheckoutState>({});
  const [pending, startTransition] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await startCheckout({}, data);
      if (result) setState(result);
    });
  }
  const err = (k: string) => state.fieldErrors?.[k];

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="tier" value={tier} />

      {state.error && <FormAlert tone="error">{state.error}</FormAlert>}

      <section className="flex flex-col gap-4 rounded-md border border-outline-variant bg-surface-container-lowest p-6">
        <header>
          <h2 className="type-title-lg text-on-surface">Project details</h2>
          <p className="type-body-sm text-on-surface-variant">
            {requirements.length
              ? "Victor needs these to start right away. You can add files and more context in the order page later."
              : "Nothing else needed to start. You can share files and context in the order page after paying."}
          </p>
        </header>
        {requirements.map((r, i) =>
          r.type === "MULTIPLE_CHOICE" ? (
            <SelectField
              key={i}
              name={`req_${i}`}
              label={r.question}
              optional={!r.required}
              defaultValue=""
              placeholder="Choose one"
              options={r.options.map((o) => ({ value: o, label: o }))}
              error={err(`req_${i}`)}
            />
          ) : (
            <TextArea
              key={i}
              name={`req_${i}`}
              label={r.question}
              optional={!r.required}
              rows={3}
              maxLength={4000}
              error={err(`req_${i}`)}
            />
          ),
        )}
      </section>

      <section className="flex flex-col gap-4 rounded-md border border-outline-variant bg-surface-container-lowest p-6">
        <Checkbox
          name="terms"
          label={
            <>
              I agree to the{" "}
              <Link
                href="/terms"
                target="_blank"
                className="text-primary underline underline-offset-2"
              >
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link
                href="/refunds"
                target="_blank"
                className="text-primary underline underline-offset-2"
              >
                Refund Policy
              </Link>
              .
            </>
          }
          error={err("terms")}
        />
        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={pending}
          leadingIcon={<Lock aria-hidden className="size-4" />}
        >
          {simulated ? `Continue to test payment (${price})` : `Continue to payment (${price})`}
        </Button>
        <p className="text-center type-body-sm text-on-surface-variant">
          You&apos;ll be taken to{" "}
          {simulated ? "a test payment page" : "Paystack's secure payment page"} to pay.
        </p>
      </section>
    </form>
  );
}
