import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { services as serviceContent, type ServiceIcon } from "@/content/site";
import type {
  BillingType,
  DeliveryUnit,
  PackageTier,
  ServiceCategory,
} from "@/generated/prisma/client";

/** Cache tag for every public service read. Admin edits call `updateTag(SERVICES_TAG)`. */
export const SERVICES_TAG = "services";

export const categoryLabels: Record<ServiceCategory, string> = {
  PRODUCTION: "Production",
  GROWTH_SEO: "Growth & SEO",
  MANAGEMENT: "Management",
};

export const tierLabels: Record<PackageTier, string> = {
  BASIC: "Basic",
  STANDARD: "Standard",
  PREMIUM: "Premium",
};

const tierOrder: PackageTier[] = ["BASIC", "STANDARD", "PREMIUM"];

const categoryIcon: Record<ServiceCategory, ServiceIcon> = {
  PRODUCTION: "editing",
  GROWTH_SEO: "seo",
  MANAGEMENT: "management",
};

export type PublicPackage = {
  tier: PackageTier;
  title: string;
  description: string;
  priceCents: number;
  currency: string;
  deliveryValue: number;
  deliveryUnit: DeliveryUnit;
  revisionLimit: number;
  deliverables: string[];
};

export type PublicService = {
  slug: string;
  title: string;
  category: ServiceCategory;
  /** Rich text (see lib/rich-text). */
  description: string;
  billing: BillingType;
  /** First gallery item as a still image (an image, or a video's thumbnail). */
  cover: { url: string; alt: string } | null;
  icon: ServiceIcon;
  subcategory: string | null;
  tags: string[];
  /** "What's included" comparison rows, each ticked for the tiers that get it. */
  features: { label: string; tiers: PackageTier[] }[];
  media: { kind: "IMAGE" | "VIDEO"; url: string; alt: string; posterUrl: string | null }[];
  /** Active packages, Basic → Premium. Always at least one (services without one are hidden). */
  packages: PublicPackage[];
  faqs: { question: string; answer: string }[];
  /** Cheapest active package. */
  from: PublicPackage;
};

function iconFor(slug: string, category: ServiceCategory): ServiceIcon {
  return serviceContent.find((s) => s.slug === slug)?.icon ?? categoryIcon[category];
}

const select = {
  slug: true,
  title: true,
  category: true,
  description: true,
  billing: true,
  subcategory: true,
  tags: true,
  features: { orderBy: { sortOrder: "asc" }, select: { label: true, tiers: true } },
  media: {
    orderBy: { sortOrder: "asc" },
    select: { kind: true, url: true, alt: true, posterUrl: true },
  },
  packages: {
    where: { isActive: true },
    select: {
      tier: true,
      title: true,
      description: true,
      priceCents: true,
      currency: true,
      deliveryValue: true,
      deliveryUnit: true,
      revisionLimit: true,
      deliverables: true,
    },
  },
  faqs: { orderBy: { sortOrder: "asc" }, select: { question: true, answer: true } },
} as const;

type Row = Awaited<ReturnType<typeof findRows>>[number];

function findRows(where: { slug?: string }) {
  return db.service.findMany({
    where: { ...where, status: "ACTIVE" },
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    select,
  });
}

function toPublic(row: Row): PublicService | null {
  const packages = [...row.packages].sort(
    (a, b) => tierOrder.indexOf(a.tier) - tierOrder.indexOf(b.tier),
  );
  if (packages.length === 0) return null;
  const from = packages.reduce((min, p) => (p.priceCents < min.priceCents ? p : min));
  const first = row.media.find((m) => m.kind === "IMAGE" || m.posterUrl);
  const cover = first
    ? {
        url: first.kind === "IMAGE" ? first.url : first.posterUrl!,
        alt: first.alt || `${row.title} cover`,
      }
    : null;
  return {
    ...row,
    cover,
    icon: iconFor(row.slug, row.category),
    packages,
    from,
  };
}

/** Every service a visitor may order (ACTIVE with at least one active package). */
export async function getPublicServices(): Promise<PublicService[]> {
  "use cache";
  cacheTag(SERVICES_TAG);
  cacheLife("hours");
  const rows = await findRows({});
  return rows.map(toPublic).filter((s) => s !== null);
}

export async function getPublicService(slug: string): Promise<PublicService | null> {
  "use cache";
  cacheTag(SERVICES_TAG);
  cacheLife("hours");
  const [row] = await findRows({ slug });
  return row ? toPublic(row) : null;
}

/** The studio owner shown on service pages (solo studio: the first admin). */
export async function getStudioProfile() {
  "use cache";
  cacheTag(SERVICES_TAG);
  cacheLife("hours");
  const admin = await db.user.findFirst({
    where: { role: "ADMIN" },
    orderBy: { createdAt: "asc" },
    select: { name: true, image: true, country: true },
  });
  return admin ?? { name: "Victor", image: null, country: null };
}

/** "3-day delivery", "24h delivery", "Monthly". */
export function deliveryLabel(p: Pick<PublicPackage, "deliveryValue" | "deliveryUnit">) {
  if (p.deliveryUnit === "MONTHS")
    return p.deliveryValue === 1 ? "Monthly" : `${p.deliveryValue}-month term`;
  if (p.deliveryUnit === "HOURS") return `${p.deliveryValue}h delivery`;
  return `${p.deliveryValue}-day delivery`;
}

/** Label for what an order bought: a package, or "Custom offer · <title>". */
export function scopeLabel(s: {
  custom?: boolean;
  packageTier: keyof typeof tierLabels | null;
  packageTitle: string;
}) {
  if (s.custom || !s.packageTier) return `Custom offer · ${s.packageTitle}`;
  return packageLabel(s.packageTier, s.packageTitle);
}

/** "Basic" or "Basic · Starter cut": skips the title when it only repeats the tier. */
export function packageLabel(tier: keyof typeof tierLabels, title: string) {
  const t = title.trim();
  return !t || t.toLowerCase() === tierLabels[tier].toLowerCase()
    ? tierLabels[tier]
    : `${tierLabels[tier]} · ${t}`;
}
