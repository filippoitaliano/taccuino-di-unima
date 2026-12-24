// Tutto ciò che si muove sul plastico senza essere un Pokémon: mare, vento, lampioni, barche di carta e stormi.
import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { LUOGHI } from '../data/luoghi'
import { DOMINIO, H, W, campoMare, inScena, quota } from './terreno'

export interface Orologio { uT: { value: number }; uNotte: { value: number } }
const RUMORE = 'float hq(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float rq(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hq(i),hq(i+vec2(1,0)),f.x),mix(hq(i+vec2(0,1)),hq(i+vec2(1,1)),f.x),f.y);}'

export function animaMare(m: THREE.MeshStandardMaterial, o: Orologio) {
  const campo = { value: campoMare() }
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, o, { uCampo: campo })
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vQ = (modelMatrix * vec4(position,1.)).xyz;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vQ; uniform float uT, uNotte; uniform sampler2D uCampo; ${RUMORE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float prof = texture2D(uCampo, vec2((vQ.x + ${(W / 2 - DOMINIO.X0).toFixed(1)}) / ${DOMINIO.DW}., (vQ.z + ${(H / 2 - DOMINIO.Y0).toFixed(1)}) / ${DOMINIO.DH}.)).r;
        float onda = rq(vQ.xz * .33 + vec2(uT * .11, uT * .07)) + .5 * rq(vQ.xz * .9 - vec2(uT * .16, 0.));
        vec3 riva = mix(diffuseColor.rgb, vec3(.36, .86, .8), .6 - .42 * uNotte), largo = diffuseColor.rgb * vec3(.7, .84, .93);
        diffuseColor.rgb = mix(riva, largo, smoothstep(0., .75, prof)) * (.9 + onda * .13);
        float cresta = smoothstep(.55, .98, sin(prof * 34. + uT * 1.05 + onda * 3.4)) * (1. - smoothstep(.02, .4, prof));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), cresta * .55 * (1. - .6 * uNotte));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec2 g = vQ.xz * 2.2, c = floor(g); float h = hq(c); vec2 f = fract(g) - .5; totalEmissiveRadiance += vec3(1., .96, .86) * step(.965, h) * pow(max(0., sin(uT * 1.7 + h * 900.)), 14.) * smoothstep(.3, .0, abs(f.x) + abs(f.y)) * (2.2 - 1.2 * uNotte); }`)
  }
}
/** Vento: più un punto è alto, più oscilla. */
export function ventila(m: THREE.Material, o: Orologio, forza: number) {
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, o); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>\n { vec3 b = instanceMatrix[3].xyz; float v = sin(uT * 1.5 + b.x * .42 + b.z * .3) + .5 * sin(uT * 3.1 + b.x * 1.7); transformed.xz += vec2(1., .55) * v * position.y * position.y * ${forza.toFixed(3)}; }`) }
}
/** Batuffolo: una sfera bozzuta e liscia, per nuvole morbide come ovatta. */
export function batuffolo(): THREE.BufferGeometry {
  const g0 = new THREE.IcosahedronGeometry(1, 2); g0.deleteAttribute('uv'); g0.deleteAttribute('normal'); const g = mergeVertices(g0), p = g.attributes.position, v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const r = 1 + 0.13 * Math.sin(v.x * 5.3 + 1) * Math.sin(v.y * 4.7 + 2) + 0.12 * Math.sin(v.z * 5.9 + v.x * 3.1); v.multiplyScalar(r); if (v.y < 0) v.y *= 0.62; p.setXYZ(i, v.x * 1.25, v.y * 0.7, v.z) }
  g.computeVertexNormals(); return g
}
export function ciuffo(): THREE.BufferGeometry {
  const p: number[] = []; for (let i = 0; i < 5; i++) { const a = i * 1.257, c = Math.cos(a), s = Math.sin(a), x = c * 0.1, z = s * 0.1, h = 0.42 + (i % 3) * 0.13; p.push(x - s * 0.055, 0, z + c * 0.055, x + s * 0.055, 0, z - c * 0.055, x + c * 0.16, h, z + s * 0.16) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); return g
}

/** Lampioni: un alone caldo per strada, acceso solo di notte e solo nelle città scoperte. */
export class Lampioni {
  o: THREE.Points; private loc: number[] = []; private a: THREE.BufferAttribute
  constructor(or: Orologio) {
    const p: number[] = []; LUOGHI.forEach((l, i) => { if (l.k !== 'citta') return; for (let k = 0; k < 16; k++) { const a = k * 2.399, r = 0.9 + Math.sqrt(k / 16) * 4.6, x = l.x + Math.cos(a) * r, y = l.y + Math.sin(a) * r * 0.86, q = quota(x, y); if (q > 0) { const v = inScena(x, y, q + 0.42); p.push(v.x, v.y, v.z); this.loc.push(i) } } })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); this.a = new THREE.BufferAttribute(new Float32Array(this.loc.length), 1); g.setAttribute('acceso', this.a)
    this.o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...or, uH: { value: 800 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float acceso; uniform float uT, uNotte, uH; varying float vA; void main(){ vec4 m = modelViewMatrix * vec4(position,1.); vA = acceso * uNotte * (.86 + .14 * sin(uT * 3. + position.x * 9.)); gl_PointSize = uH * 2.7 / -m.z; gl_Position = projectionMatrix * m; }',
      fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = pow(max(0., 1. - d), 2.4) * .5 + smoothstep(.16, .06, d) * 1.6; gl_FragColor = vec4(vec3(1., .72, .36) * a * vA, 1.); }' })); this.o.frustumCulled = false
  }
  passo(apre: Float32Array, h: number) { this.loc.forEach((l, i) => this.a.setX(i, apre[l] > 0.95 ? 1 : 0)); this.a.needsUpdate = true; (this.o.material as THREE.ShaderMaterial).uniforms.uH.value = h }
}
/** Barchette e stormi di carta. */
export class Viavai {
  g = new THREE.Group(); private barche: { o: THREE.Group; x: number; y: number; tx: number; ty: number; f: number; r: number }[] = []; private stormo: THREE.InstancedMesh; private M = new THREE.Matrix4(); private Q = new THREE.Quaternion(); private E = new THREE.Euler()
  constructor() {
    const bianco = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, flatShading: true, side: THREE.DoubleSide }), rosso = new THREE.MeshStandardMaterial({ color: '#e0402f', roughness: 0.95, flatShading: true, side: THREE.DoubleSide })
    const tri = (p: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g }
    const scafo = tri([1.1, .55, 0, .5, 0, .28, -.5, 0, .28, 1.1, .55, 0, -.5, 0, .28, -1.1, .55, 0, 1.1, .55, 0, -.5, 0, -.28, .5, 0, -.28, 1.1, .55, 0, -1.1, .55, 0, -.5, 0, -.28, .5, 0, .28, .5, 0, -.28, -.5, 0, -.28, .5, 0, .28, -.5, 0, -.28, -.5, 0, .28]), vela = tri([.42, .3, .05, -.42, .3, .05, 0, 1.15, 0, .42, .3, -.05, 0, 1.15, 0, -.42, .3, -.05])
    for (const [i, [x, y]] of [[66, 106], [54, 104], [110, 110], [152, 62], [150, 78], [148, 28], [58, 74]].entries()) { if (quota(x, y) > 0) continue; const o = new THREE.Group(), a = new THREE.Mesh(scafo, bianco), b = new THREE.Mesh(vela, i % 2 ? bianco : rosso); a.castShadow = b.castShadow = true; o.add(a, b); this.g.add(o); this.barche.push({ o, x, y, tx: x, ty: y, f: i * 1.7, r: 0 }) }
    this.stormo = new THREE.InstancedMesh(tri([0, 0, .16, 0, 0, -.12, .62, .3, -.1, 0, 0, .16, -.62, .3, -.1, 0, 0, -.12]), bianco, 22); this.stormo.castShadow = true; this.stormo.frustumCulled = false; this.g.add(this.stormo)
  }
  passo(dt: number, t: number, centro: THREE.Vector3, notte: number) {
    for (const b of this.barche) {
      const dx = b.tx - b.x, dy = b.ty - b.y, L = Math.hypot(dx, dy)
      if (L < 0.3) { const a = Math.random() * 6.28, r = 5 + Math.random() * 12, X = b.x + Math.cos(a) * r, Y = b.y + Math.sin(a) * r; let ok = X > -6 && X < W + 6 && Y > -6 && Y < H + 6; for (let i = 1; ok && i <= 12; i++) if (quota(b.x + (X - b.x) * i / 11, b.y + (Y - b.y) * i / 11) > 0) ok = false; if (ok) { b.tx = X; b.ty = Y } }
      else { const v = Math.min(L, dt * 0.75), a = -Math.atan2(dy, dx); let d = a - b.r; d = Math.atan2(Math.sin(d), Math.cos(d)); b.r += d * Math.min(1, dt * 1.2); b.x += Math.cos(b.r) * v; b.y -= Math.sin(b.r) * v; if (quota(b.x, b.y) > 0) { b.x -= Math.cos(b.r) * v * 2; b.y += Math.sin(b.r) * v * 2; b.tx = b.x; b.ty = b.y } if (L < 1.2) { b.tx = b.x; b.ty = b.y } }
      b.o.position.copy(inScena(b.x, b.y, -0.06 + Math.sin(t * 1.3 + b.f) * 0.05)); b.o.rotation.set(Math.sin(t * 1.1 + b.f) * 0.07, b.r, Math.sin(t * 0.9 + b.f) * 0.05)
    }
    this.stormo.visible = notte < 0.6
    for (let i = 0; i < 22; i++) { const s = i < 13 ? 0 : 1, k = s ? i - 13 : i, a = t * (s ? -0.13 : 0.1) + s * 2.6, R = s ? 30 : 21, lato = (k % 2 ? 1 : -1) * Math.ceil(k / 2), cx = Math.cos(a), cz = Math.sin(a), dir = s ? -1 : 1, ind = Math.ceil(k / 2) * 0.95
      const x = centro.x + cx * (R + lato * 0.8) + cz * ind * dir, z = centro.z + cz * (R + lato * 0.8) * 0.8 - cx * ind * dir, y = 11.5 + s * 3 + Math.sin(t * 0.7 + i) * 0.4
      this.stormo.setMatrixAt(i, this.M.compose(new THREE.Vector3(x, y, z), this.Q.setFromEuler(this.E.set(0, -a + (dir > 0 ? 0 : Math.PI), 0)), new THREE.Vector3(1, Math.sin(t * 7.5 + i * 1.3) * 1.25, 1))) }
    this.stormo.instanceMatrix.needsUpdate = true
  }
}
