import { useEffect, useState } from 'react'
import { games, integrations, more, profile, projects, skills, type Lang, type Project } from './data'
import { initialLang, strings, type Strings } from './i18n'

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang)
  const t = strings[lang]

  useEffect(() => {
    document.documentElement.lang = lang
    localStorage.setItem('lang', lang)
  }, [lang])

  return (
    <>
      <Header t={t} onToggle={() => setLang(lang === 'es' ? 'en' : 'es')} />
      <main>
        <Hero t={t} />
        <section id="proyectos" className="section">
          <SectionHead title={t.projectsTitle} lead={t.projectsLead} />
          <div className="projects">
            {projects.map((p, i) => (
              <ProjectCard key={p.id} p={p} lang={lang} t={t} featured={i < 2 || (i === projects.length - 1 && (projects.length - 2) % 2 === 1)} />
            ))}
          </div>
          <MoreOnGitHub lang={lang} t={t} />
        </section>
        <Integrations lang={lang} t={t} />
        <section id="juegos" className="section">
          <SectionHead title={t.gamesTitle} lead={t.gamesLead} />
          <div className="projects">
            {games.map((p) => (
              <ProjectCard key={p.id} p={p} lang={lang} t={t} featured />
            ))}
          </div>
        </section>
        <Experience t={t} />
        <Skills lang={lang} t={t} />
        <Contact t={t} />
      </main>
      <footer className="footer">
        <span>© {new Date().getFullYear()} {profile.name}</span>
        <span>{t.footer}</span>
      </footer>
    </>
  )
}

function Header({ t, onToggle }: { t: Strings; onToggle: () => void }) {
  return (
    <header className="header">
      <a href="#top" className="brand" aria-label={profile.name}>
        <span className="brand-mark">H</span>
        <span className="brand-name">Heber Paris</span>
      </a>
      <nav className="nav">
        <a href="#proyectos">{t.navProjects}</a>
        <a href="#integraciones">{t.navStack}</a>
        <a href="#juegos">{t.navGames}</a>
        <a href="#experiencia">{t.navExperience}</a>
        <a href="#tecnologias">{t.navSkills}</a>
        <a href="#contacto">{t.navContact}</a>
      </nav>
      <button className="lang" onClick={onToggle}>{t.switchLang}</button>
    </header>
  )
}

function Hero({ t }: { t: Strings }) {
  return (
    <section id="top" className="hero">
      <p className="eyebrow">{t.role}</p>
      <h1>{profile.name}</h1>
      <p className="lead">{t.heroLead}</p>
      <p className="now"><span className="dot" />{t.heroNow}</p>
      <div className="actions">
        <a className="btn primary" href="#proyectos">{t.seeProjects}</a>
        <a className="btn" href="#contacto">{t.contactMe}</a>
        <a className="icon-link" href={profile.github} target="_blank" rel="noreferrer" aria-label="GitHub"><GitHubIcon /></a>
        <a className="icon-link" href={profile.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn"><LinkedInIcon /></a>
      </div>
      <ul className="hero-stack">
        {['Java', 'Spring Boot', 'Node.js', 'React', 'TypeScript', 'Supabase', 'PostgreSQL', 'IA'].map((s) => <li key={s}>{s}</li>)}
      </ul>
    </section>
  )
}

function SectionHead({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {lead && <p>{lead}</p>}
    </div>
  )
}

function ProjectCard({ p, lang, t, featured }: { p: Project; lang: Lang; t: Strings; featured?: boolean }) {
  const [shown, setShown] = useState(0)
  return (
    <article className={'card' + (featured ? ' featured' : '')}>
      <div className="media">
        {p.images.length > 0 ? (
          <>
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
          </>
        ) : (
          <pre className="terminal" aria-hidden="true">
            <span className="term-bar"><i /><i /><i /></span>
            {(p.placeholder ?? []).join('\n')}
          </pre>
        )}
      </div>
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
          {p.privateCode && <span className="private" title={t.privateHint}>🔒 {t.privateCode} · {t.privateHint}</span>}
        </div>
      </div>
    </article>
  )
}

function MoreOnGitHub({ lang, t }: { lang: Lang; t: Strings }) {
  return (
    <div className="more">
      <h3>{t.moreTitle}</h3>
      <ul>
        {more.map((m) => (
          <li key={m.url}>
            <a href={m.url} target="_blank" rel="noreferrer">{m.title}</a>
            <span>{m.text[lang]}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Integrations({ lang, t }: { lang: Lang; t: Strings }) {
  return (
    <section id="integraciones" className="section">
      <SectionHead title={t.stackTitle} lead={t.stackLead} />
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

function Experience({ t }: { t: Strings }) {
  return (
    <section id="experiencia" className="section">
      <SectionHead title={t.experienceTitle} />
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
      </ol>
    </section>
  )
}

function Skills({ lang, t }: { lang: Lang; t: Strings }) {
  return (
    <section id="tecnologias" className="section">
      <SectionHead title={t.skillsTitle} />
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
    <section id="contacto" className="section contact">
      <h2>{t.contactTitle}</h2>
      <p>{t.contactLead}</p>
      <a className="email" href={`mailto:${profile.email}`}>{profile.email}</a>
      <div className="actions center">
        <button className="btn" onClick={copy}>{copied ? `✓ ${t.copied}` : t.copy}</button>
        <a className="btn" href={profile.linkedin} target="_blank" rel="noreferrer"><LinkedInIcon /> LinkedIn</a>
        <a className="btn" href={profile.github} target="_blank" rel="noreferrer"><GitHubIcon /> GitHub</a>
      </div>
    </section>
  )
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true" fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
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
