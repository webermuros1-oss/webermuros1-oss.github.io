export type Lang = 'es' | 'en'
export type Text = Record<Lang, string>

export interface Project {
  id: string
  title: string
  kind: Text
  summary: Text
  points: Text[]
  stack: string[]
  images: string[]
  /** Sin capturas: un panel con unas líneas que cuentan qué hace. */
  placeholder?: string[]
  repo?: string
  demo?: string
  privateCode?: boolean
}

const GH = 'https://github.com/webermuros1-oss/'

export const profile = {
  name: 'Heber Paris Caamaño',
  email: 'webermuros1@gmail.com',
  linkedin: 'https://www.linkedin.com/in/heber-paris-caama%C3%B1o/',
  github: 'https://github.com/webermuros1-oss',
}

export const projects: Project[] = [
  {
    id: 'lumen',
    title: 'Lumen Cinema',
    kind: { es: 'Aplicación full stack', en: 'Full stack application' },
    summary: {
      es: 'Gestión integral de un cine: intranet para el personal (taquilla, caja, salas, horarios, inventario, incidencias) y tienda online para los clientes.',
      en: 'End-to-end cinema management: a staff intranet (box office, till, screens, schedules, stock, incidents) and an online shop for customers.',
    },
    points: [
      { es: 'Proyecto final del bootcamp, rehecho desde cero como pieza de portafolio.', en: 'Bootcamp capstone, rebuilt from scratch as a portfolio piece.' },
      { es: 'Más de 1.700 tests, con un 90 % de cobertura en el backend.', en: 'Over 1,700 tests, with 90% backend coverage.' },
      { es: 'Roles y permisos con Spring Security; panel con métricas de ventas y ocupación.', en: 'Roles and permissions with Spring Security; dashboard with sales and occupancy metrics.' },
    ],
    stack: ['Java 21', 'Spring Boot 4', 'Spring Security', 'MySQL', 'React 19', 'Vite', 'JUnit 5', 'Vitest'],
    images: ['lumen-dashboard', 'lumen-taquilla', 'lumen-caja'],
    repo: GH + 'lumen-cinema',
  },
  {
    id: 'familia',
    title: 'Familia Segura',
    kind: { es: 'Plataforma con app Android', en: 'Platform with Android app' },
    summary: {
      es: 'Detecta cuándo una persona que vive sola deja de dar señales y avisa a su familia por niveles, con SOS y ubicación desde el móvil.',
      en: 'Detects when someone who lives alone stops showing signs of activity and alerts their family step by step, with SOS and location from the phone.',
    },
    points: [
      { es: 'Backend en arquitectura hexagonal con 8 módulos y tests de dominio.', en: 'Hexagonal-architecture backend with 8 modules and domain tests.' },
      { es: 'Escalado por niveles con plazos (30, 30 y 60 minutos) y aceptación del aviso por un familiar.', en: 'Tiered escalation with timeouts (30, 30 and 60 minutes) and alert acceptance by a relative.' },
      { es: 'App Android en Kotlin que envía el latido y el SOS; panel web para la familia.', en: 'Kotlin Android app that sends the heartbeat and SOS; web panel for the family.' },
    ],
    stack: ['Java 21', 'Spring Boot 4', 'Arquitectura hexagonal', 'React', 'Kotlin', 'Android', 'H2 / MySQL'],
    images: [],
    placeholder: [
      '08:00  latido recibido · ok',
      '10:15  sin actividad 2 h',
      '10:15  nivel 1 → aviso a Ana',
      '10:45  nivel 2 → aviso a Pedro',
      '10:52  Pedro: «voy para allá» ✓',
    ],
    privateCode: true,
  },
  {
    id: 'entrevista',
    title: 'EntrevistaCV',
    kind: { es: 'PWA con IA', en: 'AI-powered PWA' },
    summary: {
      es: 'Simulador de entrevistas de trabajo por voz, en español: la IA hace de entrevistador según el puesto, el sector y el nivel, y al final da su valoración.',
      en: 'Voice job-interview simulator in Spanish: the AI plays the interviewer for the role, sector and level you choose, and gives feedback at the end.',
    },
    points: [
      { es: 'Conversación por voz con Web Speech API (reconocimiento y síntesis).', en: 'Voice conversation with the Web Speech API (recognition and synthesis).' },
      { es: 'Llama 3.1 a través de Groq, con prompts según el perfil del candidato.', en: 'Llama 3.1 via Groq, with prompts tailored to the candidate profile.' },
      { es: 'Instalable como app (PWA).', en: 'Installable as an app (PWA).' },
    ],
    stack: ['React', 'Vite', 'Groq · Llama 3.1', 'Web Speech API', 'PWA'],
    images: ['entrevista'],
    repo: GH + 'EntrevistaCV',
    demo: 'https://entrevista-cv.vercel.app',
  },
  {
    id: 'obd',
    title: 'OBDII Diagnostics',
    kind: { es: 'Aplicación de escritorio', en: 'Desktop application' },
    summary: {
      es: 'Diagnóstico de coches con un adaptador ELM327 Bluetooth: sensores en tiempo real con gráficas, códigos de avería y su borrado, e historial de sesiones.',
      en: 'Car diagnostics with an ELM327 Bluetooth adapter: live sensors with charts, reading and clearing trouble codes, and session history.',
    },
    points: [
      { es: 'Comunicación serie con el adaptador (comandos AT y PID de OBD-II).', en: 'Serial communication with the adapter (AT commands and OBD-II PIDs).' },
      { es: 'Gráficas en vivo de RPM, velocidad, temperatura y más.', en: 'Live charts for RPM, speed, temperature and more.' },
      { es: 'Historial guardado en SQLite.', en: 'History stored in SQLite.' },
    ],
    stack: ['Electron', 'React', 'TypeScript', 'Vite', 'serialport', 'SQLite'],
    images: [],
    placeholder: ['> ATZ', 'ELM327 v1.5', '> 01 0C', '41 0C 1A F8  → 1726 rpm', '> 03', 'P0420  catalizador · banco 1'],
    repo: GH + 'OBDII-web',
  },
  {
    id: 'parlare',
    title: 'AppParlare',
    kind: { es: 'Chat de voz con IA', en: 'AI voice chat' },
    summary: {
      es: 'Compañero para practicar inglés de nivel A1-A2: conversa contigo y simplifica el vocabulario a tu nivel.',
      en: 'A partner to practise A1-A2 English: chats with you and simplifies vocabulary to your level.',
    },
    points: [
      { es: 'Modo chat y modo voz.', en: 'Chat mode and voice mode.' },
      { es: 'IA a través de Groq; voz con Web Speech API.', en: 'AI via Groq; voice with the Web Speech API.' },
    ],
    stack: ['React', 'Vite', 'Groq', 'Web Speech API'],
    images: ['parlare'],
    repo: GH + 'AppParlare',
    demo: 'https://app-parlare.vercel.app',
  },
  {
    id: 'weather',
    title: 'PlusWeather',
    kind: { es: 'PWA', en: 'PWA' },
    summary: {
      es: 'El tiempo que funciona sin conexión: pronóstico, datos marítimos, calidad del aire, radar de lluvia y favoritos.',
      en: 'A weather app that works offline: forecast, marine data, air quality, rain radar and favourites.',
    },
    points: [
      { es: 'Service worker con caché para usarla sin cobertura.', en: 'Service worker with caching so it works without signal.' },
      { es: 'Fondos que cambian con el tiempo y la hora.', en: 'Backgrounds that change with the weather and time of day.' },
    ],
    stack: ['JavaScript', 'PWA', 'Service Worker', 'Open-Meteo', 'RainViewer'],
    images: ['weather'],
    repo: GH + 'AppWeather',
    demo: 'https://webermuros1-oss.github.io/AppWeather/',
  },
  {
    id: 'moregames',
    title: 'moreGames',
    kind: { es: 'Minijuegos web', en: 'Web mini-games' },
    summary: {
      es: 'Colección de minijuegos arcade (puzle de bloques, batalla naval y más) con estética neón y sonido sintetizado en el navegador.',
      en: 'A collection of arcade mini-games (block puzzle, battleship and more) with a neon look and sound synthesised in the browser.',
    },
    points: [
      { es: 'Arrastrar y soltar, partículas y animaciones.', en: 'Drag and drop, particles and animations.' },
      { es: 'Todo el sonido generado con Web Audio, sin archivos.', en: 'All sound generated with Web Audio, no audio files.' },
    ],
    stack: ['React 19', 'Vite', 'Web Audio'],
    images: ['moregames'],
    repo: GH + 'moregames',
    demo: 'https://puzzle-tetris-mu.vercel.app',
  },
  {
    id: 'gym',
    title: 'Gym API',
    kind: { es: 'API REST', en: 'REST API' },
    summary: {
      es: 'API para un gimnasio: usuarios, profesores, actividades e inscripciones, con subida de imágenes a Cloudinary.',
      en: 'API for a gym: users, trainers, activities and enrolments, with image upload to Cloudinary.',
    },
    points: [
      { es: 'Capas controlador, servicio y repositorio con DTO y validación.', en: 'Controller, service and repository layers with DTOs and validation.' },
      { es: 'Reglas de negocio y manejo de errores centralizado.', en: 'Business rules and centralised error handling.' },
    ],
    stack: ['Java 21', 'Spring Boot 3', 'Spring Data JPA', 'MySQL', 'Cloudinary', 'Lombok'],
    images: [],
    placeholder: ['POST /api/activities', '{ "name": "Spinning", "trainerId": 3 }', '201 Created', 'GET /api/users/12/enrolments', '200 OK · 3 actividades'],
    repo: GH + 'Gym',
  },
]

export const games: Project[] = [
  {
    id: 'abyss',
    title: 'Project Abyss',
    kind: { es: 'Videojuego 3D · Godot 4.6', en: '3D game · Godot 4.6' },
    summary: {
      es: 'Supervivencia y buceo en una isla del Atlántico: inmersiones con aire limitado, descompresión, un pecio y una cueva, pesca, fabricación y ciclo de día y tiempo.',
      en: 'Survival and diving on an Atlantic island: air-limited dives, decompression, a shipwreck and a cave, fishing, crafting, and a day and weather cycle.',
    },
    points: [
      { es: 'Fabricación y objetos definidos en JSON; desgaste y reparación de herramientas.', en: 'Crafting and items defined in JSON; tool wear and repair.' },
      { es: 'Modelos y texturas generados por código (Blender con Python, NumPy) y recursos CC0.', en: 'Models and textures generated by code (Blender with Python, NumPy) and CC0 assets.' },
      { es: '290 tests automáticos y banco de rendimiento.', en: '290 automated tests and a performance benchmark.' },
    ],
    stack: ['Godot 4.6', 'GDScript', 'Shaders', 'Blender + Python'],
    images: ['abyss-isla', 'abyss-superficie', 'abyss-doradas', 'abyss-pecio'],
    privateCode: true,
  },
  {
    id: 'meigas',
    title: 'Terra de Meigas',
    kind: { es: 'ARPG isométrico · Godot 4.6', en: 'Isometric ARPG · Godot 4.6' },
    summary: {
      es: 'Rol de acción al estilo clásico ambientado en la Costa da Morte y la mitología gallega: castros, meigas, trasnos y lobishomes en cinco actos.',
      en: 'Classic-style action RPG set on Galicia’s Costa da Morte and its folklore: hillforts, witches, trasnos and werewolves across five acts.',
    },
    points: [
      { es: 'Seis clases con árboles de habilidades, objetos con afijos y tres dificultades.', en: 'Six classes with skill trees, items with affixes and three difficulty levels.' },
      { es: 'Datos de juego en JSON, misiones por estados y CI.', en: 'Game data in JSON, state-driven quests and CI.' },
    ],
    stack: ['Godot 4.6', 'GDScript', 'JSON', 'GitHub Actions'],
    images: ['meigas-cruceiro', 'meigas-acropole', 'meigas-guerreiro'],
    privateCode: true,
  },
]

export const skills: { area: Text; items: string[] }[] = [
  { area: { es: 'Backend', en: 'Backend' }, items: ['Java 21', 'Spring Boot', 'Spring Security', 'JPA / Hibernate', 'Maven', 'MySQL', 'API REST', 'Arquitectura hexagonal'] },
  { area: { es: 'Frontend', en: 'Frontend' }, items: ['React 19', 'TypeScript', 'JavaScript', 'Vite', 'Tailwind', 'HTML5', 'CSS3', 'PWA', 'Electron'] },
  { area: { es: 'Calidad', en: 'Quality' }, items: ['JUnit 5', 'Mockito', 'Vitest', 'TDD', 'SOLID', 'Code review'] },
  { area: { es: 'Herramientas', en: 'Tools' }, items: ['Git', 'GitHub Actions', 'Postman', 'IntelliJ IDEA', 'VS Code', 'Vercel', 'Cloudinary'] },
  { area: { es: 'Además', en: 'Also' }, items: ['Godot 4', 'Blender + Python', 'APIs de IA (Groq, Claude, Gemini)', 'Web Audio', 'Web Speech'] },
]

export const more: { title: string; url: string; text: Text }[] = [
  { title: 'Videoclub Escena del Crimen', url: GH + 'EscenaDelCRimenVideoclubBackendFinal', text: { es: 'API REST con Spring Boot y MySQL para el catálogo de un videoclub.', en: 'Spring Boot and MySQL REST API for a video store catalogue.' } },
  { title: 'FizzBuzz-TDD', url: GH + 'FizzBuzz-TDD', text: { es: 'Kata clásica con TDD y JUnit 5.', en: 'Classic kata with TDD and JUnit 5.' } },
  { title: 'calculator-test', url: GH + 'calculator-test', text: { es: 'Calculadora con TDD y principios SOLID.', en: 'Calculator with TDD and SOLID principles.' } },
  { title: 'Hospital-Java', url: GH + 'Hospital-Java', text: { es: 'Herencia, interfaces y polimorfismo.', en: 'Inheritance, interfaces and polymorphism.' } },
  { title: 'library-backend', url: GH + 'library-backend', text: { es: 'CRUD de autores y libros.', en: 'Authors and books CRUD.' } },
]
