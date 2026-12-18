import { describe, expect, it } from "vitest";
import {
  calcularDescuento,
  completarTarjetas,
  fechaVencimiento,
  fraseRegla,
  premioVigente,
  sellosDePedido,
  validarReglas,
} from "@/lib/fidelidad/reglas";
import { aplicarPremio, revisarCarrito, type ProductoActual } from "@/lib/pedidos/revision";
import { textoVale } from "@/lib/pedidos/whatsapp";
import { rentabilidad } from "@/lib/reportes/ganancias";
import { masVendidos } from "@/lib/reportes/agregados";

const linea = (slug: string, precioUsd: number, cantidad = 1) => ({ slug, nombre: slug, precioUsd, cantidad });

describe("Tarjeta Peache: descuento", () => {
  it("se aplica a una unidad del perfume de menor precio", () => {
    const d = calcularDescuento([linea("caro", 95), linea("barato", 60, 2)], { descuentoPct: 30, topeUsd: null });
    expect(d).toEqual({ slug: "barato", nombre: "barato", descuentoPct: 30, descuentoUsd: 18, conTope: false });
  });

  it("respeta el tope en USD", () => {
    const d = calcularDescuento([linea("a", 120)], { descuentoPct: 30, topeUsd: 25 });
    expect(d?.descuentoUsd).toBe(25);
    expect(d?.conTope).toBe(true);
  });

  it("sin líneas no hay descuento", () => {
    expect(calcularDescuento([], { descuentoPct: 30, topeUsd: null })).toBeNull();
  });

  it("redondea a céntimos", () => {
    expect(calcularDescuento([linea("a", 33.33)], { descuentoPct: 30, topeUsd: null })?.descuentoUsd).toBe(10);
  });
});

describe("Tarjeta Peache: sellos y tarjetas", () => {
  it("cada perfume suma un sello, menos el premiado", () => {
    expect(sellosDePedido([{ cantidad: 2 }, { cantidad: 1 }], false)).toBe(3);
    expect(sellosDePedido([{ cantidad: 2 }, { cantidad: 1 }], true)).toBe(2);
    expect(sellosDePedido([{ cantidad: 1 }], true)).toBe(0);
  });

  it("un pedido grande completa varias tarjetas y lo que sobra pasa a la nueva", () => {
    expect(completarTarjetas(9, 4)).toEqual({ premios: 2, resto: 1 });
    expect(completarTarjetas(3, 4)).toEqual({ premios: 0, resto: 3 });
    expect(completarTarjetas(4, 4)).toEqual({ premios: 1, resto: 0 });
  });

  it("el premio vence a los meses fijados, o nunca", () => {
    const desde = new Date("2026-12-09T12:00:00Z");
    expect(fechaVencimiento(desde, 6)?.toISOString().slice(0, 10)).toBe("2027-06-09");
    expect(fechaVencimiento(desde, null)).toBeNull();
    expect(premioVigente(null)).toBe(true);
    expect(premioVigente(new Date("2020-01-01"))).toBe(false);
  });

  it("frase para el cliente", () => {
    expect(fraseRegla({ perfumesPorTarjeta: 4, descuentoPct: 30 })).toBe("Compra 4 perfumes y el siguiente lleva un 30 % menos.");
  });
});

describe("Tarjeta Peache: reglas del panel", () => {
  it("acepta reglas válidas", () => {
    const r = validarReglas({ activo: "on", perfumesPorTarjeta: "4", descuentoPct: "30", topeUsd: "25,50", vigenciaMeses: "6" });
    expect(r).toEqual({ ok: true, reglas: { activo: true, perfumesPorTarjeta: 4, descuentoPct: 30, topeUsd: 25.5, vigenciaMeses: 6 } });
  });

  it("sin tope y sin vencimiento", () => {
    const r = validarReglas({ activo: undefined, perfumesPorTarjeta: "5", descuentoPct: "20", topeUsd: "", vigenciaMeses: "nunca" });
    expect(r).toEqual({ ok: true, reglas: { activo: false, perfumesPorTarjeta: 5, descuentoPct: 20, topeUsd: null, vigenciaMeses: null } });
  });

  it("rechaza valores fuera de rango", () => {
    const r = validarReglas({ activo: "on", perfumesPorTarjeta: "1", descuentoPct: "95", topeUsd: "abc", vigenciaMeses: "99" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errores).sort()).toEqual(["descuentoPct", "perfumesPorTarjeta", "topeUsd", "vigenciaMeses"]);
  });
});

describe("Tarjeta Peache en el pedido", () => {
  const actuales = new Map<string, ProductoActual>([
    ["a", { slug: "a", nombre: "A", marca: "M", tamano: "100 ml", precioUsd: 95, disponible: true, stock: 5 }],
    ["b", { slug: "b", nombre: "B", marca: "M", tamano: "50 ml", precioUsd: 60, disponible: true, stock: 5 }],
  ]);
  const vale = revisarCarrito(
    [
      { slug: "a", cantidad: 1, precioVisto: 95 },
      { slug: "b", cantidad: 1, precioVisto: 60 },
    ],
    actuales,
  );

  it("resta el premio del total y conserva el subtotal", () => {
    const conPremio = aplicarPremio(vale, { descuentoPct: 30, topeUsd: null });
    expect(conPremio.subtotalUsd).toBe(155);
    expect(conPremio.premio?.slug).toBe("b");
    expect(conPremio.totalUsd).toBe(137);
    expect(aplicarPremio(conPremio, null).totalUsd).toBe(155);
  });

  it("el vale de WhatsApp lleva la línea del premio", () => {
    const texto = textoVale({
      numeroPedido: 32,
      cliente: "Ana",
      lineas: [{ cantidad: 1, nombre: "B", tamano: "50 ml", precioUsd: 60 }],
      totalUsd: 42,
      premio: { descuentoPct: 30, descuentoUsd: 18, nombre: "B" },
      tasa: null,
      urlPedido: "http://x/pedidos/32",
    });
    expect(texto).toContain("Tarjeta Peache: −18,00");
    expect(texto).toContain("(30 % en B)");
  });

  it("Ganancias y más vendidos restan el descuento de la línea", () => {
    const entregadoEn = new Date("2026-12-01T15:00:00Z");
    const r = rentabilidad([
      { slug: "b", nombre: "B", categoria: "X", cantidad: 1, precioUsd: 60, costoUsd: 30, descuentoUsd: 18, entregadoEn },
    ]);
    expect(r.ingresosUsd).toBe(42);
    expect(r.gananciaUsd).toBe(12);
    expect(masVendidos([{ slug: "b", nombre: "B", cantidad: 2, precioUsd: 60, descuentoUsd: 18 }])[0].totalUsd).toBe(102);
  });
});
