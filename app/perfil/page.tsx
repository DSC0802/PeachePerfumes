import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Contenedor from "@/components/ui/Contenedor";
import FotoPerfil from "@/components/perfil/FotoPerfil";
import FormularioDatos from "@/components/perfil/FormularioDatos";
import FormularioContrasena from "@/components/perfil/FormularioContrasena";
import styles from "@/components/perfil/Perfil.module.css";
import TarjetaPerfil from "@/components/fidelidad/TarjetaPerfil";
import { obtenerSesionActual } from "@/lib/auth/acceso";
import { NOMBRE_COOKIE } from "@/lib/auth/constantes";
import { camposCompletados, inicialesPerfil } from "@/lib/perfil/datos";
import { obtenerPerfil } from "@/lib/perfil/repositorio";

export const metadata: Metadata = {
  title: "Mi perfil",
  description: "Gestiona tu foto, tus datos y tu dirección de entrega en Peache Perfumes.",
};

const mesAno = new Intl.DateTimeFormat("es-CU", { month: "long", year: "numeric", timeZone: "UTC" });

const INDICE = [
  { href: "#datos", texto: "Datos personales" },
  { href: "#entrega", texto: "Dirección de entrega" },
  { href: "#gustos", texto: "Familias olfativas" },
  { href: "#contrasena", texto: "Contraseña" },
];

export default async function PaginaPerfil() {
  const tieneCookie = (await cookies()).get(NOMBRE_COOKIE)?.value;
  const usuario = await obtenerSesionActual();
  if (!usuario) {
    redirect(`/login?next=/perfil${tieneCookie ? "&aviso=expirada" : ""}`);
  }

  const perfil = await obtenerPerfil(usuario.id);
  if (!perfil) redirect("/login?next=/perfil");

  const tieneFoto = perfil.fotoActualizadaEn !== null;
  const { hechos, total } = camposCompletados({ ...perfil, tieneFoto });
  const hoy = new Date().toISOString().slice(0, 10);

  return (
    <Contenedor seccion>
      <h1>Mi perfil</h1>

      <div className={styles.perfil}>
        <aside className={styles.ficha} aria-label="Tu ficha">
          <FotoPerfil
            usuarioId={perfil.id}
            iniciales={inicialesPerfil(perfil.nombre, perfil.email)}
            version={perfil.fotoActualizadaEn?.getTime() ?? null}
          />

          <div className={styles.identidad}>
            {perfil.nombre ? <p className={styles.nombre}>{perfil.nombre}</p> : null}
            <p className={styles.email}>{perfil.email}</p>
          </div>

          <dl className={styles.datosFicha}>
            <div>
              <dt>Cliente desde</dt>
              <dd>{mesAno.format(perfil.creadoEn)}</dd>
            </div>
            <div>
              <dt>Pedidos</dt>
              <dd>
                <data value={perfil.pedidos} className="cifras">
                  {perfil.pedidos}
                </data>{" "}
                <Link href="/pedidos" className={styles.enlace}>
                  Ver mis pedidos
                </Link>
              </dd>
            </div>
          </dl>

          <div className={styles.progreso}>
            <p>
              Perfil completo: <span className="cifras">{hechos} de {total}</span>
            </p>
            <span className={styles.barra} aria-hidden="true">
              <span style={{ inlineSize: `${(hechos / total) * 100}%` }} />
            </span>
          </div>

          <nav aria-label="Secciones del perfil" className={styles.indice}>
            <ul>
              {INDICE.map((s) => (
                <li key={s.href}>
                  <a href={s.href}>{s.texto}</a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <div className={styles.contenido}>
          <TarjetaPerfil usuarioId={perfil.id} />
          <FormularioDatos
            email={perfil.email}
            hoy={hoy}
            datos={{
              nombre: perfil.nombre,
              telefono: perfil.telefono,
              fechaNacimiento: perfil.fechaNacimiento,
              provincia: perfil.provincia,
              municipio: perfil.municipio,
              direccion: perfil.direccion,
              referenciasEntrega: perfil.referenciasEntrega,
              familiasFavoritas: perfil.familiasFavoritas,
            }}
          />
          <FormularioContrasena />
        </div>
      </div>
    </Contenedor>
  );
}
