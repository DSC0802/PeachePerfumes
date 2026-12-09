import type { Metadata } from "next";
import Link from "next/link";
import tabla from "@/components/admin/TablaProductos.module.css";
import GraficoBarras from "@/components/dashboard/GraficoBarras";
import ImporteDoble from "@/components/dashboard/ImporteDoble";
import MetricaTarjeta from "@/components/dashboard/MetricaTarjeta";
import panel from "@/components/dashboard/Panel.module.css";
import TablaRentabilidad from "@/components/dashboard/TablaRentabilidad";
import { textoMargen } from "@/components/dashboard/textoMargen";
import Boton from "@/components/ui/Boton";
import { listarProductosAdmin } from "@/lib/admin/repositorio-admin";
import { formatearImporte, formatearNumero } from "@/lib/moneda/formato";
import { obtenerTasaVigente } from "@/lib/moneda/repositorio";
import {
  agrupacionPorDefecto,
  NOMBRE_PERIODO,
  PERIODOS,
  rangoConsulta,
  resolverPeriodo,
  type Agrupacion,
} from "@/lib/reportes/agregados";
import {
  gananciaPorCubo,
  lineasDelPeriodo,
  margenesInventario,
  porCategoria,
  porProducto,
  rentabilidad,
} from "@/lib/reportes/ganancias";
import { lineasConCosto } from "@/lib/reportes/ventas";

export const metadata: Metadata = {
  title: "Ganancias · Panel",
};

const NOMBRE_AGRUPACION: Record<Agrupacion, string> = {
  dia: "Por día",
  semana: "Por semana",
  mes: "Por mes",
};
const usd = (v: number) => formatearImporte(v, "USD");

function fechaLegible(clave: string): string {
  return `${clave.slice(8, 10)}/${clave.slice(5, 7)}/${clave.slice(0, 4)}`;
}

/** /dashboard/ganancias — lo que se gana: ingresos − costo, en USD y en %. */
export default async function PaginaGanancias({
  searchParams,
}: {
  searchParams: Promise<{
    periodo?: string;
    desde?: string;
    hasta?: string;
    agrupar?: string;
  }>;
}) {
  const parametros = await searchParams;
  const periodo = resolverPeriodo(parametros);
  const agrupacion: Agrupacion = ["dia", "semana", "mes"].includes(
    parametros.agrupar ?? "",
  )
    ? (parametros.agrupar as Agrupacion)
    : agrupacionPorDefecto(periodo);

  const [lineas, productos, tasa] = await Promise.all([
    lineasConCosto(rangoConsulta(periodo)),
    listarProductosAdmin(),
    obtenerTasaVigente(),
  ]);
  const cupPorUsd = tasa?.cupPorUsd ?? null;
  const delPeriodo = lineasDelPeriodo(lineas, periodo);
  const total = rentabilidad(delPeriodo);
  const cubos = gananciaPorCubo(lineas, periodo, agrupacion);
  const inventario = margenesInventario(productos);
  const sinCostoEnCatalogo = inventario.productosSinCosto;

  return (
    <>
      <header className={panel.encabezado}>
        <div>
          <h1>Ganancias</h1>
          <p className={panel.subtitulo}>
            Lo que ganas de verdad: lo cobrado menos lo que te costó cada
            perfume. Cuentas en USD; el CUP, a la tasa de hoy.
          </p>
        </div>
        <Boton href="/dashboard/productos" variante="secundario">
          Editar costos
        </Boton>
      </header>

      {sinCostoEnCatalogo > 0 ? (
        <p className={panel.aviso} role="status">
          {sinCostoEnCatalogo === 1
            ? "1 producto no tiene costo registrado"
            : `${sinCostoEnCatalogo} productos no tienen costo registrado`}
          : sus ventas no cuentan en la ganancia ni en el margen. Añádelo en{" "}
          <Link href="/dashboard/productos">Productos</Link> → Editar → «Costo
          por unidad».
        </p>
      ) : null}

      <section
        aria-labelledby="titulo-ganancias-ventas"
        className={panel.rejilla}
        style={{ marginBlockEnd: "var(--space-7)" }}
      >
        <div className={panel.encabezado} style={{ marginBlockEnd: 0 }}>
          <div>
            <h2
              id="titulo-ganancias-ventas"
              style={{ fontSize: "var(--font-size-h3)" }}
            >
              Ganancias por ventas
            </h2>
            <p className={panel.subtitulo}>
              {NOMBRE_PERIODO[periodo.clave]}: del {fechaLegible(periodo.desde)}{" "}
              al {fechaLegible(periodo.hasta)} · pedidos entregados, hora de
              Cuba.
            </p>
          </div>
        </div>

        <form
          className={tabla.filtros}
          method="get"
          role="search"
          aria-label="Período de ganancias"
        >
          <div className={tabla.campo}>
            <label htmlFor="ganancias-periodo">Período</label>
            <select
              id="ganancias-periodo"
              name="periodo"
              defaultValue={periodo.clave}
            >
              {PERIODOS.map((p) => (
                <option key={p} value={p}>
                  {NOMBRE_PERIODO[p]}
                </option>
              ))}
            </select>
          </div>
          <div className={tabla.campo}>
            <label htmlFor="ganancias-desde">Desde (personalizado)</label>
            <input
              id="ganancias-desde"
              name="desde"
              type="date"
              defaultValue={periodo.desde}
            />
          </div>
          <div className={tabla.campo}>
            <label htmlFor="ganancias-hasta">Hasta (personalizado)</label>
            <input
              id="ganancias-hasta"
              name="hasta"
              type="date"
              defaultValue={periodo.hasta}
            />
          </div>
          <div className={tabla.campo}>
            <label htmlFor="ganancias-agrupacion">Agrupar</label>
            <select
              id="ganancias-agrupacion"
              name="agrupar"
              defaultValue={agrupacion}
            >
              {(Object.keys(NOMBRE_AGRUPACION) as Agrupacion[]).map((a) => (
                <option key={a} value={a}>
                  {NOMBRE_AGRUPACION[a]}
                </option>
              ))}
            </select>
          </div>
          <div className={tabla.acciones}>
            <Boton type="submit" variante="secundario">
              Ver
            </Boton>
            <Link href="/dashboard/ganancias">Restablecer</Link>
          </div>
        </form>

        <div
          className={panel.rejilla}
          style={{
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(100%, 13rem), 1fr))",
          }}
        >
          <MetricaTarjeta
            titulo="Ganancia"
            valor={<ImporteDoble usd={total.gananciaUsd} tasa={cupPorUsd} />}
            detalle="ingresos − costo de lo vendido"
            tono="exito"
          />
          <MetricaTarjeta
            titulo="Margen"
            valor={<span className="cifras">{textoMargen(total.margen)}</span>}
            detalle={
              total.margen === null
                ? "sin ventas con costo en el período"
                : `de cada 100 USD vendidos, ganas ${formatearNumero(total.margen, 0)}`
            }
          />
          <MetricaTarjeta
            titulo="Ingresos"
            valor={<ImporteDoble usd={total.ingresosUsd} tasa={cupPorUsd} />}
            detalle={`${formatearNumero(total.unidades)} ${total.unidades === 1 ? "unidad vendida" : "unidades vendidas"}`}
          />
          <MetricaTarjeta
            titulo="Costo de lo vendido"
            valor={<ImporteDoble usd={total.costoUsd} tasa={cupPorUsd} />}
            detalle={
              total.unidadesSinCosto > 0
                ? `${total.unidadesSinCosto} u. vendidas sin costo registrado (no cuentan)`
                : "lo que te costaron esas unidades"
            }
            tono={total.unidadesSinCosto > 0 ? "aviso" : "neutral"}
          />
        </div>

        <GraficoBarras
          titulo="Ganancia por período"
          nota={`${NOMBRE_AGRUPACION[agrupacion].toLowerCase()} · USD`}
          serie={cubos.map((c) => ({
            etiqueta: c.etiqueta,
            valor: c.gananciaUsd,
          }))}
          formato={usd}
          vertical
          columnaValor="Ganancia (USD)"
        />
        <TablaRentabilidad
          id="titulo-ganancia-categoria"
          titulo="Por categoría"
          nota="de más a menos ganancia"
          columna="Categoría"
          filas={porCategoria(delPeriodo)}
          total={total}
        />

        <TablaRentabilidad
          id="titulo-ganancia-producto"
          titulo="Por producto"
          nota="de más a menos ganancia · margen = ganancia ÷ ingresos"
          columna="Producto"
          filas={porProducto(delPeriodo)}
          total={total}
        />
      </section>

      <section
        aria-labelledby="titulo-ganancias-inventario"
        className={panel.rejilla}
      >
        <div className={panel.encabezado} style={{ marginBlockEnd: 0 }}>
          <div>
            <h2
              id="titulo-ganancias-inventario"
              style={{ fontSize: "var(--font-size-h3)" }}
            >
              Ganancia en el inventario
            </h2>
            <p className={panel.subtitulo}>
              Lo que ganarías si vendes todo el stock actual al precio de hoy
              (productos visibles con costo).
            </p>
          </div>
        </div>

        <div
          className={panel.rejilla}
          style={{
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(100%, 13rem), 1fr))",
          }}
        >
          <MetricaTarjeta
            titulo="Ganancia potencial"
            valor={
              <ImporteDoble
                usd={inventario.gananciaPotencialUsd}
                tasa={cupPorUsd}
              />
            }
            detalle="venta del stock − inversión"
            tono="exito"
          />
          <MetricaTarjeta
            titulo="Margen del inventario"
            valor={
              <span className="cifras">{textoMargen(inventario.margen)}</span>
            }
            detalle="ganancia potencial ÷ venta del stock"
          />
          <MetricaTarjeta
            titulo="Invertido en stock"
            valor={
              <ImporteDoble usd={inventario.inversionUsd} tasa={cupPorUsd} />
            }
            detalle="costo × unidades en stock"
          />
          <MetricaTarjeta
            titulo="Venta del stock"
            valor={
              <ImporteDoble
                usd={inventario.ventaPotencialUsd}
                tasa={cupPorUsd}
              />
            }
            detalle="precio × unidades en stock"
          />
        </div>

        <section
          className={panel.tarjeta}
          aria-labelledby="titulo-margen-producto"
        >
          <div className={panel.tarjeta__cabecera}>
            <h3 id="titulo-margen-producto" className={panel.tarjeta__titulo}>
              Margen por producto
            </h3>
            <p className={panel.tarjeta__nota}>
              precio de hoy − costo · de más a menos ganancia potencial
            </p>
          </div>
          {inventario.productos.length === 0 ? (
            <p className={panel.vacio}>Todavía no hay productos.</p>
          ) : (
            <div
              className={panel.tablaContenedor}
              tabIndex={0}
              role="region"
              aria-labelledby="titulo-margen-producto"
            >
              <table className={panel.tabla}>
                <thead>
                  <tr>
                    <th scope="col">Producto</th>
                    <th scope="col" className={panel.num}>
                      Ganancia / u.
                    </th>
                    <th scope="col" className={panel.num}>
                      Margen
                    </th>
                    <th scope="col" className={panel.num}>
                      Ganancia potencial
                    </th>
                    <th scope="col" className={panel.num}>
                      Precio
                    </th>
                    <th scope="col" className={panel.num}>
                      Costo
                    </th>
                    <th scope="col" className={panel.num}>
                      Stock
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {inventario.productos.map((p) => (
                    <tr key={p.id}>
                      <th scope="row">
                        <Link href={`/dashboard/productos/${p.id}/editar`}>
                          {p.nombre}
                        </Link>
                        {p.costoUsd === null ? (
                          <span className={panel.secundario}>
                            sin costo registrado
                          </span>
                        ) : null}
                      </th>
                      <td className={`${panel.num} cifras`}>
                        {p.gananciaUnidadUsd === null
                          ? "—"
                          : usd(p.gananciaUnidadUsd)}
                      </td>
                      <td className={`${panel.num} cifras`}>
                        {textoMargen(p.margen)}
                      </td>
                      <td className={`${panel.num} cifras`}>
                        {p.gananciaPotencialUsd === null
                          ? "—"
                          : usd(p.gananciaPotencialUsd)}
                      </td>
                      <td className={`${panel.num} cifras`}>
                        {usd(p.precioUsd)}
                      </td>
                      <td className={`${panel.num} cifras`}>
                        {p.costoUsd === null ? "—" : usd(p.costoUsd)}
                      </td>
                      <td className={panel.num}>{p.stock}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </section>
    </>
  );
}
