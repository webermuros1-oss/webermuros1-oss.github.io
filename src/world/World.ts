import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { STOPS } from '../tourData'
import { buildLandmark, type Landmark } from './landmarks'
import { buildPulpillo, type Pulpillo3D } from './pulpillo3d'
import { buildSea, buildSky } from './sea'
import { buildTerrain, toWorld, type Terrain } from './terrain'

/**
 * El mundo 3D del viaje: Galicia con relieve, el mar, el cielo de atardecer,
 * los monumentos de cada parada y Pulpillo. La cámara tiene cuatro modos:
 *  - overview: Galicia entera, girando despacio.
 *  - travel: detrás de Pulpillo mientras nada por la ruta del mar.
 *  - arrive: de la persecución a la vista de la parada.
 *  - stop: en la parada; el usuario puede girar y acercar (OrbitControls).
 */

type Mode = 'overview' | 'travel' | 'arrive' | 'stop'

// Ruta completa por mar y el punto de llegada a cada parada.
const GLOBAL: THREE.Vector3[] = []
const ARRIVAL: number[] = []
STOPS.forEach((s) => {
  s.route.forEach((p, k) => {
    const v = toWorld(p[0], p[1])
    const last = GLOBAL[GLOBAL.length - 1]
    if (k === 0 && last && last.distanceTo(v) < 0.01) return
    GLOBAL.push(v)
  })
  ARRIVAL.push(GLOBAL.length - 1)
})

const SUN_DIR = new THREE.Vector3(-0.75, 0.32, 0.45).normalize()
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

export interface WorldEvents {
  onPick: (i: number) => void
  onPulpillo: () => void
  onArrive: (i: number) => void
}

export class World {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera: THREE.PerspectiveCamera
  private controls: OrbitControls
  private clock = new THREE.Clock()
  private terrain: Terrain
  private seaU: Record<string, THREE.IUniform>
  private sun: THREE.DirectionalLight
  private landmarks: Landmark[] = []
  private anchors: THREE.Vector3[] = []
  private looks: THREE.Vector3[] = []
  private camSpots: THREE.Vector3[] = []
  private pulp: Pulpillo3D
  private labels: (HTMLElement | null)[] = []
  private mode: Mode = 'overview'
  private current = 0
  private curve: THREE.CatmullRomCurve3 | null = null
  private travelT = 0
  private travelDur = 1
  private arriveT = 0
  private camFrom = new THREE.Vector3()
  private lookFrom = new THREE.Vector3()
  private look = new THREE.Vector3()
  private speed = 0
  private raf = 0
  private disposed = false
  private down = { x: 0, y: 0, t: 0 }
  private ray = new THREE.Raycaster()
  private events: WorldEvents
  private resolveTravel: (() => void) | null = null
  private canvas: HTMLCanvasElement
  private ro: ResizeObserver

  constructor(canvas: HTMLCanvasElement, events: WorldEvents) {
    this.canvas = canvas
    this.events = events
    const small = Math.min(window.innerWidth, window.innerHeight) < 700
    const quality = small ? 0.55 : 1
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75))
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.shadowMap.enabled = !small
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap

    this.camera = new THREE.PerspectiveCamera(45, 1, 0.5, 6000)
    this.camera.position.set(-260, 820, 760)
    this.scene.fog = new THREE.Fog('#c98d73', 900, 2700)

    // Luz de atardecer desde el oeste, cielo y rebote del mar.
    this.scene.add(new THREE.HemisphereLight('#bcd4ff', '#2b2a22', 0.9))
    this.sun = new THREE.DirectionalLight('#ffd2a6', 2.6)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    const sc = this.sun.shadow.camera
    sc.left = -80
    sc.right = 80
    sc.top = 80
    sc.bottom = -80
    sc.near = 10
    sc.far = 600
    this.sun.shadow.bias = -0.0005
    this.scene.add(this.sun, this.sun.target)

    this.scene.add(buildSky(SUN_DIR))
    this.terrain = buildTerrain(quality)
    this.scene.add(this.terrain.mesh)
    const sea = buildSea(this.terrain.heightTex, SUN_DIR, quality)
    this.seaU = sea.uniforms
    this.scene.add(sea.mesh)

    // Monumentos: en tierra, mirando al mar (las bateas, en el agua).
    STOPS.forEach((s, i) => {
      const pin = toWorld(s.pin[0], s.pin[1])
      const seaPt = GLOBAL[ARRIVAL[i]]
      const toSea = seaPt.clone().sub(pin).setY(0).normalize()
      const isWater = s.kind === 'integrations'
      const base = isWater ? seaPt.clone().lerp(pin, 0.35) : pin
      const ground = isWater ? 0 : this.terrain.heightAt(base.x, base.z)
      const lm = buildLandmark(s.kind, ground)
      lm.group.position.set(base.x, 0, base.z)
      lm.group.rotation.y = Math.atan2(toSea.x, toSea.z)
      lm.group.userData.stop = i
      this.scene.add(lm.group)
      this.landmarks.push(lm)
      const look = new THREE.Vector3(base.x, lm.focusY, base.z)
      this.looks.push(look)
      this.anchors.push(new THREE.Vector3(base.x, lm.focusY + 10, base.z))
      // Cámara: sobre el mar, un poco de lado, mirando al monumento con Pulpillo delante.
      const side = new THREE.Vector3(-toSea.z, 0, toSea.x)
      this.camSpots.push(look.clone().add(toSea.clone().multiplyScalar(82)).add(side.multiplyScalar(30)).setY(look.y + 34))
    })

    this.pulp = buildPulpillo()
    this.pulp.group.position.copy(GLOBAL[ARRIVAL[0]])
    this.pulp.group.scale.setScalar(1.25)
    this.scene.add(this.pulp.group)

    this.controls = new OrbitControls(this.camera, canvas)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.08
    this.controls.minDistance = 25
    this.controls.maxDistance = 1300
    this.controls.maxPolarAngle = Math.PI * 0.47
    this.controls.target.set(-210, 0, 40)
    this.controls.autoRotate = true
    this.controls.autoRotateSpeed = 0.12
    this.look.copy(this.controls.target)

    canvas.addEventListener('pointerdown', this.onDown)
    canvas.addEventListener('pointerup', this.onUp)
    this.ro = new ResizeObserver(this.resize)
    this.ro.observe(canvas)
    this.resize()
    this.loop()
  }

  setLabels(els: (HTMLElement | null)[]) {
    this.labels = els
  }

  /** Galicia entera desde arriba (la pantalla de inicio). */
  overview() {
    this.mode = 'overview'
    this.controls.enabled = true
    this.controls.autoRotate = !this.calm()
    this.controls.target.set(-60, 0, 40)
    this.camera.position.set(-60, 900, 860)
  }

  /** Pulpillo nada hasta la parada i por la ruta del mar; la promesa se cumple al llegar. */
  travelTo(i: number): Promise<void> {
    this.resolveTravel?.()
    const from = this.current
    const start = this.pulp.group.position.clone().setY(0)
    let pts: THREE.Vector3[]
    if (i === from) pts = [start, GLOBAL[ARRIVAL[i]]]
    else {
      const a = ARRIVAL[from]
      const b = ARRIVAL[i]
      const seg = a <= b ? GLOBAL.slice(a, b + 1) : GLOBAL.slice(b, a + 1).reverse()
      pts = [start, ...seg.slice(1)]
    }
    if (pts.length < 2 || pts[0].distanceTo(pts[pts.length - 1]) < 1) pts = [start, start.clone().add(new THREE.Vector3(0.5, 0, 0.5)), GLOBAL[ARRIVAL[i]]]
    this.curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal')
    const len = this.curve.getLength()
    this.travelDur = this.calm() ? 0.001 : Math.min(Math.max(len / 150, 1.6), 6.5)
    this.travelT = 0
    this.current = i
    this.mode = 'travel'
    this.controls.enabled = false
    this.controls.autoRotate = false
    this.camFrom.copy(this.camera.position)
    this.lookFrom.copy(this.look)
    return new Promise((res) => {
      this.resolveTravel = res
    })
  }

  /** Punto de cámara de la parada; en pantallas verticales, más lejos para que quepa todo. */
  private spot(i: number) {
    const k = this.camera.aspect < 1 ? 1.8 : 1
    return this.looks[i].clone().add(this.camSpots[i].clone().sub(this.looks[i]).multiplyScalar(k))
  }

  private calm() {
    return document.documentElement.classList.contains('calm')
  }

  private framing: 'intro' | 'tour' = 'intro'

  /** Dónde se centra la escena: a la derecha de la tarjeta de inicio, o en el hueco libre durante el viaje. */
  setFraming(f: 'intro' | 'tour') {
    this.framing = f
    this.resize()
  }

  private resize = () => {
    const r = this.canvas.getBoundingClientRect()
    const w = Math.max(r.width, 1)
    const h = Math.max(r.height, 1)
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    // Se dibuja un trozo de una vista más grande para mover el centro de la escena
    // al hueco que dejan los paneles.
    if (w < h) {
      // Vertical (móvil): la escena, en la mitad de arriba.
      const k = this.framing === 'tour' ? 1.5 : 1.35
      this.camera.aspect = w / (h * k)
      this.camera.setViewOffset(w, h * k, 0, h * (k - 1), w, h)
    } else if (w > 900) {
      const k = 1.32
      // En el viaje, además, algo más arriba para no quedar detrás del narrador.
      const kv = this.framing === 'tour' ? 1.2 : 1
      this.camera.aspect = (w * k) / (h * kv)
      this.camera.setViewOffset(w * k, h * kv, this.framing === 'tour' ? w * (k - 1) : 0, h * (kv - 1), w, h)
    } else {
      this.camera.clearViewOffset()
    }
    this.camera.updateProjectionMatrix()
  }

  private onDown = (e: PointerEvent) => {
    this.down = { x: e.clientX, y: e.clientY, t: performance.now() }
  }

  private onUp = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) > 6 || performance.now() - this.down.t > 600) return
    const r = this.canvas.getBoundingClientRect()
    const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    this.ray.setFromCamera(ndc, this.camera)
    if (this.ray.intersectObject(this.pulp.group, true).length) {
      this.pulp.jump()
      this.events.onPulpillo()
      return
    }
    for (const lm of this.landmarks) {
      if (this.ray.intersectObject(lm.group, true).length) {
        this.events.onPick(lm.group.userData.stop as number)
        return
      }
    }
  }

  private loop = () => {
    if (this.disposed) return
    this.raf = requestAnimationFrame(this.loop)
    const dt = Math.min(this.clock.getDelta(), 0.05)
    const t = this.clock.elapsedTime
    const calm = this.calm()
    this.seaU.uTime.value = calm ? 0 : t
    this.seaU.uCalm.value = calm ? 1 : 0
    const k = 1 - Math.exp(-dt * 2.6)
    const pg = this.pulp.group

    if (this.mode === 'travel' && this.curve) {
      this.travelT += dt / this.travelDur
      const u = Math.min(this.travelT, 1)
      const e = ease(u)
      const p = this.curve.getPointAt(e)
      const tan = this.curve.getTangentAt(Math.min(e + 0.001, 1)).setY(0).normalize()
      this.speed = (this.curve.getLength() / this.travelDur) * Math.sin(Math.PI * u) * 1.5
      pg.position.set(p.x, 0, p.z)
      pg.rotation.y = Math.atan2(tan.x, tan.z)
      // Cámara de persecución: detrás y por encima; más alta en los viajes largos.
      const lift = 22 + Math.sin(Math.PI * u) * Math.min(this.curve.getLength() * 0.12, 70)
      const want = p.clone().sub(tan.clone().multiplyScalar(40 + lift * 0.5)).setY(lift)
      const wantLook = p.clone().add(tan.clone().multiplyScalar(30)).setY(2)
      const blend = Math.min(u * 4, 1)
      this.camera.position.lerpVectors(this.camFrom, want, blend * 0.9 + 0.1 * k).lerp(want, k)
      this.look.lerpVectors(this.lookFrom, wantLook, blend).lerp(wantLook, k)
      if (u >= 1) {
        this.mode = 'arrive'
        this.arriveT = 0
        this.camFrom.copy(this.camera.position)
        this.lookFrom.copy(this.look)
      }
    } else if (this.mode === 'arrive') {
      this.arriveT += dt / (calm ? 0.001 : 1.6)
      const e = ease(Math.min(this.arriveT, 1))
      this.camera.position.lerpVectors(this.camFrom, this.spot(this.current), e)
      this.look.lerpVectors(this.lookFrom, this.looks[this.current], e)
      this.speed *= 0.9
      if (this.arriveT >= 1) {
        this.mode = 'stop'
        this.controls.target.copy(this.looks[this.current])
        this.controls.enabled = true
        const done = this.resolveTravel
        this.resolveTravel = null
        done?.()
        this.events.onArrive(this.current)
      }
    } else {
      this.speed *= 0.9
      this.controls.update()
      this.look.copy(this.controls.target)
      // En la parada, Pulpillo se vuelve poco a poco hacia la cámara.
      const toCam = Math.atan2(this.camera.position.x - pg.position.x, this.camera.position.z - pg.position.z)
      let d = toCam - pg.rotation.y
      d = Math.atan2(Math.sin(d), Math.cos(d))
      pg.rotation.y += d * k * 0.8
    }
    if (this.mode !== 'stop' && this.mode !== 'overview') this.camera.lookAt(this.look)

    // Sombras centradas en lo que se está mirando.
    this.sun.target.position.copy(this.look)
    this.sun.position.copy(this.look).add(SUN_DIR.clone().multiplyScalar(300))

    this.pulp.update(calm ? 0 : t, dt, this.speed, this.camera)
    for (const lm of this.landmarks) lm.update(calm ? 0 : t)
    this.renderer.render(this.scene, this.camera)
    this.placeLabels()
  }

  private placeLabels() {
    const r = this.canvas.getBoundingClientRect()
    const v = new THREE.Vector3()
    this.anchors.forEach((a, i) => {
      const el = this.labels[i]
      if (!el) return
      v.copy(a).project(this.camera)
      const dist = this.camera.position.distanceTo(a)
      // En una parada solo se ven los sitios cercanos; en la vista general, todos.
      const near = this.mode === 'overview' || dist < 420 || i === this.current
      const visible = near && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 0.92
      el.style.opacity = visible ? String(Math.min(1, Math.max(0.35, 900 / dist))) : '0'
      el.style.pointerEvents = visible ? 'auto' : 'none'
      el.style.transform = `translate(${((v.x + 1) / 2) * r.width}px, ${((1 - v.y) / 2) * r.height}px) translate(-50%, -100%)`
    })
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    this.ro.disconnect()
    this.canvas.removeEventListener('pointerdown', this.onDown)
    this.canvas.removeEventListener('pointerup', this.onUp)
    this.controls.dispose()
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh
      m.geometry?.dispose()
      const mat = m.material as THREE.Material | THREE.Material[] | undefined
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose())
      else mat?.dispose()
    })
    this.renderer.dispose()
  }
}
