-- AlterTable
ALTER TABLE "client_profiles" ADD COLUMN     "styleNotes" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "avatarKey" TEXT,
ADD COLUMN     "deletionRequestedAt" TIMESTAMP(3),
ADD COLUMN     "emailMessages" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "emailOffers" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "emailOrders" BOOLEAN NOT NULL DEFAULT true;
