ALTER TABLE "pedido_lineas" ADD COLUMN IF NOT EXISTS "costo_usd" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "productos" ADD COLUMN IF NOT EXISTS "costo_usd" numeric(10, 2);