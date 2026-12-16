import { z } from "zod";

/*
 * Shape and rules of the admin service wizard (gig-creation style).
 * Shared by the client wizard (types, step checks) and the server action
 * (authoritative validation). Money is typed in whole currency units and
 * stored as integer cents (PRD §12).
 *
 * Two levels of validation:
 *  - `serviceSchema`: formats and lengths. Anything blank is allowed, so a
 *    draft can be saved at any step.
 *  - `stepIssues()`: what each step needs before moving on / publishing.
 */

export const TIERS = ["BASIC", "STANDARD", "PREMIUM"] as const;
export const STATUSES = ["DRAFT", "ACTIVE", "PAUSED", "ARCHIVED"] as const;
export const CATEGORIES = ["PRODUCTION", "GROWTH_SEO", "MANAGEMENT"] as const;
export const DELIVERY_UNITS = ["HOURS", "DAYS", "MONTHS"] as const;
export const BILLING = ["ONE_TIME", "MONTHLY"] as const;
export const REQUIREMENT_TYPES = ["TEXT", "MULTIPLE_CHOICE"] as const;
export const MEDIA_KINDS = ["IMAGE", "VIDEO"] as const;

export type Tier = (typeof TIERS)[number];

export const SUBCATEGORIES: Record<(typeof CATEGORIES)[number], string[]> = {
  PRODUCTION: [
    "Video Editing",
    "Thumbnail Design",
    "Scriptwriting",
    "Shorts Editing",
    "Motion Graphics",
  ],
  GROWTH_SEO: [
    "YouTube SEO",
    "Channel Setup",
    "Monetization Strategy",
    "Promotion",
    "Analytics Audit",
  ],
  MANAGEMENT: ["Channel Management", "Content Calendar", "Upload & Publishing"],
};

export const LIMITS = {
  tags: 5,
  tagLength: 30,
  features: 12,
  faqs: 20,
  requirements: 10,
  options: 8,
  gallery: 4,
} as const;

export const STEPS = [
  { key: "overview", label: "Overview" },
  { key: "pricing", label: "Pricing" },
  { key: "description", label: "Description & FAQ" },
  { key: "requirements", label: "Requirements" },
  { key: "gallery", label: "Gallery" },
  { key: "publish", label: "Publish" },
] as const;
export type StepKey = (typeof STEPS)[number]["key"];

const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters.`);
const PRICE = /^\d{1,6}(\.\d{1,2})?$/;
const isLink = (v: string) => v === "" || v.startsWith("/") || /^https:\/\//.test(v);

const packageSchema = z.object({
  tier: z.enum(TIERS),
  title: text(60),
  description: text(200),
  /** Whole currency units as typed, e.g. "240" or "99.50". */
  price: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || (PRICE.test(v) && Number(v) > 0),
      "Enter a price like 240 or 99.50.",
    ),
  deliveryValue: z.coerce
    .number<string | number>()
    .int("Whole number.")
    .min(1, "At least 1.")
    .max(365, "Too long."),
  deliveryUnit: z.enum(DELIVERY_UNITS),
  revisionLimit: z.coerce
    .number<string | number>()
    .int("Whole number.")
    .min(0, "0 or more.")
    .max(20, "At most 20."),
});

export const serviceSchema = z.object({
  id: z.string().optional(),
  status: z.enum(STATUSES),
  // 1 · Overview
  title: text(90),
  slug: text(80).refine(
    (v) => v === "" || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v),
    "Lowercase letters, numbers and single dashes only.",
  ),
  category: z.enum(CATEGORIES),
  subcategory: text(60),
  tags: z
    .array(text(LIMITS.tagLength).toLowerCase())
    .transform((a) => [...new Set(a.filter(Boolean))])
    .pipe(z.array(z.string()).max(LIMITS.tags, `Up to ${LIMITS.tags} tags.`)),
  // 2 · Pricing
  billing: z.enum(BILLING),
  /** Offer Standard and Premium alongside Basic. */
  multiTier: z.boolean(),
  packages: z.array(packageSchema).length(3),
  features: z
    .array(z.object({ label: text(80), tiers: z.array(z.enum(TIERS)) }))
    .transform((a) => a.filter((f) => f.label))
    .pipe(z.array(z.any()).max(LIMITS.features, `Up to ${LIMITS.features} rows.`)),
  // 3 · Description & FAQ
  tagline: text(120),
  summary: text(400),
  description: text(5000),
  faqs: z
    .array(z.object({ question: text(200), answer: text(1500) }))
    .transform((a) => a.filter((f) => f.question || f.answer))
    .pipe(z.array(z.any()).max(LIMITS.faqs, `Up to ${LIMITS.faqs} questions.`)),
  seoTitle: text(70),
  seoDescription: text(160),
  // 4 · Requirements
  requirements: z
    .array(
      z.object({
        question: text(200),
        type: z.enum(REQUIREMENT_TYPES),
        options: z.array(text(80)).transform((a) => a.filter(Boolean)),
        required: z.boolean(),
      }),
    )
    .transform((a) => a.filter((r) => r.question))
    .pipe(z.array(z.any()).max(LIMITS.requirements, `Up to ${LIMITS.requirements} questions.`)),
  // 5 · Gallery
  coverImageUrl: text(500).refine(isLink, "Use an https:// link or a /path on this site."),
  coverImageAlt: text(160),
  media: z
    .array(
      z.object({
        kind: z.enum(MEDIA_KINDS),
        url: text(500).refine(isLink, "Use an https:// link or a /path on this site."),
        alt: text(160),
      }),
    )
    .transform((a) => a.filter((m) => m.url))
    .pipe(z.array(z.any()).max(LIMITS.gallery, `Up to ${LIMITS.gallery} items.`)),
});

export type ServiceInput = z.input<typeof serviceSchema>;
export type ServiceData = z.output<typeof serviceSchema>;

/** `{ "packages.1.price": "Enter a price…" }`, keyed the way the wizard looks errors up. */
export type FieldErrors = Record<string, string>;

export function flattenIssues(issues: { path: PropertyKey[]; message: string }[]): FieldErrors {
  const out: FieldErrors = {};
  for (const i of issues) out[i.path.map(String).join(".")] ??= i.message;
  return out;
}

/** Tiers currently offered. */
export function enabledTiers(s: Pick<ServiceInput, "multiTier">): Tier[] {
  return s.multiTier ? [...TIERS] : ["BASIC"];
}

/**
 * What a step needs before the wizard moves on, and before publishing
 * (publishing checks every step). Works on raw input so the client can run it too.
 */
export function stepIssues(s: ServiceInput, step: StepKey): FieldErrors {
  const e: FieldErrors = {};
  const blank = (v: unknown) => String(v ?? "").trim() === "";
  if (step === "overview") {
    if (String(s.title).trim().length < 10) e.title = "Write a title of at least 10 characters.";
    if (blank(s.slug)) e.slug = "Add a page URL.";
    if (blank(s.subcategory)) e.subcategory = "Pick a subcategory.";
    if (s.tags.filter((t) => t.trim()).length === 0) e.tags = "Add at least one search tag.";
  }
  if (step === "pricing") {
    s.packages.forEach((p, i) => {
      if (!enabledTiers(s).includes(p.tier)) return;
      if (blank(p.title)) e[`packages.${i}.title`] = "Name this package.";
      if (blank(p.price)) e[`packages.${i}.price`] = "Set a price.";
    });
  }
  if (step === "description") {
    if (blank(s.tagline)) e.tagline = "Add a one-line tagline.";
    if (blank(s.summary)) e.summary = "Add a short summary.";
    s.faqs.forEach((f, i) => {
      if (blank(f.question) !== blank(f.answer)) {
        e[`faqs.${i}.${blank(f.question) ? "question" : "answer"}`] = "Fill in both, or remove it.";
      }
    });
  }
  if (step === "requirements") {
    s.requirements.forEach((r, i) => {
      if (
        !blank(r.question) &&
        r.type === "MULTIPLE_CHOICE" &&
        r.options.filter((o) => o.trim()).length < 2
      ) {
        e[`requirements.${i}.options`] = "Give at least two choices.";
      }
    });
  }
  if (step === "gallery") {
    if (!blank(s.coverImageUrl) && blank(s.coverImageAlt))
      e.coverImageAlt = "Describe the cover image.";
    s.media.forEach((m, i) => {
      if (!blank(m.url) && m.kind === "IMAGE" && blank(m.alt))
        e[`media.${i}.alt`] = "Describe this image.";
    });
  }
  return e;
}

/** Every step's issues, for publishing. */
export function publishIssues(s: ServiceInput): FieldErrors {
  return Object.assign({}, ...STEPS.map((st) => stepIssues(s, st.key)));
}

/** Which step a field key belongs to (to jump there on error). */
export function stepOf(key: string): StepKey {
  const root = key.split(".")[0];
  if (["title", "slug", "category", "subcategory", "tags"].includes(root)) return "overview";
  if (["billing", "multiTier", "packages", "features"].includes(root)) return "pricing";
  if (["tagline", "summary", "description", "faqs", "seoTitle", "seoDescription"].includes(root))
    return "description";
  if (root === "requirements") return "requirements";
  if (["coverImageUrl", "coverImageAlt", "media"].includes(root)) return "gallery";
  return "publish";
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/^i will\s+/, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

/** "240" → 24000. Only called on validated input. */
export function toCents(price: string) {
  const [whole, frac = ""] = price.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}

export function fromCents(cents: number) {
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);
}
