"use client";

import { useActionState, useEffect, useRef } from "react";
import Boton from "@/components/ui/Boton";
import CampoTexto from "@/components/ui/CampoTexto";
import { cambiarContrasena, type EstadoContrasena } from "@/lib/perfil/acciones";
import styles from "./Perfil.module.css";

export default function FormularioContrasena() {
  const [estado, accion, pendiente] = useActionState<EstadoContrasena, FormData>(
    cambiarContrasena,
    {},
  );
  const formulario = useRef<HTMLFormElement>(null);
  const e = estado.errores ?? {};

  // Tras cambiarla, vaciar los campos: no dejar contraseñas a la vista.
  useEffect(() => {
    if (estado.guardado) formulario.current?.reset();
  }, [estado.marca, estado.guardado]);

  return (
    <form ref={formulario} action={accion} className={styles.formulario} noValidate>
      <section className={styles.seccion} aria-labelledby="titulo-contrasena" id="contrasena">
        <header className={styles.seccionCabecera}>
          <h2 id="titulo-contrasena">Contraseña</h2>
          <p>Al cambiarla se cierra tu sesión en los demás dispositivos.</p>
        </header>
        <div className={styles.campos}>
          <div className={styles.ancho}>
            <CampoTexto
              etiqueta="Contraseña actual"
              id="perfil-clave-actual"
              tipo="password"
              name="actual"
              autoComplete="current-password"
              error={e.actual}
            />
          </div>
          <CampoTexto
            etiqueta="Nueva contraseña"
            id="perfil-clave-nueva"
            tipo="password"
            name="nueva"
            autoComplete="new-password"
            ayuda="Mínimo 8 caracteres."
            error={e.nueva}
          />
          <CampoTexto
            etiqueta="Repite la nueva contraseña"
            id="perfil-clave-repetida"
            tipo="password"
            name="repetida"
            autoComplete="new-password"
            error={e.repetida}
          />
        </div>
        <div className={styles.acciones}>
          <Boton type="submit" variante="secundario" loading={pendiente}>
            Cambiar contraseña
          </Boton>
          <p aria-live="polite" className={styles.avisoOk}>
            {estado.guardado ? "Contraseña cambiada." : null}
          </p>
        </div>
      </section>
    </form>
  );
}
