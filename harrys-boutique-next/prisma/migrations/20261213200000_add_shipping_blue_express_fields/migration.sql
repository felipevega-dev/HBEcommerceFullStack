-- Add product logistics dimensions and order shipping metadata for Blue Express empresa integration.
ALTER TABLE "products"
  ADD COLUMN IF NOT EXISTS "weightGrams" INTEGER,
  ADD COLUMN IF NOT EXISTS "lengthCm" DECIMAL(6, 2),
  ADD COLUMN IF NOT EXISTS "widthCm" DECIMAL(6, 2),
  ADD COLUMN IF NOT EXISTS "heightCm" DECIMAL(6, 2);

ALTER TABLE "orders"
  ADD COLUMN IF NOT EXISTS "shippingFee" DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS "shippingService" TEXT,
  ADD COLUMN IF NOT EXISTS "shippingProviderOrderId" TEXT,
  ADD COLUMN IF NOT EXISTS "shippingLabelUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "shippingStatus" TEXT;

CREATE INDEX IF NOT EXISTS "orders_shippingProviderOrderId_idx"
  ON "orders"("shippingProviderOrderId");
