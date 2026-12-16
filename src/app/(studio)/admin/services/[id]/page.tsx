import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { STEPS, type StepKey } from "@/lib/service-schema";
import { requireAdmin } from "@/lib/session";
import { loadServiceForEditor } from "../data";
import { EditorHeader } from "../editor-header";
import { ServiceWizard } from "../wizard/service-wizard";

export const metadata: Metadata = { title: "Edit service · Studio" };

export default function EditServicePage({
  params,
  searchParams,
}: PageProps<"/admin/services/[id]">) {
  return (
    <Suspense fallback={<p className="type-body-md text-on-surface-variant">Loading…</p>}>
      <Wizard params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Wizard({
  params,
  searchParams,
}: Pick<PageProps<"/admin/services/[id]">, "params" | "searchParams">) {
  await requireAdmin();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const data = await loadServiceForEditor(id);
  if (!data) notFound();

  const step = STEPS.some((s) => s.key === sp.step) ? (sp.step as StepKey) : "overview";

  return (
    <div className="flex flex-col gap-6">
      <EditorHeader
        title={data.input.title || "Untitled service"}
        status={data.input.status}
        meta={`Last saved ${data.updatedAt.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}`}
      />
      <ServiceWizard
        initial={data.input}
        initialStep={step}
        publicUrl={data.publicUrl}
        justCreated={sp.created === "1"}
      />
    </div>
  );
}
