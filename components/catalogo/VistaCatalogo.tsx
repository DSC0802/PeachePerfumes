"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { FamiliaOlfativa, OrdenCatalogo } from "@/lib/catalogo";
import Boton from "@/components/ui/Boton";
import EstadoVacio from "@/components/ui/EstadoVacio";
import { FAMILIAS } from "@/components/landing/familias";
import Buscador from "./Buscador";
import Filtros, { BotonFiltros, type GrupoFiltro } from "./Filtros";
import SelectorOrden from "./SelectorOrden";
import TituloCatalogo from "./TituloCatalogo";
import { ORDEN_DEFECTO } from "./ordenes";
import type { OpcionMarca } from "./marcas";
import styles from "./VistaCatalogo.module.css";

/** Estado en URL de `/catalogo`: la URL es la única fuente. */
interface EstadoUrl {
  q?: string;
  familia?: FamiliaOlfativa | null;
  marca?: string | null;
  categoria?: string | null;
  orden?: OrdenCatalogo;
}

export interface VistaCatalogoProps {
  /** `?q=` aplicado (normalizado en la página: 2–60 caracteres). */
  q: string;
  orden: OrdenCatalogo;
  familia: FamiliaOlfativa | null;
  /** Slug de `?marca=` (ya validado contra `marcas`). */
  marca: string | null;
  marcas: OpcionMarca[];
  /** Slug de `?categoria=`. */
  categoria: string | null;
  categorias: { id: string; nombre: string }[];
  /** Resultados ya filtrados en el servidor. */
  conteo: number;
  /** Rejilla de resultados (Server Component) o `null` si no hay. */
  children: ReactNode;
}

/** Espera del debounce de búsqueda: la URL no late por tecla. */
const ESPERA_BUSQUEDA_MS = 300;

/**
 * Pantalla de `/catalogo`: título → herramientas (buscar · Filtros · ordenar)
 * → filtros plegados → resumen → rejilla a todo el ancho. Sin filtros se ve el
 * catálogo completo; «Filtros» abre un panel (escritorio) o una hoja (móvil).
 * Cliente sólo aquí: cada control escribe la URL (`replace` para búsqueda,
 * `push` para filtros y orden) y los resultados los recalcula el servidor.
 */
export default function VistaCatalogo({
  q,
  orden,
  familia,
  marca,
  marcas,
  categoria,
  categorias,
  conteo,
  children,
}: VistaCatalogoProps) {
  const router = useRouter();
  const [pendiente, lanzarTransicion] = useTransition();
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);

  // Buffer de lo tecleado (no es estado de resultados: eso es `?q=`).
  const [busqueda, setBusqueda] = useState(q);
  const [qPrevia, setQPrevia] = useState(q);
  // Última `q` escrita por nosotros: una `q` distinta es externa (Atrás/Adelante).
  const [qNuestra, setQNuestra] = useState<string | null>(null);
  const relojBusqueda = useRef<ReturnType<typeof setTimeout> | null>(null);

  if (qPrevia !== q) {
    setQPrevia(q);
    if (q !== qNuestra) setBusqueda(q);
  }

  useEffect(
    () => () => {
      if (relojBusqueda.current) clearTimeout(relojBusqueda.current);
    },
    [],
  );

  const estadoActual: EstadoUrl = { q: q || undefined, familia, marca, categoria, orden };

  function construirUrl(siguiente: EstadoUrl): string {
    const params = new URLSearchParams();
    if (siguiente.q) params.set("q", siguiente.q);
    if (siguiente.categoria) params.set("categoria", siguiente.categoria);
    if (siguiente.familia) params.set("familia", siguiente.familia);
    if (siguiente.marca) params.set("marca", siguiente.marca);
    // El orden por defecto se omite: ausente ≡ ORDEN_DEFECTO.
    if (siguiente.orden && siguiente.orden !== ORDEN_DEFECTO) params.set("orden", siguiente.orden);
    const consulta = params.toString();
    return consulta ? `/catalogo?${consulta}` : "/catalogo";
  }

  function navegar(siguiente: EstadoUrl, metodo: "push" | "replace") {
    const href = construirUrl(siguiente);
    // Transición: la rejilla actual sigue visible; sin salto de scroll.
    lanzarTransicion(() => {
      if (metodo === "push") router.push(href, { scroll: false });
      else router.replace(href, { scroll: false });
    });
  }

  const fochearBusqueda = () => document.getElementById("q")?.focus();

  function limpiarFiltros(llevaFocoAlBuscador: boolean) {
    navegar({ ...estadoActual, familia: null, marca: null, categoria: null }, "push");
    if (llevaFocoAlBuscador) fochearBusqueda();
  }

  function limpiarBusqueda() {
    if (relojBusqueda.current) clearTimeout(relojBusqueda.current);
    setBusqueda("");
    setQNuestra(null);
    navegar({ ...estadoActual, q: undefined }, "replace");
    fochearBusqueda();
  }

  function limpiarBusquedaYFiltros() {
    if (relojBusqueda.current) clearTimeout(relojBusqueda.current);
    setBusqueda("");
    setQNuestra(null);
    navegar({ ...estadoActual, q: undefined, familia: null, marca: null, categoria: null }, "push");
    fochearBusqueda();
  }

  function escribirBusqueda(texto: string) {
    setBusqueda(texto);
    if (relojBusqueda.current) clearTimeout(relojBusqueda.current);
    const limpio = texto.trim();
    // 1 carácter: error junto al campo, sin tocar la URL (q de 2–60).
    if (limpio.length === 1) return;
    relojBusqueda.current = setTimeout(() => {
      relojBusqueda.current = null;
      if (limpio === q) return;
      const siguiente = limpio.length > 0 ? limpio : undefined;
      setQNuestra(siguiente ?? null);
      navegar({ ...estadoActual, q: siguiente }, "replace");
    }, ESPERA_BUSQUEDA_MS);
  }

  // Grupos de filtro (selección única; pulsar la activa la quita).
  const grupos: GrupoFiltro[] = [
    {
      id: "familia",
      titulo: "Familia",
      opciones: FAMILIAS.map((f) => ({ id: f.slug, nombre: f.nombre })),
      activa: familia,
      onToggle: (id) =>
        navegar({ ...estadoActual, familia: familia === id ? null : (id as FamiliaOlfativa) }, "push"),
    },
    {
      id: "marca",
      titulo: "Marca",
      opciones: marcas,
      activa: marca,
      onToggle: (id) => navegar({ ...estadoActual, marca: marca === id ? null : id }, "push"),
    },
    {
      id: "categoria",
      titulo: "Categoría",
      opciones: categorias,
      activa: categoria,
      onToggle: (id) => navegar({ ...estadoActual, categoria: categoria === id ? null : id }, "push"),
    },
  ];

  // Filtros activos, como etiquetas que se quitan de una en una.
  const activos: { id: string; nombre: string; quitar: () => void }[] = [];
  for (const grupo of grupos) {
    const activa = grupo.activa;
    if (!activa) continue;
    activos.push({
      id: grupo.id,
      nombre: grupo.opciones.find((o) => o.id === activa)?.nombre ?? activa,
      quitar: () => grupo.onToggle(activa),
    });
  }

  const hayQ = q.length > 0;
  const hayFiltros = activos.length > 0;
  const errorBusqueda =
    busqueda.trim().length === 1 ? "Escribe al menos 2 letras para buscar." : undefined;

  function pintarEstadoVacio(): ReactNode {
    if (!hayQ && !hayFiltros) {
      return (
        <EstadoVacio
          titulo="El catálogo está vacío"
          apoyo="Cuando publiquemos los primeros perfumes, aparecerán aquí."
        />
      );
    }
    if (hayQ && !hayFiltros) {
      return (
        <EstadoVacio titulo={`No encontramos perfumes para «${q}».`} variante="inline">
          <Boton variante="terciario" onClick={limpiarBusqueda}>
            Limpiar búsqueda
          </Boton>
        </EstadoVacio>
      );
    }
    if (!hayQ && hayFiltros) {
      return (
        <EstadoVacio titulo="Ningún perfume coincide con los filtros seleccionados." variante="inline">
          <Boton variante="terciario" onClick={() => limpiarFiltros(true)}>
            Quitar filtros
          </Boton>
        </EstadoVacio>
      );
    }
    return (
      <EstadoVacio
        titulo={`No encontramos perfumes para «${q}» con los filtros aplicados.`}
        variante="inline"
      >
        <Boton variante="terciario" onClick={limpiarBusquedaYFiltros}>
          Limpiar búsqueda y filtros
        </Boton>
      </EstadoVacio>
    );
  }

  return (
    <div className={styles.vista}>
      <TituloCatalogo />

      {/* Herramientas: buscar · Filtros · ordenar */}
      <div className={styles.herramientas}>
        <Buscador valor={busqueda} onCambio={escribirBusqueda} error={errorBusqueda} className={styles.buscador} />
        <BotonFiltros
          abierto={filtrosAbiertos}
          activos={activos.length}
          onClick={() => setFiltrosAbiertos((abierto) => !abierto)}
        />
        <SelectorOrden valor={orden} onChange={(o) => navegar({ ...estadoActual, orden: o }, "push")} />
      </div>

      <Filtros
        grupos={grupos}
        abierto={filtrosAbiertos}
        onCerrar={() => setFiltrosAbiertos(false)}
        onLimpiar={() => limpiarFiltros(false)}
        totalResultados={conteo}
      />

      {/* Resumen: conteo + filtros activos, que se quitan de uno en uno */}
      <div className={styles.resumen}>
        <p className={styles.conteo} aria-live="polite" aria-atomic="true">
          {conteo === 1 ? "1 perfume" : `${conteo} perfumes`}
        </p>
        {hayFiltros ? (
          <ul className={styles.activos} aria-label="Filtros aplicados">
            {activos.map((activo) => (
              <li key={activo.id}>
                <button
                  type="button"
                  className={styles.etiqueta}
                  onClick={activo.quitar}
                  aria-label={`Quitar filtro ${activo.nombre}`}
                >
                  {activo.nombre}
                  <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                    <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.4" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {/* Fuera del `aria-busy`: si no, el aviso live se difiere hasta terminar. */}
      {pendiente ? (
        <p className="solo-lectura" role="status">
          Cargando…
        </p>
      ) : null}

      <div className={styles.resultados} aria-busy={pendiente || undefined}>
        {conteo > 0 ? children : pintarEstadoVacio()}
      </div>
    </div>
  );
}