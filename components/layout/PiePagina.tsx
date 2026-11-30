import Contenedor from "@/components/ui/Contenedor";
import Enlace from "@/components/ui/Enlace";
import Marca from "@/components/ui/Marca";
import { IconoRedSocial } from "@/components/ui/IconoRedSocial";
import styles from "./PiePagina.module.css";

/**
 * Pie de página — Peache Perfumes (colofón de la revista).
 *
 * Móvil: marca; Tienda y Ayuda en dos columnas; contacto; redes; colofón.
 * Tablet (≥768px): dos columnas. Escritorio (≥1024px): marca + cuatro columnas.
 *
 * Reglas del sistema: filetes en vez de cajas, esquinas rectas, versalitas
 * espaciadas sólo en rótulos, rosa sólo en foco/hover de acción.
 */

const ENLACES_TIENDA = [
  { href: "/", etiqueta: "Inicio" },
  { href: "/catalogo", etiqueta: "Catálogo" },
  { href: "/pedidos", etiqueta: "Mis pedidos" },
  { href: "/perfil", etiqueta: "Mi perfil" },
];

// «Cómo comprar» es la sección de la portada; el resto son páginas por crear.
const ENLACES_AYUDA = [
  { href: "/#como-comprar", etiqueta: "Cómo comprar" },
  { href: "/preguntas-frecuentes", etiqueta: "Preguntas frecuentes" },
  { href: "/entregas", etiqueta: "Entregas" },
];

const ENLACES_LEGALES = [
  { href: "/terminos", etiqueta: "Términos" },
  { href: "/privacidad", etiqueta: "Privacidad" },
];

// Redes de la perfumería: rellena sólo estos tres datos.
// Las que se dejen vacías no se muestran (así nunca hay un icono que no lleva
// a ninguna parte).
const INSTAGRAM_USUARIO = "peache_perfumes"; // sin @
const FACEBOOK_PAGINA = ""; // aún sin crear: lo que va tras facebook.com/ (p. ej. "peacheperfumes")
const WHATSAPP_TELEFONO = "53724241"; // con código de país y sin signos

const REDES_SOCIALES: {
  nombre: string;
  icono: "instagram" | "facebook" | "whatsapp";
  url: string;
}[] = [
  {
    nombre: "WhatsApp",
    icono: "whatsapp",
    url: WHATSAPP_TELEFONO ? `https://wa.me/${WHATSAPP_TELEFONO}` : "",
  },
  {
    nombre: "Instagram",
    icono: "instagram",
    url: INSTAGRAM_USUARIO ? `https://www.instagram.com/${INSTAGRAM_USUARIO}/` : "",
  },
  {
    nombre: "Facebook",
    icono: "facebook",
    url: FACEBOOK_PAGINA ? `https://www.facebook.com/${FACEBOOK_PAGINA}` : "",
  },
];

export default function PiePagina() {
  const redes = REDES_SOCIALES.filter((red) => red.url);

  return (
    <footer className={styles.pie}>
      <Contenedor ancho="ancho" className={styles.interior}>
        <div className={styles.marca}>
          <Marca />
          <p className={styles.descripcion}>
            Perfumes originales en Cuba. Elige en el catálogo, reserva y paga en
            efectivo cuando lo tengas en la mano.
          </p>
        </div>

        <nav className={styles.bloque} aria-labelledby="pie-tienda">
          <h2 id="pie-tienda" className={styles.rotulo}>
            Tienda
          </h2>
          <ul className={styles.enlaces}>
            {ENLACES_TIENDA.map(({ href, etiqueta }) => (
              <li key={href}>
                <Enlace href={href}>{etiqueta}</Enlace>
              </li>
            ))}
          </ul>
        </nav>

        <nav className={styles.bloque} aria-labelledby="pie-ayuda">
          <h2 id="pie-ayuda" className={styles.rotulo}>
            Ayuda
          </h2>
          <ul className={styles.enlaces}>
            {ENLACES_AYUDA.map(({ href, etiqueta }) => (
              <li key={href}>
                <Enlace href={href}>{etiqueta}</Enlace>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.bloque}>
          <h2 className={styles.rotulo}>Visítanos</h2>
          <address className={styles.direccion}>
            Calle Línea e/ calle 20 y calle 22
            <br />
            Vedado, La Habana
          </address>
          <p className={styles.horario}>
            <span className={styles.etiqueta}>Horario</span>
            Lunes a sábado, 10:00 a. m. – 5:00 p. m.
          </p>

          {redes.length > 0 ? (
            <div className={styles.siguenos}>
              <span className={styles.etiqueta}>Síguenos</span>
              <ul className={styles.redes} aria-label="Redes sociales">
                {redes.map((red) => (
                  <li key={red.nombre}>
                    <a
                      href={red.url}
                      className={styles.red}
                      aria-label={`${red.nombre} de Peache Perfumes (se abre en una pestaña nueva)`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <IconoRedSocial red={red.icono} />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </Contenedor>

      <div className={styles.colofon}>
        <Contenedor ancho="ancho" className={styles.colofonInterior}>
          <p className={styles.copyright}>
            © {new Date().getFullYear()} Peache Perfumes. Todos los derechos reservados.
          </p>

          <nav aria-label="Información legal">
            <ul className={styles.legales}>
              {ENLACES_LEGALES.map(({ href, etiqueta }) => (
                <li key={href}>
                  <Enlace href={href}>{etiqueta}</Enlace>
                </li>
              ))}
            </ul>
          </nav>

          <p className={styles.credito}>
            Página creada por <strong>Sueiro Dev</strong>
          </p>

          <a href="#" className={styles.subir}>
            Volver arriba
          </a>
        </Contenedor>
      </div>
    </footer>
  );
}