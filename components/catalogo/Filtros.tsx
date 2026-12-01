"use client";

import { useSyncExternalStore } from "react";
import Boton from "@/components/ui/Boton";
import HojaModal from "@/components/ui/HojaModal";
import styles from "./Filtros.module.css";

/** Opción de filtro: `id` es SIEMPRE el valor del query param (`?familia=floral`). */
export interface OpcionChip {
  id: string;
  nombre: string;
}

/** Un grupo de filtro de selección única (Familia, Marca, Categoría). */
export interface GrupoFiltro {
  id: string;
  titulo: string;
  opciones: OpcionChip[];
  /** Id de la opción activa (`?<grupo>=`), si la hay. */
  activa: string | null;
  onToggle: (id: string) => void;
}

/** ¿Pantalla de escritorio (≥1024px)? Decide entre panel en línea y hoja inferior. */
function useEscritorio(): boolean {
  return useSyncExternalStore(
    (avisar) => {
      const consulta = window.matchMedia("(min-width: 1024px)");
      consulta.addEventListener("change", avisar);
      return () => consulta.removeEventListener("change", avisar);
    },
    () => window.matchMedia("(min-width: 1024px)").matches,
    () => false,
  );
}

/** Botón «Filtros · n»: vive en la barra de herramientas, siempre visible. */
export function BotonFiltros({
  abierto,
  activos,
  onClick,
}: {
  abierto: boolean;
  activos: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={styles.trigger}
      aria-expanded={abierto}
      aria-controls="filtros-panel"
      onClick={onClick}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2 4h12M4 8h8M6.5 12h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      {activos > 0 ? `Filtros · ${activos}` : "Filtros"}
    </button>
  );
}

/**
 * Contenido de los filtros, plegado por defecto para que mande la rejilla:
 * - escritorio (≥1024px): panel en línea bajo la barra de herramientas;
 * - móvil y tablet: hoja inferior.
 * Opciones = `<button aria-pressed>`: cada pulsación escribe la URL.
 */
export interface FiltrosProps {
  grupos: GrupoFiltro[];
  abierto: boolean;
  onCerrar: () => void;
  onLimpiar: () => void;
  /** Conteo para «Ver n perfumes» (pie de la hoja). */
  totalResultados: number;
}

export default function Filtros({ grupos, abierto, onCerrar, onLimpiar, totalResultados }: FiltrosProps) {
  const escritorio = useEscritorio();
  const hayActivos = grupos.some((g) => g.activa);

  const lista = grupos.map((grupo) => {
    const idTitulo = `filtro-${grupo.id}`;
    return (
      <div key={grupo.id} className={styles.grupo} role="group" aria-labelledby={idTitulo}>
        <p className={styles.grupoTitulo} id={idTitulo}>
          {grupo.titulo}
        </p>
        <ul className={styles.opciones}>
          {grupo.opciones.map((opcion) => (
            <li key={opcion.id}>
              <button
                type="button"
                className={styles.opcion}
                aria-pressed={grupo.activa === opcion.id}
                onClick={() => grupo.onToggle(opcion.id)}
              >
                {opcion.nombre}
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  });

  if (escritorio) {
    if (!abierto) return null;
    return (
      <section id="filtros-panel" className={styles.panel} aria-label="Filtros">
        <div className={styles.columnas}>{lista}</div>
        {hayActivos ? (
          <div className={styles.pie}>
            <Boton variante="terciario" onClick={onLimpiar}>
              Quitar filtros
            </Boton>
          </div>
        ) : null}
      </section>
    );
  }

  return (
    <HojaModal
      id="filtros-panel"
      abierto={abierto}
      onCerrar={onCerrar}
      titulo="Filtros"
      etiquetaCerrar="Cerrar filtros"
      variante="inferior"
      pie={
        <>
          <Boton variante="secundario" onClick={onLimpiar}>
            Quitar filtros
          </Boton>
          <Boton variante="primario" onClick={onCerrar}>
            <span aria-live="polite">
              {`Ver ${totalResultados} ${totalResultados === 1 ? "perfume" : "perfumes"}`}
            </span>
          </Boton>
        </>
      }
    >
      {lista}
    </HojaModal>
  );
}