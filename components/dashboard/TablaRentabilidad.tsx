import { formatearImporte } from "@/lib/moneda/formato";
import type { FilaRentabilidad, Rentabilidad } from "@/lib/reportes/ganancias";
import { textoMargen } from "./textoMargen";
import panel from "./Panel.module.css";

const usd = (v: number) => formatearImporte(v, "USD");

/** Tabla de ganancias agrupadas (por producto o categoría) con su total. */
export default function TablaRentabilidad({
  id,
  titulo,
  nota,
  columna,
  filas,
  total,
}: {
  id: string;
  titulo: string;
  nota: string;
  columna: string;
  filas: FilaRentabilidad[];
  total: Rentabilidad;
}) {
  return (
    <section className={panel.tarjeta} aria-labelledby={id}>
      <div className={panel.tarjeta__cabecera}>
        <h2 id={id} className={panel.tarjeta__titulo}>
          {titulo}
        </h2>
        <p className={panel.tarjeta__nota}>{nota}</p>
      </div>
      {filas.length === 0 ? (
        <p className={panel.vacio}>Sin ventas entregadas en este período.</p>
      ) : (
        <div
          className={panel.tablaContenedor}
          tabIndex={0}
          role="region"
          aria-labelledby={id}
        >
          <table className={panel.tabla}>
            <thead>
              <tr>
                <th scope="col">{columna}</th>
                <th scope="col" className={panel.num}>
                  Ganancia
                </th>
                <th scope="col" className={panel.num}>
                  Margen
                </th>
                <th scope="col" className={panel.num}>
                  % de la ganancia
                </th>
                <th scope="col" className={panel.num}>
                  Unidades
                </th>
                <th scope="col" className={panel.num}>
                  Ingresos
                </th>
                <th scope="col" className={panel.num}>
                  Costo
                </th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => {
                const sinCosto = f.unidadesSinCosto === f.unidades;
                return (
                  <tr key={f.clave}>
                    <th scope="row">
                      {f.nombre}
                      {f.unidadesSinCosto > 0 ? (
                        <span className={panel.secundario}>
                          {sinCosto
                            ? "sin costo registrado"
                            : `${f.unidadesSinCosto} u. sin costo`}
                        </span>
                      ) : null}
                    </th>
                    <td className={`${panel.num} cifras`}>
                      {sinCosto ? "—" : usd(f.gananciaUsd)}
                    </td>
                    <td className={`${panel.num} cifras`}>
                      {textoMargen(f.margen)}
                    </td>
                    <td className={`${panel.num} cifras`}>
                      {sinCosto ? "—" : `${f.partePct} %`}
                    </td>
                    <td className={panel.num}>{f.unidades}</td>
                    <td className={`${panel.num} cifras`}>
                      {usd(f.ingresosUsd)}
                    </td>
                    <td className={`${panel.num} cifras`}>
                      {sinCosto ? "—" : usd(f.costoUsd)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                <td className={`${panel.num} cifras`}>
                  {usd(total.gananciaUsd)}
                </td>
                <td className={`${panel.num} cifras`}>
                  {textoMargen(total.margen)}
                </td>
                <td className={panel.num}>100 %</td>
                <td className={panel.num}>{total.unidades}</td>
                <td className={`${panel.num} cifras`}>
                  {usd(total.ingresosUsd)}
                </td>
                <td className={`${panel.num} cifras`}>{usd(total.costoUsd)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
