import Link from "next/link";
import type { Categoria, FamiliaOlfativa } from "@/lib/catalogo";
import type { CSSProperties } from "react";
import Contenedor from "@/components/ui/Contenedor";
import { ElementoEscalonado, ListaEscalonada } from "@/components/movimiento/Escalonado";
import Revelar from "@/components/movimiento/Revelar";
import styles from "./SeccionExplorar.module.css";

/**
 * Familias olfativas en tarjetas de color: cada una enlaza al catálogo filtrado,
 * con el recuento real de perfumes y las notas que más se repiten en esa
 * familia (calculadas del catálogo, no escritas a mano).
 */
export interface FilaFamilia {
  slug: FamiliaOlfativa;
  nombre: string;
  total: number;
  notas: string[];
}

export interface SeccionExplorarProps {
  familias: FilaFamilia[];
  categorias: Categoria[];
}

export default function SeccionExplorar({ familias, categorias }: SeccionExplorarProps) {
  const conPerfumes = familias.filter((f) => f.total > 0);
  return (
    <section className={styles.seccion} aria-labelledby="explorar-titulo">
      <Contenedor ancho="ancho">
        <Revelar className={styles.cabecera}>
          <h2 id="explorar-titulo" className={styles.titulo}>
            Elige por familia
          </h2>
          <p className={styles.apoyo}>
            Cada familia agrupa perfumes por el carácter que dejan en la piel. Las notas son las que
            más se repiten en nuestro catálogo.
          </p>
        </Revelar>

        <ListaEscalonada className={styles.indice}>
          {conPerfumes.map((familia) => (
            <ElementoEscalonado key={familia.slug} className={styles.celda}>
              <Link
                href={`/catalogo?familia=${familia.slug}`}
                className={styles.fila}
                style={
                  {
                    "--escenario": `var(--familia-${familia.slug})`,
                    "--tinta": `var(--familia-tinta-${familia.slug})`,
                  } as CSSProperties
                }
              >
                <span className={`${styles.orden} cifras`}>
                  {familia.total} {familia.total === 1 ? "perfume" : "perfumes"}
                </span>
                <span className={styles.nombre}>{familia.nombre}</span>
                <span className={styles.notas}>{familia.notas.join(" · ")}</span>
                <span className={styles.flecha} aria-hidden="true">
                  <svg viewBox="0 0 20 20" width="20" height="20">
                    <path d="M4 10h11M11 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </Link>
            </ElementoEscalonado>
          ))}
        </ListaEscalonada>

        {categorias.length > 0 ? (
          <nav className={styles.categorias} aria-label="Perfumes por categoría">
            <span className={styles.categoriasRotulo}>También por categoría:</span>
            {categorias.map((categoria) => (
              <Link key={categoria.id} href={`/catalogo?categoria=${categoria.slug}`} className={styles.categoria}>
                {categoria.nombre}
              </Link>
            ))}
          </nav>
        ) : null}
      </Contenedor>
    </section>
  );
}
