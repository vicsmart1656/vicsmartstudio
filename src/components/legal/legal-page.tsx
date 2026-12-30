import Link from "next/link";
import type { ReactNode } from "react";

export const LEGAL_UPDATED = "30 December 2026";
export const LEGAL_CONTACT = "victor@vicsmart.studio";

/** Shared layout for the Privacy Policy, Terms of Service and Refund Policy. */
export function LegalPage({
  title,
  intro,
  sections,
}: {
  title: string;
  intro: ReactNode;
  sections: { id: string; title: string; body: ReactNode }[];
}) {
  return (
    <div className="page-container flex flex-col gap-10 py-12 lg:py-16">
      <header className="flex max-w-3xl flex-col gap-3">
        <p className="type-label-lg text-primary">Legal</p>
        <h1 className="type-display-md text-on-surface">{title}</h1>
        <p className="type-body-sm text-on-surface-variant">Last updated {LEGAL_UPDATED}</p>
        <div className="type-body-lg text-on-surface-variant">{intro}</div>
      </header>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[16rem_1fr]">
        <nav aria-label="On this page" className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-3 type-label-lg text-on-surface">On this page</p>
          <ol className="flex flex-col gap-2 border-l border-outline-variant pl-4 type-body-sm">
            {sections.map((s, i) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="text-on-surface-variant focus-ring hover:text-primary"
                >
                  {i + 1}. {s.title}
                </a>
              </li>
            ))}
          </ol>
          <p className="mt-6 type-body-sm text-on-surface-variant">
            See also:{" "}
            <Link href="/privacy" className="text-primary hover:underline">
              Privacy
            </Link>{" "}
            ·{" "}
            <Link href="/terms" className="text-primary hover:underline">
              Terms
            </Link>{" "}
            ·{" "}
            <Link href="/refund-policy" className="text-primary hover:underline">
              Refunds
            </Link>
          </p>
        </nav>

        <div className="flex max-w-3xl flex-col gap-10">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="scroll-mt-24">
              <h2 id={`${s.id}-h`} className="mb-3 type-headline-sm text-on-surface">
                {i + 1}. {s.title}
              </h2>
              <div className="flex flex-col gap-3 type-body-md text-on-surface [&_a]:text-primary [&_a:hover]:underline [&_li]:pl-1 [&_strong]:font-semibold [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-1.5 [&_ul]:pl-5">
                {s.body}
              </div>
            </section>
          ))}
          <p className="rounded-md border border-outline-variant bg-surface-container-low p-5 type-body-md text-on-surface">
            Questions? Email <a href={`mailto:${LEGAL_CONTACT}`}>{LEGAL_CONTACT}</a> or message
            Victor from your client portal.
          </p>
        </div>
      </div>
    </div>
  );
}
