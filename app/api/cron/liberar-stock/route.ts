import { liberarStockExpirado } from "@/lib/pedidos/repositorio";

export const dynamic = "force-dynamic";

/**
 * Endpoint protegido para cron (cada 5 min). Libera el stock de pedidos
 * pendientes cuya reserva de 30 min expiró y los cancela automáticamente.
 * Protección: cabecera `Authorization: Bearer <CRON_SECRET>`.
 */
export async function GET(req: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return Response.json({ error: "CRON_SECRET no configurado" }, { status: 500 });
  }

  const auth = req.headers.get("authorization");
  if (!auth || !auth.startsWith("Bearer ")) {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }
  const token = auth.slice("Bearer ".length);
  if (token !== secret) {
    return Response.json({ error: "Token inválido" }, { status: 401 });
  }

  const liberados = await liberarStockExpirado();
  return Response.json({ liberados });
}
