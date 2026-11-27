import * as THREE from 'three'
import { MAP_H, MAP_W, PROVINCES, project } from '../galiciaGeo'

/**
 * Galicia real: el relieve sale de datos de elevación (AWS Terrain Tiles; también
 * el fondo del mar) y encima va la foto de satélite (Sentinel-2 cloudless 2020,
 * EOX). Ver scripts/datos_galicia.py. Fuera de Galicia la foto se oscurece un
 * poco y hacia los bordes del mapa todo se funde con el mar y la niebla.
 *
 * Coordenadas del mundo: x = mapa x - MAP_W/2, z = mapa y - MAP_H/2, y hacia arriba.
 * Escala: 1 unidad ≈ 260 m en horizontal; la altura va exagerada (x3).
 */

export const VERTICAL = 3 / 260
const BASE = import.meta.env.BASE_URL

export function toWorld(lon: number, lat: number): THREE.Vector3 {
  const [x, y] = project(lon, lat)
  return new THREE.Vector3(x - MAP_W / 2, 0, y - MAP_H / 2)
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => res(img)
    img.onerror = rej
    img.src = src
  })
}

export interface Terrain {
  mesh: THREE.Mesh
  heightAt: (x: number, z: number) => number
  /** Altura (en bytes, de -40 a +40 unidades) para que el mar sepa la profundidad. */
  heightTex: THREE.DataTexture
  /** Foto de detalle de una parada, encima del relieve (se carga al llegar). */
  detail: (i: number, lon: number, lat: number) => Promise<THREE.Mesh>
}

export async function buildTerrain(quality: number, anisotropy: number): Promise<Terrain> {
  const small = quality < 0.8
  const [dem, sat] = await Promise.all([loadImage(`${BASE}geo/relieve.png`), loadImage(`${BASE}geo/${small ? 'satelite-1k' : 'satelite'}.jpg`)])

  // ---------------------------------------------- Alturas (metros) desde el PNG
  const dc = document.createElement('canvas')
  dc.width = dem.width
  dc.height = dem.height
  const dctx = dc.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D
  dctx.drawImage(dem, 0, 0)
  const px = dctx.getImageData(0, 0, dem.width, dem.height).data
  const DW = dem.width
  const DH = dem.height
  const meters = new Float32Array(DW * DH)
  for (let i = 0; i < DW * DH; i++) meters[i] = ((px[i * 4] * 256 + px[i * 4 + 1]) / 65535) * 2600 - 400

  const smooth = (a: number, b: number, x: number) => {
    const t = Math.min(Math.max((x - a) / (b - a), 0), 1)
    return t * t * (3 - 2 * t)
  }
  const raw = (x: number, z: number) => {
    const u = ((x + MAP_W / 2) / MAP_W) * (DW - 1)
    const v = ((z + MAP_H / 2) / MAP_H) * (DH - 1)
    if (u < 0 || v < 0 || u > DW - 1 || v > DH - 1) return -400
    const x0 = Math.min(Math.floor(u), DW - 2)
    const y0 = Math.min(Math.floor(v), DH - 2)
    const fx = u - x0
    const fy = v - y0
    const a = meters[y0 * DW + x0]
    const b = meters[y0 * DW + x0 + 1]
    const c = meters[(y0 + 1) * DW + x0]
    const d = meters[(y0 + 1) * DW + x0 + 1]
    return a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy
  }
  const heightAt = (x: number, z: number) => {
    // El fondo del mar se suaviza (no hace falta tanto detalle) y la tierra se exagera.
    const m = raw(x, z)
    let h = m > 0 ? m * VERTICAL + 0.15 : Math.max(m, -400) * VERTICAL * 0.35
    // Hacia los bordes del mapa, todo baja al fondo (la niebla lo tapa).
    const edge = Math.min(MAP_W / 2 - Math.abs(x), MAP_H / 2 - Math.abs(z))
    const f = smooth(0, 150, edge)
    h = h * f - (1 - f) * 6
    return h
  }

  // ---------------------------------------------- Foto: Galicia a pleno color, lo de fuera algo apagado
  const tc = document.createElement('canvas')
  tc.width = sat.width
  tc.height = sat.height
  const tctx = tc.getContext('2d') as CanvasRenderingContext2D
  tctx.drawImage(sat, 0, 0)
  const veil = document.createElement('canvas')
  veil.width = sat.width
  veil.height = sat.height
  const vctx = veil.getContext('2d') as CanvasRenderingContext2D
  vctx.fillStyle = 'rgba(4, 12, 22, 0.42)'
  vctx.fillRect(0, 0, veil.width, veil.height)
  vctx.globalCompositeOperation = 'destination-out'
  vctx.filter = 'blur(6px)'
  vctx.scale(sat.width / MAP_W, sat.width / MAP_W)
  vctx.fillStyle = '#000'
  for (const p of PROVINCES) vctx.fill(new Path2D(p.d))
  tctx.drawImage(veil, 0, 0)
  // Viñeta hacia los bordes.
  const g = tctx.createRadialGradient(tc.width * 0.42, tc.height * 0.5, tc.width * 0.35, tc.width * 0.5, tc.height * 0.5, tc.width * 0.78)
  g.addColorStop(0, 'rgba(3, 10, 20, 0)')
  g.addColorStop(1, 'rgba(3, 10, 20, 0.85)')
  tctx.fillStyle = g
  tctx.fillRect(0, 0, tc.width, tc.height)
  const tex = new THREE.CanvasTexture(tc)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = anisotropy
  tex.generateMipmaps = true

  // ---------------------------------------------- Malla
  const segX = Math.round((small ? 260 : 460) * quality + (small ? 0 : 40))
  const segZ = Math.round((segX * MAP_H) / MAP_W)
  const geo = new THREE.PlaneGeometry(MAP_W, MAP_H, segX, segZ)
  geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < pos.count; i++) pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)))
  geo.computeVertexNormals()
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0, envMapIntensity: 0.35 }))
  mesh.receiveShadow = true

  // ---------------------------------------------- Profundidad para el mar
  const TW = 384
  const TH = Math.round((TW * MAP_H) / MAP_W)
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

  // ---------------------------------------------- Detalle de cada parada
  const DL = 0.1
  const DLA = 0.075
  const cache = new Map<number, Promise<THREE.Mesh>>()
  const detail = (i: number, lon: number, lat: number) => {
    let p = cache.get(i)
    if (!p) {
      p = loadImage(`${BASE}geo/parada-${i}.jpg`).then((img) => {
        // Bordes difuminados para que se funda con la foto general.
        const c = document.createElement('canvas')
        c.width = img.width
        c.height = img.height
        const cx = c.getContext('2d') as CanvasRenderingContext2D
        cx.drawImage(img, 0, 0)
        cx.globalCompositeOperation = 'destination-in'
        const r = cx.createRadialGradient(c.width / 2, c.height / 2, c.width * 0.3, c.width / 2, c.height / 2, c.width * 0.5)
        r.addColorStop(0, 'rgba(0,0,0,1)')
        r.addColorStop(1, 'rgba(0,0,0,0)')
        cx.fillStyle = r
        cx.fillRect(0, 0, c.width, c.height)
        const t = new THREE.CanvasTexture(c)
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = anisotropy
        const a = toWorld(lon - DL, lat + DLA)
        const b = toWorld(lon + DL, lat - DLA)
        const w = b.x - a.x
        const d = b.z - a.z
        const seg = 120
        const pg = new THREE.PlaneGeometry(w, d, seg, Math.round((seg * d) / w))
        pg.rotateX(-Math.PI / 2)
        const pp = pg.attributes.position as THREE.BufferAttribute
        const cxw = (a.x + b.x) / 2
        const czw = (a.z + b.z) / 2
        for (let k = 0; k < pp.count; k++) pp.setY(k, heightAt(pp.getX(k) + cxw, pp.getZ(k) + czw) + 0.04)
        pg.computeVertexNormals()
        const m = new THREE.Mesh(
          pg,
          new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, envMapIntensity: 0.35 }),
        )
        m.position.set(cxw, 0, czw)
        m.renderOrder = 1
        m.receiveShadow = true
        return m
      })
      cache.set(i, p)
    }
    return p
  }

  return { mesh, heightAt, heightTex, detail }
}
