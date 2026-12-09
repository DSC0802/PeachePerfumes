import { describe, expect, it } from "vitest";
import { caben, marcasEje } from "@/components/dashboard/GraficoBarras";

describe("marcasEje (fechas visibles del eje X)", () => {
  it("muestra todas si caben", () => {
    expect([...marcasEje(5, 7)]).toEqual([0, 1, 2, 3, 4]);
  });

  it("30 días: como mucho 4 marcas, primera y última incluidas", () => {
    const m = [...marcasEje(30, 4)];
    expect(m.length).toBeLessThanOrEqual(4);
    expect(m[0]).toBe(0);
    expect(m.at(-1)).toBe(29);
  });

  it("la última sustituye a la anterior para no quedar pegada", () => {
    // 14 días a paso 3 → 0,3,6,9,12; el 13 quedaría a 1 columna del 12.
    expect([...marcasEje(14, 7)]).toEqual([0, 3, 6, 9, 13]);
    // 30 días a paso 5: 25 y 29 se montaban; queda 20 → 29.
    expect([...marcasEje(30, 7)]).toEqual([0, 5, 10, 15, 20, 29]);
  });
});

describe("caben (rótulos que entran en un ancho)", () => {
  it("8 semanas «19/10» caben en un móvil; 30 días no", () => {
    expect(caben(320, 5)).toBeGreaterThanOrEqual(8);
    expect(caben(320, 5)).toBeLessThan(30);
  });

  it("importes largos («320,00 USD») caben pocos", () => {
    expect(caben(320, 10)).toBeLessThan(5);
  });
});
