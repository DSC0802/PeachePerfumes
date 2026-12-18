"use client";

import Link from "next/link";
import { Fragment, useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import type { Producto } from "@/lib/catalogo";
import { nombreFamilia } from "@/components/landing/familias";
import Boton from "@/components/ui/Boton";
import Contenedor from "@/components/ui/Contenedor";
import MarcoImagen from "@/components/ui/MarcoImagen";
import Precio from "@/components/ui/Precio";
import { frascoReal } from "@/components/ui/frascosReales";
import { CURVA } from "@/components/movimiento/Revelar";
import BotonAnadir from "./BotonAnadir";
import Vitral from "./Vitral";
import styles from "./Portada.module.css";

/**
 * Portada «vitral habanero» (2026-12-18): a la izquierda el titular, el
 * perfume de portada con su precio y el botón de compra; a la derecha un arco
 * de medio punto con su vitral y el frasco de pie en la luz de colores, que
 * cae sobre el suelo de losa y se desplaza al hacer scroll.
 */

const ESLOGAN = "Un aroma para cada persona y cada ocasión, siempre original.";

const GARANTIAS = ["100% originales", "Pagas en efectivo al recibir", "Asesoría incluida"] as const;

export interface PortadaProps {
  /** Titular principal (cada palabra entra por separado). */
  titulo: string;
  /** Eslogan bajo el titular. */
  entradilla?: string;
  /** Perfume de portada: de pie bajo el arco, con precio y compra. */
  producto: Producto | null;
}

export default function Portada({ titulo, entradilla = ESLOGAN, producto }: PortadaProps) {
  const escena = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: escena, offset: ["start start", "end start"] });
  // Al bajar, el sol se mueve: la luz de colores se alarga por el suelo.
  const luzX = useTransform(scrollYProgress, [0, 1], ["0%", "-18%"]);
  const luzEscala = useTransform(scrollYProgress, [0, 1], [1, 1.25]);
  const frascoY = useTransform(scrollYProgress, [0, 1], ["0%", "-8%"]);

  const palabras = titulo.trim().split(/\s+/);
  const recorte = producto ? frascoReal(producto.slug) : null;

  return (
    <section className={styles.portada} aria-labelledby="portada-titulo">
      <Contenedor ancho="ancho">
        <div className={styles.rejilla}>
          <div className={styles.texto}>
            <h1 id="portada-titulo" className={styles.titulo}>
              {palabras.map((palabra, i) => (
                <Fragment key={`${palabra}-${i}`}>
                  <span className={styles.palabraMarco}>
                    <motion.span
                      className={styles.palabra}
                      initial={{ y: "110%" }}
                      animate={{ y: "0%" }}
                      transition={{ duration: 0.9, ease: CURVA, delay: 0.08 + i * 0.06 }}
                    >
                      {palabra}
                    </motion.span>
                  </span>
                  {i < palabras.length - 1 ? " " : null}
                </Fragment>
              ))}
            </h1>

            <motion.p
              className={styles.entradilla}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: CURVA, delay: 0.45 }}
            >
              {entradilla}
            </motion.p>

            {producto ? (
              <motion.article
                className={styles.destacado}
                aria-labelledby="portada-producto"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: CURVA, delay: 0.6 }}
              >
                <p className={styles.meta}>
                  {producto.marca} · {nombreFamilia(producto.familia)} ·{" "}
                  <span className="cifras">{producto.tamano}</span>
                </p>
                <h2 id="portada-producto" className={styles.nombre}>
                  <Link href={`/producto/${producto.slug}`}>{producto.nombre}</Link>
                </h2>
                <div className={styles.compra}>
                  <Precio
                    valor={producto.precio}
                    moneda={producto.moneda}
                    variante="ficha"
                    className={styles.precio}
                  />
                  <BotonAnadir producto={producto} />
                  <Boton variante="terciario" href="/catalogo">
                    Ver el catálogo
                  </Boton>
                </div>
              </motion.article>
            ) : (
              <div className={styles.compra}>
                <Boton variante="primario" tamano="lg" href="/catalogo">
                  Ver el catálogo
                </Boton>
              </div>
            )}

            <ul className={styles.garantias} aria-label="Por qué comprar en Peache">
              {GARANTIAS.map((garantia) => (
                <li key={garantia}>
                  <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
                    <path
                      d="M5 10.5l3.2 3L15 7"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  {garantia}
                </li>
              ))}
            </ul>
          </div>

          <div ref={escena} className={styles.escena}>
            {/* Luz de colores proyectada sobre el suelo de losa. */}
            <motion.div className={styles.luz} style={{ x: luzX, scale: luzEscala }} aria-hidden="true">
              <Vitral className={styles.luzVitral} />
            </motion.div>

            <div className={styles.arco}>
              <Vitral className={styles.vitral} />
              <div className={styles.vano}>
                <motion.div
                  className={styles.frasco}
                  style={{ y: frascoY }}
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 1.1, ease: CURVA, delay: 0.35 }}
                >
                  {recorte ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={recorte}
                      alt={producto ? `Frasco de ${producto.nombre}` : ""}
                      fetchPriority="high"
                      decoding="async"
                    />
                  ) : producto ? (
                    <MarcoImagen
                      variante="ficha"
                      imagen={producto.imagen}
                      sizes="(min-width: 900px) 30vw, 70vw"
                      familia={producto.familia}
                      marca={producto.marca}
                      slug={producto.slug}
                    />
                  ) : null}
                </motion.div>
              </div>
            </div>
          </div>
        </div>
      </Contenedor>
    </section>
  );
}
