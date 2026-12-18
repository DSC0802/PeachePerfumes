import type { Producto } from "@/lib/catalogo";
import { aDatosTarjeta } from "@/components/catalogo/datosTarjeta";
import TarjetaProducto from "@/components/catalogo/TarjetaProducto";
import Boton from "@/components/ui/Boton";
import Contenedor from "@/components/ui/Contenedor";
import { ElementoEscalonado, ListaEscalonada } from "@/components/movimiento/Escalonado";
import Revelar from "@/components/movimiento/Revelar";
import styles from "./SeccionDestacados.module.css";

/**
 * «Destacados»: los perfumes en rejilla, cada uno en el escenario de su
 * familia. Entran uno tras otro al llegar a la sección.
 */
export default function SeccionDestacados({
  productos,
  total,
}: {
  productos: Producto[];
  /** Perfumes en todo el catálogo (para el enlace «Ver los N»). */
  total: number;
}) {
  if (productos.length === 0) return null;

  return (
    <section className={styles.seccion} aria-labelledby="destacados-titulo">
      <Contenedor ancho="ancho">
        <Revelar className={styles.cabecera}>
          <div>
            <p className={styles.antetitulo}>La tienda</p>
            <h2 id="destacados-titulo" className={styles.titulo}>
              Perfumes destacados
            </h2>
          </div>
          <Boton variante="secundario" tamano="md" href="/catalogo">
            Ver los {total} perfumes
          </Boton>
        </Revelar>

        <ListaEscalonada className={styles.rejilla}>
          {productos.map((producto) => (
            <ElementoEscalonado key={producto.slug} className={styles.celda}>
              <TarjetaProducto producto={aDatosTarjeta(producto)} />
            </ElementoEscalonado>
          ))}
        </ListaEscalonada>
      </Contenedor>
    </section>
  );
}
