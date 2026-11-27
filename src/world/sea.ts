import * as THREE from 'three'
import { MAP_H, MAP_W } from '../galiciaGeo'

/**
 * El mar: olas en el vértice, color según la profundidad (turquesa donde hay
 * poco fondo, azul marino mar adentro), espuma en la orilla, reflejo del sol y
 * del cielo según el ángulo de la mirada. Usa la niebla de la escena.
 */
export function buildSea(heightTex: THREE.Texture, sunDir: THREE.Vector3, quality: number) {
  const size = 3200
  const seg = Math.round(220 * quality)
  const geo = new THREE.PlaneGeometry(size, size, seg, seg)
  geo.rotateX(-Math.PI / 2)
  const uniforms = THREE.UniformsUtils.merge([
    THREE.UniformsLib.fog,
    {
      uTime: { value: 0 },
      uHeight: { value: heightTex },
      uMap: { value: new THREE.Vector2(MAP_W, MAP_H) },
      uSun: { value: sunDir.clone().normalize() },
      uShallow: { value: new THREE.Color('#3b8f8c') },
      uMid: { value: new THREE.Color('#174f63') },
      uDeep: { value: new THREE.Color('#0a2638') },
      uSky: { value: new THREE.Color('#e7b896') },
      uZenith: { value: new THREE.Color('#5b7aa6') },
      uCalm: { value: 0 },
    },
  ])
  const mat = new THREE.ShaderMaterial({
    uniforms,
    fog: true,
    transparent: true,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uCalm;
      varying vec3 vWorld;
      varying vec3 vNormal;
      #include <fog_pars_vertex>
      float wave(vec2 p, vec2 d, float f, float s) { return sin(dot(p, d) * f + uTime * s); }
      void main() {
        vec3 p = position;
        float a = (1.0 - uCalm) * 0.15;
        float h = (wave(p.xz, vec2(0.8, 0.6), 0.05, 1.1) * 0.35 + wave(p.xz, vec2(-0.5, 0.86), 0.09, 1.7) * 0.18 + wave(p.xz, vec2(0.2, -1.0), 0.17, 2.3) * 0.08) * a;
        p.y += h;
        float e = 0.5;
        float hx = (wave(p.xz + vec2(e, 0.0), vec2(0.8, 0.6), 0.05, 1.1) * 0.35 + wave(p.xz + vec2(e, 0.0), vec2(-0.5, 0.86), 0.09, 1.7) * 0.18) * a;
        float hz = (wave(p.xz + vec2(0.0, e), vec2(0.8, 0.6), 0.05, 1.1) * 0.35 + wave(p.xz + vec2(0.0, e), vec2(-0.5, 0.86), 0.09, 1.7) * 0.18) * a;
        vNormal = normalize(vec3(h - hx, e, h - hz));
        vec4 world = modelMatrix * vec4(p, 1.0);
        vWorld = world.xyz;
        vec4 mvPosition = viewMatrix * world;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uHeight;
      uniform vec2 uMap;
      uniform vec3 uSun;
      uniform vec3 uShallow;
      uniform vec3 uMid;
      uniform vec3 uDeep;
      uniform vec3 uSky;
      uniform vec3 uZenith;
      uniform float uTime;
      varying vec3 vWorld;
      varying vec3 vNormal;
      #include <fog_pars_fragment>
      void main() {
        vec2 uv = (vWorld.xz + uMap * 0.5) / uMap;
        float ground = -30.0;
        if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) ground = texture2D(uHeight, uv).r * 80.0 - 40.0;
        float depth = clamp(-ground, 0.0, 40.0);
        vec3 col = mix(uShallow, uMid, smoothstep(0.0, 0.45, depth));
        col = mix(col, uDeep, smoothstep(0.45, 1.5, depth));
        vec3 viewDir = normalize(cameraPosition - vWorld);
        // Ondulación fina (solo en la normal): la superficie no es un espejo liso.
        vec2 q = vWorld.xz * 1.3;
        vec3 ripple = vec3(sin(q.x * 1.7 + uTime * 1.9) + sin(q.x * 3.1 - q.y * 2.3 + uTime * 2.6) * 0.5, 0.0, cos(q.y * 1.9 - uTime * 1.6) + cos(q.y * 3.7 + q.x * 1.3 + uTime * 2.2) * 0.5) * 0.06;
        // A lo lejos la ondulación se apaga (si no, dibuja un patrón de cuadros).
        float camDist = length(cameraPosition - vWorld);
        vec3 n = normalize(vNormal + ripple * 0.5 * smoothstep(140.0, 30.0, camDist));
        float fres = 0.02 + 0.98 * pow(1.0 - max(dot(n, viewDir), 0.0), 5.0);
        // Reflejo del cielo: horizonte cálido, cénit azul.
        vec3 r = reflect(-viewDir, n);
        vec3 skyCol = mix(uSky, uZenith, smoothstep(0.02, 0.5, r.y));
        col = mix(col, skyCol, clamp(fres, 0.0, 0.85));
        vec3 h = normalize(viewDir + uSun);
        float spec = pow(max(dot(n, h), 0.0), 180.0);
        col += vec3(1.0, 0.85, 0.65) * spec * 0.8;
        // Espuma donde el fondo casi toca la superficie.
        float foam = smoothstep(0.07, 0.0, depth) * (0.55 + 0.45 * sin(uTime * 2.0 + vWorld.x * 2.0 + vWorld.z * 1.4));
        col = mix(col, vec3(0.9, 0.94, 0.95), foam * 0.45);
        float alpha = mix(0.55, 0.96, smoothstep(0.0, 0.6, depth));
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  })
  const mesh = new THREE.Mesh(geo, mat)
  mesh.renderOrder = 2
  return { mesh, uniforms: mat.uniforms }
}

/** Cielo de atardecer: degradado de azul arriba a naranja en el horizonte, con el sol. */
export function buildSky(sunDir: THREE.Vector3) {
  const geo = new THREE.SphereGeometry(2600, 32, 16)
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSun: { value: sunDir.clone().normalize() },
      uTop: { value: new THREE.Color('#0d2346') },
      uMid: { value: new THREE.Color('#41598a') },
      uHorizon: { value: new THREE.Color('#f3a875') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSun;
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      varying vec3 vDir;
      void main() {
        float y = vDir.y;
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.25, y));
        col = mix(col, uTop, smoothstep(0.25, 0.8, y));
        float s = max(dot(vDir, normalize(uSun)), 0.0);
        col += vec3(1.0, 0.75, 0.45) * pow(s, 600.0) * 2.5 + vec3(1.0, 0.6, 0.35) * pow(s, 8.0) * 0.35;
        if (y < 0.0) col = mix(uHorizon, vec3(0.05, 0.12, 0.2), smoothstep(0.0, -0.2, y));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  })
  return new THREE.Mesh(geo, mat)
}
