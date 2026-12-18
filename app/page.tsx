import type { Metadata } from "next";
import { catalogo, type Producto } from "@/lib/catalogo";
import Hojeador from "@/components/landing/Hojeador";
import PasosPedido from "@/components/landing/PasosPedido";
import Portada from "@/components/landing/Portada";
import SeccionDestacados from "@/components/landing/SeccionDestacados";
import EscaparateScroll from "@/components/landing/EscaparateScroll";
import FraseScroll from "@/components/landing/FraseScroll";
import SecuenciaScroll from "@/components/landing/SecuenciaScroll";
import { FRASCOS_REALES } from "@/components/ui/frascosReales";
import SeccionExplorar, { type FilaFamilia } from "@/components/landing/SeccionExplorar";
import SeccionMarcas, { type FilaMarca } from "@/components/landing/SeccionMarcas";
import { FAMILIAS } from "@/components/landing/familias";

/**
 * Portada moderna (2026-12-18): titular y foto real de los perfumes →
 * destacados en rejilla → un perfume por página que se hojea → familias →
 * marcas → cómo comprar. Datos desde `@/lib/catalogo`.
 */

const LIMITE_PAGINAS = 8;
const LIMITE_DESTACADOS = 8;

export const metadata: Metadata = {
  description:
    "Peache Perfumes: perfumes originales en Cuba con precio publicado y pago en efectivo al recibir.",
  openGraph: {
    type: "website",
    title: "Peache Perfumes — Perfumes originales en Cuba",
    description:
      "Descubre perfumes auténticos con precio publicado y pago en efectivo al recibir.",
    images: [
      {
        url: "/opengraph-image.jpg",
        width: 1200,
        height: 630,
        alt: "Peache Perfumes — Perfumes originales en Cuba",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Peache Perfumes — Perfumes originales en Cuba",
    description: "Perfumes auténticos, precio publicado, pago al recibir.",
    images: ["/twitter-image.jpg"],
  },
};

/** Perfume que la portada presenta como «Selección del mes» (el de más stock). */
async function productoConMasStock(): Promise<Producto | null> {
  return catalogo.obtenerProductoConMasStock();
}

/** Recuento y notas más repetidas por familia, a partir del catálogo real. */
function indiceFamilias(productos: Producto[]): FilaFamilia[] {
  return FAMILIAS.map(({ slug, nombre }) => {
    const deFamilia = productos.filter((p) => p.familia === slug);
    const frecuencia = new Map<string, number>();
    for (const p of deFamilia) {
      for (const nota of [...p.notas.salida, ...p.notas.corazon, ...p.notas.fondo]) {
        const clave = nota.trim().toLowerCase();
        frecuencia.set(clave, (frecuencia.get(clave) ?? 0) + 1);
      }
    }
    const notas = [...frecuencia.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es"))
      .slice(0, 4)
      .map(([nota]) => nota);
    return { slug, nombre, total: deFamilia.length, notas };
  });
}

/** «ARMAF» y «Armaf» son la misma marca: se agrupa por slug sin tildes ni mayúsculas. */
function slugMarca(marca: string): string {
  return marca
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Marcas del catálogo real, de más a menos perfumes (y por orden alfabético). */
function indiceMarcas(productos: Producto[]): FilaMarca[] {
  const marcas = new Map<string, FilaMarca>();
  for (const p of productos) {
    const slug = slugMarca(p.marca);
    if (!slug) continue;
    const fila = marcas.get(slug);
    if (fila) fila.total += 1;
    else marcas.set(slug, { slug, nombre: p.marca.trim(), total: 1 });
  }
  return [...marcas.values()].sort(
    (a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre, "es"),
  );
}

export default async function PaginaInicio() {
  const [todos, categorias] = await Promise.all([
    catalogo.listarProductos(),
    catalogo.listarCategorias(),
  ]);
  // Portada: el Mandarin Sky si está (tiene recorte real para el arco); si no, el de más stock.
  const enPortada =
    todos.find((p) => p.slug === "odyssey-mandarin-sky-elixir-edp") ?? (await productoConMasStock());
  // Las páginas del número: todos los productos sin repetir el de portada.
  // Secuencia cinemática del frasco (clip hecho con HyperFrames → fotogramas con FFmpeg).
  const mandarin = todos.find((p) => p.slug === "odyssey-mandarin-sky-elixir-edp");
  const capitulos = mandarin
    ? [
        { desde: 0, hasta: 0.31, titulo: mandarin.nombre, texto: `${mandarin.marca} · ${mandarin.tamano}` },
        { desde: 0.31, hasta: 0.67, titulo: "Al abrirlo", texto: mandarin.notas.salida.slice(0, 3).join(" · ") },
        { desde: 0.67, hasta: 1, titulo: "Lo que queda en la piel", texto: [...mandarin.notas.corazon, ...mandarin.notas.fondo].slice(0, 4).join(" · ") },
      ]
    : [];

  const paginas = todos.filter((p) => p.slug !== enPortada?.slug).slice(0, LIMITE_PAGINAS);
  // Destacados: los marcados como tales; si no llegan a 4, se completan con el resto.
  const marcados = todos.filter((p) => p.destacado);
  const destacados = (marcados.length >= 4
    ? marcados
    : [...marcados, ...todos.filter((p) => !p.destacado)]
  ).slice(0, LIMITE_DESTACADOS);

  return (
    <>
      {/* El eslogan sale del propio componente (ESLOGAN en Portada.tsx). */}
      <Portada titulo="Perfumes originales que pagas al recibir" producto={enPortada} />

      {mandarin ? (
        <SecuenciaScroll
          carpeta="/secuencias/mandarin-sky"
          carpetaVertical="/secuencias/mandarin-sky-movil"
          total={168}
          etiqueta={`${mandarin.nombre}, de cerca`}
          capitulos={capitulos}
        />
      ) : null}

      <FraseScroll frase="Perfumes originales, con asesoría y sin pagar por adelantado: pagas cuando lo tienes en la mano." />

      <EscaparateScroll productos={todos.filter((p) => p.slug in FRASCOS_REALES)} />

      <SeccionDestacados productos={destacados} total={todos.length} />

      <Hojeador productos={paginas} />

      <SeccionExplorar familias={indiceFamilias(todos)} categorias={categorias} />

      <SeccionMarcas marcas={indiceMarcas(todos)} />

      <PasosPedido />
    </>
  );
}