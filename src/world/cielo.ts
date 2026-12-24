// Il planetario: la volta sopra Unima, con le voci dell'enciclopedia al posto delle stelle.
import * as THREE from 'three'
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import type { Categoria } from '../data/enciclopedia'
import { CIELO, FIGURE, type Luce } from '../lib/sapere'

const R = 100, AMPIO = 0.37, rnd = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
const verso = (az: number, el: number) => new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el))
const centro = (i: number) => ({ az: (i / CIELO.length) * Math.PI * 2, el: 0.5 + (i % 2 ? 0.17 : -0.05) })
/** Dal quadrato 0-100 della figura alla volta. */
const sullaVolta = (i: number, x: number, y: number) => { const c = centro(i), el = c.el + ((50 - y) / 50) * AMPIO; return verso(c.az + (((x - 50) / 50) * AMPIO) / Math.cos(c.el), el).multiplyScalar(R) }
const dolce = (t: number) => t * t * (3 - 2 * t), chiuso = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
const ORO = new THREE.Color('#ffd98a'), ARGENTO = new THREE.Color('#cfe2ff'), POLVERE = new THREE.Color('#5d6d92')
const PUNTI_V = /* glsl */ `attribute float aS; attribute vec3 aC; attribute float aF; uniform float uT, uD, uV; varying vec3 vC; varying float vS;
void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; float b = 1. + uV * .28 * sin(uT * (1.1 + fract(aF * 7.3) * 2.4) + aF * 6.28); gl_PointSize = aS * uD * mix(1., b, .6); vC = aC * b; vS = aS; }`
const PUNTI_F = /* glsl */ `varying vec3 vC; varying float vS;
void main(){ vec2 q = gl_PointCoord * 2. - 1.; float d = length(q), nucleo = smoothstep(.2, .02, d), alone = pow(max(0., 1. - d), 3.2) * .62; float raggi = 0.; if (vS > 16.) { raggi = max(0., 1. - abs(q.x) * 26.) * pow(max(0., 1. - abs(q.y)), 3.) + max(0., 1. - abs(q.y) * 26.) * pow(max(0., 1. - abs(q.x)), 3.); } gl_FragColor = vec4(vC * (alone + raggi * .7) + mix(vC, vec3(1.), .75) * nucleo * min(1.4, length(vC)), 1.); }`
const VOLTA_F = /* glsl */ `varying vec3 vP; uniform vec3 uSu, uGiu, uVia;
float h(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main(){ vec3 d = normalize(vP); float a = max(0., d.y); vec3 c = mix(uGiu, uSu, pow(a, .42)); c += uGiu * 1.1 * exp(-a * 9.);
 float k = dot(d, normalize(vec3(.42, .5, .76))), f = n(d * 3.) * .55 + n(d * 7.) * .28 + n(d * 16.) * .17, buio = n(d * 5. + 9.) * .6 + n(d * 12. + 3.) * .4; float banda = exp(-k * k * 11.) * smoothstep(.25, .85, f + .12);
 c += uVia * banda * .62 * smoothstep(.0, .25, a + .1); c -= c * exp(-k * k * 70.) * smoothstep(.45, .75, buio) * .55; c += vec3(.35, .16, .34) * banda * n(d * 4. + 20.) * .22; c += (h(d * 900.) - .5) * .012; gl_FragColor = vec4(c, 1.); }`
export interface Etichetta { id: string; x: number; y: number; su: boolean }

export class Cielo {
  private scena = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(58, 1, 0.1, 600); private r: THREE.WebGLRenderer; private uT = { value: 0 }; private uD = { value: 1 }; private uV: { value: number }
  private stelle: { id: string; c: Categoria; p: THREE.Vector3; f: number }[] = []; private punti!: THREE.Points; private linee!: LineSegments2; private incisioni: { c: Categoria; o: LineSegments2; forza: number; meta: number }[] = []; private matLinee: LineMaterial[] = []
  private yaw = 0; private pitch = -0.28; private vy = 0; private vp = 0; private zoom = 1; private volo: { da: number[]; a: number[]; t: number; dur: number } | null = null; private w = 1; private h = 1; private t0 = 0; private vivo = true; private fermo = 0
  private stato = new Map<string, Luce>(); private accende = new Map<string, number>(); private meteora: { o: LineSegments2; da: THREE.Vector3; v: THREE.Vector3; t: number } | null = null; private prossima = 3; private dita = new Map<number, { x: number; y: number }>(); private mosso = 0
  /** parte dello schermo coperta dalla pagina, in pixel: [a destra, in basso] */ coperto: [number, number] = [0, 0]
  sceltaId: string | null = null; suEtichette: ((figure: Etichetta[], stelle: Etichetta[]) => void) | null = null; suTocco: ((id: string | null, l: Luce | null) => void) | null = null
  constructor(private tela: HTMLCanvasElement, private calmo: boolean, tinta: string) {
    this.r = new THREE.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' }); this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); this.uD.value = this.r.getPixelRatio(); this.uV = { value: calmo ? 0 : 1 }
    const giu = new THREE.Color(tinta).lerp(new THREE.Color('#1c2a5e'), 0.62).multiplyScalar(0.62)
    this.scena.add(new THREE.Mesh(new THREE.SphereGeometry(400, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uSu: { value: new THREE.Color('#050a20') }, uGiu: { value: giu }, uVia: { value: new THREE.Color('#5d78c4') } }, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: VOLTA_F })))
    this.sfondo(); this.voci(); this.colline(); this.tasti(); this.misura(); this.r.setAnimationLoop(t => this.giro(t))
  }
  private materia() { return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: this.uT, uD: this.uD, uV: this.uV }, vertexShader: PUNTI_V, fragmentShader: PUNTI_F }) }
  private sfondo() {
    const q = rnd(4177), n = 5200, p = new Float32Array(n * 3), s = new Float32Array(n), c = new Float32Array(n * 3), f = new Float32Array(n), asse = new THREE.Vector3(0.42, 0.5, 0.76).normalize(), v = new THREE.Vector3(), tinte = ['#ffffff', '#cfe0ff', '#ffe9c9', '#a9c4ff', '#ffd0b0'].map(x => new THREE.Color(x))
    for (let i = 0; i < n; i++) {
      do { v.set(q() * 2 - 1, q() * 2 - 1, q() * 2 - 1) } while (v.lengthSq() > 1 || v.lengthSq() < 0.01); v.normalize()
      if (i % 5 < 3) v.addScaledVector(asse, -v.dot(asse) * (0.72 + q() * 0.28)).normalize() // la Via Lattea
      if (v.y < -0.12) v.y *= -1
      const l = Math.pow(q(), 7), t = tinte[(q() * 5) | 0], b = 0.16 + l * 0.8 + q() * 0.16; p.set([v.x * 180, v.y * 180, v.z * 180], i * 3); s[i] = 2.6 + l * 9; f[i] = q(); c[i * 3] = t.r * b; c[i * 3 + 1] = t.g * b; c[i * 3 + 2] = t.b * b
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1)); g.setAttribute('aC', new THREE.BufferAttribute(c, 3)); g.setAttribute('aF', new THREE.BufferAttribute(f, 1)); this.scena.add(new THREE.Points(g, this.materia()))
  }
  private filo(largo: number, vivi: boolean, opaco = 1) { const m = new LineMaterial({ linewidth: largo, transparent: true, opacity: opaco, depthWrite: false, vertexColors: vivi, blending: THREE.AdditiveBlending, color: vivi ? '#ffffff' : '#ffd98a' }); this.matLinee.push(m); return m }
  private voci() {
    CIELO.forEach((c, i) => c.stelle.forEach(s => this.stelle.push({ id: s.v.id, c: c.c, p: sullaVolta(i, s.x, s.y), f: (s.x * 0.37 + s.y * 0.11) % 1 })))
    const n = this.stelle.length, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.stelle.flatMap(s => s.p.toArray())), 3)); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aF', new THREE.BufferAttribute(new Float32Array(this.stelle.map(s => s.f)), 1))
    this.punti = new THREE.Points(g, this.materia()); this.punti.renderOrder = 3; this.scena.add(this.punti)
    const lg = new LineSegmentsGeometry(); lg.setPositions(CIELO.flatMap((c, i) => c.linee.flatMap(([a, b]) => { const A = sullaVolta(i, c.stelle[a].x, c.stelle[a].y), B = sullaVolta(i, c.stelle[b].x, c.stelle[b].y), d = B.clone().sub(A).normalize().multiplyScalar(1.7); return [...A.add(d).toArray(), ...B.sub(d).toArray()] })))
    lg.setColors(new Array(CIELO.reduce((a, c) => a + c.linee.length, 0) * 6).fill(0.1)); this.linee = new LineSegments2(lg, this.filo(1.7, true)); this.linee.frustumCulled = false; this.linee.renderOrder = 2; this.scena.add(this.linee)
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    CIELO.forEach((c, i) => {
      const pos: number[] = []
      for (const pezzo of FIGURE[c.c].disegno.split(/(?=M)/)) { svg.setAttribute('d', pezzo); const L = svg.getTotalLength(), k = Math.max(1, Math.ceil(L / 2.6)); let prima = svg.getPointAtLength(0); for (let j = 1; j <= k; j++) { const q = svg.getPointAtLength((L * j) / k); pos.push(...sullaVolta(i, prima.x, prima.y).toArray(), ...sullaVolta(i, q.x, q.y).toArray()); prima = q } }
      const g2 = new LineSegmentsGeometry(); g2.setPositions(pos); const o = new LineSegments2(g2, this.filo(1.1, false, 0)); o.frustumCulled = false; o.renderOrder = 1; this.scena.add(o); this.incisioni.push({ c: c.c, o, forza: 0, meta: 0.09 })
    })
  }
  private colline() {
    const n = 220, strato = (raggio: number, alto: number, base: number, c: string, seme: number) => { const v: number[] = [], ix: number[] = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, y = base + alto * (0.5 + 0.28 * Math.sin(a * 3 + seme) + 0.2 * Math.sin(a * 7 + seme * 2) + 0.1 * Math.sin(a * 17 + seme * 3) + 0.05 * Math.sin(a * 41)); v.push(Math.sin(a) * raggio, y, -Math.cos(a) * raggio, Math.sin(a) * raggio, -90, -Math.cos(a) * raggio); if (i < n) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.renderOrder = 4; this.scena.add(m) }
    strato(90, 9, -8, '#0a1230', 1.3); strato(70, 7, -9, '#060b1e', 4.1)
    // le luci delle case, giù nella valle
    const q = rnd(91), k = 90, p = new Float32Array(k * 3), s = new Float32Array(k), c = new Float32Array(k * 3), f = new Float32Array(k); for (let i = 0; i < k; i++) { const a = Math.floor(q() * 7) * 0.9 + 0.4 + (q() - 0.5) * 0.34; p.set([Math.sin(a) * 66, -9.4 + q() * 1.8 - Math.abs(q() - 0.5) * 2, -Math.cos(a) * 66], i * 3); s[i] = 4 + q() * 5; f[i] = q(); c.set([1, 0.68, 0.3].map(x => x * (0.35 + q() * 0.5)), i * 3) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1)); g.setAttribute('aC', new THREE.BufferAttribute(c, 3)); g.setAttribute('aF', new THREE.BufferAttribute(f, 1)); const o = new THREE.Points(g, this.materia()); o.renderOrder = 5; this.scena.add(o)
  }
  /** Accende e spegne secondo che cosa è stato letto. Le stelle appena lette sbocciano. */
  aggiorna(stato: Map<string, Luce>, complete: Set<Categoria>) {
    for (const [id, l] of stato) if (l === 'letta' && this.stato.size && this.stato.get(id) !== 'letta') this.accende.set(id, 1)
    this.stato = stato; const col = this.linee.geometry as LineSegmentsGeometry, v: number[] = []
    for (const c of CIELO) for (const [a, b] of c.linee) { const A = stato.get(c.stelle[a].v.id), B = stato.get(c.stelle[b].v.id), k = A === 'letta' && B === 'letta' ? ORO.clone().multiplyScalar(0.85) : A !== 'coperta' && B !== 'coperta' ? ARGENTO.clone().multiplyScalar(0.24) : POLVERE.clone().multiplyScalar(0.16); v.push(...k.toArray(), ...k.toArray()) }
    col.setColors(v); for (const i of this.incisioni) i.meta = complete.has(i.c) ? 0.5 : 0.085; this.dipingi()
  }
  private dipingi() {
    const s = this.punti.geometry.attributes.aS as THREE.BufferAttribute, c = this.punti.geometry.attributes.aC as THREE.BufferAttribute, z = Math.min(1.5, 0.7 + this.zoom * 0.42)
    this.stelle.forEach((x, i) => { const l = this.stato.get(x.id) ?? 'coperta', su = this.accende.get(x.id) ?? 0, scelta = this.sceltaId === x.id ? 1.5 : 1, k = l === 'letta' ? ORO : l === 'aperta' ? ARGENTO : POLVERE, f = (l === 'letta' ? 1 : l === 'aperta' ? 0.8 : 0.34) * (1 + su * 1.6); s.setX(i, (l === 'coperta' ? 11 : l === 'letta' ? 34 : 27) * scelta * z * (1 + su * 1.4)); c.setXYZ(i, k.r * f, k.g * f, k.b * f) })
    s.needsUpdate = c.needsUpdate = true
  }
  misura() { const b = this.tela.parentElement!; this.w = Math.max(1, b.clientWidth); this.h = Math.max(1, b.clientHeight); this.r.setSize(this.w, this.h, false); this.cam.aspect = this.w / this.h; for (const m of this.matLinee) m.resolution.set(this.w, this.h) }
  private get campo() { return (this.w < this.h ? 74 : 56) / this.zoom }
  /** Porta lo sguardo su una stella o su una figura, tenendo conto della pagina aperta. */
  guarda(o: { id?: string; c?: Categoria; subito?: boolean }) {
    const i = o.c ? CIELO.findIndex(c => c.c === o.c) : -1, s = o.id ? this.stelle.find(x => x.id === o.id) : null; if (!s && i < 0) return
    const d = s ? s.p.clone().normalize() : verso(centro(i).az, centro(i).el), zoom = s ? 1.75 : this.w < this.h ? 0.9 : 1.16, fov = (((this.w < this.h ? 74 : 56) / zoom) * Math.PI) / 180, perPx = (2 * Math.tan(fov / 2)) / this.h, el = Math.asin(d.y) - Math.atan((this.coperto[1] / 2) * perPx), az = Math.atan2(d.x, -d.z) + Math.atan((this.coperto[0] / 2) * perPx) / Math.max(0.3, Math.cos(Math.asin(d.y)))
    let dy = (az - this.yaw) % (Math.PI * 2); if (dy > Math.PI) dy -= Math.PI * 2; if (dy < -Math.PI) dy += Math.PI * 2
    this.vy = this.vp = 0; if (o.subito || this.calmo) { this.yaw += dy; this.pitch = el; this.zoom = zoom; this.volo = null } else this.volo = { da: [this.yaw, this.pitch, this.zoom], a: [this.yaw + dy, el, zoom], t: 0, dur: 1.1 + Math.abs(dy) * 0.45 }
    this.fermo = 0
  }
  /** La figura più vicina al centro dello sguardo. */
  davanti(): Categoria { let j = 0, m = -2; const d = verso(this.yaw, this.pitch); CIELO.forEach((_, i) => { const c = centro(i), k = verso(c.az, c.el).dot(d); if (k > m) { m = k; j = i } }); return CIELO[j].c }
  allarga(k: number) { this.zoom = chiuso(this.zoom * k, 0.75, 3); this.volo = null }
  gira(x: number, y: number) { this.volo = null; this.vy += x; this.vp += y; this.fermo = 0 }
  private via: (() => void)[] = []
  private tasti() {
    const e = this.tela, su = <K extends keyof HTMLElementEventMap>(k: K, f: (x: HTMLElementEventMap[K]) => void, o?: AddEventListenerOptions) => { e.addEventListener(k, f, o); this.via.push(() => e.removeEventListener(k, f)) }
    su('pointerdown', q => { e.setPointerCapture(q.pointerId); this.dita.set(q.pointerId, { x: q.clientX, y: q.clientY }); this.mosso = this.dita.size > 1 ? 99 : 0; this.volo = null; this.vy = this.vp = 0 })
    su('pointermove', q => {
      const p = this.dita.get(q.pointerId); if (!p) return; const dx = q.clientX - p.x, dy = q.clientY - p.y
      if (this.dita.size > 1) { const altro = [...this.dita].find(([k]) => k !== q.pointerId)![1], a = Math.hypot(p.x - altro.x, p.y - altro.y), b = Math.hypot(q.clientX - altro.x, q.clientY - altro.y); if (a > 8) this.allarga(b / a) } else { const k = (this.campo * Math.PI) / 180 / this.h; this.vy = -dx * k * 1.1; this.vp = dy * k * 1.1; this.yaw += this.vy; this.pitch += this.vp }
      this.mosso += Math.abs(dx) + Math.abs(dy); p.x = q.clientX; p.y = q.clientY; this.fermo = 0
    })
    const fine = (q: PointerEvent) => { if (!this.dita.delete(q.pointerId) || q.type === 'pointercancel') return; if (this.mosso < 9) { const b = e.getBoundingClientRect(), t = this.tocca(q.clientX - b.left, q.clientY - b.top); this.suTocco?.(t, t ? this.stato.get(t) ?? 'coperta' : null) } }
    su('pointerup', fine); su('pointercancel', fine); su('wheel', q => { q.preventDefault(); this.allarga(Math.exp(-q.deltaY * 0.0012)) }, { passive: false })
  }
  private proietta(p: THREE.Vector3, v = new THREE.Vector3()) { v.copy(p).project(this.cam); return { x: (v.x * 0.5 + 0.5) * this.w, y: (0.5 - v.y * 0.5) * this.h, su: v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1 } }
  tocca(x: number, y: number) { let m = 34, id: string | null = null; for (const s of this.stelle) { const q = this.proietta(s.p); if (!q.su) continue; const d = Math.hypot(q.x - x, q.y - y) + (this.stato.get(s.id) === 'coperta' ? 9 : 0); if (d < m) { m = d; id = s.id } } return id }
  passo(dt: number) {
    this.uT.value += dt; this.fermo += dt
    if (this.volo) { const v = this.volo; v.t += dt; const k = dolce(Math.min(1, v.t / v.dur)), arco = Math.sin(k * Math.PI) * 0.16 * Math.min(1, Math.abs(v.a[0] - v.da[0])); [this.yaw, this.pitch, this.zoom] = v.da.map((d, i) => d + (v.a[i] - d) * k) as [number, number, number]; this.zoom *= 1 - arco; if (v.t >= v.dur) this.volo = null }
    else if (!this.dita.size) { const f = Math.exp(-dt * 3.4); this.vy *= f; this.vp *= f; this.yaw += this.vy; this.pitch += this.vp; if (!this.calmo && !this.sceltaId && this.fermo > 5) this.yaw += dt * 0.012 }
    this.pitch = chiuso(this.pitch, -0.34, 1.35)
    for (const [k, v] of this.accende) { const n = v - dt * 0.8; if (n <= 0) this.accende.delete(k); else this.accende.set(k, n) } this.dipingi()
    for (const i of this.incisioni) { i.forza += (i.meta - i.forza) * Math.min(1, dt * 1.6); i.o.material.opacity = i.forza * (this.calmo ? 1 : 1 + 0.12 * Math.sin(this.uT.value * 0.9)) }
    this.stellaCadente(dt)
    this.cam.fov = this.campo; this.cam.updateProjectionMatrix(); this.cam.lookAt(verso(this.yaw, this.pitch)); this.cam.updateMatrixWorld()
  }
  private stellaCadente(dt: number) {
    if (this.calmo) return
    if (!this.meteora) { this.prossima -= dt; if (this.prossima > 0) return; this.prossima = 5 + Math.random() * 9; const az = this.yaw + (Math.random() - 0.5) * 1.1, el = 0.6 + Math.random() * 0.5, g = new LineSegmentsGeometry(); g.setPositions([0, 0, 0, 0, 0, 0]); g.setColors([0, 0, 0, 1, 1, 1]); const o = new LineSegments2(g, this.filo(2.2, true)); o.material.resolution.set(this.w, this.h); o.frustumCulled = false; this.scena.add(o); const da = verso(az, el).multiplyScalar(120); this.meteora = { o, da, v: verso(az + (Math.random() < 0.5 ? -1 : 1) * (0.3 + Math.random() * 0.3), el - 0.3).multiplyScalar(120).sub(da), t: 0 } }
    const m = this.meteora!; m.t += dt / 0.85; const testa = Math.min(1, m.t), coda = Math.max(0, m.t - 0.35), a = m.da.clone().addScaledVector(m.v, coda), b = m.da.clone().addScaledVector(m.v, testa); (m.o.geometry as LineSegmentsGeometry).setPositions([...a.toArray(), ...b.toArray()]); m.o.material.opacity = Math.max(0, 1 - Math.max(0, m.t - 0.7) / 0.6)
    if (m.t > 1.3) { this.scena.remove(m.o); m.o.geometry.dispose(); this.matLinee = this.matLinee.filter(x => x !== m.o.material); m.o.material.dispose(); this.meteora = null }
  }
  private giro(t: number) {
    if (!this.vivo) return; const dt = Math.min(0.05, (t - this.t0) / 1000 || 0.016); this.t0 = t; if (document.hidden) return; this.passo(dt); this.r.render(this.scena, this.cam)
    if (this.suEtichette) { const vic = this.stelle.filter(s => this.stato.get(s.id) !== 'coperta').map(s => ({ id: s.id, ...this.proietta(s.p) })).filter(q => q.su && q.x < this.w - this.coperto[0] && q.y < this.h - this.coperto[1]), cx = (this.w - this.coperto[0]) / 2, cy = (this.h - this.coperto[1]) / 2; vic.sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy)); this.suEtichette(CIELO.map((c, i) => ({ id: c.c, ...this.proietta(sullaVolta(i, 50, 108)) })), vic) }
  }
  chiudi() { this.vivo = false; this.r.setAnimationLoop(null); for (const f of this.via) f(); this.scena.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach(x => x?.dispose()) }); this.r.dispose() }
}
