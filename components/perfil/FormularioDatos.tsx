"use client";

import { useActionState } from "react";
import Boton from "@/components/ui/Boton";
import CampoTexto from "@/components/ui/CampoTexto";
import campo from "@/components/ui/CampoTexto.module.css";
import { guardarPerfil, type EstadoDatosPerfil } from "@/lib/perfil/acciones";
import {
  FAMILIAS_PERFIL,
  LIMITES_PERFIL,
  PROVINCIAS_CUBA,
  type DatosPerfil,
} from "@/lib/perfil/datos";
import styles from "./Perfil.module.css";

export interface FormularioDatosProps {
  email: string;
  datos: DatosPerfil;
  /** Hoy en AAAA-MM-DD, para el `max` de la fecha (lo calcula el servidor). */
  hoy: string;
}

function ErrorCampo({ id, texto }: { id: string; texto?: string }) {
  if (!texto) return null;
  return (
    <p id={id} className={campo.error} role="alert">
      {texto}
    </p>
  );
}

export default function FormularioDatos({ email, datos, hoy }: FormularioDatosProps) {
  const [estado, accion, pendiente] = useActionState<EstadoDatosPerfil, FormData>(
    guardarPerfil,
    {},
  );
  const e = estado.errores ?? {};

  return (
    <form action={accion} className={styles.formulario} noValidate>
      <section className={styles.seccion} aria-labelledby="titulo-datos" id="datos">
        <header className={styles.seccionCabecera}>
          <h2 id="titulo-datos">Datos personales</h2>
          <p>Con ellos te reconocemos al confirmar el pedido.</p>
        </header>
        <div className={styles.campos}>
          <div className={styles.ancho}>
            <CampoTexto
              etiqueta="Nombre y apellidos"
              id="perfil-nombre"
              name="nombre"
              autoComplete="name"
              maxLength={LIMITES_PERFIL.nombre}
              defaultValue={datos.nombre ?? ""}
              error={e.nombre}
            />
          </div>
          <CampoTexto
            etiqueta="Teléfono / WhatsApp"
            id="perfil-telefono"
            tipo="tel"
            name="telefono"
            autoComplete="tel"
            inputMode="tel"
            placeholder="+53 5 123 4567"
            maxLength={LIMITES_PERFIL.telefono}
            defaultValue={datos.telefono ?? ""}
            ayuda="Te escribimos aquí para coordinar la entrega."
            error={e.telefono}
          />
          <div className={campo.campo}>
            <label htmlFor="perfil-nacimiento" className={campo.etiqueta}>
              Fecha de nacimiento <span className={styles.opcional}>(opcional)</span>
            </label>
            <input
              id="perfil-nacimiento"
              type="date"
              name="fechaNacimiento"
              autoComplete="bday"
              max={hoy}
              min="1900-01-01"
              defaultValue={datos.fechaNacimiento ?? ""}
              className={campo.control}
              aria-invalid={e.fechaNacimiento ? true : undefined}
              aria-describedby={e.fechaNacimiento ? "perfil-nacimiento-error" : undefined}
            />
            <ErrorCampo id="perfil-nacimiento-error" texto={e.fechaNacimiento} />
          </div>
          <div className={styles.ancho}>
            <CampoTexto
              etiqueta="Email"
              id="perfil-email"
              tipo="email"
              value={email}
              readOnly
              ayuda="Es tu usuario para entrar; no se cambia desde aquí."
            />
          </div>
        </div>
      </section>

      <section className={styles.seccion} aria-labelledby="titulo-entrega" id="entrega">
        <header className={styles.seccionCabecera}>
          <h2 id="titulo-entrega">Dirección de entrega</h2>
          <p>Donde te llevamos el pedido. Pagas en efectivo al recibirlo.</p>
        </header>
        <div className={styles.campos}>
          <div className={campo.campo}>
            <label htmlFor="perfil-provincia" className={campo.etiqueta}>
              Provincia
            </label>
            <select
              id="perfil-provincia"
              name="provincia"
              autoComplete="address-level1"
              defaultValue={datos.provincia ?? ""}
              className={`${campo.control} ${styles.selector}`}
              aria-invalid={e.provincia ? true : undefined}
              aria-describedby={e.provincia ? "perfil-provincia-error" : undefined}
            >
              <option value="">Elige una provincia</option>
              {PROVINCIAS_CUBA.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <ErrorCampo id="perfil-provincia-error" texto={e.provincia} />
          </div>
          <CampoTexto
            etiqueta="Municipio"
            id="perfil-municipio"
            name="municipio"
            autoComplete="address-level2"
            maxLength={LIMITES_PERFIL.municipio}
            defaultValue={datos.municipio ?? ""}
            error={e.municipio}
          />
          <div className={`${campo.campo} ${styles.ancho}`}>
            <label htmlFor="perfil-direccion" className={campo.etiqueta}>
              Dirección
            </label>
            <textarea
              id="perfil-direccion"
              name="direccion"
              autoComplete="street-address"
              rows={3}
              maxLength={LIMITES_PERFIL.direccion}
              defaultValue={datos.direccion ?? ""}
              className={`${campo.control} ${styles.area}`}
              aria-invalid={e.direccion ? true : undefined}
              aria-describedby={`perfil-direccion-ayuda${e.direccion ? " perfil-direccion-error" : ""}`}
            />
            <p id="perfil-direccion-ayuda" className={campo.ayuda}>
              Calle, número, entre calles y apartamento.
            </p>
            <ErrorCampo id="perfil-direccion-error" texto={e.direccion} />
          </div>
          <div className={styles.ancho}>
            <CampoTexto
              etiqueta="Referencias para encontrarte (opcional)"
              id="perfil-referencias"
              name="referenciasEntrega"
              maxLength={LIMITES_PERFIL.referencias}
              defaultValue={datos.referenciasEntrega ?? ""}
              placeholder="Casa de puerta verde, frente al parque"
              error={e.referenciasEntrega}
            />
          </div>
        </div>
      </section>

      <section className={styles.seccion} aria-labelledby="titulo-gustos" id="gustos">
        <header className={styles.seccionCabecera}>
          <h2 id="titulo-gustos">Tus familias olfativas</h2>
          <p>Marca las que te gustan y te recomendaremos mejor.</p>
        </header>
        <fieldset className={styles.familias}>
          <legend className="solo-lectura">Familias olfativas que te gustan</legend>
          {FAMILIAS_PERFIL.map((f) => (
            <label key={f.slug} className={styles.chip}>
              <input
                type="checkbox"
                name="familias"
                value={f.slug}
                defaultChecked={datos.familiasFavoritas.includes(f.slug)}
              />
              <span>{f.nombre}</span>
            </label>
          ))}
        </fieldset>
      </section>

      <div className={styles.barraGuardar}>
        <Boton type="submit" loading={pendiente}>
          Guardar cambios
        </Boton>
        <p role="status" className={styles.avisoOk} key={estado.marca}>
          {estado.guardado ? "Cambios guardados." : null}
        </p>
        {estado.errores ? (
          <p role="alert" className={styles.avisoError}>
            Revisa los campos marcados.
          </p>
        ) : null}
      </div>
    </form>
  );
}
