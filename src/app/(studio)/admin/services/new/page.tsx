import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/session";
import { blankService } from "../data";
import { EditorHeader } from "../editor-header";
import { ServiceWizard } from "../wizard/service-wizard";

export const metadata: Metadata = { title: "New service · Studio" };

export default function NewServicePage() {
  return (
    <div className="flex flex-col gap-6">
      <EditorHeader title="Create a new service" status="DRAFT" />
      <Suspense fallback={<p className="type-body-md text-on-surface-variant">Loading…</p>}>
        <Wizard />
      </Suspense>
    </div>
  );
}

async function Wizard() {
  await requireAdmin();
  return <ServiceWizard initial={blankService()} initialStep="overview" publicUrl={null} />;
}
