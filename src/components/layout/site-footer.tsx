import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { footer, services } from "@/content/site";

function FooterLinks({
  title,
  links,
}: {
  title: string;
  links: readonly { href: string; label: string }[];
}) {
  return (
    <div className="flex flex-col gap-2">
      <h2 className="type-label-lg font-display text-on-surface">{title}</h2>
      <ul className="flex flex-col gap-1 type-body-sm text-on-surface-variant">
        {links.map((l) => (
          <li key={l.label}>
            <Link href={l.href} className="rounded-sm focus-ring hover:text-primary">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-outline-variant bg-surface-container-lowest py-12">
      <div className="page-container grid grid-cols-1 gap-8 md:grid-cols-3">
        <div className="flex flex-col gap-2">
          <Logo size="sm" />
          <p className="type-body-sm text-on-surface-variant">{footer.blurb}</p>
        </div>
        <FooterLinks title="Navigation" links={footer.navigation} />
        <FooterLinks
          title="Services"
          links={services.map((s) => ({ href: `/services/${s.slug}`, label: s.title }))}
        />
      </div>
      <div className="page-container mt-8">
        <div className="flex flex-col items-center justify-between gap-2 border-t border-outline-variant pt-6 type-body-sm text-on-surface-variant sm:flex-row">
          <span>© 2026 VicSmart Studio. All rights reserved.</span>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            {footer.legal.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-sm focus-ring hover:text-primary">
                {l.label}
              </Link>
            ))}
            <span aria-hidden className="hidden text-outline-variant sm:inline">
              |
            </span>
            <span>{footer.tagline}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
