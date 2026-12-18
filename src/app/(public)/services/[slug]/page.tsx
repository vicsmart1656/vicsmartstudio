import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ServiceDetail, ServiceSkeleton } from "@/components/services/service-detail";
import { richTextToPlain } from "@/lib/rich-text";
import { getPublicService, getPublicServices } from "@/lib/services";

export async function generateStaticParams() {
  const services = await getPublicServices();
  return services.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/services/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const service = await getPublicService(slug);
  // Runs before streaming starts, so a missing/unpublished service gets a real 404 status.
  if (!service) notFound();
  return {
    title: service.title,
    description: metaDescription(richTextToPlain(service.description)) || undefined,
  };
}

export default function ServicePage({ params }: PageProps<"/services/[slug]">) {
  // Services created after the build render on first request: stream behind a skeleton.
  return (
    <Suspense fallback={<ServiceSkeleton />}>
      <ServiceContent params={params} />
    </Suspense>
  );
}

async function ServiceContent({ params }: Pick<PageProps<"/services/[slug]">, "params">) {
  const { slug } = await params;
  return <ServiceDetail slug={slug} />;
}

/** First ~155 characters, cut at a word. */
function metaDescription(text: string) {
  if (text.length <= 155) return text;
  return `${text.slice(0, 154).replace(/\s+\S*$/, "")}…`;
}
