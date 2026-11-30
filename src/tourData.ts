import type { Lang } from './data'

/**
 * La visita de Pulpillo por la costa de Galicia: 8 paradas.
 * Cada parada tiene su sitio en tierra (pin), la ruta por mar desde la parada
 * anterior (el último punto es donde se queda Pulpillo) y lo que se enseña en la
 * postal. Los textos van en lectura fácil porque además se leen en voz alta.
 */

export type StopKind = 'welcome' | 'projects' | 'experience' | 'games' | 'ai' | 'integrations' | 'skills' | 'contact'

export interface Stop {
  kind: StopKind
  /** Sección de detalle de la página (para «Ver todo en detalle»). */
  section: string
  place: string
  /** Sitio en tierra [longitud, latitud]. */
  pin: [number, number]
  /** Mar por el que llega Pulpillo desde la parada anterior. */
  route: [number, number][]
  /** La etiqueta va debajo del sitio (cuando otra parada queda justo encima). */
  labelBelow?: boolean
  title: Record<Lang, string>
  text: Record<Lang, string>
}

export const STOPS: Stop[] = [
  {
    kind: 'welcome',
    section: 'raices',
    place: 'Muros',
    pin: [-9.058, 42.776],
    route: [[-9.05, 42.755]],
    title: { es: 'Benvida a bordo', en: 'Welcome aboard' },
    text: {
      es: '¡Ola! Soy Pulpillo, un pulpo gallego. Te guío en esta visita por la costa de Galicia: en cada sitio te enseño una parte del trabajo de Heber. Salimos de Muros, el pueblo marinero de Heber, en A Coruña. Heber también viene del mar: fue mecánico naval en la marina mercante, en la sala de máquinas. Hoy es desarrollador full stack.',
      en: 'Hello! I’m Pulpillo, an octopus from Galicia. I’ll guide you on this tour along the coast of Galicia: in each place I’ll show you a part of Heber’s work. We set off from Muros, Heber’s fishing village on the coast of A Coruña. Heber also comes from the sea: a marine engineer in the merchant navy, working in the engine room. Today, Heber is a full stack developer.',
    },
  },
  {
    kind: 'projects',
    section: 'proyectos',
    place: 'Fisterra',
    pin: [-9.27, 42.885],
    route: [[-9.05, 42.755], [-9.1, 42.73], [-9.2, 42.74], [-9.3, 42.8], [-9.38, 42.89]],
    title: { es: 'El faro de su trabajo', en: 'The lighthouse of the work' },
    text: {
      es: 'Este es el faro de Fisterra, que los romanos creían el fin del mundo. Aquí brillan los proyectos de Heber. El primero, PonteBen, es una aplicación de verdad para una clínica. Guarda los datos en Supabase y está funcionando en internet.',
      en: 'This is the Fisterra lighthouse: the Romans believed the world ended here. Here shine Heber’s projects. The first one, PonteBen, is a real app for a clinic. It stores its data in Supabase and it is live on the internet.',
    },
  },
  {
    kind: 'games',
    section: 'juegos',
    place: 'Costa da Morte',
    pin: [-9.21, 43.16],
    route: [[-9.38, 42.89], [-9.4, 43.03], [-9.3, 43.19]],
    title: { es: 'Leyendas y videojuegos', en: 'Legends and video games' },
    text: {
      es: 'Esta es la Costa da Morte, con sus faros y sus naufragios. En su tiempo libre, Heber hace videojuegos. Uno de ellos pasa justo aquí, con meigas y monstruos de las leyendas gallegas.',
      en: 'This is the Costa da Morte, the Coast of Death, with its lighthouses and shipwrecks. In free time, Heber makes video games. One of them happens right here, with witches and monsters from Galician legends.',
    },
  },
  {
    kind: 'ai',
    section: 'ia',
    place: 'Arteixo · Inditex',
    pin: [-8.51, 43.305],
    route: [[-9.3, 43.19], [-9.12, 43.29], [-8.85, 43.39], [-8.56, 43.355]],
    title: { es: 'Moda hecha con tecnología', en: 'Fashion built on technology' },
    text: {
      es: 'Llegamos a Arteixo, la casa de Inditex. Mucha gente piensa solo en ropa, pero detrás hay mucha tecnología: la tienda online, los almacenes automatizados, los datos que dicen qué llega a cada tienda. Esa parte tecnológica es la que Heber conoce desde dentro, en sus prácticas. Y como allí, Heber trabaja con inteligencia artificial: esta web está hecha con IA. La IA es la tripulación, que hace el trabajo pesado. Heber es el capitán: decide el rumbo y lo revisa todo.',
      en: 'We reach Arteixo, home of Inditex. Many people only think of clothes, but behind them there is a lot of technology: the online store, automated warehouses, and the data that decides what reaches each shop. That tech side is the one Heber knows from the inside, as an intern. And, like there, Heber works with artificial intelligence: this website was made with AI. The AI is the crew that does the heavy work. Heber is the captain: setting the course and checking everything.',
    },
  },
  {
    kind: 'experience',
    section: 'bitacora',
    place: 'A Coruña · la Laboral',
    pin: [-8.395, 43.335],
    labelBelow: true,
    route: [[-8.56, 43.355], [-8.5, 43.4], [-8.42, 43.425], [-8.37, 43.4], [-8.372, 43.385], [-8.365, 43.37]],
    title: { es: 'Diario de a bordo', en: 'Logbook' },
    text: {
      es: 'Entramos en A Coruña. Aquí, en la Laboral, se formó Heber para ir al mar. Su camino: primero el mar, como mecánico naval; luego un curso intensivo de programación, y ahora hace prácticas en Inditex, en Arteixo, como desarrollador full stack.',
      en: 'We sail into A Coruña. Here, at the Laboral, Heber trained to go to sea. The journey: first the sea, as a marine engineer; then an intensive coding course, and now an internship at Inditex, in Arteixo, as a full stack developer.',
    },
  },
  {
    kind: 'integrations',
    section: 'integraciones',
    place: 'Ría de Arousa',
    pin: [-8.87, 42.565],
    route: [[-8.365, 43.37], [-8.37, 43.4], [-8.45, 43.44], [-8.85, 43.42], [-9.2, 43.27], [-9.45, 43.03], [-9.42, 42.85], [-9.22, 42.68], [-9.05, 42.5], [-8.93, 42.53]],
    title: { es: 'Todo bien conectado', en: 'Everything well connected' },
    text: {
      es: 'Estamos en la ría de Arousa, llena de bateas de mejillón. Cada batea son muchas piezas bien atadas. Así trabaja Heber: conecta la base de datos, la inteligencia artificial, los correos, los avisos al móvil y la publicación en internet.',
      en: 'We are in the Arousa estuary, full of mussel rafts. Each raft is many pieces tied together well. That’s how Heber works: connecting the database, artificial intelligence, emails, phone notifications and putting apps online.',
    },
  },
  {
    kind: 'skills',
    section: 'tecnologias',
    place: 'Illas Cíes',
    pin: [-8.905, 42.22],
    route: [[-8.93, 42.53], [-9.04, 42.43], [-9.0, 42.3], [-8.97, 42.21]],
    title: { es: 'La caja de herramientas', en: 'The toolbox' },
    text: {
      es: 'Las islas Cíes, con una de las playas más bonitas del mundo. Aquí está la caja de herramientas de Heber: Java y Spring Boot para el servidor, React para lo que ves en pantalla, y Supabase y PostgreSQL para los datos.',
      en: 'The Cíes Islands, with one of the most beautiful beaches in the world. Here is Heber’s toolbox: Java and Spring Boot for the server, React for what you see on screen, and Supabase and PostgreSQL for the data.',
    },
  },
  {
    kind: 'contact',
    section: 'contacto',
    place: 'Porto de Vigo',
    pin: [-8.72, 42.24],
    route: [[-8.97, 42.21], [-8.86, 42.225], [-8.77, 42.245]],
    title: { es: 'Atraca aquí', en: 'Dock here' },
    text: {
      es: 'Terminamos en Vigo, uno de los puertos más grandes de Europa. Aquí atracan los barcos, y aquí puedes atracar tú: si quieres hablar con Heber, escríbele. Su correo está aquí al lado. ¡Grazas por vir!',
      en: 'We finish in Vigo, one of the biggest ports in Europe. Ships dock here, and so can you: if you want to talk to Heber, send an email. It’s right here. Grazas, thanks for coming!',
    },
  },
]

export const TOUR_UI = {
  es: {
    start: 'Empezar la visita con Pulpillo',
    pause: 'Pausa',
    play: 'Seguir',
    prev: 'Anterior',
    next: 'Siguiente',
    voiceOn: 'Con voz',
    voiceOff: 'Sin voz',
    stop: 'Parada',
    of: 'de',
    more: 'Ver todo en detalle',
    end: '¡Fin de la visita! Puedes volver a empezar o pinchar cualquier sitio del mapa.',
    again: 'Otra vez',
    mapHint: 'Pincha un sitio del mapa o deja que Pulpillo te lleve.',
    back: 'Volver al mapa',
    noVoice: 'Tu navegador no puede leer en voz alta: te lo pongo por escrito.',
    listen: 'Escuchar',
    worldLabel: 'Mapa 3D de Galicia con las paradas del viaje',
    introLead: 'Esta web es un viaje. Pulpillo, un pulpo gallego, te lleva por la costa de Galicia y en cada sitio te enseña una parte de mi trabajo. Te lo cuenta en voz alta.',
    introPulpillo: '¡Ola! Soy Pulpillo y te guío en esta visita. ¿Vamos?',
    explore: 'Explorar por libre',
    textMode: 'Versión texto',
    tripMode: 'Viaje',
    loading: 'Cargando Galicia…',
    dragHint: 'Arrastra para girar Galicia · rueda o pellizco para acercar · pincha un sitio o a Pulpillo',
    exploreHint: 'Gira el mapa con el ratón o el dedo y pincha en cualquier sitio. Si me pinchas a mí, te cuento algo de Galicia.',
    askLabel: 'Pregúntale a Pulpillo',
    openAll: 'Abrir todo',
    backToTrip: 'Volver al viaje',
    close: 'Cerrar',
  },
  en: {
    start: 'Start the tour with Pulpillo',
    pause: 'Pause',
    play: 'Continue',
    prev: 'Previous',
    next: 'Next',
    voiceOn: 'Voice on',
    voiceOff: 'Voice off',
    stop: 'Stop',
    of: 'of',
    more: 'See it all in detail',
    end: 'End of the tour! You can start again or click any place on the map.',
    again: 'Again',
    mapHint: 'Click a place on the map or let Pulpillo take you.',
    back: 'Back to the map',
    noVoice: 'Your browser can’t read aloud, so I’ll show you the text.',
    listen: 'Listen',
    worldLabel: '3D map of Galicia with the stops of the trip',
    introLead: 'This website is a trip. Pulpillo, an octopus from Galicia, takes you along the Galician coast and shows you a part of my work in each place. And tells you about it out loud.',
    introPulpillo: 'Hello! I’m Pulpillo and I’ll guide you on this tour. Shall we go?',
    explore: 'Explore freely',
    textMode: 'Text version',
    tripMode: 'Trip',
    loading: 'Loading Galicia…',
    dragHint: 'Drag to turn Galicia · scroll or pinch to zoom · click a place or Pulpillo',
    exploreHint: 'Turn the map with your mouse or finger and click any place. Click on me and I’ll tell you something about Galicia.',
    askLabel: 'Ask Pulpillo',
    openAll: 'Open it all',
    backToTrip: 'Back to the trip',
    close: 'Close',
  },
}

/** Cómo se dice en voz alta: el nombre suena «Éber», con la fuerza en la primera e. */
export function spoken(text: string, lang: Lang): string {
  return text.replace(/\bHeber\b/g, lang === 'es' ? 'Héber' : 'Ebber')
}

/** Preguntas rápidas a Pulpillo: cada una lleva a una parada (o a un dato curioso). */
export const QUESTIONS: { es: string; en: string; stop: number }[] = [
  { es: '¿Quién es Heber?', en: 'Who is Heber?', stop: 0 },
  { es: '¿Qué ha hecho?', en: 'What has Heber built?', stop: 1 },
  { es: '¿Dónde trabaja?', en: 'Where does Heber work?', stop: 4 },
  { es: '¿Qué sabe hacer?', en: 'What can Heber do?', stop: 6 },
  { es: '¿Cómo le contacto?', en: 'How do I get in touch?', stop: 7 },
  { es: 'Cuéntame algo de Galicia', en: 'Tell me about Galicia', stop: -1 },
]

/** Lo que dice Pulpillo cuando le pinchan. */
export const FACTS: Record<Lang, string>[] = [
  { es: 'Los pulpos tienen tres corazones y la sangre azul. Y casi todas sus neuronas están en los brazos.', en: 'Octopuses have three hearts and blue blood. And most of their neurons are in their arms.' },
  { es: 'Galicia tiene casi mil quinientos kilómetros de costa. ¡Hay sitio para muchos pulpos!', en: 'Galicia has almost fifteen hundred kilometres of coast. Plenty of room for octopuses!' },
  { es: 'La Torre de Hércules es Patrimonio de la Humanidad desde 2009. Y sigue dando luz a los barcos.', en: 'The Tower of Hercules has been a World Heritage Site since 2009. And it still guides the ships.' },
  { es: 'Los hórreos sirven para guardar el maíz lejos de la humedad y de los ratones.', en: 'Hórreos are granaries: they keep the corn away from damp and mice.' },
  { es: 'Las islas Cíes son parte del Parque Nacional de las Islas Atlánticas. Para ir hay que pedir permiso.', en: 'The Cíes Islands are part of the Atlantic Islands National Park. You need a permit to visit.' },
  { es: 'El pulpo á feira se sirve con aceite, sal y pimentón, en plato de madera. Es el plato más famoso de las fiestas gallegas.', en: 'Pulpo á feira is served with olive oil, salt and paprika on a wooden plate. It’s the star dish of Galician festivals.' },
]
