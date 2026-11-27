import * as THREE from 'three'
import type { StopKind } from '../tourData'

/**
 * Lo que hay en cada parada, hecho con piezas sencillas (low poly) y exagerado
 * de tamaño para que se reconozca desde el aire:
 *  Ferrol: astillero (grúa pórtico y un buque en grada).
 *  Torre de Hércules: la torre escalonada con su linterna encendida.
 *  Arteixo: oficinas blancas y un hórreo.
 *  Costa da Morte: faro con haz giratorio sobre rocas.
 *  Fisterra: faro, la cruz de piedra y el cabo.
 *  Arousa: bateas de mejillón flotando.
 *  Cíes: arena blanca, pinos y faro pequeño.
 *  Vigo: puerto con grúas y un portacontenedores.
 */

const mats = new Map<string, THREE.MeshStandardMaterial>()
function mat(color: string, emissive?: string, rough = 0.8): THREE.MeshStandardMaterial {
  const key = color + (emissive ?? '') + rough
  let m = mats.get(key)
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.05, emissive: emissive ?? '#000000', emissiveIntensity: emissive ? 1.6 : 0 })
    mats.set(key, m)
  }
  return m
}

function box(g: THREE.Object3D, w: number, h: number, d: number, color: string, x: number, y: number, z: number, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color))
  m.position.set(x, y + h / 2, z)
  m.rotation.y = ry
  m.castShadow = true
  m.receiveShadow = true
  g.add(m)
  return m
}

function cyl(g: THREE.Object3D, rt: number, rb: number, h: number, color: string, x: number, y: number, z: number, seg = 12, emissive?: string) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, emissive))
  m.position.set(x, y + h / 2, z)
  m.castShadow = true
  g.add(m)
  return m
}

function cone(g: THREE.Object3D, r: number, h: number, color: string, x: number, y: number, z: number, seg = 7) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat(color))
  m.position.set(x, y + h / 2, z)
  m.castShadow = true
  g.add(m)
  return m
}

function rock(g: THREE.Object3D, r: number, x: number, y: number, z: number, seed: number) {
  const geo = new THREE.DodecahedronGeometry(r, 0)
  const p = geo.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.8 + Math.sin(i * 12.9 + seed) * 0.25), p.getY(i) * 0.7, p.getZ(i) * (0.8 + Math.cos(i * 7.1 + seed) * 0.25))
  geo.computeVertexNormals()
  const m = new THREE.Mesh(geo, mat('#5b5a55'))
  m.position.set(x, y, z)
  m.castShadow = true
  g.add(m)
}

/** Haz de luz de un faro (cono aditivo que gira). */
function beam(g: THREE.Object3D, y: number, length: number) {
  const pivot = new THREE.Group()
  pivot.position.y = y
  const geo = new THREE.ConeGeometry(length * 0.16, length, 20, 1, true)
  geo.translate(0, -length / 2, 0)
  geo.rotateZ(Math.PI / 2)
  const m = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ color: '#fff1c4', transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  )
  pivot.add(m)
  g.add(pivot)
  return pivot
}

function lighthouse(g: THREE.Object3D, y: number, h: number, body = '#f2efe6', band?: string) {
  cyl(g, 1.1, 1.5, h, body, 0, y, 0, 16)
  if (band) cyl(g, 1.18, 1.28, 1.1, band, 0, y + h * 0.55, 0, 16)
  cyl(g, 1.5, 1.5, 0.4, '#3a3a3a', 0, y + h, 0, 16)
  cyl(g, 0.8, 0.8, 1.2, '#fff6cf', 0, y + h + 0.4, 0, 12, '#ffd977')
  cone(g, 1.0, 1.0, '#c33a2e', 0, y + h + 1.6, 0, 12)
  return y + h + 1.0
}

export interface Landmark {
  group: THREE.Group
  update: (t: number) => void
  /** Altura a la que mirar al llegar. */
  focusY: number
}

export function buildLandmark(kind: StopKind, ground: number): Landmark {
  const g = new THREE.Group()
  const y = Math.max(ground, 0.4)
  let update = (t: number) => void t
  let focusY = y + 5

  switch (kind) {
    case 'welcome': {
      // Ferrol: grúa pórtico del astillero y un buque gris en grada.
      box(g, 0.8, 16, 0.8, '#d8a321', -7, y, -3)
      box(g, 0.8, 16, 0.8, '#d8a321', 7, y, -3)
      box(g, 16, 1.4, 1.6, '#d8a321', 0, y + 16, -3)
      box(g, 2, 2, 2, '#b4401f', 2, y + 13.6, -3)
      const hull = new THREE.Group()
      box(hull, 18, 3, 4.4, '#6d7680', 0, 0, 0)
      box(hull, 6, 2.6, 3.4, '#8e979f', -3, 3, 0)
      box(hull, 1.6, 4, 1.6, '#8e979f', -3.5, 5.6, 0)
      hull.position.set(0, y, 3)
      g.add(hull)
      focusY = y + 7
      break
    }
    case 'projects': {
      // Torre de Hércules: tres cuerpos escalonados de granito y la linterna.
      box(g, 7, 2, 7, '#9c9384', 0, y, 0)
      box(g, 5.4, 11, 5.4, '#b9ad97', 0, y + 2, 0)
      box(g, 4.4, 3.4, 4.4, '#c7bca7', 0, y + 13, 0)
      box(g, 3.2, 2.2, 3.2, '#d3c9b5', 0, y + 16.4, 0)
      cyl(g, 1.2, 1.2, 1.6, '#fff4c4', 0, y + 18.6, 0, 12, '#ffcf5a')
      cone(g, 1.6, 1.4, '#6b6152', 0, y + 20.2, 0, 8)
      // La rampa en espiral de la fachada, insinuada con franjas.
      for (let k = 0; k < 5; k++) box(g, 5.6, 0.25, 0.3, '#8d8473', 0, y + 3.5 + k * 2, 2.72, 0)
      const light = new THREE.PointLight('#ffcf6e', 40, 60, 1.6)
      light.position.set(0, y + 19.4, 0)
      g.add(light)
      const b = beam(g, y + 19.4, 60)
      update = (t) => {
        b.rotation.y = t * 0.6
      }
      focusY = y + 11
      break
    }
    case 'experience': {
      // Arteixo: oficinas blancas, alguna de cristal, y un hórreo gallego.
      box(g, 14, 4, 7, '#eceae4', 0, y, 0)
      box(g, 9, 3, 6, '#f4f3ef', -2, y + 4, 0.5)
      box(g, 6, 7, 5, '#a9c3d2', 8, y, -4)
      box(g, 10, 2.6, 5, '#e3e1da', -7, y, -6)
      // Hórreo: caja de granito sobre pies, tejado a dos aguas y cruz.
      const h = new THREE.Group()
      for (const [px, pz] of [[-2.4, -0.7], [2.4, -0.7], [-2.4, 0.7], [2.4, 0.7], [0, -0.7], [0, 0.7]]) {
        box(h, 0.45, 1.8, 0.45, '#8f877a', px, 0, pz)
        box(h, 0.8, 0.25, 0.8, '#a19887', px, 1.8, pz)
      }
      box(h, 6, 2, 2, '#b6aa94', 0, 2.05, 0)
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 6.6, 3, 1), mat('#8c3a26'))
      roof.rotation.z = Math.PI / 2
      roof.rotation.x = Math.PI / 6
      roof.position.y = 4.55
      h.add(roof)
      box(h, 0.18, 1.2, 0.18, '#b6aa94', 3.1, 5.0, 0)
      box(h, 0.7, 0.18, 0.18, '#b6aa94', 3.1, 5.6, 0)
      h.position.set(-12, y, 6)
      h.rotation.y = 0.4
      g.add(h)
      focusY = y + 4
      break
    }
    case 'games': {
      // Costa da Morte: rocas y un faro blanco con haz giratorio.
      for (let k = 0; k < 9; k++) rock(g, 1.6 + (k % 3), Math.cos(k * 1.7) * (5 + k), y - 0.4, Math.sin(k * 1.7) * (4 + k * 0.6), k)
      const top = lighthouse(g, y + 1, 11)
      const b = beam(g, top, 90)
      update = (t) => {
        b.rotation.y = -t * 0.9
      }
      focusY = y + 7
      break
    }
    case 'ai': {
      // Fisterra: faro cuadrado de granito, la cruz y el cabo de piedra.
      for (let k = 0; k < 6; k++) rock(g, 2 + (k % 2), Math.cos(k * 2.3) * 6, y - 0.6, Math.sin(k * 2.3) * 5, k + 20)
      box(g, 4.6, 6, 4.6, '#cfc6b3', 0, y, 0)
      box(g, 6, 3, 3, '#c2b8a3', -4.8, y, 0)
      cyl(g, 1.2, 1.2, 1.8, '#fff4c4', 0, y + 6, 0, 12, '#ffcf5a')
      cone(g, 1.6, 1.4, '#3f4a52', 0, y + 7.8, 0, 8)
      // La cruz de piedra.
      box(g, 0.6, 5, 0.6, '#a69c8a', 7, y, 3)
      box(g, 2.6, 0.6, 0.6, '#a69c8a', 7, y + 3.6, 3)
      const b = beam(g, y + 6.9, 70)
      update = (t) => {
        b.rotation.y = t * 0.7
      }
      focusY = y + 4
      break
    }
    case 'integrations': {
      // Arousa: bateas (plataformas de madera con cuerdas) meciéndose.
      const rafts: THREE.Group[] = []
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 3; j++) {
          const r = new THREE.Group()
          for (let k = -2; k <= 2; k++) {
            box(r, 7, 0.3, 0.35, '#6b4c2e', 0, 0.6, k * 1.5)
            box(r, 0.35, 0.3, 7, '#7a5634', k * 1.5, 0.9, 0)
          }
          cyl(r, 1.0, 1.1, 1.2, '#3b3f44', 0, -0.4, 0, 10)
          for (let k = 0; k < 6; k++) cyl(r, 0.08, 0.08, 1.6, '#2b2a28', -2.5 + k, -1.2, -2 + (k % 3) * 2, 4)
          r.position.set((i - 1.5) * 10, 0, (j - 1) * 10)
          r.rotation.y = (i * 0.3 + j) * 0.05
          g.add(r)
          rafts.push(r)
        }
      }
      update = (t) => {
        rafts.forEach((r, k) => {
          r.position.y = Math.sin(t * 1.2 + k) * 0.18
          r.rotation.z = Math.sin(t * 0.9 + k * 0.7) * 0.025
        })
      }
      focusY = 2
      g.userData.water = true
      break
    }
    case 'skills': {
      // Cíes: arena blanca, pinos y un faro pequeño en lo alto.
      const sand = new THREE.Mesh(new THREE.CircleGeometry(7, 24), mat('#f1ead5'))
      sand.rotation.x = -Math.PI / 2
      sand.position.y = y + 0.05
      g.add(sand)
      for (let k = 0; k < 14; k++) {
        const a = k * 2.4
        const rr = 6 + (k % 4) * 2.4
        cyl(g, 0.18, 0.22, 1.8, '#5b4633', Math.cos(a) * rr, y, Math.sin(a) * rr, 5)
        cone(g, 1.3, 3.4, '#2f5a32', Math.cos(a) * rr, y + 1.6, Math.sin(a) * rr, 7)
      }
      lighthouse(g, y + 2, 5, '#f2efe6')
      focusY = y + 3
      break
    }
    case 'contact': {
      // Vigo: muelle, grúas portacontenedores y un barco cargado.
      box(g, 34, 1.2, 9, '#7f7a72', 0, y - 1, -6)
      const colors = ['#c0392b', '#2471a3', '#d4ac0d', '#1e8449', '#e67e22', '#7d3c98']
      for (let c = 0; c < 3; c++) {
        const cx = -10 + c * 10
        box(g, 0.6, 12, 0.6, '#d9d9d9', cx - 2, y, -9)
        box(g, 0.6, 12, 0.6, '#d9d9d9', cx + 2, y, -9)
        box(g, 0.6, 12, 0.6, '#d9d9d9', cx - 2, y, -4)
        box(g, 0.6, 12, 0.6, '#d9d9d9', cx + 2, y, -4)
        box(g, 0.9, 0.9, 16, '#c43c2d', cx, y + 12, -2)
      }
      const ship = new THREE.Group()
      box(ship, 30, 3, 6, '#26313d', 0, 0, 0)
      box(ship, 4, 5, 5, '#f0f0f0', -12, 3, 0)
      for (let i = 0; i < 9; i++) for (let k = 0; k < 2; k++) for (let l = 0; l < 2; l++) box(ship, 2.6, 1.4, 2.4, colors[(i + k * 2 + l * 3) % colors.length], -7 + i * 2.8, 3 + k * 1.4, -1.3 + l * 2.6)
      ship.position.set(0, -0.6, 6)
      g.add(ship)
      update = (t) => {
        ship.position.y = -0.6 + Math.sin(t * 0.8) * 0.15
      }
      focusY = y + 5
      break
    }
  }
  return { group: g, update, focusY }
}
