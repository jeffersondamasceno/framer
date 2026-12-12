-- CreateEnum
CREATE TYPE "RatingValue" AS ENUM ('like', 'dislike');

-- CreateTable
CREATE TABLE "artwork_ratings" (
    "user_id" TEXT NOT NULL,
    "artwork_id" TEXT NOT NULL,
    "value" "RatingValue" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "artwork_ratings_pkey" PRIMARY KEY ("user_id","artwork_id")
);

-- CreateIndex
CREATE INDEX "artwork_ratings_artwork_id_value_idx" ON "artwork_ratings"("artwork_id", "value");

-- AddForeignKey
ALTER TABLE "artwork_ratings" ADD CONSTRAINT "artwork_ratings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "artwork_ratings" ADD CONSTRAINT "artwork_ratings_artwork_id_fkey" FOREIGN KEY ("artwork_id") REFERENCES "artworks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

