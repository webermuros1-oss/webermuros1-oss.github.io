import { useCallback, useEffect, useRef, useState } from 'react'
import { games, integrations, profile, projects, skills, type Lang } from './data'
import type { Strings } from './i18n'
import { IconCompass, IconMail, IconMute, IconNext, IconPause, IconPlay, IconPrev, IconSound, IconText, OctoBadge } from './Icons'
import { Contact, Crew, GamesSection, Integrations, Logbook, ProjectsSection, Roots, Skills } from './Sections'
import { FACTS, QUESTIONS, STOPS, TOUR_UI, spoken, type Stop, type StopKind } from './tourData'
import { World } from './world/World'

/**
 * El viaje: toda la web es Galicia en 3D. Pulpillo nada de parada en parada y
 * cuenta (con voz y subtítulos) lo que hay en cada sitio; al lado, la postal
 * enseña esa parte del trabajo y se puede abrir entera. Se puede girar el mapa,
 * pinchar cualquier sitio, pinchar a Pulpillo o hacerle preguntas.
 */

const VOICE_LANG: Record<Lang, string> = { es: 'es-ES', en: 'en-GB' }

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

/**
 * Trozos para la voz: frase a frase y, si una frase es larga, partida en las
 * comas o los dos puntos. Algunas voces del navegador cortan los textos largos
 * a medias y dejan de hablar.
 */
function chunks(text: string, max = 110): string[] {
  const sentences = text.match(/[^.!?]+[.!?]+|[^.!?]+$/g)?.map((p) => p.trim()).filter(Boolean) ?? [text]
  const out: string[] = []
  for (const s of sentences) {
    if (s.length <= max) {
      out.push(s)
      continue
    }
    let cur = ''
    for (const piece of s.split(/(?<=[,:;])\s+/)) {
      if (cur && (cur + ' ' + piece).length > max) {
        out.push(cur)
        cur = piece
      } else cur = cur ? cur + ' ' + piece : piece
    }
    if (cur) out.push(cur)
  }
  return out
}

// ------------------------------------------------------------ Postal (lo esencial de cada parada)
function Postcard({ kind, lang, t }: { kind: StopKind; lang: Lang; t: Strings }) {
  switch (kind) {
    case 'welcome':
      return (
        <div className="pc-welcome">
          <p className="eyebrow">{profile.name} · {t.role}</p>
          <p className="pc-text">{t.rootsText[0]}</p>
          <dl className="pc-facts">
            {t.rootsFacts.map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        </div>
      )
    case 'projects':
      return (
        <ul className="pc-projects">
          {projects.slice(0, 5).map((p) => (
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
      return <p className="pc-motto">{t.aiMotto}</p>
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
          {skills.map((g) => (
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
            <a className="btn primary" href={`mailto:${profile.email}`}><IconMail /> Email</a>
            <a className="btn" href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
            <a className="btn" href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
          </div>
        </div>
      )
  }
}

/** Todo el detalle de una parada (se abre en un panel grande). */
function Detail({ kind, lang, t }: { kind: StopKind; lang: Lang; t: Strings }) {
  switch (kind) {
    case 'welcome': return <Roots t={t} />
    case 'projects': return <ProjectsSection lang={lang} t={t} />
    case 'experience': return <Logbook t={t} />
    case 'games': return <GamesSection lang={lang} t={t} />
    case 'ai': return <Crew t={t} />
    case 'integrations': return <Integrations lang={lang} t={t} />
    case 'skills': return <Skills lang={lang} t={t} />
    case 'contact': return <Contact t={t} />
  }
}

// ------------------------------------------------------------ Viaje
export default function Journey({ lang, t, onTextMode }: { lang: Lang; t: Strings; onTextMode: () => void }) {
  const ui = TOUR_UI[lang]
  const hasVoice = typeof window !== 'undefined' && 'speechSynthesis' in window
  const canvas = useRef<HTMLCanvasElement>(null)
  const world = useRef<World | null>(null)
  const labels = useRef<(HTMLButtonElement | null)[]>([])
  const [ready, setReady] = useState(false)
  const [started, setStarted] = useState(false)
  const [idx, setIdx] = useState(0)
  const [visited, setVisited] = useState(-1)
  const [playing, setPlaying] = useState(false)
  const [voice, setVoice] = useState(hasVoice)
  const [speaking, setSpeaking] = useState(false)
  const [caption, setCaption] = useState('')
  const [detail, setDetail] = useState(false)
  const [ended, setEnded] = useState(false)
  const [card, setCard] = useState(true)
  const playingRef = useRef(false)
  const timer = useRef<number | undefined>(undefined)
  const token = useRef(0)
  const goRef = useRef<(i: number) => void>(() => {})
  const factRef = useRef(0)
  const talkRef = useRef<() => void>(() => {})

  // ---------------------------------------------- Voz
  const hush = useCallback(() => {
    window.clearTimeout(timer.current)
    if (hasVoice) window.speechSynthesis.cancel()
    setSpeaking(false)
  }, [hasVoice])

  const say = useCallback(
    (text: string, done: () => void = () => {}) => {
      hush()
      setCaption(text)
      const my = ++token.current
      const readMs = Math.max(4500, (text.split(/\s+/).length / 2.5) * 1000)
      if (!(voice && hasVoice)) {
        timer.current = window.setTimeout(() => my === token.current && done(), readMs)
        return
      }
      const parts = chunks(spoken(text, lang))
      const v = pickVoice(lang)
      let begun = false
      parts.forEach((part, k) => {
        const u = new SpeechSynthesisUtterance(part)
        u.lang = VOICE_LANG[lang]
        if (v) u.voice = v
        u.rate = 0.95
        u.pitch = 1.1
        u.onstart = () => {
          begun = true
          if (my === token.current) setSpeaking(true)
        }
        if (k === parts.length - 1) {
          const finish = () => {
            if (my !== token.current) return
            setSpeaking(false)
            done()
          }
          u.onend = finish
          u.onerror = (e) => {
            if (e.error !== 'interrupted' && e.error !== 'canceled') finish()
          }
        }
        window.speechSynthesis.speak(u)
      })
      timer.current = window.setTimeout(() => {
        // Solo si de verdad no ha empezado a hablar (hay voces que no avisan con onstart).
        if (!begun && !window.speechSynthesis.speaking && my === token.current) {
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
      const w = world.current
      if (!w) return
      setStarted(true)
      w.setFraming('tour')
      setEnded(false)
      setDetail(false)
      // En el móvil la postal empieza plegada para que se vea el viaje.
      setCard(window.innerWidth > 900)
      setIdx(i)
      setVisited((v) => Math.max(v, i))
      let travelled = false
      let talked = false
      const next = () => {
        if (!travelled || !talked || !playingRef.current) return
        if (i >= STOPS.length - 1) {
          playingRef.current = false
          setPlaying(false)
          setEnded(true)
          return
        }
        timer.current = window.setTimeout(() => goRef.current(i + 1), 1200)
      }
      w.travelTo(i).then(() => {
        travelled = true
        next()
      })
      say(STOPS[i].text[lang], () => {
        talked = true
        next()
      })
    },
    [say, lang],
  )
  useEffect(() => {
    goRef.current = goTo
  }, [goTo])

  // ---------------------------------------------- Mundo 3D
  useEffect(() => {
    if (!canvas.current) return
    let w: World
    try {
      w = new World(canvas.current, {
        onPick: (i) => goRef.current(i),
        onPulpillo: () => talkRef.current(),
        onArrive: () => {},
        onReady: () => setReady(true),
      })
    } catch {
      onTextMode()
      return
    }
    world.current = w
    w.setLabels(labels.current)
    return () => {
      w.dispose()
      world.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (hasVoice) window.speechSynthesis.getVoices()
    return () => {
      // Al salir del viaje (p. ej. a la versión texto) nada más puede hablar.
      token.current++
      playingRef.current = false
      window.clearTimeout(timer.current)
      if (hasVoice) window.speechSynthesis.cancel()
    }
  }, [hasVoice])

  // Cambio de idioma: si se estaba contando algo, se repite en el otro idioma.
  const firstLang = useRef(true)
  useEffect(() => {
    if (firstLang.current) {
      firstLang.current = false
      return
    }
    if (playingRef.current) goRef.current(idx)
    else hush()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, voice])

  // ---------------------------------------------- Acciones
  const startTour = () => {
    playingRef.current = true
    setPlaying(true)
    goTo(0)
  }
  const explore = () => {
    setStarted(true)
    world.current?.setFraming('tour')
    setIdx(0)
    setCard(false)
    world.current?.overview()
    say(ui.exploreHint)
  }
  const toggle = () => {
    if (playing) {
      playingRef.current = false
      setPlaying(false)
      hush()
    } else {
      playingRef.current = true
      setPlaying(true)
      goTo(ended ? 0 : idx)
    }
  }
  const ask = (q: (typeof QUESTIONS)[number]) => {
    playingRef.current = false
    setPlaying(false)
    if (q.stop >= 0) goTo(q.stop)
    else pulpilloTalk()
  }
  const pulpilloTalk = useCallback(() => {
    const f = FACTS[factRef.current % FACTS.length]
    factRef.current++
    say(f[lang])
  }, [say, lang])
  useEffect(() => {
    talkRef.current = pulpilloTalk
  }, [pulpilloTalk])

  const stop: Stop = STOPS[idx]
  // Si el subtítulo es el de una parada, se enseña en el idioma actual.
  const shown = STOPS.find((s) => s.text.es === caption || s.text.en === caption)?.text[lang] ?? caption

  return (
    <div className={'journey' + (started ? ' started' : '') + (ready ? ' ready' : '')}>
      <canvas ref={canvas} className="world" aria-label={ui.worldLabel} />

      {/* Etiquetas de los sitios, encima del 3D. */}
      <div className="labels">
        {STOPS.map((s, i) => (
          <button
            key={s.place}
            ref={(el) => {
              labels.current[i] = el
            }}
            className={'pin' + (i === idx && started ? ' here' : '') + (i <= visited ? ' seen' : '')}
            onClick={() => {
              playingRef.current = false
              setPlaying(false)
              goTo(i)
            }}
          >
            <b>{i + 1}</b>
            <span>{s.place}</span>
          </button>
        ))}
      </div>

      {!started && (
        <section className="intro" aria-labelledby="intro-title">
          <p className="eyebrow">{profile.name} · {t.role}</p>
          <h1 id="intro-title">
            {t.heroTitle1} {t.heroTitle2a}<em>{t.heroTitle2b}</em>{t.heroTitle2c}
          </h1>
          <p className="intro-lead">{ui.introLead}</p>
          <div className="intro-pulpillo">
            <OctoBadge speaking={false} size={56} />
            <p>{ui.introPulpillo}</p>
          </div>
          <div className="actions">
            <button className="btn primary big" onClick={startTour} disabled={!ready}>{ready ? <><IconPlay /> {ui.start}</> : ui.loading}</button>
            <button className="btn" onClick={explore} disabled={!ready}><IconCompass /> {ui.explore}</button>
            <button className="btn ghost" onClick={onTextMode}><IconText /> {ui.textMode}</button>
          </div>
          <p className="intro-hint">{ui.dragHint}</p>
        </section>
      )}

      {started && (
        <>
          <section className="narrator" aria-label="Pulpillo">
            <button className="avatar" onClick={() => goTo(idx)} aria-label={ui.listen} title={ui.listen}>
              <OctoBadge speaking={speaking} size={54} />
            </button>
            <div className="narr-body">
              <p className="narr-where">
                <span>{ui.stop} {idx + 1} {ui.of} {STOPS.length} · {stop.place}</span>
                <span className="legs" aria-hidden="true">
                  {STOPS.map((s, i) => <i key={s.place} className={i === idx ? 'on' : i <= visited ? 'seen' : ''} />)}
                </span>
              </p>
              <p className="narr-caption" aria-live="polite">{ended ? ui.end : shown}</p>
              <div className="narr-controls">
                <button className="tbtn" onClick={() => goTo(Math.max(idx - 1, 0))} disabled={idx === 0} aria-label={ui.prev}><IconPrev /></button>
                <button className="tbtn main" onClick={toggle} aria-label={playing ? ui.pause : ui.play}>{playing ? <IconPause /> : <IconPlay />}</button>
                <button className="tbtn" onClick={() => goTo(Math.min(idx + 1, STOPS.length - 1))} disabled={idx === STOPS.length - 1} aria-label={ui.next}><IconNext /></button>
                {hasVoice && (
                  <button className={'tbtn voice' + (voice ? ' on' : '')} onClick={() => setVoice(!voice)} aria-pressed={voice}>
                    {voice ? <IconSound /> : <IconMute />} <span>{voice ? ui.voiceOn : ui.voiceOff}</span>
                  </button>
                )}
              </div>
              <div className="asks" role="group" aria-label={ui.askLabel}>
                {QUESTIONS.map((q) => (
                  <button key={q.es} onClick={() => ask(q)}>{q[lang]}</button>
                ))}
              </div>
            </div>
          </section>

          {card && (
            <aside className="postcard" aria-label={stop.title[lang]}>
              <button className="pc-x" onClick={() => setCard(false)} aria-label={ui.close}>×</button>
              <p className="pc-place">{stop.place}</p>
              <h2 className="pc-title">{stop.title[lang]}</h2>
              <div className="pc-body">
                <Postcard kind={stop.kind} lang={lang} t={t} />
              </div>
              <button className="btn primary pc-open" onClick={() => setDetail(true)}>{ui.openAll} ↗</button>
            </aside>
          )}
          {!card && (
            <button className="pc-reopen" onClick={() => setCard(true)}>{stop.title[lang]} ↗</button>
          )}
        </>
      )}

      <p className="credits">Satélite: Sentinel-2 cloudless 2020 · <a href="https://s2maps.eu" target="_blank" rel="noreferrer">EOX</a> (CC BY-NC-SA 4.0, datos Copernicus) · Relieve: AWS Terrain Tiles (Mapzen) · Costa: Natural Earth</p>

      {detail && (
        <div className="detail" role="dialog" aria-modal="true" aria-label={stop.title[lang]} onKeyDown={(e) => e.key === 'Escape' && setDetail(false)}>
          <div className="detail-inner">
            <button className="detail-x" onClick={() => setDetail(false)} autoFocus>← {ui.backToTrip}</button>
            <Detail kind={stop.kind} lang={lang} t={t} />
          </div>
        </div>
      )}
    </div>
  )
}
