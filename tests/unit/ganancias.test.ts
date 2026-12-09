import { describe, expect, it } from "vitest";
import type { ProductoAdmin } from "@/lib/admin/tipos";
import type { Periodo } from "@/lib/reportes/agregados";
import {
  gananciaPorCubo,
  lineasDelPeriodo,
  margenesInventario,
  margenPorcentaje,
  porCategoria,
  porProducto,
  rentabilidad,
  type LineaGanancia,
} from "@/lib/reportes/ganancias";

// 15:00 UTC = 10:00/11:00 en Cuba: el mismo día en ambas zonas.
const dia = (clave: string) => new Date(`${clave}T15:00:00Z`);

function linea(parcial: Partial<LineaGanancia>): LineaGanancia {
  return {
    slug: "a",
    nombre: "A",
    categoria: "Ella",
    cantidad: 1,
    precioUsd: 100,
    costoUsd: 60,
    entregadoEn: dia("2026-12-02"),
    ...parcial,
  };
}

const periodo: Periodo = { clave: "personalizado", desde: "2026-12-01", hasta: "2026-12-07" };

describe("rentabilidad", () => {
  it("ganancia = ingresos − costo y margen sobre ingresos", () => {
    const r = rentabilidad([linea({ cantidad: 2 }), linea({ slug: "b", precioUsd: 50, costoUsd: 20 })]);
    expect(r).toMatchObject({ unidades: 3, ingresosUsd: 250, costoUsd: 140, gananciaUsd: 110, margen: 44 });
  });

  it("las líneas sin costo cuentan en ingresos pero no en ganancia ni margen", () => {
    const r = rentabilidad([linea({}), linea({ slug: "b", cantidad: 3, costoUsd: null })]);
    expect(r).toMatchObject({
      ingresosUsd: 400,
      ingresosConCostoUsd: 100,
      gananciaUsd: 40,
      margen: 40,
      unidadesSinCosto: 3,
    });
  });

  it("sin ventas: todo a 0 y margen null", () => {
    expect(rentabilidad([])).toMatchObject({ gananciaUsd: 0, margen: null });
  });

  it("vender por debajo del costo da pérdida (negativa)", () => {
    expect(rentabilidad([linea({ precioUsd: 40, costoUsd: 50 })])).toMatchObject({ gananciaUsd: -10, margen: -25 });
  });

  it("margenPorcentaje redondea a 1 decimal", () => {
    expect(margenPorcentaje(1, 3)).toBe(33.3);
    expect(margenPorcentaje(5, 0)).toBeNull();
  });
});

describe("agrupaciones", () => {
  const lineas = [
    linea({ slug: "a", nombre: "A", categoria: "Ella", cantidad: 1 }), // +40
    linea({ slug: "b", nombre: "B", categoria: "Él", precioUsd: 80, costoUsd: 20 }), // +60
    linea({ slug: "a", nombre: "A", categoria: "Ella", cantidad: 1 }), // +40
  ];

  it("por producto, de más a menos ganancia, con su parte del total", () => {
    const filas = porProducto(lineas);
    expect(filas.map((f) => [f.clave, f.gananciaUsd, f.partePct])).toEqual([
      ["a", 80, 57],
      ["b", 60, 43],
    ]);
  });

  it("por categoría", () => {
    expect(porCategoria(lineas).map((f) => [f.nombre, f.unidades, f.margen])).toEqual([
      ["Ella", 2, 40],
      ["Él", 1, 75],
    ]);
  });

  it("filtra por período y reparte por día con huecos a 0", () => {
    const fuera = linea({ entregadoEn: dia("2026-12-09") });
    expect(lineasDelPeriodo([...lineas, fuera], periodo)).toHaveLength(3);
    const cubos = gananciaPorCubo([...lineas, linea({ entregadoEn: dia("2026-12-05") }), fuera], periodo, "dia");
    expect(cubos).toHaveLength(7);
    expect(cubos.find((c) => c.clave === "2026-12-02")?.gananciaUsd).toBe(140);
    expect(cubos.find((c) => c.clave === "2026-12-05")?.gananciaUsd).toBe(40);
    expect(cubos.find((c) => c.clave === "2026-12-03")?.margen).toBeNull();
  });
});

describe("margenesInventario", () => {
  const base = { oculto: false, stock: 10, costoUsd: null } as const;
  const p = (parcial: Partial<ProductoAdmin>) =>
    ({ id: parcial.nombre, nombre: "X", precioUsd: 100, ...base, ...parcial }) as ProductoAdmin;

  it("ganancia potencial = (precio − costo) × stock; ignora ocultos y cuenta los sin costo", () => {
    const r = margenesInventario([
      p({ nombre: "Con costo", costoUsd: 70 }),
      p({ nombre: "Sin costo" }),
      p({ nombre: "Oculto", costoUsd: 1, oculto: true }),
    ]);
    expect(r).toMatchObject({
      inversionUsd: 700,
      ventaPotencialUsd: 1000,
      gananciaPotencialUsd: 300,
      margen: 30,
      productosSinCosto: 1,
    });
    expect(r.productos.map((f) => [f.nombre, f.gananciaUnidadUsd, f.margen])).toEqual([
      ["Con costo", 30, 30],
      ["Sin costo", null, null],
    ]);
  });
});
