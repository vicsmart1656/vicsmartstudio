"use client";

import { useRef, useState, useTransition } from "react";
import { Ban, Send, UploadCloud } from "lucide-react";
import { FormAlert } from "@/components/auth/fields";
import { UploadChip } from "@/components/files/file-chip";
import { useUploads } from "@/components/files/use-uploads";
import { Button } from "@/components/ui/button";
import { TextArea } from "@/components/ui/form";
import { cn } from "@/lib/cn";
import { adminOrderAction } from "../actions";

export function DeliverForm({ orderId, isRevision }: { orderId: string; isRevision: boolean }) {
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const [dragging, setDragging] = useState(false);
  const uploads = useUploads("delivery", orderId);
  const picker = useRef<HTMLInputElement>(null);

  return (
    <section className="flex flex-col gap-4 rounded-md border border-primary/40 bg-primary-container/15 p-6">
      <div className="flex flex-col gap-1">
        <h2 className="type-title-lg text-on-surface">
          {isRevision ? "Deliver the revision" : "Deliver the order"}
        </h2>
        <p className="type-body-sm text-on-surface-variant">
          Attach the finished files and add a short note. The client is notified and asked to
          approve or request a revision.
        </p>
      </div>
      {error && <FormAlert tone="error">{error}</FormAlert>}

      <div
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files.length) uploads.add(e.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center gap-2 rounded-md border-2 border-dashed px-4 py-6 text-center transition-colors",
          dragging
            ? "border-primary bg-primary-container/30"
            : "border-outline-variant bg-surface-container-lowest",
        )}
      >
        <UploadCloud aria-hidden className="size-7 text-primary" />
        <p className="type-body-md text-on-surface">Drag files here, or</p>
        <Button variant="secondary" size="sm" onClick={() => picker.current?.click()}>
          Choose files
        </Button>
        <p className="type-body-sm text-on-surface-variant">Videos, images, documents: any type.</p>
        <input
          ref={picker}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files) uploads.add(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
      {uploads.items.length > 0 && (
        <ul aria-label="Delivery files" className="flex flex-wrap gap-2">
          {uploads.items.map((u) => (
            <UploadChip key={u.localId} {...u} onRemove={() => uploads.remove(u.localId)} />
          ))}
        </ul>
      )}

      <TextArea
        label="Delivery message"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={4}
        maxLength={8000}
        placeholder="Here's your final cut. Notes on what changed…"
      />
      <Button
        className="self-start"
        loading={pending}
        disabled={uploads.busy}
        leadingIcon={<Send aria-hidden className="size-4" />}
        onClick={() => {
          setError(undefined);
          if (uploads.items.some((u) => u.status === "error")) {
            return setError("Remove the files that failed, or try them again.");
          }
          startTransition(async () => {
            const res = await adminOrderAction(orderId, "deliver", note, uploads.readyIds);
            if (res.error) setError(res.error);
            else {
              setNote("");
              uploads.clear();
            }
          });
        }}
      >
        {uploads.busy ? "Uploading…" : "Send delivery"}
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
