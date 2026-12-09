/**
 * Lecturas de ventas en PostgreSQL (F3-E). Sólo servidor; comparte el pool
 * de identidad. Todo sale de pedidos / pedido_lineas / pedido_historial.
 */
import { and, count, eq, gte, inArray, lt, sql, sum } from "drizzle-orm";
import { categorias, pedidoHistorial, pedidoLineas, pedidos, productos, usuarios } from "../../db/schema";
import { obtenerBase } from "../auth/base";
import type { EstadoPedido } from "../pedidos/estados";
import type { LineaVendida, Venta } from "./agregados";
import type { LineaGanancia } from "./ganancias";

/** Pedidos entregados cuya entrega cae en el rango (instantes). */
export async function ventasEntregadas(rango: { desde: Date; hasta: Date }): Promise<{
  ventas: Venta[];
  lineas: (LineaVendida & { numero: number; entregadoEn: Date })[];
}> {
  const db = obtenerBase();
  const filas = await db
    .select({
      id: pedidos.id,
      numero: pedidos.numero,
      totalUsd: pedidos.totalUsd,
      entregadoEn: pedidoHistorial.creadoEn,
      email: usuarios.email,
    })
    .from(pedidos)
    .innerJoin(
      pedidoHistorial,
      and(eq(pedidoHistorial.pedidoId, pedidos.id), eq(pedidoHistorial.estado, "entregado")),
    )
    .innerJoin(usuarios, eq(pedidos.usuarioId, usuarios.id))
    .where(
      and(
        eq(pedidos.estado, "entregado"),
        gte(pedidoHistorial.creadoEn, rango.desde),
        lt(pedidoHistorial.creadoEn, rango.hasta),
      ),
    );
  if (filas.length === 0) return { ventas: [], lineas: [] };

  const lineas = await db
    .select({
      pedidoId: pedidoLineas.pedidoId,
      slug: pedidoLineas.slug,
      nombre: pedidoLineas.nombre,
      cantidad: pedidoLineas.cantidad,
      precioUsd: pedidoLineas.precioUsd,
      descuentoUsd: pedidoLineas.descuentoUsd,
    })
    .from(pedidoLineas)
    .where(inArray(pedidoLineas.pedidoId, filas.map((f) => f.id)));

  const unidadesPorPedido = new Map<string, number>();
  for (const l of lineas) unidadesPorPedido.set(l.pedidoId, (unidadesPorPedido.get(l.pedidoId) ?? 0) + l.cantidad);
  const porId = new Map(filas.map((f) => [f.id, f]));

  return {
    ventas: filas.map((f) => ({
      numero: f.numero,
      entregadoEn: f.entregadoEn,
      totalUsd: Number(f.totalUsd),
      unidades: unidadesPorPedido.get(f.id) ?? 0,
      cliente: f.email,
    })),
    lineas: lineas.map((l) => ({
      slug: l.slug,
      nombre: l.nombre,
      cantidad: l.cantidad,
      precioUsd: Number(l.precioUsd),
      descuentoUsd: Number(l.descuentoUsd),
      numero: porId.get(l.pedidoId)!.numero,
      entregadoEn: porId.get(l.pedidoId)!.entregadoEn,
    })),
  };
}

export interface RecuentoEstado {
  pedidos: number;
  totalUsd: number;
}

/** Cobrado / pendiente de cobro / cancelado (HU-57). Sin rango = todos los pedidos. */
export async function recuentoPorEstado(rango?: { desde: Date; hasta: Date }): Promise<{
  cobrado: RecuentoEstado;
  porCobrar: RecuentoEstado;
  cancelado: RecuentoEstado;
  sinConfirmar: number;
}> {
  const filas = await obtenerBase()
    .select({ estado: pedidos.estado, pedidos: count(), total: sum(pedidos.totalUsd) })
    .from(pedidos)
    .where(rango ? and(gte(pedidos.creadoEn, rango.desde), lt(pedidos.creadoEn, rango.hasta)) : undefined)
    .groupBy(pedidos.estado);

  const vacio = (): RecuentoEstado => ({ pedidos: 0, totalUsd: 0 });
  const resultado = { cobrado: vacio(), porCobrar: vacio(), cancelado: vacio(), sinConfirmar: 0 };
  for (const f of filas) {
    const estado = f.estado as EstadoPedido;
    const destino =
      estado === "entregado" ? resultado.cobrado : estado === "cancelado" ? resultado.cancelado : resultado.porCobrar;
    destino.pedidos += f.pedidos;
    destino.totalUsd = Math.round((destino.totalUsd + Number(f.total ?? 0)) * 100) / 100;
    if (estado === "pendiente") resultado.sinConfirmar = f.pedidos;
  }
  return resultado;
}

/**
 * Líneas de pedidos entregados en el rango, con su costo y categoría (Ganancias).
 * El costo es la instantánea guardada al pedir; los pedidos anteriores a que
 * existiera usan el costo actual del producto.
 */
export async function lineasConCosto(rango: { desde: Date; hasta: Date }): Promise<LineaGanancia[]> {
  const filas = await obtenerBase()
    .select({
      slug: pedidoLineas.slug,
      nombre: pedidoLineas.nombre,
      categoria: categorias.nombre,
      cantidad: pedidoLineas.cantidad,
      precioUsd: pedidoLineas.precioUsd,
      costoUsd: sql<string | null>`coalesce(${pedidoLineas.costoUsd}, ${productos.costoUsd})`,
      descuentoUsd: pedidoLineas.descuentoUsd,
      entregadoEn: pedidoHistorial.creadoEn,
    })
    .from(pedidoLineas)
    .innerJoin(pedidos, eq(pedidoLineas.pedidoId, pedidos.id))
    .innerJoin(
      pedidoHistorial,
      and(eq(pedidoHistorial.pedidoId, pedidos.id), eq(pedidoHistorial.estado, "entregado")),
    )
    .leftJoin(productos, eq(pedidoLineas.productoId, productos.id))
    .leftJoin(categorias, eq(productos.categoriaId, categorias.id))
    .where(
      and(
        eq(pedidos.estado, "entregado"),
        gte(pedidoHistorial.creadoEn, rango.desde),
        lt(pedidoHistorial.creadoEn, rango.hasta),
      ),
    );
  return filas.map((f) => ({
    slug: f.slug,
    nombre: f.nombre,
    categoria: f.categoria ?? "Sin categoría",
    cantidad: f.cantidad,
    precioUsd: Number(f.precioUsd),
    costoUsd: f.costoUsd === null ? null : Number(f.costoUsd),
    descuentoUsd: Number(f.descuentoUsd),
    entregadoEn: f.entregadoEn,
  }));
}
