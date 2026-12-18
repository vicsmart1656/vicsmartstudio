import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ExternalLink, Plus } from "lucide-react";
import { ServiceIcon } from "@/components/services/service-icon";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/format";
import { STATUSES } from "@/lib/service-schema";
import { deliveryLabel } from "@/lib/services";
import { requireAdmin } from "@/lib/session";
import { services as serviceContent } from "@/content/site";

export const metadata: Metadata = { title: "Services · Studio" };

const statusLabel = {
  ACTIVE: "Active",
  DRAFT: "Draft",
  PAUSED: "Paused",
  ARCHIVED: "Archived",
} as const;
type Status = (typeof STATUSES)[number];

export default function AdminServicesPage({ searchParams }: PageProps<"/admin/services">) {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="type-headline-lg text-on-surface">Services</h1>
          <p className="type-body-md text-on-surface-variant">
            Create and edit what clients can order. Saved changes go live immediately.
          </p>
        </div>
        <ButtonLink
          href="/admin/services/new"
          leadingIcon={<Plus aria-hidden className="size-4.5" />}
        >
          Create a New Service
        </ButtonLink>
      </header>
      <Suspense
        fallback={<p className="type-body-md text-on-surface-variant">Loading services…</p>}
      >
        <ServiceTable searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ServiceTable({
  searchParams,
}: {
  searchParams: PageProps<"/admin/services">["searchParams"];
}) {
  await requireAdmin();
  const sp = await searchParams;
  const tab: Status = STATUSES.includes(sp.status as Status) ? (sp.status as Status) : "ACTIVE";

  const [counts, rows] = await Promise.all([
    db.service.groupBy({ by: ["status"], _count: true }),
    db.service.findMany({
      where: { status: tab },
      orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
      include: {
        packages: { where: { isActive: true } },
        media: {
          orderBy: { sortOrder: "asc" },
          take: 1,
          select: { url: true, kind: true, posterUrl: true },
        },
        // Paid orders only: unpaid checkouts are not real orders yet.
        _count: {
          select: {
            orders: { where: { paymentStatus: { in: ["PAID", "PARTIALLY_REFUNDED"] } } },
          },
        },
      },
    }),
  ]);
  const count = (s: Status) => counts.find((c) => c.status === s)?._count ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <nav
        aria-label="Service status"
        className="flex gap-1 overflow-x-auto border-b border-outline-variant"
      >
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={s === "ACTIVE" ? "/admin/services" : `/admin/services?status=${s}`}
            aria-current={s === tab ? "page" : undefined}
            className={cn(
              "-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 type-label-lg whitespace-nowrap uppercase focus-ring transition-colors",
              s === tab
                ? "border-primary text-on-surface"
                : "border-transparent text-on-surface-variant hover:text-on-surface",
            )}
          >
            {statusLabel[s]}
            <span
              className={cn(
                "grid min-w-5 place-items-center rounded-full px-1.5 type-label-sm tabular-nums",
                s === tab
                  ? "bg-success text-white"
                  : "bg-surface-container-high text-on-surface-variant",
              )}
            >
              {count(s)}
            </span>
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <p className="rounded-md border border-dashed border-outline-variant bg-surface-container-lowest px-6 py-12 text-center type-body-md text-on-surface-variant">
          No {statusLabel[tab].toLowerCase()} services.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-outline-variant bg-surface-container-lowest">
          <table className="w-full min-w-[720px] text-left">
            <thead className="border-b border-outline-variant bg-surface-container-low">
              <tr className="type-label-md text-on-surface-variant uppercase">
                <th scope="col" className="px-5 py-3 font-semibold">
                  Service
                </th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">
                  Views
                </th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">
                  Clicks
                </th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">
                  Orders
                </th>
                <th scope="col" className="px-5 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {rows.map((s) => {
                const cheapest = s.packages.reduce<(typeof s.packages)[number] | null>(
                  (m, p) => (!m || p.priceCents < m.priceCents ? p : m),
                  null,
                );
                const icon = serviceContent.find((c) => c.slug === s.slug)?.icon ?? "editing";
                return (
                  <tr key={s.id} className="group hover:bg-surface-container-low">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="grid h-10 w-16 shrink-0 place-items-center overflow-hidden rounded-sm border border-outline-variant bg-surface-container-low text-primary">
                          {thumb(s.media[0]) ? (
                            // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail of an uploaded file
                            <img
                              src={thumb(s.media[0])!}
                              alt=""
                              className="size-full object-cover"
                            />
                          ) : (
                            <ServiceIcon name={icon} className="size-4.5" />
                          )}
                        </span>
                        <div className="flex min-w-0 flex-col">
                          <Link
                            href={`/admin/services/${s.id}`}
                            className="truncate type-title-md text-on-surface focus-ring hover:text-primary"
                          >
                            {s.title}
                          </Link>
                          <span className="type-mono-sm text-on-surface-variant">
                            {cheapest
                              ? `From ${formatMoney(cheapest.priceCents, cheapest.currency)}${s.billing === "MONTHLY" ? "/mo" : ""} · ${deliveryLabel(cheapest)}`
                              : "No active packages"}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right type-mono-sm text-on-surface tabular-nums">
                      {s.viewCount.toLocaleString("en-US")}
                    </td>
                    <td className="px-4 py-4 text-right type-mono-sm text-on-surface tabular-nums">
                      {s.clickCount.toLocaleString("en-US")}
                    </td>
                    <td className="px-4 py-4 text-right type-mono-sm text-on-surface tabular-nums">
                      {s._count.orders.toLocaleString("en-US")}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-3">
                        {s.status === "ACTIVE" && s.packages.length > 0 && (
                          <Link
                            href={`/services/${s.slug}`}
                            target="_blank"
                            aria-label={`View ${s.title} live`}
                            className="text-on-surface-variant focus-ring hover:text-primary"
                          >
                            <ExternalLink aria-hidden className="size-4" />
                          </Link>
                        )}
                        <Link
                          href={`/admin/services/${s.id}`}
                          className="rounded-base border border-outline px-3 py-1.5 type-label-md text-on-surface focus-ring hover:bg-surface-container"
                        >
                          Edit
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Link
        href="/services"
        target="_blank"
        className="flex items-center gap-1.5 self-end type-label-lg text-primary focus-ring hover:underline"
      >
        Preview the public Services page
        <ExternalLink aria-hidden className="size-4" />
      </Link>
    </div>
  );
}

/** A still for the list: the first image, or the first video's thumbnail. */
function thumb(m: { url: string; kind: string; posterUrl: string | null } | undefined) {
  if (!m) return null;
  return m.kind === "IMAGE" ? m.url : m.posterUrl;
}
