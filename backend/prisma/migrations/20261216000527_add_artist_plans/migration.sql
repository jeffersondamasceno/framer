-- CreateEnum
CREATE TYPE "ArtistPlan" AS ENUM ('gratuito', 'pro');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "plan" "ArtistPlan" NOT NULL DEFAULT 'gratuito',
ADD COLUMN     "plan_cancel_at_period_end" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "plan_period_end" TIMESTAMP(3);
