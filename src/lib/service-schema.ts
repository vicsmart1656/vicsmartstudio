import { z } from "zod";

/*
 * Shape of the admin service editor. Shared by the client form (types, defaults)
 * and the server action (authoritative validation). Money is entered in whole
 * currency units in the form and stored as integer cents (PRD §12).
 */

export const TIERS = ["BASIC", "STANDARD", "PREMIUM"] as const;
export const STATUSES = ["DRAFT", "ACTIVE", "PAUSED", "ARCHIVED"] as const;
export const CATEGORIES = ["PRODUCTION", "GROWTH_SEO", "MANAGEMENT"] as const;
export const DELIVERY_UNITS = ["HOURS", "DAYS", "MONTHS"] as const;
export const BILLING = ["ONE_TIME", "MONTHLY"] as const;

const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters.`);
const required = (max: number, msg = "Required.") => text(max).min(1, msg);
const lines = (maxItems: number, maxLen: number) =>
  z
    .array(text(maxLen))
    .transform((a) => a.filter(Boolean))
    .pipe(z.array(z.string()).max(maxItems, `At most ${maxItems} items.`));

export const packageSchema = z
  .object({
    tier: z.enum(TIERS),
    enabled: z.boolean(),
    title: text(60),
    description: text(400),
    /** Whole currency units as typed, e.g. "240" or "99.50". */
    price: z.string().trim(),
    deliveryValue: z.coerce
      .number<string | number>()
      .int()
      .min(1, "At least 1.")
      .max(365, "Too long."),
    deliveryUnit: z.enum(DELIVERY_UNITS),
    revisionLimit: z.coerce
      .number<string | number>()
      .int()
      .min(0, "0 or more.")
      .max(20, "At most 20."),
    deliverables: lines(15, 120),
    requirements: lines(15, 200),
  })
  .superRefine((p, ctx) => {
    if (!p.enabled) return;
    if (!p.title)
      ctx.addIssue({ code: "custom", path: ["title"], message: "Give this package a name." });
    if (!/^\d{1,6}(\.\d{1,2})?$/.test(p.price) || Number(p.price) <= 0) {
      ctx.addIssue({
        code: "custom",
        path: ["price"],
        message: "Enter a price like 240 or 99.50.",
      });
    }
  });

export const serviceSchema = z
  .object({
    id: z.string().optional(),
    title: required(90, "Give the service a title."),
    slug: required(80, "Add a URL slug.").regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Lowercase letters, numbers and single dashes only.",
    ),
    category: z.enum(CATEGORIES),
    billing: z.enum(BILLING),
    status: z.enum(STATUSES),
    tagline: required(120, "Add a one-line tagline."),
    summary: required(400, "Add a short summary."),
    description: text(5000),
    coverImageUrl: text(500).refine(
      (v) => v === "" || v.startsWith("/") || /^https:\/\//.test(v),
      "Use an https:// link or a /path on this site.",
    ),
    coverImageAlt: text(160),
    seoTitle: text(70),
    seoDescription: text(160),
    packages: z.array(packageSchema).length(3),
    faqs: z
      .array(z.object({ question: required(200), answer: required(1500) }))
      .max(20, "At most 20 questions."),
  })
  .superRefine((s, ctx) => {
    const enabled = s.packages.filter((p) => p.enabled);
    if (s.status === "ACTIVE" && enabled.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["packages"],
        message: "An active service needs at least one package.",
      });
    }
    if (s.coverImageUrl && !s.coverImageAlt) {
      ctx.addIssue({
        code: "custom",
        path: ["coverImageAlt"],
        message: "Describe the cover image.",
      });
    }
  });

export type ServiceInput = z.input<typeof serviceSchema>;
export type ServiceData = z.output<typeof serviceSchema>;

/** `{ "packages.1.price": "Enter a price…" }`, keyed the way the form looks errors up. */
export type FieldErrors = Record<string, string>;

export function flattenIssues(issues: z.core.$ZodIssue[]): FieldErrors {
  const out: FieldErrors = {};
  for (const i of issues) {
    const key = i.path.join(".");
    out[key] ??= i.message;
  }
  return out;
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** "240" → 24000. Only called on validated input. */
export function toCents(price: string) {
  const [whole, frac = ""] = price.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}

export function fromCents(cents: number) {
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);
}
