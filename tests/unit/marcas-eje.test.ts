import { describe, expect, it } from "vitest";
import { marcasEje } from "@/components/dashboard/GraficoBarras";

describe("marcasEje (fechas visibles del eje X)", () => {
  it("muestra todas si caben", () => {
    expect([...marcasEje(5, 7)]).toEqual([0, 1, 2, 3, 4]);
  });

  it("30 días en móvil: como mucho 4 marcas, primera y última incluidas", () => {
    const m = [...marcasEje(30, 4)];
    expect(m.length).toBeLessThanOrEqual(4);
    expect(m[0]).toBe(0);
    expect(m.at(-1)).toBe(29);
  });

  it("no pega la última a la anterior", () => {
    // 14 días a paso 3 → 0,3,6,9,12; el 13 quedaría a 1 columna del 12.
    expect([...marcasEje(14, 7)]).toEqual([0, 3, 6, 9, 12]);
  });
});
