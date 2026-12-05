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
  repo?: string
  demo?: string
  privateCode?: boolean
  /** Demo en un servidor gratuito que se duerme: se despierta al abrir el portafolio y el botón pasa por la página de espera. */
  wake?: string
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
    id: 'atlantico',
    title: 'Atlántico',
    kind: { es: 'ERP y TPV full stack para restaurante', en: 'Full stack ERP and POS for restaurants' },
    summary: {
      es: 'Todo lo que necesita un restaurante en una sola app: sala y TPV, cocina en tiempo real, caja, facturas Verifactu, stock y compras, reservas web, APPCC, personal y finanzas. Demo pública con datos ficticios: se entra con un clic como propietaria, encargada, camarero, cocina o contable.',
      en: 'Everything a restaurant needs in one app: floor and POS, real-time kitchen, till, Verifactu invoices, stock and purchasing, web bookings, food safety (HACCP), staff and finance. Public demo with fictitious data: sign in with one click as owner, manager, waiter, kitchen or accountant.',
    },
    points: [
      { es: 'API REST propia de 152 rutas con Fastify y zod sobre PostgreSQL (62 tablas); permisos por rol comprobados en el servidor.', en: 'Own 152-route REST API with Fastify and zod on PostgreSQL (62 tables); role permissions enforced on the server.' },
      { es: 'Facturas encadenadas con huella SHA-256 y QR de Verifactu; cocina y sala sincronizadas en tiempo real (SSE).', en: 'Chained invoices with SHA-256 fingerprint and Verifactu QR; kitchen and floor synced in real time (SSE).' },
      { es: 'TPV que sigue funcionando sin conexión: los pedidos quedan en cola y se envían al volver la red.', en: 'POS that keeps working offline: orders are queued and sent when the network comes back.' },
      { es: 'Auditoría de seguridad: CSP, protección CSRF, límites de intentos, sesiones con huella y aislamiento entre locales probado ruta a ruta.', en: 'Security audit: CSP, CSRF protection, rate limits, hashed sessions and tenant isolation tested route by route.' },
      { es: '134 tests de la API (100 % de las rutas), 21 pruebas end to end con Playwright y GitHub Actions; especificaciones con OpenSpec.', en: '134 API tests (100% of routes), 21 end-to-end tests with Playwright and GitHub Actions; specs with OpenSpec.' },
    ],
    stack: ['TypeScript', 'Node.js', 'Fastify', 'PostgreSQL', 'React 19', 'Vite', 'Tailwind', 'Vitest', 'Playwright', 'GitHub Actions', 'Render', 'OpenSpec'],
    images: ['atlantico-panel', 'atlantico-sala', 'atlantico-cocina', 'atlantico-factura', 'atlantico-finanzas'],
    demo: 'https://atlantico-demo.onrender.com',
    wake: 'atlantico',
    privateCode: true,
  },
  {
    id: 'ponteben',
    title: 'PonteBen',
    kind: { es: 'Aplicación full stack en producción', en: 'Full stack app in production' },
    summary: {
      es: 'Gestión de una clínica de fisioterapia, osteopatía y masaje: panel para los profesionales y portal de reservas para los pacientes, desplegada y en uso.',
      en: 'Management app for a physiotherapy, osteopathy and massage clinic: a panel for practitioners and a booking portal for patients, deployed and in use.',
    },
    points: [
      { es: 'Base de datos PostgreSQL en Supabase con Row Level Security en todas las tablas; 14 modelos con Prisma.', en: 'PostgreSQL on Supabase with Row Level Security on every table; 14 models with Prisma.' },
      { es: 'Acceso con contraseña, Google y enlace mágico por email; emails transaccionales con Brevo y notificaciones push (Web Push).', en: 'Sign-in with password, Google and email magic link; transactional email with Brevo and push notifications (Web Push).' },
      { es: 'Desplegada en Render y Vercel con variables de entorno por servicio, rate limiting, Helmet y UptimeRobot para mantenerla despierta.', en: 'Deployed on Render and Vercel with per-service environment variables, rate limiting, Helmet and UptimeRobot to keep it awake.' },
      { es: 'Agenda, historial clínico, rutinas de ejercicios, progreso del dolor, inventario y pagos; 48 tests de la API con Vitest y Supertest.', en: 'Calendar, clinical history, exercise routines, pain progress, stock and payments; 48 API tests with Vitest and Supertest.' },
    ],
    stack: ['Supabase', 'PostgreSQL', 'Prisma', 'Node.js', 'Express', 'React', 'Vite', 'Render', 'Vercel', 'Brevo', 'Web Push', 'Google OAuth', 'Vitest'],
    images: ['ponteben-admin', 'ponteben-agenda', 'ponteben-portal', 'ponteben'],
    privateCode: true,
  },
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
    images: ['obd-dashboard', 'obd-live', 'obd-dtc'],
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
      { es: 'La consume Titan Gym, el panel de recepción en React que hicimos en equipo (las capturas son de ese panel).', en: 'Consumed by Titan Gym, the React front-desk panel we built as a team (the screenshots show that panel).' },
    ],
    stack: ['Java 21', 'Spring Boot 3', 'Spring Data JPA', 'MySQL', 'Cloudinary', 'Lombok'],
    images: ['gym-panel', 'gym-actividades', 'gym-socios'],
    repo: GH + 'Gym',
  },
]

export const games: Project[] = [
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
  { area: { es: 'Backend', en: 'Backend' }, items: ['Java 21', 'Spring Boot', 'Spring Security', 'JPA / Hibernate', 'Node.js', 'Express', 'API REST', 'Fastify', 'Arquitectura hexagonal'] },
  { area: { es: 'Datos', en: 'Data' }, items: ['Supabase', 'PostgreSQL', 'MySQL', 'Prisma', 'SQLite', 'Row Level Security'] },
  { area: { es: 'Frontend', en: 'Frontend' }, items: ['React 19', 'TypeScript', 'JavaScript', 'Vite', 'Tailwind', 'HTML5', 'CSS3', 'PWA', 'Electron'] },
  { area: { es: 'Calidad', en: 'Quality' }, items: ['JUnit 5', 'Mockito', 'Vitest', 'Playwright', 'Tests end to end', 'TDD', 'SOLID', 'Code review', 'OpenSpec'] },
  { area: { es: 'Despliegue y servicios', en: 'Deployment and services' }, items: ['Render', 'Vercel', 'GitHub Actions', 'Cloudinary', 'Brevo', 'Web Push', 'Google OAuth', 'UptimeRobot'] },
  { area: { es: 'Herramientas', en: 'Tools' }, items: ['Git', 'Postman', 'IntelliJ IDEA', 'VS Code', 'Claude Code'] },
  { area: { es: 'Además', en: 'Also' }, items: ['Godot 4', 'Blender + Python', 'APIs de IA (Groq, Claude, Gemini)', 'Web Audio', 'Web Speech'] },
]


export interface Integration {
  name: string
  role: Text
  where: string
}

/** Servicios que he conectado en proyectos reales, y dónde. */
export const integrations: { group: Text; items: Integration[] }[] = [
  {
    group: { es: 'Datos y backend', en: 'Data and backend' },
    items: [
      { name: 'Supabase', role: { es: 'PostgreSQL gestionado con Row Level Security', en: 'Managed PostgreSQL with Row Level Security' }, where: 'PonteBen' },
      { name: 'Prisma', role: { es: 'Modelos, migraciones y datos de prueba', en: 'Models, migrations and seed data' }, where: 'PonteBen' },
      { name: 'Spring Boot + MySQL', role: { es: 'APIs REST con JPA, seguridad y tests', en: 'REST APIs with JPA, security and tests' }, where: 'Lumen Cinema · Gym API' },
      { name: 'Fastify + PostgreSQL', role: { es: 'API REST propia de 152 rutas con validación zod', en: 'Own 152-route REST API with zod validation' }, where: 'Atlántico' },
      { name: 'Cloudinary', role: { es: 'Subida y entrega de imágenes', en: 'Image upload and delivery' }, where: 'Gym API' },
    ],
  },
  {
    group: { es: 'IA', en: 'AI' },
    items: [
      { name: 'Groq · Llama 3.1', role: { es: 'Conversación con prompts por perfil', en: 'Conversation with profile-based prompts' }, where: 'EntrevistaCV · AppParlare' },
      { name: 'Gemini + Google Search', role: { es: 'Investigar una empresa real antes de una entrevista', en: 'Researching a real company before an interview' }, where: 'AppEntrevistasCV' },
      { name: 'Web Speech API', role: { es: 'Voz a texto y texto a voz en el navegador', en: 'Speech-to-text and text-to-speech in the browser' }, where: 'EntrevistaCV · AppParlare' },
    ],
  },
  {
    group: { es: 'Usuarios y avisos', en: 'Users and notifications' },
    items: [
      { name: 'Google OAuth', role: { es: 'Inicio de sesión con Google', en: 'Sign in with Google' }, where: 'PonteBen' },
      { name: 'Magic link + JWT', role: { es: 'Acceso sin contraseña por email', en: 'Passwordless email sign-in' }, where: 'PonteBen' },
      { name: 'Brevo', role: { es: 'Emails transaccionales y recordatorios', en: 'Transactional email and reminders' }, where: 'PonteBen' },
      { name: 'Web Push (VAPID)', role: { es: 'Notificaciones en el móvil y el escritorio', en: 'Notifications on phone and desktop' }, where: 'PonteBen' },
    ],
  },
  {
    group: { es: 'Despliegue', en: 'Deployment' },
    items: [
      { name: 'Render', role: { es: 'API y web en producción', en: 'API and web in production' }, where: 'PonteBen · Atlántico' },
      { name: 'Vercel', role: { es: 'Frontends y demos con previsualización', en: 'Frontends and demos with previews' }, where: 'PonteBen · EntrevistaCV · AppParlare' },
      { name: 'GitHub Actions + Pages', role: { es: 'Integración continua y publicación', en: 'Continuous integration and publishing' }, where: 'Atlántico · Terra de Meigas · este portafolio' },
      { name: 'Variables de entorno', role: { es: 'Claves y URLs por entorno, nunca en el código', en: 'Keys and URLs per environment, never in the code' }, where: 'PonteBen · todos' },
      { name: 'UptimeRobot', role: { es: 'Monitorización y servidor siempre despierto', en: 'Monitoring and keeping the server awake' }, where: 'PonteBen' },
    ],
  },
]

