import type { Metadata } from "next";
import { Logo } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <main className="page-container flex flex-1 flex-col items-center justify-center gap-6 py-24 text-center">
      <Logo />
      <p className="type-mono-md text-primary">404</p>
      <h1 className="type-headline-lg text-on-surface">This page doesn&apos;t exist (yet)</h1>
      <p className="max-w-md type-body-lg text-on-surface-variant">
        The link may be out of date, or this part of the site is still being built.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <ButtonLink href="/">Back to Home</ButtonLink>
        <ButtonLink href="/services" variant="secondary">
          Explore Services
        </ButtonLink>
      </div>
    </main>
  );
}
