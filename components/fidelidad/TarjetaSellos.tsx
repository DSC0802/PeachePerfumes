import styles from "./TarjetaSellos.module.css";

/**
 * La tarjeta de sellos: una casilla por perfume y, al final, la del premio.
 * Casillas rectas en tinta (la marca «PP» en las llenas); sin color por tono.
 */
export default function TarjetaSellos({
  sellos,
  total,
  descuentoPct,
  premioListo = false,
  tamano = "normal",
}: {
  sellos: number;
  total: number;
  descuentoPct: number;
  premioListo?: boolean;
  tamano?: "normal" | "mini";
}) {
  const llenos = premioListo ? total : Math.min(sellos, total);
  const descripcion = premioListo
    ? `Tarjeta completa: premio del ${descuentoPct} % listo.`
    : `${llenos} de ${total} sellos. Al completarla, ${descuentoPct} % menos en un perfume.`;

  if (tamano === "mini") {
    return (
      <span className={styles.mini} role="img" aria-label={`${llenos} de ${total} sellos`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < llenos ? `${styles.miniCasilla} ${styles.llena}` : styles.miniCasilla} />
        ))}
      </span>
    );
  }

  return (
    <div className={styles.tarjeta} role="img" aria-label={descripcion} style={{ ["--casillas" as string]: total + 1 }}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={i < llenos ? `${styles.casilla} ${styles.llena}` : styles.casilla} aria-hidden="true">
          {i < llenos ? "PP" : ""}
        </span>
      ))}
      <span className={premioListo ? `${styles.casilla} ${styles.premio} ${styles.llena}` : `${styles.casilla} ${styles.premio}`} aria-hidden="true">
        −{descuentoPct}%
      </span>
    </div>
  );
}
