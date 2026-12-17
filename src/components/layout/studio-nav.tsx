"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";
import { cn } from "@/lib/cn";
import { refreshUnread, useUnread, type Unread } from "./unread-store";

type NavLink = { href: string; label: string; badge?: keyof Unread };

const studioLinks: NavLink[] = [
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/messages", label: "Messages", badge: "messages" },
  { href: "/admin/services", label: "Services" },
];

const portalLinks: NavLink[] = [
  { href: "/portal/dashboard", label: "Dashboard" },
  { href: "/portal/orders", label: "Orders" },
  { href: "/portal/messages", label: "Messages", badge: "messages" },
  { href: "/portal/services", label: "Services" },
];

/** Top navigation for the signed-in areas, with unread badges. */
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
  const pathname = usePathname();
  // Reading a thread or a notification changes the counts.
  useEffect(() => {
    void refreshUnread();
  }, [pathname]);
  return <NavLinks links={links} pathname={pathname} />;
}

function NavLinks({ links, pathname }: { links: NavLink[]; pathname: string }) {
  const unread = useUnread();
  return (
    <nav aria-label="Main" className="flex items-center gap-1">
      {links.map((l) => {
        const active = pathname === l.href || pathname.startsWith(`${l.href}/`);
        const count = l.badge ? unread[l.badge] : 0;
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-1.5 rounded-base px-3 py-2 type-label-lg whitespace-nowrap focus-ring transition-colors",
              active
                ? "bg-primary-container/40 text-primary"
                : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface",
            )}
          >
            {l.label}
            {count > 0 && <Badge count={count} label={`${count} unread`} />}
          </Link>
        );
      })}
    </nav>
  );
}

export function NotificationBell({ href }: { href: string }) {
  const { notifications } = useUnread();
  return (
    <Link
      href={href}
      aria-label={notifications ? `Notifications, ${notifications} unread` : "Notifications"}
      title="Notifications"
      className="relative grid size-10 place-items-center rounded-base text-on-surface-variant focus-ring transition-colors hover:bg-surface-container-low hover:text-on-surface"
    >
      <Bell aria-hidden className="size-5" />
      {notifications > 0 && (
        <span aria-hidden className="absolute top-1 right-1">
          <Badge count={notifications} />
        </span>
      )}
    </Link>
  );
}

function Badge({ count, label }: { count: number; label?: string }) {
  return (
    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-error px-1.5 type-label-sm text-on-error tabular-nums">
      <span aria-hidden={label ? true : undefined}>{count > 99 ? "99+" : count}</span>
      {label && <span className="sr-only">{label}</span>}
    </span>
  );
}
