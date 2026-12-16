"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

type NavLink = { href: string; label: string };

const studioLinks: NavLink[] = [
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/services", label: "Services" },
];

const portalLinks: NavLink[] = [
  { href: "/portal/dashboard", label: "Dashboard" },
  { href: "/portal/orders", label: "Orders" },
  { href: "/services", label: "Services" },
];

/** Top navigation for the signed-in areas. Messages and Earnings join as their milestones ship. */
export function StudioNav({ area = "studio" }: { area?: "studio" | "portal" }) {
  const links = area === "portal" ? portalLinks : studioLinks;
  // The URL is request data: render plain links first, highlight once it's known.
  return (
    <Suspense fallback={<NavLinks links={links} pathname="" />}>
      <ActiveNav links={links} />
    </Suspense>
  );
}

function ActiveNav({ links }: { links: NavLink[] }) {
  return <NavLinks links={links} pathname={usePathname()} />;
}

function NavLinks({ links, pathname }: { links: NavLink[]; pathname: string }) {
  return (
    <nav aria-label="Main" className="flex items-center gap-1">
      {links.map((l) => {
        const active = pathname === l.href || pathname.startsWith(`${l.href}/`);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-base px-3 py-2 type-label-lg whitespace-nowrap focus-ring transition-colors",
              active
                ? "bg-primary-container/40 text-primary"
                : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface",
            )}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
