import { useEffect, useRef, useState } from 'react'
import type { Lang } from './data'

/**
 * Accesibilidad: tamaño del texto, alto contraste y quitar animaciones. Se
 * guarda en el navegador y se aplica con clases en <html>.
 */

const UI = {
  es: { title: 'Accesibilidad', size: 'Tamaño del texto', contrast: 'Alto contraste', calm: 'Sin animaciones', on: 'Sí', off: 'No', normal: 'Normal', big: 'Grande', bigger: 'Muy grande' },
  en: { title: 'Accessibility', size: 'Text size', contrast: 'High contrast', calm: 'No animations', on: 'On', off: 'Off', normal: 'Normal', big: 'Large', bigger: 'Extra large' },
}

interface Prefs {
  size: 0 | 1 | 2
  contrast: boolean
  calm: boolean
}

function load(): Prefs {
  try {
    const p = JSON.parse(localStorage.getItem('a11y') ?? '{}') as Partial<Prefs>
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    return { size: p.size ?? 0, contrast: p.contrast ?? false, calm: p.calm ?? reduce }
  } catch {
    return { size: 0, contrast: false, calm: false }
  }
}

function applyPrefs(p: Prefs) {
  const html = document.documentElement
  html.classList.toggle('text-big', p.size === 1)
  html.classList.toggle('text-bigger', p.size === 2)
  html.classList.toggle('contrast', p.contrast)
  html.classList.toggle('calm', p.calm)
}

export default function Access({ lang }: { lang: Lang }) {
  const ui = UI[lang]
  const [prefs, setPrefs] = useState<Prefs>(load)
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    applyPrefs(prefs)
    localStorage.setItem('a11y', JSON.stringify(prefs))
  }, [prefs])

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  const sizes: [0 | 1 | 2, string][] = [[0, ui.normal], [1, ui.big], [2, ui.bigger]]

  return (
    <div className="access" ref={box}>
      <button className="access-btn" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={ui.title} title={ui.title}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor">
          <circle cx="12" cy="4" r="2.2" />
          <path d="M4 7.5l8 1.6 8-1.6.5 2-5.5 1.3v3.4l2.3 6.6-1.9.7-2.4-6.2h-2l-2.4 6.2-1.9-.7 2.3-6.6v-3.4L3.5 9.5z" />
        </svg>
      </button>
      {open && (
        <div className="access-panel" role="dialog" aria-label={ui.title}>
          <p className="access-title">{ui.title}</p>
          <p className="access-label">{ui.size}</p>
          <div className="seg" role="group" aria-label={ui.size}>
            {sizes.map(([v, label]) => (
              <button key={v} className={prefs.size === v ? 'on' : ''} aria-pressed={prefs.size === v} onClick={() => setPrefs({ ...prefs, size: v })}>
                <span style={{ fontSize: `${0.85 + v * 0.18}rem` }}>A</span> {label}
              </button>
            ))}
          </div>
          <label className="switch">
            <input type="checkbox" checked={prefs.contrast} onChange={(e) => setPrefs({ ...prefs, contrast: e.target.checked })} />
            <span>{ui.contrast}</span>
          </label>
          <label className="switch">
            <input type="checkbox" checked={prefs.calm} onChange={(e) => setPrefs({ ...prefs, calm: e.target.checked })} />
            <span>{ui.calm}</span>
          </label>
        </div>
      )}
    </div>
  )
}
