"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { audit } from "@/lib/auth";
import { db } from "@/lib/db";
import { flattenIssues, serviceSchema, toCents, type FieldErrors } from "@/lib/service-schema";
import { SERVICES_TAG } from "@/lib/services";
import { requireAdmin } from "@/lib/session";

export type SaveState =
  | { status: "idle" }
  | { status: "error"; message: string; errors: FieldErrors }
  | { status: "saved"; savedAt: string };

/**
 * Create or update a service with its packages and FAQs.
 * The editor posts the whole form as JSON in a single `payload` field.
 */
export async function saveService(_prev: SaveState, formData: FormData): Promise<SaveState> {
  const { user } = await requireAdmin();

  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {
    return {
      status: "error",
      message: "The form couldn't be read. Reload and try again.",
      errors: {},
    };
  }

  const parsed = serviceSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      status: "error",
      message: "Some fields need attention.",
      errors: flattenIssues(parsed.error.issues),
    };
  }
  const s = parsed.data;

  const clash = await db.service.findFirst({
    where: { slug: s.slug, ...(s.id ? { NOT: { id: s.id } } : {}) },
    select: { id: true },
  });
  if (clash) {
    return {
      status: "error",
      message: "Some fields need attention.",
      errors: { slug: "Another service already uses this URL." },
    };
  }

  const serviceData = {
    title: s.title,
    slug: s.slug,
    category: s.category,
    billing: s.billing,
    status: s.status,
    tagline: s.tagline,
    summary: s.summary,
    description: s.description,
    coverImageUrl: s.coverImageUrl || null,
    coverImageAlt: s.coverImageAlt || null,
    seoTitle: s.seoTitle || null,
    seoDescription: s.seoDescription || null,
  };

  let id: string;
  try {
    id = await db.$transaction(async (tx) => {
      const service = s.id
        ? await tx.service.update({ where: { id: s.id }, data: serviceData, select: { id: true } })
        : await tx.service.create({
            data: {
              ...serviceData,
              sortOrder: (await tx.service.count()) + 1,
            },
            select: { id: true },
          });

      for (const p of s.packages) {
        const key = { serviceId_tier: { serviceId: service.id, tier: p.tier } };
        if (p.enabled) {
          const data = {
            title: p.title,
            description: p.description,
            priceCents: toCents(p.price),
            currency: "USD",
            deliveryValue: p.deliveryValue,
            deliveryUnit: p.deliveryUnit,
            revisionLimit: p.revisionLimit,
            deliverables: p.deliverables,
            requirements: p.requirements,
            isActive: true,
          };
          await tx.servicePackage.upsert({
            where: key,
            update: data,
            create: { serviceId: service.id, tier: p.tier, ...data },
          });
        } else {
          // Never delete: past orders keep pointing at the package they bought.
          await tx.servicePackage.updateMany({
            where: { serviceId: service.id, tier: p.tier },
            data: { isActive: false },
          });
        }
      }

      await tx.serviceFaq.deleteMany({ where: { serviceId: service.id } });
      if (s.faqs.length) {
        await tx.serviceFaq.createMany({
          data: s.faqs.map((f, i) => ({ serviceId: service.id, ...f, sortOrder: i })),
        });
      }
      return service.id;
    });
  } catch (err) {
    console.error("[saveService]", err);
    return { status: "error", message: "Saving failed. Please try again.", errors: {} };
  }

  await audit(user.id, s.id ? "service.updated" : "service.created", "Service", id, {
    slug: s.slug,
    status: s.status,
    packages: s.packages.filter((p) => p.enabled).length,
  });
  updateTag(SERVICES_TAG);

  if (!s.id) redirect(`/admin/services/${id}?created=1`);
  return { status: "saved", savedAt: new Date().toISOString() };
}
