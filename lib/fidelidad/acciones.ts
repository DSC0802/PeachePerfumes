"use server";

/**
 * Acciones del panel para la Tarjeta Peache. Verifican `requerirAdmin()`
 * (el proxy no cubre las server actions).
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requerirAdmin } from "@/lib/auth/acceso";
import { ajustarSellos, ErrorAjuste, guardarReglas } from "./repositorio";
import { validarReglas, type ReglasFidelidad } from "./reglas";

export interface EstadoFormularioFidelidad {
  ok?: string;
  error?: string;
  errores?: Partial<Record<keyof ReglasFidelidad, string>>;
}

export async function guardarReglasAccion(
  _estado: EstadoFormularioFidelidad,
  formData: FormData,
): Promise<EstadoFormularioFidelidad> {
  const admin = await requerirAdmin();
  const resultado = validarReglas({
    activo: formData.get("activo")?.toString(),
    perfumesPorTarjeta: formData.get("perfumesPorTarjeta")?.toString(),
    descuentoPct: formData.get("descuentoPct")?.toString(),
    topeUsd: formData.get("topeUsd")?.toString(),
    vigenciaMeses: formData.get("vigenciaMeses")?.toString(),
  });
  if (!resultado.ok) return { error: "Revisa los campos marcados.", errores: resultado.errores };

  try {
    await guardarReglas(resultado.reglas, admin.id);
  } catch (error) {
    console.error("[fidelidad] guardarReglas", error);
    return { error: "No se pudieron guardar las reglas. Revisa la conexión con la base de datos." };
  }
  revalidatePath("/", "layout");
  return {
    ok: resultado.reglas.activo
      ? "Reglas guardadas. La tarjeta está activa."
      : "Reglas guardadas. La tarjeta está en pausa: no se suman sellos nuevos.",
  };
}

/** Ajuste manual de sellos (ventas por WhatsApp o en mano, correcciones). */
export async function ajustarSellosAccion(formData: FormData): Promise<void> {
  const admin = await requerirAdmin();
  const usuarioId = formData.get("usuarioId")?.toString() ?? "";
  const cantidad = Number(formData.get("cantidad"));
  const signo = formData.get("operacion") === "quitar" ? -1 : 1;
  const motivo = (formData.get("motivo")?.toString() ?? "").trim().slice(0, 200);

  let aviso: string;
  if (!/^[0-9a-f-]{36}$/i.test(usuarioId)) aviso = "error:No encontramos ese cliente.";
  else if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 20) aviso = "error:Escribe cuántos sellos, de 1 a 20.";
  else if (!motivo) aviso = "error:Escribe el motivo del ajuste: queda en el historial.";
  else {
    try {
      const { premios } = await ajustarSellos(usuarioId, signo * cantidad, motivo, admin.id);
      aviso = `ok:Sellos ajustados.${premios > 0 ? ` Completó la tarjeta: ${premios === 1 ? "ganó un premio" : `ganó ${premios} premios`}.` : ""}`;
    } catch (error) {
      if (!(error instanceof ErrorAjuste)) throw error;
      aviso = `error:${error.message}`;
    }
  }
  revalidatePath("/dashboard/fidelidad");
  redirect(`/dashboard/fidelidad?aviso=${encodeURIComponent(aviso)}#tarjetas`);
}
