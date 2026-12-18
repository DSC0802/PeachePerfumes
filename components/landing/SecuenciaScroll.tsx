"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useTransform } from "motion/react";
import styles from "./SecuenciaScroll.module.css";

/**
 * Secuencia cinemática atada al scroll (2026-12-18).
 *
 * La sección se queda fija y, mientras bajas, se dibujan en un <canvas> los
 * fotogramas de un vídeo corto (p. ej. un frasco girando 360°). Los fotogramas
 * salen del vídeo con:
 *   ffmpeg -i frasco.mp4 -vf "fps=24,scale=1280:-2" -c:v libwebp -quality 80 public/secuencias/<id>/f_%04d.webp
 *
 * Encima van «capítulos» de texto que aparecen en su tramo del scroll.
 * Con «reducir movimiento» sólo se ve el póster (primer fotograma) y todo el texto.
 */

export type Capitulo = { desde: number; hasta: number; titulo: string; texto?: string };

type Props = {
  /** Carpeta en /public con los fotogramas, p. ej. "/secuencias/mandarin". */
  carpeta: string;
  /** Versión vertical (pantallas más altas que anchas, p. ej. móviles). */
  carpetaVertical?: string;
  /** Número de fotogramas (f_0001 … f_NNNN). */
  total: number;
  capitulos: Capitulo[];
  /** Pantallas de scroll que dura la secuencia. */
  pantallas?: number;
  etiqueta: string;
};

const ruta = (carpeta: string, i: number) => `${carpeta}/f_${String(i + 1).padStart(4, "0")}.webp`;

function TextoCapitulo({
  capitulo,
  progreso,
}: {
  capitulo: Capitulo;
  progreso: ReturnType<typeof useScroll>["scrollYProgress"];
}) {
  const { desde, hasta } = capitulo;
  const margen = Math.min(0.05, (hasta - desde) / 4);
  // El primer capítulo ya se ve al llegar y el último se queda hasta el final.
  const entra = desde <= 0 ? 1 : 0;
  const sale = hasta >= 1 ? 1 : 0;
  const tramo = [desde, desde + margen, hasta - margen, hasta].map((v) => Math.min(1, Math.max(0, v)));
  const opacidad = useTransform(progreso, tramo, [entra, 1, 1, sale]);
  const y = useTransform(progreso, tramo, [entra ? 0 : 32, 0, 0, sale ? 0 : -24]);
  return (
    <motion.div className={styles.capitulo} style={{ opacity: opacidad, y }}>
      <h2 className={styles.titulo}>{capitulo.titulo}</h2>
      {capitulo.texto ? <p className={styles.texto}>{capitulo.texto}</p> : null}
    </motion.div>
  );
}

export default function SecuenciaScroll({ carpeta, carpetaVertical, total, capitulos, pantallas = 4, etiqueta }: Props) {
  const seccion = useRef<HTMLElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const imagenes = useRef<HTMLImageElement[]>([]);
  const ultimo = useRef(-1);
  const [fuente, setFuente] = useState(carpeta);
  const { scrollYProgress } = useScroll({ target: seccion, offset: ["start start", "end end"] });

  const dibujar = (i: number) => {
    const c = lienzo.current;
    const img = imagenes.current[i];
    if (!c || !img || !img.complete || img.naturalWidth === 0) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    // «cover»: llena el lienzo sin deformar.
    const escala = Math.max(c.width / img.naturalWidth, c.height / img.naturalHeight);
    const w = img.naturalWidth * escala;
    const h = img.naturalHeight * escala;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h);
    ultimo.current = i;
  };

  // En pantallas verticales usa el clip vertical, si lo hay.
  useEffect(() => {
    if (!carpetaVertical) return;
    const consulta = window.matchMedia("(max-aspect-ratio: 1/1)");
    const elegir = () => setFuente(consulta.matches ? carpetaVertical : carpeta);
    elegir();
    consulta.addEventListener("change", elegir);
    return () => consulta.removeEventListener("change", elegir);
  }, [carpeta, carpetaVertical]);

  // Precarga: el primero ya (póster), el resto en segundo plano.
  useEffect(() => {
    const lista: HTMLImageElement[] = [];
    for (let i = 0; i < total; i++) {
      const img = new Image();
      img.decoding = "async";
      img.src = ruta(fuente, i);
      if (i === 0) img.onload = () => dibujar(Math.max(ultimo.current, 0));
      lista.push(img);
    }
    imagenes.current = lista;
  }, [fuente, total]);

  // Ajusta el lienzo a su caja (máx. densidad 2 para no pesar en móvil).
  useEffect(() => {
    const c = lienzo.current;
    if (!c) return;
    const ajustar = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = Math.round(c.clientWidth * dpr);
      c.height = Math.round(c.clientHeight * dpr);
      dibujar(Math.max(ultimo.current, 0));
    };
    ajustar();
    const ro = new ResizeObserver(ajustar);
    ro.observe(c);
    return () => ro.disconnect();
  }, []);

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const i = Math.min(total - 1, Math.max(0, Math.round(p * (total - 1))));
    if (i !== ultimo.current) requestAnimationFrame(() => dibujar(i));
  });

  return (
    <section
      ref={seccion}
      className={styles.seccion}
      style={{ height: `${pantallas * 100}svh` }}
      aria-label={etiqueta}
    >
      <div className={styles.fijo}>
        <canvas ref={lienzo} className={styles.lienzo} aria-hidden="true" />
        <div className={styles.capas}>
          {capitulos.map((c) => (
            <TextoCapitulo key={c.titulo} capitulo={c} progreso={scrollYProgress} />
          ))}
        </div>
      </div>
    </section>
  );
}
