import type { Metadata } from "next";

/** Private admin area: never indexed (PRD §13.6). */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return children;
}
