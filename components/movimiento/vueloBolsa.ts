/**
 * «El frasco vuela a la bolsa»: una copia pequeña del frasco sale desde el
 * botón pulsado, hace un arco hasta la bolsa de la cabecera y la bolsa da un
 * saltito. Sólo decoración: el carrito ya se actualizó antes. Con «reducir
 * movimiento» no se hace nada.
 */
export function volarALaBolsa(boton: HTMLElement): void {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const bolsa = document.querySelector<HTMLElement>("[data-bolsa]");
  if (!bolsa) return;

  // El frasco más cercano al botón: sube por los contenedores hasta encontrar uno.
  let origen: HTMLElement | null = null;
  for (let nodo: HTMLElement | null = boton.parentElement; nodo && !origen; nodo = nodo.parentElement) {
    origen = nodo.querySelector<HTMLElement>("[data-frasco], img[src*='/productos/']");
    if (nodo.tagName === "MAIN") break;
  }

  const desde = (origen ?? boton).getBoundingClientRect();
  const hasta = bolsa.getBoundingClientRect();
  const lado = 64;

  const copia = document.createElement("div");
  copia.setAttribute("aria-hidden", "true");
  Object.assign(copia.style, {
    position: "fixed",
    left: `${desde.left + desde.width / 2 - lado / 2}px`,
    top: `${desde.top + desde.height / 2 - lado / 2}px`,
    width: `${lado}px`,
    height: `${lado}px`,
    zIndex: "500",
    pointerEvents: "none",
    display: "grid",
    placeItems: "center",
    borderRadius: "50%",
    background: "var(--color-surface)",
    boxShadow: "0 12px 30px -10px rgb(0 0 0 / 0.35)",
  });
  if (origen) {
    const clon = origen.cloneNode(true) as HTMLElement;
    Object.assign(clon.style, {
      position: "static",
      width: "auto",
      height: "80%",
      maxWidth: "80%",
      margin: "0",
      transform: "none",
      filter: "none",
      mixBlendMode: "normal",
    });
    copia.appendChild(clon);
  }
  document.body.appendChild(copia);

  const dx = hasta.left + hasta.width / 2 - (desde.left + desde.width / 2);
  const dy = hasta.top + hasta.height / 2 - (desde.top + desde.height / 2);
  const vuelo = copia.animate(
    [
      { transform: "translate(0, 0) scale(1.2)", opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 140}px) scale(0.9) rotate(-12deg)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.3) rotate(-24deg)`, opacity: 0.6 },
    ],
    { duration: 750, easing: "cubic-bezier(0.5, 0, 0.3, 1)" },
  );
  vuelo.onfinish = () => {
    copia.remove();
    bolsa.animate(
      [{ transform: "scale(1)" }, { transform: "scale(1.28)" }, { transform: "scale(0.94)" }, { transform: "scale(1)" }],
      { duration: 450, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
    );
  };
}
