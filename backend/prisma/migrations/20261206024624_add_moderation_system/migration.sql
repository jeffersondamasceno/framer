-- CreateEnum
CREATE TYPE "ModerationStatus" AS ENUM ('pending', 'approved', 'rejected', 'changes_requested');

-- AlterEnum
ALTER TYPE "UserRole" ADD VALUE 'moderador';

-- AlterTable
ALTER TABLE "artworks" ADD COLUMN     "moderation_checklist" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "moderation_note" TEXT,
ADD COLUMN     "moderation_reasons" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "moderation_status" "ModerationStatus" NOT NULL DEFAULT 'pending',
ADD COLUMN     "reviewed_at" TIMESTAMP(3),
ADD COLUMN     "reviewed_by_id" TEXT;

-- CreateTable
CREATE TABLE "moderator_notifications" (
    "id" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "steps_count" INTEGER NOT NULL DEFAULT 0,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "artwork_id" TEXT NOT NULL,

    CONSTRAINT "moderator_notifications_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "artworks" ADD CONSTRAINT "artworks_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moderator_notifications" ADD CONSTRAINT "moderator_notifications_artwork_id_fkey" FOREIGN KEY ("artwork_id") REFERENCES "artworks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
