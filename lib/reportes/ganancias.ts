/**
 * Ganancias (panel admin). PURO: sin BD ni next.
 * - Una venta es una línea de un pedido entregado y cuenta en su fecha de entrega.
 * - Ganancia = ingresos − costo, y sólo se calcula sobre líneas con costo
 *   conocido: un costo sin registrar no se toma por 0 (inflaría el margen).
 * - Margen = ganancia ÷ ingresos (con costo) × 100.
 */
import type { ProductoAdmin } from "@/lib/admin/tipos";
import { agruparVentas, claveCubo, claveDia, type Agrupacion, type Periodo } from "./agregados";

export interface LineaGanancia {
  slug: string;
  nombre: string;
  /** Nombre de la categoría; «Sin categoría» si el producto ya no existe. */
  categoria: string;
  cantidad: number;
  /** Precio unitario cobrado. */
  precioUsd: number;
  /** Costo unitario (instantánea del pedido o, si falta, el actual del producto). */
  costoUsd: number | null;
  /** Descuento de la Tarjeta Peache en la línea (se resta de los ingresos). */
  descuentoUsd?: number;
  entregadoEn: Date;
}

export interface Rentabilidad {
  unidades: number;
  /** Ingresos de todas las líneas. */
  ingresosUsd: number;
  /** Ingresos de las líneas con costo conocido (base del margen). */
  ingresosConCostoUsd: number;
  costoUsd: number;
  gananciaUsd: number;
  /** Porcentaje con 1 decimal; null si no hay ingresos con costo. */
  margen: number | null;
  /** Unidades vendidas sin costo registrado (fuera de ganancia y margen). */
  unidadesSinCosto: number;
}

const centimos = (n: number) => Math.round(n * 100) / 100;

/** Porcentaje con 1 decimal; null si la base es 0. */
export function margenPorcentaje(ganancia: number, base: number): number | null {
  return base === 0 ? null : Math.round((ganancia / base) * 1000) / 10;
}

function vacia(): Rentabilidad {
  return {
    unidades: 0,
    ingresosUsd: 0,
    ingresosConCostoUsd: 0,
    costoUsd: 0,
    gananciaUsd: 0,
    margen: null,
    unidadesSinCosto: 0,
  };
}

function sumar(r: Rentabilidad, l: LineaGanancia): void {
  const ingreso = l.cantidad * l.precioUsd - (l.descuentoUsd ?? 0);
  r.unidades += l.cantidad;
  r.ingresosUsd = centimos(r.ingresosUsd + ingreso);
  if (l.costoUsd === null) {
    r.unidadesSinCosto += l.cantidad;
    return;
  }
  r.ingresosConCostoUsd = centimos(r.ingresosConCostoUsd + ingreso);
  r.costoUsd = centimos(r.costoUsd + l.cantidad * l.costoUsd);
}

function cerrar(r: Rentabilidad): Rentabilidad {
  r.gananciaUsd = centimos(r.ingresosConCostoUsd - r.costoUsd);
  r.margen = margenPorcentaje(r.gananciaUsd, r.ingresosConCostoUsd);
  return r;
}

/** Líneas cuya entrega cae dentro del período (día de Cuba). */
export function lineasDelPeriodo<T extends { entregadoEn: Date }>(lineas: T[], periodo: Periodo): T[] {
  return lineas.filter((l) => {
    const dia = claveDia(l.entregadoEn);
    return dia >= periodo.desde && dia <= periodo.hasta;
  });
}

export function rentabilidad(lineas: LineaGanancia[]): Rentabilidad {
  const r = vacia();
  for (const l of lineas) sumar(r, l);
  return cerrar(r);
}

export interface FilaRentabilidad extends Rentabilidad {
  clave: string;
  nombre: string;
  /** Parte de la ganancia total, en % entero (puede ser negativa). */
  partePct: number;
}

function agrupar(lineas: LineaGanancia[], claveDe: (l: LineaGanancia) => [string, string]): FilaRentabilidad[] {
  const grupos = new Map<string, { nombre: string; r: Rentabilidad }>();
  for (const l of lineas) {
    const [clave, nombre] = claveDe(l);
    const g = grupos.get(clave) ?? { nombre, r: vacia() };
    sumar(g.r, l);
    grupos.set(clave, g);
  }
  const filas = [...grupos.entries()].map(([clave, g]) => ({ clave, nombre: g.nombre, ...cerrar(g.r) }));
  const total = filas.reduce((s, f) => s + f.gananciaUsd, 0);
  return filas
    .map((f) => ({ ...f, partePct: total === 0 ? 0 : Math.round((f.gananciaUsd / total) * 100) }))
    .sort(
      (a, b) =>
        b.gananciaUsd - a.gananciaUsd || b.ingresosUsd - a.ingresosUsd || a.nombre.localeCompare(b.nombre, "es"),
    );
}

/** Rentabilidad por producto, de más a menos ganancia. */
export function porProducto(lineas: LineaGanancia[]): FilaRentabilidad[] {
  return agrupar(lineas, (l) => [l.slug, l.nombre]);
}

/** Rentabilidad por categoría, de más a menos ganancia. */
export function porCategoria(lineas: LineaGanancia[]): FilaRentabilidad[] {
  return agrupar(lineas, (l) => [l.categoria, l.categoria]);
}

export interface CuboGanancia {
  clave: string;
  etiqueta: string;
  ingresosUsd: number;
  costoUsd: number;
  gananciaUsd: number;
  margen: number | null;
}

/** Ganancia por día / semana / mes del período, con los huecos a 0. */
export function gananciaPorCubo(lineas: LineaGanancia[], periodo: Periodo, agrupacion: Agrupacion): CuboGanancia[] {
  const etiquetas = agruparVentas([], periodo, agrupacion);
  const porClave = new Map(etiquetas.map((c) => [c.clave, vacia()]));
  for (const l of lineasDelPeriodo(lineas, periodo)) {
    const r = porClave.get(claveCubo(claveDia(l.entregadoEn), agrupacion));
    if (r) sumar(r, l);
  }
  return etiquetas.map((c) => {
    const r = cerrar(porClave.get(c.clave)!);
    return {
      clave: c.clave,
      etiqueta: c.etiqueta,
      ingresosUsd: r.ingresosUsd,
      costoUsd: r.costoUsd,
      gananciaUsd: r.gananciaUsd,
      margen: r.margen,
    };
  });
}

/* ------------------------------------------------ inventario (lo que hay en stock) */

export interface MargenProducto {
  id: string;
  nombre: string;
  precioUsd: number;
  costoUsd: number | null;
  /** Precio − costo; null sin costo. */
  gananciaUnidadUsd: number | null;
  margen: number | null;
  stock: number;
  /** Ganancia si se vende todo el stock al precio actual; null sin costo. */
  gananciaPotencialUsd: number | null;
}

export interface ResumenInventario {
  /** Lo invertido en el stock actual (costo × stock), sólo productos con costo. */
  inversionUsd: number;
  /** Lo que se cobraría vendiendo ese mismo stock. */
  ventaPotencialUsd: number;
  gananciaPotencialUsd: number;
  margen: number | null;
  productosSinCosto: number;
  productos: MargenProducto[];
}

/** Márgenes del catálogo visible (no ocultos), de más a menos ganancia potencial. */
export function margenesInventario(productos: ProductoAdmin[]): ResumenInventario {
  const filas: MargenProducto[] = productos
    .filter((p) => !p.oculto)
    .map((p) => {
      const gananciaUnidad = p.costoUsd === null ? null : centimos(p.precioUsd - p.costoUsd);
      return {
        id: p.id,
        nombre: p.nombre,
        precioUsd: p.precioUsd,
        costoUsd: p.costoUsd,
        gananciaUnidadUsd: gananciaUnidad,
        margen: gananciaUnidad === null ? null : margenPorcentaje(gananciaUnidad, p.precioUsd),
        stock: p.stock,
        gananciaPotencialUsd: gananciaUnidad === null ? null : centimos(gananciaUnidad * p.stock),
      };
    });

  let inversion = 0;
  let venta = 0;
  for (const f of filas) {
    if (f.costoUsd === null) continue;
    inversion += f.costoUsd * f.stock;
    venta += f.precioUsd * f.stock;
  }
  const gananciaPotencial = centimos(venta - inversion);
  return {
    inversionUsd: centimos(inversion),
    ventaPotencialUsd: centimos(venta),
    gananciaPotencialUsd: gananciaPotencial,
    margen: margenPorcentaje(gananciaPotencial, centimos(venta)),
    productosSinCosto: filas.filter((f) => f.costoUsd === null).length,
    productos: filas.sort(
      (a, b) =>
        (b.gananciaPotencialUsd ?? -Infinity) - (a.gananciaPotencialUsd ?? -Infinity) ||
        a.nombre.localeCompare(b.nombre, "es"),
    ),
  };
}
