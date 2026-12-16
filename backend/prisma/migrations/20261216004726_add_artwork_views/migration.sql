-- CreateTable
CREATE TABLE "artwork_views" (
    "id" TEXT NOT NULL,
    "artwork_id" TEXT NOT NULL,
    "viewer_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "artwork_views_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "artwork_views_artwork_id_created_at_idx" ON "artwork_views"("artwork_id", "created_at");

-- CreateIndex
CREATE INDEX "artwork_views_viewer_id_artwork_id_idx" ON "artwork_views"("viewer_id", "artwork_id");

-- AddForeignKey
ALTER TABLE "artwork_views" ADD CONSTRAINT "artwork_views_artwork_id_fkey" FOREIGN KEY ("artwork_id") REFERENCES "artworks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
