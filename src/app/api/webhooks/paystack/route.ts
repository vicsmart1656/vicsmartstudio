import { db } from "@/lib/db";
import { markPaymentFailed, markPaymentSucceeded } from "@/lib/orders";
import { validSignature } from "@/lib/paystack";

/**
 * Paystack webhook. The signature (HMAC-SHA512 of the raw body with the
 * secret key) is checked first, each event is processed at most once
 * (WebhookEvent), and payment confirmation itself is idempotent, so
 * Paystack's retries are safe.
 */
type PaystackEvent = {
  event: string;
  data: {
    id: number;
    status: string;
    reference: string;
    amount: number;
    currency: string;
    channel?: string | null;
  };
};

export async function POST(req: Request) {
  if (!process.env.PAYSTACK_SECRET_KEY) {
    return new Response("Paystack is not configured", { status: 503 });
  }

  const raw = await req.text();
  if (!validSignature(raw, req.headers.get("x-paystack-signature"))) {
    return new Response("Invalid signature", { status: 401 });
  }

  let evt: PaystackEvent;
  try {
    evt = JSON.parse(raw) as PaystackEvent;
  } catch {
    return new Response("Bad payload", { status: 400 });
  }

  // Paystack events carry no id of their own: event name + transaction id is unique.
  const id = `paystack:${evt.event}:${evt.data?.id ?? evt.data?.reference}`;
  if (await db.webhookEvent.findUnique({ where: { id } })) {
    return Response.json({ received: true, duplicate: true });
  }

  try {
    switch (evt.event) {
      case "charge.success":
        if (evt.data.status === "success") {
          await markPaymentSucceeded({
            providerRef: evt.data.reference,
            amountCents: evt.data.amount,
            currency: evt.data.currency,
            transactionId: String(evt.data.id),
            channel: evt.data.channel,
          });
        }
        break;
      case "charge.failed":
        await markPaymentFailed(evt.data.reference);
        break;
      default:
        // Refunds and disputes arrive with the admin finance tools.
        break;
    }
  } catch (err) {
    console.error("[paystack webhook]", evt.event, err);
    // Non-200 makes Paystack retry later; the event is not marked processed.
    return new Response("Handler error", { status: 500 });
  }

  await db.webhookEvent
    .create({ data: { id, provider: "paystack", type: evt.event } })
    .catch(() => {});
  return Response.json({ received: true });
}
