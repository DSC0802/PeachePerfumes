import type { Metadata } from "next";
import Link from "next/link";
import Boton from "@/components/ui/Boton";
import Contenedor from "@/components/ui/Contenedor";
import styles from "@/components/info/Informativa.module.css";

/**
 * Entregas. Cuenta el proceso real de la tienda: pedido → mensaje por WhatsApp
 * → día y lugar acordados → recibes y pagas en efectivo. Aquí los números
 * sí van, porque es una secuencia.
 */

export const metadata: Metadata = {
  title: "Entregas",
  description:
    "Cómo coordinamos la entrega de tus perfumes: acordamos día y lugar contigo y pagas en efectivo al recibir.",
};

const PASOS = [
  {
    titulo: "Haces tu pedido",
    texto:
      "Añade tus perfumes al carrito y deja tu nombre y tu teléfono de WhatsApp.",
  },
  {
    titulo: "Te escribimos",
    texto:
      "Confirmamos que tenemos disponible lo que pediste y resolvemos cualquier duda sobre los perfumes.",
  },
  {
    titulo: "Acordamos día y lugar",
    texto:
      "Tú nos dices cuándo y dónde te viene bien; lo coordinamos por WhatsApp.",
  },
  {
    titulo: "Recibes y pagas",
    texto:
      "Pagas en efectivo cuando tienes el perfume en la mano, no antes.",
  },
];

const RECOMENDACIONES = [
  "Pon un número de WhatsApp que uses a diario: por ahí te escribimos.",
  "Responde el mensaje de confirmación para que reservemos tu pedido.",
  "Ten el efectivo listo para el momento de la entrega.",
];

export default function PaginaEntregas() {
  return (
    <div className={styles.pagina}>
      <Contenedor ancho="ancho">
        <header className={styles.cabecera}>
          <h1 className={styles.titulo}>Entregas</h1>
          <p className={styles.intro}>
            Coordinamos cada entrega contigo: tú eliges el día y el lugar, y pagas cuando
            tienes el perfume en la mano.
          </p>
        </header>

        <div className={styles.contenido} style={{ paddingTop: "var(--space-9)" }}>
          <section className={styles.grupo} aria-labelledby="entregas-pasos">
            <h2 id="entregas-pasos" className={styles.grupoTitulo}>
              Así funciona
            </h2>
            <ol className={styles.pasos}>
              {PASOS.map((paso, i) => (
                <li key={paso.titulo} className={styles.paso}>
                  <span className={`${styles.pasoNumero} cifras`} aria-hidden="true">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className={styles.pasoTitulo}>{paso.titulo}</h3>
                    <p className={styles.pasoTexto}>{paso.texto}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className={styles.bloque} aria-labelledby="entregas-pago">
            <h2 id="entregas-pago" className={styles.grupoTitulo}>
              Pago al recibir
            </h2>
            <p className={styles.pasoTexto}>
              Pagas en efectivo en el momento de la entrega, con el perfume en la mano.
              Nunca te pedimos dinero por adelantado. Los precios se publican en USD y en
              CUP, y confirmamos contigo la moneda al acordar la entrega.
            </p>
          </section>

          <section className={styles.bloque} aria-labelledby="entregas-consejos">
            <h2 id="entregas-consejos" className={styles.grupoTitulo}>
              Para que todo salga bien
            </h2>
            <ul className={styles.lista}>
              {RECOMENDACIONES.map((texto) => (
                <li key={texto}>{texto}</li>
              ))}
            </ul>
            <p className={styles.pasoTexto}>
              ¿Más dudas? Mira las{" "}
              <Link href="/preguntas-frecuentes">preguntas frecuentes</Link>.
            </p>
          </section>
        </div>

        <aside className={styles.cierre} aria-labelledby="entregas-cierre">
          <h2 id="entregas-cierre" className={styles.cierreTitulo}>
            Elige tu perfume
          </h2>
          <p className={styles.cierreTexto}>
            Añade tus favoritos al carrito y nosotros nos encargamos de coordinar el resto.
          </p>
          <Boton variante="secundario" tamano="lg" href="/catalogo">
            Ver el catálogo
          </Boton>
        </aside>
      </Contenedor>
    </div>
  );
}
