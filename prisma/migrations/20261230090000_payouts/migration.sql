-- CreateEnum
CREATE TYPE "PayoutProvider" AS ENUM ('PAYONEER', 'RAENEST', 'BANK', 'OTHER');

-- CreateEnum
CREATE TYPE "PayoutStatus" AS ENUM ('PENDING', 'SUCCESSFUL', 'CANCELLED');

-- CreateTable
CREATE TABLE "payout_methods" (
    "id" TEXT NOT NULL,
    "provider" "PayoutProvider" NOT NULL,
    "label" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payout_methods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payouts" (
    "id" TEXT NOT NULL,
    "methodId" TEXT,
    "provider" "PayoutProvider" NOT NULL,
    "methodLabel" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "status" "PayoutStatus" NOT NULL DEFAULT 'PENDING',
    "reference" TEXT,
    "note" TEXT,
    "createdById" TEXT NOT NULL,
    "settledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payouts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "payouts_currency_status_idx" ON "payouts"("currency", "status");

-- AddForeignKey
ALTER TABLE "payouts" ADD CONSTRAINT "payouts_methodId_fkey" FOREIGN KEY ("methodId") REFERENCES "payout_methods"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- A payout is always a positive amount, and there is at most one default method.
ALTER TABLE "payouts" ADD CONSTRAINT "payouts_amount_positive" CHECK ("amountCents" > 0);
CREATE UNIQUE INDEX "payout_methods_one_default" ON "payout_methods"("isDefault") WHERE "isDefault";
