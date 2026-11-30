import { useEffect, useState } from 'react'
import Access from './Access'
import { profile, type Lang } from './data'
import { initialLang, strings, type Strings } from './i18n'
import { IconGlobe, IconText } from './Icons'
import Journey from './Journey'
import { TextPage } from './Sections'
import { TOUR_UI } from './tourData'

/**
 * Dos formas de ver la web:
 *  - viaje (por defecto): Galicia en 3D con Pulpillo.
 *  - texto: todo el contenido como página normal, para lectores de pantalla,
 *    móviles sin 3D o quien prefiera leer. Se elige arriba y se recuerda.
 */

type Mode = 'viaje' | 'texto'

function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

function initialMode(): Mode {
  if (location.hash === '#texto') return 'texto'
  if (!hasWebGL()) return 'texto'
  return localStorage.getItem('mode') === 'texto' ? 'texto' : 'viaje'
}

const YEAR = new Date().getFullYear()

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang)
  const [mode, setMode] = useState<Mode>(initialMode)
  const t = strings[lang]

  useEffect(() => {
    document.documentElement.lang = lang
    localStorage.setItem('lang', lang)
  }, [lang])

  useEffect(() => {
    localStorage.setItem('mode', mode)
    document.documentElement.classList.toggle('mode-trip', mode === 'viaje')
    if (mode === 'texto') {
      window.scrollTo(0, 0)
      // La versión texto es para leer: se calla cualquier voz del viaje que siguiera en cola
      // (Chrome a veces suelta el siguiente trozo justo después de cancelar).
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel()
        const again = window.setTimeout(() => window.speechSynthesis.cancel(), 150)
        return () => window.clearTimeout(again)
      }
    }
  }, [mode])

  return (
    <>
      <Header t={t} lang={lang} mode={mode} onLang={() => setLang(lang === 'es' ? 'en' : 'es')} onMode={setMode} />
      {mode === 'viaje' ? (
        <Journey lang={lang} t={t} onTextMode={() => setMode('texto')} />
      ) : (
        <>
          <TextPage lang={lang} t={t} />
          <footer className="footer">
            <span>© {YEAR} {profile.name}</span>
            <span>{t.footer}</span>
          </footer>
        </>
      )}
    </>
  )
}

function Header({ t, lang, mode, onLang, onMode }: { t: Strings; lang: Lang; mode: Mode; onLang: () => void; onMode: (m: Mode) => void }) {
  const ui = TOUR_UI[lang]
  return (
    <header className="header">
      <a href="#" className="brand" aria-label={profile.name} onClick={(e) => { e.preventDefault(); onMode('viaje') }}>
        <span className="brand-name">Heber Paris</span>
        <span className="brand-role">{t.role}</span>
      </a>
      <div className="header-right">
        <div className="mode-switch" role="group" aria-label={ui.textMode}>
          <button className={mode === 'viaje' ? 'on' : ''} aria-pressed={mode === 'viaje'} aria-label={ui.tripMode} onClick={() => onMode('viaje')}><IconGlobe /> <span>{ui.tripMode}</span></button>
          <button className={mode === 'texto' ? 'on' : ''} aria-pressed={mode === 'texto'} aria-label={ui.textMode} onClick={() => onMode('texto')}><IconText /> <span>{ui.textMode}</span></button>
        </div>
        <a className="header-contact" href={`mailto:${profile.email}`}>{t.navContact}</a>
        <Access lang={lang} />
        <button className="lang" onClick={onLang} aria-label={t.switchLangLabel}>{t.switchLang}</button>
      </div>
    </header>
  )
}
