import type { Metadata } from "next";
import { ServiceCatalog } from "@/components/services/catalog";

export const metadata: Metadata = { title: "Services" };

/** The catalogue inside the portal, so signed-in clients stay in their account area. */
export default function PortalServicesPage() {
  return <ServiceCatalog servicesHref="/portal/services" customOfferHref="/portal/messages" />;
}
