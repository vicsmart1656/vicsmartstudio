"use client";

import { useRef, useState } from "react";
import { Camera, Trash2 } from "lucide-react";
import { FormAlert } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { deleteAvatar, uploadAvatar } from "./actions";

const SIZE = 256;

/**
 * Crop to a centred square and shrink to 256 px in the browser. Re-encoding
 * also drops the photo's metadata (e.g. GPS location) before it leaves the device.
 */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    SIZE,
    SIZE,
  );
  bitmap.close();
  const encode = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.86));
  // Some browsers can't encode WebP and silently return PNG; JPEG is the fallback.
  const webp = await encode("image/webp");
  if (webp?.type === "image/webp") return webp;
  const jpeg = await encode("image/jpeg");
  if (!jpeg) throw new Error("encode failed");
  return jpeg;
}

export function AvatarField({
  name,
  image,
  hint = "Square photos work best. Only you and the studio can see it.",
}: {
  name: string;
  image: string | null;
  hint?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"upload" | "remove" | null>(null);
  const [status, setStatus] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const initial = name.trim().charAt(0).toUpperCase() || "·";

  async function onPick(file: File | undefined) {
    if (!file) return;
    setStatus(null);
    if (!file.type.startsWith("image/")) {
      setStatus({ tone: "error", text: "Choose an image file (JPG, PNG or WebP)." });
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setStatus({ tone: "error", text: "That image is over 20 MB. Choose a smaller one." });
      return;
    }
    setBusy("upload");
    try {
      const blob = await shrink(file);
      const form = new FormData();
      form.set("photo", blob, blob.type === "image/webp" ? "photo.webp" : "photo.jpg");
      const res = await uploadAvatar(form);
      setStatus(
        res.ok
          ? { tone: "success", text: res.message ?? "Photo updated." }
          : { tone: "error", text: res.error },
      );
      if (res.ok) authClient.$store.notify("$sessionSignal");
    } catch {
      setStatus({ tone: "error", text: "Couldn't read that image. Try a JPG or PNG." });
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  }

  async function onRemove() {
    setStatus(null);
    setBusy("remove");
    const res = await deleteAvatar();
    setBusy(null);
    setStatus(
      res.ok
        ? { tone: "success", text: res.message ?? "Photo removed." }
        : { tone: "error", text: res.error },
    );
    if (res.ok) authClient.$store.notify("$sessionSignal");
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-4">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element -- private, signed-in-only avatar route
          <img
            src={image}
            alt=""
            className="size-20 rounded-full object-cover ring-1 ring-outline-variant"
          />
        ) : (
          <span
            aria-hidden
            className="grid size-20 place-items-center rounded-full bg-deep-navy type-headline-sm text-white"
          >
            {initial}
          </span>
        )}
        <div className="flex flex-wrap gap-2">
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => onPick(e.target.files?.[0])}
          />
          <Button
            variant="secondary"
            size="sm"
            loading={busy === "upload"}
            disabled={busy !== null}
            leadingIcon={<Camera aria-hidden className="size-4" />}
            onClick={() => input.current?.click()}
          >
            {image ? "Change photo" : "Add photo"}
          </Button>
          {image && (
            <Button
              variant="ghost"
              size="sm"
              loading={busy === "remove"}
              disabled={busy !== null}
              leadingIcon={<Trash2 aria-hidden className="size-4" />}
              onClick={onRemove}
            >
              Remove
            </Button>
          )}
        </div>
      </div>
      <p className="type-body-sm text-on-surface-variant">{hint}</p>
      {status && <FormAlert tone={status.tone}>{status.text}</FormAlert>}
    </div>
  );
}
