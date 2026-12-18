/**
 * Tarjeta Peache (fidelidad). PURO: sin BD ni next; lo usan servidor, cliente y tests.
 * - Cada perfume de un pedido ENTREGADO suma un sello (el cobro es al recibir).
 * - Con `perfumesPorTarjeta` sellos se gana un premio: `descuentoPct` % en UN
 *   perfume del pedido siguiente, el de menor precio, hasta `topeUsd` si hay tope.
 * - El perfume premiado no suma sello.
 */

export interface ReglasFidelidad {
  activo: boolean;
  perfumesPorTarjeta: number;
  descuentoPct: number;
  /** null = sin tope. */
  topeUsd: number | null;
  /** null = el premio no vence. */
  vigenciaMeses: number | null;
}

/** Hasta que el admin guarde reglas, el programa está apagado (decisión del cliente: 4 → 30 %, vence a 6 meses). */
export const REGLAS_POR_DEFECTO: ReglasFidelidad = {
  activo: false,
  perfumesPorTarjeta: 4,
  descuentoPct: 30,
  topeUsd: null,
  vigenciaMeses: 6,
};

export const LIMITES = {
  perfumes: { min: 2, max: 20 },
  pct: { min: 1, max: 90 },
  meses: { min: 1, max: 36 },
  topeMax: 10000,
} as const;

/** Si un premio reservado vuelve tras cancelar ya vencido, se le dan estos días más. */
export const DIAS_GRACIA_DEVOLUCION = 30;

/** Premio aplicable: lo que se congeló al ganarlo. */
export interface PremioAplicable {
  descuentoPct: number;
  topeUsd: number | null;
}

export interface LineaParaPremio {
  slug: string;
  nombre: string;
  precioUsd: number;
  cantidad: number;
}

export interface DescuentoAplicado {
  slug: string;
  nombre: string;
  descuentoPct: number;
  descuentoUsd: number;
  /** El tope recortó el descuento. */
  conTope: boolean;
}

const centimos = (n: number) => Math.round(n * 100) / 100;

/**
 * Descuento de un premio sobre las líneas de un pedido: una unidad del
 * perfume de menor precio (empate: el primero por nombre, para ser estable).
 */
export function calcularDescuento(lineas: LineaParaPremio[], premio: PremioAplicable): DescuentoAplicado | null {
  const candidatas = lineas.filter((l) => l.cantidad > 0 && l.precioUsd > 0);
  if (candidatas.length === 0) return null;
  const linea = [...candidatas].sort(
    (a, b) => a.precioUsd - b.precioUsd || a.nombre.localeCompare(b.nombre, "es") || a.slug.localeCompare(b.slug),
  )[0];
  const bruto = centimos((linea.precioUsd * premio.descuentoPct) / 100);
  const conTope = premio.topeUsd !== null && bruto > premio.topeUsd;
  const descuentoUsd = conTope ? centimos(premio.topeUsd as number) : bruto;
  if (descuentoUsd <= 0) return null;
  return { slug: linea.slug, nombre: linea.nombre, descuentoPct: premio.descuentoPct, descuentoUsd, conTope };
}

/** Sellos que suma un pedido entregado: sus perfumes menos el premiado, si lo hubo. */
export function sellosDePedido(lineas: { cantidad: number }[], conPremio: boolean): number {
  const unidades = lineas.reduce((s, l) => s + Math.max(0, l.cantidad), 0);
  return Math.max(0, unidades - (conPremio ? 1 : 0));
}

/** Cuántas tarjetas se completan con un saldo, y el saldo que queda en la nueva. */
export function completarTarjetas(saldo: number, perfumesPorTarjeta: number): { premios: number; resto: number } {
  if (perfumesPorTarjeta < 1 || saldo < perfumesPorTarjeta) return { premios: 0, resto: Math.max(0, saldo) };
  return { premios: Math.floor(saldo / perfumesPorTarjeta), resto: saldo % perfumesPorTarjeta };
}

/** Fecha de vencimiento de un premio ganado en `desde`; null si no vence. */
export function fechaVencimiento(desde: Date, meses: number | null): Date | null {
  if (meses === null) return null;
  const d = new Date(desde);
  d.setMonth(d.getMonth() + meses);
  return d;
}

export function premioVigente(venceEn: Date | null, ahora = new Date()): boolean {
  return venceEn === null || venceEn.getTime() > ahora.getTime();
}

export type ResultadoReglas = { ok: true; reglas: ReglasFidelidad } | { ok: false; errores: Partial<Record<keyof ReglasFidelidad, string>> };

/** Valida el formulario del panel (texto crudo de FormData). */
export function validarReglas(entrada: {
  activo: unknown;
  perfumesPorTarjeta: unknown;
  descuentoPct: unknown;
  topeUsd: unknown;
  vigenciaMeses: unknown;
}): ResultadoReglas {
  const errores: Partial<Record<keyof ReglasFidelidad, string>> = {};
  const entero = (v: unknown) => (typeof v === "string" && /^\d+$/.test(v.trim()) ? Number(v.trim()) : NaN);

  const perfumes = entero(entrada.perfumesPorTarjeta);
  if (!(perfumes >= LIMITES.perfumes.min && perfumes <= LIMITES.perfumes.max)) {
    errores.perfumesPorTarjeta = `Elige entre ${LIMITES.perfumes.min} y ${LIMITES.perfumes.max} perfumes.`;
  }
  const pct = entero(entrada.descuentoPct);
  if (!(pct >= LIMITES.pct.min && pct <= LIMITES.pct.max)) {
    errores.descuentoPct = `El descuento va del ${LIMITES.pct.min} al ${LIMITES.pct.max} %.`;
  }

  let topeUsd: number | null = null;
  const topeTexto = typeof entrada.topeUsd === "string" ? entrada.topeUsd.trim().replace(",", ".") : "";
  if (topeTexto) {
    const tope = /^\d+(\.\d{1,2})?$/.test(topeTexto) ? Number(topeTexto) : NaN;
    if (!(tope > 0 && tope <= LIMITES.topeMax)) errores.topeUsd = "Escribe un importe en USD, p. ej. 25 o 25.50, o déjalo vacío.";
    else topeUsd = tope;
  }

  let vigenciaMeses: number | null = null;
  const mesesTexto = typeof entrada.vigenciaMeses === "string" ? entrada.vigenciaMeses.trim() : "";
  if (mesesTexto && mesesTexto !== "nunca") {
    const meses = entero(mesesTexto);
    if (!(meses >= LIMITES.meses.min && meses <= LIMITES.meses.max)) errores.vigenciaMeses = "Elige cuándo vence el premio.";
    else vigenciaMeses = meses;
  }

  if (Object.keys(errores).length > 0) return { ok: false, errores };
  return {
    ok: true,
    reglas: {
      activo: entrada.activo === "on" || entrada.activo === "1" || entrada.activo === true,
      perfumesPorTarjeta: perfumes,
      descuentoPct: pct,
      topeUsd,
      vigenciaMeses,
    },
  };
}

/** «Compra 4 perfumes y el siguiente lleva un 30 % menos.» */
export function fraseRegla(r: Pick<ReglasFidelidad, "perfumesPorTarjeta" | "descuentoPct">): string {
  return `Compra ${r.perfumesPorTarjeta} perfumes y el siguiente lleva un ${r.descuentoPct} % menos.`;
}
