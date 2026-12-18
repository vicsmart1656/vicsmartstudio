"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Film,
  ImageIcon,
  ImagePlus,
  Loader2,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { FormAlert } from "@/components/auth/fields";
import { Button, IconButton } from "@/components/ui/button";
import { TextField } from "@/components/ui/form";
import { LIMITS, type ServiceInput } from "@/lib/service-schema";
import { startServiceMediaUpload } from "../actions";
import type { StepProps } from "./steps";

type Media = ServiceInput["media"][number];
type Purpose = "IMAGE" | "VIDEO" | "POSTER";
type Pending = { id: string; kind: "IMAGE" | "VIDEO"; name: string; progress: number };

/** Reserve → PUT with progress → the public /api/media URL. */
async function upload(file: Blob, purpose: Purpose, onProgress?: (p: number) => void) {
  const started = await startServiceMediaUpload({
    purpose,
    type: file.type,
    size: file.size,
  }).catch(() => ({ error: "Couldn't start the upload." }));
  if ("error" in started) throw new Error(started.error);
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", started.url);
    for (const [k, v] of Object.entries(started.headers)) xhr.setRequestHeader(k, v);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("Upload failed."));
    xhr.onerror = () => reject(new Error("Upload failed. Check your connection."));
    xhr.send(file);
  });
  return started.mediaUrl;
}

/** Grab the frame a <video> is showing as a JPEG. Throws if the browser won't allow it. */
function captureFrame(video: HTMLVideoElement) {
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1280 / (video.videoWidth || 1280));
  canvas.width = Math.round((video.videoWidth || 1280) * scale);
  canvas.height = Math.round((video.videoHeight || 720) * scale);
  canvas.getContext("2d")!.drawImage(video, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no frame"))), "image/jpeg", 0.85),
  );
}

/** A thumbnail from ~1 s into a local video file (used right after uploading). */
function frameFromFile(file: File) {
  return new Promise<Blob>((resolve, reject) => {
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.src = URL.createObjectURL(file);
    v.onloadedmetadata = () => {
      v.currentTime = Math.min(1, (v.duration || 2) / 3);
    };
    v.onseeked = () =>
      captureFrame(v)
        .then(resolve, reject)
        .finally(() => URL.revokeObjectURL(v.src));
    v.onerror = () => reject(new Error("Couldn't read the video."));
  });
}

export function GalleryStep({ form, set, err }: StepProps) {
  const [pending, setPending] = useState<Pending[]>([]);
  const [error, setError] = useState<string | null>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  // Uploads finish after the user may have changed other items: always read the latest list.
  const mediaRef = useRef(form.media);
  useEffect(() => {
    mediaRef.current = form.media;
  }, [form.media]);
  const setMedia = (next: Media[]) => {
    mediaRef.current = next;
    set("media", next);
  };

  const images = form.media.filter((m) => m.kind === "IMAGE").length;
  const videos = form.media.filter((m) => m.kind === "VIDEO").length;
  const pendingImages = pending.filter((p) => p.kind === "IMAGE").length;
  const pendingVideos = pending.filter((p) => p.kind === "VIDEO").length;

  async function addFiles(files: FileList | null, kind: "IMAGE" | "VIDEO") {
    if (!files?.length) return;
    setError(null);
    const room =
      kind === "IMAGE"
        ? LIMITS.images - images - pendingImages
        : LIMITS.videos - videos - pendingVideos;
    const list = Array.from(files).slice(0, Math.max(0, room));
    if (files.length > list.length) {
      setError(
        kind === "IMAGE"
          ? `Up to ${LIMITS.images} images. Remove one to add another.`
          : "Only one video. Remove it to add a different one.",
      );
    }
    await Promise.all(
      list.map(async (file) => {
        const id = crypto.randomUUID();
        setPending((p) => [...p, { id, kind, name: file.name, progress: 0 }]);
        const progress = (v: number) =>
          setPending((p) => p.map((x) => (x.id === id ? { ...x, progress: v } : x)));
        try {
          const url = await upload(file, kind, progress);
          let posterUrl = "";
          if (kind === "VIDEO") {
            // A starting thumbnail; it can be changed below.
            posterUrl = await frameFromFile(file)
              .then((frame) => upload(frame, "POSTER"))
              .catch(() => "");
          }
          setMedia([...mediaRef.current, { kind, url, alt: "", posterUrl }]);
        } catch (e) {
          setError(`${file.name}: ${e instanceof Error ? e.message : "Upload failed."}`);
        } finally {
          setPending((p) => p.filter((x) => x.id !== id));
        }
      }),
    );
  }

  const update = (i: number, patch: Partial<Media>) =>
    setMedia(mediaRef.current.map((m, j) => (j === i ? { ...m, ...patch } : m)));
  const move = (i: number, d: -1 | 1) => {
    const next = [...form.media];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    setMedia(next);
  };

  return (
    <section className="flex flex-col gap-5 rounded-md border border-outline-variant bg-surface-container-lowest p-6 lg:p-8">
      <header className="flex flex-col gap-1">
        <h2 className="type-title-lg text-on-surface">Gallery</h2>
        <p className="type-body-md text-on-surface-variant">
          Up to {LIMITS.images} images and {LIMITS.videos} video. The first item is the cover on the
          services list and the first thing clients see. Videos play right on the service page.
        </p>
      </header>

      {form.media.length === 0 && pending.length === 0 && (
        <div className="grid place-items-center gap-2 rounded-md border border-dashed border-outline px-6 py-10 text-center text-on-surface-variant">
          <ImagePlus aria-hidden className="size-8" />
          <p className="type-body-md">No images or video yet.</p>
          <p className="type-body-sm">Services without media show a simple branded placeholder.</p>
        </div>
      )}

      <ol className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {form.media.map((m, i) => (
          <MediaCard
            key={m.url}
            item={m}
            index={i}
            count={form.media.length}
            error={err(`media.${i}.url`) ?? err(`media.${i}.posterUrl`)}
            onMove={(d) => move(i, d)}
            onRemove={() => setMedia(mediaRef.current.filter((x) => x.url !== m.url))}
            onChange={(patch) => update(i, patch)}
          />
        ))}
        {pending.map((p) => (
          <li
            key={p.id}
            className="flex aspect-video flex-col items-center justify-center gap-3 rounded-md border border-outline-variant bg-surface-container-low p-4 text-center"
          >
            <Loader2 aria-hidden className="size-6 animate-spin text-primary" />
            <p className="max-w-full truncate type-label-lg text-on-surface">{p.name}</p>
            <div
              role="progressbar"
              aria-label={`Uploading ${p.name}`}
              aria-valuenow={Math.round(p.progress * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-1.5 w-2/3 overflow-hidden rounded-full bg-surface-container-high"
            >
              <div
                className="h-full bg-primary transition-[width]"
                style={{ width: `${p.progress * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ol>

      {(error || err("media")) && <FormAlert>{error ?? err("media")}</FormAlert>}

      <div className="flex flex-wrap gap-2">
        <input
          ref={imageInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            void addFiles(e.target.files, "IMAGE");
            e.target.value = "";
          }}
        />
        <input
          ref={videoInput}
          type="file"
          accept="video/mp4,video/webm,video/quicktime"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            void addFiles(e.target.files, "VIDEO");
            e.target.value = "";
          }}
        />
        <Button
          variant="secondary"
          leadingIcon={<ImageIcon aria-hidden className="size-4" />}
          disabled={images + pendingImages >= LIMITS.images}
          onClick={() => imageInput.current?.click()}
        >
          Add images ({images}/{LIMITS.images})
        </Button>
        <Button
          variant="secondary"
          leadingIcon={<Film aria-hidden className="size-4" />}
          disabled={videos + pendingVideos >= LIMITS.videos}
          onClick={() => videoInput.current?.click()}
        >
          Add video ({videos}/{LIMITS.videos})
        </Button>
      </div>
      <p className="type-body-sm text-on-surface-variant">
        Images: JPG, PNG or WebP up to 10 MB, ideally 16:9 (1280×720 or larger). Video: MP4 works
        everywhere; keep it short and use work you own the rights to.
      </p>
    </section>
  );
}

function MediaCard({
  item,
  index,
  count,
  error,
  onMove,
  onRemove,
  onChange,
}: {
  item: Media;
  index: number;
  count: number;
  error?: string;
  onMove: (d: -1 | 1) => void;
  onRemove: () => void;
  onChange: (patch: Partial<Media>) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const posterInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"frame" | "file" | null>(null);
  const [posterError, setPosterError] = useState<string | null>(null);
  const isVideo = item.kind === "VIDEO";

  async function setPoster(source: "frame" | "file", file?: File) {
    setBusy(source);
    setPosterError(null);
    try {
      const blob = source === "frame" ? await captureFrame(video.current!) : file!;
      onChange({ posterUrl: await upload(blob, "POSTER") });
    } catch (e) {
      setPosterError(
        source === "frame"
          ? "Couldn't grab that frame here. Upload an image instead."
          : e instanceof Error
            ? e.message
            : "Upload failed.",
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <li className="flex flex-col gap-3 rounded-md border border-outline-variant p-3">
      <div className="relative aspect-video overflow-hidden rounded-base bg-deep-navy">
        {isVideo ? (
          <video
            ref={video}
            src={item.url}
            poster={item.posterUrl || undefined}
            controls
            playsInline
            preload="metadata"
            crossOrigin="anonymous"
            aria-label={`Video ${index + 1}`}
            className="absolute inset-0 size-full object-contain"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- just-uploaded file preview
          <img src={item.url} alt="" className="absolute inset-0 size-full object-cover" />
        )}
        {index === 0 && (
          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 type-label-md text-white">
            <Star aria-hidden className="size-3" /> Cover
          </span>
        )}
      </div>

      <div className="flex items-center justify-between gap-2">
        <span className="type-label-lg text-on-surface">
          {isVideo ? "Video" : "Image"} {index + 1}
        </span>
        <div className="flex gap-1">
          <IconButton
            label="Move earlier"
            size="sm"
            disabled={index === 0}
            onClick={() => onMove(-1)}
          >
            <ArrowLeft aria-hidden className="size-4" />
          </IconButton>
          <IconButton
            label="Move later"
            size="sm"
            disabled={index === count - 1}
            onClick={() => onMove(1)}
          >
            <ArrowRight aria-hidden className="size-4" />
          </IconButton>
          <IconButton
            label={`Remove ${isVideo ? "video" : "image"} ${index + 1}`}
            size="sm"
            onClick={onRemove}
          >
            <Trash2 aria-hidden className="size-4" />
          </IconButton>
        </div>
      </div>

      {isVideo ? (
        <div className="flex flex-col gap-2 rounded-base bg-surface-container-low p-3">
          <div className="flex items-center gap-3">
            <div className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-sm bg-deep-navy">
              {item.posterUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- uploaded thumbnail preview
                <img
                  src={item.posterUrl}
                  alt=""
                  className="absolute inset-0 size-full object-cover"
                />
              ) : (
                <Film aria-hidden className="absolute inset-0 m-auto size-5 text-white/70" />
              )}
            </div>
            <div className="min-w-0">
              <p className="type-label-lg text-on-surface">Thumbnail</p>
              <p className="type-body-sm text-on-surface-variant">
                Shown before the video plays. Pause on a good moment, or upload an image.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              loading={busy === "frame"}
              disabled={busy !== null}
              leadingIcon={<Camera aria-hidden className="size-4" />}
              onClick={() => setPoster("frame")}
            >
              Use current frame
            </Button>
            <input
              ref={posterInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void setPoster("file", f);
                e.target.value = "";
              }}
            />
            <Button
              variant="secondary"
              size="sm"
              loading={busy === "file"}
              disabled={busy !== null}
              leadingIcon={<Upload aria-hidden className="size-4" />}
              onClick={() => posterInput.current?.click()}
            >
              Upload thumbnail
            </Button>
          </div>
          {posterError && <p className="type-body-sm text-error">{posterError}</p>}
        </div>
      ) : (
        <TextField
          label="Description for screen readers"
          optional
          value={item.alt}
          onChange={(e) => onChange({ alt: e.target.value })}
          maxLength={160}
          placeholder="e.g. Before/after colour grade of a tech review"
        />
      )}
      {error && <p className="type-body-sm text-error">{error}</p>}
    </li>
  );
}
