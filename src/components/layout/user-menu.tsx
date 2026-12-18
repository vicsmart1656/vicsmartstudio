"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, LogOut, Settings, UserRound } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/cn";

const areaLinks = {
  portal: [
    { href: "/portal/profile", label: "Profile", icon: <UserRound aria-hidden /> },
    { href: "/portal/settings", label: "Settings", icon: <Settings aria-hidden /> },
  ],
  studio: [{ href: "/admin/settings", label: "Account settings", icon: <Settings aria-hidden /> }],
};

/**
 * The signed-in user's menu in the top bar (design: avatar + name ▾ with
 * name/email, account links and Log Out). Names come from the session on the
 * client, so the shell itself stays static.
 */
export function UserMenu({ area }: { area: keyof typeof areaLinks }) {
  const links = areaLinks[area];
  const { data: session } = authClient.useSession();
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const user = session?.user;
  const name = user?.name ?? "";
  const initial = name.trim().charAt(0).toUpperCase() || "·";

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (!wrapper.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <div ref={wrapper} className="relative">
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={name ? `Account menu for ${name}` : "Account menu"}
        className={cn(
          "flex h-10 items-center gap-2 rounded-base pr-1.5 pl-1 focus-ring transition-colors hover:bg-surface-container-low sm:pr-2",
          open && "bg-surface-container-low",
        )}
      >
        {user?.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- avatar from the auth provider
          <img src={user.image} alt="" className="size-8 rounded-full object-cover" />
        ) : (
          <span
            aria-hidden
            className="grid size-8 place-items-center rounded-full bg-deep-navy type-label-lg text-white"
          >
            {initial}
          </span>
        )}
        <span className="hidden max-w-36 truncate type-label-lg text-on-surface lg:inline">
          {name.split(" ")[0]}
        </span>
        <ChevronDown
          aria-hidden
          className={cn(
            "size-4 text-on-surface-variant transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Account"
          className="absolute top-full right-0 z-50 mt-2 w-64 animate-fade-in overflow-hidden rounded-md border border-outline-variant bg-surface-container-lowest py-1 shadow-xl"
        >
          <div className="border-b border-outline-variant px-4 py-3">
            <p className="truncate type-label-lg text-on-surface">{name}</p>
            <p className="truncate type-body-sm text-on-surface-variant">{user?.email}</p>
          </div>
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-4 py-2.5 type-label-lg text-on-surface focus-ring hover:bg-surface-container-low focus-visible:-outline-offset-2 [&_svg]:size-4.5 [&_svg]:text-on-surface-variant"
            >
              {l.icon}
              {l.label}
            </Link>
          ))}
          <div className={cn(links.length > 0 && "mt-1 border-t border-outline-variant pt-1")}>
            <Link
              href="/logout"
              role="menuitem"
              className="flex items-center gap-3 px-4 py-2.5 type-label-lg text-on-surface focus-ring hover:bg-surface-container-low focus-visible:-outline-offset-2"
            >
              <LogOut aria-hidden className="size-4.5 text-on-surface-variant" />
              Log Out
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
