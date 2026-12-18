/**
 * Recortes de frascos reales sacados de la foto de portada
 * (public/identidadvisual/portada-movil.webp). Sirven mientras no haya foto
 * de estudio de cada perfume; cuando exista `producto.imagen`, manda esa.
 */
export const FRASCOS_REALES: Readonly<Record<string, string>> = {
  "odyssey-mandarin-sky-elixir-edp": "/identidadvisual/frascos/odyssey-mandarin-sky-elixir-edp.webp",
  "lattafa-khamrah-qahwa": "/identidadvisual/frascos/lattafa-khamrah-qahwa.webp",
  "lattafa-mayar-cherry-intense-edp": "/identidadvisual/frascos/lattafa-mayar-cherry-intense-edp.webp",
  "club-de-nuit-iconic-edp": "/identidadvisual/frascos/club-de-nuit-iconic-edp.webp",
};

export function frascoReal(slug?: string): string | undefined {
  return slug ? FRASCOS_REALES[slug] : undefined;
}
