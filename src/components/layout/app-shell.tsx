import { Logo } from "@/components/brand/logo";
import { StudioNav } from "@/components/layout/studio-nav";
import { UserMenu } from "@/components/layout/user-menu";
import { NotificationBell } from "@/components/notifications/notification-popup";

/**
 * Chrome for the signed-in areas (client portal and admin studio). Static only:
 * every page checks the session itself, inside Suspense.
 */
export function AppShell({
  area,
  children,
}: {
  area: "studio" | "portal";
  children: React.ReactNode;
}) {
  const home = area === "studio" ? "/admin/dashboard" : "/portal/dashboard";
  return (
    <div className="relative isolate flex min-h-dvh flex-col bg-surface">
      <Backdrop />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-base focus:bg-primary focus:px-3 focus:py-2 focus:text-on-primary"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-outline-variant bg-surface-container-lowest/95 backdrop-blur">
        {/* Phones: logo + actions on the first row, nav scrolls on its own row below. */}
        <div className="page-container flex flex-wrap items-center gap-x-2 md:h-16 md:flex-nowrap">
          <div className="mr-auto flex h-14 items-center gap-3 md:h-auto">
            <Logo href={home} />
            {area === "studio" && (
              <span className="hidden rounded-full bg-surface-container-low px-2.5 py-1 type-label-md text-on-surface-variant sm:inline">
                Studio
              </span>
            )}
          </div>
          <div className="order-last -mx-1 w-full overflow-x-auto pb-2 md:order-none md:mx-0 md:w-auto md:overflow-visible md:pb-0">
            <StudioNav area={area} />
          </div>
          <span aria-hidden className="mx-1 hidden h-6 w-px bg-outline-variant md:block" />
          <NotificationBell
            href={area === "studio" ? "/admin/notifications" : "/portal/notifications"}
          />
          <UserMenu area={area} />
        </div>
      </header>
      <main id="main" className="page-container flex-1 py-8 lg:py-10">
        {children}
      </main>
    </div>
  );
}

/**
 * Soft color glows fixed behind every signed-in page, so the frosted ("glass")
 * panels have color to blur. Text always sits on a mostly-white panel, never
 * directly on the glows.
 */
function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute -top-24 -left-24 size-[36rem] rounded-full bg-primary/20 blur-3xl" />
      <div className="absolute top-1/4 -right-32 size-[40rem] rounded-full bg-[#c4b5fd]/40 blur-3xl" />
      <div className="absolute -bottom-40 left-1/4 size-[34rem] rounded-full bg-tertiary-container/80 blur-3xl" />
      <div className="absolute right-1/4 -bottom-24 size-[28rem] rounded-full bg-[#99f6e4]/40 blur-3xl" />
    </div>
  );
}
