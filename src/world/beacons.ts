import * as THREE from 'three'

/**
 * Marca de cada parada: una columna de luz que sube del suelo, un anillo que
 * late en el terreno y un punto brillante en la base. Sobria, como en un mapa
 * moderno; la de la parada actual brilla más.
 */

export interface Beacon {
  group: THREE.Group
  /** Malla invisible y gruesa para pinchar con facilidad. */
  hit: THREE.Mesh
  update: (t: number, active: boolean) => void
}

const columnMat = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color('#ffd9a8') }, uStrength: { value: 0.5 } },
    vertexShader: /* glsl */ `
      varying float vY;
      varying vec3 vN;
      varying vec3 vView;
      void main() {
        vY = uv.y;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vView = normalize(cameraPosition - w.xyz);
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uStrength;
      varying float vY;
      varying vec3 vN;
      varying vec3 vView;
      void main() {
        // Más intensa abajo, se desvanece hacia arriba y en los bordes del cilindro.
        float edge = pow(abs(dot(normalize(vN), normalize(vView))), 1.6);
        float a = (1.0 - vY) * (1.0 - vY) * edge * uStrength;
        gl_FragColor = vec4(uColor * a, a);
      }
    `,
  })

export function buildBeacon(height: number): Beacon {
  const group = new THREE.Group()
  const colMat = columnMat()
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.4, height, 24, 1, true), colMat)
  col.position.y = height / 2
  group.add(col)

  const ringMat = new THREE.MeshBasicMaterial({ color: '#ffd9a8', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.6, 48), ringMat)
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.25
  group.add(ring)

  const core = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff2dc' }))
  core.position.y = 0.6
  group.add(core)

  const light = new THREE.PointLight('#ffcf9a', 0, 40, 1.8)
  light.position.y = 2
  group.add(light)

  const hit = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, height * 0.8, 8), new THREE.MeshBasicMaterial({ visible: false }))
  hit.position.y = height * 0.4
  group.add(hit)

  const update = (t: number, active: boolean) => {
    const target = active ? 0.55 : 0.22
    const u = colMat.uniforms.uStrength
    u.value += (target - u.value) * 0.08
    const pulse = (t * 0.6) % 1
    const s = 1 + pulse * (active ? 3.2 : 1.8)
    ring.scale.setScalar(s)
    ringMat.opacity = (1 - pulse) * (active ? 0.8 : 0.4)
    light.intensity = active ? 8 : 0
  }

  return { group, hit, update }
}
