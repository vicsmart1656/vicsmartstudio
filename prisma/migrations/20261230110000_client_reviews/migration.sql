-- CreateTable
CREATE TABLE "client_reviews" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "client_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "client_reviews_orderId_key" ON "client_reviews"("orderId");

-- CreateIndex
CREATE INDEX "client_reviews_clientId_createdAt_idx" ON "client_reviews"("clientId", "createdAt");

-- AddForeignKey
ALTER TABLE "client_reviews" ADD CONSTRAINT "client_reviews_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_reviews" ADD CONSTRAINT "client_reviews_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "client_reviews" ADD CONSTRAINT "client_reviews_rating_range" CHECK ("rating" BETWEEN 1 AND 5);
