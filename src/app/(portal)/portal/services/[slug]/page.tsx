import type { Metadata } from "next";
import { Suspense } from "react";
import { ServiceDetail, ServiceSkeleton } from "@/components/services/service-detail";
import { getPublicService } from "@/lib/services";

export async function generateMetadata({
  params,
}: PageProps<"/portal/services/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const service = await getPublicService(slug);
  return { title: service?.title ?? "Service" };
}

export default function PortalServicePage({ params }: PageProps<"/portal/services/[slug]">) {
  return (
    <Suspense fallback={<ServiceSkeleton />}>
      <PortalService params={params} />
    </Suspense>
  );
}

async function PortalService({ params }: Pick<PageProps<"/portal/services/[slug]">, "params">) {
  const { slug } = await params;
  return (
    <ServiceDetail
      slug={slug}
      servicesHref="/portal/services"
      home={{ href: "/portal/dashboard", label: "Dashboard" }}
      embedded
    />
  );
}
