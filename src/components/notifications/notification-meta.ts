import {
  Ban,
  Bell,
  CircleCheck,
  CreditCard,
  FileSignature,
  MessageSquare,
  PackageCheck,
  RotateCcw,
  ShoppingBag,
  UserX,
  Star,
  Video,
} from "lucide-react";
import { formatDate } from "@/lib/format";

/** Icon per notification type (shared by the page and the bell popup). */
export const notificationIcons: Record<string, typeof Bell> = {
  message: MessageSquare,
  "call.started": Video,
  "review.received": Star,
  "payment.succeeded": CreditCard,
  "order.paid": ShoppingBag,
  "order.delivered": PackageCheck,
  "order.approved": CircleCheck,
  "order.revision_requested": RotateCcw,
  "order.cancelled": Ban,
  "offer.sent": FileSignature,
  "offer.accepted": CircleCheck,
  "offer.declined": Ban,
  "account.deletion_requested": UserX,
  "account.deletion_cancelled": CircleCheck,
};

export const iconFor = (type: string) => notificationIcons[type] ?? Bell;

export function ago(date: Date) {
  const mins = Math.round((Date.now() - date.getTime()) / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return formatDate(date);
}
