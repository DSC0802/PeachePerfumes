"use client";

import { useState } from "react";
import type { ReactElement } from "react";
import Image from "next/image";
import type { CSSProperties } from "react";
import type { FamiliaOlfativa } from "@/lib/catalogo";
import { frascoReal } from "./frascosReales";
import styles from "./MarcoImagen.module.css";

/**
 * §14 de docs/design/componentes.md — Tratamiento de imágenes.
 * Marco que protege la foto: fondo `--color-surface-alt` siempre detrás,
 * recorte fijo por contexto, `object-fit: cover` sin filtros jamás, y
 * placeholder con el imagotipo provisional cuando no hay foto o falla (§14.9).
 */
export type VarianteMarco = "tarjeta" | "hero" | "editorial" | "ficha";

export interface MarcoImagenProps {
  variante: VarianteMarco;
  /** Sin `imagen` (o si la foto falla) se muestra el placeholder neutro. */
  imagen?: { src: string; /** Vacío dentro de la tarjeta (§7); descriptivo en ficha/hero. */ alt?: string };
  /** Recomendación `sizes` de next/image; por defecto la de arquitectura §9. */
  sizes?: string;
  /** Sólo para el LCP (hero de portada / imagen principal de ficha) (§14.6). */
  prioridad?: boolean;
  className?: string;
  /** Tiñe el escenario y el frasco ilustrado con el color de la familia. */
  familia?: FamiliaOlfativa;
  /** Marca que se lee en la etiqueta del frasco ilustrado (sin foto). */
  marca?: string;
  /** Sin foto: si hay un recorte real del frasco (frascosReales.ts), se usa. */
  slug?: string;
}

const SIZES: Record<VarianteMarco, string> = {
  tarjeta: "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 300px",
  hero: "(max-width: 1024px) 100vw, 50vw",
  editorial: "(max-width: 1024px) 100vw, 55vw",
  ficha: "(max-width: 1024px) 100vw, 45vw",
};

/**
 * Sin foto, el perfume sigue siendo el protagonista: un frasco ilustrado
 * en el color de su familia olfativa, con la marca en la etiqueta.
 */
function FrascoIlustrado({ marca }: { marca?: string }): ReactElement {
  const rotulo = (marca ?? "Peache").trim().toUpperCase().slice(0, 14);
  return (
    <svg className={styles.frasco} viewBox="0 0 120 160" aria-hidden="true" data-frasco="">
      <ellipse cx="60" cy="152" rx="36" ry="4.5" className={styles.sombra} />
      <rect x="45" y="6" width="30" height="26" rx="5" className={styles.tapon} />
      <rect x="51" y="31" width="18" height="10" rx="2" className={styles.cuello} />
      <rect x="20" y="40" width="80" height="108" rx="16" className={styles.vidrio} />
      <rect x="25" y="66" width="70" height="77" rx="12" className={styles.liquido} />
      <rect x="29" y="48" width="7" height="86" rx="3.5" className={styles.brillo} />
      <rect x="37" y="86" width="46" height="30" rx="4" className={styles.etiqueta} />
      <text x="60" y="104" textAnchor="middle" className={styles.rotulo} textLength={rotulo.length > 8 ? 38 : undefined} lengthAdjust="spacingAndGlyphs">
        {rotulo}
      </text>
    </svg>
  );
}

export default function MarcoImagen({
  variante,
  imagen,
  sizes,
  prioridad = false,
  className,
  familia,
  marca,
  slug,
}: MarcoImagenProps) {
  const [falla, setFalla] = useState(false);
  const hayFoto = Boolean(imagen?.src) && !falla;

  const clases = [styles.marco, styles[`marco--${variante}`], className]
    .filter(Boolean)
    .join(" ");

  const tinte = familia
    ? ({
        "--escenario": `var(--familia-${familia}, var(--color-photo))`,
        "--tinta": `var(--familia-tinta-${familia}, var(--color-text-subtle))`,
      } as CSSProperties)
    : undefined;

  return (
    <div className={clases} style={tinte} data-familia={familia}>
      {hayFoto ? (
        <Image
          className={styles.foto}
          src={imagen?.src ?? ""}
          alt={imagen?.alt ?? ""}
          fill
          sizes={sizes ?? SIZES[variante]}
          priority={prioridad}
          onError={() => setFalla(true)}
          // Si la foto ya falló antes de hidratar, onError no llega: se comprueba al montar.
          ref={(el) => {
            if (el && el.complete && el.naturalWidth === 0) setFalla(true);
          }}
        />
      ) : frascoReal(slug) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className={styles.recorte}
          data-frasco=""
          src={frascoReal(slug)}
          alt={imagen?.alt ?? ""}
          loading={prioridad ? "eager" : "lazy"}
          decoding="async"
        />
      ) : (
        <span className={styles.placeholder} aria-hidden="true">
          <FrascoIlustrado marca={marca} />
        </span>
      )}
    </div>
  );
}
