# Videos de Peache Perfumes (Remotion)

Proyecto aparte de la tienda para crear videos de marca con código, pensado para que Claude lo edite.
Tiene sus propias dependencias: la tienda (Next.js) lo ignora al compilar y al pasar el lint.

## Uso

```bash
cd video
npm ci
npm run dev                                 # Remotion Studio: vista previa en el navegador
npx remotion render HelloWorld out/video.mp4  # exportar un video
```

En la nube de Claude, Chromium ya viene instalado: `remotion.config.ts` lo usa en vez de descargar otro.
En tu PC puedes borrar la línea `Config.setBrowserExecutable(...)` y Remotion descarga el suyo.

## Skills para Claude

Las skills oficiales de Remotion están en `.agents/skills/`. Para que Claude Code las cargue solas,
crea el enlace (la carpeta `.claude/` no se sube al repositorio):

```bash
mkdir -p .claude && ln -sfn ../.agents/skills .claude/skills
```

## Licencia

Remotion es gratis para personas y equipos de hasta 3. Más grande requiere licencia de empresa:
https://www.remotion.dev/docs/license
