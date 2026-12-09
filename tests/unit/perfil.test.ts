import { describe, expect, it } from "vitest";
import {
  camposCompletados,
  fechaNacimientoValida,
  inicialesPerfil,
  telefonoValido,
  validarDatosPerfil,
} from "@/lib/perfil/datos";

const HOY = new Date(Date.UTC(2026, 11, 9));

function formulario(campos: Record<string, string | string[]>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(campos)) {
    for (const x of Array.isArray(v) ? v : [v]) fd.append(k, x);
  }
  return fd;
}

describe("perfil: validación", () => {
  it("acepta un perfil completo y normaliza espacios", () => {
    const r = validarDatosPerfil(
      formulario({
        nombre: "  Ana   María Pérez ",
        telefono: "+53 5 123 4567",
        fechaNacimiento: "1990-02-28",
        provincia: "La Habana",
        municipio: "Plaza",
        direccion: "Calle 23 #456\nentre F y G",
        referenciasEntrega: "Puerta verde",
        familias: ["floral", "amaderado", "floral", "inventada"],
      }),
      HOY,
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.datos.nombre).toBe("Ana María Pérez");
    expect(r.datos.direccion).toBe("Calle 23 #456\nentre F y G");
    expect(r.datos.familiasFavoritas).toEqual(["floral", "amaderado"]);
  });

  it("un formulario vacío guarda todo a null", () => {
    const r = validarDatosPerfil(formulario({}), HOY);
    expect(r).toEqual({
      ok: true,
      datos: {
        nombre: null,
        telefono: null,
        fechaNacimiento: null,
        provincia: null,
        municipio: null,
        direccion: null,
        referenciasEntrega: null,
        familiasFavoritas: [],
      },
    });
  });

  it("marca teléfono, fecha y provincia inválidos", () => {
    const r = validarDatosPerfil(
      formulario({ telefono: "abc", fechaNacimiento: "2027-01-01", provincia: "Madrid" }),
      HOY,
    );
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(Object.keys(r.errores).sort()).toEqual(["fechaNacimiento", "provincia", "telefono"]);
  });

  it("fechas: rechaza días inexistentes y futuras", () => {
    expect(fechaNacimientoValida("2001-02-29", HOY)).toBe(false);
    expect(fechaNacimientoValida("2000-02-29", HOY)).toBe(true);
    expect(fechaNacimientoValida("2026-12-10", HOY)).toBe(false);
    expect(fechaNacimientoValida("1890-01-01", HOY)).toBe(false);
  });

  it("teléfonos de 8 a 15 cifras", () => {
    expect(telefonoValido("51234567")).toBe(true);
    expect(telefonoValido("+53 (5) 123-4567")).toBe(true);
    expect(telefonoValido("1234567")).toBe(false);
    expect(telefonoValido("+53 5 123 4567 ext 2")).toBe(false);
  });
});

describe("perfil: ficha", () => {
  it("iniciales", () => {
    expect(inicialesPerfil("Ana María Pérez", "a@b.cu")).toBe("AP");
    expect(inicialesPerfil("ana", "a@b.cu")).toBe("A");
    expect(inicialesPerfil(null, "zoe@b.cu")).toBe("Z");
  });

  it("progreso del perfil", () => {
    const base = {
      nombre: "Ana",
      telefono: null,
      fechaNacimiento: null,
      provincia: "La Habana",
      municipio: "Plaza",
      direccion: null,
      referenciasEntrega: null,
      familiasFavoritas: [],
    };
    expect(camposCompletados({ ...base, tieneFoto: true })).toEqual({ hechos: 2, total: 5 });
  });
});
