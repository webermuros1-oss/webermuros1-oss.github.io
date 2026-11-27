import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { games, integrations, profile, projects, skills, type Lang } from './data'
import Flags from './Flags'
import { MAP_H, MAP_W, NEIGHBOURS, PROVINCES, project } from './galiciaGeo'
import type { Strings } from './i18n'
import Pulpillo from './Pulpillo'
import { STOPS, TOUR_UI, spoken, type Stop } from './tourData'

/**
 * La portada es un mapa de Galicia en forma de carta náutica. Pulpillo nada de
 * parada en parada por el mar y la cámara le sigue por la costa; al lado, una
 * postal enseña lo que cuenta (proyectos, experiencia, juegos, contacto…).
 * Lo cuenta en voz alta y con subtítulos; se puede ir a cualquier sitio
 * pinchando en el mapa.
 */

type Box = { x: number; y: number; w: number; h: number }

const FULL: Box = { x: 40, y: 20, w: MAP_W - 60, h: MAP_H - 40 }
const ZOOM_W = 420
const VOICE_LANG: Record<Lang, string> = { es: 'es-ES', en: 'en-GB' }
const TRAVEL_MS = 2200

const P = (ll: [number, number]) => project(ll[0], ll[1])

// Ruta completa por mar y en qué punto de ella se llega a cada parada: para ir
// de una parada a cualquier otra siguiendo la costa (adelante o atrás).
const GLOBAL: [number, number][] = []
const ARRIVAL: number[] = []
STOPS.forEach((s) => {
  s.route.forEach((p, k) => {
    const last = GLOBAL[GLOBAL.length - 1]
    if (k === 0 && last && last[0] === p[0] && last[1] === p[1]) return
    GLOBAL.push(p)
  })
  ARRIVAL.push(GLOBAL.length - 1)
})

function seaPath(from: number, to: number): [number, number][] {
  const a = ARRIVAL[from]
  const b = ARRIVAL[to]
  const seg = a <= b ? GLOBAL.slice(a, b + 1) : GLOBAL.slice(b, a + 1).reverse()
  return seg.map(P)
}

/** Islas que no vienen en los datos: Cíes (Monteagudo, Faro y San Martiño) e Illa de Arousa. */
const ISLETS: [number, number, number, number][] = [
  [-8.906, 42.232, 0.012, 0.016],
  [-8.904, 42.214, 0.011, 0.012],
  [-8.897, 42.192, 0.012, 0.01],
  [-8.87, 42.56, 0.022, 0.03],
]

function stopBox(s: Stop, aspect: number): Box {
  const [px, py] = P(s.pin)
  const [sx, sy] = P(s.route[s.route.length - 1])
  const cx = (px + sx) / 2
  const cy = (py + sy) / 2
  const w = ZOOM_W
  const h = w / aspect
  return { x: cx - w / 2, y: cy - h / 2, w, h }
}

function fitBox(b: Box, aspect: number): Box {
  // Ajusta la caja a la proporción del mapa en pantalla sin cortar lo que se quiere ver.
  const cx = b.x + b.w / 2
  const cy = b.y + b.h / 2
  let w = b.w
  let h = b.h
  if (w / h > aspect) h = w / aspect
  else w = h * aspect
  return { x: cx - w / 2, y: cy - h / 2, w, h }
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

function pickVoice(lang: Lang): SpeechSynthesisVoice | null {
  if (!('speechSynthesis' in window)) return null
  const want = VOICE_LANG[lang].toLowerCase()
  const voices = window.speechSynthesis.getVoices()
  return (
    voices.find((v) => v.lang.toLowerCase() === want && /google|natural|online/i.test(v.name)) ??
    voices.find((v) => v.lang.toLowerCase() === want) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(lang)) ??
    null
  )
}

// ------------------------------------------------------------ Mapa estático (no cambia al animar)
function Chart({ visited, current, onPick, lang }: { visited: number; current: number; onPick: (i: number) => void; lang: Lang }) {
  const land = PROVINCES.map((p) => p.d).join('')
  const grat = useMemo(() => {
    const lines: { d: string; label: string; x: number; y: number }[] = []
    for (let lat = 42; lat <= 43.5; lat += 0.5) {
      const [x0, y] = project(-9.75, lat)
      const [x1] = project(-6.55, lat)
      lines.push({ d: `M${x0} ${y} H${x1}`, label: `${Math.floor(lat)}°${lat % 1 ? '30' : '00'}′N`, x: x0 + 6, y: y - 4 })
    }
    for (let lon = -9.5; lon <= -7; lon += 0.5) {
      const [x, y0] = project(lon, 43.92)
      const [, y1] = project(lon, 41.7)
      lines.push({ d: `M${x} ${y0} V${y1}`, label: `${Math.floor(Math.abs(lon))}°${Math.abs(lon) % 1 ? '30' : '00'}′W`, x: x + 4, y: y1 - 6 })
    }
    return lines
  }, [])
  const route = STOPS.flatMap((s) => s.route.map(P))
  const done = STOPS.slice(0, visited + 1).flatMap((s) => s.route.map(P))
  return (
    <>
      <rect x="-500" y="-500" width={MAP_W + 1000} height={MAP_H + 1000} className="m-sea" />
      <g className="m-grat">
        {grat.map((g) => (
          <g key={g.d}>
            <path d={g.d} />
            <text x={g.x} y={g.y}>{g.label}</text>
          </g>
        ))}
      </g>
      {/* Franjas de profundidad: la costa repetida con trazos cada vez más estrechos. */}
      <g className="m-depth">
        {[64, 44, 28, 14].map((wd, i) => (
          <path key={wd} d={land} strokeWidth={wd} className={`b${i}`} />
        ))}
      </g>
      <path d={NEIGHBOURS} className="m-neigh" />
      {PROVINCES.map((p) => (
        <path key={p.name} d={p.d} className="m-land" />
      ))}
      {ISLETS.map(([lo, la, rx, ry]) => {
        const [x, y] = project(lo, la)
        const [x2, y2] = project(lo + rx, la - ry)
        return <ellipse key={`${lo}${la}`} cx={x} cy={y} rx={x2 - x} ry={y2 - y} className="m-land" />
      })}
      <g className="m-prov-names">
        {[['A CORUÑA', -8.55, 43.05], ['LUGO', -7.55, 43.0], ['PONTEVEDRA', -8.45, 42.5], ['OURENSE', -7.7, 42.2]].map(([n, lo, la]) => {
          const [x, y] = project(lo as number, la as number)
          return <text key={n as string} x={x} y={y}>{n}</text>
        })}
      </g>
      <polyline points={route.map((p) => p.join(',')).join(' ')} className="m-route" />
      <polyline points={done.map((p) => p.join(',')).join(' ')} className="m-route done" />
      <g className="m-pins">
        {STOPS.map((s, i) => {
          const [x, y] = P(s.pin)
          return (
            <g
              key={s.place}
              className={'m-pin' + (i === current ? ' here' : '') + (i <= visited ? ' seen' : '')}
              transform={`translate(${x} ${y})`}
              role="button"
              tabIndex={0}
              aria-label={`${i + 1}. ${s.place} — ${s.title[lang]}`}
              onClick={() => onPick(i)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onPick(i))}
            >
              <circle className="halo" />
              <circle className="dot" />
              <text className="num" dy="0.35em">{i + 1}</text>
              <text className={'name' + (s.place === 'Illas Cíes' ? ' left' : '')} x="0" y="0">{s.place}</text>
            </g>
          )
        })}
      </g>
    </>
  )
}

// ------------------------------------------------------------ Postal
function Postcard({ stop, lang, t, onStart, started }: { stop: Stop; lang: Lang; t: Strings; onStart: () => void; started: boolean }) {
  const ui = TOUR_UI[lang]
  switch (stop.kind) {
    case 'welcome':
      return (
        <div className="pc-welcome">
          <Flags word={['H', 'E', 'B', 'E', 'R']} lang={lang} row />
          <p className="eyebrow">{profile.name} · {t.role}</p>
          <h1>
            {t.heroTitle1} {t.heroTitle2a}<em>{t.heroTitle2b}</em>{t.heroTitle2c}
          </h1>
          <p className="now"><span className="dot" />{t.heroNow}</p>
          {!started && (
            <div className="actions">
              <button className="btn primary big" onClick={onStart}>▶ {ui.start}</button>
              <a className="btn" href="#contacto">{t.contactMe}</a>
            </div>
          )}
        </div>
      )
    case 'projects': {
      const top = projects.slice(0, 4)
      return (
        <ul className="pc-projects">
          {top.map((p) => (
            <li key={p.id}>
              {p.images[0] ? <img src={`/img/${p.images[0]}.webp`} alt="" loading="lazy" /> : <span className="noimg">{p.title[0]}</span>}
              <div>
                <strong>{p.title}</strong>
                <span>{p.kind[lang]}</span>
                <span className="mini-links">
                  {p.demo && <a href={p.demo} target="_blank" rel="noreferrer">{t.demo} ↗</a>}
                  {p.repo && <a href={p.repo} target="_blank" rel="noreferrer">{t.code} ↗</a>}
                  {p.privateCode && <em>{t.privateCode}</em>}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )
    }
    case 'experience':
      return (
        <ol className="pc-log">
          <li><span>{t.expDate}</span><strong>{t.expRole}</strong><em>{t.expPlace}</em></li>
          <li><strong>{t.eduRole}</strong><em>{t.eduText}</em></li>
          <li className="sea"><strong>{t.seaRole}</strong><em>{t.seaText}</em></li>
        </ol>
      )
    case 'games':
      return (
        <ul className="pc-games">
          {games.map((g) => (
            <li key={g.id}>
              <img src={`/img/${g.images[0]}.webp`} alt={g.title} loading="lazy" />
              <strong>{g.title}</strong>
              <span>{g.kind[lang]}</span>
            </li>
          ))}
        </ul>
      )
    case 'ai':
      return (
        <div className="pc-crew">
          <div className="mine"><strong>{t.aiMine}</strong><ul>{t.aiMineItems.slice(0, 3).map((x) => <li key={x}>{x}</li>)}</ul></div>
          <div><strong>{t.aiCrew}</strong><ul>{t.aiCrewItems.slice(0, 3).map((x) => <li key={x}>{x}</li>)}</ul></div>
        </div>
      )
    case 'integrations':
      return (
        <div className="pc-groups">
          {integrations.map((g) => (
            <div key={g.group.es}>
              <strong>{g.group[lang]}</strong>
              <ul className="chips">{g.items.map((it) => <li key={it.name}>{it.name}</li>)}</ul>
            </div>
          ))}
        </div>
      )
    case 'skills':
      return (
        <div className="pc-groups">
          {skills.slice(0, 4).map((g) => (
            <div key={g.area.es}>
              <strong>{g.area[lang]}</strong>
              <ul className="chips">{g.items.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
          ))}
        </div>
      )
    case 'contact':
      return (
        <div className="pc-contact">
          <a className="email" href={`mailto:${profile.email}`}>{profile.email}</a>
          <div className="actions">
            <a className="btn primary" href={`mailto:${profile.email}`}>✉ Email</a>
            <a className="btn" href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
            <a className="btn" href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
          </div>
        </div>
      )
  }
}

// ------------------------------------------------------------ Visita
export default function MapTour({ lang, t }: { lang: Lang; t: Strings }) {
  const ui = TOUR_UI[lang]
  const hasVoice = typeof window !== 'undefined' && 'speechSynthesis' in window
  const [idx, setIdx] = useState(0)
  const [visited, setVisited] = useState(0)
  const [started, setStarted] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [ended, setEnded] = useState(false)
  const [voice, setVoice] = useState(hasVoice)
  const [speaking, setSpeaking] = useState(false)

  const svgRef = useRef<SVGSVGElement>(null)
  const pulpRef = useRef<SVGGElement>(null)
  const cam = useRef<Box>(FULL)
  const pos = useRef<[number, number]>(P(STOPS[0].route[0]))
  const facing = useRef(1)
  const anim = useRef(0)
  const timer = useRef<number | undefined>(undefined)
  const token = useRef(0)
  const playingRef = useRef(false)
  const idxRef = useRef(0)
  const goRef = useRef<(i: number) => void>(() => {})
  const pxW = useRef(800)
  const aspect = useRef(1)
  const startedRef = useRef(false)

  // ---------------------------------------------- Dibujo de cámara y Pulpillo (sin re-render)
  const paint = useCallback(() => {
    const svg = svgRef.current
    if (!svg) return
    const b = cam.current
    svg.setAttribute('viewBox', `${b.x.toFixed(1)} ${b.y.toFixed(1)} ${b.w.toFixed(1)} ${b.h.toFixed(1)}`)
    const k = b.w / pxW.current
    svg.style.setProperty('--k', k.toFixed(4))
    const size = (pxW.current < 600 ? 62 : 84) * k
    const [x, y] = pos.current
    pulpRef.current?.setAttribute('transform', `translate(${x} ${y}) scale(${(size / 128) * facing.current} ${size / 128}) translate(-64 -110)`)
  }, [])

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const ro = new ResizeObserver(() => {
      const r = svg.getBoundingClientRect()
      pxW.current = r.width || 800
      aspect.current = (r.width || 1) / (r.height || 1)
      cam.current = startedRef.current ? fitBox(stopBox(STOPS[idxRef.current], aspect.current), aspect.current) : fitBox(FULL, aspect.current)
      paint()
    })
    ro.observe(svg)
    return () => ro.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paint])

  // Viaje: Pulpillo sigue la ruta por mar y la cámara le acompaña.
  const travel = useCallback(
    (i: number, done: () => void) => {
      cancelAnimationFrame(anim.current)
      const calm = document.documentElement.classList.contains('calm')
      const from = pos.current
      const prev = idxRef.current
      // Siempre por mar, siguiendo la ruta de la costa (también al saltar o volver atrás).
      const path: [number, number][] = [from, ...(i === prev ? [P(STOPS[i].route[STOPS[i].route.length - 1])] : seaPath(prev, i))]
      const lens = path.slice(1).map((p, k) => Math.hypot(p[0] - path[k][0], p[1] - path[k][1]))
      const total = lens.reduce((a, b) => a + b, 0) || 1
      const camFrom = { ...cam.current }
      const camTo = fitBox(stopBox(STOPS[i], aspect.current), aspect.current)
      // A mitad de viaje la cámara se aleja un poco para que se vea el recorrido.
      const pull = Math.min(total / 260, 1)
      const dur = calm ? 0 : TRAVEL_MS * (0.55 + 0.45 * pull)
      const t0 = performance.now()
      const step = (now: number) => {
        const u = dur ? Math.min((now - t0) / dur, 1) : 1
        const e = ease(u)
        let d = e * total
        let k = 0
        while (k < lens.length - 1 && d > lens[k]) {
          d -= lens[k]
          k++
        }
        const a = path[k]
        const b = path[k + 1] ?? path[k]
        const f = lens[k] ? Math.min(d / lens[k], 1) : 1
        const nx = a[0] + (b[0] - a[0]) * f
        const ny = a[1] + (b[1] - a[1]) * f
        if (Math.abs(nx - pos.current[0]) > 0.3) facing.current = nx < pos.current[0] ? -1 : 1
        pos.current = [nx, ny]
        const zoomOut = 1 + Math.sin(Math.PI * e) * 0.45 * pull
        const w = (camFrom.w + (camTo.w - camFrom.w) * e) * zoomOut
        const h = w / aspect.current
        const cx = camFrom.x + camFrom.w / 2 + (camTo.x + camTo.w / 2 - (camFrom.x + camFrom.w / 2)) * e
        const cy = camFrom.y + camFrom.h / 2 + (camTo.y + camTo.h / 2 - (camFrom.y + camFrom.h / 2)) * e
        cam.current = { x: cx - w / 2, y: cy - h / 2, w, h }
        paint()
        if (u < 1) anim.current = requestAnimationFrame(step)
        else done()
      }
      anim.current = requestAnimationFrame(step)
    },
    [paint],
  )

  // ---------------------------------------------- Voz
  const hush = useCallback(() => {
    window.clearTimeout(timer.current)
    if (hasVoice) window.speechSynthesis.cancel()
    setSpeaking(false)
  }, [hasVoice])

  const say = useCallback(
    (text: string, done: () => void) => {
      hush()
      const my = ++token.current
      const readMs = Math.max(4500, (text.split(/\s+/).length / 2.5) * 1000)
      if (!(voice && hasVoice)) {
        timer.current = window.setTimeout(() => my === token.current && done(), readMs)
        return
      }
      const parts = spoken(text, lang).match(/[^.!?¡¿]+[.!?]+|[^.!?]+$/g)?.map((p) => p.trim()).filter(Boolean) ?? [text]
      const v = pickVoice(lang)
      let started = false
      parts.forEach((part, k) => {
        const u = new SpeechSynthesisUtterance(part)
        u.lang = VOICE_LANG[lang]
        if (v) u.voice = v
        u.rate = 0.95
        u.pitch = 1.1
        u.onstart = () => {
          started = true
          if (my === token.current) setSpeaking(true)
        }
        if (k === parts.length - 1) {
          u.onend = () => {
            if (my !== token.current) return
            setSpeaking(false)
            done()
          }
        }
        window.speechSynthesis.speak(u)
      })
      timer.current = window.setTimeout(() => {
        if (!started && my === token.current) {
          window.speechSynthesis.cancel()
          timer.current = window.setTimeout(() => my === token.current && done(), readMs)
        }
      }, 2500)
    },
    [voice, hasVoice, lang, hush],
  )

  // ---------------------------------------------- Ir a una parada
  const goTo = useCallback(
    (i: number) => {
      hush()
      setStarted(true)
      startedRef.current = true
      setEnded(false)
      setIdx(i)
      setVisited((v) => Math.max(v, i))
      const stop = STOPS[i]
      let travelled = false
      let talked = false
      const next = () => {
        if (!(travelled && talked) || !playingRef.current) return
        if (i >= STOPS.length - 1) {
          setEnded(true)
          setPlaying(false)
          playingRef.current = false
          return
        }
        timer.current = window.setTimeout(() => goRef.current(i + 1), 1100)
      }
      travel(i, () => {
        travelled = true
        idxRef.current = i
        next()
      })
      idxRef.current = i
      say(stop.text[lang], () => {
        talked = true
        next()
      })
    },
    [hush, travel, say, lang],
  )

  useEffect(() => {
    goRef.current = goTo
  }, [goTo])

  const start = () => {
    setPlaying(true)
    playingRef.current = true
    goTo(0)
  }
  const pick = (i: number) => goTo(i)
  const toggle = () => {
    if (playing) {
      setPlaying(false)
      playingRef.current = false
      hush()
    } else {
      setPlaying(true)
      playingRef.current = true
      goTo(ended ? 0 : idx)
    }
  }

  // Cambio de idioma o de voz: se repite la parada actual (si se estaba contando).
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (playingRef.current) goRef.current(idxRef.current)
    else hush()
  }, [lang, voice, hush])

  useEffect(() => {
    if (hasVoice) window.speechSynthesis.getVoices()
    return () => {
      cancelAnimationFrame(anim.current)
      window.clearTimeout(timer.current)
      if (hasVoice) window.speechSynthesis.cancel()
    }
  }, [hasVoice])

  const stop = STOPS[idx]
  const caption = ended ? ui.end : stop.text[lang]

  return (
    <section id="top" className="stage">
      <div className="stage-map">
        <svg ref={svgRef} className="chart" viewBox={`${FULL.x} ${FULL.y} ${FULL.w} ${FULL.h}`} preserveAspectRatio="xMidYMid slice" aria-label="Galicia">
          <Chart visited={started ? visited : -1} current={started ? idx : -1} onPick={pick} lang={lang} />
          <g ref={pulpRef} className="m-pulpillo" aria-hidden="true">
            <Pulpillo speaking={speaking} size={128} />
          </g>
        </svg>
        <div className="compass" aria-hidden="true">
          <svg viewBox="0 0 80 80"><g fill="none" stroke="currentColor"><circle cx="40" cy="40" r="30" /><circle cx="40" cy="40" r="22" strokeDasharray="2 3" /></g><path d="M40 6 L45 40 L40 74 L35 40Z" fill="currentColor" opacity=".9" /><path d="M6 40 L40 35 L74 40 L40 45Z" fill="currentColor" opacity=".45" /><text x="40" y="4" textAnchor="middle">N</text></svg>
        </div>
        <p className="map-hint">⚓ {ui.mapHint}</p>
      </div>

      <div className="stage-card">
        <div className="pc-head">
          <p className="pc-stop">
            {ui.stop} {idx + 1} {ui.of} {STOPS.length}
            <span className="legs" aria-hidden="true">
              {STOPS.map((s, i) => <i key={s.place} className={i === idx ? 'on' : i <= visited && started ? 'seen' : ''} />)}
            </span>
          </p>
          <p className="pc-place">{stop.place}</p>
          <h2 className="pc-title">{stop.title[lang]}</h2>
        </div>
        <div className="pc-voice">
          <button className="listen" onClick={() => goTo(idx)} aria-label={ui.listen} title={ui.listen}>
            <Pulpillo speaking={speaking} size={46} />
          </button>
          <p className="pc-caption" aria-live="polite">{caption}</p>
        </div>
        {!hasVoice && started && <p className="pc-note">{ui.noVoice}</p>}
        <div className="pc-body">
          <Postcard stop={stop} lang={lang} t={t} onStart={start} started={started} />
        </div>
        <div className="pc-foot">
          {started && (
            <div className="tour-controls">
              <button className="tbtn" onClick={() => goTo(Math.max(idx - 1, 0))} disabled={idx === 0} aria-label={ui.prev}>⏮</button>
              <button className="tbtn main" onClick={toggle} aria-label={playing ? ui.pause : ui.play}>{playing ? '⏸' : '▶'}</button>
              <button className="tbtn" onClick={() => goTo(Math.min(idx + 1, STOPS.length - 1))} disabled={idx === STOPS.length - 1} aria-label={ui.next}>⏭</button>
              {hasVoice && (
                <button className={'tbtn voice' + (voice ? ' on' : '')} onClick={() => setVoice(!voice)} aria-pressed={voice}>
                  {voice ? '🔊' : '🔇'} <span>{voice ? ui.voiceOn : ui.voiceOff}</span>
                </button>
              )}
            </div>
          )}
          <a className="pc-more" href={`#${stop.section}`}>{ui.more} ↓</a>
        </div>
      </div>
    </section>
  )
}
