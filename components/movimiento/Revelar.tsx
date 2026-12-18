"use client";

import { motion, type HTMLMotionProps } from "motion/react";

/** Curva de la casa: salida rápida y llegada suave (= --ease-out). */
export const CURVA = [0.16, 1, 0.3, 1] as const;

export interface RevelarProps extends HTMLMotionProps<"div"> {
  /** Retraso en segundos (para encadenar bloques). */
  retraso?: number;
  /** Distancia de subida en píxeles. */
  distancia?: number;
}

/**
 * Bloque que entra subiendo y fundiéndose la primera vez que aparece en
 * pantalla. Con «reducir movimiento» sólo se funde.
 */
export default function Revelar({ retraso = 0, distancia = 24, children, ...resto }: RevelarProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: distancia }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.7, ease: CURVA, delay: retraso }}
      {...resto}
    >
      {children}
    </motion.div>
  );
}
