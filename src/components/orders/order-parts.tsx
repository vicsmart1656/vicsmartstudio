import Link from "next/link";
import { Check, ChevronRight, Clock, PackageCheck, Paperclip, RefreshCw } from "lucide-react";
import { FileLink } from "@/components/files/file-chip";
import { OrderStatusBadge } from "@/components/orders/status-badge";
import { cn } from "@/lib/cn";
import { formatDate, formatMoney } from "@/lib/format";
import {
  eventLabels,
  type BriefAnswer,
  type OrderSnapshot,
  type OrderStatus,
} from "@/lib/order-status";
import { deliveryLabel, scopeLabel, tierLabels } from "@/lib/services";

/* ------------------------------------------------------------- Cards */

export function Card({
  title,
  children,
  className,
}: {
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn("flex flex-col gap-4 rounded-lg border border-white/80 glass p-6", className)}
    >
      {title && <h2 className="type-title-lg text-on-surface">{title}</h2>}
      {children}
    </section>
  );
}

/** What was bought: package, price, delivery time, revisions, deliverables. */
export function OrderScope({
  snapshot,
  dueAt,
  revisionsUsed,
  revisionsAllowed,
}: {
  snapshot: OrderSnapshot;
  dueAt: Date | null;
  revisionsUsed: number;
  revisionsAllowed: number;
}) {
  const monthly = snapshot.billing === "MONTHLY";
  return (
    <Card title="Order details">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 type-body-sm">
        <div className="col-span-2 flex flex-col gap-0.5">
          <dt className="text-on-surface-variant">
            {snapshot.custom ? "Custom offer" : "Package"}
          </dt>
          <dd className="type-title-md text-on-surface">
            {snapshot.custom ? snapshot.packageTitle : scopeLabel(snapshot)}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-on-surface-variant">Price</dt>
          <dd className="text-on-surface tabular-nums">
            {formatMoney(snapshot.priceCents, snapshot.currency)}
            {monthly && "/mo"}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-on-surface-variant">Due</dt>
          <dd className="text-on-surface">{dueAt ? formatDate(dueAt) : "Starts once paid"}</dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="flex items-center gap-1 text-on-surface-variant">
            <Clock aria-hidden className="size-3.5" />
            Delivery
          </dt>
          <dd className="text-on-surface">{deliveryLabel(snapshot)}</dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="flex items-center gap-1 text-on-surface-variant">
            <RefreshCw aria-hidden className="size-3.5" />
            Revisions
          </dt>
          <dd className="text-on-surface tabular-nums">
            {revisionsUsed} of {revisionsAllowed} used
          </dd>
        </div>
      </dl>
      {snapshot.deliverables.length > 0 && (
        <ul className="flex flex-col gap-1.5 border-t border-outline-variant pt-4">
          {snapshot.deliverables.map((d) => (
            <li key={d} className="flex items-start gap-2 type-body-sm text-on-surface">
              <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
              {d}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** The client's answers to the service requirements, given at checkout. */
export function BriefAnswers({ answers }: { answers: BriefAnswer[] }) {
  return (
    <Card title="Project brief">
      {answers.length === 0 ? (
        <p className="type-body-sm text-on-surface-variant">
          No questions were asked for this service.
        </p>
      ) : (
        <dl className="flex flex-col gap-4">
          {answers.map((a, i) => (
            <div key={i} className="flex flex-col gap-1">
              <dt className="type-label-lg text-on-surface-variant">{a.question}</dt>
              <dd className="type-body-md whitespace-pre-line text-on-surface">
                {a.answer || <span className="text-on-surface-variant italic">No answer</span>}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </Card>
  );
}

/** Latest delivery message, highlighted while the client reviews it. */
type StoredFile = { id: string; name: string; sizeBytes: bigint | number; contentType: string };
const view = (f: StoredFile) => ({ ...f, sizeBytes: Number(f.sizeBytes) });

/** Latest delivery: Victor's note and the delivered files. */
export function DeliveryNote({
  note,
  at,
  files = [],
}: {
  note?: string;
  at: Date;
  files?: StoredFile[];
}) {
  return (
    <Card className="border-primary/40 bg-primary-container/15">
      <div className="flex items-center gap-2">
        <PackageCheck aria-hidden className="size-5 text-primary" />
        <h2 className="type-title-lg text-on-surface">Delivery</h2>
        <span className="ml-auto type-body-sm text-on-surface-variant">{formatDate(at, true)}</span>
      </div>
      {note && <p className="type-body-md whitespace-pre-line text-on-surface">{note}</p>}
      {files.length > 0 && (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {files.map((f) => (
            <li key={f.id} className="min-w-0">
              <FileLink file={view(f)} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export type TimelineEvent = {
  id: string;
  eventType: string;
  createdAt: Date;
  metadata: unknown;
  actorName?: string | null;
  files?: StoredFile[];
};

export function OrderTimeline({ events }: { events: TimelineEvent[] }) {
  return (
    <Card title="Timeline">
      <ol className="flex flex-col">
        {events.map((e, i) => {
          const note = (e.metadata as { note?: string } | null)?.note;
          return (
            <li key={e.id} className="relative flex gap-3 pb-5 last:pb-0">
              {i < events.length - 1 && (
                <span
                  aria-hidden
                  className="absolute top-3 bottom-0 left-[5px] w-px bg-outline-variant"
                />
              )}
              <span
                aria-hidden
                className={cn(
                  "relative mt-1.5 size-[11px] shrink-0 rounded-full border-2",
                  i === 0
                    ? "border-primary bg-primary"
                    : "border-outline bg-surface-container-lowest",
                )}
              />
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className="type-label-lg text-on-surface">
                  {eventLabels[e.eventType] ?? e.eventType}
                </p>
                <p className="type-body-sm text-on-surface-variant">
                  {formatDate(e.createdAt, true)}
                  {e.actorName && ` · ${e.actorName}`}
                </p>
                {note && (
                  <p className="mt-1 rounded-sm bg-surface-container-low px-3 py-2 type-body-sm whitespace-pre-line text-on-surface">
                    {note}
                  </p>
                )}
                {e.files && e.files.length > 0 && (
                  <ul className="mt-1 flex flex-col gap-1">
                    {e.files.map((f) => (
                      <li key={f.id}>
                        <a
                          href={`/api/files/${f.id}`}
                          download
                          className="flex items-center gap-1.5 rounded-sm type-body-sm text-primary focus-ring hover:underline"
                        >
                          <Paperclip aria-hidden className="size-3.5 shrink-0" />
                          <span className="truncate">{f.name}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

/* --------------------------------------------------------------- Lists */

export type OrderRow = {
  id: string;
  orderCode: string;
  status: OrderStatus;
  priceCents: number;
  currency: string;
  dueAt: Date | null;
  createdAt: Date;
  scopeSnapshot: unknown;
  /** Admin lists show who ordered. */
  clientName?: string;
};

/** Order list used by the client portal and the studio. */
export function OrderList({
  orders,
  hrefBase,
  className,
}: {
  orders: OrderRow[];
  hrefBase: string;
  /** Replaces the default surface (border and background), e.g. "glass". */
  className?: string;
}) {
  return (
    <ul
      className={cn(
        "divide-y divide-outline-variant overflow-hidden rounded-md",
        className ?? "rounded-lg border border-white/80 glass",
      )}
    >
      {orders.map((o) => {
        const s = o.scopeSnapshot as OrderSnapshot;
        return (
          <li key={o.id}>
            <Link
              href={`${hrefBase}/${o.id}`}
              className="group flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4 focus-ring transition-colors hover:bg-surface-container-low focus-visible:-outline-offset-2"
            >
              <div className="flex min-w-0 flex-1 basis-64 flex-col gap-0.5">
                <span className="truncate type-title-md text-on-surface group-hover:text-primary">
                  {s.serviceTitle}
                </span>
                <span className="type-mono-sm text-on-surface-variant">
                  {o.orderCode} ·{" "}
                  {s.custom || !s.packageTier ? "Custom offer" : tierLabels[s.packageTier]}
                  {o.clientName && ` · ${o.clientName}`}
                </span>
              </div>
              <OrderStatusBadge status={o.status} />
              <span className="w-28 type-body-sm text-on-surface-variant">
                {o.dueAt ? `Due ${formatDate(o.dueAt)}` : formatDate(o.createdAt)}
              </span>
              <span className="w-20 text-right type-title-md text-on-surface tabular-nums">
                {formatMoney(o.priceCents, o.currency)}
              </span>
              <ChevronRight
                aria-hidden
                className="size-4 text-on-surface-variant transition-transform group-hover:translate-x-0.5"
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Status tabs over a list (links, so filters are shareable and work without JS). */
export function FilterTabs<T extends string>({
  tabs,
  active,
  hrefFor,
  label,
}: {
  tabs: { key: T; label: string; count?: number }[];
  active: T;
  hrefFor: (key: T) => string;
  label: string;
}) {
  return (
    <nav aria-label={label} className="flex gap-1 overflow-x-auto border-b border-outline-variant">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={hrefFor(t.key)}
          aria-current={t.key === active ? "page" : undefined}
          className={cn(
            "-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 type-label-lg whitespace-nowrap focus-ring transition-colors",
            t.key === active
              ? "border-primary text-on-surface"
              : "border-transparent text-on-surface-variant hover:text-on-surface",
          )}
        >
          {t.label}
          {t.count !== undefined && (
            <span
              className={cn(
                "grid min-w-5 place-items-center rounded-full px-1.5 type-label-sm tabular-nums",
                t.key === active
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container-high text-on-surface-variant",
              )}
            >
              {t.count}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-md border border-dashed border-outline-variant bg-surface-container-lowest px-6 py-12 text-center type-body-md text-on-surface-variant">
      {children}
    </div>
  );
}
