import Link from "next/link";
import Contenedor from "@/components/ui/Contenedor";
import styles from "./SeccionMarcas.module.css";

/**
 * «Por marcas»: cuadrícula de las casas perfumistas del catálogo. Cada marca
 * enlaza al catálogo filtrado (`/catalogo?marca=<slug>`). Sin cantidades.
 */

export interface FilaMarca {
  slug: string;
  nombre: string;
  total: number;
}

/** «ARMAF» → «Armaf», «AL HARMAIN» → «Al Harmain». Respeta nombres ya en mixto. */
function titulo(nombre: string): string {
  if (nombre !== nombre.toUpperCase()) return nombre;
  return nombre
    .toLowerCase()
    .replace(/(^|\s)(\S)/g, (_, espacio: string, letra: string) => espacio + letra.toUpperCase());
}

export default function SeccionMarcas({ marcas }: { marcas: FilaMarca[] }) {
  if (marcas.length === 0) return null;

  return (
    <section className={styles.seccion} aria-labelledby="marcas-titulo">
      <Contenedor ancho="ancho">
        <div className={styles.cabecera}>
          <h2 id="marcas-titulo" className={styles.titulo}>
            Por marcas
          </h2>
          <p className={styles.intro}>
            Las casas perfumistas de las que sale cada frasco de nuestro catálogo.
          </p>
        </div>

        <ul className={styles.lista}>
          {marcas.map((marca) => (
            <li key={marca.slug}>
              <Link href={`/catalogo?marca=${marca.slug}`} className={styles.enlace}>
                <span className={styles.nombre}>{titulo(marca.nombre)}</span>
                <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" className={styles.flecha}>
                  <path
                    d="M4 10h11M11 5l5 5-5 5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="square"
                  />
                </svg>
              </Link>
            </li>
          ))}
        </ul>
      </Contenedor>
    </section>
  );
}