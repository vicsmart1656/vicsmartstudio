"use client";

import { useState } from "react";
import { FormAlert } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { TextArea } from "@/components/ui/form";
import { formatDate } from "@/lib/format";
import { cancelAccountDeletion, requestAccountDeletion } from "./actions";

/**
 * Clients ask for deletion; nothing is deleted automatically. The studio
 * checks open orders and records it must keep, then confirms by message.
 */
export function DeletionRequest({ requestedAt }: { requestedAt: string | null }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  async function submit() {
    setBusy(true);
    const res = await requestAccountDeletion(reason);
    setBusy(false);
    setStatus(
      res.ok
        ? { tone: "success", text: res.message ?? "Request sent." }
        : { tone: "error", text: res.error },
    );
    if (res.ok) setOpen(false);
  }

  async function cancel() {
    setBusy(true);
    const res = await cancelAccountDeletion();
    setBusy(false);
    setStatus(
      res.ok
        ? { tone: "success", text: res.message ?? "Cancelled." }
        : { tone: "error", text: res.error },
    );
  }

  if (requestedAt) {
    return (
      <div className="flex flex-col gap-3">
        <FormAlert tone="info">
          You asked for your account to be deleted on {formatDate(new Date(requestedAt))}. Victor
          will message you to confirm before anything is removed.
        </FormAlert>
        {status && <FormAlert tone={status.tone}>{status.text}</FormAlert>}
        <div>
          <Button variant="secondary" loading={busy} onClick={cancel}>
            Cancel my request
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="list-disc space-y-1 pl-5 type-body-md text-on-surface-variant">
        <li>Your profile, messages and uploaded files are removed.</li>
        <li>Orders in progress need to be finished or cancelled first.</li>
        <li>
          Records the studio must keep, such as payments, stay on file without your profile details.
        </li>
        <li>This can&apos;t be undone once it&apos;s done.</li>
      </ul>
      {status && <FormAlert tone={status.tone}>{status.text}</FormAlert>}
      {open ? (
        <div className="flex flex-col gap-3">
          <TextArea
            label="Anything you'd like Victor to know?"
            optional
            rows={3}
            maxLength={1000}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="danger" loading={busy} onClick={submit}>
              Send deletion request
            </Button>
            <Button variant="ghost" disabled={busy} onClick={() => setOpen(false)}>
              Keep my account
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <Button variant="secondary" onClick={() => (setStatus(null), setOpen(true))}>
            Request account deletion
          </Button>
        </div>
      )}
    </div>
  );
}
