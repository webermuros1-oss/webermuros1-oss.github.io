<div align="center">

# Heber Paris Caamaño · Portafolio

**Desarrollador Full Stack** · Java / Spring Boot · React · Node · Supabase · IA

[![Web](https://img.shields.io/badge/web-webermuros1--oss.github.io-5ee8ff?style=flat-square&labelColor=050c17)](https://webermuros1-oss.github.io)
[![Publicación](https://img.shields.io/github/actions/workflow/status/webermuros1-oss/webermuros1-oss.github.io/deploy.yml?branch=main&style=flat-square&label=publicaci%C3%B3n&labelColor=050c17)](https://github.com/webermuros1-oss/webermuros1-oss.github.io/actions)
![React 19](https://img.shields.io/badge/React-19-61dafb?style=flat-square&labelColor=050c17)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6?style=flat-square&labelColor=050c17)
![Vite](https://img.shields.io/badge/Vite-8-a855f7?style=flat-square&labelColor=050c17)

[**Ver la web →**](https://webermuros1-oss.github.io)

<img src="docs/capturas/portada.webp" alt="Portada del portafolio: nombre, rol y la carta náutica de la ría de Muros de fondo con un barco entrando a puerto" width="900">

</div>

## Qué es

Mi web personal: proyectos, integraciones, experiencia y contacto, en **español e inglés**.

Es una sola página, sobria y pensada para leer. De fondo lleva la **carta náutica de la ría de Muros**, el pueblo marinero del que soy, dibujada en líneas finas. Un barco entra por la ría, como un blanco en una carta electrónica, y atraca en el puerto. Es un guiño a mi primer oficio: antes de programar fui mecánico naval en la marina mercante.

## Capturas

| Proyectos | Integraciones |
| :---: | :---: |
| <img src="docs/capturas/proyectos.webp" alt="Sección de proyectos con capturas de PonteBen" width="440"> | <img src="docs/capturas/integraciones.webp" alt="Sección de integraciones: Supabase, Prisma, Spring Boot, Groq, Render, Vercel…" width="440"> |
| **Experiencia** | **Móvil** |
| <img src="docs/capturas/bitacora.webp" alt="Sección de experiencia: Inditex, bootcamp y marina mercante" width="440"> | <img src="docs/capturas/movil.webp" alt="Portada en el móvil" width="200"> |

## Detalles que me importan

- **La carta es de datos reales.** `scripts/carta_muros.py` descarga el relieve y la batimetría de AWS Terrain Tiles y genera un SVG de unos 400 KB con curvas de nivel cada 50 m, línea de costa y veriles. El algoritmo de *marching squares* está escrito a mano con NumPy. La derrota del barco está comprobada contra el relieve, así que va siempre por agua.
- **Capturas honestas.** Las de PonteBen, OBDII Diagnostics y Titan Gym se hicieron con la API simulada en el navegador (Playwright) y datos ficticios. PonteBen está en producción en una clínica y no aparece ni un dato real de pacientes.
- **Accesibilidad.** Panel con tamaño de texto, alto contraste y «sin animaciones», que también para el barco. Respeta `prefers-reduced-motion`, se navega con teclado y es legible en el móvil.
- **Ligera.** Sin librerías de interfaz. Unos 80 KB de JavaScript comprimido. Imágenes en WebP con carga diferida.
- **Bilingüe.** Todos los textos en `src/i18n.ts` y `src/data.ts`, con la elección de idioma recordada.

## Tecnologías

React 19 · TypeScript · Vite · CSS propio · Python (NumPy, Pillow) para generar la carta y las imágenes · Playwright para las capturas · GitHub Actions → GitHub Pages

## Estructura

```
src/
  App.tsx        cabecera, carta de fondo y el barco
  Sections.tsx   portada y secciones (proyectos, integraciones, experiencia…)
  data.ts        contenido: proyectos, integraciones, tecnologías, contacto
  i18n.ts        textos de la interfaz en español e inglés
  Access.tsx     panel de accesibilidad
scripts/
  carta_muros.py genera public/carta-muros.svg con datos reales
  imagenes.py    recorta las capturas y las pasa a WebP (public/img)
linkedin/        banner de LinkedIn con el mismo estilo
```

## Desarrollo

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # genera dist/
npm run lint
```

Cada `git push` a `main` publica la web con [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).

## Historia

Antes de esta versión, la web era un viaje en 3D por la costa de Galicia con Three.js: relieve y satélite reales, mar con *shaders* y una mascota que hacía de guía. Funcionaba, pero para un perfil profesional quedaba más juguete que herramienta, así que la rehice desde cero con esta línea sobria. Esa versión sigue en el historial del repositorio (commit `e6bb2c2`).

## Créditos

Relieve y batimetría: [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (Mapzen; datos de SRTM, GMTED, ETOPO1 y otros). Web hecha con Claude Code: la IA como tripulación, y yo al mando.

---

<div align="center">

**Contacto:** [LinkedIn](https://www.linkedin.com/in/heber-paris-caama%C3%B1o/) · [GitHub](https://github.com/webermuros1-oss) · [webermuros1-oss.github.io](https://webermuros1-oss.github.io)

</div>
