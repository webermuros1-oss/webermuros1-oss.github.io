import * as THREE from 'three'

/**
 * Pulpillo, ahora como un pulpo de verdad: manto alargado e inclinado hacia
 * atrás, piel rojiza moteada y húmeda, ojos laterales con pupila horizontal y
 * ocho brazos que se estrechan hasta la punta, ondulan y se enroscan, con
 * ventosas claras por debajo. Los brazos son tubos que se recalculan cada
 * fotograma; las ventosas, un InstancedMesh.
 */

const ARMS = 8
const RINGS = 30
const SIDES = 10
const LENGTH = 9.5

export interface Pulpillo3D {
  group: THREE.Group
  hit: THREE.Object3D
  update: (t: number, dt: number, speed: number, camera: THREE.Camera) => void
  jump: () => void
}

/** Textura de piel: base rojiza con manchas y puntos (papilas). */
function skinTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const g = c.getContext('2d') as CanvasRenderingContext2D
  g.fillStyle = '#9a4434'
  g.fillRect(0, 0, 512, 512)
  let seed = 7
  const rnd = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  for (let i = 0; i < 900; i++) {
    const x = rnd() * 512
    const y = rnd() * 512
    const r = 2 + rnd() * 14
    g.fillStyle = rnd() > 0.5 ? `rgba(70, 22, 18, ${0.12 + rnd() * 0.25})` : `rgba(200, 110, 80, ${0.08 + rnd() * 0.18})`
    g.beginPath()
    g.ellipse(x, y, r, r * (0.6 + rnd() * 0.6), rnd() * 3, 0, Math.PI * 2)
    g.fill()
  }
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(255, 210, 180, ${0.05 + rnd() * 0.12})`
    g.fillRect(rnd() * 512, rnd() * 512, 1.5, 1.5)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = THREE.RepeatWrapping
  t.wrapT = THREE.RepeatWrapping
  return t
}

export function buildPulpillo(): Pulpillo3D {
  const group = new THREE.Group()
  const body = new THREE.Group()
  group.add(body)
  const tex = skinTexture()
  const skin = new THREE.MeshPhysicalMaterial({
    map: tex,
    color: '#a9786c',
    roughness: 0.5,
    clearcoat: 0.45,
    clearcoatRoughness: 0.4,
    sheen: 0.12,
    sheenColor: new THREE.Color('#ff9f84'),
    envMapIntensity: 0.3,
  })

  // Cabeza (con los ojos) y manto detrás, alargado e inclinado.
  const head = new THREE.Mesh(new THREE.SphereGeometry(1.55, 32, 24), skin)
  head.scale.set(1.05, 0.9, 1.0)
  head.position.set(0, 1.8, 0.2)
  head.castShadow = true
  body.add(head)
  const mantle = new THREE.Mesh(new THREE.SphereGeometry(1.9, 32, 24), skin)
  mantle.scale.set(0.95, 1.45, 1.05)
  mantle.position.set(0, 3.5, -1.1)
  mantle.rotation.x = -0.55
  mantle.castShadow = true
  body.add(mantle)

  // Ojos laterales: esclerótica dorada, pupila horizontal y un párpado de piel.
  const sclera = new THREE.MeshPhysicalMaterial({ color: '#d8bf7a', roughness: 0.15, clearcoat: 1 })
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#0d0a08', roughness: 0.2 })
  const eyes: THREE.Group[] = []
  for (const sx of [-1, 1]) {
    const eye = new THREE.Group()
    eye.position.set(sx * 1.05, 2.25, 0.85)
    eye.rotation.y = sx * 0.75
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14), sclera)
    eye.add(ball)
    const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.05), pupilMat)
    pupil.position.z = 0.4
    eye.add(pupil)
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), skin)
    lid.rotation.x = -0.35
    eye.add(lid)
    eyes.push(eye)
    body.add(eye)
  }

  // ---------------------------------------------- Brazos (tubos que se rehacen cada fotograma)
  const arms: { mesh: THREE.Mesh; pos: Float32Array; nor: Float32Array; ang: number }[] = []
  const radius = (f: number) => 0.5 * Math.pow(1 - f, 1.15) + 0.035
  for (let a = 0; a < ARMS; a++) {
    const geo = new THREE.BufferGeometry()
    const count = (RINGS + 1) * SIDES
    const pos = new Float32Array(count * 3)
    const nor = new Float32Array(count * 3)
    const uv = new Float32Array(count * 2)
    const idx: number[] = []
    for (let i = 0; i <= RINGS; i++) {
      for (let j = 0; j < SIDES; j++) {
        uv[(i * SIDES + j) * 2] = j / SIDES
        uv[(i * SIDES + j) * 2 + 1] = (i / RINGS) * 3
        if (i < RINGS) {
          const p = i * SIDES + j
          const q = i * SIDES + ((j + 1) % SIDES)
          idx.push(p, p + SIDES, q, q, p + SIDES, q + SIDES)
        }
      }
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    geo.setIndex(idx)
    const mesh = new THREE.Mesh(geo, skin)
    mesh.castShadow = true
    mesh.frustumCulled = false
    body.add(mesh)
    arms.push({ mesh, pos, nor, ang: (a / ARMS) * Math.PI * 2 + Math.PI / ARMS })
  }
  // Ventosas: dos filas por brazo, en la cara de abajo.
  const SUCK = 11
  const suckers = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 0.8, 0.5, 10), new THREE.MeshStandardMaterial({ color: '#e9c8b2', roughness: 0.55 }), ARMS * SUCK * 2)
  suckers.frustumCulled = false
  body.add(suckers)

  const P = new THREE.Vector3()
  const T = new THREE.Vector3()
  const N = new THREE.Vector3()
  const B = new THREE.Vector3()
  const up = new THREE.Vector3(0, 1, 0)
  const pts: THREE.Vector3[] = Array.from({ length: RINGS + 1 }, () => new THREE.Vector3())
  const m4 = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const sc = new THREE.Vector3()
  const yAxis = new THREE.Vector3(0, 1, 0)
  const tmp = new THREE.Vector3()
  let jumpT = -1

  const update = (t: number, dt: number, speed: number, camera: THREE.Camera) => {
    let lift = Math.sin(t * 1.6) * 0.12
    let spin = 0
    if (jumpT >= 0) {
      jumpT += dt
      const u = Math.min(jumpT / 1.2, 1)
      lift += Math.sin(u * Math.PI) * 4
      spin = u * Math.PI * 2
      if (u >= 1) jumpT = -1
    }
    body.position.y = lift
    body.rotation.y = spin
    // El manto respira.
    const breath = 1 + Math.sin(t * 1.9) * 0.04
    mantle.scale.set(0.95 * breath, 1.45 * (2 - breath), 1.05 * breath)
    // Los ojos miran (un poco) hacia la cámara.
    camera.getWorldPosition(tmp)
    for (const e of eyes) {
      const local = e.worldToLocal(tmp.clone()).normalize()
      e.children[1].position.set(local.x * 0.12, local.y * 0.1, 0.4)
    }

    const trail = Math.min(speed / 35, 1)
    let s = 0
    arms.forEach((arm, a) => {
      const dx = Math.cos(arm.ang)
      const dz = Math.sin(arm.ang)
      // Recorrido del brazo: sale hacia fuera y hacia abajo, ondula y la punta se enrosca.
      for (let i = 0; i <= RINGS; i++) {
        const f = i / RINGS
        const wave = Math.sin(t * 2.4 - f * 5.5 + a * 0.9)
        const reach = LENGTH * f
        const out = reach * (0.62 - trail * 0.35) + Math.sin(f * Math.PI) * 0.6
        const curl = Math.pow(f, 3) * 2.6 * (0.6 + 0.4 * Math.sin(t * 0.9 + a))
        let x = dx * (0.9 + out) - dz * wave * 0.35 * f
        let z = dz * (0.9 + out) + dx * wave * 0.35 * f - trail * reach * 0.75
        let y = 1.0 - reach * 0.32 + wave * 0.28 * f + curl * 0.8
        // La punta se enrosca hacia dentro.
        x -= dx * curl * 0.7
        z -= dz * curl * 0.7
        y = Math.max(y, -1.4 + f * 0.4)
        pts[i].set(x, y, z)
      }
      for (let i = 0; i <= RINGS; i++) {
        const a0 = pts[Math.max(i - 1, 0)]
        const a1 = pts[Math.min(i + 1, RINGS)]
        T.subVectors(a1, a0).normalize()
        N.crossVectors(T, up)
        if (N.lengthSq() < 1e-4) N.set(1, 0, 0)
        N.normalize()
        B.crossVectors(N, T).normalize()
        const r = radius(i / RINGS)
        for (let j = 0; j < SIDES; j++) {
          const th = (j / SIDES) * Math.PI * 2
          const cx = Math.cos(th)
          const cy = Math.sin(th)
          const nx = N.x * cx + B.x * cy
          const ny = N.y * cx + B.y * cy
          const nz = N.z * cx + B.z * cy
          const k = (i * SIDES + j) * 3
          arm.pos[k] = pts[i].x + nx * r
          arm.pos[k + 1] = pts[i].y + ny * r
          arm.pos[k + 2] = pts[i].z + nz * r
          arm.nor[k] = nx
          arm.nor[k + 1] = ny
          arm.nor[k + 2] = nz
        }
        // Ventosas en la cara de abajo (la que mira en contra de B).
        if (i >= 3 && i % 2 === 1 && s < ARMS * SUCK * 2 - 1) {
          for (const side of [-0.32, 0.32]) {
            P.copy(pts[i]).addScaledVector(B, -r * 0.92).addScaledVector(N, side * r)
            q.setFromUnitVectors(yAxis, tmp.copy(B).multiplyScalar(-1))
            const ss = r * 0.34
            sc.set(ss, ss * 0.5, ss)
            m4.compose(P, q, sc)
            suckers.setMatrixAt(s++, m4)
          }
        }
      }
      const g = arm.mesh.geometry
      ;(g.attributes.position as THREE.BufferAttribute).needsUpdate = true
      ;(g.attributes.normal as THREE.BufferAttribute).needsUpdate = true
      g.computeBoundingSphere()
    })
    suckers.count = s
    suckers.instanceMatrix.needsUpdate = true
  }

  return {
    group,
    hit: head,
    update,
    jump: () => {
      if (jumpT < 0) jumpT = 0
    },
  }
}
