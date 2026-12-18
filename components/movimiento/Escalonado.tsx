"use client";

import { motion, type HTMLMotionProps, type Variants } from "motion/react";
import { CURVA } from "./Revelar";

const contenedor: Variants = {
  oculto: {},
  visible: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

const elemento: Variants = {
  oculto: { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: CURVA } },
};

/** Lista cuyos elementos entran uno tras otro al aparecer en pantalla. */
export function ListaEscalonada({ children, ...resto }: HTMLMotionProps<"ul">) {
  return (
    <motion.ul
      variants={contenedor}
      initial="oculto"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      {...resto}
    >
      {children}
    </motion.ul>
  );
}

/** Elemento de una `ListaEscalonada`. */
export function ElementoEscalonado({ children, ...resto }: HTMLMotionProps<"li">) {
  return (
    <motion.li variants={elemento} {...resto}>
      {children}
    </motion.li>
  );
}
