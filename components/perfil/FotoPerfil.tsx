"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Boton from "@/components/ui/Boton";
import { quitarFotoPerfil, subirFotoPerfil } from "@/lib/perfil/acciones";
import styles from "./Perfil.module.css";

/** Lado del recorte cuadrado que se sube: nítido en pantallas 2x a 192 px. */
const LADO = 512;

/**
 * Recorta al centro y reduce la foto en el navegador antes de subirla:
 * una foto de móvil de 4 MB queda en ~40 KB. Sin dependencias.
 */
async function prepararFoto(archivo: File): Promise<Blob> {
  const imagen = await createImageBitmap(archivo);
  const lado = Math.min(imagen.width, imagen.height);
  const lienzo = document.createElement("canvas");
  lienzo.width = LADO;
  lienzo.height = LADO;
  const ctx = lienzo.getContext("2d");
  if (!ctx) throw new Error("sin canvas");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    imagen,
    (imagen.width - lado) / 2,
    (imagen.height - lado) / 2,
    lado,
    lado,
    0,
    0,
    LADO,
    LADO,
  );
  imagen.close();
  const comoBlob = (tipo: string) =>
    new Promise<Blob | null>((resolver) => lienzo.toBlob(resolver, tipo, 0.86));
  const webp = await comoBlob("image/webp");
  if (webp && webp.type === "image/webp") return webp;
  const jpg = await comoBlob("image/jpeg");
  if (!jpg) throw new Error("sin blob");
  return jpg;
}

export interface FotoPerfilProps {
  usuarioId: string;
  iniciales: string;
  /** Marca de tiempo de la foto guardada, o null si no hay. */
  version: number | null;
}

export default function FotoPerfil({ usuarioId, iniciales, version }: FotoPerfilProps) {
  const router = useRouter();
  const entrada = useRef<HTMLInputElement>(null);
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [pendiente, iniciarTransicion] = useTransition();

  const src =
    vistaPrevia ?? (version !== null ? `/api/avatares/${usuarioId}?v=${version}` : null);

  function elegir() {
    entrada.current?.click();
  }

  function alCambiar(evento: React.ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0];
    evento.target.value = ""; // permite volver a elegir la misma foto
    if (!archivo) return;
    setMensaje(null);

    iniciarTransicion(async () => {
      let subida: Blob = archivo;
      try {
        subida = await prepararFoto(archivo);
      } catch {
        // Formato que el navegador no sabe dibujar: lo valida el servidor.
      }
      const local = URL.createObjectURL(subida);
      setVistaPrevia(local);

      const datos = new FormData();
      datos.append("foto", subida, "foto");
      const resultado = await subirFotoPerfil(datos);
      if (resultado.error) {
        setVistaPrevia(null);
        URL.revokeObjectURL(local);
        setMensaje({ tipo: "error", texto: resultado.error });
        return;
      }
      setMensaje({ tipo: "ok", texto: "Foto guardada." });
      router.refresh();
    });
  }

  function quitar() {
    setMensaje(null);
    iniciarTransicion(async () => {
      await quitarFotoPerfil();
      setVistaPrevia(null);
      setMensaje({ tipo: "ok", texto: "Foto quitada." });
      router.refresh();
    });
  }

  return (
    <div className={styles.foto}>
      <div className={styles.retrato} aria-busy={pendiente || undefined}>
        {src ? (
          // Foto privada servida por /api/avatares: sin optimizador de imágenes.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="Tu foto de perfil" width={192} height={192} />
        ) : (
          <span className={styles.iniciales} aria-hidden="true">
            {iniciales}
          </span>
        )}
      </div>

      <input
        ref={entrada}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="solo-lectura"
        tabIndex={-1}
        aria-hidden="true"
        onChange={alCambiar}
      />

      <div className={styles.fotoAcciones}>
        <Boton variante="secundario" tamano="sm" onClick={elegir} loading={pendiente}>
          {src ? "Cambiar foto" : "Subir foto"}
        </Boton>
        {src && !pendiente ? (
          <Boton variante="terciario" tamano="sm" onClick={quitar}>
            Quitar foto
          </Boton>
        ) : null}
      </div>
      <p className={styles.fotoAyuda}>JPG, PNG o WebP. La recortamos en círculo.</p>

      {/* aria-live sin role=status: la página ya tiene el aviso «Cambios guardados». */}
      <p aria-live="polite" className={styles.avisoOk}>
        {mensaje?.tipo === "ok" ? mensaje.texto : null}
      </p>
      {mensaje?.tipo === "error" ? (
        <p role="alert" className={styles.avisoError}>
          {mensaje.texto}
        </p>
      ) : null}
    </div>
  );
}
