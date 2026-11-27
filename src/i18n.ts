import type { Lang } from './data'

const es = {
  navProjects: 'Proyectos',
  navGames: 'Juegos',
  navExperience: 'Experiencia',
  navSkills: 'Tecnologías',
  navContact: 'Contacto',
  role: 'Desarrollador Full Stack',
  heroLead: 'Construyo aplicaciones de principio a fin: APIs en Java y Spring Boot con arquitectura hexagonal y tests, e interfaces en React claras y fáciles de usar.',
  heroNow: 'Ahora, en prácticas como Full Stack Developer en Inditex.',
  seeProjects: 'Ver proyectos',
  contactMe: 'Contactar',
  projectsTitle: 'Proyectos',
  projectsLead: 'Aplicaciones completas, con backend, frontend y tests. Las que tienen demo se pueden probar en el navegador.',
  gamesTitle: 'Videojuegos',
  gamesLead: 'Mi otra forma de programar: juegos en Godot con sistemas de datos, herramientas propias y tests automáticos.',
  code: 'Código',
  demo: 'Demo',
  privateCode: 'Código privado',
  privateHint: 'Puedo enseñarlo en una entrevista.',
  moreTitle: 'Más en GitHub',
  experienceTitle: 'Experiencia',
  expRole: 'Full Stack Developer (prácticas)',
  expPlace: 'Inditex · People – Seguridad y Salud',
  expDate: 'Junio de 2026 – actualidad',
  expPoints: [
    'Aplicaciones internas del área, de principio a fin: backend con arquitectura hexagonal, frontend y tests.',
    'Código limpio (SOLID, TDD) y revisión de código en un entorno profesional y a gran escala.',
    'Trabajo en equipo con metodologías ágiles, junto a otros desarrolladores y a negocio.',
  ],
  eduRole: 'Bootcamp Full Stack',
  eduText: 'Java, Spring Boot, React y bases de datos con proyectos en equipo. Proyecto final: Lumen Cinema.',
  skillsTitle: 'Tecnologías',
  contactTitle: 'Hablemos',
  contactLead: '¿Tienes un puesto, un reto o una pregunta? Escríbeme y te respondo.',
  copy: 'Copiar email',
  copied: 'Copiado',
  footer: 'Hecho con React, TypeScript y Vite.',
  gallery: 'Imagen',
  switchLang: 'English',
}

export type Strings = typeof es

const en: Strings = {
  navProjects: 'Projects',
  navGames: 'Games',
  navExperience: 'Experience',
  navSkills: 'Skills',
  navContact: 'Contact',
  role: 'Full Stack Developer',
  heroLead: 'I build applications end to end: Java and Spring Boot APIs with hexagonal architecture and tests, and clear, easy-to-use React interfaces.',
  heroNow: 'Currently a Full Stack Developer intern at Inditex.',
  seeProjects: 'See projects',
  contactMe: 'Get in touch',
  projectsTitle: 'Projects',
  projectsLead: 'Complete applications with backend, frontend and tests. The ones with a demo can be tried in the browser.',
  gamesTitle: 'Games',
  gamesLead: 'My other way of programming: Godot games with data-driven systems, custom tooling and automated tests.',
  code: 'Code',
  demo: 'Demo',
  privateCode: 'Private code',
  privateHint: 'Happy to walk you through it in an interview.',
  moreTitle: 'More on GitHub',
  experienceTitle: 'Experience',
  expRole: 'Full Stack Developer (internship)',
  expPlace: 'Inditex · People – Health and Safety',
  expDate: 'June 2026 – present',
  expPoints: [
    'Internal applications for the department, end to end: hexagonal-architecture backend, frontend and tests.',
    'Clean code (SOLID, TDD) and code review in a professional, large-scale environment.',
    'Agile teamwork alongside other developers and business stakeholders.',
  ],
  eduRole: 'Full Stack Bootcamp',
  eduText: 'Java, Spring Boot, React and databases through team projects. Capstone: Lumen Cinema.',
  skillsTitle: 'Skills',
  contactTitle: 'Let’s talk',
  contactLead: 'Got a role, a challenge or a question? Write to me and I’ll get back to you.',
  copy: 'Copy email',
  copied: 'Copied',
  footer: 'Built with React, TypeScript and Vite.',
  gallery: 'Image',
  switchLang: 'Español',
}

export const strings: Record<Lang, Strings> = { es, en }

export function initialLang(): Lang {
  const saved = localStorage.getItem('lang')
  if (saved === 'es' || saved === 'en') return saved
  return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en'
}
