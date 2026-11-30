import { test, expect } from "@playwright/test";

/**
 * Pruebas de diseño con Playwright para verificar:
 * 1. Imagen del perfume en portada (laptop) - ancho y alto
 * 2. Hojeador en móvil - que quepa todo sin scroll excesivo
 */
test.describe("Revisión de diseño - Portada y Hojeador", () => {
  test.describe("Laptop (1200x800)", () => {
    test.use({ viewport: { width: 1200, height: 800 } });

    test("imagen del perfume en portada tiene tamaño adecuado", async ({ page }) => {
      await page.goto("/");
      await page.waitForLoadState("networkidle");

      // Esperar a que la imagen cargue
      const foto = page.locator(".foto .marco img").first();
      await expect(foto).toBeVisible();

      const box = await foto.boundingBox();
      console.log("=== IMAGEN PORTADA LAPTOP ===");
      if (box) {
        console.log(`Ancho: ${box.width}, Alto: ${box.height}`);
        console.log(`Relación: ${(box.width / box.height).toFixed(2)}`);

        // Verificar que la imagen no sea demasiado estrecha (ancho > 300px mínimo)
        expect(box.width).toBeGreaterThan(300);
        expect(box.height).toBeGreaterThan(200);
      } else {
        throw new Error("No se pudo obtener el bounding box de la imagen");
      }

      await page.screenshot({
        path: "test-results/portada-laptop.png",
        fullPage: true,
      });
    });
  });

  test.describe("Móvil (390x844)", () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test("hojeador: foto y datos visibles sin scroll excesivo", async ({ page }) => {
      await page.goto("/");
      await page.waitForLoadState("networkidle");

      // Ir al Hojeador (sección "En este número")
      const hojeador = page.locator('section[aria-labelledby="hojear-titulo"]');
      await expect(hojeador).toBeVisible();

      const primeraPagina = hojeador.locator('[data-indice="0"]');
      await expect(primeraPagina).toBeVisible();

      const foto = primeraPagina.locator(".foto");
      const texto = primeraPagina.locator(".texto");
      const nombre = primeraPagina.locator(".nombre");

      // Verificar que todos los elementos estén visibles
      await expect(foto).toBeVisible();
      await expect(nombre).toBeVisible();

      const fotoBox = await foto.boundingBox();
      const textoBox = await texto.boundingBox();
      const nombreBox = await nombre.boundingBox();
      const viewport = page.viewportSize();

      console.log("=== HOJEADOR MÓVIL ===");
      console.log(`Viewport: ${viewport?.width}x${viewport?.height}`);
      console.log(`Foto: ${fotoBox?.width}x${fotoBox?.height}, y: ${fotoBox?.y}`);
      console.log(`Texto: ${textoBox?.width}x${textoBox?.height}, y: ${textoBox?.y}`);
      console.log(`Nombre: ${nombreBox?.width}x${nombreBox?.height}, y: ${nombreBox?.y}`);

      // Verificar que la foto no sea más del 55% de la pantalla
      if (fotoBox && viewport) {
        expect(fotoBox.height).toBeLessThan(viewport.height * 0.55);
      }

      // Verificar que el nombre sea visible en pantalla
      if (nombreBox && viewport) {
        expect(nombreBox.y).toBeLessThan(viewport.height * 0.85);
      }

      await page.screenshot({
        path: "test-results/hojeador-movil.png",
        fullPage: true,
      });
    });
  });
});
