import { NextRequest, NextResponse } from "next/server";
import { idDesdeSegmento, leerImagen } from "@/lib/admin/imagenes";

/**
 * Sirve la foto de un producto guardada en la BD (columna bytea).
 * URL: /api/imagenes/<id-del-producto>[.<versión>]
 * `s-maxage` es lo que hace que la CDN de Vercel la guarde: sin él, cada
 * petición vuelve a leerla de la BD y gasta su cuota de transferencia. Es seguro
 * también sin versión (fotos antiguas): al cambiar una foto, su URL estrena versión.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const id = idDesdeSegmento((await params).id);
  if (!id) return new NextResponse("Imagen no encontrada", { status: 404 });

  try {
    const imagen = await leerImagen(id);
    if (!imagen) return new NextResponse("Imagen no encontrada", { status: 404 });

    return new NextResponse(new Uint8Array(imagen.datos), {
      headers: {
        "Content-Type": imagen.tipo,
        "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
      },
    });
  } catch (error) {
    console.error("[imagenes] no se pudo leer la foto", error);
    return new NextResponse("Error interno", { status: 500 });
  }
}
