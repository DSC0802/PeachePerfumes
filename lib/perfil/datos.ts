/**
 * Perfil del cliente: tipos, listas y validación PURA (sin BD ni next),
 * para que la usen el servidor, el formulario y los tests unitarios.
 */
import type { FamiliaOlfativa } from "@/lib/catalogo/tipos";

/** Provincias de Cuba (división vigente desde 2011) + municipio especial. */
export const PROVINCIAS_CUBA = [
  "Pinar del Río",
  "Artemisa",
  "La Habana",
  "Mayabeque",
  "Matanzas",
  "Cienfuegos",
  "Villa Clara",
  "Sancti Spíritus",
  "Ciego de Ávila",
  "Camagüey",
  "Las Tunas",
  "Holguín",
  "Granma",
  "Santiago de Cuba",
  "Guantánamo",
  "Isla de la Juventud",
] as const;

export const FAMILIAS_PERFIL: readonly { slug: FamiliaOlfativa; nombre: string }[] = [
  { slug: "floral", nombre: "Floral" },
  { slug: "amaderado", nombre: "Amaderado" },
  { slug: "citrico", nombre: "Cítrico" },
  { slug: "oriental", nombre: "Oriental" },
  { slug: "frutal", nombre: "Frutal" },
  { slug: "acuatico", nombre: "Acuático" },
  { slug: "gourmand", nombre: "Gourmand" },
];

export const LIMITES_PERFIL = {
  nombre: 80,
  telefono: 30,
  municipio: 60,
  direccion: 200,
  referencias: 200,
} as const;

/** Lo que el cliente edita en «Mis datos» (todo opcional). */
export interface DatosPerfil {
  nombre: string | null;
  telefono: string | null;
  fechaNacimiento: string | null; // AAAA-MM-DD
  provincia: string | null;
  municipio: string | null;
  direccion: string | null;
  referenciasEntrega: string | null;
  familiasFavoritas: FamiliaOlfativa[];
}

export type CampoPerfil =
  | "nombre"
  | "telefono"
  | "fechaNacimiento"
  | "provincia"
  | "municipio"
  | "direccion"
  | "referenciasEntrega";

export type ErroresPerfil = Partial<Record<CampoPerfil, string>>;

export type ResultadoValidacionPerfil =
  | { ok: true; datos: DatosPerfil }
  | { ok: false; errores: ErroresPerfil };

function texto(valor: FormDataEntryValue | null): string {
  return typeof valor === "string" ? valor.trim().replace(/\s+/g, " ") : "";
}

/** Fecha AAAA-MM-DD real, en el pasado y con edad entre 0 y 120 años. */
export function fechaNacimientoValida(valor: string, hoy = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const [a, m, d] = valor.split("-").map(Number);
  const fecha = new Date(Date.UTC(a, m - 1, d));
  if (
    fecha.getUTCFullYear() !== a ||
    fecha.getUTCMonth() !== m - 1 ||
    fecha.getUTCDate() !== d
  ) {
    return false;
  }
  const limiteInferior = Date.UTC(hoy.getUTCFullYear() - 120, hoy.getUTCMonth(), hoy.getUTCDate());
  return fecha.getTime() <= hoy.getTime() && fecha.getTime() >= limiteInferior;
}

/** Teléfono: dígitos con +, espacios, guiones o paréntesis; 8–15 dígitos. */
export function telefonoValido(valor: string): boolean {
  if (!/^\+?[\d\s()-]+$/.test(valor)) return false;
  const digitos = valor.replace(/\D/g, "").length;
  return digitos >= 8 && digitos <= 15;
}

export function validarDatosPerfil(
  formData: FormData,
  hoy = new Date(),
): ResultadoValidacionPerfil {
  const errores: ErroresPerfil = {};

  const nombre = texto(formData.get("nombre"));
  if (nombre.length > LIMITES_PERFIL.nombre) {
    errores.nombre = `Escribe como máximo ${LIMITES_PERFIL.nombre} caracteres.`;
  }

  const telefono = texto(formData.get("telefono"));
  if (telefono && (telefono.length > LIMITES_PERFIL.telefono || !telefonoValido(telefono))) {
    errores.telefono = "Escribe un número con 8 a 15 cifras, por ejemplo +53 5 123 4567.";
  }

  const fechaNacimiento = texto(formData.get("fechaNacimiento"));
  if (fechaNacimiento && !fechaNacimientoValida(fechaNacimiento, hoy)) {
    errores.fechaNacimiento = "Revisa la fecha: tiene que ser un día real y ya pasado.";
  }

  const provincia = texto(formData.get("provincia"));
  if (provincia && !(PROVINCIAS_CUBA as readonly string[]).includes(provincia)) {
    errores.provincia = "Elige una provincia de la lista.";
  }

  const municipio = texto(formData.get("municipio"));
  if (municipio.length > LIMITES_PERFIL.municipio) {
    errores.municipio = `Escribe como máximo ${LIMITES_PERFIL.municipio} caracteres.`;
  }

  // La dirección conserva los saltos de línea que el cliente escriba.
  const direccionRaw = formData.get("direccion");
  const direccion = typeof direccionRaw === "string" ? direccionRaw.trim() : "";
  if (direccion.length > LIMITES_PERFIL.direccion) {
    errores.direccion = `Escribe como máximo ${LIMITES_PERFIL.direccion} caracteres.`;
  }

  const referencias = texto(formData.get("referenciasEntrega"));
  if (referencias.length > LIMITES_PERFIL.referencias) {
    errores.referenciasEntrega = `Escribe como máximo ${LIMITES_PERFIL.referencias} caracteres.`;
  }

  const validas = new Set(FAMILIAS_PERFIL.map((f) => f.slug));
  const familiasFavoritas = [
    ...new Set(
      formData
        .getAll("familias")
        .filter((v): v is string => typeof v === "string")
        .filter((v): v is FamiliaOlfativa => validas.has(v as FamiliaOlfativa)),
    ),
  ];

  if (Object.keys(errores).length > 0) return { ok: false, errores };

  return {
    ok: true,
    datos: {
      nombre: nombre || null,
      telefono: telefono || null,
      fechaNacimiento: fechaNacimiento || null,
      provincia: provincia || null,
      municipio: municipio || null,
      direccion: direccion || null,
      referenciasEntrega: referencias || null,
      familiasFavoritas,
    },
  };
}

/** Iniciales para el avatar sin foto: «Ana Pérez» → «AP»; sin nombre, la del email. */
export function inicialesPerfil(nombre: string | null, email: string): string {
  const partes = (nombre ?? "").trim().split(/\s+/).filter(Boolean);
  if (partes.length >= 2) return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
  if (partes.length === 1) return partes[0][0].toUpperCase();
  return (email[0] ?? "?").toUpperCase();
}

/** Porcentaje de perfil completado (para invitar a terminarlo). */
export function camposCompletados(
  datos: DatosPerfil & { tieneFoto: boolean },
): { hechos: number; total: number } {
  const lista = [
    datos.tieneFoto,
    Boolean(datos.nombre),
    Boolean(datos.telefono),
    Boolean(datos.provincia && datos.municipio && datos.direccion),
    datos.familiasFavoritas.length > 0,
  ];
  return { hechos: lista.filter(Boolean).length, total: lista.length };
}
