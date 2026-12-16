-- CreateEnum
CREATE TYPE "ArtistOrderStatus" AS ENUM ('aguardando_pagamento', 'pago', 'enviado', 'entregue', 'concluido', 'cancelado', 'reembolsado');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('credit_card', 'pix', 'boleto');

-- CreateTable
CREATE TABLE "orders" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "buyer_id" TEXT NOT NULL,
    "payment_method" "PaymentMethod" NOT NULL,
    "total" DOUBLE PRECISION NOT NULL,
    "shipping" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "artist_orders" (
    "id" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "artist_id" TEXT NOT NULL,
    "status" "ArtistOrderStatus" NOT NULL DEFAULT 'pago',
    "commission_rate" DOUBLE PRECISION NOT NULL,
    "subtotal" DOUBLE PRECISION NOT NULL,
    "commission_amount" DOUBLE PRECISION NOT NULL,
    "artist_net_amount" DOUBLE PRECISION NOT NULL,
    "tracking_code" TEXT,
    "paid_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "shipped_at" TIMESTAMP(3),
    "delivered_at" TIMESTAMP(3),
    "payout_released_at" TIMESTAMP(3),
    "cancelled_at" TIMESTAMP(3),
    "refunded_at" TIMESTAMP(3),
    "dispute_opened_at" TIMESTAMP(3),
    "dispute_reason" TEXT,

    CONSTRAINT "artist_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_items" (
    "id" TEXT NOT NULL,
    "artist_order_id" TEXT NOT NULL,
    "artwork_id" TEXT,
    "title" TEXT NOT NULL,
    "image_url" TEXT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "commission_amount" DOUBLE PRECISION NOT NULL,
    "net_amount" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "order_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "orders_code_key" ON "orders"("code");

-- CreateIndex
CREATE INDEX "orders_buyer_id_idx" ON "orders"("buyer_id");

-- CreateIndex
CREATE INDEX "artist_orders_artist_id_status_idx" ON "artist_orders"("artist_id", "status");

-- CreateIndex
CREATE INDEX "artist_orders_order_id_idx" ON "artist_orders"("order_id");

-- CreateIndex
CREATE INDEX "order_items_artist_order_id_idx" ON "order_items"("artist_order_id");

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_buyer_id_fkey" FOREIGN KEY ("buyer_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "artist_orders" ADD CONSTRAINT "artist_orders_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "artist_orders" ADD CONSTRAINT "artist_orders_artist_id_fkey" FOREIGN KEY ("artist_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_artist_order_id_fkey" FOREIGN KEY ("artist_order_id") REFERENCES "artist_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_artwork_id_fkey" FOREIGN KEY ("artwork_id") REFERENCES "artworks"("id") ON DELETE SET NULL ON UPDATE CASCADE;
