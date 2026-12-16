"use server";

import { updateTag } from "next/cache";
import { audit } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  enabledTiers,
  flattenIssues,
  publishIssues,
  serviceSchema,
  stepIssues,
  toCents,
  type FieldErrors,
  type ServiceInput,
  type StepKey,
} from "@/lib/service-schema";
import { SERVICES_TAG } from "@/lib/services";
import { requireAdmin } from "@/lib/session";

export type SaveResult =
  | { ok: true; id: string; status: string; savedAt: string }
  | { ok: false; message: string; errors: FieldErrors };

const fail = (errors: FieldErrors, message = "Some fields need attention."): SaveResult => ({
  ok: false,
  message,
  errors,
});

/**
 * Save the wizard. `step` = the step being left via "Save & Continue" (its
 * requirements are enforced). Saving as ACTIVE (publishing, or editing a live
 * service) enforces every step, so a live service is always complete.
 */
export async function saveService(input: ServiceInput, step?: StepKey): Promise<SaveResult> {
  const { user } = await requireAdmin();

  const parsed = serviceSchema.safeParse(input);
  if (!parsed.success) return fail(flattenIssues(parsed.error.issues));
  const s = parsed.data;

  if (!s.title || !s.slug) {
    return fail({
      ...(!s.title && { title: "Give the service a title first." }),
      ...(!s.slug && { slug: "Add a page URL." }),
    });
  }
  const stepErrors = step ? stepIssues(input, step) : {};
  if (Object.keys(stepErrors).length) return fail(stepErrors);
  if (s.status === "ACTIVE") {
    const missing = publishIssues(input);
    if (Object.keys(missing).length) {
      return fail(missing, "Finish the highlighted steps before this service can be live.");
    }
  }

  const clash = await db.service.findFirst({
    where: { slug: s.slug, ...(s.id ? { NOT: { id: s.id } } : {}) },
    select: { id: true },
  });
  if (clash) return fail({ slug: "Another service already uses this URL." });

  const tiers = enabledTiers(s);
  const serviceData = {
    title: s.title,
    slug: s.slug,
    category: s.category,
    subcategory: s.subcategory || null,
    tags: s.tags,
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
            data: { ...serviceData, sortOrder: (await tx.service.count()) + 1 },
            select: { id: true },
          });
      const serviceId = service.id;

      for (const p of s.packages) {
        const key = { serviceId_tier: { serviceId, tier: p.tier } };
        if (tiers.includes(p.tier) && p.price) {
          const data = {
            title: p.title,
            description: p.description,
            priceCents: toCents(p.price),
            currency: "USD",
            deliveryValue: p.deliveryValue,
            deliveryUnit: p.deliveryUnit,
            revisionLimit: p.revisionLimit,
            // Kept in sync with the comparison table: order snapshots read this.
            deliverables: s.features.filter((f) => f.tiers.includes(p.tier)).map((f) => f.label),
            isActive: true,
          };
          await tx.servicePackage.upsert({
            where: key,
            update: data,
            create: { serviceId, tier: p.tier, ...data },
          });
        } else {
          // Never delete: past orders keep pointing at the package they bought.
          await tx.servicePackage.updateMany({
            where: { serviceId, tier: p.tier },
            data: { isActive: false },
          });
        }
      }

      // Child lists are replaced wholesale (one connection: run sequentially).
      await tx.serviceFeature.deleteMany({ where: { serviceId } });
      await tx.serviceFaq.deleteMany({ where: { serviceId } });
      await tx.serviceRequirement.deleteMany({ where: { serviceId } });
      await tx.serviceMedia.deleteMany({ where: { serviceId } });
      await tx.serviceFeature.createMany({
        data: s.features.map((f, i) => ({
          serviceId,
          label: f.label,
          tiers: f.tiers,
          sortOrder: i,
        })),
      });
      await tx.serviceFaq.createMany({
        data: s.faqs.map((f, i) => ({
          serviceId,
          question: f.question,
          answer: f.answer,
          sortOrder: i,
        })),
      });
      await tx.serviceRequirement.createMany({
        data: s.requirements.map((r, i) => ({
          serviceId,
          question: r.question,
          type: r.type,
          options: r.type === "MULTIPLE_CHOICE" ? r.options : [],
          required: r.required,
          sortOrder: i,
        })),
      });
      await tx.serviceMedia.createMany({
        data: s.media.map((m, i) => ({
          serviceId,
          kind: m.kind,
          url: m.url,
          alt: m.alt,
          sortOrder: i,
        })),
      });
      return serviceId;
    });
  } catch (err) {
    console.error("[saveService]", err);
    return fail({}, "Saving failed. Please try again.");
  }

  await audit(user.id, s.id ? "service.updated" : "service.created", "Service", id, {
    slug: s.slug,
    status: s.status,
    packages: tiers.length,
  });
  updateTag(SERVICES_TAG);
  return { ok: true, id, status: s.status, savedAt: new Date().toISOString() };
}
