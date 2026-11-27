import type { Lang } from './data'

/**
 * Banderas del Código Internacional de Señales izadas en una driza: H-E-B-E-R.
 * Suben una a una al cargar y ondean. Al pasar el ratón dicen qué significan
 * de verdad cuando un barco las iza solas.
 */

type Letter = 'H' | 'E' | 'B' | 'R'

const NAMES: Record<Letter, string> = { H: 'Hotel', E: 'Echo', B: 'Bravo', R: 'Romeo' }

const MEANING: Record<Letter, Record<Lang, string>> = {
  H: { es: 'Tengo práctico a bordo.', en: 'I have a pilot on board.' },
  E: { es: 'Caigo a estribor.', en: 'I am altering my course to starboard.' },
  B: { es: 'Cargo, descargo o transporto mercancías peligrosas.', en: 'I am taking in, discharging or carrying dangerous goods.' },
  R: { es: 'Sola no tiene significado; por radio, «recibido».', en: 'No meaning on its own; on the radio, “received”.' },
}

const RED = '#d4282b'
const BLUE = '#1f4fa8'
const YELLOW = '#f2c230'
const WHITE = '#f3f1ea'

function Cloth({ letter }: { letter: Letter }) {
  switch (letter) {
    case 'H':
      return (
        <>
          <rect x="0" y="0" width="30" height="40" fill={WHITE} />
          <rect x="30" y="0" width="30" height="40" fill={RED} />
        </>
      )
    case 'E':
      return (
        <>
          <rect x="0" y="0" width="60" height="20" fill={BLUE} />
          <rect x="0" y="20" width="60" height="20" fill={RED} />
        </>
      )
    case 'B':
      return <path d="M0 0 H60 L44 20 L60 40 H0 Z" fill={RED} />
    case 'R':
      return (
        <>
          <rect x="0" y="0" width="60" height="40" fill={RED} />
          <rect x="25" y="0" width="10" height="40" fill={YELLOW} />
          <rect x="0" y="15" width="60" height="10" fill={YELLOW} />
        </>
      )
  }
}

export default function Flags({ word, lang, row }: { word: Letter[]; lang: Lang; row?: boolean }) {
  return (
    <ol className={'halyard' + (row ? ' row' : '')} aria-label={word.join('')}>
      {word.map((letter, i) => (
        <li key={i} className="flag" style={{ ['--i' as string]: i }} tabIndex={0}>
          <svg viewBox="0 0 60 40" width="60" height="40" aria-hidden="true">
            <defs>
              <clipPath id={`clip-${i}`}>
                {letter === 'B' ? <path d="M0 0 H60 L44 20 L60 40 H0 Z" /> : <rect width="60" height="40" />}
              </clipPath>
            </defs>
            <g clipPath={`url(#clip-${i})`}>
              <Cloth letter={letter} />
              {/* Pliegues: sombra y brillo que corren por la tela. */}
              <rect className="fold" x="-60" y="0" width="180" height="40" fill={`url(#fold)`} />
            </g>
          </svg>
          <span className="flag-tip" role="tooltip">
            <strong>{letter} · {NAMES[letter]}</strong>
            {MEANING[letter][lang]}
          </span>
        </li>
      ))}
      <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
        <defs>
          <linearGradient id="fold" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#000" stopOpacity="0" />
            <stop offset="0.2" stopColor="#000" stopOpacity="0.28" />
            <stop offset="0.35" stopColor="#fff" stopOpacity="0.14" />
            <stop offset="0.5" stopColor="#000" stopOpacity="0.22" />
            <stop offset="0.68" stopColor="#fff" stopOpacity="0.12" />
            <stop offset="0.85" stopColor="#000" stopOpacity="0.25" />
            <stop offset="1" stopColor="#000" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
    </ol>
  )
}
