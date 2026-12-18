"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/**
 * Configuración global de Motion: respeta «reducir movimiento» del sistema
 * (sin desplazamientos ni escalas; sólo fundidos) y fija la curva de la casa.
 */
export default function ProveedorMovimiento({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
      {children}
    </MotionConfig>
  );
}
