import type { Metadata } from "next";
import {
  catalogo,
  type FamiliaOlfativa,
  type OrdenCatalogo,
} from "@/lib/catalogo";
import RejillaCatalogo from "@/components/catalogo/RejillaCatalogo";
import TarjetaProducto from "@/components/catalogo/TarjetaProducto";
import { aDatosTarjeta } from "@/components/catalogo/datosTarjeta";
import VistaCatalogo from "@/components/catalogo/VistaCatalogo";
import { opcionesMarcas, slugMarca } from "@/components/catalogo/marcas";
import { ORDEN_DEFECTO, esOrdenVisible } from "@/components/catalogo/ordenes";
import Contenedor from "@/components/ui/Contenedor";
import { FAMILIAS } from "@/components/landing/familias";

/**
 * `/catalogo`: Server Component. Lee `searchParams`, los normaliza y consulta
 * sólo `catalogo` de `@/lib/catalogo`. Sin parámetros se muestra el catálogo
 * COMPLETO (orden A→Z); `?q=`, `?familia=`, `?marca=`, `?categoria=` y
 * `?orden=` lo acotan. La URL es el único estado.
 */

/** Título con template del layout («Catálogo · Peache Perfumes»). */
export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Catálogo",
    description:
      "Todo el catálogo de Peache Perfumes: busca por nombre, filtra por familia olfativa, marca y categoría, y ordénalo por precio o nombre.",
    openGraph: {
      type: "website",
      title: "Catálogo | Peache Perfumes",
      description:
        "Descubre todos nuestros perfumes originales con precio publicado y pago en efectivo al recibir.",
      images: [
        {
          url: "/opengraph-image.jpg",
          width: 1200,
          height: 630,
          alt: "Catálogo Peache Perfumes",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "Catálogo | Peache Perfumes",
      description: "Perfumes originales en Cuba con precio publicado y pago al recibir.",
      images: ["/twitter-image.jpg"],
    },
  };
}

/** Primer valor de un parámetro repetido (`?q=a&q=b` → «a»). */
function primero(valor: string | string[] | undefined): string {
  const suelto = Array.isArray(valor) ? valor[0] : valor;
  return typeof suelto === "string" ? suelto : "";
}

/** Las familias de `FamiliaOlfativa`, validadas por su slug. */
function esFamilia(valor: string): valor is FamiliaOlfativa {
  return FAMILIAS.some((entrada) => entrada.slug === valor);
}

export default async function PaginaCatalogo({
  searchParams,
}: {
  searchParams: Promise<{ [clave: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;

  // Normalización defensiva de la URL: lo desconocido o fuera de rango se
  // ignora y se muestra el listado por defecto.
  const qCruda = primero(params.q).trim();
  const q = qCruda.length >= 2 && qCruda.length <= 60 ? qCruda : "";

  const familiaCruda = primero(params.familia);
  const familia: FamiliaOlfativa | null = esFamilia(familiaCruda) ? familiaCruda : null;

  const ordenCrudo = primero(params.orden);
  const orden: OrdenCatalogo = esOrdenVisible(ordenCrudo) ? ordenCrudo : ORDEN_DEFECTO;

  // Categorías y marcas disponibles (la lista de marcas sale del catálogo
  // completo, sin filtros, para que las opciones no cambien al filtrar).
  const [categorias, todos] = await Promise.all([
    catalogo.listarCategorias(),
    catalogo.listarProductos({ orden: ORDEN_DEFECTO }),
  ]);
  const marcas = opcionesMarcas(todos);

  const categoriaCruda = primero(params.categoria);
  const categoria: string | null =
    categoriaCruda && categorias.some((entrada) => entrada.slug === categoriaCruda)
      ? categoriaCruda
      : null;

  const marcaCruda = primero(params.marca);
  const marca: string | null = marcas.some((entrada) => entrada.id === marcaCruda)
    ? marcaCruda
    : null;

  const filtrados = await catalogo.listarProductos({
    // `orden` SIEMPRE explícito: la pantalla no depende del defecto del endpoint.
    orden,
    busqueda: q || undefined,
    familia: familia ?? undefined,
    categoria: categoria ?? undefined,
  });

  // La marca se filtra aquí: el repositorio no la recibe como parámetro.
  const productos = marca
    ? filtrados.filter((producto) => slugMarca(producto.marca) === marca)
    : filtrados;

  return (
    <Contenedor ancho="ancho">
      <VistaCatalogo
        q={q}
        orden={orden}
        familia={familia}
        marca={marca}
        marcas={marcas}
        categoria={categoria}
        categorias={categorias.map((entrada) => ({
          id: entrada.slug,
          nombre: entrada.nombre,
        }))}
        conteo={productos.length}
      >
        {productos.length > 0 ? (
          <RejillaCatalogo>
            {productos.map((producto) => (
              <TarjetaProducto key={producto.id} producto={aDatosTarjeta(producto)} />
            ))}
          </RejillaCatalogo>
        ) : null}
      </VistaCatalogo>
    </Contenedor>
  );
}