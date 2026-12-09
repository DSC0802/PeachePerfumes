import Link from "next/link";
import { formatearImporte } from "@/lib/moneda/formato";
import { tarjetaDeCliente } from "@/lib/fidelidad/repositorio";
import { formatearNumeroPedido } from "@/lib/pedidos/whatsapp";
import TarjetaSellos from "./TarjetaSellos";
import styles from "./TarjetaPerfil.module.css";

const fecha = new Intl.DateTimeFormat("es-CU", { dateStyle: "medium" });
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** «Tu tarjeta Peache» en Mi perfil: sellos, premio listo y movimientos. */
export default async function TarjetaPerfil({ usuarioId }: { usuarioId: string }) {
  const tarjeta = await tarjetaDeCliente(usuarioId, 10);
  const { reglas } = tarjeta;
  const premio = tarjeta.disponibles[0] ?? null;
  const tieneAlgo = tarjeta.sellos > 0 || premio || tarjeta.reservados.length > 0 || tarjeta.movimientos.length > 0;

  // Programa nunca activado y sin historial: no se muestra nada.
  if (!reglas.activo && !tieneAlgo) return null;

  const enTarjeta = Math.min(tarjeta.sellos, reglas.perfumesPorTarjeta);
  const faltan = Math.max(0, reglas.perfumesPorTarjeta - tarjeta.sellos);
  const pct = premio?.descuentoPct ?? reglas.descuentoPct;

  let titular: string;
  if (premio) titular = `Tarjeta completa. Tu próximo pedido lleva un ${premio.descuentoPct} % menos en un perfume.`;
  else if (!reglas.activo) titular = "La tarjeta está en pausa por ahora: tus sellos se guardan.";
  else if (tarjeta.sellos === 0) titular = `Compra ${reglas.perfumesPorTarjeta} perfumes y el siguiente lleva un ${reglas.descuentoPct} % menos.`;
  else titular = `Te ${faltan === 1 ? "falta" : "faltan"} ${plural(faltan, "perfume", "perfumes")}. El siguiente lleva un ${reglas.descuentoPct} % menos.`;

  return (
    <section className={styles.seccion} aria-labelledby="titulo-tarjeta">
      <h2 id="titulo-tarjeta" className={styles.titulo}>
        Tu tarjeta Peache
      </h2>
      <p className={styles.titular}>{titular}</p>

      <TarjetaSellos sellos={enTarjeta} total={reglas.perfumesPorTarjeta} descuentoPct={pct} premioListo={Boolean(premio)} />
      <p className={`${styles.pie} cifras`}>
        {premio
          ? plural(tarjeta.disponibles.length, "premio listo", "premios listos")
          : `${enTarjeta} de ${reglas.perfumesPorTarjeta} sellos`}
      </p>

      {premio ? (
        <p className={styles.texto}>
          Se aplica solo al confirmar tu próximo pedido, en el perfume de menor precio
          {premio.topeUsd !== null ? ` (descuento de hasta ${formatearImporte(premio.topeUsd, "USD")})` : ""}
          .{premio.venceEn ? ` Vence el ${fecha.format(premio.venceEn).replace(/\.$/, "")}.` : ""}{" "}
          <Link href="/catalogo">Ver el catálogo</Link>
        </p>
      ) : null}

      {tarjeta.reservados.map((r) => (
        <p key={r.id} className={styles.texto}>
          Tu premio del {r.descuentoPct} % está en el{" "}
          {r.numeroPedido ? <Link href={`/pedidos/${r.numeroPedido}`}>pedido {formatearNumeroPedido(r.numeroPedido)}</Link> : "pedido en curso"}.
          Si se cancela, vuelve a tu tarjeta.
        </p>
      ))}

      <h3 className={styles.subtitulo}>Cómo funciona</h3>
      <ol className={styles.pasos}>
        <li>Cada perfume que recibes y pagas suma un sello.</li>
        <li>Con {reglas.perfumesPorTarjeta} sellos completas la tarjeta.</li>
        <li>En tu siguiente pedido, un perfume lleva un {reglas.descuentoPct} % menos. Lo ves en el total antes de confirmar, y puedes guardarlo para otra compra.</li>
      </ol>
      <p className={styles.pie}>Un pedido cancelado no suma sellos. Si cancelas un pedido con premio, el premio vuelve a tu tarjeta.</p>

      {tarjeta.movimientos.length > 0 ? (
        <>
          <h3 className={styles.subtitulo}>Tus sellos</h3>
          <ul className={styles.movimientos}>
            {tarjeta.movimientos.map((m, i) => (
              <li key={i}>
                <span>
                  {m.tipo === "pedido" && m.numeroPedido ? (
                    <Link href={`/pedidos/${m.numeroPedido}`}>Pedido {formatearNumeroPedido(m.numeroPedido)} entregado</Link>
                  ) : m.tipo === "tarjeta" ? (
                    "Tarjeta completa: premio ganado"
                  ) : (
                    "Ajuste de la tienda"
                  )}
                  <span className={styles.pie}>
                    <time dateTime={m.creadoEn.toISOString()}>{fecha.format(m.creadoEn)}</time>
                    {m.tipo === "ajuste" && m.nota ? ` · ${m.nota}` : ""}
                  </span>
                </span>
                <span className={`${styles.cambio} cifras`}>
                  {m.sellos > 0 ? "+" : "−"}
                  {plural(Math.abs(m.sellos), "sello", "sellos")}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}
