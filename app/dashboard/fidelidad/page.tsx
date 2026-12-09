import type { Metadata } from "next";
import FormularioFidelidad from "@/components/admin/FormularioFidelidad";
import styles from "@/components/admin/Fidelidad.module.css";
import MetricaTarjeta from "@/components/dashboard/MetricaTarjeta";
import indicadores from "@/components/dashboard/IndicadoresResumen.module.css";
import panel from "@/components/dashboard/Panel.module.css";
import TarjetaSellos from "@/components/fidelidad/TarjetaSellos";
import Boton from "@/components/ui/Boton";
import { listarProductosAdmin } from "@/lib/admin/repositorio-admin";
import { ajustarSellosAccion } from "@/lib/fidelidad/acciones";
import { fraseRegla } from "@/lib/fidelidad/reglas";
import { listarTarjetas, obtenerReglas, resumenFidelidad } from "@/lib/fidelidad/repositorio";
import { formatearImporte } from "@/lib/moneda/formato";

export const metadata: Metadata = {
  title: "Fidelidad · Panel",
};

const fecha = new Intl.DateTimeFormat("es-CU", { dateStyle: "medium" });
const media = (xs: number[]) => Math.round((xs.reduce((s, x) => s + x, 0) / xs.length) * 100) / 100;

/** /dashboard/fidelidad — reglas de la Tarjeta Peache, resumen y tarjetas de los clientes. */
export default async function PaginaFidelidad({ searchParams }: { searchParams: Promise<{ aviso?: string }> }) {
  const { aviso } = await searchParams;
  const [reglas, resumen, tarjetas, productos] = await Promise.all([
    obtenerReglas(),
    resumenFidelidad(30),
    listarTarjetas(true),
    listarProductosAdmin(),
  ]);

  // Precio y costo medio del catálogo vendible: con costo si hay, para que la cuenta sea real.
  const vendibles = productos.filter((p) => !p.oculto && p.estado !== "descontinuado");
  const conCosto = vendibles.filter((p) => p.costoUsd !== null);
  const referencia =
    conCosto.length > 0
      ? { precioUsd: media(conCosto.map((p) => p.precioUsd)), costoUsd: media(conCosto.map((p) => p.costoUsd as number)) }
      : vendibles.length > 0
        ? { precioUsd: media(vendibles.map((p) => p.precioUsd)), costoUsd: null }
        : null;

  const [tipoAviso, ...resto] = (aviso ?? "").split(":");
  const textoAviso = resto.join(":");

  return (
    <>
      <header className={panel.encabezado}>
        <div>
          <h1>Fidelidad</h1>
          <p className={panel.subtitulo}>
            {reglas.activo
              ? `Tarjeta Peache activa. ${fraseRegla(reglas)}`
              : reglas.actualizadas
                ? "Tarjeta Peache en pausa: no se suman sellos nuevos."
                : "La Tarjeta Peache todavía no está activa. Fija las reglas y actívala."}
          </p>
        </div>
      </header>

      <div className={indicadores.rejilla} role="group" aria-label="Resumen de la tarjeta">
        <MetricaTarjeta
          titulo="Clientes con sellos"
          valor={<span className="cifras">{resumen.clientesConSellos}</span>}
          detalle="Con algún movimiento en su tarjeta"
        />
        <MetricaTarjeta
          titulo="Premios listos"
          valor={<span className="cifras">{resumen.premiosListos}</span>}
          detalle="Esperando la próxima compra"
        />
        <MetricaTarjeta
          titulo="Premios usados"
          valor={<span className="cifras">{resumen.premiosUsados}</span>}
          detalle="Últimos 30 días, en pedidos entregados"
        />
        <MetricaTarjeta
          titulo="Descuento dado"
          valor={<span className="cifras">{formatearImporte(resumen.descuentoUsd, "USD")}</span>}
          detalle="Últimos 30 días, ya restado en Ganancias"
        />
      </div>

      <section className={`${panel.tarjeta} ${panel.seccion}`} aria-labelledby="titulo-reglas">
        <div className={panel.tarjeta__cabecera}>
          <h2 id="titulo-reglas" className={panel.tarjeta__titulo}>
            Reglas de la tarjeta
          </h2>
          {reglas.actualizadas ? (
            <p className={panel.tarjeta__nota}>Cambiadas el {fecha.format(reglas.actualizadas).replace(/\.$/, "")}</p>
          ) : null}
        </div>
        <FormularioFidelidad reglas={reglas} referencia={referencia} />
      </section>

      <section id="tarjetas" className={`${panel.tarjeta} ${panel.seccion}`} aria-labelledby="titulo-tarjetas">
        <div className={panel.tarjeta__cabecera}>
          <h2 id="titulo-tarjetas" className={panel.tarjeta__titulo}>
            Tarjetas de los clientes
          </h2>
          <p className={panel.tarjeta__nota}>Ajusta sellos para ventas por WhatsApp o en mano.</p>
        </div>

        {textoAviso ? (
          <p className={tipoAviso === "ok" ? panel.exito : panel.aviso} role={tipoAviso === "ok" ? "status" : "alert"}>
            {textoAviso}
          </p>
        ) : null}

        {tarjetas.length === 0 ? (
          <p className={panel.vacio}>Todavía no hay clientes registrados.</p>
        ) : (
          <div className={panel.tablaContenedor} tabIndex={0} role="region" aria-labelledby="titulo-tarjetas">
            <table className={panel.tabla}>
              <thead>
                <tr>
                  <th scope="col">Cliente</th>
                  <th scope="col">Tarjeta</th>
                  <th scope="col" className={panel.num}>
                    Premios
                  </th>
                  <th scope="col" className={panel.num}>
                    Último movimiento
                  </th>
                </tr>
              </thead>
              <tbody>
                {tarjetas.map((t) => {
                  const enTarjeta = Math.min(t.sellos, reglas.perfumesPorTarjeta);
                  const premios = [
                    t.disponibles > 0 ? `${t.disponibles} ${t.disponibles === 1 ? "listo" : "listos"}` : null,
                    t.reservados > 0 ? `${t.reservados} en un pedido` : null,
                  ].filter(Boolean).join(" · ");
                  return (
                    <tr key={t.usuarioId}>
                      <th scope="row">
                        {t.nombre ?? "Sin nombre"}
                        <span className={panel.secundario}>{t.telefono ?? t.email}</span>
                        <details className={styles.ajuste}>
                          <summary>Ajustar sellos</summary>
                          <form action={ajustarSellosAccion} className={styles.ajusteFormulario}>
                            <input type="hidden" name="usuarioId" value={t.usuarioId} />
                            <label>
                              Operación
                              <select name="operacion" defaultValue="sumar">
                                <option value="sumar">Sumar</option>
                                <option value="quitar">Quitar</option>
                              </select>
                            </label>
                            <label>
                              Sellos
                              <input type="number" name="cantidad" min={1} max={20} defaultValue={1} required />
                            </label>
                            <label className={styles.motivo}>
                              Motivo
                              <input name="motivo" maxLength={200} required placeholder="Venta por WhatsApp del 3 de diciembre" />
                            </label>
                            <Boton type="submit" variante="secundario">
                              Guardar ajuste
                            </Boton>
                          </form>
                        </details>
                      </th>
                      <td>
                        <span className={styles.progreso}>
                          <TarjetaSellos sellos={enTarjeta} total={reglas.perfumesPorTarjeta} descuentoPct={reglas.descuentoPct} tamano="mini" />
                          <span className={`${panel.secundario} cifras`} style={{ display: "inline" }}>
                            {t.sellos} de {reglas.perfumesPorTarjeta}
                          </span>
                        </span>
                      </td>
                      <td className={`${panel.num} cifras`}>{premios || "—"}</td>
                      <td className={`${panel.num} cifras`}>
                        {t.ultimoMovimiento ? (
                          <time dateTime={t.ultimoMovimiento.toISOString()}>{fecha.format(t.ultimoMovimiento)}</time>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
