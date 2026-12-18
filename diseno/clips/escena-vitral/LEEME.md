# Escena cinemática «vitral habanero»

Plantilla de HyperFrames para la secuencia de scroll de cada perfume (7 s).

1. Crea una carpeta de trabajo con `npx hyperframes init`, copia ahí `assets/`
   y el frasco recortado de `public/identidadvisual/frascos/`.
2. Desde esa carpeta: `node <ruta>/generar.mjs mandarin horizontal index.html`
   (perfumes: mandarin, khamrah, mayar, iconic; formatos: horizontal, vertical).
3. `npx hyperframes snapshot --at 1.5,3.5,6.9` para revisar y `npx hyperframes render`.
4. Fotogramas: `ffmpeg -i x.mp4 -vf "fps=24,scale=1280:-2" -c:v libwebp -quality 78 public/secuencias/<id>/f_%04d.webp`
   (720 de ancho para la vertical).

Ingredientes: fotos de Pexels y Wikimedia Commons (licencia libre), recortadas.
