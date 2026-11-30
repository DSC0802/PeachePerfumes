import type { Metadata } from "next";
import Boton from "@/components/ui/Boton";
import Contenedor from "@/components/ui/Contenedor";
import styles from "@/components/info/Informativa.module.css";

/**
 * Preguntas frecuentes. Acordeón con <details>: funciona sin JavaScript, con
 * teclado y con lector de pantalla. Las respuestas salen sólo de lo que la
 * tienda ya publica (pago al recibir, entrega acordada, asesoría incluida).
 */

export const metadata: Metadata = {
  title: "Preguntas frecuentes",
  description:
    "Cómo pedir, cómo pagar y cómo recibes tus perfumes originales en Cuba con Peache Perfumes.",
};

interface Pregunta {
  pregunta: string;
  respuesta: string;
}

interface Grupo {
  id: string;
  titulo: string;
  preguntas: Pregunta[];
}

const GRUPOS: Grupo[] = [
  {
    id: "pedidos",
    titulo: "Pedidos",
    preguntas: [
      {
        pregunta: "¿Cómo hago un pedido?",
        respuesta:
          "Añade los perfumes que quieras al carrito y deja tu nombre y tu teléfono de WhatsApp. Te escribimos para confirmar el pedido y acordar la entrega.",
      },
      {
        pregunta: "¿Cómo sé si un perfume está disponible?",
        respuesta:
          "Cada ficha muestra el precio y las unidades disponibles. Si un perfume no aparece en el catálogo, no lo tenemos en este momento.",
      },
      {
        pregunta: "No sé cuál elegir. ¿Me ayudan?",
        respuesta:
          "Sí, la asesoría está incluida. Cuéntanos qué aromas te gustan y para qué ocasión lo quieres, y te recomendamos opciones del catálogo.",
      },
      {
        pregunta: "¿Dónde veo mis pedidos?",
        respuesta:
          "En la sección «Mis pedidos», con tu cuenta. También puedes preguntarnos por WhatsApp cómo va el tuyo.",
      },
    ],
  },
  {
    id: "pago",
    titulo: "Pago",
    preguntas: [
      {
        pregunta: "¿Cuándo pago?",
        respuesta:
          "Pagas en efectivo cuando recibes el perfume en la mano. Nunca te pedimos dinero por adelantado.",
      },
      {
        pregunta: "¿En qué moneda se paga?",
        respuesta:
          "Los precios se muestran en USD y en CUP; puedes cambiar entre las dos con el selector de la cabecera. La moneda de pago la confirmamos contigo al coordinar la entrega.",
      },
      {
        pregunta: "¿Puedo ver el perfume antes de pagar?",
        respuesta:
          "Sí. Como pagas al recibir, puedes ver tu perfume antes de entregar el dinero.",
      },
    ],
  },
  {
    id: "entrega",
    titulo: "Entrega",
    preguntas: [
      {
        pregunta: "¿Cómo se coordina la entrega?",
        respuesta:
          "Después de tu pedido te escribimos por WhatsApp para acordar el día y el lugar donde lo recibes. Más detalles en la página de Entregas.",
      },
      {
        pregunta: "¿Dónde y cuándo puedo contactarles?",
        respuesta:
          "Estamos en Calle Línea e/ calle 20 y calle 22, Vedado, La Habana. Atendemos de lunes a sábado, de 10:00 a. m. a 5:00 p. m.",
      },
    ],
  },
  {
    id: "perfumes",
    titulo: "Perfumes",
    preguntas: [
      {
        pregunta: "¿Los perfumes son originales?",
        respuesta:
          "Sí. Solo vendemos perfumes originales, de las casas que aparecen en el catálogo.",
      },
      {
        pregunta: "¿Qué es una familia olfativa?",
        respuesta:
          "Es el grupo de perfumes que comparten un mismo carácter: floral, amaderado, cítrico, oriental, frutal o gourmand. Si ya sabes cuál te gusta, el índice por familias de la portada te lleva directo a ella.",
      },
      {
        pregunta: "¿Qué son las notas de salida, corazón y fondo?",
        respuesta:
          "Son las tres etapas del aroma. La salida es lo primero que hueles y dura poco; el corazón define el carácter del perfume; el fondo es lo que queda en la piel durante más tiempo.",
      },
      {
        pregunta: "¿De cuántos ml es cada perfume?",
        respuesta: "El tamaño aparece en la ficha de cada perfume, junto al precio.",
      },
    ],
  },
];

// Datos estructurados para buscadores (se escapa "<" para incrustarlos en HTML).
const DATOS_ESTRUCTURADOS = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: GRUPOS.flatMap((g) =>
    g.preguntas.map((p) => ({
      "@type": "Question",
      name: p.pregunta,
      acceptedAnswer: { "@type": "Answer", text: p.respuesta },
    })),
  ),
}).replace(/</g, "\\u003c");

export default function PaginaPreguntasFrecuentes() {
  return (
    <div className={styles.pagina}>
      <Contenedor ancho="ancho">
        <header className={styles.cabecera}>
          <h1 className={styles.titulo}>Preguntas frecuentes</h1>
          <p className={styles.intro}>
            Lo que más nos preguntan antes de pedir. Si no encuentras tu duda, escríbenos
            por WhatsApp y te respondemos.
          </p>
        </header>

        <div className={styles.cuerpo}>
          <nav aria-label="Temas de preguntas frecuentes">
            <ul className={styles.indice}>
              {GRUPOS.map((g) => (
                <li key={g.id}>
                  <a href={`#${g.id}`}>{g.titulo}</a>
                </li>
              ))}
            </ul>
          </nav>

          <div className={styles.contenido}>
            {GRUPOS.map((g) => (
              <section key={g.id} id={g.id} className={styles.grupo} aria-labelledby={`${g.id}-t`}>
                <h2 id={`${g.id}-t`} className={styles.grupoTitulo}>
                  {g.titulo}
                </h2>
                <div className={styles.preguntas}>
                  {g.preguntas.map((p) => (
                    <details key={p.pregunta} className={styles.pregunta}>
                      <summary>{p.pregunta}</summary>
                      <p className={styles.respuesta}>{p.respuesta}</p>
                    </details>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>

        <aside className={styles.cierre} aria-labelledby="faq-cierre">
          <h2 id="faq-cierre" className={styles.cierreTitulo}>
            ¿Listo para elegir?
          </h2>
          <p className={styles.cierreTexto}>
            Mira el catálogo completo y añade tus favoritos al carrito.
          </p>
          <Boton variante="secundario" tamano="lg" href="/catalogo">
            Ver el catálogo
          </Boton>
        </aside>
      </Contenedor>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: DATOS_ESTRUCTURADOS }}
      />
    </div>
  );
}
