/**
 * Marcas del catálogo: slug estable para la URL (`?marca=armaf`) y nombre
 * legible. El catálogo guarda algunas en mayúsculas («ARMAF»); aquí se muestran
 * como «Armaf». «ARMAF» y «Armaf» son la misma marca.
 */
export interface OpcionMarca {
  id: string;
  nombre: string;
}

export function slugMarca(marca: string): string {
  return marca
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function nombreMarca(marca: string): string {
  const limpio = marca.trim();
  if (limpio !== limpio.toUpperCase()) return limpio;
  return limpio
    .toLowerCase()
    .replace(/(^|\s)(\S)/g, (_, espacio: string, letra: string) => espacio + letra.toUpperCase());
}

/** Opciones del filtro, sin repetidas y por orden alfabético. */
export function opcionesMarcas(productos: { marca: string }[]): OpcionMarca[] {
  const mapa = new Map<string, OpcionMarca>();
  for (const { marca } of productos) {
    const id = slugMarca(marca);
    if (id && !mapa.has(id)) mapa.set(id, { id, nombre: nombreMarca(marca) });
  }
  return [...mapa.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}
