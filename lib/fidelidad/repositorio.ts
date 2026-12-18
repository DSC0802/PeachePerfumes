/**
 * Tarjeta Peache en PostgreSQL. Sólo servidor; comparte el pool de identidad.
 * Los sellos son un libro de movimientos (el saldo es la suma) y los premios
 * guardan su descuento congelado. Todo cambio va en la transacción del pedido.
 */
import { and, asc, count, desc, eq, gt, gte, inArray, isNull, or, sql, sum } from "drizzle-orm";
import {
  fidelidadMovimientos,
  fidelidadPremios,
  fidelidadReglas,
  pedidoLineas,
  pedidos,
  usuarios,
} from "../../db/schema";
import { obtenerBase } from "../auth/base";
import {
  completarTarjetas,
  DIAS_GRACIA_DEVOLUCION,
  fechaVencimiento,
  REGLAS_POR_DEFECTO,
  sellosDePedido,
  type ReglasFidelidad,
} from "./reglas";

type Base = ReturnType<typeof obtenerBase>;
export type Tx = Parameters<Parameters<Base["transaction"]>[0]>[0];
type Conexion = Base | Tx;

/* ------------------------------------------------------------------ reglas */

function aReglas(fila: typeof fidelidadReglas.$inferSelect): ReglasFidelidad {
  return {
    activo: fila.activo,
    perfumesPorTarjeta: fila.perfumesPorTarjeta,
    descuentoPct: fila.descuentoPct,
    topeUsd: fila.topeUsd === null ? null : Number(fila.topeUsd),
    vigenciaMeses: fila.vigenciaMeses,
  };
}

/** Reglas vigentes (la fila más reciente); sin filas, el programa está apagado. */
export async function obtenerReglas(db: Conexion = obtenerBase()): Promise<ReglasFidelidad & { actualizadas: Date | null }> {
  const [fila] = await db.select().from(fidelidadReglas).orderBy(desc(fidelidadReglas.creadaEn)).limit(1);
  return fila ? { ...aReglas(fila), actualizadas: fila.creadaEn } : { ...REGLAS_POR_DEFECTO, actualizadas: null };
}

/**
 * Guarda una versión nueva de las reglas. Si el programa queda activo, quien
 * ya tenga sellos suficientes con el nuevo número gana su premio ahora.
 */
export async function guardarReglas(reglas: ReglasFidelidad, adminId: string): Promise<void> {
  await obtenerBase().transaction(async (tx) => {
    await tx.insert(fidelidadReglas).values({
      activo: reglas.activo,
      perfumesPorTarjeta: reglas.perfumesPorTarjeta,
      descuentoPct: reglas.descuentoPct,
      topeUsd: reglas.topeUsd === null ? null : reglas.topeUsd.toFixed(2),
      vigenciaMeses: reglas.vigenciaMeses,
      usuarioId: adminId,
    });
    if (!reglas.activo) return;
    const conSaldo = await tx
      .select({ usuarioId: fidelidadMovimientos.usuarioId })
      .from(fidelidadMovimientos)
      .groupBy(fidelidadMovimientos.usuarioId)
      .having(sql`sum(${fidelidadMovimientos.sellos}) >= ${reglas.perfumesPorTarjeta}`);
    for (const { usuarioId } of conSaldo) await generarPremios(tx, usuarioId, reglas);
  });
}

/* ------------------------------------------------------------ sellos/premios */

async function saldo(db: Conexion, usuarioId: string): Promise<number> {
  const [fila] = await db
    .select({ total: sum(fidelidadMovimientos.sellos) })
    .from(fidelidadMovimientos)
    .where(eq(fidelidadMovimientos.usuarioId, usuarioId));
  return Number(fila?.total ?? 0);
}

/** Serializa los cambios de tarjeta de un cliente dentro de la transacción. */
async function bloquearCliente(tx: Tx, usuarioId: string): Promise<void> {
  await tx.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.id, usuarioId)).for("update");
}

/** Convierte cada tarjeta completa en un premio con las reglas vigentes. */
async function generarPremios(tx: Tx, usuarioId: string, reglas: ReglasFidelidad, ahora = new Date()): Promise<number> {
  await bloquearCliente(tx, usuarioId);
  const { premios } = completarTarjetas(await saldo(tx, usuarioId), reglas.perfumesPorTarjeta);
  for (let i = 0; i < premios; i++) {
    const [premio] = await tx
      .insert(fidelidadPremios)
      .values({
        usuarioId,
        descuentoPct: reglas.descuentoPct,
        topeUsd: reglas.topeUsd === null ? null : reglas.topeUsd.toFixed(2),
        ganadoEn: ahora,
        venceEn: fechaVencimiento(ahora, reglas.vigenciaMeses),
      })
      .returning({ id: fidelidadPremios.id });
    await tx.insert(fidelidadMovimientos).values({
      usuarioId,
      tipo: "tarjeta",
      sellos: -reglas.perfumesPorTarjeta,
      premioId: premio.id,
    });
  }
  return premios;
}

const vigente = (ahora: Date) => or(isNull(fidelidadPremios.venceEn), gt(fidelidadPremios.venceEn, ahora));

export interface PremioCliente {
  id: string;
  descuentoPct: number;
  topeUsd: number | null;
  venceEn: Date | null;
}

function aPremio(f: typeof fidelidadPremios.$inferSelect): PremioCliente {
  return { id: f.id, descuentoPct: f.descuentoPct, topeUsd: f.topeUsd === null ? null : Number(f.topeUsd), venceEn: f.venceEn };
}

/** El premio que se usaría ahora: el disponible más antiguo y sin vencer. */
export async function premioDisponible(usuarioId: string, db: Conexion = obtenerBase(), bloquear = false): Promise<PremioCliente | null> {
  const ahora = new Date();
  const consulta = db
    .select()
    .from(fidelidadPremios)
    .where(and(eq(fidelidadPremios.usuarioId, usuarioId), eq(fidelidadPremios.estado, "disponible"), vigente(ahora)))
    .orderBy(asc(fidelidadPremios.ganadoEn))
    .limit(1);
  const [fila] = bloquear ? await consulta.for("update") : await consulta;
  return fila ? aPremio(fila) : null;
}

/** Reserva el premio para un pedido recién creado (dentro de su transacción). */
export async function reservarPremio(tx: Tx, premioId: string, pedidoId: string): Promise<void> {
  await tx
    .update(fidelidadPremios)
    .set({ estado: "reservado", pedidoId })
    .where(and(eq(fidelidadPremios.id, premioId), eq(fidelidadPremios.estado, "disponible")));
}

/**
 * Pedido entregado: el premio reservado pasa a usado y, si el programa está
 * activo, sus perfumes (menos el premiado) suman sellos. Idempotente por pedido.
 */
export async function alEntregarPedido(tx: Tx, pedido: { id: string; usuarioId: string }, ahora = new Date()): Promise<void> {
  const usados = await tx
    .update(fidelidadPremios)
    .set({ estado: "usado", usadoEn: ahora })
    .where(and(eq(fidelidadPremios.pedidoId, pedido.id), eq(fidelidadPremios.estado, "reservado")))
    .returning({ id: fidelidadPremios.id });

  const reglas = await obtenerReglas(tx);
  if (!reglas.activo) return;

  const lineas = await tx
    .select({ cantidad: pedidoLineas.cantidad, descuento: pedidoLineas.descuentoUsd })
    .from(pedidoLineas)
    .where(eq(pedidoLineas.pedidoId, pedido.id));
  const conPremio = usados.length > 0 || lineas.some((l) => Number(l.descuento) > 0);
  const sellos = sellosDePedido(lineas, conPremio);
  if (sellos === 0) return;

  await bloquearCliente(tx, pedido.usuarioId);
  const insertados = await tx
    .insert(fidelidadMovimientos)
    .values({ usuarioId: pedido.usuarioId, tipo: "pedido", sellos, pedidoId: pedido.id, creadoEn: ahora })
    .onConflictDoNothing()
    .returning({ id: fidelidadMovimientos.id });
  if (insertados.length > 0) await generarPremios(tx, pedido.usuarioId, reglas, ahora);
}

/** Pedido cancelado: su premio reservado vuelve a la tarjeta (con días de gracia si venció). */
export async function alCancelarPedido(tx: Tx, pedidoId: string, ahora = new Date()): Promise<void> {
  const gracia = new Date(ahora.getTime() + DIAS_GRACIA_DEVOLUCION * 86_400_000);
  await tx
    .update(fidelidadPremios)
    .set({
      estado: "disponible",
      pedidoId: null,
      venceEn: sql`case when ${fidelidadPremios.venceEn} is not null and ${fidelidadPremios.venceEn} < ${gracia} then ${gracia} else ${fidelidadPremios.venceEn} end`,
    })
    .where(and(eq(fidelidadPremios.pedidoId, pedidoId), eq(fidelidadPremios.estado, "reservado")));
}

/** Premio usado o reservado en un pedido (para mostrarlo en su detalle). */
export async function premioDePedido(pedidoId: string): Promise<{ descuentoPct: number } | null> {
  const [fila] = await obtenerBase()
    .select({ descuentoPct: fidelidadPremios.descuentoPct })
    .from(fidelidadPremios)
    .where(eq(fidelidadPremios.pedidoId, pedidoId))
    .limit(1);
  return fila ?? null;
}

/* ------------------------------------------------------------ ajuste manual */

export class ErrorAjuste extends Error {}

/**
 * Suma o quita sellos a mano (ventas fuera de la web, correcciones). El saldo
 * nunca baja de 0. Si completa la tarjeta y el programa está activo, gana el premio.
 */
export async function ajustarSellos(usuarioId: string, delta: number, nota: string, adminId: string): Promise<{ premios: number }> {
  return obtenerBase().transaction(async (tx) => {
    const [cliente] = await tx.select({ id: usuarios.id }).from(usuarios).where(and(eq(usuarios.id, usuarioId), eq(usuarios.rol, "cliente"))).for("update");
    if (!cliente) throw new ErrorAjuste("No encontramos ese cliente.");
    const actual = await saldo(tx, usuarioId);
    if (actual + delta < 0) throw new ErrorAjuste(`Solo tiene ${actual} ${actual === 1 ? "sello" : "sellos"}: no se pueden quitar ${-delta}.`);
    await tx.insert(fidelidadMovimientos).values({ usuarioId, tipo: "ajuste", sellos: delta, nota, adminId });
    const reglas = await obtenerReglas(tx);
    return { premios: reglas.activo ? await generarPremios(tx, usuarioId, reglas) : 0 };
  });
}

/* ----------------------------------------------------------------- lectura */

export interface MovimientoSellos {
  tipo: "pedido" | "tarjeta" | "ajuste";
  sellos: number;
  creadoEn: Date;
  numeroPedido: number | null;
  nota: string | null;
}

export interface TarjetaCliente {
  reglas: ReglasFidelidad;
  sellos: number;
  /** Premios disponibles y vigentes, el más antiguo primero. */
  disponibles: PremioCliente[];
  /** Premios reservados en pedidos aún sin entregar. */
  reservados: (PremioCliente & { numeroPedido: number | null })[];
  movimientos: MovimientoSellos[];
}

export async function tarjetaDeCliente(usuarioId: string, limite = 20): Promise<TarjetaCliente> {
  const db = obtenerBase();
  const ahora = new Date();
  const [reglas, sellos, premios, movimientos] = await Promise.all([
    obtenerReglas(db),
    saldo(db, usuarioId),
    db
      .select({ premio: fidelidadPremios, numero: pedidos.numero })
      .from(fidelidadPremios)
      .leftJoin(pedidos, eq(fidelidadPremios.pedidoId, pedidos.id))
      .where(and(eq(fidelidadPremios.usuarioId, usuarioId), inArray(fidelidadPremios.estado, ["disponible", "reservado"])))
      .orderBy(asc(fidelidadPremios.ganadoEn)),
    db
      .select({
        tipo: fidelidadMovimientos.tipo,
        sellos: fidelidadMovimientos.sellos,
        creadoEn: fidelidadMovimientos.creadoEn,
        numeroPedido: pedidos.numero,
        nota: fidelidadMovimientos.nota,
      })
      .from(fidelidadMovimientos)
      .leftJoin(pedidos, eq(fidelidadMovimientos.pedidoId, pedidos.id))
      .where(eq(fidelidadMovimientos.usuarioId, usuarioId))
      .orderBy(desc(fidelidadMovimientos.creadoEn), desc(fidelidadMovimientos.sellos))
      .limit(limite),
  ]);
  return {
    reglas,
    sellos,
    disponibles: premios
      .filter((p) => p.premio.estado === "disponible" && (p.premio.venceEn === null || p.premio.venceEn > ahora))
      .map((p) => aPremio(p.premio)),
    reservados: premios.filter((p) => p.premio.estado === "reservado").map((p) => ({ ...aPremio(p.premio), numeroPedido: p.numero })),
    movimientos,
  };
}

export interface FilaTarjeta {
  usuarioId: string;
  email: string;
  nombre: string | null;
  telefono: string | null;
  sellos: number;
  disponibles: number;
  reservados: number;
  ultimoMovimiento: Date | null;
}

/** Clientes con alguna actividad en la tarjeta (o todos, con `todos`). */
export async function listarTarjetas(todos = false): Promise<FilaTarjeta[]> {
  const ahora = new Date();
  const db = obtenerBase();
  const sellos = sql<number>`(select coalesce(sum(m.sellos), 0)::int from fidelidad_movimientos m where m.usuario_id = usuarios.id)`;
  const ultimo = sql<Date | null>`(select max(m.creado_en) from fidelidad_movimientos m where m.usuario_id = usuarios.id)`;
  const disponibles = sql<number>`(select count(*)::int from fidelidad_premios p where p.usuario_id = usuarios.id and p.estado = 'disponible' and (p.vence_en is null or p.vence_en > ${ahora}))`;
  const reservados = sql<number>`(select count(*)::int from fidelidad_premios p where p.usuario_id = usuarios.id and p.estado = 'reservado')`;
  const filas = await db
    .select({ usuarioId: usuarios.id, email: usuarios.email, nombre: usuarios.nombre, telefono: usuarios.telefono, sellos, disponibles, reservados, ultimo })
    .from(usuarios)
    .where(
      todos
        ? eq(usuarios.rol, "cliente")
        : and(eq(usuarios.rol, "cliente"), sql`exists (select 1 from fidelidad_movimientos m where m.usuario_id = usuarios.id)`),
    )
    .orderBy(desc(disponibles), desc(sellos), asc(usuarios.email));
  return filas.map((f) => ({
    usuarioId: f.usuarioId,
    email: f.email,
    nombre: f.nombre,
    telefono: f.telefono,
    sellos: Number(f.sellos),
    disponibles: Number(f.disponibles),
    reservados: Number(f.reservados),
    ultimoMovimiento: f.ultimo ? new Date(f.ultimo) : null,
  }));
}

export interface ResumenFidelidad {
  clientesConSellos: number;
  premiosListos: number;
  premiosUsados: number;
  descuentoUsd: number;
}

/** Cifras del panel; usados y descuento cuentan los últimos `dias` días. */
export async function resumenFidelidad(dias = 30): Promise<ResumenFidelidad> {
  const db = obtenerBase();
  const ahora = new Date();
  const desde = new Date(ahora.getTime() - dias * 86_400_000);
  const [[clientes], [listos], [usados], [descuento]] = await Promise.all([
    db.select({ n: sql<number>`count(distinct ${fidelidadMovimientos.usuarioId})::int` }).from(fidelidadMovimientos),
    db.select({ n: count() }).from(fidelidadPremios).where(and(eq(fidelidadPremios.estado, "disponible"), vigente(ahora))),
    db.select({ n: count() }).from(fidelidadPremios).where(and(eq(fidelidadPremios.estado, "usado"), gte(fidelidadPremios.usadoEn, desde))),
    db
      .select({ total: sum(pedidoLineas.descuentoUsd) })
      .from(pedidoLineas)
      .innerJoin(fidelidadPremios, eq(fidelidadPremios.pedidoId, pedidoLineas.pedidoId))
      .where(and(eq(fidelidadPremios.estado, "usado"), gte(fidelidadPremios.usadoEn, desde))),
  ]);
  return {
    clientesConSellos: Number(clientes?.n ?? 0),
    premiosListos: Number(listos?.n ?? 0),
    premiosUsados: Number(usados?.n ?? 0),
    descuentoUsd: Math.round(Number(descuento?.total ?? 0) * 100) / 100,
  };
}
