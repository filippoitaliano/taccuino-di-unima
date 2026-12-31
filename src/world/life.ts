// Everything that moves on the scale model without being a Pokémon: sea, wind, street lamps, paper boats and flocks.
import * as THREE from 'three'
import { PLACES } from '../data/places'
import { DOMAIN, H, W, seaField, onStage, elevation } from './terrain'

export interface Clock { uT: { value: number }; uNight: { value: number } }
const NOISE = 'float hq(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float rq(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hq(i),hq(i+vec2(1,0)),f.x),mix(hq(i+vec2(0,1)),hq(i+vec2(1,1)),f.x),f.y);}'

export function animateSea(m: THREE.MeshStandardMaterial, o: Clock) {
  const field = { value: seaField() }
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, o, { uField: field })
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vQ = (modelMatrix * vec4(position,1.)).xyz;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vQ; uniform float uT, uNight; uniform sampler2D uField; ${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float depth = texture2D(uField, vec2((vQ.x + ${(W / 2 - DOMAIN.X0).toFixed(1)}) / ${DOMAIN.DW}., (vQ.z + ${(H / 2 - DOMAIN.Y0).toFixed(1)}) / ${DOMAIN.DH}.)).r;
        float wave = rq(vQ.xz * .33 + vec2(uT * .11, uT * .07)) + .5 * rq(vQ.xz * .9 - vec2(uT * .16, 0.));
        vec3 shore = mix(diffuseColor.rgb, vec3(.36, .86, .8), .6 - .42 * uNight), broad = diffuseColor.rgb * vec3(.7, .84, .93);
        diffuseColor.rgb = mix(shore, broad, smoothstep(0., .75, depth)) * (.9 + wave * .13);
        float crest = smoothstep(.55, .98, sin(depth * 34. + uT * 1.05 + wave * 3.4)) * (1. - smoothstep(.02, .4, depth));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), crest * .55 * (1. - .6 * uNight));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec2 g = vQ.xz * 2.2, c = floor(g); float h = hq(c); vec2 f = fract(g) - .5; totalEmissiveRadiance += vec3(1., .96, .86) * step(.965, h) * pow(max(0., sin(uT * 1.7 + h * 900.)), 14.) * smoothstep(.3, .0, abs(f.x) + abs(f.y)) * (2.2 - 1.2 * uNight); }`)
  }
}
/** Wind: the higher a point is, the more it sways. */
export function blowOn(m: THREE.Material, o: Clock, strength: number) {
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, o); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>\n { vec3 b = instanceMatrix[3].xyz; float v = sin(uT * 1.5 + b.x * .42 + b.z * .3) + .5 * sin(uT * 3.1 + b.x * 1.7); transformed.xz += vec2(1., .55) * v * position.y * position.y * ${strength.toFixed(3)}; }`) }
}
export function tuft(): THREE.BufferGeometry {
  const p: number[] = []; for (let i = 0; i < 5; i++) { const a = i * 1.257, c = Math.cos(a), s = Math.sin(a), x = c * 0.1, z = s * 0.1, h = 0.42 + (i % 3) * 0.13; p.push(x - s * 0.055, 0, z + c * 0.055, x + s * 0.055, 0, z - c * 0.055, x + c * 0.16, h, z + s * 0.16) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); return g
}

/** Street lamps: a warm halo along the road, on only at night and only in towns already discovered. */
export class Streetlights {
  o: THREE.Points; private loc: number[] = []; private a: THREE.BufferAttribute
  constructor(or: Clock) {
    const p: number[] = []; PLACES.forEach((l, i) => { if (l.k !== 'city') return; for (let k = 0; k < 16; k++) { const a = k * 2.399, r = 0.9 + Math.sqrt(k / 16) * 4.6, x = l.x + Math.cos(a) * r, y = l.y + Math.sin(a) * r * 0.86, q = elevation(x, y); if (q > 0) { const v = onStage(x, y, q + 0.42); p.push(v.x, v.y, v.z); this.loc.push(i) } } })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); this.a = new THREE.BufferAttribute(new Float32Array(this.loc.length), 1); g.setAttribute('on', this.a)
    this.o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...or, uH: { value: 800 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float on; uniform float uT, uNight, uH; varying float vA; void main(){ vec4 m = modelViewMatrix * vec4(position,1.); vA = on * uNight * (.86 + .14 * sin(uT * 3. + position.x * 9.)); gl_PointSize = uH * 2.7 / -m.z; gl_Position = projectionMatrix * m; }',
      fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = pow(max(0., 1. - d), 2.4) * .5 + smoothstep(.16, .06, d) * 1.6; gl_FragColor = vec4(vec3(1., .72, .36) * a * vA, 1.); }' })); this.o.frustumCulled = false
  }
  step(opensUp: Float32Array, h: number) { this.loc.forEach((l, i) => this.a.setX(i, opensUp[l] > 0.95 ? 1 : 0)); this.a.needsUpdate = true; (this.o.material as THREE.ShaderMaterial).uniforms.uH.value = h }
}
/** Little paper boats and flocks. */
export class Comings {
  g = new THREE.Group(); private boats: { o: THREE.Group; x: number; y: number; tx: number; ty: number; f: number; r: number }[] = []; private flock: THREE.InstancedMesh; private M = new THREE.Matrix4(); private Q = new THREE.Quaternion(); private E = new THREE.Euler()
  constructor() {
    const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, flatShading: true, side: THREE.DoubleSide }), red = new THREE.MeshStandardMaterial({ color: '#e0402f', roughness: 0.95, flatShading: true, side: THREE.DoubleSide })
    const tri = (p: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g }
    const hull = tri([1.1, .55, 0, .5, 0, .28, -.5, 0, .28, 1.1, .55, 0, -.5, 0, .28, -1.1, .55, 0, 1.1, .55, 0, -.5, 0, -.28, .5, 0, -.28, 1.1, .55, 0, -1.1, .55, 0, -.5, 0, -.28, .5, 0, .28, .5, 0, -.28, -.5, 0, -.28, .5, 0, .28, -.5, 0, -.28, -.5, 0, .28]), sail = tri([.42, .3, .05, -.42, .3, .05, 0, 1.15, 0, .42, .3, -.05, 0, 1.15, 0, -.42, .3, -.05])
    for (const [i, [x, y]] of [[66, 106], [54, 104], [110, 110], [152, 62], [150, 78], [148, 28], [58, 74]].entries()) { if (elevation(x, y) > 0) continue; const o = new THREE.Group(), a = new THREE.Mesh(hull, white), b = new THREE.Mesh(sail, i % 2 ? white : red); a.castShadow = b.castShadow = true; o.add(a, b); this.g.add(o); this.boats.push({ o, x, y, tx: x, ty: y, f: i * 1.7, r: 0 }) }
    this.flock = new THREE.InstancedMesh(tri([0, 0, .16, 0, 0, -.12, .62, .3, -.1, 0, 0, .16, -.62, .3, -.1, 0, 0, -.12]), white, 22); this.flock.castShadow = true; this.flock.frustumCulled = false; this.g.add(this.flock)
  }
  step(dt: number, t: number, center: THREE.Vector3, night: number) {
    for (const b of this.boats) {
      const dx = b.tx - b.x, dy = b.ty - b.y, L = Math.hypot(dx, dy)
      if (L < 0.3) { const a = Math.random() * 6.28, r = 5 + Math.random() * 12, X = b.x + Math.cos(a) * r, Y = b.y + Math.sin(a) * r; let ok = X > -6 && X < W + 6 && Y > -6 && Y < H + 6; for (let i = 1; ok && i <= 12; i++) if (elevation(b.x + (X - b.x) * i / 11, b.y + (Y - b.y) * i / 11) > 0) ok = false; if (ok) { b.tx = X; b.ty = Y } }
      else { const v = Math.min(L, dt * 0.75), a = -Math.atan2(dy, dx); let d = a - b.r; d = Math.atan2(Math.sin(d), Math.cos(d)); b.r += d * Math.min(1, dt * 1.2); b.x += Math.cos(b.r) * v; b.y -= Math.sin(b.r) * v; if (elevation(b.x, b.y) > 0) { b.x -= Math.cos(b.r) * v * 2; b.y += Math.sin(b.r) * v * 2; b.tx = b.x; b.ty = b.y } if (L < 1.2) { b.tx = b.x; b.ty = b.y } }
      b.o.position.copy(onStage(b.x, b.y, -0.06 + Math.sin(t * 1.3 + b.f) * 0.05)); b.o.rotation.set(Math.sin(t * 1.1 + b.f) * 0.07, b.r, Math.sin(t * 0.9 + b.f) * 0.05)
    }
    this.flock.visible = night < 0.6
    for (let i = 0; i < 22; i++) { const s = i < 13 ? 0 : 1, k = s ? i - 13 : i, a = t * (s ? -0.13 : 0.1) + s * 2.6, R = s ? 30 : 21, side = (k % 2 ? 1 : -1) * Math.ceil(k / 2), cx = Math.cos(a), cz = Math.sin(a), dir = s ? -1 : 1, recoil = Math.ceil(k / 2) * 0.95
      const x = center.x + cx * (R + side * 0.8) + cz * recoil * dir, z = center.z + cz * (R + side * 0.8) * 0.8 - cx * recoil * dir, y = 11.5 + s * 3 + Math.sin(t * 0.7 + i) * 0.4
      this.flock.setMatrixAt(i, this.M.compose(new THREE.Vector3(x, y, z), this.Q.setFromEuler(this.E.set(0, -a + (dir > 0 ? 0 : Math.PI), 0)), new THREE.Vector3(1, Math.sin(t * 7.5 + i * 1.3) * 1.25, 1))) }
    this.flock.instanceMatrix.needsUpdate = true
  }
}
