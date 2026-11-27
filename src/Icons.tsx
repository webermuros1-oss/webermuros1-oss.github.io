/**
 * Iconos de línea (trazo de 1,8 px, heredan el color del texto). Sustituyen a
 * los emojis para que la interfaz sea sobria.
 */

type P = { size?: number }

function Svg({ size = 18, children }: P & { children: React.ReactNode }) {
  return (
    <svg className="ico" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

export const IconPlay = (p: P) => <Svg {...p}><path d="M7 5l11 7-11 7z" fill="currentColor" stroke="none" /></Svg>
export const IconPause = (p: P) => <Svg {...p}><path d="M8 5v14M16 5v14" strokeWidth="3" /></Svg>
export const IconPrev = (p: P) => <Svg {...p}><path d="M6 5v14" /><path d="M19 6l-9 6 9 6z" fill="currentColor" stroke="none" /></Svg>
export const IconNext = (p: P) => <Svg {...p}><path d="M18 5v14" /><path d="M5 6l9 6-9 6z" fill="currentColor" stroke="none" /></Svg>
export const IconSound = (p: P) => <Svg {...p}><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" /></Svg>
export const IconMute = (p: P) => <Svg {...p}><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M17 9l5 6M22 9l-5 6" /></Svg>
export const IconCompass = (p: P) => <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></Svg>
export const IconText = (p: P) => <Svg {...p}><path d="M5 6h14M5 10h14M5 14h10M5 18h8" /></Svg>
export const IconMail = (p: P) => <Svg {...p}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></Svg>
export const IconGlobe = (p: P) => <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" /></Svg>

/** Pulpillo en la interfaz: silueta de pulpo de línea; si habla, ondas de sonido. */
export function OctoBadge({ speaking, size = 52 }: { speaking: boolean; size?: number }) {
  return (
    <span className={'octo-badge' + (speaking ? ' speaking' : '')} style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 48 48" width={size * 0.66} height={size * 0.66} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M24 5c-6.5 0-10 4.6-10 10.4 0 3.6 1.6 6.2 3.4 8.1" />
        <path d="M24 5c6.5 0 10 4.6 10 10.4 0 3.6-1.6 6.2-3.4 8.1" />
        <circle cx="19.5" cy="18" r="1.3" fill="currentColor" stroke="none" />
        <circle cx="28.5" cy="18" r="1.3" fill="currentColor" stroke="none" />
        <path d="M17.4 23.5c-3 2.5-7.4 4-10.4 3.3M19.5 25c-2 4-5.5 8-9.5 9M22 26c-.8 5-2.2 10-5.5 13M26 26c.8 5 2.2 10 5.5 13M28.5 25c2 4 5.5 8 9.5 9M30.6 23.5c3 2.5 7.4 4 10.4 3.3" />
      </svg>
      <i />
    </span>
  )
}
