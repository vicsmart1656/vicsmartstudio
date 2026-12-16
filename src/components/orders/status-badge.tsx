import { cn } from "@/lib/cn";
import {
  orderStatusMeta,
  paymentStatusMeta,
  toneClasses,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/order-status";

export function OrderStatusBadge({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  const m = orderStatusMeta[status];
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-0.5 type-label-md whitespace-nowrap",
        toneClasses[m.tone],
        className,
      )}
    >
      {m.label}
    </span>
  );
}

export function PaymentStatusBadge({
  status,
  className,
}: {
  status: PaymentStatus;
  className?: string;
}) {
  const m = paymentStatusMeta[status];
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-0.5 type-label-md whitespace-nowrap",
        toneClasses[m.tone],
        className,
      )}
    >
      {m.label}
    </span>
  );
}
