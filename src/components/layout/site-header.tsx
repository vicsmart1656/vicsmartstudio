"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";
import { primaryNav } from "@/content/site";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/cn";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);

  // Close the mobile menu on navigation.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  // Escape closes the menu and returns focus to the toggle.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const isCurrent = (href: string) => href === pathname;

  // Signed-in visitors get a way back to their account instead of Login / Get Started.
  const { data: session, isPending } = authClient.useSession();
  const accountHref = session
    ? session.user.role === "ADMIN"
      ? "/admin/dashboard"
      : "/portal/dashboard"
    : null;

  return (
    <header className="sticky top-0 z-40 border-b border-outline-variant bg-surface-container-lowest">
      <div className="page-container flex h-16 items-center justify-between gap-4">
        <Logo />

        <nav aria-label="Primary navigation" className="hidden items-center gap-6 lg:flex">
          {primaryNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isCurrent(item.href) ? "page" : undefined}
              className={cn(
                "rounded-sm type-label-lg focus-ring transition-colors duration-(--duration-state) hover:text-primary",
                isCurrent(item.href) ? "text-on-surface" : "text-on-surface-variant",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div
          className={cn("hidden items-center gap-2 lg:flex", isPending && "invisible")}
          aria-hidden={isPending || undefined}
        >
          {accountHref ? (
            <ButtonLink href={accountHref} className="px-6">
              My Dashboard
            </ButtonLink>
          ) : (
            <>
              <ButtonLink href="/login" variant="ghost">
                Login
              </ButtonLink>
              <ButtonLink href="/signup" className="px-6">
                Get Started
              </ButtonLink>
            </>
          )}
        </div>

        <button
          ref={toggleRef}
          type="button"
          aria-label={open ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((v) => !v)}
          className="inline-flex size-10 items-center justify-center rounded-base border border-outline-variant bg-surface-container-lowest text-on-surface focus-ring lg:hidden"
        >
          {open ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
        </button>
      </div>

      <div
        id={menuId}
        hidden={!open}
        className="animate-fade-in border-t border-outline-variant bg-surface-container-lowest lg:hidden"
      >
        <nav aria-label="Mobile navigation" className="page-container flex flex-col gap-2 py-4">
          {primaryNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              aria-current={isCurrent(item.href) ? "page" : undefined}
              className={cn(
                "rounded-sm py-2 type-label-lg focus-ring",
                isCurrent(item.href) ? "text-on-surface" : "text-on-surface-variant",
              )}
            >
              {item.label}
            </Link>
          ))}
          <div className="flex items-center gap-2 border-t border-outline-variant pt-2">
            {accountHref ? (
              <ButtonLink href={accountHref} className="flex-1">
                My Dashboard
              </ButtonLink>
            ) : (
              <>
                <ButtonLink
                  href="/login"
                  variant="secondary"
                  className="flex-1 border-outline-variant"
                >
                  Login
                </ButtonLink>
                <ButtonLink href="/signup" className="flex-1">
                  Get Started
                </ButtonLink>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
