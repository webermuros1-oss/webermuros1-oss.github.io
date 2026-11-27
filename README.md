# Portafolio · Heber Paris Caamaño

Web personal con mis proyectos, experiencia y contacto, en español e inglés.

La web es un viaje en 3D por la costa de Galicia: Pulpillo, un pulpo gallego, nada de parada en parada (Ferrol, Torre de Hércules, Arteixo, Costa da Morte, Fisterra, Arousa, Cíes, Vigo) y cuenta con voz y subtítulos cada parte del trabajo. Hay versión texto para lectores de pantalla y equipos sin 3D.

**En línea:** https://webermuros1-oss.github.io

## Tecnologías

React 19 · TypeScript · Vite · Three.js (relieve, mar con shader, monumentos y Pulpillo hechos por código) · Web Speech API · GitHub Actions → GitHub Pages

El contorno de Galicia sale de Natural Earth (dominio público) con `scripts/mapa_galicia.py`.

## Desarrollo

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # genera dist/
```

- Contenido (proyectos, tecnologías, contacto): `src/data.ts`
- Paradas del viaje, textos de Pulpillo, preguntas y curiosidades: `src/tourData.ts`
- Mundo 3D: `src/world/` (relieve, mar, monumentos, Pulpillo y cámara)
- Textos de la interfaz en los dos idiomas: `src/i18n.ts`
- Capturas: `python scripts/imagenes.py` las recorta y las pasa a WebP en `public/img/`

Cada `git push` a `main` publica la web con `.github/workflows/deploy.yml`.
