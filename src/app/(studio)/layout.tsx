import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";

/** Private admin area: never indexed (PRD §13.6). */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return <AppShell area="studio">{children}</AppShell>;
}
