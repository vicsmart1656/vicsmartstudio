import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

/**
 * File storage with two drivers:
 *  - "s3":    any S3-compatible bucket (Supabase Storage, Cloudflare R2, AWS S3).
 *             The browser uploads straight to the bucket with a presigned PUT,
 *             and downloads through short-lived presigned GETs.
 *  - "local": development only. Files go to ./.uploads through /api/files,
 *             guarded by a signed, expiring token.
 * Production without S3 settings has no storage: uploads are refused.
 */
export type StorageDriver = "s3" | "local" | "disabled";

const LOCAL_ROOT = path.join(process.cwd(), ".uploads");
const UPLOAD_TTL = 60 * 60; // seconds an upload URL stays valid
const DOWNLOAD_TTL = 5 * 60;

export function storageDriver(): StorageDriver {
  const e = process.env;
  if (e.S3_BUCKET && e.S3_ENDPOINT && e.S3_ACCESS_KEY_ID && e.S3_SECRET_ACCESS_KEY) return "s3";
  return e.NODE_ENV === "development" ? "local" : "disabled";
}

/** Largest single upload, in bytes (S3 single PUT allows up to 5 GB). */
export function maxUploadBytes() {
  const mb = Number(process.env.UPLOAD_MAX_MB) || 2048;
  return Math.min(mb, 5000) * 1024 * 1024;
}

let s3Client: S3Client | null = null;
function s3() {
  s3Client ??= new S3Client({
    endpoint: process.env.S3_ENDPOINT,
    region: process.env.S3_REGION || "auto",
    // Supabase and R2 use path-style URLs (endpoint/bucket/key).
    forcePathStyle: true,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID!,
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
    },
  });
  return s3Client;
}
const bucket = () => process.env.S3_BUCKET!;

/* ---------------------------------------------------------- Upload URLs */

export async function uploadTarget(input: {
  fileId: string;
  key: string;
  contentType: string;
  size: number;
}): Promise<{ url: string; headers: Record<string, string> }> {
  if (storageDriver() === "s3") {
    const url = await getSignedUrl(
      s3(),
      new PutObjectCommand({
        Bucket: bucket(),
        Key: input.key,
        ContentType: input.contentType,
        ContentLength: input.size,
      }),
      { expiresIn: UPLOAD_TTL },
    );
    return { url, headers: { "Content-Type": input.contentType } };
  }
  const exp = Math.floor(Date.now() / 1000) + UPLOAD_TTL;
  return {
    url: `/api/files/${input.fileId}/upload?exp=${exp}&sig=${sign(`${input.fileId}.${exp}`)}`,
    headers: { "Content-Type": input.contentType },
  };
}

/** Size of the stored object, or null if it isn't there. */
export async function storedSize(key: string): Promise<number | null> {
  try {
    if (storageDriver() === "s3") {
      const head = await s3().send(new HeadObjectCommand({ Bucket: bucket(), Key: key }));
      return head.ContentLength ?? null;
    }
    return (await stat(localPath(key))).size;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------ Downloads */

/** S3: a short-lived download URL. Local: null (the route streams the file). */
export async function downloadUrl(key: string, name: string, inline: boolean) {
  if (storageDriver() !== "s3") return null;
  const disposition = `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(name)}`;
  return getSignedUrl(
    s3(),
    new GetObjectCommand({ Bucket: bucket(), Key: key, ResponseContentDisposition: disposition }),
    { expiresIn: DOWNLOAD_TTL },
  );
}

/* ------------------------------------------- Public media (service gallery) */

/** Where the browser PUTs a service image/video. Same idea as uploadTarget, keyed by object key. */
export async function mediaUploadTarget(key: string, contentType: string, size: number) {
  if (storageDriver() === "s3") {
    const url = await getSignedUrl(
      s3(),
      new PutObjectCommand({
        Bucket: bucket(),
        Key: key,
        ContentType: contentType,
        ContentLength: size,
      }),
      { expiresIn: UPLOAD_TTL },
    );
    return { url, headers: { "Content-Type": contentType } };
  }
  const exp = Math.floor(Date.now() / 1000) + UPLOAD_TTL;
  const q = new URLSearchParams({ key, size: String(size), exp: String(exp) });
  q.set("sig", sign(`media:${key}.${size}.${exp}`));
  return { url: `/api/media-upload?${q}`, headers: { "Content-Type": contentType } };
}

export function validMediaToken(url: URL) {
  const key = url.searchParams.get("key") ?? "";
  const size = url.searchParams.get("size") ?? "";
  const exp = url.searchParams.get("exp");
  const sig = url.searchParams.get("sig");
  if (!exp || !sig || Number(exp) * 1000 < Date.now()) return null;
  const a = Buffer.from(sign(`media:${key}.${size}.${exp}`));
  const b = Buffer.from(sig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return { key, size: Number(size) };
}

/** S3: a short-lived inline URL (supports range requests for video seeking). */
export async function mediaUrl(key: string) {
  if (storageDriver() !== "s3") return null;
  return getSignedUrl(s3(), new GetObjectCommand({ Bucket: bucket(), Key: key }), {
    expiresIn: 60 * 60,
  });
}

/** Local disk: stream bytes [start, end] of a file. */
export function readLocalRange(key: string, start: number, end: number) {
  return Readable.toWeb(
    createReadStream(localPath(key), { start, end }),
  ) as ReadableStream<Uint8Array>;
}

/* ------------------------------------------- Small objects (server-side) */

/** Store a small object the server already holds in memory (e.g. a profile photo). */
export async function putObject(key: string, bytes: Uint8Array, contentType: string) {
  const driver = storageDriver();
  if (driver === "s3") {
    await s3().send(
      new PutObjectCommand({ Bucket: bucket(), Key: key, Body: bytes, ContentType: contentType }),
    );
  } else if (driver === "local") {
    const target = localPath(key);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, bytes);
  } else {
    throw new Error("STORAGE_DISABLED");
  }
}

/** Read a small object into memory, or null if it isn't there. */
export async function getObject(key: string): Promise<Uint8Array | null> {
  try {
    if (storageDriver() === "s3") {
      const res = await s3().send(new GetObjectCommand({ Bucket: bucket(), Key: key }));
      return res.Body ? await res.Body.transformToByteArray() : null;
    }
    return new Uint8Array(await readFile(localPath(key)));
  } catch {
    return null;
  }
}

/** Delete an object; missing objects are ignored. */
export async function deleteObject(key: string) {
  try {
    if (storageDriver() === "s3") {
      await s3().send(new DeleteObjectCommand({ Bucket: bucket(), Key: key }));
    } else {
      await rm(localPath(key), { force: true });
    }
  } catch (err) {
    console.error("[storage] delete failed", key, err);
  }
}

/* ------------------------------------------------------------ Local disk */

function localPath(key: string) {
  const full = path.resolve(LOCAL_ROOT, key);
  if (!full.startsWith(LOCAL_ROOT + path.sep)) throw new Error("Bad key");
  return full;
}

/** Write a request body to disk, refusing anything over `limit` bytes. */
export async function writeLocal(key: string, body: ReadableStream<Uint8Array>, limit: number) {
  const target = localPath(key);
  await mkdir(path.dirname(target), { recursive: true });
  let seen = 0;
  const counter = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      seen += chunk.byteLength;
      if (seen > limit) controller.error(new Error("TOO_LARGE"));
      else controller.enqueue(chunk);
    },
  });
  try {
    await pipeline(
      Readable.fromWeb(body.pipeThrough(counter) as import("node:stream/web").ReadableStream),
      createWriteStream(target),
    );
  } catch (err) {
    await rm(target, { force: true });
    throw err;
  }
  return seen;
}

export function readLocal(key: string) {
  return Readable.toWeb(createReadStream(localPath(key))) as ReadableStream<Uint8Array>;
}

/* --------------------------------------------------------------- Tokens */

function sign(value: string) {
  return createHmac("sha256", process.env.BETTER_AUTH_SECRET ?? "dev")
    .update(`upload:${value}`)
    .digest("base64url");
}

export function validUploadToken(fileId: string, exp: string | null, sig: string | null) {
  if (!exp || !sig || Number(exp) * 1000 < Date.now()) return false;
  const a = Buffer.from(sign(`${fileId}.${exp}`));
  const b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Safe object key: clients/<clientId>/<fileId>/<cleaned-name>. */
export function objectKey(clientId: string, fileId: string, name: string) {
  const clean =
    name
      .normalize("NFKD")
      .replace(/[^\w.\- ]+/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .slice(-120) || "file";
  return `clients/${clientId}/${fileId}/${clean}`;
}
