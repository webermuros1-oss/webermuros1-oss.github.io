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
/** Cuánto se hunde todo respecto al mar: lo que está a menos de ~8 m queda cubierto. */
const SEA_SINK = 0.09
/** Color del mar abierto (el del borde del mapa): la tierra del contorno se funde en él. */
export const EDGE_COLOR = '#0c2639'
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
  /** Altura (en bytes, de -12 a +4 unidades) para que el mar sepa la profundidad. */
  heightTex: THREE.DataTexture
  /** Borde del mapa: blanco dentro, negro fuera, irregular y difuminado (lo usa también el mar). */
  edgeMask: THREE.CanvasTexture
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
  // ---------------------------------------------- Borde: el mapa se funde con el fondo
  // En vez de cortarse en un rectángulo, la tierra se hunde bajo el mar con un contorno irregular.
  // Margen (en unidades del mapa) por lado: al oeste hay mar abierto, el resto pega a Galicia.
  const MW = 512
  const MH = Math.round((MW * MAP_H) / MAP_W)
  const mc = document.createElement('canvas')
  mc.width = MW
  mc.height = MH
  const mctx = mc.getContext('2d') as CanvasRenderingContext2D
  mctx.fillStyle = '#000'
  mctx.fillRect(0, 0, MW, MH)
  const k = MW / MAP_W
  const inset = { left: 70 * k, right: 22 * k, top: 26 * k, bottom: 18 * k }
  const wob = (t: number, amp: number) => (Math.sin(t * 0.045) * 0.5 + Math.sin(t * 0.11 + 1.3) * 0.3 + Math.sin(t * 0.27 + 2.1) * 0.2) * amp
  mctx.beginPath()
  for (let x = 0; x <= MW; x += 4) mctx.lineTo(x, inset.top + wob(x, 7))
  for (let y = 0; y <= MH; y += 4) mctx.lineTo(MW - inset.right - wob(y + 300, 6), y)
  for (let x = MW; x >= 0; x -= 4) mctx.lineTo(x, MH - inset.bottom - wob(x + 700, 5))
  for (let y = MH; y >= 0; y -= 4) mctx.lineTo(inset.left + wob(y + 1100, 14), y)
  mctx.closePath()
  mctx.filter = 'blur(14px)'
  mctx.fillStyle = '#fff'
  mctx.fill()
  const edgeMask = new THREE.CanvasTexture(mc)
  edgeMask.wrapS = edgeMask.wrapT = THREE.ClampToEdgeWrapping

  const maskPx = mctx.getImageData(0, 0, MW, MH).data
  const maskAt = (x: number, z: number) => {
    const u = Math.round(((x + MAP_W / 2) / MAP_W) * (MW - 1))
    const v = Math.round(((z + MAP_H / 2) / MAP_H) * (MH - 1))
    if (u < 0 || v < 0 || u >= MW || v >= MH) return 0
    return maskPx[(v * MW + u) * 4 + 1] / 255
  }

  const heightAt = (x: number, z: number) => {
    // El fondo del mar se suaviza (no hace falta tanto detalle) y la tierra se exagera.
    const m = raw(x, z)
    // Sin escalón en la orilla (los datos son de ~350 m y dibujaban bandejas planas);
    // todo baja un poco para que la franja costera dudosa quede bajo el agua.
    const h = (m > 0 ? m * VERTICAL : Math.max(m, -400) * VERTICAL * 0.35) - SEA_SINK
    // Mismo tramo que usan el color de la tierra y el mar (smoothstep 0.55..0.95).
    const t = Math.min(Math.max((maskAt(x, z) - 0.55) / 0.4, 0), 1)
    const e = t * t * (3 - 2 * t)
    return e >= 1 ? h : h * e - (1 - e) * 8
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
  vctx.fillStyle = 'rgba(4, 12, 22, 0.25)'
  vctx.fillRect(0, 0, veil.width, veil.height)
  vctx.globalCompositeOperation = 'destination-out'
  vctx.filter = 'blur(6px)'
  vctx.scale(sat.width / MAP_W, sat.width / MAP_W)
  vctx.fillStyle = '#000'
  for (const p of PROVINCES) vctx.fill(new Path2D(p.d))
  tctx.drawImage(veil, 0, 0)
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
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0, envMapIntensity: 0.35 })
  // En el contorno del mapa la tierra toma el color del mar abierto: se funde, sin manchas.
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uEdge = { value: edgeMask }
    sh.uniforms.uEdgeCol = { value: new THREE.Color(EDGE_COLOR) }
    sh.uniforms.uMap = { value: new THREE.Vector2(MAP_W, MAP_H) }
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec2 vMapXZ;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vMapXZ = (modelMatrix * vec4(transformed, 1.0)).xz;`)
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vMapXZ;
        uniform sampler2D uEdge;
        uniform vec3 uEdgeCol;
        uniform vec2 uMap;`)
      .replace(
        '#include <tonemapping_fragment>',
        `vec2 euv = (vMapXZ + uMap * 0.5) / uMap;
        float eF = smoothstep(0.55, 0.95, texture2D(uEdge, vec2(euv.x, 1.0 - euv.y)).g);
        gl_FragColor.rgb = mix(uEdgeCol, gl_FragColor.rgb, eF);
        #include <tonemapping_fragment>`,
      )
  }
  const mesh = new THREE.Mesh(geo, mat)
  mesh.receiveShadow = true

  // ---------------------------------------------- Profundidad para el mar
  const TW = 384
  const TH = Math.round((TW * MAP_H) / MAP_W)
  const hs = new Float32Array(TW * TH)
  for (let j = 0; j < TH; j++) {
    for (let i = 0; i < TW; i++) {
      const x = (i / (TW - 1)) * MAP_W - MAP_W / 2
      const z = (j / (TH - 1)) * MAP_H - MAP_H / 2
      hs[j * TW + i] = heightAt(x, z)
    }
  }
  // Los datos del fondo marino son de poca resolución y dibujan escalones: el fondo
  // se suaviza con un desenfoque solo entre puntos de agua (la tierra no tira de él
  // hacia arriba); la línea de costa no se mueve.
  const blur = (src: Float32Array, wgt: Float32Array, dx: number, dy: number, r: number) => {
    const out = new Float32Array(src.length)
    const ow = new Float32Array(src.length)
    for (let j = 0; j < TH; j++) {
      for (let i = 0; i < TW; i++) {
        let sum = 0
        let n = 0
        for (let k = -r; k <= r; k++) {
          const ii = i + k * dx
          const jj = j + k * dy
          if (ii < 0 || jj < 0 || ii >= TW || jj >= TH) continue
          const q = jj * TW + ii
          sum += src[q] * wgt[q]
          n += wgt[q]
        }
        out[j * TW + i] = n > 0 ? sum / n : 0
        ow[j * TW + i] = n / (2 * r + 1)
      }
    }
    return [out, ow] as const
  }
  let soft = hs
  let wt = new Float32Array(TW * TH)
  for (let k = 0; k < TW * TH; k++) wt[k] = hs[k] < 0 ? 1 : 0
  for (let pass = 0; pass < 3; pass++) {
    ;[soft, wt] = blur(soft, wt, 1, 0, 8)
    ;[soft, wt] = blur(soft, wt, 0, 1, 8)
  }
  const data = new Uint8Array(TW * TH)
  for (let k = 0; k < TW * TH; k++) {
    // En la misma orilla, el dato tal cual (la costa no se mueve); enseguida, el fondo suavizado.
    const w = hs[k] < 0 ? Math.min(-hs[k] / 0.06, 1) : 0
    const h = hs[k] * (1 - w) + Math.min(soft[k], hs[k] < 0 ? -0.01 : 0) * w
    data[k] = Math.round(Math.min(Math.max((h + 12) / 16, 0), 1) * 255)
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

  return { mesh, heightAt, heightTex, edgeMask, detail }
}
