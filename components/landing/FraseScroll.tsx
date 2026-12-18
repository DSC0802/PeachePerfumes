"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import Contenedor from "@/components/ui/Contenedor";
import styles from "./FraseScroll.module.css";

/**
 * Frase grande que se «enciende» palabra a palabra mientras la recorres con
 * el scroll. El texto completo está siempre en el DOM (lectores de pantalla).
 */
function Palabra({
  texto,
  progreso,
  rango,
}: {
  texto: string;
  progreso: MotionValue<number>;
  rango: [number, number];
}) {
  const opacidad = useTransform(progreso, rango, [0.5, 1]);
  return (
    <span className={styles.palabra}>
      <motion.span style={{ opacity: opacidad }}>{texto}</motion.span>{" "}
    </span>
  );
}

export default function FraseScroll({ frase }: { frase: string }) {
  const bloque = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: bloque, offset: ["start 0.85", "end 0.45"] });
  const palabras = frase.split(/\s+/);

  return (
    <section className={styles.seccion} aria-label="Nuestra promesa">
      <Contenedor ancho="ancho">
        <p ref={bloque} className={styles.frase}>
          {palabras.map((palabra, i) => (
            <Palabra
              key={`${palabra}-${i}`}
              texto={palabra}
              progreso={scrollYProgress}
              rango={[i / palabras.length, (i + 1) / palabras.length]}
            />
          ))}
        </p>
      </Contenedor>
    </section>
  );
}
