"use client";

import { useState, useTransition } from "react";
import { Ban, Send } from "lucide-react";
import { FormAlert } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { TextArea } from "@/components/ui/form";
import { adminOrderAction } from "../actions";

export function DeliverForm({ orderId, isRevision }: { orderId: string; isRevision: boolean }) {
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  return (
    <section className="flex flex-col gap-4 rounded-md border border-primary/40 bg-primary-container/15 p-6">
      <div className="flex flex-col gap-1">
        <h2 className="type-title-lg text-on-surface">
          {isRevision ? "Deliver the revision" : "Deliver the order"}
        </h2>
        <p className="type-body-sm text-on-surface-variant">
          The client is emailed and asked to approve or request a revision. File uploads arrive with
          M5: for now, include links to the files.
        </p>
      </div>
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <TextArea
        label="Delivery message"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={5}
        maxLength={8000}
        placeholder={"Here's your final cut…\n\nFiles: https://…"}
      />
      <Button
        className="self-start"
        loading={pending}
        leadingIcon={<Send aria-hidden className="size-4" />}
        onClick={() => {
          setError(undefined);
          startTransition(async () => {
            const res = await adminOrderAction(orderId, "deliver", note);
            if (res.error) setError(res.error);
            else setNote("");
          });
        }}
      >
        Send delivery
      </Button>
    </section>
  );
}

export function CancelOrder({ orderId }: { orderId: string }) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex flex-col gap-2">
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <Button
        variant="secondary"
        className="self-start"
        loading={pending}
        leadingIcon={<Ban aria-hidden className="size-4" />}
        onClick={() => {
          if (
            !window.confirm(
              "Cancel this unpaid order? The client will no longer be able to pay for it.",
            )
          )
            return;
          setError(undefined);
          startTransition(async () => {
            const res = await adminOrderAction(orderId, "cancel", "");
            if (res.error) setError(res.error);
          });
        }}
      >
        Cancel order
      </Button>
    </div>
  );
}
