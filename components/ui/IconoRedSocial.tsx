import type { IconType } from "react-icons";
import { FaFacebookF, FaInstagram, FaWhatsapp } from "react-icons/fa6";

/**
 * Iconos de marca de las redes sociales (Font Awesome 6 vía react-icons).
 * Heredan el color del texto (currentColor) y miden 1em, o el tamaño que les
 * dé el CSS del contenedor. Son decorativos: el enlace lleva su aria-label.
 */
const ICONOS = {
  instagram: FaInstagram,
  facebook: FaFacebookF,
  whatsapp: FaWhatsapp,
} satisfies Record<string, IconType>;

export type RedSocial = keyof typeof ICONOS;

export function IconoRedSocial({ red, className }: { red: RedSocial; className?: string }) {
  const Icono = ICONOS[red];
  return <Icono className={className} aria-hidden="true" focusable="false" />;
}
