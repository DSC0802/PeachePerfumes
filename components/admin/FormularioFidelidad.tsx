"use client";

import { startTransition, useActionState, useState } from "react";
import Boton from "@/components/ui/Boton";
import CampoTexto from "@/components/ui/CampoTexto";
import TarjetaSellos from "@/components/fidelidad/TarjetaSellos";
import auth from "@/components/auth/FormularioAuth.module.css";
import { guardarReglasAccion, type EstadoFormularioFidelidad } from "@/lib/fidelidad/acciones";
import { calcularDescuento, fraseRegla, LIMITES, type ReglasFidelidad } from "@/lib/fidelidad/reglas";
import { formatearImporte } from "@/lib/moneda/formato";
import styles from "./Fidelidad.module.css";

const PORCENTAJES = [10, 15, 20, 25, 30, 40, 50];
const VIGENCIAS = [
  { valor: "3", texto: "A los 3 meses" },
  { valor: "6", texto: "A los 6 meses" },
  { valor: "12", texto: "A los 12 meses" },
  { valor: "nunca", texto: "Nunca" },
];

/**
 * Reglas de la Tarjeta Peache con vista previa en vivo: la tarjeta tal como
 * la verá el cliente y lo que cuesta un premio con los precios y costos reales.
 */
export default function FormularioFidelidad({
  reglas,
  referencia,
}: {
  reglas: ReglasFidelidad;
  /** Precio y costo medio del catálogo (null si no hay costos registrados). */
  referencia: { precioUsd: number; costoUsd: number | null } | null;
}) {
  const [estado, accion, guardando] = useActionState<EstadoFormularioFidelidad, FormData>(guardarReglasAccion, {});
  const [activo, setActivo] = useState(reglas.activo);
  const [perfumes, setPerfumes] = useState(reglas.perfumesPorTarjeta);
  const [pct, setPct] = useState(reglas.descuentoPct);
  const [tope, setTope] = useState(reglas.topeUsd === null ? "" : reglas.topeUsd.toFixed(2));
  const [vigencia, setVigencia] = useState(reglas.vigenciaMeses === null ? "nunca" : String(reglas.vigenciaMeses));

  const topeNumero = Number(tope.replace(",", "."));
  const topeValido = tope.trim() !== "" && topeNumero > 0 ? topeNumero : null;
  const ejemplo = referencia
    ? calcularDescuento([{ slug: "m", nombre: "m", precioUsd: referencia.precioUsd, cantidad: 1 }], { descuentoPct: pct, topeUsd: topeValido })
    : null;
  const ganancia = referencia && referencia.costoUsd !== null && ejemplo ? referencia.precioUsd - ejemplo.descuentoUsd - referencia.costoUsd : null;
  const usd = (n: number) => formatearImporte(n, "USD");

  return (
    <form
      action={accion}
      className={styles.formulario}
      noValidate
      onSubmit={(evento) => {
        evento.preventDefault();
        const datos = new FormData(evento.currentTarget);
        startTransition(() => accion(datos));
      }}
    >
      <div className={styles.reglas}>
        {estado.error ? (
          <p className={auth.errorFormulario} role="alert">
            {estado.error}
          </p>
        ) : null}
        {estado.ok ? (
          <p className={auth.exito} role="status">
            {estado.ok}
          </p>
        ) : null}

        <label className={styles.interruptor}>
          <input type="checkbox" name="activo" checked={activo} onChange={(e) => setActivo(e.target.checked)} />
          <span>
            <span className={styles.interruptorTitulo}>{activo ? "Tarjeta activa" : "Tarjeta en pausa"}</span>
            <span className={styles.ayuda}>
              En pausa no se suman sellos nuevos; los premios ya ganados se respetan.
            </span>
          </span>
        </label>

        <fieldset className={styles.grupo}>
          <legend className={styles.leyenda}>Perfumes para completar la tarjeta</legend>
          <p className={styles.ayuda} id="ayuda-perfumes">Cuenta cada perfume de un pedido entregado.</p>
          <div className={styles.contador}>
            <button
              type="button"
              className={styles.paso}
              aria-label="Uno menos"
              onClick={() => setPerfumes((n) => Math.max(LIMITES.perfumes.min, n - 1))}
            >
              −
            </button>
            <input
              className={`${styles.numero} cifras`}
              name="perfumesPorTarjeta"
              inputMode="numeric"
              aria-label="Perfumes por tarjeta"
              aria-describedby="ayuda-perfumes"
              value={perfumes}
              onChange={(e) => setPerfumes(Number(e.target.value.replace(/\D/g, "")) || 0)}
            />
            <button
              type="button"
              className={styles.paso}
              aria-label="Uno más"
              onClick={() => setPerfumes((n) => Math.min(LIMITES.perfumes.max, n + 1))}
            >
              +
            </button>
          </div>
          {estado.errores?.perfumesPorTarjeta ? (
            <p className={styles.error} role="alert">{estado.errores.perfumesPorTarjeta}</p>
          ) : null}
        </fieldset>

        <fieldset className={styles.grupo}>
          <legend className={styles.leyenda}>Descuento del premio</legend>
          <p className={styles.ayuda}>Se aplica a un perfume del pedido siguiente: el de menor precio.</p>
          <div className={styles.chips}>
            {PORCENTAJES.map((v) => (
              <label key={v} className={pct === v ? `${styles.chip} ${styles.chipActivo}` : styles.chip}>
                <input type="radio" name="descuentoPct" value={v} checked={pct === v} onChange={() => setPct(v)} />
                <span className="cifras">{v} %</span>
              </label>
            ))}
          </div>
          {estado.errores?.descuentoPct ? <p className={styles.error} role="alert">{estado.errores.descuentoPct}</p> : null}
        </fieldset>

        <div className={styles.dosCampos}>
          <CampoTexto
            id="topeUsd"
            name="topeUsd"
            etiqueta="Tope del descuento (USD)"
            inputMode="decimal"
            autoComplete="off"
            value={tope}
            onChange={(e) => setTope(e.target.value)}
            ayuda="Vacío: sin tope."
            error={estado.errores?.topeUsd}
          />
          <div className={styles.campoSelect}>
            <label htmlFor="vigenciaMeses" className={styles.etiqueta}>
              El premio vence
            </label>
            <select id="vigenciaMeses" name="vigenciaMeses" value={vigencia} onChange={(e) => setVigencia(e.target.value)}>
              {VIGENCIAS.map((v) => (
                <option key={v.valor} value={v.valor}>
                  {v.texto}
                </option>
              ))}
            </select>
            <p className={styles.ayuda}>Desde el día en que lo gana.</p>
          </div>
        </div>

        <div className={styles.acciones}>
          <Boton type="submit" loading={guardando} disabled={guardando}>
            {guardando ? "Guardando…" : "Guardar reglas"}
          </Boton>
          <p className={styles.ayuda}>Los premios ya ganados conservan su descuento.</p>
        </div>
      </div>

      <div className={styles.vista} aria-live="polite">
        <h3 className={styles.vistaTitulo}>Así la ve el cliente</h3>
        <p className={styles.frase}>{fraseRegla({ perfumesPorTarjeta: perfumes || 0, descuentoPct: pct })}</p>
        <TarjetaSellos sellos={Math.max(0, Math.min(perfumes - 1, 3))} total={Math.max(1, Math.min(perfumes, 20))} descuentoPct={pct} />

        <h3 className={styles.vistaTitulo}>Lo que te cuesta un premio</h3>
        {referencia && ejemplo ? (
          <dl className={`${styles.cuentas} cifras`}>
            <dt>Perfume a precio medio</dt>
            <dd>{usd(referencia.precioUsd)}</dd>
            <dt>
              Descuento ({pct} %{ejemplo.conTope ? ", con tope" : ""})
            </dt>
            <dd>−{usd(ejemplo.descuentoUsd)}</dd>
            {referencia.costoUsd !== null ? (
              <>
                <dt>Costo medio</dt>
                <dd>{usd(referencia.costoUsd)}</dd>
                <dt className={styles.cuentaTotal}>Te queda de ganancia</dt>
                <dd className={styles.cuentaTotal}>{usd(ganancia ?? 0)}</dd>
              </>
            ) : null}
          </dl>
        ) : (
          <p className={styles.ayuda}>Cuando haya perfumes en el catálogo verás aquí cuánto cuesta un premio.</p>
        )}
        {referencia && referencia.costoUsd === null ? (
          <p className={styles.ayuda}>Registra el costo de los perfumes en Productos para ver la ganancia que queda.</p>
        ) : null}
        {ganancia !== null && ganancia < 0 ? (
          <p className={styles.error} role="status">Con este descuento el perfume premiado se vende por debajo de su costo.</p>
        ) : null}
      </div>
    </form>
  );
}
