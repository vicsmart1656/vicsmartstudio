"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Clock, FileSignature, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { formatDate, formatMoney } from "@/lib/format";
import type { OfferView } from "@/lib/offers";

export type OfferActions = {
  accept?: (offerId: string) => Promise<{ url?: string; error?: string }>;
  decline?: (offerId: string) => Promise<{ offer?: OfferView; error?: string }>;
  withdraw?: (offerId: string) => Promise<{ offer?: OfferView; error?: string }>;
};

const statusText: Record<OfferView["status"], string> = {
  PENDING: "Open",
  ACCEPTED: "Accepted",
  DECLINED: "Declined",
  WITHDRAWN: "Withdrawn",
  EXPIRED: "Expired",
};

/** A custom offer in the chat: the full scope and price, with the client's Accept & Pay. */
export function OfferCard({
  offer,
  viewer,
  actions,
  mounted,
  onChange,
}: {
  offer: OfferView;
  viewer: "client" | "studio";
  actions?: OfferActions;
  /** Dates use the reader's time zone, so they show after hydration. */
  mounted: boolean;
  onChange: (offer: OfferView) => void;
}) {
  const [busy, setBusy] = useState<"accept" | "decline" | "withdraw">();
  const [confirming, setConfirming] = useState<"decline" | "withdraw">();
  const [error, setError] = useState<string>();
  const price = formatMoney(offer.priceCents, offer.currency);
  const open = offer.status === "PENDING";
  const orderHref = offer.orderId
    ? viewer === "client"
      ? `/portal/orders/${offer.orderId}`
      : `/admin/orders/${offer.orderId}`
    : null;

  async function run(kind: "accept" | "decline" | "withdraw") {
    const fn = actions?.[kind];
    if (!fn) return;
    setBusy(kind);
    setError(undefined);
    try {
      const res = await fn(offer.id);
      if (res.error) setError(res.error);
      else if ("url" in res && res.url) {
        // Payment may be Paystack's hosted page, so this is a full navigation.
        window.location.assign(res.url);
        return; // stay busy while the next page loads
      } else if ("offer" in res && res.offer) onChange(res.offer);
      setConfirming(undefined);
    } catch {
      setError("Something went wrong. Check your connection and try again.");
    }
    setBusy(undefined);
  }

  return (
    <article
      aria-label={`Custom offer: ${offer.title}`}
      className={cn(
        "flex w-full flex-col overflow-hidden rounded-md border bg-surface-container-lowest text-on-surface",
        open ? "border-primary/40 shadow-sm" : "border-outline-variant",
      )}
    >
      <header className="flex items-start justify-between gap-3 border-b border-outline-variant bg-surface-container-low px-4 py-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="flex items-center gap-1.5 type-label-md text-primary">
            <FileSignature aria-hidden className="size-4" />
            Custom offer
          </span>
          <h3 className="type-title-md break-words">{offer.title}</h3>
          {offer.title !== offer.serviceTitle && (
            <p className="type-body-sm text-on-surface-variant">{offer.serviceTitle}</p>
          )}
        </div>
        <p className="shrink-0 type-headline-sm tabular-nums">{price}</p>
      </header>

      <div className="flex flex-col gap-3 px-4 py-3">
        {offer.description && (
          <p className="type-body-md break-words whitespace-pre-wrap">{offer.description}</p>
        )}
        {offer.deliverables.length > 0 && (
          <ul aria-label="Deliverables" className="flex flex-col gap-1.5">
            {offer.deliverables.map((d, i) => (
              <li key={i} className="flex items-start gap-2 type-body-sm">
                <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
                {d}
              </li>
            ))}
          </ul>
        )}
        <dl className="flex flex-wrap gap-x-5 gap-y-1 type-body-sm text-on-surface-variant">
          <div className="flex items-center gap-1.5">
            <Clock aria-hidden className="size-3.5" />
            <dt className="sr-only">Delivery</dt>
            <dd>{offer.deliveryDays}-day delivery</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <RefreshCw aria-hidden className="size-3.5" />
            <dt className="sr-only">Revisions</dt>
            <dd>
              {offer.revisions} revision{offer.revisions === 1 ? "" : "s"}
            </dd>
          </div>
          {open && mounted && (
            <div>
              <dt className="sr-only">Open until</dt>
              <dd>Open until {formatDate(new Date(offer.expiresAt))}</dd>
            </div>
          )}
        </dl>
      </div>

      <footer className="flex flex-col gap-2 border-t border-outline-variant px-4 py-3">
        {error && (
          <p role="alert" className="type-body-sm text-error">
            {error}
          </p>
        )}
        {renderFooter()}
      </footer>
    </article>
  );

  function renderFooter() {
    if (open && viewer === "client") {
      if (confirming === "decline")
        return (
          <div className="flex flex-wrap items-center gap-2">
            <p className="mr-auto type-body-sm">Decline this offer?</p>
            <Button size="sm" variant="ghost" onClick={() => setConfirming(undefined)}>
              Keep it
            </Button>
            <Button
              size="sm"
              variant="danger"
              loading={busy === "decline"}
              onClick={() => run("decline")}
            >
              Decline
            </Button>
          </div>
        );
      return (
        <div className="flex flex-wrap items-center gap-2">
          <Button loading={busy === "accept"} disabled={!!busy} onClick={() => run("accept")}>
            Accept &amp; Pay {price}
          </Button>
          <Button variant="ghost" disabled={!!busy} onClick={() => setConfirming("decline")}>
            Decline
          </Button>
        </div>
      );
    }
    if (open) {
      if (confirming === "withdraw")
        return (
          <div className="flex flex-wrap items-center gap-2">
            <p className="mr-auto type-body-sm">Withdraw this offer?</p>
            <Button size="sm" variant="ghost" onClick={() => setConfirming(undefined)}>
              Keep it
            </Button>
            <Button
              size="sm"
              variant="danger"
              loading={busy === "withdraw"}
              onClick={() => run("withdraw")}
            >
              Withdraw
            </Button>
          </div>
        );
      return (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="type-body-sm text-on-surface-variant">Waiting for the client to respond.</p>
          {actions?.withdraw && (
            <Button size="sm" variant="secondary" onClick={() => setConfirming("withdraw")}>
              Withdraw
            </Button>
          )}
        </div>
      );
    }

    if (offer.status === "ACCEPTED") {
      const awaitingPayment = !offer.paid;
      return (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 type-body-sm">
            <Check aria-hidden className="size-4 text-success" />
            Accepted{offer.orderCode && ` · ${offer.orderCode}`}
            {awaitingPayment && (
              <span className="text-on-surface-variant"> · awaiting payment</span>
            )}
          </p>
          <div className="flex gap-2">
            {awaitingPayment && viewer === "client" && actions?.accept && (
              <Button size="sm" loading={busy === "accept"} onClick={() => run("accept")}>
                Pay {price}
              </Button>
            )}
            {orderHref && (
              <Link
                href={orderHref}
                className="flex h-8 items-center rounded-base px-2 type-label-md text-primary focus-ring hover:underline"
              >
                View order
              </Link>
            )}
          </div>
        </div>
      );
    }
    return (
      <p className="type-body-sm text-on-surface-variant">
        {statusText[offer.status]}
        {offer.status === "WITHDRAWN" && viewer === "client" && " by Victor"}
        {offer.status === "EXPIRED" &&
          (viewer === "client"
            ? ". Message Victor if you'd still like this."
            : ". Send a new offer if they're still interested.")}
      </p>
    );
  }
}
