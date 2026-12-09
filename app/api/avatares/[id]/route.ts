import { NextRequest, NextResponse } from "next/server";
import { obtenerSesionActual } from "@/lib/auth/acceso";
import { PATRON_ID_IMAGEN } from "@/lib/admin/imagenes";
import { leerAvatar } from "@/lib/perfil/repositorio";

/**
 * Foto de perfil de un cliente. Es un dato personal: sólo la ve su dueño
 * o un administrador, y nunca se guarda en cachés compartidas.
 * URL: /api/avatares/<usuarioId>?v=<marca> (la marca rompe la caché al cambiarla).
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!PATRON_ID_IMAGEN.test(id)) {
    return new NextResponse("No encontrada", { status: 404 });
  }

  const usuario = await obtenerSesionActual();
  if (!usuario || (usuario.id !== id && usuario.rol !== "admin")) {
    return new NextResponse("No encontrada", { status: 404 });
  }

  const foto = await leerAvatar(id);
  if (!foto) return new NextResponse("No encontrada", { status: 404 });

  return new NextResponse(new Uint8Array(foto.datos), {
    headers: {
      "Content-Type": foto.tipo,
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
