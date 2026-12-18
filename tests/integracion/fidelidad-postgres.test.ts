import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ajustarSellos, ErrorAjuste, guardarReglas, listarTarjetas, tarjetaDeCliente } from "@/lib/fidelidad/repositorio";
import { cambiarEstadoPedido, crearPedido, ErrorPedido, obtenerPedidoAdmin } from "@/lib/pedidos/repositorio";

/**
 * Integración de la Tarjeta Peache contra PostgreSQL real.
 * - Un cliente de prueba propio, borrado al final (cascada a sellos y premios).
 * - Reglas de prueba: 2 perfumes por tarjeta, 30 %. Se borran al terminar.
 * - Pide unidades del producto con más stock (otro que el de la suite de pedidos) y lo restaura.
 */

try {
  process.loadEnvFile(".env.local");
} catch {
  // sin .env.local la sonda de abajo omite la suite
}

let disponible = false;
if (process.env.DATABASE_URL) {
  const sondeo = new Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 3000 });
  try {
    await sondeo.query("SELECT 1 FROM fidelidad_premios LIMIT 1");
    disponible = true;
  } catch (error) {
    process.stderr.write(`\n⚠ Suite fidelidad Postgres OMITIDA — ${(error as Error).message}\n`);
  } finally {
    await sondeo.end();
  }
}

const marca = Date.now().toString(36);
const inicio = new Date();
let pool: Pool;
let cliente = "";
let adminId = "";
let producto = { slug: "", precio: 0, stockInicial: 0 };

const pedir = (cantidad: number, opciones: { usarPremio?: boolean; descuentoVisto?: number } = {}) =>
  crearPedido({
    usuarioId: cliente,
    lineas: [{ slug: producto.slug, cantidad, precioVisto: producto.precio }],
    clave: randomUUID(),
    ...opciones,
  });

const premios = async () =>
  (await pool.query<{ estado: string }>("SELECT estado FROM fidelidad_premios WHERE usuario_id = $1 ORDER BY ganado_en", [cliente])).rows.map(
    (r) => r.estado,
  );

beforeAll(async () => {
  if (!disponible) return;
  pool = new Pool({ connectionString: process.env.DATABASE_URL });
  cliente = (
    await pool.query<{ id: string }>(
      "INSERT INTO usuarios (email, password_hash, rol) VALUES ($1, 'x', 'cliente') RETURNING id",
      [`test-fidelidad-${marca}@ejemplo.cu`],
    )
  ).rows[0].id;
  adminId = (await pool.query<{ id: string }>("SELECT id FROM usuarios WHERE rol = 'admin' LIMIT 1")).rows[0].id;
  const { rows } = await pool.query<{ slug: string; precio_usd: string; stock: number }>(
    "SELECT slug, precio_usd, stock FROM productos WHERE NOT oculto AND estado = 'activo' AND stock >= 10 ORDER BY stock DESC, slug LIMIT 1 OFFSET 1",
  );
  producto = { slug: rows[0].slug, precio: Number(rows[0].precio_usd), stockInicial: rows[0].stock };
  await guardarReglas({ activo: true, perfumesPorTarjeta: 2, descuentoPct: 30, topeUsd: null, vigenciaMeses: 6 }, adminId);
});

afterAll(async () => {
  if (!disponible) return;
  await pool.query("DELETE FROM fidelidad_premios WHERE usuario_id = $1", [cliente]);
  await pool.query("DELETE FROM pedidos WHERE usuario_id = $1", [cliente]);
  await pool.query("DELETE FROM usuarios WHERE id = $1", [cliente]);
  await pool.query("DELETE FROM fidelidad_reglas WHERE creada_en >= $1", [inicio]);
  await pool.query("UPDATE productos SET stock = $2 WHERE slug = $1", [producto.slug, producto.stockInicial]);
  await pool.end();
});

describe.skipIf(!disponible)("Tarjeta Peache (PostgreSQL)", () => {
  const descuento = () => Math.round(producto.precio * 0.3 * 100) / 100;

  it("un pedido cancelado no suma; uno entregado suma un sello por perfume y completa la tarjeta", async () => {
    const cancelado = await pedir(2);
    await cambiarEstadoPedido(cancelado.numero, "cancelado", adminId);
    expect((await tarjetaDeCliente(cliente)).sellos).toBe(0);

    const { numero } = await pedir(3);
    await cambiarEstadoPedido(numero, "entregado", adminId);
    const tarjeta = await tarjetaDeCliente(cliente);
    expect(tarjeta.sellos).toBe(1); // 3 sellos − 2 de la tarjeta completa
    expect(tarjeta.disponibles).toHaveLength(1);
    expect(tarjeta.disponibles[0].descuentoPct).toBe(30);
    expect(tarjeta.disponibles[0].venceEn).not.toBeNull();
  });

  it("si el descuento cambió desde la revisión, avisa y no crea el pedido", async () => {
    await expect(pedir(1, { usarPremio: true, descuentoVisto: 0.01 })).rejects.toBeInstanceOf(ErrorPedido);
    expect(await premios()).toEqual(["disponible"]);
  });

  it("el premio se reserva al pedir y vuelve a la tarjeta si se cancela", async () => {
    const { numero } = await pedir(1, { usarPremio: true, descuentoVisto: descuento() });
    const pedido = await obtenerPedidoAdmin(numero);
    expect(pedido?.premio?.descuentoUsd).toBe(descuento());
    expect(pedido?.totalUsd).toBeCloseTo(producto.precio - descuento(), 2);
    expect(await premios()).toEqual(["reservado"]);

    // Un segundo pedido a la vez ya no lo encuentra.
    const segundo = await pedir(1, { usarPremio: true, descuentoVisto: 0 });
    expect((await obtenerPedidoAdmin(segundo.numero))?.premio).toBeNull();
    await cambiarEstadoPedido(segundo.numero, "cancelado", adminId);

    await cambiarEstadoPedido(numero, "cancelado", adminId);
    expect(await premios()).toEqual(["disponible"]);
  });

  it("al entregar, el premio queda usado y el perfume premiado no suma sello", async () => {
    const { numero } = await pedir(2, { usarPremio: true, descuentoVisto: descuento() });
    await cambiarEstadoPedido(numero, "entregado", adminId);
    expect(await premios()).toEqual(["usado", "disponible"]); // 1 + (2 − 1) = 2 sellos: tarjeta nueva
    expect((await tarjetaDeCliente(cliente)).sellos).toBe(0);
  });

  it("ajuste manual: suma con motivo, completa tarjetas y nunca deja el saldo negativo", async () => {
    const { premios: ganados } = await ajustarSellos(cliente, 3, "Venta por WhatsApp", adminId);
    expect(ganados).toBe(1);
    expect((await tarjetaDeCliente(cliente)).sellos).toBe(1);
    await expect(ajustarSellos(cliente, -2, "Corrección", adminId)).rejects.toBeInstanceOf(ErrorAjuste);
    const tarjeta = await tarjetaDeCliente(cliente);
    expect(tarjeta.movimientos.some((m) => m.tipo === "ajuste" && m.nota === "Venta por WhatsApp")).toBe(true);

    const fila = (await listarTarjetas()).find((t) => t.usuarioId === cliente);
    expect(fila).toMatchObject({ sellos: 1, disponibles: 2, reservados: 0 });
    expect(fila?.ultimoMovimiento).toBeInstanceOf(Date);
  });
});
