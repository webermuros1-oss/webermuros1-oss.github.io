import { useEffect, useRef, useState } from 'react'
import Access from './Access'
import { profile, projects, type Lang } from './data'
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

  // Las demos en servidores gratuitos tardan en despertar: se les da un toque al abrir el portafolio,
  // y así, cuando alguien pulsa «Demo», casi siempre ya están listas.
  useEffect(() => {
    for (const p of projects) if (p.wake && p.demo) fetch(`${p.demo}/api/salud`, { mode: 'no-cors', cache: 'no-store' }).catch(() => {})
  }, [])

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
      <div className="chart-layer">
        <img src={`${import.meta.env.BASE_URL}carta-muros.svg`} alt="" />
        <Voyage />
      </div>
      <p className="chart-caption">{caption}</p>
    </div>
  )
}

/**
 * Un barco que entra en la ría y atraca en el puerto de Muros, como un blanco en
 * una carta electrónica: casco, vector de rumbo y la derrota punteada. Mismo
 * marco que carta-muros.svg (1600 × 1323); la derrota va por agua (comprobado con
 * el relieve en scripts/carta_muros.py).
 */
const ROUTE = 'M 664 1160 C 672 1130, 682 1105, 690 1080 S 735 910, 760 840 S 800 730, 840 700 S 895 660, 905 620 S 897 578, 889 567'
const VOYAGE_S = 75

function Voyage() {
  const ship = (
    <g transform="scale(1.7)">
      <path className="ship-wake" d="M -8 0 L -26 -3 M -8 0 L -26 3" />
      <path className="ship-vector" d="M 10 0 L 30 0" />
      <path className="ship-hull" d="M 10 0 L 4 -4 L -8 -4 L -8 4 L 4 4 Z" />
    </g>
  )
  return (
    <svg viewBox="0 0 1600 1323" preserveAspectRatio="xMidYMid slice">
      <path className="route" d={ROUTE} />
      <g className="port" transform="translate(889 567)">
        <circle r="6" />
        <circle r="12" opacity=".5" />
        <text x="18" y="-10">MUROS</text>
      </g>
      {/* Quieto con «reducir movimiento» del sistema o con «Sin animaciones» del panel (html.calm). */}
      <g className="ship-still" transform="translate(760 840) rotate(-70)">{ship}</g>
      <g className="ship-moving" opacity="0">
        <animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.05;0.86;0.92;1" dur={`${VOYAGE_S}s`} repeatCount="indefinite" />
        <animateMotion path={ROUTE} dur={`${VOYAGE_S}s`} rotate="auto" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;0.88;1" calcMode="linear" />
        {ship}
      </g>
    </svg>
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
        <a href="#tecnologias">{t.navSkills}</a>
      </nav>
      <div className="header-right">
        <a className="header-contact" href="#contacto">{t.navContact}</a>
        <Access lang={lang} />
        <button className="lang" onClick={onLang} aria-label={t.switchLangLabel}>{t.switchLang}</button>
      </div>
    </header>
  )
}
