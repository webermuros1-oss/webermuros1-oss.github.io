import { useEffect, useRef, useState } from 'react'

/**
 * Plan de navegación en el margen: la derrota de arriba abajo, un punto de ruta
 * por sección (WP 01, WP 02…) y el barco avanzando según se baja la página, con
 * la distancia que queda (DTG). Solo en pantallas anchas.
 */

interface Waypoint {
  id: string
  label: string
  at: number
}

export default function Passage({ labels }: { labels: Record<string, string> }) {
  const [wps, setWps] = useState<Waypoint[]>([])
  const [hidden, setHidden] = useState(true)
  const ship = useRef<HTMLDivElement>(null)
  const dtg = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const measure = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight
      const list: Waypoint[] = []
      document.querySelectorAll<HTMLElement>('[data-wp]').forEach((el) => {
        const top = el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.35
        list.push({ id: el.id, label: el.dataset.wp ?? '', at: Math.min(Math.max(top / Math.max(total, 1), 0), 1) })
      })
      setWps(list)
    }
    const onScroll = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight
      const p = Math.min(Math.max(window.scrollY / Math.max(total, 1), 0), 1)
      if (ship.current) ship.current.style.top = `${p * 100}%`
      if (dtg.current) dtg.current.textContent = `${((1 - p) * 42.6).toFixed(1)} NM`
    }
    measure()
    onScroll()
    // Sobre el mapa de la portada no se ve: aparece al bajar al detalle.
    const top = document.getElementById('top')
    const io = new IntersectionObserver(([e]) => setHidden(e.isIntersecting), { threshold: 0.15 })
    if (top) io.observe(top)
    const ro = new ResizeObserver(measure)
    ro.observe(document.body)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      ro.disconnect()
      io.disconnect()
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  return (
    <aside className={'passage' + (hidden ? ' hidden' : '')} aria-hidden="true">
      <div className="passage-head">
        <span>{labels.plan}</span>
        <span>DTG <span ref={dtg}>42.6 NM</span></span>
      </div>
      <div className="route">
        {wps.map((wp, i) => (
          <a key={wp.id} className="wp" style={{ top: `${wp.at * 100}%` }} href={`#${wp.id}`} tabIndex={-1}>
            <i />
            <span>WP {String(i + 1).padStart(2, '0')} · {wp.label}</span>
          </a>
        ))}
        <div ref={ship} className="own-ship">
          <svg viewBox="0 0 20 30" width="14" height="21"><path d="M10 0 Q17 9 15 28 H5 Q3 9 10 0Z" fill="currentColor" /></svg>
        </div>
      </div>
    </aside>
  )
}
