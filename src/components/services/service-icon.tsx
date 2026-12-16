import {
  BadgeDollarSign,
  Clapperboard,
  ImageIcon,
  LayoutDashboard,
  Megaphone,
  PenLine,
  Search,
  SlidersHorizontal,
  type LucideProps,
} from "lucide-react";
import type { ServiceIcon as ServiceIconName } from "@/content/site";

const icons = {
  editing: Clapperboard,
  thumbnail: ImageIcon,
  script: PenLine,
  seo: Search,
  management: LayoutDashboard,
  setup: SlidersHorizontal,
  monetization: BadgeDollarSign,
  promotion: Megaphone,
} satisfies Record<ServiceIconName, unknown>;

export function ServiceIcon({ name, ...props }: { name: ServiceIconName } & LucideProps) {
  const Icon = icons[name];
  return <Icon aria-hidden {...props} />;
}
