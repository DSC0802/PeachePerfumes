import Link from "next/link";
import Contenedor from "@/components/ui/Contenedor";
import { ElementoEscalonado, ListaEscalonada } from "@/components/movimiento/Escalonado";
import Revelar from "@/components/movimiento/Revelar";
import styles from "./SeccionMarcas.module.css";

/**
 * «Por marcas»: cuadrícula de las casas perfumistas del catálogo. Cada marca
 * enlaza al catálogo filtrado (`/catalogo?marca=<slug>`), con su número de perfumes.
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
        <Revelar className={styles.cabecera}>
          <h2 id="marcas-titulo" className={styles.titulo}>
            Por marcas
          </h2>
          <p className={styles.intro}>
            Las casas perfumistas de las que sale cada frasco de nuestro catálogo.
          </p>
        </Revelar>

        <ListaEscalonada className={styles.lista}>
          {marcas.map((marca) => (
            <ElementoEscalonado key={marca.slug}>
              <Link href={`/catalogo?marca=${marca.slug}`} className={styles.enlace}>
                <span className={styles.nombre}>{titulo(marca.nombre)}</span>
                <span className={`${styles.total} cifras`}>{marca.total}</span>
              </Link>
            </ElementoEscalonado>
          ))}
        </ListaEscalonada>
      </Contenedor>
    </section>
  );
}