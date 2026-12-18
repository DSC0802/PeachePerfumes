import Link from "next/link";
import type { Producto } from "@/lib/catalogo";
import { nombreFamilia } from "@/components/landing/familias";
import Boton from "@/components/ui/Boton";
import Contenedor from "@/components/ui/Contenedor";
import MarcoImagen from "@/components/ui/MarcoImagen";
import Precio from "@/components/ui/Precio";
import BotonAnadir from "./BotonAnadir";
import styles from "./Portada.module.css";

/** «noviembre de 2026», en la hora de Cuba. */
function edicion(): string {
  return new Intl.DateTimeFormat("es-ES", {
    month: "long",
    year: "numeric",
    timeZone: "America/Havana",
  }).format(new Date());
}

/**
 * Banner de móvil (archivo en `public/`). Debe coincidir EXACTAMENTE con el
 * nombre y la extensión del archivo subido (Vercel distingue mayúsculas).
 * Alternativa más ligera con buena calidad: "/identidadvisual/portada-movil.webp".
 */
const BANNER_MOVIL = "/identidadvisual/portada-movil.webp";

/** Eslogan por defecto (sin repetir el pago al recibir ni la asesoría del lema). */
const ESLOGAN = "Un aroma para cada persona y cada ocasión, siempre original.";

export interface PortadaProps {
  /** Título principal de la sección Inicio (el logotipo «Peache» se añade detrás). */
  titulo: string;
  /** Eslogan bajo el título. Si no se pasa, se usa el eslogan de la tienda. */
  entradilla?: string;
  /** Perfume que se presenta como «Selección del mes» (escaparate de la derecha). */
  producto: Producto | null;
}

export default function Portada({ titulo, entradilla = ESLOGAN, producto }: PortadaProps) {
  const notas = producto
    ? [...producto.notas.salida, ...producto.notas.corazon].slice(0, 3).join(", ")
    : "";

  return (
    <section className={styles.portada} aria-labelledby="portada-titulo">
      <Contenedor ancho="ancho">
        {/* ---------- Cabecera de la revista ---------- */}
        <p className={styles.edicion}>
          <span>Perfumes originales en Cuba</span>
          <span>Edición de {edicion()}</span>
          <span>Pagas en efectivo al recibir</span>
        </p>

        {/* ---------- Sólo móvil: banner a sangre, el titular va debajo ---------- */}
        <div
          className={styles.bannerMovil}
          // Mínimos en línea: la proporción y el recorte no dependen de la hoja
          // de estilos, así la imagen no se deforma nunca.
          style={{ position: "relative", aspectRatio: "1672 / 941" }}
        >
          {/* <img> plano (como el logotipo del titular): no depende del optimizador
              de next/image. loading="lazy" evita descargarla en escritorio,
              donde el banner está oculto. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={BANNER_MOVIL}
            alt="Selección de perfumes originales sobre pedestales blancos, con el logotipo de Peache Perfumes"
            width={1672}
            height={941}
            loading="lazy"
            decoding="async"
            className={styles.bannerImagen}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "center",
            }}
          />
        </div>

        <div className={producto ? styles.rejilla : styles.rejillaSola}>
          {/* ---------- Izquierda: titular y eslogan ---------- */}
          <div className={styles.texto}>
            <p className={styles.kicker}>Número de este mes</p>

            <h1 id="portada-titulo" className={styles.titulo}>
              {titulo}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/identidadvisual/peache-titulo.png"
                alt="Peache"
                className={styles.logoPeache}
              />
            </h1>

            <p className={styles.entradilla}>{entradilla}</p>

            <p className={styles.lema}>«Huele, elige, reserva. Asesoría incluida.»</p>

            <Boton variante="secundario" tamano="lg" href="/catalogo">
              Ver el catálogo
            </Boton>
          </div>

          {/* ---------- Derecha: escaparate (foto grande + ficha) ---------- */}
          {producto ? (
            <div className={styles.escaparate}>
              <figure className={styles.foto}>
                <p className={styles.etiquetaOferta}>Selección del mes</p>
                <MarcoImagen
                  variante="ficha"
                  imagen={producto.imagen}
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  prioridad
                  className={styles.marco}
                />
                <figcaption className={styles.pie}>
                  {producto.nombre}, de {producto.marca}
                </figcaption>
              </figure>

              <article className={styles.destacado} aria-labelledby="portada-producto">
                <div className={styles.ficha}>
                  <p className={styles.marca}>{producto.marca}</p>
                  <h2 id="portada-producto" className={styles.nombre}>
                    <Link href={`/producto/${producto.slug}`}>{producto.nombre}</Link>
                  </h2>
                  <p className={styles.meta}>
                    {nombreFamilia(producto.familia)} ·{" "}
                    <span className="cifras">{producto.tamano}</span>
                    {notas ? <> · {notas}</> : null}
                  </p>
                </div>
                <div className={styles.compra}>
                  <Precio
                    valor={producto.precio}
                    moneda={producto.moneda}
                    variante="ficha"
                    className={styles.precio}
                  />
                  <BotonAnadir producto={producto} />
                </div>
              </article>
            </div>
          ) : null}
        </div>
      </Contenedor>
    </section>
  );
}