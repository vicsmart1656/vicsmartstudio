import "server-only";
import { db } from "@/lib/db";
import { fromCents, TIERS, type ServiceInput } from "@/lib/service-schema";

const emptyPackage = (tier: (typeof TIERS)[number]): ServiceInput["packages"][number] => ({
  tier,
  enabled: false,
  title: "",
  description: "",
  price: "",
  deliveryValue: 3,
  deliveryUnit: "DAYS",
  revisionLimit: 2,
  deliverables: [],
  requirements: [],
});

export function blankService(): ServiceInput {
  return {
    title: "",
    slug: "",
    category: "PRODUCTION",
    billing: "ONE_TIME",
    status: "DRAFT",
    tagline: "",
    summary: "",
    description: "",
    coverImageUrl: "",
    coverImageAlt: "",
    seoTitle: "",
    seoDescription: "",
    packages: TIERS.map((t) => ({
      ...emptyPackage(t),
      enabled: t === "BASIC",
      title: t === "BASIC" ? "Basic" : "",
    })),
    faqs: [],
  };
}

/** Load a service in the editor's shape, or null if it doesn't exist. */
export async function loadServiceForEditor(id: string) {
  const s = await db.service.findUnique({
    where: { id },
    include: { packages: true, faqs: { orderBy: { sortOrder: "asc" } } },
  });
  if (!s) return null;

  const input: ServiceInput = {
    id: s.id,
    title: s.title,
    slug: s.slug,
    category: s.category,
    billing: s.billing,
    status: s.status,
    tagline: s.tagline,
    summary: s.summary,
    description: s.description,
    coverImageUrl: s.coverImageUrl ?? "",
    coverImageAlt: s.coverImageAlt ?? "",
    seoTitle: s.seoTitle ?? "",
    seoDescription: s.seoDescription ?? "",
    packages: TIERS.map((tier) => {
      const p = s.packages.find((x) => x.tier === tier);
      if (!p) return emptyPackage(tier);
      return {
        tier,
        enabled: p.isActive,
        title: p.title,
        description: p.description,
        price: fromCents(p.priceCents),
        deliveryValue: p.deliveryValue,
        deliveryUnit: p.deliveryUnit,
        revisionLimit: p.revisionLimit,
        deliverables: p.deliverables,
        requirements: p.requirements,
      };
    }),
    faqs: s.faqs.map((f) => ({ question: f.question, answer: f.answer })),
  };

  const live = s.status === "ACTIVE" && s.packages.some((p) => p.isActive);
  return { input, publicUrl: live ? `/services/${s.slug}` : null, updatedAt: s.updatedAt };
}
