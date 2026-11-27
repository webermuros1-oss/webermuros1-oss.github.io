import * as THREE from 'three'
import { MAP_H, MAP_W, NEIGHBOURS, PROVINCES, project } from '../galiciaGeo'

/**
 * Relieve de Galicia: la forma de la costa sale de los trazados reales (las
 * provincias se pintan en un lienzo y se difuminan para que la costa baje en
 * pendiente al mar) y la altura del interior es ruido de montaña que crece hacia
 * el este y el sureste (Os Ancares, O Courel, Trevinca). Coordenadas del mundo:
 * x = mapa x - MAP_W/2, z = mapa y - MAP_H/2, y hacia arriba.
 */

export const SEA_LEVEL = 0

/** Islas que no vienen en los datos: Cíes e Illa de Arousa (lon, lat, radio lon, radio lat). */
export const ISLETS: [number, number, number, number][] = [
  [-8.906, 42.232, 0.012, 0.016],
  [-8.904, 42.214, 0.011, 0.012],
  [-8.897, 42.192, 0.012, 0.01],
  [-8.87, 42.56, 0.022, 0.03],
]

export function toWorld(lon: number, lat: number): THREE.Vector3 {
  const [x, y] = project(lon, lat)
  return new THREE.Vector3(x - MAP_W / 2, 0, y - MAP_H / 2)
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

function fbm(x: number, y: number): number {
  let s = 0
  let a = 0.5
  let f = 1
  for (let i = 0; i < 5; i++) {
    s += a * noise(x * f, y * f)
    f *= 2.03
    a *= 0.5
  }
  return s
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1)
  return t * t * (3 - 2 * t)
}

export interface Terrain {
  mesh: THREE.Mesh
  heightAt: (x: number, z: number) => number
  /** Textura con la altura (para que el mar sepa la profundidad). */
  heightTex: THREE.DataTexture
}

export function buildTerrain(quality: number): Terrain {
  // ---------------------------------------------- Máscara de tierra
  const MW = 1024
  const MH = Math.round((MW * MAP_H) / MAP_W)
  const sx = MW / MAP_W
  const sharp = document.createElement('canvas')
  sharp.width = MW
  sharp.height = MH
  const sc = sharp.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D
  const paintLand = (ctx: CanvasRenderingContext2D) => {
    ctx.save()
    ctx.scale(sx, sx)
    ctx.fillStyle = '#fff'
    for (const p of PROVINCES) ctx.fill(new Path2D(p.d))
    for (const [lo, la, rx, ry] of ISLETS) {
      const [x, y] = project(lo, la)
      const [x2, y2] = project(lo + rx, la - ry)
      ctx.beginPath()
      ctx.ellipse(x, y, x2 - x, y2 - y, 0, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }
  sc.fillStyle = '#000'
  sc.fillRect(0, 0, MW, MH)
  paintLand(sc)
  // Tierras vecinas (Asturias, León, Zamora, norte de Portugal), en otro lienzo.
  const nb = document.createElement('canvas')
  nb.width = MW
  nb.height = MH
  const nbc = nb.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D
  nbc.fillStyle = '#000'
  nbc.fillRect(0, 0, MW, MH)
  nbc.save()
  nbc.scale(sx, sx)
  nbc.fillStyle = '#fff'
  nbc.fill(new Path2D(NEIGHBOURS))
  nbc.restore()
  const blurred = document.createElement('canvas')
  blurred.width = MW
  blurred.height = MH
  const bc = blurred.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D
  bc.fillStyle = '#000'
  bc.fillRect(0, 0, MW, MH)
  bc.filter = 'blur(7px)'
  bc.globalCompositeOperation = 'lighten'
  bc.drawImage(sharp, 0, 0)
  bc.drawImage(nb, 0, 0)
  bc.globalCompositeOperation = 'source-over'
  bc.filter = 'none'
  // Cercanía a Galicia (máscara muy difuminada): las tierras vecinas se van
  // hundiendo en el mar según se alejan, como un mapa que se centra en Galicia.
  const near = document.createElement('canvas')
  near.width = MW
  near.height = MH
  const ncx = near.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D
  ncx.fillStyle = '#000'
  ncx.fillRect(0, 0, MW, MH)
  ncx.filter = 'blur(38px)'
  ncx.drawImage(sharp, 0, 0)
  ncx.drawImage(sharp, 0, 0)
  ncx.filter = 'none'
  const nearPx = ncx.getImageData(0, 0, MW, MH).data
  const sharpPx = sc.getImageData(0, 0, MW, MH).data
  const blurPx = bc.getImageData(0, 0, MW, MH).data
  const nbPx = nbc.getImageData(0, 0, MW, MH).data
  const sample = (px: Uint8ClampedArray, x: number, z: number) => {
    const u = (x + MAP_W / 2) * sx
    const v = (z + MAP_H / 2) * sx
    if (u < 0 || v < 0 || u >= MW - 1 || v >= MH - 1) return 0
    const i = (Math.floor(v) * MW + Math.floor(u)) * 4
    return px[i] / 255
  }

  const isNeighbour = (x: number, z: number) => sample(nbPx, x, z) > 0.5
  const heightAt = (x: number, z: number) => {
    const m = sample(blurPx, x, z)
    const s = Math.max(sample(sharpPx, x, z), sample(nbPx, x, z))
    const u = (x + MAP_W / 2) / MAP_W
    const v = (z + MAP_H / 2) / MAP_H
    // Más montaña hacia el este (Lugo) y el sureste (Ourense).
    const east = smooth(0.35, 0.95, u) * 0.75 + smooth(0.45, 0.95, v) * smooth(0.4, 0.9, u) * 0.6
    const ridge = 1 - Math.abs(fbm(x * 0.011 + 7, z * 0.011 - 3) * 2 - 1)
    const hills = fbm(x * 0.024, z * 0.024)
    const land = Math.pow(m, 1.4) * (1.2 + hills * 5 + ridge * ridge * (4 + 26 * east))
    const sea = (1 - m) * (2 + (1 - m) * 16)
    let h = s > 0.5 || m > 0.5 ? land - sea * 0.15 : land - sea
    if (sample(sharpPx, x, z) < 0.5 && sample(nbPx, x, z) > 0.2) {
      const k = smooth(0.04, 0.32, sample(nearPx, x, z))
      h = h * k - (1 - k) * 24
    }
    // Más allá del borde del mapa la tierra se hunde en el mar (y la niebla lo tapa).
    const edge = Math.min(MAP_W / 2 - Math.abs(x), MAP_H / 2 - Math.abs(z))
    const f = smooth(-150, 30, edge)
    return h * f - (1 - f) * 22
  }

  // ---------------------------------------------- Malla
  const seg = Math.round(320 * quality)
  const geo = new THREE.PlaneGeometry(MAP_W + 400, MAP_H + 400, seg, Math.round((seg * (MAP_H + 400)) / (MAP_W + 400)))
  geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position as THREE.BufferAttribute
  const colors = new Float32Array(pos.count * 3)
  const c = new THREE.Color()
  const sand = new THREE.Color('#d9c99b')
  const grass = new THREE.Color('#47693a')
  const grass2 = new THREE.Color('#5d7c42')
  const heath = new THREE.Color('#7a7548')
  const rock = new THREE.Color('#8b8577')
  const peak = new THREE.Color('#b5b0a2')
  const seabed = new THREE.Color('#2f5560')
  const deep = new THREE.Color('#12303f')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const h = heightAt(x, z)
    pos.setY(i, h)
    if (h < -0.4) c.copy(seabed).lerp(deep, Math.min(-h / 14, 1))
    else if (h < 0.9) c.copy(sand)
    else if (h < 6) c.copy(grass).lerp(grass2, fbm(x * 0.05, z * 0.05))
    else if (h < 13) c.copy(grass2).lerp(heath, (h - 6) / 7)
    else if (h < 21) c.copy(heath).lerp(rock, (h - 13) / 8)
    else c.copy(rock).lerp(peak, Math.min((h - 21) / 8, 1))
    // Fuera de Galicia, más apagado: el protagonista es Galicia.
    if (h > -0.4 && isNeighbour(x, z)) c.lerp(new THREE.Color('#4a4d47'), 0.62)
    // Un poco de variación para que no parezca de plástico.
    const n = (hash(Math.round(x * 3), Math.round(z * 3)) - 0.5) * 0.06
    colors[i * 3] = c.r + n
    colors[i * 3 + 1] = c.g + n
    colors[i * 3 + 2] = c.b + n
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0 }))
  mesh.receiveShadow = true

  // ---------------------------------------------- Textura de alturas para el mar
  const TW = 256
  const TH = Math.round((TW * MAP_H) / MAP_W)
  // Altura en bytes (de -40 a +40): las texturas de decimales no se suavizan en todos los móviles.
  const data = new Uint8Array(TW * TH)
  for (let j = 0; j < TH; j++) {
    for (let i = 0; i < TW; i++) {
      const x = (i / (TW - 1)) * MAP_W - MAP_W / 2
      const z = (j / (TH - 1)) * MAP_H - MAP_H / 2
      data[j * TW + i] = Math.round(Math.min(Math.max((heightAt(x, z) + 40) / 80, 0), 1) * 255)
    }
  }
  const heightTex = new THREE.DataTexture(data, TW, TH, THREE.RedFormat, THREE.UnsignedByteType)
  heightTex.magFilter = THREE.LinearFilter
  heightTex.minFilter = THREE.LinearFilter
  heightTex.needsUpdate = true

  return { mesh, heightAt, heightTex }
}
