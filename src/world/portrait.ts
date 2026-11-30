import * as THREE from 'three'
import { buildPulpillo } from './pulpillo3d'

/**
 * Retrato del Pulpillo 3D (el mismo del viaje) para la insignia y el icono de la
 * pestaña. Se dibuja una sola vez en un lienzo aparte y se guarda como imagen.
 */
let cached: Promise<string> | null = null

export function pulpilloPortrait(size = 192): Promise<string> {
  if (cached) return cached
  cached = new Promise((resolve) => {
    // Se espera a que el navegador esté libre para no frenar la carga del mapa.
    const run = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = size
        const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true })
        renderer.setClearColor(0x000000, 0)
        renderer.outputColorSpace = THREE.SRGBColorSpace
        renderer.toneMapping = THREE.ACESFilmicToneMapping
        renderer.toneMappingExposure = 1.05
        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100)
        scene.add(new THREE.HemisphereLight('#ffe6d2', '#20384f', 1.6))
        const key = new THREE.DirectionalLight('#fff1e0', 2.6)
        key.position.set(4, 8, 9)
        scene.add(key)
        const rim = new THREE.DirectionalLight('#8fd0ff', 1.4)
        rim.position.set(-6, 4, -6)
        scene.add(rim)
        const pulp = buildPulpillo()
        scene.add(pulp.group)
        camera.position.set(0, 4.2, 14)
        pulp.update(1.3, 0.016, 0, camera)
        // Encuadre: cabeza y brazos centrados.
        const box = new THREE.Box3().setFromObject(pulp.group)
        const c = box.getCenter(new THREE.Vector3())
        const s = box.getSize(new THREE.Vector3())
        const r = Math.max(s.x, s.y) * 0.5
        const dist = r / Math.tan(THREE.MathUtils.degToRad(15)) * 1.02
        camera.position.set(c.x, c.y + dist * 0.28, c.z + dist)
        camera.lookAt(c)
        pulp.update(1.3, 0.016, 0, camera)
        renderer.render(scene, camera)
        const url = canvas.toDataURL('image/png')
        renderer.dispose()
        renderer.forceContextLoss()
        resolve(url)
      } catch {
        resolve('')
      }
    }
    if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 1500 })
    else setTimeout(run, 300)
  })
  return cached
}

/** El icono de la pestaña pasa a ser el mismo retrato. */
export function setPortraitFavicon() {
  void pulpilloPortrait().then((url) => {
    if (!url) return
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (!link) {
      link = document.createElement('link')
      link.rel = 'icon'
      document.head.appendChild(link)
    }
    link.type = 'image/png'
    link.href = url
  })
}
