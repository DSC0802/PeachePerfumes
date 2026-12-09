import { and, count, eq, ne } from "drizzle-orm";
import {
  avataresUsuario,
  pedidos,
  sesiones,
  usuarios,
} from "../../db/schema";
import { obtenerBase } from "../auth/base";
import { hashearToken } from "../auth/sesiones";
import type { FamiliaOlfativa } from "../catalogo/tipos";
import type { DatosPerfil } from "./datos";

export interface PerfilCompleto extends DatosPerfil {
  id: string;
  email: string;
  creadoEn: Date;
  /** Marca de tiempo de la foto (para romper la caché), o null sin foto. */
  fotoActualizadaEn: Date | null;
  pedidos: number;
}

export async function obtenerPerfil(usuarioId: string): Promise<PerfilCompleto | null> {
  const db = obtenerBase();
  const [fila] = await db
    .select({
      id: usuarios.id,
      email: usuarios.email,
      nombre: usuarios.nombre,
      telefono: usuarios.telefono,
      fechaNacimiento: usuarios.fechaNacimiento,
      provincia: usuarios.provincia,
      municipio: usuarios.municipio,
      direccion: usuarios.direccion,
      referenciasEntrega: usuarios.referenciasEntrega,
      familiasFavoritas: usuarios.familiasFavoritas,
      creadoEn: usuarios.creadoEn,
      fotoActualizadaEn: avataresUsuario.actualizadoEn,
    })
    .from(usuarios)
    .leftJoin(avataresUsuario, eq(avataresUsuario.usuarioId, usuarios.id))
    .where(eq(usuarios.id, usuarioId))
    .limit(1);
  if (!fila) return null;

  const [{ total }] = await db
    .select({ total: count() })
    .from(pedidos)
    .where(eq(pedidos.usuarioId, usuarioId));

  return {
    ...fila,
    familiasFavoritas: (fila.familiasFavoritas ?? []) as FamiliaOlfativa[],
    pedidos: Number(total),
  };
}

export async function guardarDatosPerfil(usuarioId: string, datos: DatosPerfil): Promise<void> {
  await obtenerBase()
    .update(usuarios)
    .set({ ...datos, actualizadoEn: new Date() })
    .where(eq(usuarios.id, usuarioId));
}

export async function guardarAvatar(
  usuarioId: string,
  datos: Buffer,
  tipo: string,
): Promise<void> {
  const ahora = new Date();
  await obtenerBase()
    .insert(avataresUsuario)
    .values({ usuarioId, datos, tipo, actualizadoEn: ahora })
    .onConflictDoUpdate({
      target: avataresUsuario.usuarioId,
      set: { datos, tipo, actualizadoEn: ahora },
    });
}

export async function borrarAvatar(usuarioId: string): Promise<void> {
  await obtenerBase().delete(avataresUsuario).where(eq(avataresUsuario.usuarioId, usuarioId));
}

export async function leerAvatar(
  usuarioId: string,
): Promise<{ datos: Buffer; tipo: string } | null> {
  const [fila] = await obtenerBase()
    .select({ datos: avataresUsuario.datos, tipo: avataresUsuario.tipo })
    .from(avataresUsuario)
    .where(eq(avataresUsuario.usuarioId, usuarioId))
    .limit(1);
  return fila ?? null;
}

export async function leerHashContrasena(usuarioId: string): Promise<string | null> {
  const [fila] = await obtenerBase()
    .select({ hash: usuarios.passwordHash })
    .from(usuarios)
    .where(eq(usuarios.id, usuarioId))
    .limit(1);
  return fila?.hash ?? null;
}

/**
 * Cambia la contraseña y cierra las demás sesiones abiertas del cliente
 * (otros móviles u ordenadores); la sesión actual sigue abierta.
 */
export async function cambiarHashContrasena(
  usuarioId: string,
  nuevoHash: string,
  tokenActual: string,
): Promise<void> {
  const db = obtenerBase();
  await db
    .update(usuarios)
    .set({ passwordHash: nuevoHash, actualizadoEn: new Date() })
    .where(eq(usuarios.id, usuarioId));
  await db
    .delete(sesiones)
    .where(
      and(eq(sesiones.usuarioId, usuarioId), ne(sesiones.tokenHash, hashearToken(tokenActual))),
    );
}
