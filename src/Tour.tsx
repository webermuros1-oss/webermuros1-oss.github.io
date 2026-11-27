import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Lang } from './data'
import Polbo from './Polbo'
import { GALICIA, STOPS, TOUR_UI } from './tourData'

/**
 * Visita guiada con Polbo: baja la página parada a parada, lo cuenta en voz alta
 * (Web Speech API) con subtítulos grandes y marca en un mapa de Galicia dónde
 * estamos. Si el navegador no tiene voz, avanza sola a ritmo de lectura.
 */

const VOICE_LANG: Record<Lang, string> = { es: 'es-ES', en: 'en-GB' }

function pickVoice(lang: Lang): SpeechSynthesisVoice | null {
  if (!('speechSynthesis' in window)) return null
  const voices = window.speechSynthesis.getVoices()
  const want = VOICE_LANG[lang].toLowerCase()
  const base = lang
  return (
    voices.find((v) => v.lang.toLowerCase() === want && /google|natural|online/i.test(v.name)) ??
    voices.find((v) => v.lang.toLowerCase() === want) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(base)) ??
    null
  )
}

function scrollToTarget(id: string) {
  const calm = document.documentElement.classList.contains('calm')
  const behavior: ScrollBehavior = calm ? 'auto' : 'smooth'
  if (id === 'top') {
    window.scrollTo({ top: 0, behavior })
    return
  }
  document.getElementById(id)?.scrollIntoView({ behavior, block: 'start' })
}

// ------------------------------------------------------------ Mapa
const MIN_LON = Math.min(...GALICIA.map((p) => p[0]))
const MAX_LON = Math.max(...GALICIA.map((p) => p[0]))
const MIN_LAT = Math.min(...GALICIA.map((p) => p[1]))
const MAX_LAT = Math.max(...GALICIA.map((p) => p[1]))
const KX = Math.cos((42.8 * Math.PI) / 180)
const MAP_W = 200
const MAP_H = ((MAX_LAT - MIN_LAT) / ((MAX_LON - MIN_LON) * KX)) * MAP_W
const project = (lon: number, lat: number): [number, number] => [
  ((lon - MIN_LON) / (MAX_LON - MIN_LON)) * MAP_W,
  ((MAX_LAT - lat) / (MAX_LAT - MIN_LAT)) * MAP_H,
]

function GaliciaMap({ current }: { current: number }) {
  const outline = GALICIA.map((p) => project(p[0], p[1]).map((n) => n.toFixed(1)).join(',')).join(' ')
  const pts = STOPS.map((s) => project(s.lon, s.lat))
  const visited = pts.slice(0, Math.max(current, 0) + 1)
  return (
    <svg className="galicia" viewBox={`-8 -8 ${MAP_W + 16} ${MAP_H + 16}`} aria-hidden="true">
      <polygon points={outline} />
      {visited.length > 1 && <polyline className="trip" points={visited.map((p) => p.join(',')).join(' ')} />}
      {pts.map((p, i) => (
        <circle key={i} cx={p[0]} cy={p[1]} r={i === current ? 5 : 3} className={i === current ? 'here' : i < current ? 'done' : ''} />
      ))}
    </svg>
  )
}

// ------------------------------------------------------------ Visita
export default function Tour({ lang }: { lang: Lang }) {
  const ui = TOUR_UI[lang]
  const hasVoice = typeof window !== 'undefined' && 'speechSynthesis' in window
  const [open, setOpen] = useState(false)
  const [idx, setIdx] = useState(-1)
  const [playing, setPlaying] = useState(false)
  const [ended, setEnded] = useState(false)
  const [voice, setVoice] = useState(hasVoice)
  const [speaking, setSpeaking] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const playingRef = useRef(false)
  const idxRef = useRef(-1)
  const goToRef = useRef<(i: number) => void>(() => {})
  const sayToken = useRef(0)

  // Polbo asoma cuando ya se ha encendido el radar.
  useEffect(() => {
    const id = window.setTimeout(() => setOpen(true), 2800)
    return () => window.clearTimeout(id)
  }, [])

  const stopAll = useCallback(() => {
    window.clearTimeout(timer.current)
    if (hasVoice) window.speechSynthesis.cancel()
    setSpeaking(false)
  }, [hasVoice])

  const say = useCallback(
    (text: string, done: () => void) => {
      stopAll()
      const token = ++sayToken.current
      // Sin voz: tiempo para leerlo con calma (unas 2,5 palabras por segundo).
      const readingTime = () => Math.max(4500, (text.split(/\s+/).length / 2.5) * 1000)
      if (!(voice && hasVoice)) {
        timer.current = window.setTimeout(done, readingTime())
        return
      }
      // Frase a frase: Chrome corta las locuciones largas a los ~15 s.
      const parts = text.match(/[^.!?¡¿]+[.!?]+|[^.!?]+$/g)?.map((p) => p.trim()).filter(Boolean) ?? [text]
      const v = pickVoice(lang)
      let started = false
      parts.forEach((part, i) => {
        const u = new SpeechSynthesisUtterance(part)
        u.lang = VOICE_LANG[lang]
        if (v) u.voice = v
        u.rate = 0.96
        u.pitch = 1.08
        u.onstart = () => {
          started = true
          if (token === sayToken.current) setSpeaking(true)
        }
        if (i === parts.length - 1) {
          u.onend = () => {
            if (token !== sayToken.current) return
            setSpeaking(false)
            done()
          }
        }
        u.onerror = (e) => {
          if (token !== sayToken.current || e.error === 'interrupted' || e.error === 'canceled') return
          setSpeaking(false)
        }
        window.speechSynthesis.speak(u)
      })
      // Si la voz no arranca (navegador sin voces), se sigue a ritmo de lectura.
      timer.current = window.setTimeout(() => {
        if (!started && token === sayToken.current) {
          window.speechSynthesis.cancel()
          timer.current = window.setTimeout(done, readingTime())
        }
      }, 2500)
    },
    [voice, hasVoice, lang, stopAll],
  )

  const goTo = useCallback(
    (i: number) => {
      document.querySelectorAll('.tour-focus').forEach((el) => el.classList.remove('tour-focus'))
      if (i >= STOPS.length) {
        setEnded(true)
        setPlaying(false)
        playingRef.current = false
        setIdx(STOPS.length - 1)
        idxRef.current = STOPS.length - 1
        say(ui.end, () => {})
        return
      }
      const stop = STOPS[i]
      setEnded(false)
      setIdx(i)
      idxRef.current = i
      scrollToTarget(stop.target)
      document.getElementById(stop.target)?.classList.add('tour-focus')
      say(stop.text[lang], () => {
        if (!playingRef.current) return
        timer.current = window.setTimeout(() => goToRef.current(idxRef.current + 1), 900)
      })
    },
    [lang, say, ui.end],
  )

  useEffect(() => {
    goToRef.current = goTo
  }, [goTo])

  const start = () => {
    setPlaying(true)
    playingRef.current = true
    goTo(0)
  }
  const togglePlay = () => {
    if (playing) {
      setPlaying(false)
      playingRef.current = false
      stopAll()
    } else {
      setPlaying(true)
      playingRef.current = true
      goTo(Math.max(idx, 0))
    }
  }
  const step = (d: number) => {
    const n = Math.min(Math.max(idx + d, 0), STOPS.length - 1)
    goTo(n)
  }
  const close = () => {
    setPlaying(false)
    playingRef.current = false
    stopAll()
    document.querySelectorAll('.tour-focus').forEach((el) => el.classList.remove('tour-focus'))
    setOpen(false)
  }

  // Al cambiar de idioma o apagar la voz, la parada actual se repite.
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (idxRef.current >= 0 && playingRef.current) goTo(idxRef.current)
    else stopAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, voice])

  useEffect(() => () => stopAll(), [stopAll])

  // Las voces del navegador se cargan tarde: se piden una vez para que estén listas.
  useEffect(() => {
    if (hasVoice) window.speechSynthesis.getVoices()
  }, [hasVoice])

  const caption = useMemo(() => {
    if (ended) return ui.end
    if (idx < 0) return ui.hello
    return STOPS[idx].text[lang]
  }, [ended, idx, lang, ui])

  if (!open) {
    return (
      <button className="polbo-fab" onClick={() => setOpen(true)} aria-label={ui.open}>
        <Polbo speaking={false} size={64} />
      </button>
    )
  }

  return (
    <aside className="tour" aria-label="Polbo">
      <div className="tour-mascot">
        <Polbo speaking={speaking} size={112} />
      </div>
      <div className={"tour-card" + (idx < 0 ? " greet" : "")}>
        <button className="tour-close" onClick={close} aria-label={ui.close}>×</button>
        {idx >= 0 && (
          <div className="tour-place">
            <GaliciaMap current={idx} />
            <div>
              <p className="tour-stop">{ui.stop} {idx + 1} {ui.of} {STOPS.length}</p>
              <p className="tour-where">{STOPS[idx].place}</p>
            </div>
          </div>
        )}
        <p className="tour-caption" aria-live="polite">{caption}</p>
        {!hasVoice && idx >= 0 && <p className="tour-note">{ui.noVoice}</p>}
        <div className="tour-controls">
          {idx < 0 || ended ? (
            <button className="btn primary" onClick={start}>▶ {idx < 0 ? ui.start : ui.again}</button>
          ) : (
            <>
              <button className="tbtn" onClick={() => step(-1)} disabled={idx <= 0} aria-label={ui.prev}>⏮</button>
              <button className="tbtn main" onClick={togglePlay} aria-label={playing ? ui.pause : ui.play}>{playing ? '⏸' : '▶'}</button>
              <button className="tbtn" onClick={() => step(1)} disabled={idx >= STOPS.length - 1} aria-label={ui.next}>⏭</button>
            </>
          )}
          {hasVoice && (
            <button className={'tbtn voice' + (voice ? ' on' : '')} onClick={() => setVoice(!voice)} aria-pressed={voice}>
              {voice ? '🔊' : '🔇'} <span>{voice ? ui.voiceOn : ui.voiceOff}</span>
            </button>
          )}
        </div>
      </div>
    </aside>
  )
}
