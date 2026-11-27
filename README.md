# Portafolio · Heber Paris Caamaño

Web personal con mis proyectos, experiencia y contacto, en español e inglés.

**En línea:** https://webermuros1-oss.github.io

## Tecnologías

React 19 · TypeScript · Vite · CSS sin librerías · GitHub Actions → GitHub Pages

## Desarrollo

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # genera dist/
```

- Contenido (proyectos, tecnologías, contacto): `src/data.ts`
- Textos de la interfaz en los dos idiomas: `src/i18n.ts`
- Capturas: `python scripts/imagenes.py` las recorta y las pasa a WebP en `public/img/`

Cada `git push` a `main` publica la web con `.github/workflows/deploy.yml`.
