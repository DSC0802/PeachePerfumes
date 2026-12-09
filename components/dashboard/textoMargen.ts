import { formatearNumero } from "@/lib/moneda/formato";

/** 32.5 → «32,5 %»; null (sin costo) → «—». */
export function textoMargen(margen: number | null): string {
  return margen === null ? "—" : `${formatearNumero(margen, Number.isInteger(margen) ? 0 : 1)} %`;
}
