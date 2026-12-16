import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/session";
import { blankService } from "../data";
import { EditorHeader } from "../editor-header";
import { ServiceEditor } from "../service-editor";

export const metadata: Metadata = { title: "New service · Studio" };

export default function NewServicePage() {
  return (
    <div className="flex flex-col gap-6">
      <EditorHeader title="New service" />
      <Suspense fallback={<p className="type-body-md text-on-surface-variant">Loading…</p>}>
        <Editor />
      </Suspense>
    </div>
  );
}

async function Editor() {
  await requireAdmin();
  return <ServiceEditor initial={blankService()} publicUrl={null} />;
}
