import * as THREE from 'three'
import { MAP_H, MAP_W } from '../galiciaGeo'

/**
 * El mar: olas en el vértice, color según la profundidad (turquesa donde hay
 * poco fondo, azul marino mar adentro), espuma en la orilla, reflejo del sol y
 * del cielo según el ángulo de la mirada. Usa la niebla de la escena.
 */
export function buildSea(heightTex: THREE.Texture, edgeMask: THREE.Texture, sunDir: THREE.Vector3, quality: number) {
  const size = 3200
  // La superficie es plana: a esta escala (1 unidad ≈ 260 m) las olas no se ven
  // como relieve; el oleaje se hace en la normal, en el fragmento.
  const seg = Math.max(8, Math.round(24 * quality))
  const geo = new THREE.PlaneGeometry(size, size, seg, seg)
  geo.rotateX(-Math.PI / 2)
  const uniforms = THREE.UniformsUtils.merge([
    THREE.UniformsLib.fog,
    {
      uTime: { value: 0 },
      uHeight: { value: heightTex },
      uEdge: { value: edgeMask },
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
      varying vec3 vWorld;
      #include <fog_pars_vertex>
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vec4 mvPosition = viewMatrix * world;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uHeight;
      uniform sampler2D uEdge;
      uniform vec2 uMap;
      uniform vec3 uSun;
      uniform vec3 uShallow;
      uniform vec3 uMid;
      uniform vec3 uDeep;
      uniform vec3 uSky;
      uniform vec3 uZenith;
      uniform float uTime;
      uniform float uCalm;
      varying vec3 vWorld;
      #include <fog_pars_fragment>

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      // Ruido suave con su gradiente (para sacar la normal sin bandas).
      vec3 noiseD(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        vec2 du = 6.0 * f * (1.0 - f);
        float a = hash(i), b = hash(i + vec2(1.0, 0.0)), c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
        float v = a + (b - a) * u.x + (c - a) * u.y + (a - b - c + d) * u.x * u.y;
        vec2 g = du * vec2(b - a + (a - b - c + d) * u.y, c - a + (a - b - c + d) * u.x);
        return vec3(v, g);
      }
      // Oleaje: varias capas que se mueven despacio en direcciones distintas.
      // Cada capa se apaga cuando es más fina que un píxel (si no, centellea).
      vec2 swell(vec2 p, float t, float px) {
        vec2 g = vec2(0.0);
        float amp = 1.0;
        float freq = 0.55;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        vec2 drift = vec2(0.09, 0.05);
        for (int k = 0; k < 5; k++) {
          float fade = 1.0 - smoothstep(0.25, 0.6, px * freq);
          g += noiseD(p * freq + drift * t * (1.0 + float(k) * 0.35)).yz * amp * freq * fade;
          p = rot * p;
          drift = vec2(-drift.y, drift.x) * 1.15;
          amp *= 0.5;
          freq *= 2.1;
        }
        return g;
      }

      void main() {
        vec2 uv = (vWorld.xz + uMap * 0.5) / uMap;
        float ground = -30.0;
        float edge = 0.0;
        if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) {
          ground = texture2D(uHeight, uv).r * 80.0 - 40.0;
          edge = texture2D(uEdge, vec2(uv.x, 1.0 - uv.y)).g; // el lienzo va con flipY
        }
        // Fuera del contorno del mapa, mar abierto (sin orillas falsas).
        ground = mix(-30.0, ground, edge);
        float depth = clamp(-ground, 0.0, 40.0);
        // Turquesa solo pegado a la costa; la plataforma se oscurece poco a poco.
        vec3 col = mix(uShallow, uMid, smoothstep(0.0, 0.18, depth));
        col = mix(col, uDeep, smoothstep(0.15, 1.6, depth));

        vec3 viewDir = normalize(cameraPosition - vWorld);
        float t = uTime * (1.0 - uCalm);
        float px = length(fwidth(vWorld.xz));
        vec2 g = swell(vWorld.xz, t, px);
        // Menos oleaje en aguas someras y protegidas (rías), más mar adentro.
        float strength = mix(0.07, 0.14, smoothstep(0.2, 2.0, depth));
        vec3 n = normalize(vec3(-g.x * strength, 1.0, -g.y * strength));

        float fres = 0.02 + 0.98 * pow(1.0 - max(dot(n, viewDir), 0.0), 5.0);
        vec3 r = reflect(-viewDir, n);
        vec3 skyCol = mix(uSky, uZenith, smoothstep(0.02, 0.5, r.y));
        col = mix(col, skyCol, clamp(fres, 0.0, 0.8));
        // Brillo del sol: un punto fino y un halo amplio que se rompe con el oleaje.
        vec3 h = normalize(viewDir + uSun);
        float nh = max(dot(n, h), 0.0);
        col += vec3(1.0, 0.85, 0.65) * (pow(nh, 400.0) * 0.9 + pow(nh, 40.0) * 0.08);

        // Espuma en la orilla: a manchas que vienen y van, no en franjas.
        float shore = smoothstep(0.09, 0.0, depth);
        float foamN = noiseD(vWorld.xz * 2.2 + vec2(t * 0.15, -t * 0.1)).x * 0.6 + noiseD(vWorld.xz * 5.0 - vec2(t * 0.2, t * 0.12)).x * 0.4;
        float pulse = 0.5 + 0.5 * sin(t * 0.8 - depth * 40.0);
        float foam = shore * smoothstep(0.35, 0.75, foamN * (0.6 + 0.4 * pulse) + shore * 0.3);
        col = mix(col, vec3(0.9, 0.94, 0.95), foam * 0.5);

        float alpha = mix(0.6, 1.0, smoothstep(0.0, 0.15, depth));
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
