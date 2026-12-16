-- AlterTable
ALTER TABLE "artworks" ADD COLUMN     "submitted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Obras já existentes: usa a data de criação como data de envio
UPDATE "artworks" SET "submitted_at" = "created_at";
