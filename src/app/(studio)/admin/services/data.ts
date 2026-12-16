import "server-only";
import { db } from "@/lib/db";
import { fromCents, TIERS, type ServiceInput, type Tier } from "@/lib/service-schema";

const emptyPackage = (tier: Tier): ServiceInput["packages"][number] => ({
  tier,
  title: "",
  description: "",
  price: "",
  deliveryValue: 3,
  deliveryUnit: "DAYS",
  revisionLimit: 2,
});

export function blankService(): ServiceInput {
  return {
    status: "DRAFT",
    title: "",
    slug: "",
    category: "PRODUCTION",
    subcategory: "",
    tags: [],
    billing: "ONE_TIME",
    multiTier: false,
    packages: TIERS.map(emptyPackage),
    features: [],
    tagline: "",
    summary: "",
    description: "",
    faqs: [],
    seoTitle: "",
    seoDescription: "",
    requirements: [],
    coverImageUrl: "",
    coverImageAlt: "",
    media: [],
  };
}

/** Load a service in the wizard's shape, or null if it doesn't exist. */
export async function loadServiceForEditor(id: string) {
  const s = await db.service.findUnique({
    where: { id },
    include: {
      packages: true,
      faqs: { orderBy: { sortOrder: "asc" } },
      features: { orderBy: { sortOrder: "asc" } },
      requirements: { orderBy: { sortOrder: "asc" } },
      media: { orderBy: { sortOrder: "asc" } },
    },
  });
  if (!s) return null;

  const active = (t: Tier) => s.packages.find((p) => p.tier === t && p.isActive);

  // Services saved before the comparison table existed: build rows from deliverables.
  const features =
    s.features.length > 0
      ? s.features.map((f) => ({ label: f.label, tiers: f.tiers }))
      : [...new Set(s.packages.filter((p) => p.isActive).flatMap((p) => p.deliverables))].map(
          (label) => ({
            label,
            tiers: TIERS.filter((t) => active(t)?.deliverables.includes(label)),
          }),
        );

  const input: ServiceInput = {
    id: s.id,
    status: s.status,
    title: s.title,
    slug: s.slug,
    category: s.category,
    subcategory: s.subcategory ?? "",
    tags: s.tags,
    billing: s.billing,
    multiTier: Boolean(active("STANDARD") || active("PREMIUM")),
    packages: TIERS.map((tier) => {
      const p = s.packages.find((x) => x.tier === tier);
      if (!p) return emptyPackage(tier);
      return {
        tier,
        title: p.title,
        description: p.description,
        price: fromCents(p.priceCents),
        deliveryValue: p.deliveryValue,
        deliveryUnit: p.deliveryUnit,
        revisionLimit: p.revisionLimit,
      };
    }),
    features,
    tagline: s.tagline,
    summary: s.summary,
    description: s.description,
    faqs: s.faqs.map((f) => ({ question: f.question, answer: f.answer })),
    seoTitle: s.seoTitle ?? "",
    seoDescription: s.seoDescription ?? "",
    requirements: s.requirements.map((r) => ({
      question: r.question,
      type: r.type,
      options: r.options,
      required: r.required,
    })),
    coverImageUrl: s.coverImageUrl ?? "",
    coverImageAlt: s.coverImageAlt ?? "",
    media: s.media.map((m) => ({ kind: m.kind, url: m.url, alt: m.alt })),
  };

  const live = s.status === "ACTIVE" && s.packages.some((p) => p.isActive);
  return { input, publicUrl: live ? `/services/${s.slug}` : null, updatedAt: s.updatedAt };
}
