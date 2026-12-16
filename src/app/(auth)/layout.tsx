import type { Metadata } from "next";

/** Auth pages are private flows: never indexed (PRD §13.6). */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return children;
}
