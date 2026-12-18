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
import { CURVA } from "@/components/movimiento/Revelar";
import BotonAnadir from "./BotonAnadir";
import styles from "./Portada.module.css";

/**
 * Portada moderna (2026-12-18): titular grande centrado y, debajo, la foto
 * real de los perfumes a todo el ancho, que se acerca al hacer scroll. El
 * perfume del mes flota sobre la foto con su precio y el botón de compra.
 */

/** Foto real de la tienda: frascos sobre pedestales blancos (public/). */
const FOTO_PORTADA = "/identidadvisual/portada-movil.webp";

const ESLOGAN = "Un aroma para cada persona y cada ocasión, siempre original.";

const GARANTIAS = ["100% originales", "Pagas en efectivo al recibir", "Asesoría incluida"] as const;

export interface PortadaProps {
  /** Titular principal (cada palabra entra por separado). */
  titulo: string;
  /** Eslogan bajo el titular. */
  entradilla?: string;
  /** Perfume que flota sobre la foto como «Selección del mes». */
  producto: Producto | null;
}

export default function Portada({ titulo, entradilla = ESLOGAN, producto }: PortadaProps) {
  const escena = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: escena, offset: ["start end", "end start"] });
  // La foto se desliza un poco más lenta que la página (parallax suave). La
  // escala fija (1.12) deja margen para que nunca se destape el fondo. Con
  // «reducir movimiento», la hoja de estilos anula la transformación.
  const desplazamiento = useTransform(scrollYProgress, [0, 1], ["-5%", "5%"]);

  const palabras = titulo.trim().split(/\s+/);

  return (
    <section className={styles.portada} aria-labelledby="portada-titulo">
      <Contenedor ancho="ancho">
        <div className={styles.texto}>
          <motion.p
            className={styles.insignia}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: CURVA }}
          >
            <span className={styles.punto} aria-hidden="true" />
            Tienda en el Vedado, La Habana
          </motion.p>

          <h1 id="portada-titulo" className={styles.titulo}>
            {palabras.map((palabra, i) => (
              <Fragment key={`${palabra}-${i}`}>
                <span className={styles.palabraMarco}>
                  <motion.span
                    className={styles.palabra}
                    initial={{ y: "110%" }}
                    animate={{ y: "0%" }}
                    transition={{ duration: 0.9, ease: CURVA, delay: 0.08 + i * 0.07 }}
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

          <motion.div
            className={styles.acciones}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: CURVA, delay: 0.55 }}
          >
            <Boton variante="primario" tamano="lg" href="/catalogo">
              Ver el catálogo
            </Boton>
            <Boton variante="secundario" tamano="lg" href="#pasos-titulo">
              Cómo comprar
            </Boton>
          </motion.div>
        </div>

        <motion.div
          ref={escena}
          className={styles.escena}
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: CURVA, delay: 0.3 }}
        >
          <div className={styles.fotoMarco}>
            <motion.div className={styles.fotoMovil} style={{ scale: 1.12, y: desplazamiento }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={FOTO_PORTADA}
                alt="Perfumes de Armaf, Odyssey y Lattafa sobre pedestales blancos, con el logotipo de Peache Perfumes"
                width={1672}
                height={941}
                fetchPriority="high"
                decoding="async"
                className={styles.foto}
              />
            </motion.div>
          </div>

          {producto ? (
            <motion.article
              className={styles.destacado}
              aria-labelledby="portada-producto"
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.8, ease: CURVA, delay: 0.9 }}
            >
              <MarcoImagen
                variante="ficha"
                imagen={producto.imagen}
                sizes="96px"
                className={styles.miniatura}
                familia={producto.familia}
                marca={producto.marca}
                slug={producto.slug}
              />
              <div className={styles.ficha}>
                <p className={styles.etiqueta}>Selección del mes</p>
                <h2 id="portada-producto" className={styles.nombre}>
                  <Link href={`/producto/${producto.slug}`}>{producto.nombre}</Link>
                </h2>
                <p className={styles.meta}>
                  {producto.marca} · {nombreFamilia(producto.familia)} ·{" "}
                  <span className="cifras">{producto.tamano}</span>
                </p>
              </div>
              <div className={styles.compra}>
                <Precio valor={producto.precio} moneda={producto.moneda} variante="tarjeta" />
                <BotonAnadir producto={producto} />
              </div>
            </motion.article>
          ) : null}
        </motion.div>

        <ul className={styles.garantias} aria-label="Por qué comprar en Peache">
          {GARANTIAS.map((garantia, i) => (
            <motion.li
              key={garantia}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: CURVA, delay: 1 + i * 0.08 }}
            >
              <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
                <path d="M5 10.5l3.2 3L15 7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {garantia}
            </motion.li>
          ))}
        </ul>
      </Contenedor>
    </section>
  );
}
