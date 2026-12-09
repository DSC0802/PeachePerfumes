"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { NOMBRE_COOKIE } from "../auth/constantes";
import { buscarSesionValida } from "../auth/sesiones";
import { hashContrasena, longitudClaveValida, verificarContrasena } from "../auth/contrasena";
import { LONGITUD_MAXIMA, LONGITUD_MINIMA } from "../auth/contrasena";
import { detectarTipoImagen, TIPOS_CONTENIDO } from "../admin/imagenes";
import { validarDatosPerfil, type ErroresPerfil } from "./datos";
import {
  borrarAvatar,
  cambiarHashContrasena,
  guardarAvatar,
  guardarDatosPerfil,
  leerHashContrasena,
} from "./repositorio";

/** La foto llega ya recortada a 512 px desde el navegador; 4 MB cubre el caso sin recorte. */
const TAMANO_MAXIMO_FOTO = 4 * 1024 * 1024;

async function sesionObligatoria() {
  const token = (await cookies()).get(NOMBRE_COOKIE)?.value;
  if (!token) redirect("/login?next=/perfil");
  const usuario = await buscarSesionValida(token);
  if (!usuario) redirect("/login?next=/perfil&aviso=expirada");
  return { usuario, token };
}

/* ----------------------------- Mis datos ----------------------------- */

export interface EstadoDatosPerfil {
  errores?: ErroresPerfil;
  guardado?: boolean;
  /** Cambia en cada envío correcto para que el aviso se anuncie de nuevo. */
  marca?: number;
}

export async function guardarPerfil(
  _estado: EstadoDatosPerfil,
  formData: FormData,
): Promise<EstadoDatosPerfil> {
  const { usuario } = await sesionObligatoria();
  const resultado = validarDatosPerfil(formData);
  if (!resultado.ok) return { errores: resultado.errores };

  await guardarDatosPerfil(usuario.id, resultado.datos);
  revalidatePath("/perfil");
  revalidatePath("/", "layout");
  return { guardado: true, marca: Date.now() };
}

/* ------------------------------- Foto -------------------------------- */

export interface EstadoFoto {
  error?: string;
  ok?: "subida" | "quitada";
  marca?: number;
}

export async function subirFotoPerfil(formData: FormData): Promise<EstadoFoto> {
  const { usuario } = await sesionObligatoria();
  const archivo = formData.get("foto");
  if (!(archivo instanceof File) || archivo.size === 0) {
    return { error: "Elige una foto para subirla." };
  }
  if (archivo.size > TAMANO_MAXIMO_FOTO) {
    return { error: "La foto pesa más de 4 MB. Elige otra o redúcela." };
  }
  const bytes = Buffer.from(await archivo.arrayBuffer());
  const extension = detectarTipoImagen(bytes);
  if (!extension) {
    return { error: "Ese archivo no es una foto JPG, PNG o WebP." };
  }
  await guardarAvatar(usuario.id, bytes, TIPOS_CONTENIDO[extension]);
  revalidatePath("/perfil");
  return { ok: "subida", marca: Date.now() };
}

export async function quitarFotoPerfil(): Promise<EstadoFoto> {
  const { usuario } = await sesionObligatoria();
  await borrarAvatar(usuario.id);
  revalidatePath("/perfil");
  return { ok: "quitada", marca: Date.now() };
}

/* ---------------------------- Contraseña ----------------------------- */

export interface EstadoContrasena {
  errores?: Partial<Record<"actual" | "nueva" | "repetida", string>>;
  guardado?: boolean;
  marca?: number;
}

export async function cambiarContrasena(
  _estado: EstadoContrasena,
  formData: FormData,
): Promise<EstadoContrasena> {
  const { usuario, token } = await sesionObligatoria();
  const actual = formData.get("actual")?.toString() ?? "";
  const nueva = formData.get("nueva")?.toString() ?? "";
  const repetida = formData.get("repetida")?.toString() ?? "";

  const errores: EstadoContrasena["errores"] = {};
  if (!actual) errores.actual = "Escribe tu contraseña actual.";
  if (!longitudClaveValida(nueva)) {
    errores.nueva = `Usa entre ${LONGITUD_MINIMA} y ${LONGITUD_MAXIMA} caracteres.`;
  } else if (nueva === actual) {
    errores.nueva = "La nueva contraseña tiene que ser distinta de la actual.";
  }
  if (!errores.nueva && repetida !== nueva) {
    errores.repetida = "No coincide con la nueva contraseña.";
  }
  if (Object.keys(errores).length > 0) return { errores };

  const hash = await leerHashContrasena(usuario.id);
  if (!hash || !(await verificarContrasena(actual, hash))) {
    return { errores: { actual: "La contraseña actual no es correcta." } };
  }

  await cambiarHashContrasena(usuario.id, await hashContrasena(nueva), token);
  return { guardado: true, marca: Date.now() };
}
