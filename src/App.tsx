import { useEffect, useRef, useState } from 'react'
import Access from './Access'
import { profile, type Lang } from './data'
import { initialLang, strings, type Strings } from './i18n'
import { TextPage } from './Sections'

/**
 * Una sola página, sobria, para leer. De fondo, la carta náutica de la ría de
 * Muros (de donde es Heber) en líneas finas, casi invisible, que se desplaza
 * muy despacio al bajar.
 */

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
      <Chart caption={t.chartCaption} />
      <Header t={t} lang={lang} onLang={() => setLang(lang === 'es' ? 'en' : 'es')} />
      <TextPage lang={lang} t={t} />
      <footer className="footer">
        <span>© {YEAR} {profile.name}</span>
        <span>{t.footer}</span>
      </footer>
    </>
  )
}

/** La carta de fondo: se mueve un poco con el scroll (menos que el texto), salvo con «reducir movimiento». */
function Chart({ caption }: { caption: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => el.style.setProperty('--sy', String(window.scrollY)))
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [])
  return (
    <div className="chart" ref={ref} aria-hidden="true">
      <img src={`${import.meta.env.BASE_URL}carta-muros.svg`} alt="" />
      <p className="chart-caption">{caption}</p>
    </div>
  )
}

function Header({ t, lang, onLang }: { t: Strings; lang: Lang; onLang: () => void }) {
  return (
    <header className="header">
      <a href="#top" className="brand" aria-label={profile.name}>
        <span className="brand-name">Heber Paris</span>
        <span className="brand-role">{t.role}</span>
      </a>
      <nav className="nav" aria-label={lang === 'es' ? 'Secciones' : 'Sections'}>
        <a href="#proyectos">{t.navProjects}</a>
        <a href="#integraciones">{t.navStack}</a>
        <a href="#bitacora">{t.navLog}</a>
        <a href="#juegos">{t.navGames}</a>
      </nav>
      <div className="header-right">
        <a className="header-contact" href="#contacto">{t.navContact}</a>
        <Access lang={lang} />
        <button className="lang" onClick={onLang} aria-label={t.switchLangLabel}>{t.switchLang}</button>
      </div>
    </header>
  )
}
