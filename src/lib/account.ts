import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { isCountryCode } from "@/lib/countries";
import { db } from "@/lib/db";
import { deleteObject, putObject, storageDriver } from "@/lib/storage";

/* -------------------------------------------------------------- Profile */

/** Channel niches offered on the profile (free text is not accepted, so reports stay clean). */
export const NICHES = [
  "Tech & AI",
  "Hardware & Gadgets",
  "Finance & Investing",
  "Business & Marketing",
  "SaaS & Creator Business",
  "Documentary & Video Essays",
  "Education & How-to",
  "Gaming",
  "Entertainment & Comedy",
  "Lifestyle & Vlogs",
  "Health & Fitness",
  "Food & Cooking",
  "Travel",
  "Beauty & Fashion",
  "Music",
  "Kids & Family",
  "Other",
] as const;

export function timeZones(): string[] {
  try {
    return Intl.supportedValuesOf("timeZone");
  } catch {
    return ["UTC"];
  }
}

/** Accepts a full URL, a bare domain path or an @handle; returns an https URL. */
function normalizeChannelUrl(raw: string) {
  const v = raw.trim();
  if (!v) return "";
  if (/^@[\w.-]{2,100}$/.test(v)) return `https://www.youtube.com/${v}`;
  const withScheme = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  try {
    const url = new URL(withScheme);
    if (!url.hostname.includes(".")) return null;
    url.protocol = "https:";
    return url.toString();
  } catch {
    return null;
  }
}

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} can be at most ${max} characters.`)
    .transform((v) => v || null);

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter your name.")
    .max(80, "Your name can be at most 80 characters."),
  channelName: optionalText(100, "Channel name"),
  channelUrl: z
    .string()
    .max(300, "That link is too long.")
    .transform((v, ctx) => {
      const url = normalizeChannelUrl(v);
      if (url === null) {
        ctx.addIssue({
          code: "custom",
          message: "Enter a valid link, e.g. youtube.com/@yourchannel.",
        });
        return z.NEVER;
      }
      return url || null;
    }),
  niche: z
    .string()
    .refine((v) => !v || (NICHES as readonly string[]).includes(v), "Pick a niche from the list.")
    .transform((v) => v || null),
  timeZone: z
    .string()
    .refine((v) => !v || timeZones().includes(v), "Pick a time zone from the list.")
    .transform((v) => v || null),
  businessName: optionalText(120, "Business name"),
  country: z
    .string()
    .refine((v) => !v || isCountryCode(v), "Pick a country from the list.")
    .transform((v) => v || null),
  styleNotes: optionalText(1000, "Style notes"),
});

export type ProfileInput = z.input<typeof profileSchema>;
export type FieldErrors = Partial<Record<string, string>>;

export function fieldErrors(issues: { path: PropertyKey[]; message: string }[]): FieldErrors {
  const out: FieldErrors = {};
  for (const i of issues) {
    const key = String(i.path[0] ?? "form");
    out[key] ??= i.message;
  }
  return out;
}

/* --------------------------------------------------------------- Avatar */

export const AVATAR_MAX_BYTES = 512 * 1024;

export class AvatarError extends Error {}

/** Detect the image type from its first bytes (the browser's claim isn't trusted). */
function imageType(b: Uint8Array): { type: string; ext: string } | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { type: "image/jpeg", ext: "jpg" };
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
    return { type: "image/png", ext: "png" };
  }
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { type: "image/webp", ext: "webp" };
  return null;
}

export function avatarType(key: string) {
  if (key.endsWith(".png")) return "image/png";
  if (key.endsWith(".jpg")) return "image/jpeg";
  return "image/webp";
}

/** Store a new profile photo and point the user's image at it. Returns the new image URL. */
export async function saveAvatar(userId: string, bytes: Uint8Array) {
  if (storageDriver() === "disabled") throw new AvatarError("Photo uploads aren't set up yet.");
  if (bytes.byteLength === 0) throw new AvatarError("That file is empty.");
  if (bytes.byteLength > AVATAR_MAX_BYTES) throw new AvatarError("That photo is too large.");
  const kind = imageType(bytes);
  if (!kind) throw new AvatarError("Use a JPG, PNG or WebP image.");

  const version = randomUUID().slice(0, 8);
  const key = `avatars/${userId}/${version}.${kind.ext}`;
  await putObject(key, bytes, kind.type);

  const before = await db.user.findUnique({ where: { id: userId }, select: { avatarKey: true } });
  const image = `/api/avatars/${userId}?v=${version}`;
  await db.user.update({ where: { id: userId }, data: { avatarKey: key, image } });
  if (before?.avatarKey) await deleteObject(before.avatarKey);
  return image;
}

export async function removeAvatar(userId: string) {
  const before = await db.user.findUnique({ where: { id: userId }, select: { avatarKey: true } });
  await db.user.update({ where: { id: userId }, data: { avatarKey: null, image: null } });
  if (before?.avatarKey) await deleteObject(before.avatarKey);
}

/* ------------------------------------------------------------- Security */

export type SessionView = {
  id: string;
  current: boolean;
  device: string;
  ipAddress: string | null;
  createdAt: string;
  lastActiveAt: string;
};

/** "Edge on Windows", "Safari on iPhone"… from a user-agent string. */
export function describeDevice(ua: string | null) {
  if (!ua) return "Unknown device";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\//.test(ua)
      ? "Opera"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Chrome\//.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : null;
  const os = /iPhone/.test(ua)
    ? "iPhone"
    : /iPad/.test(ua)
      ? "iPad"
      : /Android/.test(ua)
        ? "Android"
        : /Windows/.test(ua)
          ? "Windows"
          : /Mac OS X|Macintosh/.test(ua)
            ? "Mac"
            : /Linux/.test(ua)
              ? "Linux"
              : null;
  if (browser && os) return `${browser} on ${os}`;
  return browser ?? os ?? "Unknown device";
}

/** Hide addresses that say nothing useful (local, loopback, unspecified). */
function displayIp(ip: string | null) {
  if (!ip) return null;
  const v = ip.replace(/^::ffff:/, "");
  if (/^[0:]+1?$/.test(v) || v === "127.0.0.1" || v.startsWith("127.")) return null;
  return v;
}

export async function activeSessions(userId: string, currentId: string): Promise<SessionView[]> {
  const rows = await db.session.findMany({
    where: { userId, expiresAt: { gt: new Date() } },
    orderBy: { updatedAt: "desc" },
    select: { id: true, userAgent: true, ipAddress: true, createdAt: true, updatedAt: true },
  });
  return rows
    .map((s) => ({
      id: s.id,
      current: s.id === currentId,
      device: describeDevice(s.userAgent),
      ipAddress: displayIp(s.ipAddress),
      createdAt: s.createdAt.toISOString(),
      lastActiveAt: s.updatedAt.toISOString(),
    }))
    .sort((a, b) => Number(b.current) - Number(a.current));
}

/** How the user can sign in: "credential" (email + password) and/or social providers. */
export async function signInMethods(userId: string) {
  const accounts = await db.account.findMany({
    where: { userId },
    select: { providerId: true, createdAt: true },
  });
  return {
    hasPassword: accounts.some((a) => a.providerId === "credential"),
    providers: accounts.map((a) => ({
      id: a.providerId,
      label: a.providerId === "credential" ? "Email & password" : providerLabel(a.providerId),
      since: a.createdAt.toISOString(),
    })),
  };
}

function providerLabel(id: string) {
  return id === "google" ? "Google" : id.charAt(0).toUpperCase() + id.slice(1);
}
