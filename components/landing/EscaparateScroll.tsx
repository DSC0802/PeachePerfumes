"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import type { Producto } from "@/lib/catalogo";
import { nombreFamilia } from "@/components/landing/familias";
import Precio from "@/components/ui/Precio";
import { frascoReal } from "@/components/ui/frascosReales";
import { CURVA } from "@/components/movimiento/Revelar";
import styles from "./EscaparateScroll.module.css";

/**
 * Escaparate fijado: la sección se queda quieta mientras haces scroll y, en
 * vez de bajar, van pasando los perfumes. El frasco activo gira hacia el
 * centro, los vecinos se desenfocan y todo el fondo toma el color del frasco.
 */

/** Color de fondo de cada perfume (tomado de su frasco). Texto blanco encima. */
const COLORES: Record<string, string> = {
  "odyssey-mandarin-sky-elixir-edp": "#a3450b",
  "lattafa-khamrah-qahwa": "#7f5512",
  "lattafa-mayar-cherry-intense-edp": "#6e1220",
  "club-de-nuit-iconic-edp": "#1a3390",
};
const COLOR_POR_DEFECTO = "#2a2a2e";

function FrascoEscena({
  producto,
  indice,
  posicion,
}: {
  producto: Producto;
  indice: number;
  /** Índice «continuo» del perfume activo (0 … n-1) según el scroll. */
  posicion: MotionValue<number>;
}) {
  const d = useTransform(posicion, (p) => p - indice);
  const x = useTransform(d, (v) => `${-v * 62}%`);
  const escala = useTransform(d, (v) => 1 - Math.min(Math.abs(v), 1.5) * 0.32);
  const giro = useTransform(d, (v) => v * -14);
  const opacidad = useTransform(d, (v) => Math.max(0, 1 - Math.abs(v) * 0.65));
  const desenfoque = useTransform(d, (v) => `blur(${Math.min(Math.abs(v), 1) * 4}px)`);
  const src = frascoReal(producto.slug);
  if (!src) return null;

  return (
    <motion.div
      className={styles.frasco}
      style={{ x, scale: escala, rotate: giro, opacity: opacidad, filter: desenfoque }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" loading="lazy" decoding="async" />
    </motion.div>
  );
}

export default function EscaparateScroll({ productos }: { productos: Producto[] }) {
  const seccion = useRef<HTMLElement>(null);
  const [activo, setActivo] = useState(0);
  const total = productos.length;
  const { scrollYProgress } = useScroll({ target: seccion, offset: ["start start", "end end"] });
  const posicion = useTransform(scrollYProgress, [0.05, 0.95], [0, Math.max(total - 1, 0)], {
    clamp: true,
  });
  const colores = productos.map((p) => COLORES[p.slug] ?? COLOR_POR_DEFECTO);
  const fondo = useTransform(
    posicion,
    colores.map((_, i) => i),
    colores.length > 1 ? colores : [colores[0] ?? COLOR_POR_DEFECTO, colores[0] ?? COLOR_POR_DEFECTO],
  );
  const barra = useTransform(scrollYProgress, [0.05, 0.95], ["0%", "100%"], { clamp: true });

  useMotionValueEvent(posicion, "change", (v) => {
    const i = Math.min(total - 1, Math.max(0, Math.round(v)));
    setActivo((anterior) => (anterior === i ? anterior : i));
  });

  if (total < 2) return null;
  const producto = productos[activo];

  return (
    <section
      ref={seccion}
      className={styles.seccion}
      style={{ height: `${total * 85 + 40}svh` }}
      aria-labelledby="escaparate-titulo"
    >
      <motion.div className={styles.fijo} style={{ backgroundColor: fondo }}>
        <div className={styles.interior}>
          <div className={styles.texto}>
            <p id="escaparate-titulo" className={styles.antetitulo}>
              Escaparate · <span className="cifras">{String(activo + 1).padStart(2, "0")}</span> /{" "}
              <span className="cifras">{String(total).padStart(2, "0")}</span>
            </p>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={producto.slug}
                className={styles.ficha}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.45, ease: CURVA }}
              >
                <p className={styles.marca}>
                  {producto.marca} · {nombreFamilia(producto.familia)} ·{" "}
                  <span className="cifras">{producto.tamano}</span>
                </p>
                <h2 className={styles.nombre}>{producto.nombre}</h2>
                <p className={styles.notas}>
                  {[...producto.notas.salida, ...producto.notas.corazon].slice(0, 4).join(" · ")}
                </p>
                <div className={styles.compra}>
                  <Precio
                    valor={producto.precio}
                    moneda={producto.moneda}
                    variante="tarjeta"
                    className={styles.precio}
                  />
                  <Link href={`/producto/${producto.slug}`} className={styles.ver}>
                    Ver perfume
                  </Link>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className={styles.escena} aria-hidden="true">
            <span className={styles.foco} />
            {productos.map((p, i) => (
              <FrascoEscena key={p.slug} producto={p} indice={i} posicion={posicion} />
            ))}
          </div>
        </div>

        <div className={styles.progreso} aria-hidden="true">
          <motion.span style={{ width: barra }} />
        </div>
      </motion.div>
    </section>
  );
}
