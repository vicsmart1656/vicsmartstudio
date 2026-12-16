/**
 * Seed the 8 initial services (PRD §9) from src/content/site.ts.
 * Idempotent: re-running updates copy but never deletes services or touches orders.
 *
 * Only a BASIC package at the published starting price is created. Standard/Premium
 * tiers, inclusions and requirements are owner decisions (D-04) and get added in the
 * admin service editor, not invented here.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { services } from "../src/content/site";
import { PrismaClient } from "../src/generated/prisma/client";

const categoryMap = {
  Production: "PRODUCTION",
  "Growth & SEO": "GROWTH_SEO",
  Management: "MANAGEMENT",
} as const;

function parseDelivery(label: string): { value: number; unit: "HOURS" | "DAYS" | "MONTHS" } {
  if (/month/i.test(label)) return { value: 1, unit: "MONTHS" };
  const n = Number(label.match(/\d+/)?.[0] ?? 1);
  return /hour/i.test(label) ? { value: n, unit: "HOURS" } : { value: n, unit: "DAYS" };
}

async function main() {
  const db = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
  });
  try {
    for (const [i, s] of services.entries()) {
      const data = {
        title: s.title,
        category: categoryMap[s.category],
        tagline: s.tagline,
        summary: s.summary,
        billing: s.billing === "monthly" ? ("MONTHLY" as const) : ("ONE_TIME" as const),
        coverImageUrl: s.coverImage,
        coverImageAlt: s.coverAlt,
        sortOrder: i,
        featured: true,
      };
      const service = await db.service.upsert({
        where: { slug: s.slug },
        update: data,
        create: { slug: s.slug, status: "ACTIVE", ...data },
      });

      const delivery = parseDelivery(s.deliveryLabel);
      await db.servicePackage.upsert({
        where: { serviceId_tier: { serviceId: service.id, tier: "BASIC" } },
        update: {},
        create: {
          serviceId: service.id,
          tier: "BASIC",
          title: "Basic",
          priceCents: s.startingPriceCents,
          currency: "USD",
          deliveryValue: delivery.value,
          deliveryUnit: delivery.unit,
          revisionLimit: 2,
        },
      });
    }
    console.log(`✔ Seeded ${services.length} services`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
