-- CreateEnum
CREATE TYPE "FileStatus" AS ENUM ('PENDING', 'READY');

-- CreateEnum
CREATE TYPE "FileKind" AS ENUM ('ATTACHMENT', 'DELIVERABLE');

-- AlterTable
ALTER TABLE "messages" ALTER COLUMN "body" SET DEFAULT '';

-- CreateTable
CREATE TABLE "files" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "sizeBytes" BIGINT NOT NULL,
    "status" "FileStatus" NOT NULL DEFAULT 'PENDING',
    "kind" "FileKind" NOT NULL,
    "ownerClientId" TEXT NOT NULL,
    "uploaderId" TEXT,
    "messageId" TEXT,
    "orderId" TEXT,
    "orderEventId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "files_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "files_key_key" ON "files"("key");

-- CreateIndex
CREATE INDEX "files_ownerClientId_createdAt_idx" ON "files"("ownerClientId", "createdAt");

-- CreateIndex
CREATE INDEX "files_messageId_idx" ON "files"("messageId");

-- CreateIndex
CREATE INDEX "files_orderId_idx" ON "files"("orderId");

-- CreateIndex
CREATE INDEX "files_orderEventId_idx" ON "files"("orderEventId");

-- AddForeignKey
ALTER TABLE "files" ADD CONSTRAINT "files_ownerClientId_fkey" FOREIGN KEY ("ownerClientId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "files" ADD CONSTRAINT "files_uploaderId_fkey" FOREIGN KEY ("uploaderId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "files" ADD CONSTRAINT "files_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "files" ADD CONSTRAINT "files_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "files" ADD CONSTRAINT "files_orderEventId_fkey" FOREIGN KEY ("orderEventId") REFERENCES "order_events"("id") ON DELETE SET NULL ON UPDATE CASCADE;
