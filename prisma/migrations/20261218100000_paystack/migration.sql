-- Payments move from Stripe to Paystack.
ALTER TYPE "PaymentProvider" RENAME VALUE 'STRIPE' TO 'PAYSTACK';
ALTER TABLE "payments" RENAME COLUMN "paymentIntentId" TO "transactionId";
ALTER TABLE "payments" RENAME COLUMN "receiptUrl" TO "channel";
