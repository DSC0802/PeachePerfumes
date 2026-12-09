import type { Serie } from "@/lib/admin/metricas";
import { formatearNumero } from "@/lib/moneda/formato";
import panel from "./Panel.module.css";
import styles from "./GraficoBarras.module.css";

export interface GraficoBarrasProps {
  titulo: string;
  serie: Serie[];
  /** Nota bajo el título (qué se cuenta y sobre qué base). */
  nota?: string;
  /** Formato del valor (por defecto, número entero). */
  formato?: (valor: number) => string;
  /** Columnas verticales (series temporales) en vez de barras horizontales. */
  vertical?: boolean;
  /** Encabezado de la columna de valores en la tabla accesible. */
  columnaValor?: string;
}

const numero = { format: (v: number) => formatearNumero(v, Number.isInteger(v) ? 0 : 2) };

/**
 * Índices de las etiquetas del eje X que se muestran: como mucho `maximo`,
 * repartidas a paso fijo desde la primera. La última sólo entra si no queda
 * pegada a la anterior (evita que «01/12» y «02/12» se monten en un móvil).
 */
export function marcasEje(total: number, maximo: number): Set<number> {
  if (total <= maximo) return new Set(Array.from({ length: total }, (_, i) => i));
  const paso = Math.ceil((total - 1) / (maximo - 1));
  const marcas = new Set<number>();
  for (let i = 0; i < total; i += paso) marcas.add(i);
  const ultima = total - 1;
  if (!marcas.has(ultima) && ultima % paso >= paso / 2) marcas.add(ultima);
  return marcas;
}

/**
 * Gráfico de barras en CSS puro (F3-C, sin dependencias). Adaptado del antiguo
 * GraficoVentas: ahora recibe datos reales. Las barras son decorativas
 * (`aria-hidden`); la misma información va en una tabla para lectores de pantalla.
 */
export default function GraficoBarras({
  titulo,
  serie,
  nota,
  formato = (v) => numero.format(v),
  vertical = false,
  columnaValor = "Valor",
}: GraficoBarrasProps) {
  const maximo = Math.max(0, ...serie.map((s) => s.valor));
  const ancho = (v: number) => (maximo === 0 ? 0 : Math.max(2, (v / maximo) * 100));
  const total = serie.reduce((s, x) => s + x.valor, 0);

  return (
    <figure className={`${panel.tarjeta} ${styles.figura}`}>
      <figcaption className={panel.tarjeta__cabecera}>
        <span className={panel.tarjeta__titulo}>{titulo}</span>
        {nota ? <span className={panel.tarjeta__nota}>{nota}</span> : null}
      </figcaption>

      {total === 0 ? (
        <p className={panel.vacio}>Todavía no hay datos.</p>
      ) : vertical ? (
        <GraficoColumnas serie={serie} formato={formato} altura={ancho} />
      ) : (
        <ul className={styles.barras} aria-hidden="true">
          {serie.map((s) => (
            <li key={s.etiqueta} className={styles.fila}>
              <span className={styles.etiqueta}>{s.etiqueta}</span>
              <span className={panel.barra}>
                <span className={panel.barra__relleno} style={{ width: `${ancho(s.valor)}%` }} />
              </span>
              <span className={styles.valor}>{formato(s.valor)}</span>
            </li>
          ))}
        </ul>
      )}

      <table className="solo-lectura">
        <caption>{titulo}</caption>
        <thead>
          <tr>
            <th scope="col">Concepto</th>
            <th scope="col">{columnaValor}</th>
          </tr>
        </thead>
        <tbody>
          {serie.map((s) => (
            <tr key={s.etiqueta}>
              <th scope="row">{s.etiqueta}</th>
              <td>{formato(s.valor)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

/**
 * Columnas para series temporales. En un móvil caben 30 columnas pero no 30
 * importes ni 30 fechas: se rotulan sólo el pico (en una línea sobre el gráfico,
 * siempre dentro de la tarjeta) y 4, 7 o 15 fechas del eje según el ancho; en pantallas anchas
 * con pocas columnas vuelve el importe sobre cada barra. El detalle completo va
 * en `title` (hover en escritorio) y en la tabla accesible.
 */
function GraficoColumnas({
  serie,
  formato,
  altura,
}: {
  serie: Serie[];
  formato: (valor: number) => string;
  altura: (valor: number) => number;
}) {
  const pico = serie.reduce((max, s, i) => (s.valor > serie[max].valor ? i : max), 0);
  const marcas = marcasEje(serie.length, 7);
  const marcasCompactas = marcasEje(serie.length, 4);
  const marcasAmplias = marcasEje(serie.length, 15);
  const valoresPorBarra = serie.length <= 10;

  return (
    <div className={styles.vertical} aria-hidden="true">
      <p className={styles.pico}>
        Pico: <strong>{formato(serie[pico].valor)}</strong> · {serie[pico].etiqueta}
      </p>
      <div
        className={styles.columnas}
        data-densa={serie.length > 14 ? "" : undefined}
        data-valores={valoresPorBarra ? "" : undefined}
      >
        {serie.map((s, i) => (
          <div key={s.etiqueta} className={styles.columna} title={`${s.etiqueta}: ${formato(s.valor)}`}>
            <span className={styles.columna__valor}>{s.valor > 0 ? formato(s.valor) : ""}</span>
            <div className={styles.columna__pista}>
              <div
                className={styles.columna__relleno}
                style={{ height: s.valor > 0 ? `${altura(s.valor)}%` : 0 }}
              />
            </div>
            <span
              className={styles.columna__etiqueta}
              data-marca={marcas.has(i) ? "" : undefined}
              data-marca-compacta={marcasCompactas.has(i) ? "" : undefined}
              data-marca-amplia={marcasAmplias.has(i) ? "" : undefined}
            >
              {s.etiqueta}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
