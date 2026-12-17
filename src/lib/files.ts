import "server-only";
import { db } from "@/lib/db";
import { maxUploadBytes, objectKey, storageDriver, storedSize, uploadTarget } from "@/lib/storage";
import type { FileKind } from "@/generated/prisma/client";

export const MAX_FILES_PER_SEND = 10;

/** What the UI needs to show a file chip or download link. */
export type FileView = { id: string; name: string; sizeBytes: number; contentType: string };

export const toFileView = (f: {
  id: string;
  name: string;
  sizeBytes: bigint;
  contentType: string;
}): FileView => ({
  id: f.id,
  name: f.name,
  sizeBytes: Number(f.sizeBytes),
  contentType: f.contentType,
});

export class FileError extends Error {}

/** Reserve a file and return where the browser should PUT the bytes. */
export async function createUpload(input: {
  uploaderId: string;
  ownerClientId: string;
  kind: FileKind;
  orderId?: string;
  name: string;
  size: number;
  contentType: string;
}) {
  if (storageDriver() === "disabled") throw new FileError("File uploads aren't switched on yet.");
  const name = input.name.trim().slice(0, 200) || "file";
  if (!Number.isSafeInteger(input.size) || input.size <= 0)
    throw new FileError("That file is empty.");
  if (input.size > maxUploadBytes()) {
    throw new FileError(`Files can be up to ${Math.round(maxUploadBytes() / 1024 / 1024)} MB.`);
  }
  const contentType = /^[\w.+-]+\/[\w.+-]+$/.test(input.contentType)
    ? input.contentType
    : "application/octet-stream";

  const file = await db.fileAsset.create({
    data: {
      key: `pending/${crypto.randomUUID()}`,
      name,
      contentType,
      sizeBytes: BigInt(input.size),
      kind: input.kind,
      ownerClientId: input.ownerClientId,
      uploaderId: input.uploaderId,
      orderId: input.orderId,
    },
  });
  const key = objectKey(input.ownerClientId, file.id, name);
  await db.fileAsset.update({ where: { id: file.id }, data: { key } });
  const target = await uploadTarget({ fileId: file.id, key, contentType, size: input.size });
  return { fileId: file.id, ...target };
}

/** Confirm the bytes arrived (and match the declared size). */
export async function completeUpload(fileId: string, uploaderId: string) {
  const file = await db.fileAsset.findFirst({ where: { id: fileId, uploaderId } });
  if (!file) throw new FileError("Upload not found.");
  if (file.status === "READY") return toFileView(file);
  const size = await storedSize(file.key);
  if (size === null || BigInt(size) !== file.sizeBytes) {
    throw new FileError("The upload didn't finish. Please try again.");
  }
  const ready = await db.fileAsset.update({ where: { id: file.id }, data: { status: "READY" } });
  return toFileView(ready);
}

/**
 * Files someone may attach right now: ready, uploaded by them, in the right
 * client's space, of the right kind, and not already used elsewhere.
 */
export async function attachable(
  ids: unknown,
  rule: { uploaderId: string; ownerClientId: string; kind: FileKind; orderId?: string },
) {
  const list = Array.isArray(ids)
    ? [...new Set(ids.filter((x): x is string => typeof x === "string"))]
    : [];
  if (list.length === 0) return [];
  if (list.length > MAX_FILES_PER_SEND)
    throw new FileError(`Attach up to ${MAX_FILES_PER_SEND} files at a time.`);
  const files = await db.fileAsset.findMany({
    where: {
      id: { in: list },
      status: "READY",
      uploaderId: rule.uploaderId,
      ownerClientId: rule.ownerClientId,
      kind: rule.kind,
      messageId: null,
      orderEventId: null,
      ...(rule.orderId && { orderId: rule.orderId }),
    },
    select: { id: true },
  });
  if (files.length !== list.length)
    throw new FileError("Some files are missing. Remove them and try again.");
  return files.map((f) => f.id);
}

/** Admins see every file; a client sees only files in their own space. */
export function canAccess(
  file: { ownerClientId: string },
  user: { id: string; role?: string | null },
) {
  return user.role === "ADMIN" || file.ownerClientId === user.id;
}

/** Types that are safe to display in the browser; everything else downloads. */
export const INLINE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "image/avif",
  "video/mp4",
  "video/webm",
  "audio/mpeg",
  "application/pdf",
]);
