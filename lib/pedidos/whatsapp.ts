/**
 * Vale de WhatsApp (F3-D, decisión del cliente §1.5): el cliente abre su
 * WhatsApp con el pedido ya escrito y dirigido al número de la tienda.
 * Puro: sin BD ni next.
 */
import { usdACup } from "@/lib/moneda/conversion";
import { formatearImporte } from "@/lib/moneda/formato";

/** Número de la tienda en formato internacional, sólo dígitos (lo que pide wa.me). */
export function normalizarNumero(texto: string): string {
  return texto.replace(/[^\d]/g, "");
}

export type ResultadoNumero = { ok: true; numero: string } | { ok: false; error: string };

/** 8–15 dígitos (E.164 sin «+»). Ej.: 5355551234. */
export function validarNumero(texto: string): ResultadoNumero {
  const numero = normalizarNumero(texto);
  if (!numero) return { ok: false, error: "Escribe el número de WhatsApp de la tienda." };
  if (numero.length < 8 || numero.length > 15) {
    return {
      ok: false,
      error: "Escríbelo en formato internacional, con el código del país (p. ej. 53 5555 1234).",
    };
  }
  return { ok: true, numero };
}

export interface DatosVale {
  numeroPedido: number;
  cliente: string;
  lineas: { cantidad: number; nombre: string; tamano: string; precioUsd: number }[];
  totalUsd: number;
  /** Premio de la Tarjeta Peache restado del total (null = ninguno). */
  premio?: { descuentoPct: number; descuentoUsd: number; nombre: string } | null;
  /** Tasa vigente; null = sin CUP. */
  tasa: number | null;
  urlPedido: string;
}

export function formatearNumeroPedido(numero: number): string {
  return `Nº ${String(numero).padStart(4, "0")}`;
}

/** Texto del vale tal y como llega al WhatsApp de la tienda (formato WhatsApp con *negrita*). */
export function textoVale(datos: DatosVale): string {
  // cliente puede ser "Nombre Apellido" o "email@dominio.com"
  const esEmail = datos.cliente?.includes("@") ?? false;
  const primerNombre = esEmail ? null : datos.cliente?.trim().split(/\s+/)[0] ?? null;
  const presentacion = primerNombre ? `Soy ${primerNombre}` : `Soy ${datos.cliente}`;

  const lineas = datos.lineas.map(
    (l) =>
      `• ${l.cantidad} × ${l.nombre}${l.tamano ? ` (${l.tamano})` : ""} — ${formatearImporte(l.precioUsd * l.cantidad, "USD")}`,
  );

  const totalCup = datos.tasa !== null ? formatearImporte(usdACup(datos.totalUsd, datos.tasa), "CUP") : null;
  const total = totalCup
    ? `💰 *Total: ${formatearImporte(datos.totalUsd, "USD")}* (≈ ${totalCup} al cambio de hoy)`
    : `💰 *Total: ${formatearImporte(datos.totalUsd, "USD")}*`;

  return [
    "¡Hola, Peache Perfumes! 👋",
    `${presentacion} y quiero confirmar mi pedido:`,
    "",
    `🧾 *Pedido ${formatearNumeroPedido(datos.numeroPedido)}*`,
    ...lineas,
    ...(datos.premio
      ? [`🎁 Tarjeta Peache: −${formatearImporte(datos.premio.descuentoUsd, "USD")} (${datos.premio.descuentoPct} % en ${datos.premio.nombre})`]
      : []),
    "",
    total,
    "💵 Pago en efectivo al recibir",
    "",
    "🚚 ¿Cuándo y dónde coordinamos la entrega?",
    "",
    `Mi pedido: ${datos.urlPedido}`,
    // Si tenía nombre (no email), añadir la línea "Mi cuenta: email"
    // Como no tenemos el email separado aquí, solo lo añadimos si NO era email
    ...(!esEmail && primerNombre ? [`Mi cuenta: ${datos.cliente}`] : []),
    "",
    "¡Gracias! ✨",
  ].join("\n");
}

/** Enlace wa.me con el vale ya escrito. */
export function enlaceWhatsApp(numeroTienda: string, texto: string): string {
  return `https://wa.me/${normalizarNumero(numeroTienda)}?text=${encodeURIComponent(texto)}`;
}