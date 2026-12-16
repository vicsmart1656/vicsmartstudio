"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, RotateCcw } from "lucide-react";
import { FormAlert } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { TextArea } from "@/components/ui/form";
import { clientOrderAction } from "../actions";

/** Approve the delivery, or ask for a revision while any are left. */
export function ReviewActions({
  orderId,
  revisionsLeft,
}: {
  orderId: string;
  revisionsLeft: number;
}) {
  const [mode, setMode] = useState<"idle" | "revise">("idle");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function run(action: "approve" | "request_revision") {
    setError(undefined);
    startTransition(async () => {
      const res = await clientOrderAction(orderId, action, action === "approve" ? "" : note);
      if (res.error) setError(res.error);
      else {
        setMode("idle");
        setNote("");
      }
    });
  }

  return (
    <section className="flex flex-col gap-4 rounded-md border border-warning bg-warning-container/30 p-6">
      <div className="flex flex-col gap-1">
        <h2 className="type-title-lg text-on-surface">Review your delivery</h2>
        <p className="type-body-sm text-on-surface-variant">
          Happy with it? Approve to complete the order. Otherwise ask for a revision
          {revisionsLeft > 0
            ? ` (${revisionsLeft} left).`
            : ". All included revisions are used, so message Victor to arrange more."}
        </p>
      </div>
      {error && <FormAlert tone="error">{error}</FormAlert>}

      {mode === "revise" ? (
        <div className="flex flex-col gap-3">
          <TextArea
            label="What should Victor change?"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={4}
            maxLength={4000}
            hint="Be specific: timestamps, sections or examples help."
          />
          <div className="flex flex-wrap gap-2">
            <Button
              loading={pending}
              onClick={() => run("request_revision")}
              leadingIcon={<RotateCcw aria-hidden className="size-4" />}
            >
              Send revision request
            </Button>
            <Button variant="ghost" disabled={pending} onClick={() => setMode("idle")}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button
            loading={pending}
            onClick={() => {
              if (window.confirm("Approve this delivery and complete the order?")) run("approve");
            }}
            leadingIcon={<CheckCircle2 aria-hidden className="size-4" />}
          >
            Approve delivery
          </Button>
          {revisionsLeft > 0 && (
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() => setMode("revise")}
              leadingIcon={<RotateCcw aria-hidden className="size-4" />}
            >
              Request a revision
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
