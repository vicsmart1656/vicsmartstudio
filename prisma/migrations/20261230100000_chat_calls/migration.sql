-- CreateEnum
CREATE TYPE "CallType" AS ENUM ('VOICE', 'VIDEO');

-- AlterTable
ALTER TABLE "messages" ADD COLUMN     "callType" "CallType",
ADD COLUMN     "callUrl" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "meetingUrl" TEXT;
