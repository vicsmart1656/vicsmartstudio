import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Paystack (https://paystack.com/docs/api). One secret key does everything:
 * it authenticates API calls and signs webhooks (HMAC-SHA512).
 *
 * Payments mode:
 *  - "paystack":  PAYSTACK_SECRET_KEY is set (sk_test_... or sk_live_...).
 *  - "simulated": local development without a key: a fake checkout page lets
 *                 you walk the whole order flow. Never available in production.
 *  - "disabled":  production without a key: checkout refuses politely.
 */
export type PaymentsMode = "paystack" | "simulated" | "disabled";

export function paymentsMode(): PaymentsMode {
  if (process.env.PAYSTACK_SECRET_KEY) return "paystack";
  return process.env.NODE_ENV === "development" ? "simulated" : "disabled";
}

const API = "https://api.paystack.co";

function secretKey() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error("PAYSTACK_SECRET_KEY is not set");
  return key;
}

type PaystackResponse<T> = { status: boolean; message: string; data: T };

async function call<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: init?.method ?? "GET",
    headers: {
      Authorization: `Bearer ${secretKey()}`,
      "Content-Type": "application/json",
    },
    body: init?.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  const json = (await res.json().catch(() => null)) as PaystackResponse<T> | null;
  if (!res.ok || !json?.status) {
    throw new Error(`Paystack ${path} failed: ${res.status} ${json?.message ?? ""}`.trim());
  }
  return json.data;
}

/** Start a transaction; send the client to `authorization_url`. Amount in subunits (cents/kobo). */
export function initializeTransaction(input: {
  email: string;
  amount: number;
  currency: string;
  reference: string;
  callbackUrl: string;
  cancelUrl: string;
  metadata: Record<string, string>;
}) {
  return call<{ authorization_url: string; access_code: string; reference: string }>(
    "/transaction/initialize",
    {
      method: "POST",
      body: {
        email: input.email,
        amount: input.amount,
        currency: input.currency,
        reference: input.reference,
        callback_url: input.callbackUrl,
        // Paystack sends the client here if they close the payment page.
        metadata: { ...input.metadata, cancel_action: input.cancelUrl },
      },
    },
  );
}

export type PaystackTransaction = {
  id: number;
  status: "success" | "failed" | "abandoned" | "ongoing" | "pending" | "processing" | "reversed";
  reference: string;
  amount: number;
  currency: string;
  channel: string | null;
};

/** The source of truth for whether a transaction was paid. */
export function verifyTransaction(reference: string) {
  return call<PaystackTransaction>(`/transaction/verify/${encodeURIComponent(reference)}`);
}

/** Check `x-paystack-signature`: HMAC-SHA512 of the raw body with the secret key. */
export function validSignature(rawBody: string, signature: string | null) {
  if (!signature) return false;
  const expected = createHmac("sha512", secretKey()).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Absolute site URL for redirects (Paystack needs full URLs). */
export function siteUrl(path = "") {
  const base = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.BETTER_AUTH_URL ||
    "http://localhost:3000"
  ).replace(/\/$/, "");
  return `${base}${path}`;
}
