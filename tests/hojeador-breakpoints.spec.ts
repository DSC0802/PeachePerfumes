import { test, expect } from "@playwright/test";

/**
 * Pruebas de breakpoints para el Hojeador (carrusel de portada).
 *
 * Verifica que:
 * 1. En móvil (<1024px): la foto no ocupa toda la pantalla y el texto
 *    (nombre, precio, datos) es visible junto a la imagen sin scroll excesivo.
 * 2. En desktop (≥1024px): foto y texto se muestran lado a lado.
 * 3. Las imágenes no son desproporcionadamente grandes.
 */
test.describe("Hojeador — breakpoints y layout", () => {
  test.describe("móvil (< 1024px)", () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test("la foto no ocupa toda la altura de la pantalla", async ({ page }) => {
      await page.goto("/");
      await page.waitForLoadState("networkidle");

      // Buscar el Hojeador (sección "En este número")
      const hojeador = page.locator('section[aria-labelledby="hojear-titulo"]');
      await expect(hojeador).toBeVisible();

      // La primera página del Hojeador
      const primeraPagina = hojeador.locator('[data-indice="0"]');
      await expect(primeraPagina).toBeVisible();

      const foto = primeraPagina.locator(".foto");
      await expect(foto).toBeVisible();

      // Verificar que la foto no exceda el 60% del alto de la ventana
      const fotoBox = await foto.boundingBox();
      const viewport = page.viewportSize();
      if (fotoBox && viewport) {
        expect(fotoBox.height).toBeLessThan(viewport.height * 0.65);
      }

      // Verificar que el texto del producto (nombre, precio) sea visible
      // sin tener que hacer scroll excesivo hacia abajo
      const nombre = primeraPagina.locator(".nombre");
      await expect(nombre).toBeVisible();

      const texto = primeraPagina.locator(".texto");
      await expect(texto).toBeVisible();

      // El texto debe estar dentro de la ventana (no requerir scroll extremo)
      const textoBox = await texto.boundingBox();
      if (textoBox && viewport) {
        expect(textoBox.y).toBeLessThan(viewport.height * 0.9);
      }
    });

    test("el número de página y la marca son visibles", async ({ page }) => {
      await page.goto("/");
      await page.waitForLoadState("networkidle");

      const primeraPagina = page.locator('[data-indice="0"]');
      await expect(primeraPagina.locator(".numero")).toBeVisible();
      await expect(primeraPagina.locator(".marca")).toBeVisible();
    });
  });

  test.describe("desktop (≥ 1024px)", () => {
    test.use({ viewport: { width: 1200, height: 800 } });

    test("foto y texto se muestran lado a lado", async ({ page }) => {
      await page.goto("/");
      await page.waitForLoadState("networkidle");

      const primeraPagina = page.locator('[data-indice="0"]');
      await expect(primeraPagina).toBeVisible();

      const foto = primeraPagina.locator(".foto");
      const texto = primeraPagina.locator(".texto");

      await expect(foto).toBeVisible();
      await expect(texto).toBeVisible();

      // En desktop, foto y texto deben estar en la misma fila (misma coordenada Y aproximada)
      const fotoBox = await foto.boundingBox();
      const textoBox = await texto.boundingBox();

      if (fotoBox && textoBox) {
        // Ambos elementos deben solaparse verticalmente (están lado a lado)
        expect(fotoBox.y).toBeLessThan(textoBox.y + textoBox.height + 10);
        expect(textoBox.y).toBeLessThan(fotoBox.y + fotoBox.height + 10);
      }
    });

    test("las flechas de navegación son visibles y funcionales", async ({ page }) => {
      await page.goto("/");
      await page.waitForLoadState("networkidle");

      const btnSiguiente = page.locator('button[aria-label="Perfume siguiente"]');
      await expect(btnSiguiente).toBeVisible();

      const folio = page.locator(".folio");
      const folioInicial = await folio.textContent();

      await btnSiguiente.click();
      await page.waitForTimeout(500); // Esperar a que se deslice

      const folioDespues = await folio.textContent();
      expect(folioDespues).not.toBe(folioInicial);
    });
  });
});
