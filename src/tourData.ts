import type { Lang } from './data'

/**
 * La visita guiada de Polbo por Galicia: cada parada es una sección de la web y
 * un lugar de la costa. Los textos están en lectura fácil (frases cortas,
 * palabras sencillas) porque además se leen en voz alta.
 */

export interface Stop {
  /** Sección a la que baja la página. */
  target: string
  place: string
  /** Longitud y latitud del lugar, para el mapa. */
  lon: number
  lat: number
  text: Record<Lang, string>
}

export const STOPS: Stop[] = [
  {
    target: 'top',
    place: 'Torre de Hércules · A Coruña',
    lon: -8.406,
    lat: 43.386,
    text: {
      es: '¡Ola! Soy Polbo, un pulpo gallego. Hoy te enseño el trabajo de Heber, y de paso, Galicia. Empezamos en A Coruña, en la Torre de Hércules: el faro romano más antiguo que sigue encendido. El radar que ves es de un barco. Cada punto verde es un proyecto de Heber. Si tocas uno, vas a verlo.',
      en: 'Hello! I’m Polbo, an octopus from Galicia. Today I’ll show you Heber’s work, and a bit of Galicia too. We start in A Coruña, at the Tower of Hercules: the oldest Roman lighthouse still working. The radar you see is a ship’s radar. Each green dot is one of Heber’s projects. Touch one to see it.',
    },
  },
  {
    target: 'raices',
    place: 'Porto de Vigo',
    lon: -8.72,
    lat: 42.24,
    text: {
      es: 'Ahora estamos en el puerto de Vigo. Heber viene del mar: trabajó en la marina mercante, en barcos. A bordo se aprende a trabajar en equipo y a no dejar nada a medias. Después cambió el barco por el ordenador.',
      en: 'Now we are in the port of Vigo. Heber comes from the sea and worked in the merchant navy, on ships. Life on board teaches you to work as a team and to finish what you start. Then Heber swapped the ship for the computer.',
    },
  },
  {
    target: 'proyectos',
    place: 'Ría de Arousa',
    lon: -8.87,
    lat: 42.56,
    text: {
      es: 'Esto es la ría de Arousa, la de las bateas de mejillón. Aquí están los proyectos de Heber. El primero, PonteBen, es una aplicación de verdad para una clínica. Usa Supabase para guardar los datos, y está funcionando en internet.',
      en: 'This is the Arousa estuary, famous for its mussel rafts. Here are Heber’s projects. The first one, PonteBen, is a real app for a clinic. It uses Supabase to store the data, and it is live on the internet.',
    },
  },
  {
    target: 'integraciones',
    place: 'Estaleiros de Ferrol',
    lon: -8.23,
    lat: 43.48,
    text: {
      es: 'Llegamos a Ferrol, tierra de astilleros. Esta es la sala de máquinas. Aquí ves todo lo que Heber sabe conectar: la base de datos, la inteligencia artificial, los correos, los avisos al móvil y la publicación en internet.',
      en: 'We arrive in Ferrol, a town of shipyards. This is the engine room. Here you can see everything Heber knows how to connect: the database, artificial intelligence, emails, phone notifications and putting apps online.',
    },
  },
  {
    target: 'ia',
    place: 'Illas Cíes',
    lon: -8.905,
    lat: 42.22,
    text: {
      es: 'Desde las islas Cíes se ve todo el mar. Una cosa importante: esta web está hecha con inteligencia artificial. La IA es la tripulación, que hace el trabajo pesado. Heber es el capitán: decide el rumbo y revisa todo.',
      en: 'From the Cíes Islands you can see the whole sea. One important thing: this website was made with artificial intelligence. The AI is the crew that does the heavy work. Heber is the captain: setting the course and checking everything.',
    },
  },
  {
    target: 'juegos',
    place: 'Costa da Morte',
    lon: -9.18,
    lat: 43.13,
    text: {
      es: 'Esta es la Costa da Morte, con sus faros y sus leyendas. En su tiempo libre, Heber hace videojuegos. Uno de ellos pasa justo aquí, con meigas y monstruos de la mitología gallega. ¡Uuuh!',
      en: 'This is the Costa da Morte, the Coast of Death, with its lighthouses and legends. In his free time, Heber makes video games. One of them happens right here, with witches and monsters from Galician folklore. Ooooh!',
    },
  },
  {
    target: 'bitacora',
    place: 'Arteixo',
    lon: -8.51,
    lat: 43.30,
    text: {
      es: 'Estamos en Arteixo, donde Inditex tiene su sede. Este es el diario de a bordo de Heber: primero el mar, luego un curso intensivo de programación, y ahora hace prácticas en Inditex, como desarrollador.',
      en: 'We are in Arteixo, home of Inditex. This is Heber’s logbook: first the sea, then an intensive coding course, and now an internship at Inditex as a developer.',
    },
  },
  {
    target: 'tecnologias',
    place: 'Estaca de Bares',
    lon: -7.69,
    lat: 43.79,
    text: {
      es: 'Subimos hasta Estaca de Bares, el punto más al norte de España. Aquí están las herramientas de Heber: Java y Spring Boot para el servidor, React para lo que ves en pantalla, y Supabase y PostgreSQL para los datos.',
      en: 'We go up to Estaca de Bares, the northernmost point of Spain. Here are Heber’s tools: Java and Spring Boot for the server, React for what you see on screen, and Supabase and PostgreSQL for the data.',
    },
  },
  {
    target: 'contacto',
    place: 'Fisterra',
    lon: -9.27,
    lat: 42.88,
    text: {
      es: 'Y terminamos en Fisterra. Los romanos creían que aquí se acababa el mundo. Pero para ti empieza lo mejor: si quieres hablar con Heber, escríbele a su correo. Está aquí abajo. ¡Grazas por vir!',
      en: 'And we finish in Fisterra. The Romans thought the world ended here. But for you, the best part begins: if you want to talk to Heber, send an email. It’s right down here. Grazas, thanks for coming!',
    },
  },
]

/** Contorno de Galicia, simplificado (longitud, latitud). */
export const GALICIA: [number, number][] = [
  [-7.04, 43.55], [-7.36, 43.67], [-7.69, 43.79], [-7.86, 43.7], [-8.05, 43.67], [-8.2, 43.6],
  [-8.3, 43.5], [-8.23, 43.45], [-8.4, 43.39], [-8.55, 43.32], [-8.81, 43.33], [-9.0, 43.23],
  [-9.18, 43.17], [-9.22, 43.1], [-9.3, 42.93], [-9.27, 42.88], [-9.13, 42.8], [-9.05, 42.72],
  [-9.08, 42.6], [-8.95, 42.52], [-8.82, 42.57], [-8.9, 42.45], [-8.8, 42.38], [-8.92, 42.3],
  [-8.75, 42.25], [-8.87, 42.12], [-8.88, 41.88], [-8.64, 42.05], [-8.2, 42.13], [-8.08, 41.85],
  [-7.6, 41.86], [-7.2, 41.88], [-6.9, 41.95], [-6.84, 42.25], [-6.82, 42.6], [-7.0, 42.85],
  [-6.84, 43.15], [-6.98, 43.38],
]

export const TOUR_UI = {
  es: {
    hello: '¡Ola! Soy Polbo. ¿Te enseño el portafolio de Heber? Es un paseo por Galicia, y te lo cuento con voz.',
    start: 'Hazme la visita',
    voiceOn: 'Con voz',
    voiceOff: 'Sin voz',
    pause: 'Pausa',
    play: 'Seguir',
    prev: 'Anterior',
    next: 'Siguiente',
    close: 'Cerrar',
    open: 'Abrir a Polbo',
    end: '¡Fin de la visita! Puedes volver a empezar cuando quieras.',
    again: 'Otra vez',
    stop: 'Parada',
    of: 'de',
    noVoice: 'Tu navegador no puede leer en voz alta: te lo pongo por escrito.',
  },
  en: {
    hello: 'Hello! I’m Polbo. Shall I show you Heber’s portfolio? It’s a little trip around Galicia, and I’ll tell you about it out loud.',
    start: 'Give me the tour',
    voiceOn: 'Voice on',
    voiceOff: 'Voice off',
    pause: 'Pause',
    play: 'Continue',
    prev: 'Previous',
    next: 'Next',
    close: 'Close',
    open: 'Open Polbo',
    end: 'End of the tour! You can start again whenever you like.',
    again: 'Again',
    stop: 'Stop',
    of: 'of',
    noVoice: 'Your browser can’t read aloud, so I’ll show you the text.',
  },
}
