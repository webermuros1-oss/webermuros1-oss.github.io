import * as THREE from 'three'

/**
 * Pulpillo en 3D: cabeza rosa, ojos que miran a la cámara, gorra de marinero y
 * ocho patas hechas de esferas que ondulan (con InstancedMesh: un solo dibujo).
 * Nada en la superficie del mar; al moverse, las patas se estiran hacia atrás.
 */

const LEGS = 8
const SEGS = 11

export interface Pulpillo3D {
  group: THREE.Group
  /** Objeto que recibe los clics (la cabeza). */
  hit: THREE.Object3D
  update: (t: number, dt: number, speed: number, camera: THREE.Camera) => void
  jump: () => void
}

export function buildPulpillo(): Pulpillo3D {
  const group = new THREE.Group()
  const body = new THREE.Group()
  group.add(body)
  const skin = new THREE.MeshStandardMaterial({ color: '#e2557a', roughness: 0.55, emissive: '#3a0a18', emissiveIntensity: 0.25 })
  const skinLight = new THREE.MeshStandardMaterial({ color: '#ff8fa8', roughness: 0.6 })

  // Cabeza (un poco alargada hacia arriba) y mofletes.
  const head = new THREE.Mesh(new THREE.SphereGeometry(2.2, 32, 24), skin)
  head.scale.set(1, 1.1, 0.95)
  head.position.y = 2.6
  head.castShadow = true
  body.add(head)
  for (const sx of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8), skinLight)
    cheek.scale.set(1, 0.6, 0.4)
    cheek.position.set(sx * 1.25, 2.0, 1.85)
    body.add(cheek)
  }
  // Ojos con pupila (miran hacia la cámara).
  const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 })
  const black = new THREE.MeshStandardMaterial({ color: '#132033', roughness: 0.2 })
  const pupils: THREE.Mesh[] = []
  const eyes: THREE.Group[] = []
  for (const sx of [-1, 1]) {
    const eye = new THREE.Group()
    eye.position.set(sx * 0.75, 2.75, 1.75)
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), white)
    w.scale.set(1, 1.1, 0.6)
    eye.add(w)
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), black)
    p.position.z = 0.32
    eye.add(p)
    pupils.push(p)
    eyes.push(eye)
    body.add(eye)
  }
  // Sonrisa.
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 6, 16, Math.PI), new THREE.MeshStandardMaterial({ color: '#5a1328' }))
  smile.rotation.z = Math.PI
  smile.position.set(0, 2.0, 2.05)
  body.add(smile)
  // Gorra de marinero: copa blanca, cinta azul marino, visera y ancla dorada.
  const cap = new THREE.Group()
  cap.position.y = 4.55
  cap.rotation.z = -0.12
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.45, 0.9, 24), new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.6 }))
  cap.add(crown)
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.48, 0.38, 24), new THREE.MeshStandardMaterial({ color: '#1b3a6b' }))
  band.position.y = -0.42
  cap.add(band)
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.12, 20, 1, false, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: '#0f1f38' }))
  brim.position.set(0, -0.55, 0.9)
  brim.scale.set(1, 1, 0.7)
  cap.add(brim)
  const anchor = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 6, 12), new THREE.MeshStandardMaterial({ color: '#d9a85b', metalness: 0.6, roughness: 0.3 }))
  anchor.position.set(0, 0.05, 1.6)
  cap.add(anchor)
  body.add(cap)

  // Patas: InstancedMesh de esferas.
  const legGeo = new THREE.SphereGeometry(1, 10, 8)
  const legs = new THREE.InstancedMesh(legGeo, skin, LEGS * SEGS)
  legs.castShadow = true
  body.add(legs)
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const s = new THREE.Vector3()
  const p = new THREE.Vector3()

  let jumpT = -1
  const tmp = new THREE.Vector3()

  const update = (t: number, dt: number, speed: number, camera: THREE.Camera) => {
    // Flotar y, si salta, un brinco con giro.
    let lift = Math.sin(t * 2.2) * 0.25
    let spin = 0
    if (jumpT >= 0) {
      jumpT += dt
      const u = Math.min(jumpT / 1.1, 1)
      lift += Math.sin(u * Math.PI) * 6
      spin = u * Math.PI * 2
      if (u >= 1) jumpT = -1
    }
    body.position.y = lift
    body.rotation.y = spin
    body.rotation.x = Math.min(speed * 0.02, 0.35)
    // Ojos hacia la cámara.
    camera.getWorldPosition(tmp)
    for (const e of eyes) {
      const local = e.worldToLocal(tmp.clone()).normalize()
      e.children[1].position.set(local.x * 0.28, local.y * 0.28, 0.3)
    }
    // Patas: salen de debajo de la cabeza, en corro, y ondulan.
    const trail = Math.min(speed / 40, 1)
    let n = 0
    for (let l = 0; l < LEGS; l++) {
      const a = (l / LEGS) * Math.PI * 2 + Math.PI / LEGS
      const dirX = Math.cos(a)
      const dirZ = Math.sin(a)
      let x = dirX * 1.3
      let y = 1.2
      let z = dirZ * 1.3
      for (let k = 0; k < SEGS; k++) {
        const f = k / (SEGS - 1)
        const wave = Math.sin(t * 3.2 - k * 0.55 + l * 0.8)
        const out = 0.55 + 0.25 * (1 - f)
        x += dirX * out + wave * 0.12 * -dirZ
        z += dirZ * out + wave * 0.12 * dirX - trail * 0.45
        y += -0.32 + f * 0.24 + wave * 0.08 + Math.sin(f * Math.PI) * -0.1
        // Al nadar rápido las patas se recogen hacia atrás.
        if (trail > 0) {
          x *= 1 - trail * 0.06
        }
        const r = 0.5 * (1 - f * 0.72)
        p.set(x, Math.max(y, -0.8), z)
        s.setScalar(r)
        m.compose(p, q, s)
        legs.setMatrixAt(n++, m)
      }
    }
    legs.instanceMatrix.needsUpdate = true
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
