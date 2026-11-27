import { useEffect, useRef } from 'react'

/**
 * Mar dibujado con caracteres, a pantalla completa y detrás de todo.
 *
 * Arriba de la página: cielo con estrellas y luna, el faro barriendo con su
 * haz y un mercante que cruza el horizonte sobre un mar en perspectiva. Al bajar,
 * la línea del agua sube desde abajo hasta cubrir la pantalla: la cámara se
 * hunde y aparecen los rayos de luz, las partículas, las burbujas y algún pez,
 * cada vez más oscuro. Un profundímetro marca los metros.
 * Con «reducir movimiento» la escena no se anima (solo cambia al hacer scroll).
 */

const SHIP = [
  '                    |',
  '                 ___|___',
  '    ____________|_[]_[]_|',
  '   |[##][##][##][##][##]|___',
  '    \\ o   o   o   o   o    /',
]
const FISH_R = '><(((º>'
const FISH_L = '<º)))><'

// Brillo de 0 (casi negro) a 7 (casi blanco), en azules.
const LEVELS = ['#0f1d31', '#152841', '#1d3654', '#27486d', '#355f8d', '#4c7cae', '#79a5d4', '#bcd6f1']
const SEA = ' .,-~=≈'

function hash(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}

function noise(x: number, y: number): number {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi
  const u = xf * xf * (3 - 2 * xf)
  const v = yf * yf * (3 - 2 * yf)
  const a = hash(xi, yi)
  const b = hash(xi + 1, yi)
  const c = hash(xi, yi + 1)
  const d = hash(xi + 1, yi + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

export default function Ocean() {
  const ref = useRef<HTMLCanvasElement>(null)
  const gauge = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    let last = 0
    let cw = 9
    let ch = 16
    let cols = 0
    let rows = 0

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = window.innerWidth
      const h = window.innerHeight
      const small = w < 700
      cw = small ? 7.5 : 9
      ch = small ? 13 : 16
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      canvas.style.width = w + 'px'
      canvas.style.height = h + 'px'
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.font = `${small ? 11 : 13}px "Cascadia Code", "JetBrains Mono", Consolas, monospace`
      ctx.textBaseline = 'top'
      cols = Math.ceil(w / cw)
      rows = Math.ceil(h / ch)
    }

    const draw = (now: number) => {
      const t = now / 1000
      const h = window.innerHeight
      const scroll = window.scrollY
      // Horizonte (en filas): baja un poco más despacio que la página (paralaje).
      const horizon = (h * 0.6 - scroll * 0.25) / ch
      // Línea del agua de la cámara: empieza por debajo de la pantalla y sube al bajar.
      const waterline = (h * 1.08 - scroll * 0.8) / ch
      // Metros bajo el agua y oscuridad (0-1).
      const meters = Math.max(0, (scroll - h * 1.35) / 38)
      const dark = Math.min(meters / 70, 1)
      if (gauge.current) {
        gauge.current.style.opacity = meters > 0.5 ? '1' : '0'
        gauge.current.textContent = `PROF. ${meters.toFixed(1).padStart(5, ' ')} m`
      }
      ctx.clearRect(0, 0, window.innerWidth, h)

      const moonX = cols * 0.7
      const moonY = Math.max(3, horizon - rows * 0.42)
      const lighthouseX = Math.floor(cols * 0.88)
      const beam = -Math.PI / 2 + Math.sin(t * 0.3) * 1.1
      const shipW = SHIP[3].length
      const shipX = ((t * 1.4 + cols * 0.5) % (cols + shipW + 30)) - shipW - 10

      let current = -1
      const put = (c: string, level: number, x: number, y: number) => {
        if (level !== current) {
          current = level
          ctx.fillStyle = LEVELS[Math.max(0, Math.min(level, LEVELS.length - 1))]
        }
        ctx.fillText(c, x * cw, y * ch)
      }

      for (let y = 0; y < rows; y++) {
        const wl = waterline + Math.sin(t * 1.1) * 0.25
        for (let x = 0; x < cols; x++) {
          const edge = wl + Math.sin(x * 0.12 + t * 1.6) * 0.5 + Math.sin(x * 0.05 - t) * 0.4
          if (y >= edge) {
            // ---------------------------------------------- Bajo el agua
            const below = y - edge
            if (below < 1) {
              put('≈', 7, x, y)
              continue
            }
            const light = Math.max(0, 1 - below / 30) * (1 - dark * 0.8)
            // Cáusticas justo debajo de la superficie.
            const cn = noise(x * 0.25 + t * 0.6, below * 0.35 - t * 0.4)
            if (below < 6 && cn > 0.62) {
              put(cn > 0.75 ? '~' : '-', 3 + Math.floor(light * 3), x, y)
              continue
            }
            // Rayos de luz inclinados.
            const shaft = Math.max(0, Math.sin(x * 0.085 + below * 0.045 + t * 0.2 + Math.sin(t * 0.13) * 0.8)) ** 8 * (0.45 + light)
            if (shaft > 0.22) {
              put(shaft > 0.55 ? ':' : '.', Math.max(1, Math.round(2 + shaft * 5 - dark * 3)), x, y)
              continue
            }
            // Partículas en suspensión.
            const pn = noise(x * 0.08 + t * 0.04, y * 0.1 + scroll * 0.004 - t * 0.06)
            if (pn > 0.7) {
              put(hash(x, y) > 0.5 ? '·' : '.', pn > 0.8 ? 2 : 1, x, y)
            }
            continue
          }
          if (y >= horizon) {
            // ---------------------------------------------- Mar en perspectiva
            const r = y - horizon + 0.6
            const z = 14 / r
            const wx = (x - cols / 2) * z * 0.045
            const wave = Math.sin(wx * 1.7 + z * 1.1 - t * 1.3) * 0.5 + Math.sin(wx * 0.8 - z * 2.3 + t * 0.9) * 0.35 + (noise(wx * 2 + t * 0.3, z * 1.5 - t * 0.5) - 0.5) * 0.9
            let b = 0.45 + wave * 0.5
            // Reflejo de la luna: una franja que tiembla bajo ella.
            const refl = Math.max(0, 1 - Math.abs(x - moonX + Math.sin(y * 1.7 + t * 3) * (1.5 + r * 0.25)) / (2 + r * 0.35))
            b += refl * 0.8 * Math.max(0, wave + 0.6)
            // Lejos, más tenue; cerca, más contraste.
            const near = Math.min(r / 14, 1)
            const level = Math.round(b * (2.2 + near * 3.2))
            const ci = Math.max(0, Math.min(SEA.length - 1, Math.round(b * (SEA.length - 1))))
            if (SEA[ci] !== ' ') put(SEA[ci], Math.max(1, level), x, y)
            continue
          }
          // ------------------------------------------------ Cielo
          const hgt = horizon - y
          // Luna.
          const dxm = (x - moonX) * (cw / ch)
          const dym = y - moonY
          const dm = Math.sqrt(dxm * dxm + dym * dym)
          if (dm < 2.2) {
            put(dm < 1.4 ? '@' : 'O', 7, x, y)
            continue
          }
          if (dm < 4.5 && hash(x, y + 9) > 0.55) {
            put('.', 3, x, y)
            continue
          }
          // Haz del faro.
          const ang = Math.atan2(-hgt * (ch / cw), x - lighthouseX)
          const diff = Math.abs(((ang - beam + Math.PI * 3) % (Math.PI * 2)) - Math.PI)
          const dist = Math.hypot((x - lighthouseX) * cw, hgt * ch) / cw
          if (diff < 0.05 + dist * 0.0004 && dist > 3 && dist < 110) {
            const g = (1 - diff / 0.07) * (1 - dist / 110)
            if (g > 0.08 && hash(x, y) < 0.75) {
              put(g > 0.45 ? '=' : '-', 2 + Math.round(g * 4), x, y)
              continue
            }
          }
          // Estrellas.
          const s = hash(x, y)
          if (s > 0.986) {
            const tw = Math.sin(t * 1.5 + s * 80) * 0.5 + 0.5
            put(s > 0.996 ? '+' : '.', 2 + Math.round(tw * 3), x, y)
          }
        }
      }

      const surfaceVisible = horizon < waterline
      if (surfaceVisible) {
        // Mercante sobre el horizonte, tapando lo que hay detrás.
        const top = horizon - SHIP.length + 1.3 + Math.sin(t * 1.2) * 0.15
        ctx.fillStyle = '#070b13'
        ctx.fillRect((shipX + 3) * cw, (top + 1) * ch, (shipW - 3) * cw, (SHIP.length - 1.3) * ch)
        current = -1
        SHIP.forEach((line, i) => {
          for (let k = 0; k < line.length; k++) {
            const c = line[k]
            if (c !== ' ' && top + i < waterline - 0.5) put(c, c === 'o' ? 7 : 6, shipX + k, top + i)
          }
        })
        // Faro sobre su roca.
        const lt = horizon - 6
        const tower = ['  ▲  ', ' [*] ', ' |▓| ', ' |▓| ', ' |▓| ', '/▓▓▓\\']
        tower.forEach((line, i) => {
          for (let k = 0; k < line.length; k++) {
            const c = line[k]
            if (c === ' ' || lt + i >= waterline - 0.5) continue
            if (c === '*') {
              ctx.fillStyle = '#f4c46a'
              current = -1
              ctx.fillText('*', (lighthouseX - 2 + k) * cw, (lt + i) * ch)
            } else {
              put(c, 6, lighthouseX - 2 + k, lt + i)
            }
          }
        })
      }

      // Peces bajo el agua: unos pocos que cruzan a distintas alturas.
      for (let f = 0; f < 4; f++) {
        const seed = hash(f, 3)
        const dir = seed > 0.5 ? 1 : -1
        const speed = 3 + seed * 5
        const span = cols + 20
        const fx = dir > 0 ? ((t * speed + seed * 200) % span) - 10 : span - ((t * speed + seed * 200) % span) - 10
        const fy = waterline + 8 + f * (rows * 0.22) + Math.sin(t * 0.8 + f) * 1.2
        if (fy > waterline + 4 && fy < rows) {
          const art = dir > 0 ? FISH_R : FISH_L
          for (let k = 0; k < art.length; k++) put(art[k], Math.max(3, 6 - Math.round(dark * 3)), fx + k, Math.round(fy))
        }
      }
      // Burbujas que suben.
      for (let b = 0; b < 14; b++) {
        const bx = Math.floor(hash(b, 11) * cols)
        const speed = 2 + hash(b, 12) * 4
        const by = rows + 2 - ((t * speed + hash(b, 13) * 80) % (rows + 6))
        if (by > waterline + 1.5) put(by % 2 < 1 ? 'o' : '°', 6, bx + Math.round(Math.sin(t * 2 + b) * 0.6), Math.round(by))
      }
    }

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (now - last < 33) return
      last = now
      draw(now)
    }

    resize()
    const onResize = () => {
      resize()
      if (reduce) draw(12000)
    }
    window.addEventListener('resize', onResize)
    if (reduce) {
      draw(12000)
      const onScroll = () => draw(12000)
      window.addEventListener('scroll', onScroll, { passive: true })
      return () => {
        window.removeEventListener('resize', onResize)
        window.removeEventListener('scroll', onScroll)
      }
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return (
    <>
      <canvas ref={ref} className="ocean" aria-hidden="true" />
      <div ref={gauge} className="gauge" aria-hidden="true" />
    </>
  )
}
