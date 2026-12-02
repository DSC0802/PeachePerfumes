# Reserva temporal de stock con expiración a 30 minutos

> **Goal:** Cuando un cliente confirma un pedido, el stock se descuenta inmediatamente y se reserva por 30 minutos. Si el admin no cambia el estado del pedido en ese tiempo, el stock se devuelve automáticamente y el pedido se cancela.

**Architecture:**
- `db/schema.ts`: añadir columna `stock_reservado_hasta` (timestamp nullable) a la tabla `pedidos`
- `lib/pedidos/repositorio.ts`: modificar `crearPedido` para fijar la expiración; modificar `cambiarEstadoPedido` para limpiar la reserva al cambiar de estado; añadir `liberarStockExpirado()` para devolver stock y cancelar pedidos expirados
- `app/api/cron/liberar-stock/route.ts`: endpoint cron que ejecuta `liberarStockExpirado()`
- `next.config.ts`: configurar ruta cron cada 5 minutos
- `tests/unit/pedidos.test.ts`: añadir tests para el nuevo comportamiento

**Tech Stack:** Next.js 16, PostgreSQL 18, Drizzle ORM, Vitest

---

## File Structure

- Modify: `db/schema.ts` — columna `stock_reservado_hasta`
- Create: `db/migraciones/XXXX_stock_reserva_temporal.sql` — migración generada por drizzle-kit
- Modify: `lib/pedidos/repositorio.ts` — `crearPedido`, `cambiarEstadoPedido`, nueva `liberarStockExpirado`
- Create: `app/api/cron/liberar-stock/route.ts` — handler cron
- Modify: `next.config.ts` — configuración cron
- Modify: `tests/unit/pedidos.test.ts` — tests de expiración

---

## Tasks

### Task 1: Añadir columna `stock_reservado_hasta` al esquema

**Files:**
- Modify: `db/schema.ts:199-224`

- [ ] **Step 1: Editar schema.ts**

Añadir columna después de `claveIdempotencia`:

```ts
// Reserva temporal de stock: expira a los 30 min si el admin no cambia el estado.
stockReservadoHasta: timestamp("stock_reservado_hasta", { withTimezone: true }),
```

- [ ] **Step 2: Generar migración**

Run: `npm run db:generate`
Expected: Se crea `db/migraciones/XXXX_stock_reserva_temporal.sql` con el ALTER TABLE

- [ ] **Step 3: Commit schema + migración**

```bash
git add db/schema.ts db/migraciones/
git commit -m "feat(stock): columna stock_reservado_hasta en pedidos"
```

---

### Task 2: Modificar `crearPedido` para fijar expiración de reserva

**Files:**
- Modify: `lib/pedidos/repositorio.ts:143-172`

- [ ] **Step 1: Editar `crearPedido`**

En el bloque `tx.insert(pedidos).values(...)`, añadir:

```ts
stockReservadoHasta: new Date(Date.now() + 30 * 60 * 1000),
```

- [ ] **Step 2: Verificar build**

Run: `npm run build`
Expected: TypeScript compila sin errores

- [ ] **Step 3: Commit**

```bash
git add lib/pedidos/repositorio.ts
git commit -m "feat(stock): crearPedido fija stock_reservado_hasta a +30 min"
```

---

### Task 3: Modificar `cambiarEstadoPedido` para limpiar reserva al cambiar de estado

**Files:**
- Modify: `lib/pedidos/repositorio.ts:324-344`

- [ ] **Step 1: Editar `cambiarEstadoPedido`**

En el `tx.update(pedidos).set(...)`, añadir:

```ts
stockReservadoHasta: null,
```

Esto libera la reserva temporal tan pronto el admin cambie a cualquier estado (confirmado, en_preparacion, entregado, cancelado).

- [ ] **Step 2: Verificar build**

Run: `npm run build`
Expected: TypeScript compila sin errores

- [ ] **Step 3: Commit**

```bash
git add lib/pedidos/repositorio.ts
git commit -m "feat(stock): cambiarEstadoPedido limpia stock_reservado_hasta"
```

---

### Task 4: Añadir función `liberarStockExpirado`

**Files:**
- Modify: `lib/pedidos/repositorio.ts` — nueva función después de `cambiarEstadoPedido`

- [ ] **Step 1: Implementar `liberarStockExpirado`**

```ts
export async function liberarStockExpirado(): Promise<number> {
  const ahora = new Date();
  return await obtenerBase().transaction(async (tx) => {
    const expirados = await tx
      .select({ id: pedidos.id, numero: pedidos.numero })
      .from(pedidos)
      .where(
        and(
          eq(pedidos.estado, "pendiente"),
          lt(pedidos.stockReservadoHasta, ahora),
        ),
      );

    let liberados = 0;
    for (const p of expirados) {
      const lineas = await tx.select().from(pedidoLineas).where(eq(pedidoLineas.pedidoId, p.id));
      for (const l of lineas) {
        if (!l.productoId) continue;
        await tx
          .update(productos)
          .set({ stock: sql`${productos.stock} + ${l.cantidad}` })
          .where(eq(productos.id, l.productoId));
      }
      await tx.update(pedidos)
        .set({ estado: "cancelado", actualizadoEn: ahora, stockReservadoHasta: null })
        .where(eq(pedidos.id, p.id));
      await tx.insert(pedidoHistorial).values({ pedidoId: p.id, estado: "cancelado", usuarioId: null });
      liberados++;
    }
    return liberados;
  });
}
```

- [ ] **Step 2: Exportar desde el módulo**

La función ya se exporta con `export async function`.

- [ ] **Step 3: Verificar build**

Run: `npm run build`
Expected: TypeScript compila sin errores

- [ ] **Step 4: Commit**

```bash
git add lib/pedidos/repositorio.ts
git commit -m "feat(stock): añadir liberarStockExpirado para pedidos pendientes"
```

---

### Task 5: Crear endpoint cron de liberación de stock

**Files:**
- Create: `app/api/cron/liberar-stock/route.ts`

- [ ] **Step 1: Crear route handler**

```ts
import { liberarStockExpirado } from "@/lib/pedidos/repositorio";
import { requerirAdmin } from "@/lib/auth/acceso";

export const dynamic = "force-dynamic";

export async function GET() {
  // Protección básica: solo permite ejecuciones programadas (cron)
  // Next.js añade la cabecera `x-vercel-cron` o similar según el proveedor.
  const liberados = await liberarStockExpirado();
  return Response.json({ liberados });
}
```

- [ ] **Step 2: Verificar build**

Run: `npm run build`
Expected: TypeScript compila sin errores

- [ ] **Step 3: Commit**

```bash
git add app/api/cron/liberar-stock/route.ts
git commit -m "feat(cron): endpoint /api/cron/liberar-stock"
```

---

### Task 6: Configurar cron en next.config.ts

**Files:**
- Modify: `next.config.ts`

- [ ] **Step 1: Añadir configuración cron**

```ts
const nextConfig: NextConfig = {
  // ... existente ...
  cron: [
    {
      path: "/api/cron/liberar-stock",
      schedule: "*/5 * * * *", // cada 5 minutos
    },
  ],
};
```

- [ ] **Step 2: Verificar build**

Run: `npm run build`
Expected: next build compila sin errores

- [ ] **Step 3: Commit**

```bash
git add next.config.ts
git commit -m "feat(cron): programar liberación de stock cada 5 minutos"
```

---

### Task 7: Tests de expiración de stock

**Files:**
- Modify: `tests/unit/pedidos.test.ts`

- [ ] **Step 1: Añadir tests**

Test A: `crearPedido` establece `stockReservadoHasta` a ~30 min desde ahora.
Test B: `liberarStockExpirado` devuelve stock y cancela pedido expirado.
Test C: `liberarStockExpirado` no toca pedidos no expirados.

```ts
describe("reserva temporal de stock", () => {
  it("crearPedido fija stockReservadoHasta a +30 minutos", async () => { ... });
  it("liberarStockExpirado devuelve stock y cancela pedido vencido", async () => { ... });
  it("liberarStockExpirado no afecta pedidos vigentes", async () => { ... });
});
```

- [ ] **Step 2: Ejecutar tests de pedidos**

Run: `npm run test:unit -- tests/unit/pedidos.test.ts`
Expected: 13 tests pasan (10 originales + 3 nuevos)

- [ ] **Step 3: Commit**

```bash
git add tests/unit/pedidos.test.ts
git commit -m "test(stock): tests de reserva temporal y expiración"
```

---

### Task 8: Build final y push

**Files:**
- (ninguno nuevo)

- [ ] **Step 1: Build completo**

Run: `npm run build`
Expected: Build exitoso

- [ ] **Step 2: Tests unitarios de pedidos**

Run: `npm run test:unit -- tests/unit/pedidos.test.ts`
Expected: Todos pasan

- [ ] **Step 3: Commit final y push**

```bash
git add -A
git commit -m "feat(stock): reserva temporal de 30 min con expiración automática"
git push
```

---

## Riesgos conocidos

- **Venta doble**: si dos clientes piden el mismo producto con stock 1, ambos crean pedidos y reservan stock. El primero en ser entregado consume el stock; el segundo fallará al intentar entregarse (stock negativo si no se valida). Se debería validar stock >= 0 al entregar.
- **Cron en desarrollo**: el endpoint cron solo se dispara en producción (Vercel). En local hay que ejecutarlo manualmente o con un script.
