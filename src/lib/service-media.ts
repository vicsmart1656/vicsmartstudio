import "server-only";
import { randomUUID } from "node:crypto";
import { deleteObject, maxUploadBytes, mediaUploadTarget, storageDriver } from "@/lib/storage";

/*
 * Service gallery files (images, one video, video thumbnails). Unlike client
 * files these are public: anyone viewing a service page can load them.
 * Stored under services/<uuid>.<ext> and served from /api/media/services/….
 */

export type MediaPurpose = "IMAGE" | "VIDEO" | "POSTER";

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const VIDEO_TYPES: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};
export const CONTENT_TYPES: Record<string, string> = Object.fromEntries(
  Object.entries({ ...IMAGE_TYPES, ...VIDEO_TYPES }).map(([type, ext]) => [ext, type]),
);

const IMAGE_MAX = 10 * 1024 * 1024;
const KEY = /^services\/[0-9a-f-]{36}\.(jpg|png|webp|mp4|webm|mov)$/;

export class MediaError extends Error {}

export const isMediaKey = (key: string) => KEY.test(key);
export const mediaPath = (key: string) => `/api/media/${key}`;
export const keyFromUrl = (url: string) => {
  const key = url.startsWith("/api/media/") ? url.slice("/api/media/".length) : "";
  return isMediaKey(key) ? key : null;
};

export async function startMediaUpload(input: {
  purpose: MediaPurpose;
  type: string;
  size: number;
}) {
  if (storageDriver() === "disabled") throw new MediaError("File uploads aren't switched on yet.");
  const video = input.purpose === "VIDEO";
  const ext = (video ? VIDEO_TYPES : IMAGE_TYPES)[input.type];
  if (!ext) {
    throw new MediaError(
      video ? "Use an MP4, WebM or MOV video." : "Use a JPG, PNG or WebP image.",
    );
  }
  const max = video ? maxUploadBytes() : IMAGE_MAX;
  if (!Number.isSafeInteger(input.size) || input.size <= 0)
    throw new MediaError("That file is empty.");
  if (input.size > max) {
    throw new MediaError(`That file is too large (max ${Math.round(max / 1024 / 1024)} MB).`);
  }
  const key = `services/${randomUUID()}.${ext}`;
  const target = await mediaUploadTarget(key, input.type, input.size);
  return { ...target, mediaUrl: mediaPath(key) };
}

/** Delete stored files no longer used by any gallery item (after a save). */
export async function deleteUnusedMedia(before: string[], after: string[]) {
  const keep = new Set(after);
  await Promise.all(
    before
      .filter((u) => !keep.has(u))
      .map(keyFromUrl)
      .filter((k): k is string => k !== null)
      .map(deleteObject),
  );
}
