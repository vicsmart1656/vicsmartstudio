"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { FileSignature, X } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { SelectField, TextArea, TextField } from "@/components/ui/form";
import type { OfferInput } from "@/lib/offers";
import type { ThreadMessage } from "./thread";

export type OfferComposer = {
  services: { id: string; title: string }[];
  send: (
    input: OfferInput,
  ) => Promise<{ message?: ThreadMessage; error?: string; fieldErrors?: Record<string, string> }>;
};

const EMPTY: OfferInput = {
  serviceId: "",
  title: "",
  description: "",
  deliverables: "",
  price: "",
  currency: "USD",
  deliveryDays: "3",
  revisions: "2",
  validDays: "7",
};

/** Studio: write a custom offer and drop it into the thread. */
export function OfferDialog({
  composer,
  clientName,
  onSent,
}: {
  composer: OfferComposer;
  clientName: string;
  onSent: (message: ThreadMessage) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [values, setValues] = useState<OfferInput>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [sending, setSending] = useState(false);
  // The dialog is portalled to <body>: the trigger sits inside the chat's own form.
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

  const field = (name: keyof OfferInput) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (e: { target: { value: string } }) =>
      setValues((v) => ({ ...v, [name]: e.target.value })),
  });

  async function submit() {
    setSending(true);
    setFormError(undefined);
    try {
      const res = await composer.send(values);
      if (res.message) {
        onSent(res.message);
        setValues(EMPTY);
        setErrors({});
        dialog.current?.close();
      } else {
        setErrors(res.fieldErrors ?? {});
        setFormError(res.error);
      }
    } catch {
      setFormError("Couldn't send the offer. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-label="Create a custom offer"
        title="Create a custom offer"
        className="grid size-11 shrink-0 place-items-center rounded-base border border-outline text-on-surface-variant focus-ring transition-colors hover:bg-surface-container-low hover:text-on-surface"
      >
        <FileSignature aria-hidden className="size-5" />
      </button>
      {mounted &&
        createPortal(
          <dialog
            ref={dialog}
            aria-labelledby="offer-title"
            className="m-auto w-[min(40rem,calc(100vw-2rem))] rounded-md bg-surface-container-lowest p-0 text-on-surface shadow-xl backdrop:bg-deep-navy/50"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                // React events bubble through portals: keep this away from the chat form.
                e.stopPropagation();
                void submit();
              }}
              className="flex max-h-[calc(100dvh-2rem)] flex-col"
            >
              <header className="flex items-center justify-between gap-4 border-b border-outline-variant px-6 py-4">
                <div>
                  <h2 id="offer-title" className="type-title-lg">
                    Custom offer
                  </h2>
                  <p className="type-body-sm text-on-surface-variant">
                    {clientName} can accept and pay straight from the chat.
                  </p>
                </div>
                <IconButton label="Close" onClick={() => dialog.current?.close()}>
                  <X aria-hidden className="size-5" />
                </IconButton>
              </header>

              <div className="flex flex-col gap-4 overflow-y-auto px-6 py-5">
                <SelectField
                  label="Service"
                  placeholder="Pick a service"
                  options={composer.services.map((s) => ({ value: s.id, label: s.title }))}
                  {...field("serviceId")}
                />
                <TextField
                  label="Title"
                  maxLength={120}
                  placeholder="e.g. 4 long-form edits for January"
                  {...field("title")}
                />
                <TextArea
                  label="Scope"
                  optional
                  rows={4}
                  maxLength={4000}
                  hint="What's included and what you need from them. They see this before paying."
                  {...field("description")}
                />
                <TextArea
                  label="Deliverables"
                  optional
                  rows={3}
                  hint="One per line."
                  placeholder={"Edited video up to 20 min\nCustom thumbnail"}
                  {...field("deliverables")}
                />
                <div className="grid grid-cols-[1fr_8rem] gap-3">
                  <TextField
                    label="Price"
                    inputMode="decimal"
                    placeholder="250"
                    {...field("price")}
                  />
                  <SelectField
                    label="Currency"
                    options={[
                      { value: "USD", label: "USD" },
                      { value: "NGN", label: "NGN" },
                    ]}
                    {...field("currency")}
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <TextField
                    label="Delivery (days)"
                    inputMode="numeric"
                    {...field("deliveryDays")}
                  />
                  <TextField label="Revisions" inputMode="numeric" {...field("revisions")} />
                  <TextField
                    label="Offer open for (days)"
                    inputMode="numeric"
                    {...field("validDays")}
                  />
                </div>
              </div>

              <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-outline-variant px-6 py-4">
                {formError && (
                  <p role="alert" className="mr-auto type-body-sm text-error">
                    {formError}
                  </p>
                )}
                <Button variant="ghost" onClick={() => dialog.current?.close()}>
                  Cancel
                </Button>
                <Button type="submit" loading={sending}>
                  Send offer
                </Button>
              </footer>
            </form>
          </dialog>,
          document.body,
        )}
    </>
  );
}

const noop = () => () => {};
