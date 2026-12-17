import type { Metadata } from "next";
import { ServiceCatalog } from "@/components/services/catalog";

export const metadata: Metadata = {
  title: "Services",
  description:
    "Fixed-scope YouTube production services by VicSmart: video editing, thumbnails, scripts, SEO and full channel management.",
};

export default function ServicesPage() {
  return (
    <div className="bg-surface py-10 lg:py-14">
      <div className="page-container">
        <ServiceCatalog />
      </div>
    </div>
  );
}
