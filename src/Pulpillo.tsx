import { useEffect, useRef } from 'react'

/**
 * Pulpillo, el pulpo gallego con gorra de marinero (y sus ocho patas) que presenta el portafolio.
 * Parpadea, mueve los tentáculos, sigue el ratón con los ojos y abre la boca
 * cuando habla. Todo es SVG y CSS (ver .pulpillo en index.css).
 */

// Ocho patas, como todo pulpo que se precie: cuatro a cada lado, las de delante más cortas.
const TENTACLES = [
  { d: 'M34 88 C24 98 14 102 6 108 C1 112 5 118 11 115', delay: 0 },
  { d: 'M40 94 C32 106 24 114 18 124 C15 129 21 133 24 128', delay: -0.3 },
  { d: 'M48 97 C44 110 40 120 36 131 C34 137 41 139 42 133', delay: -0.6 },
  { d: 'M57 99 C56 112 55 122 54 133 C54 139 61 139 60 133', delay: -0.9 },
  { d: 'M67 99 C68 112 69 122 70 133 C70 139 77 139 76 133', delay: -1.2 },
  { d: 'M76 97 C80 110 84 120 88 131 C90 137 97 135 94 130', delay: -1.5 },
  { d: 'M84 94 C92 106 100 114 106 123 C109 128 115 124 111 120', delay: -1.8 },
  { d: 'M90 88 C100 98 110 102 118 107 C123 110 125 103 119 101', delay: -2.1 },
]

export default function Pulpillo({ speaking, size = 120 }: { speaking: boolean; size?: number }) {
  const ref = useRef<SVGSVGElement>(null)
  const left = useRef<SVGCircleElement>(null)
  const right = useRef<SVGCircleElement>(null)

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const svg = ref.current
      if (!svg) return
      const r = svg.getBoundingClientRect()
      const dx = e.clientX - (r.left + r.width / 2)
      const dy = e.clientY - (r.top + r.height * 0.4)
      const len = Math.hypot(dx, dy) || 1
      const k = Math.min(len / 220, 1) * 3.2
      const ox = (dx / len) * k
      const oy = (dy / len) * k
      left.current?.setAttribute('transform', `translate(${ox} ${oy})`)
      right.current?.setAttribute('transform', `translate(${ox} ${oy})`)
    }
    window.addEventListener('pointermove', onMove)
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  return (
    <svg ref={ref} className={'pulpillo' + (speaking ? ' speaking' : '')} viewBox="0 0 128 142" width={size} height={size * (142 / 128)} role="img" aria-label="Pulpillo">
      <defs>
        <radialGradient id="pulpillo-skin" cx="0.38" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#ff9db0" />
          <stop offset="0.55" stopColor="#e2557a" />
          <stop offset="1" stopColor="#a8304f" />
        </radialGradient>
      </defs>
      {/* Tentáculos (detrás de la cabeza). */}
      <g className="tentacles" fill="none" stroke="url(#pulpillo-skin)" strokeWidth="9" strokeLinecap="round">
        {TENTACLES.map((tc, i) => (
          <path key={i} d={tc.d} style={{ animationDelay: `${tc.delay}s` }} />
        ))}
      </g>
      {/* Ventosas en los tentáculos de delante. */}
      <g fill="#ffd0da" opacity="0.8">
        <circle cx="56" cy="116" r="1.7" /><circle cx="55.5" cy="125" r="1.5" />
        <circle cx="68.5" cy="116" r="1.7" /><circle cx="69.5" cy="125" r="1.5" />
      </g>
      {/* Cabeza. */}
      <g className="head">
        <ellipse cx="62" cy="64" rx="38" ry="36" fill="url(#pulpillo-skin)" />
        <ellipse cx="48" cy="48" rx="9" ry="6" fill="#fff" opacity="0.25" />
        {/* Mofletes. */}
        <ellipse cx="38" cy="80" rx="6" ry="3.6" fill="#ff7c9a" opacity="0.7" />
        <ellipse cx="86" cy="80" rx="6" ry="3.6" fill="#ff7c9a" opacity="0.7" />
        {/* Ojos. */}
        <g className="eyes">
          <ellipse cx="49" cy="68" rx="9" ry="10" fill="#fff" />
          <ellipse cx="75" cy="68" rx="9" ry="10" fill="#fff" />
          <circle ref={left} cx="50" cy="69" r="4.6" fill="#132033" />
          <circle ref={right} cx="76" cy="69" r="4.6" fill="#132033" />
          <circle cx="52" cy="66" r="1.5" fill="#fff" />
          <circle cx="78" cy="66" r="1.5" fill="#fff" />
          <rect className="lid" x="38" y="56" width="48" height="24" fill="#d84d72" />
        </g>
        {/* Boca. */}
        <path className="smile" d="M55 84 Q62 90 69 84" fill="none" stroke="#5a1328" strokeWidth="2.4" strokeLinecap="round" />
        <ellipse className="mouth" cx="62" cy="86" rx="5" ry="4" fill="#5a1328" />
        {/* Gorra de marinero. */}
        <g className="cap">
          <g transform="translate(0 -6)">
          <path d="M28 44 Q30 22 62 20 Q94 22 96 44 Z" fill="#f4f1ea" />
          <rect x="27" y="40" width="70" height="9" rx="4" fill="#1b3a6b" />
          <path d="M40 49 Q62 58 84 49 L84 52 Q62 62 40 52 Z" fill="#0f1f38" />
          <g transform="translate(62 32)" fill="none" stroke="#d9a85b" strokeWidth="1.8" strokeLinecap="round">
            <circle cy="-4.5" r="2" />
            <line y1="-2.5" y2="6" />
            <line x1="-4" x2="4" y1="0" y2="0" />
            <path d="M-5 3 Q0 8 5 3" />
          </g>
          </g>
        </g>
      </g>
    </svg>
  )
}
