import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/session";
import { loadServiceForEditor } from "../data";
import { EditorHeader } from "../editor-header";
import { ServiceEditor } from "../service-editor";

export const metadata: Metadata = { title: "Edit service · Studio" };

export default function EditServicePage({
  params,
  searchParams,
}: PageProps<"/admin/services/[id]">) {
  return (
    <Suspense fallback={<p className="type-body-md text-on-surface-variant">Loading…</p>}>
      <Editor params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Editor({
  params,
  searchParams,
}: Pick<PageProps<"/admin/services/[id]">, "params" | "searchParams">) {
  await requireAdmin();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const data = await loadServiceForEditor(id);
  if (!data) notFound();

  return (
    <div className="flex flex-col gap-6">
      <EditorHeader
        title={data.input.title}
        meta={`Last saved ${data.updatedAt.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}`}
      />
      <ServiceEditor
        initial={data.input}
        publicUrl={data.publicUrl}
        justCreated={sp.created === "1"}
      />
    </div>
  );
}
