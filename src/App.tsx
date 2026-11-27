import { useCallback, useEffect, useRef, useState } from 'react'
import { games, integrations, profile, projects, radarTargets, skills, type Lang, type Project } from './data'
import { initialLang, strings, type Strings } from './i18n'
import Access from './Access'
import Flags from './Flags'
import Passage from './Passage'
import Radar from './Radar'
import Tour from './Tour'

const YEAR = new Date().getFullYear()

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang)
  const t = strings[lang]

  useEffect(() => {
    document.documentElement.lang = lang
    localStorage.setItem('lang', lang)
  }, [lang])

  return (
    <>
      <Passage labels={{ plan: t.plan }} />
      <Header t={t} onToggle={() => setLang(lang === 'es' ? 'en' : 'es')} />
      <main>
        <Hero t={t} lang={lang} />
        <Roots t={t} />
        <section id="proyectos" className="section" data-wp={t.projectsLabel}>
          <SectionHead n="02" label={t.projectsLabel} title={t.projectsTitle} lead={t.projectsLead} />
          <div className="projects">
            {projects.map((p, i) => (
              <ProjectCard key={p.id} p={p} lang={lang} t={t} featured={i < 2} wide={i >= 2 && i === projects.length - 1 && (projects.length - 2) % 2 === 1} />
            ))}
          </div>
        </section>
        <Integrations lang={lang} t={t} />
        <Crew t={t} />
        <section id="juegos" className="section" data-wp={t.gamesLabel}>
          <SectionHead n="05" label={t.gamesLabel} title={t.gamesTitle} lead={t.gamesLead} />
          <div className="projects">
            {games.map((p) => (
              <ProjectCard key={p.id} p={p} lang={lang} t={t} featured />
            ))}
          </div>
        </section>
        <Logbook t={t} />
        <Skills lang={lang} t={t} />
        <Contact t={t} />
      </main>
      <footer className="footer">
        <span>© {YEAR} {profile.name}</span>
        <span>{t.footer}</span>
      </footer>
      <Tour lang={lang} />
    </>
  )
}

function Header({ t, onToggle }: { t: Strings; onToggle: () => void }) {
  return (
    <header className="header">
      <a href="#top" className="brand" aria-label={profile.name}>
        <WheelIcon />
        <span className="brand-name">Heber Paris</span>
      </a>
      <nav className="nav">
        <a href="#proyectos">{t.navProjects}</a>
        <a href="#integraciones">{t.navStack}</a>
        <a href="#juegos">{t.navGames}</a>
        <a href="#bitacora">{t.navLog}</a>
        <a href="#contacto">{t.navContact}</a>
      </nav>
      <Access lang={t.switchLang === 'EN' ? 'es' : 'en'} />
      <button className="lang" onClick={onToggle} aria-label={t.switchLangLabel}>{t.switchLang}</button>
    </header>
  )
}

function Hero({ t, lang }: { t: Strings; lang: Lang }) {
  const pos = useRef<HTMLElement>(null)
  const ebl = useRef<HTMLElement>(null)
  const utc = useRef<HTMLElement>(null)
  const [booted, setBooted] = useState(false)

  useEffect(() => {
    const id = setTimeout(() => setBooted(true), 1700)
    const tick = () => {
      if (utc.current) utc.current.textContent = new Date().toISOString().slice(11, 19)
    }
    tick()
    const clock = setInterval(tick, 1000)
    return () => {
      clearTimeout(id)
      clearInterval(clock)
    }
  }, [])

  const onReadout = useCallback((r: { brg: string; rng: string; lat: string; lon: string } | null) => {
    if (pos.current) pos.current.textContent = r ? `${r.lat}  ${r.lon}` : '43°22.20′N  008°24.00′W'
    if (ebl.current) ebl.current.textContent = r ? `${r.brg}  ${r.rng}` : '—'
  }, [])

  const onSelect = useCallback((id: string) => {
    const el = document.getElementById(`p-${id}`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    el?.classList.add('ping')
    setTimeout(() => el?.classList.remove('ping'), 1800)
  }, [])

  return (
    <section id="top" className="bridge">
      <Radar targets={radarTargets} onReadout={onReadout} onSelect={onSelect} />
      <p className={'radar-status' + (booted ? ' on' : '')}>
        <span className="tx" />{booted ? t.radarStatus : t.radarBoot}
      </p>
      <div className="bridge-copy">
        <Flags word={['H', 'E', 'B', 'E', 'R']} lang={lang} />
        <div className="bridge-text">
          <p className="eyebrow">{profile.name} · {t.role}</p>
          <h1>
            {t.heroTitle1}
            <br />
            {t.heroTitle2a}<em>{t.heroTitle2b}</em>{t.heroTitle2c}
          </h1>
          <p className="lead">{t.heroLead}</p>
          <p className="now"><span className="dot" />{t.heroNow}</p>
          <div className="actions">
            <a className="btn primary" href="#proyectos">{t.seeProjects} ↓</a>
            <a className="btn" href="#contacto">{t.contactMe}</a>
            <a className="icon-link" href={profile.github} target="_blank" rel="noreferrer" aria-label="GitHub"><GitHubIcon /></a>
            <a className="icon-link" href={profile.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn"><LinkedInIcon /></a>
          </div>
          <p className="flags-hint">⚑ {t.flagsHint}</p>
        </div>
      </div>
      <dl className="instruments">
        <div><dt>{t.hudHdg}</dt><dd>000.0°</dd></div>
        <div><dt>{t.hudSog}</dt><dd>12.0 kn</dd></div>
        <div><dt>{t.hudUtc}</dt><dd ref={utc}>--:--:--</dd></div>
        <div className="wide"><dt>{t.hudPos}</dt><dd ref={pos}>43°22.20′N  008°24.00′W</dd></div>
        <div><dt>{t.hudEbl}</dt><dd ref={ebl}>—</dd></div>
        <div className="hint"><dd>{t.radarHint}</dd></div>
      </dl>
    </section>
  )
}

function SectionHead({ n, label, title, lead }: { n: string; label: string; title: string; lead?: string }) {
  return (
    <div className="section-head">
      <p className="label"><span>WP {n}</span> {label}</p>
      <h2>{title}</h2>
      {lead && <p className="section-lead">{lead}</p>}
    </div>
  )
}

function Roots({ t }: { t: Strings }) {
  return (
    <section id="raices" className="section roots" data-wp={t.rootsLabel}>
      <SectionHead n="01" label={t.rootsLabel} title={t.rootsTitle} />
      <div className="roots-grid">
        <div className="roots-text">
          {t.rootsText.map((p) => <p key={p}>{p}</p>)}
        </div>
        <dl className="roots-facts">
          {t.rootsFacts.map(([k, v]) => (
            <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
      </div>
    </section>
  )
}

function ProjectCard({ p, lang, t, featured, wide }: { p: Project; lang: Lang; t: Strings; featured?: boolean; wide?: boolean }) {
  const [shown, setShown] = useState(0)
  const hasMedia = p.images.length > 0
  const cls = 'card' + (featured && hasMedia ? ' featured' : '') + (wide || (featured && !hasMedia) ? ' wide' : '') + (hasMedia ? '' : ' text-only')
  return (
    <article className={cls} id={`p-${p.id}`}>
      {hasMedia && (
        <div className="media">
          <img src={`/img/${p.images[shown]}.webp`} alt={`${p.title} — ${t.gallery} ${shown + 1}`} loading="lazy" width={1200} height={750} />
          {p.images.length > 1 && (
            <div className="thumbs">
              {p.images.map((img, i) => (
                <button key={img} className={i === shown ? 'on' : ''} onClick={() => setShown(i)} aria-label={`${t.gallery} ${i + 1}`}>
                  <img src={`/img/${img}.webp`} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      <div className="body">
        <p className="kind">{p.kind[lang]}</p>
        <h3>{p.title}</h3>
        <p className="summary">{p.summary[lang]}</p>
        <ul className="points">
          {p.points.map((pt) => <li key={pt.es}>{pt[lang]}</li>)}
        </ul>
        <ul className="chips">
          {p.stack.map((s) => <li key={s}>{s}</li>)}
        </ul>
        <div className="links">
          {p.demo && <a className="btn primary small" href={p.demo} target="_blank" rel="noreferrer">{t.demo} ↗</a>}
          {p.repo && <a className="btn small" href={p.repo} target="_blank" rel="noreferrer"><GitHubIcon /> {t.code}</a>}
          {p.privateCode && <span className="private">{t.privateCode} · {t.privateHint}</span>}
        </div>
      </div>
    </article>
  )
}

function Integrations({ lang, t }: { lang: Lang; t: Strings }) {
  return (
    <section id="integraciones" className="section" data-wp={t.stackLabel}>
      <SectionHead n="03" label={t.stackLabel} title={t.stackTitle} lead={t.stackLead} />
      <div className="integrations">
        {integrations.map((g) => (
          <div key={g.group.es} className="int-group">
            <h3>{g.group[lang]}</h3>
            <ul>
              {g.items.map((it) => (
                <li key={it.name}>
                  <strong>{it.name}</strong>
                  <span>{it.role[lang]}</span>
                  <em>{it.where}</em>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}

function Crew({ t }: { t: Strings }) {
  return (
    <section id="ia" className="section" data-wp={t.aiLabel}>
      <SectionHead n="04" label={t.aiLabel} title={t.aiTitle} lead={t.aiLead} />
      <div className="crew">
        <div className="crew-col mine">
          <h3>{t.aiMine}</h3>
          <ul className="points">{t.aiMineItems.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
        <div className="crew-col">
          <h3>{t.aiCrew}</h3>
          <ul className="points">{t.aiCrewItems.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      </div>
    </section>
  )
}

function Logbook({ t }: { t: Strings }) {
  return (
    <section id="bitacora" className="section" data-wp={t.logLabel}>
      <SectionHead n="06" label={t.logLabel} title={t.logTitle} />
      <ol className="timeline">
        <li>
          <p className="when">{t.expDate}</p>
          <h3>{t.expRole}</h3>
          <p className="where">{t.expPlace}</p>
          <ul className="points">
            {t.expPoints.map((x) => <li key={x}>{x}</li>)}
          </ul>
        </li>
        <li>
          <h3>{t.eduRole}</h3>
          <p className="where">{t.eduText}</p>
        </li>
        <li className="sea">
          <h3>{t.seaRole}</h3>
          <p className="where">{t.seaText}</p>
        </li>
      </ol>
    </section>
  )
}

function Skills({ lang, t }: { lang: Lang; t: Strings }) {
  return (
    <section id="tecnologias" className="section" data-wp={t.skillsLabel}>
      <SectionHead n="07" label={t.skillsLabel} title={t.skillsTitle} />
      <div className="skills">
        {skills.map((g) => (
          <div key={g.area.es} className="skill-group">
            <h3>{g.area[lang]}</h3>
            <ul className="chips">
              {g.items.map((s) => <li key={s}>{s}</li>)}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}

function Contact({ t }: { t: Strings }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    await navigator.clipboard.writeText(profile.email)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }
  return (
    <section id="contacto" className="section contact" data-wp={t.contactLabel}>
      <p className="label"><span>WP 08</span> {t.contactLabel}</p>
      <h2>{t.contactTitle}</h2>
      <p className="section-lead">{t.contactLead}</p>
      <a className="email" href={`mailto:${profile.email}`}>{profile.email}</a>
      <div className="actions center">
        <button className="btn" onClick={copy}>{copied ? `✓ ${t.copied}` : t.copy}</button>
        <a className="btn" href={profile.linkedin} target="_blank" rel="noreferrer"><LinkedInIcon /> LinkedIn</a>
        <a className="btn" href={profile.github} target="_blank" rel="noreferrer"><GitHubIcon /> GitHub</a>
      </div>
    </section>
  )
}

function WheelIcon() {
  // Rueda de timón.
  const spokes = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4)
  return (
    <svg className="wheel" viewBox="0 0 40 40" width="30" height="30" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <circle cx="20" cy="20" r="11" />
        <circle cx="20" cy="20" r="3.2" />
        {spokes.map((a) => (
          <line key={a} x1={20 + Math.cos(a) * 3.2} y1={20 + Math.sin(a) * 3.2} x2={20 + Math.cos(a) * 17.5} y2={20 + Math.sin(a) * 17.5} />
        ))}
      </g>
    </svg>
  )
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true" fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.540 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.870.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  )
}

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor">
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 110-4.13 2.06 2.06 0 010 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
    </svg>
  )
}
