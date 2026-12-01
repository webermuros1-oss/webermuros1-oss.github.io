# Portafolio · Heber Paris Caamaño

Web personal con mis proyectos, integraciones, experiencia y contacto, en español e inglés.

Una sola página, sobria, para leer. De fondo, la carta náutica de la ría de Muros (de donde soy) en líneas finas, con un barco que entra por la ría y atraca en el puerto.

**En línea:** https://webermuros1-oss.github.io

## Tecnologías

React 19 · TypeScript · Vite · GitHub Actions → GitHub Pages

La carta sale de datos reales de relieve y profundidad (AWS Terrain Tiles) con `scripts/carta_muros.py`: curvas de nivel, línea de costa y veriles en un SVG.

## Desarrollo

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # genera dist/
```

- Contenido (proyectos, integraciones, tecnologías, contacto): `src/data.ts`
- Textos de la interfaz en los dos idiomas: `src/i18n.ts`
- Capturas: `python scripts/imagenes.py` las recorta y las pasa a WebP en `public/img/`. Las de PonteBen, OBDII y Titan Gym se hicieron con datos ficticios (la API simulada en el navegador): no aparecen datos reales.

Cada `git push` a `main` publica la web con `.github/workflows/deploy.yml`.
