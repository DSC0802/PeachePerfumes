CREATE TYPE "public"."estado_premio" AS ENUM('disponible', 'reservado', 'usado');--> statement-breakpoint
CREATE TYPE "public"."tipo_movimiento_sellos" AS ENUM('pedido', 'tarjeta', 'ajuste');--> statement-breakpoint
CREATE TABLE "fidelidad_movimientos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid NOT NULL,
	"tipo" "tipo_movimiento_sellos" NOT NULL,
	"sellos" integer NOT NULL,
	"pedido_id" uuid,
	"premio_id" uuid,
	"nota" text,
	"admin_id" uuid,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fidelidad_premios" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid NOT NULL,
	"descuento_pct" integer NOT NULL,
	"tope_usd" numeric(10, 2),
	"estado" "estado_premio" DEFAULT 'disponible' NOT NULL,
	"pedido_id" uuid,
	"ganado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"vence_en" timestamp with time zone,
	"usado_en" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "fidelidad_reglas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"activo" boolean NOT NULL,
	"perfumes_por_tarjeta" integer NOT NULL,
	"descuento_pct" integer NOT NULL,
	"tope_usd" numeric(10, 2),
	"vigencia_meses" integer,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL,
	"usuario_id" uuid,
	CONSTRAINT "fidelidad_reglas_perfumes" CHECK ("fidelidad_reglas"."perfumes_por_tarjeta" between 2 and 20),
	CONSTRAINT "fidelidad_reglas_pct" CHECK ("fidelidad_reglas"."descuento_pct" between 1 and 90)
);
--> statement-breakpoint
ALTER TABLE "pedido_lineas" ADD COLUMN "descuento_usd" numeric(10, 2) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "fidelidad_movimientos" ADD CONSTRAINT "fidelidad_movimientos_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fidelidad_movimientos" ADD CONSTRAINT "fidelidad_movimientos_pedido_id_pedidos_id_fk" FOREIGN KEY ("pedido_id") REFERENCES "public"."pedidos"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fidelidad_movimientos" ADD CONSTRAINT "fidelidad_movimientos_premio_id_fidelidad_premios_id_fk" FOREIGN KEY ("premio_id") REFERENCES "public"."fidelidad_premios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fidelidad_movimientos" ADD CONSTRAINT "fidelidad_movimientos_admin_id_usuarios_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fidelidad_premios" ADD CONSTRAINT "fidelidad_premios_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fidelidad_premios" ADD CONSTRAINT "fidelidad_premios_pedido_id_pedidos_id_fk" FOREIGN KEY ("pedido_id") REFERENCES "public"."pedidos"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fidelidad_reglas" ADD CONSTRAINT "fidelidad_reglas_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "fidelidad_movimientos_usuario_idx" ON "fidelidad_movimientos" USING btree ("usuario_id","creado_en");--> statement-breakpoint
CREATE UNIQUE INDEX "fidelidad_movimientos_pedido_unico" ON "fidelidad_movimientos" USING btree ("pedido_id") WHERE tipo = 'pedido';--> statement-breakpoint
CREATE INDEX "fidelidad_premios_usuario_idx" ON "fidelidad_premios" USING btree ("usuario_id","estado");--> statement-breakpoint
CREATE INDEX "fidelidad_premios_pedido_idx" ON "fidelidad_premios" USING btree ("pedido_id");--> statement-breakpoint
CREATE INDEX "fidelidad_reglas_creada_idx" ON "fidelidad_reglas" USING btree ("creada_en");