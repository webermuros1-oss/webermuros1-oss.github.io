import { useEffect, useRef } from 'react'

/**
 * El puente de noche: una carta náutica electrónica (isobatas que se mueven,
 * sondas, islas) con un radar encima. El barrido gira y pinta los ecos; cada eco
 * es un proyecto, seguido como blanco (círculo, vector y nombre). El ratón lleva
 * la línea de demora y el anillo de distancia, y la posición bajo el cursor sale
 * en el panel de instrumentos. Pinchar un eco baja hasta ese proyecto.
 */

export interface Target {
  id: string
  name: string
  /** Demora en grados (0 = arriba) y distancia (0-1 del radio). */
  brg: number
  rng: number
  /** Rumbo del vector y su largo. */
  cog: number
  vec: number
}

interface Props {
  targets: Target[]
  onReadout: (r: { brg: string; rng: string; lat: string; lon: string } | null) => void
  onSelect: (id: string) => void
}

const RANGE_NM = 6
const ORIGIN = { lat: 43.37, lon: -8.4 }
const C = {
  sea: '#06101d',
  iso: ['#0e2440', '#143154', '#1b4069', '#255383'],
  land: '#3a2e1f',
  landEdge: '#7a5f3a',
  ring: 'rgba(94, 232, 255, 0.22)',
  ringStrong: 'rgba(94, 232, 255, 0.45)',
  echo: '#7cf7c8',
  target: '#5ee8ff',
  own: '#ff8a3d',
  text: 'rgba(180, 220, 255, 0.75)',
}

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

function fmtLat(v: number): string {
  const d = Math.floor(Math.abs(v))
  const m = (Math.abs(v) - d) * 60
  return `${String(d).padStart(2, '0')}°${m.toFixed(2).padStart(5, '0')}′${v >= 0 ? 'N' : 'S'}`
}

function fmtLon(v: number): string {
  const d = Math.floor(Math.abs(v))
  const m = (Math.abs(v) - d) * 60
  return `${String(d).padStart(3, '0')}°${m.toFixed(2).padStart(5, '0')}′${v >= 0 ? 'E' : 'W'}`
}

export default function Radar({ targets, onReadout, onSelect }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0
    let h = 0
    let cx = 0
    let cy = 0
    let R = 0
    let raf = 0
    let last = 0
    let visible = true
    const start = performance.now()
    const mouse = { x: -1, y: -1, in: false }
    // Momento en que el barrido pintó cada eco por última vez.
    const painted = new Map<string, number>()
    let prevSweep = 0
    // Ecos de mar (clutter) alrededor del barco.
    const clutter = Array.from({ length: 140 }, (_, i) => ({ a: hash(i, 1) * Math.PI * 2, r: Math.pow(hash(i, 2), 1.8) * 0.22, s: hash(i, 3) }))

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const rect = canvas.getBoundingClientRect()
      w = rect.width
      h = rect.height
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const narrow = w < 860
      cx = narrow ? w * 0.5 : w * 0.7
      R = narrow ? Math.min(w * 0.42, 190) : Math.min(w * 0.25, h * 0.39)
      // En el móvil el radar va debajo del texto, justo encima de los instrumentos.
      const strip = canvas.parentElement?.querySelector('.instruments')?.getBoundingClientRect().height ?? 110
      cy = narrow ? h - strip - R - 46 : h * 0.54
    }

    const targetPos = (tg: Target) => {
      const a = ((tg.brg - 90) * Math.PI) / 180
      return { x: cx + Math.cos(a) * tg.rng * R, y: cy + Math.sin(a) * tg.rng * R }
    }

    // ------------------------------------------------------------ Carta
    const STEP = 16
    const landCanvas = document.createElement('canvas')
    const landCtx = landCanvas.getContext('2d') as CanvasRenderingContext2D
    let landImg = landCtx.createImageData(1, 1)
    const field = (x: number, y: number, t: number) =>
      noise(x * 0.0042 + 3.1, y * 0.0042 + t * 0.012) * 0.72 + noise(x * 0.012 - t * 0.02, y * 0.012 + 7.7) * 0.28

    const drawChart = (t: number) => {
      ctx.fillStyle = C.sea
      ctx.fillRect(0, 0, w, h)
      const gx = Math.ceil(w / STEP) + 1
      const gy = Math.ceil(h / STEP) + 1
      const v: number[] = new Array(gx * gy)
      for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) v[j * gx + i] = field(i * STEP, j * STEP, t)
      // Tierra: un píxel por celda, con transparencia según la altura, ampliado con suavizado.
      const LAND = 0.72
      if (landCanvas.width !== gx || landCanvas.height !== gy) {
        landCanvas.width = gx
        landCanvas.height = gy
        landImg = landCtx.createImageData(gx, gy)
      }
      const px = landImg.data
      for (let k = 0; k < gx * gy; k++) {
        const a = Math.min(Math.max((v[k] - LAND + 0.012) / 0.024, 0), 1)
        px[k * 4] = 44
        px[k * 4 + 1] = 35
        px[k * 4 + 2] = 24
        px[k * 4 + 3] = a * 255
      }
      landCtx.putImageData(landImg, 0, 0)
      ctx.imageSmoothingEnabled = true
      ctx.drawImage(landCanvas, 0, 0, gx, gy, 0, 0, gx * STEP, gy * STEP)
      // Isobatas (marching squares) y la línea de costa.
      const levels = [0.4, 0.5, 0.58, 0.64, LAND]
      ctx.lineWidth = 1
      levels.forEach((lv, li) => {
        ctx.strokeStyle = li === levels.length - 1 ? C.landEdge : C.iso[Math.min(li, C.iso.length - 1)]
        ctx.beginPath()
        for (let j = 0; j < gy - 1; j++) {
          for (let i = 0; i < gx - 1; i++) {
            const a = v[j * gx + i]
            const b = v[j * gx + i + 1]
            const c = v[(j + 1) * gx + i + 1]
            const d = v[(j + 1) * gx + i]
            const code = (a > lv ? 8 : 0) | (b > lv ? 4 : 0) | (c > lv ? 2 : 0) | (d > lv ? 1 : 0)
            if (code === 0 || code === 15) continue
            const x0 = i * STEP
            const y0 = j * STEP
            const top = [x0 + STEP * ((lv - a) / (b - a)), y0]
            const right = [x0 + STEP, y0 + STEP * ((lv - b) / (c - b))]
            const bottom = [x0 + STEP * ((lv - d) / (c - d)), y0 + STEP]
            const left = [x0, y0 + STEP * ((lv - a) / (d - a))]
            const seg = (p: number[], q: number[]) => {
              ctx.moveTo(p[0], p[1])
              ctx.lineTo(q[0], q[1])
            }
            switch (code) {
              case 1: case 14: seg(left, bottom); break
              case 2: case 13: seg(bottom, right); break
              case 3: case 12: seg(left, right); break
              case 4: case 11: seg(top, right); break
              case 5: seg(left, top); seg(bottom, right); break
              case 6: case 9: seg(top, bottom); break
              case 7: case 8: seg(left, top); break
              case 10: seg(left, bottom); seg(top, right); break
            }
          }
        }
        ctx.stroke()
      })
      // Sondas: números de profundidad sueltos, en el agua.
      ctx.font = '10px "Cascadia Code", Consolas, monospace'
      ctx.fillStyle = 'rgba(120, 160, 210, 0.35)'
      for (let k = 0; k < 70; k++) {
        const x = hash(k, 21) * w
        const y = hash(k, 22) * h
        const val = field(x, y, t)
        if (val > 0.69) continue
        ctx.fillText(String(Math.round((0.7 - val) * 160)), x, y)
      }
    }

    // ------------------------------------------------------------ Radar
    const drawRadar = (t: number, since: number) => {
      const boot = Math.min(since / 1.6, 1)
      // Fondo del radar: oscurece la carta dentro del círculo.
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, R, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(2, 8, 16, 0.55)'
      ctx.fill()
      ctx.clip()
      // Barrido con estela (degradado cónico).
      const sweep = since > 0.8 ? ((t * 1.45) % (Math.PI * 2)) : -1
      if (sweep >= 0 && 'createConicGradient' in ctx) {
        const g = ctx.createConicGradient(sweep - Math.PI / 2 - 1.1, cx, cy)
        g.addColorStop(0, 'rgba(94, 232, 255, 0)')
        g.addColorStop(0.17, 'rgba(94, 232, 255, 0.16)')
        g.addColorStop(0.175, 'rgba(94, 232, 255, 0)')
        g.addColorStop(1, 'rgba(94, 232, 255, 0)')
        ctx.fillStyle = g
        ctx.fillRect(cx - R, cy - R, R * 2, R * 2)
        ctx.strokeStyle = 'rgba(150, 245, 255, 0.85)'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.lineTo(cx + Math.cos(sweep - Math.PI / 2) * R, cy + Math.sin(sweep - Math.PI / 2) * R)
        ctx.stroke()
      }
      // Clutter de mar cerca del barco.
      for (const p of clutter) {
        const flick = Math.sin(t * 9 + p.s * 40) > 0.2 ? 1 : 0
        if (!flick) continue
        const x = cx + Math.cos(p.a + t * 0.05) * p.r * R
        const y = cy + Math.sin(p.a + t * 0.05) * p.r * R
        ctx.fillStyle = `rgba(124, 247, 200, ${0.15 + p.s * 0.35})`
        ctx.fillRect(x, y, 2, 2)
      }
      ctx.restore()

      // Anillos de distancia (se dibujan al encender).
      ctx.lineWidth = 1
      for (let k = 1; k <= 4; k++) {
        ctx.strokeStyle = k === 4 ? C.ringStrong : C.ring
        ctx.beginPath()
        ctx.arc(cx, cy, (R * k) / 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * boot)
        ctx.stroke()
      }
      // Escala de demoras en el borde.
      ctx.font = '10px "Cascadia Code", Consolas, monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      for (let d = 0; d < 360; d += 5) {
        if (d / 360 > boot) break
        const a = ((d - 90) * Math.PI) / 180
        const long = d % 30 === 0
        const r0 = R - (long ? 9 : 4)
        ctx.strokeStyle = long ? C.ringStrong : C.ring
        ctx.beginPath()
        ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0)
        ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R)
        ctx.stroke()
        if (long) {
          ctx.fillStyle = C.text
          ctx.fillText(String(d).padStart(3, '0'), cx + Math.cos(a) * (R + 16), cy + Math.sin(a) * (R + 16))
        }
      }
      // Línea de proa.
      ctx.strokeStyle = 'rgba(255, 138, 61, 0.55)'
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(cx, cy - R)
      ctx.stroke()

      // Ecos y blancos.
      if (sweep >= 0) {
        for (const tg of targets) {
          const ta = (tg.brg * Math.PI) / 180
          const crossed = prevSweep <= sweep ? ta > prevSweep && ta <= sweep : ta > prevSweep || ta <= sweep
          if (crossed) painted.set(tg.id, t)
        }
        prevSweep = sweep
      }
      ctx.textAlign = 'left'
      for (const tg of targets) {
        const pt = targetPos(tg)
        const age = painted.has(tg.id) ? t - (painted.get(tg.id) as number) : 99
        const glow = Math.exp(-age / 2.6)
        const hover = mouse.in && Math.hypot(mouse.x - pt.x, mouse.y - pt.y) < 18
        const a = Math.max(glow, hover ? 1 : 0)
        // Eco: un borrón de puntos.
        for (let k = 0; k < 9; k++) {
          const ox = (hash(k, tg.brg) - 0.5) * 9
          const oy = (hash(tg.brg, k) - 0.5) * 6
          ctx.fillStyle = `rgba(124, 247, 200, ${0.15 + a * 0.85})`
          ctx.fillRect(pt.x + ox, pt.y + oy, 2.4, 2.4)
        }
        // Blanco seguido: círculo, vector y nombre (siempre algo visible).
        const la = 0.35 + a * 0.65
        ctx.strokeStyle = `rgba(94, 232, 255, ${la})`
        ctx.lineWidth = hover ? 1.6 : 1
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, hover ? 12 : 9, 0, Math.PI * 2)
        ctx.stroke()
        const va = ((tg.cog - 90) * Math.PI) / 180
        ctx.setLineDash([3, 3])
        ctx.beginPath()
        ctx.moveTo(pt.x + Math.cos(va) * 9, pt.y + Math.sin(va) * 9)
        ctx.lineTo(pt.x + Math.cos(va) * (9 + tg.vec * R * 0.25), pt.y + Math.sin(va) * (9 + tg.vec * R * 0.25))
        ctx.stroke()
        ctx.setLineDash([])
        ctx.font = `${hover ? 600 : 500} 11px "Cascadia Code", Consolas, monospace`
        ctx.fillStyle = `rgba(200, 245, 255, ${la})`
        ctx.fillText(tg.name.toUpperCase(), pt.x + 15, pt.y - 9)
        if (hover) {
          ctx.fillStyle = 'rgba(255, 138, 61, 0.95)'
          ctx.fillText('↳ CLICK', pt.x + 15, pt.y + 6)
        }
      }

      // Barco propio.
      ctx.save()
      ctx.translate(cx, cy)
      ctx.fillStyle = C.own
      ctx.beginPath()
      ctx.moveTo(0, -11)
      ctx.quadraticCurveTo(6, -4, 5, 9)
      ctx.lineTo(-5, 9)
      ctx.quadraticCurveTo(-6, -4, 0, -11)
      ctx.fill()
      ctx.restore()
    }

    // ------------------------------------------------------------ Cursor (EBL/VRM)
    const drawCursor = () => {
      if (!mouse.in) return
      const dx = mouse.x - cx
      const dy = mouse.y - cy
      const dist = Math.hypot(dx, dy)
      ctx.strokeStyle = 'rgba(255, 138, 61, 0.7)'
      ctx.lineWidth = 1
      ctx.setLineDash([6, 5])
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(mouse.x, mouse.y)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(cx, cy, dist, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.beginPath()
      ctx.moveTo(mouse.x - 10, mouse.y)
      ctx.lineTo(mouse.x + 10, mouse.y)
      ctx.moveTo(mouse.x, mouse.y - 10)
      ctx.lineTo(mouse.x, mouse.y + 10)
      ctx.stroke()
      let brg = (Math.atan2(dy, dx) * 180) / Math.PI + 90
      if (brg < 0) brg += 360
      const nm = (dist / R) * RANGE_NM
      ctx.font = '11px "Cascadia Code", Consolas, monospace'
      ctx.textAlign = 'left'
      ctx.fillStyle = 'rgba(255, 170, 110, 0.95)'
      ctx.fillText(`${brg.toFixed(1).padStart(5, '0')}°  ${nm.toFixed(2)} NM`, mouse.x + 14, mouse.y + 16)
    }

    const readout = () => {
      if (!mouse.in) {
        onReadout(null)
        return
      }
      const dx = mouse.x - cx
      const dy = mouse.y - cy
      let brg = (Math.atan2(dy, dx) * 180) / Math.PI + 90
      if (brg < 0) brg += 360
      const nm = (Math.hypot(dx, dy) / R) * RANGE_NM
      const lat = ORIGIN.lat - (dy / R) * (RANGE_NM / 60)
      const lon = ORIGIN.lon + (dx / R) * (RANGE_NM / 60 / Math.cos((ORIGIN.lat * Math.PI) / 180))
      onReadout({ brg: `${brg.toFixed(1).padStart(5, '0')}°`, rng: `${nm.toFixed(2)} NM`, lat: fmtLat(lat), lon: fmtLon(lon) })
    }

    // «Sin animaciones»: la escena se queda quieta (ya encendida), pero sigue el ratón.
    let frozen = -1
    const frame = (now: number) => {
      const calm = document.documentElement.classList.contains('calm')
      if (calm && frozen < 0) frozen = Math.max((now - start) / 1000, 6)
      if (!calm) frozen = -1
      const t = calm ? frozen : (now - start) / 1000
      drawChart(t)
      drawRadar(t, t)
      drawCursor()
    }

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (!visible || now - last < 33) return
      last = now
      frame(now)
    }

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      mouse.x = e.clientX - rect.left
      mouse.y = e.clientY - rect.top
      mouse.in = mouse.x >= 0 && mouse.y >= 0 && mouse.x <= rect.width && mouse.y <= rect.height
      readout()
      const over = targets.some((tg) => {
        const p = targetPos(tg)
        return Math.hypot(mouse.x - p.x, mouse.y - p.y) < 18
      })
      canvas.style.cursor = over ? 'pointer' : 'crosshair'
      if (reduce) frame(performance.now())
    }
    const onLeave = () => {
      mouse.in = false
      readout()
    }
    const onClick = () => {
      for (const tg of targets) {
        const p = targetPos(tg)
        if (Math.hypot(mouse.x - p.x, mouse.y - p.y) < 18) {
          onSelect(tg.id)
          return
        }
      }
    }

    resize()
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
    io.observe(canvas)
    window.addEventListener('resize', resize)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerleave', onLeave)
    canvas.addEventListener('click', onClick)
    if (reduce) {
      // Sin animación: la escena ya encendida, con todos los ecos pintados.
      for (const tg of targets) painted.set(tg.id, 1000)
      frame(start + 1000 * 1000)
    } else {
      raf = requestAnimationFrame(loop)
    }
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener('resize', resize)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('click', onClick)
    }
  }, [targets, onReadout, onSelect])

  return <canvas ref={ref} className="radar" aria-hidden="true" />
}
