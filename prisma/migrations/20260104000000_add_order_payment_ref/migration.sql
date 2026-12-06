-- AlterTable
ALTER TABLE "orders" ADD COLUMN "payment_ref" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "orders_payment_ref_key" ON "orders"("payment_ref");
