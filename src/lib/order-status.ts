/*
 * Order + payment status vocabulary shared by client and admin UIs.
 * Order status and payment status are separate on purpose (PRD §12):
 * e.g. an order can be COMPLETED and later PARTIALLY_REFUNDED.
 */

export type OrderStatus =
  | "PENDING_PAYMENT"
  | "NEEDS_INFORMATION"
  | "IN_PROGRESS"
  | "AWAITING_APPROVAL"
  | "REVISION_REQUESTED"
  | "COMPLETED"
  | "CANCELLED"
  | "REFUNDED"
  | "DISPUTED";

export type PaymentStatus =
  "UNPAID" | "PENDING" | "PAID" | "FAILED" | "PARTIALLY_REFUNDED" | "REFUNDED" | "DISPUTED";

type Tone = "neutral" | "info" | "warning" | "success" | "error";

export const orderStatusMeta: Record<OrderStatus, { label: string; tone: Tone; client: string }> = {
  PENDING_PAYMENT: {
    label: "Awaiting payment",
    tone: "neutral",
    client: "Complete payment to start your order.",
  },
  NEEDS_INFORMATION: {
    label: "Needs information",
    tone: "warning",
    client: "Victor needs a bit more from you.",
  },
  IN_PROGRESS: { label: "In progress", tone: "info", client: "Victor is working on your order." },
  AWAITING_APPROVAL: {
    label: "Awaiting approval",
    tone: "warning",
    client: "Your delivery is ready for review.",
  },
  REVISION_REQUESTED: {
    label: "Revision requested",
    tone: "info",
    client: "Victor is working on your revision.",
  },
  COMPLETED: { label: "Completed", tone: "success", client: "Delivered and approved." },
  CANCELLED: { label: "Cancelled", tone: "neutral", client: "This order was cancelled." },
  REFUNDED: { label: "Refunded", tone: "neutral", client: "This order was refunded." },
  DISPUTED: { label: "Disputed", tone: "error", client: "This payment is under dispute." },
};

export const paymentStatusMeta: Record<PaymentStatus, { label: string; tone: Tone }> = {
  UNPAID: { label: "Unpaid", tone: "neutral" },
  PENDING: { label: "Payment pending", tone: "warning" },
  PAID: { label: "Paid", tone: "success" },
  FAILED: { label: "Payment failed", tone: "error" },
  PARTIALLY_REFUNDED: { label: "Partially refunded", tone: "info" },
  REFUNDED: { label: "Refunded", tone: "neutral" },
  DISPUTED: { label: "Disputed", tone: "error" },
};

export const toneClasses: Record<Tone, string> = {
  neutral: "bg-surface-container-high text-on-surface-variant",
  info: "bg-primary-container text-on-primary-container",
  warning: "bg-warning-container text-on-warning-container",
  success: "bg-success-container text-on-success-container",
  error: "bg-error-container text-on-error-container",
};

/** Orders the client still has to act on or wait for. */
export const ACTIVE_STATUSES: OrderStatus[] = [
  "NEEDS_INFORMATION",
  "IN_PROGRESS",
  "AWAITING_APPROVAL",
  "REVISION_REQUESTED",
];

/** Human-readable timeline entries for OrderEvent.eventType. */
export const eventLabels: Record<string, string> = {
  "order.created": "Order placed",
  "checkout.started": "Checkout started",
  "payment.succeeded": "Payment received",
  "payment.failed": "Payment didn't go through",
  "order.started": "Work started",
  "order.delivered": "Delivery sent",
  "order.revision_requested": "Revision requested",
  "order.approved": "Delivery approved",
  "order.cancelled": "Order cancelled",
};

/** Scope frozen at checkout (Order.scopeSnapshot): what the client bought. */
export type OrderSnapshot = {
  serviceTitle: string;
  serviceSlug: string;
  billing: "ONE_TIME" | "MONTHLY";
  /** Made from a custom offer in chat (no package tier). */
  custom?: boolean;
  packageTier: "BASIC" | "STANDARD" | "PREMIUM" | null;
  packageTitle: string;
  packageDescription: string;
  priceCents: number;
  currency: string;
  deliveryValue: number;
  deliveryUnit: "HOURS" | "DAYS" | "MONTHS";
  revisionLimit: number;
  deliverables: string[];
  termsVersion: string;
};

/** Client's answers to the service requirements (Order.briefData). */
export type BriefAnswer = { question: string; answer: string; required: boolean };

export function briefAnswers(briefData: unknown): BriefAnswer[] {
  const answers = (briefData as { answers?: BriefAnswer[] } | null)?.answers;
  return Array.isArray(answers) ? answers : [];
}
