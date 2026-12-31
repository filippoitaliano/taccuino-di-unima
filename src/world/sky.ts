// The planetarium: the vault above Unova, with the encyclopedia entries in place of the stars.
import * as THREE from 'three'
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import type { Category } from '../data/encyclopedia'
import { SKY, FIGURES, type LightState } from '../lib/lore'

const R = 100, WIDE = 0.37, rnd = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
const heading = (az: number, el: number) => new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el))
const center = (i: number) => ({ az: (i / SKY.length) * Math.PI * 2, el: 0.5 + (i % 2 ? 0.17 : -0.05) })
/** From the 0-100 square of the figure to the vault. */
const onSkyDome = (i: number, x: number, y: number) => { const c = center(i), el = c.el + ((50 - y) / 50) * WIDE; return heading(c.az + (((x - 50) / 50) * WIDE) / Math.cos(c.el), el).multiplyScalar(R) }
const sweet = (t: number) => t * t * (3 - 2 * t), shut = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
const GOLD = new THREE.Color('#ffd98a'), SILVER = new THREE.Color('#cfe2ff'), DUST = new THREE.Color('#5d6d92')
const POINTS_V = /* glsl */ `attribute float aS; attribute vec3 aC; attribute float aF; uniform float uT, uD, uV; varying vec3 vC; varying float vS;
void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; float b = 1. + uV * .28 * sin(uT * (1.1 + fract(aF * 7.3) * 2.4) + aF * 6.28); gl_PointSize = aS * uD * mix(1., b, .6); vC = aC * b; vS = aS; }`
const POINTS_F = /* glsl */ `varying vec3 vC; varying float vS;
void main(){ vec2 q = gl_PointCoord * 2. - 1.; float d = length(q), core = smoothstep(.2, .02, d), halo = pow(max(0., 1. - d), 3.2) * .62; float rays = 0.; if (vS > 16.) { rays = max(0., 1. - abs(q.x) * 26.) * pow(max(0., 1. - abs(q.y)), 3.) + max(0., 1. - abs(q.y) * 26.) * pow(max(0., 1. - abs(q.x)), 3.); } gl_FragColor = vec4(vC * (halo + rays * .7) + mix(vC, vec3(1.), .75) * core * min(1.4, length(vC)), 1.); }`
const VAULT_F = /* glsl */ `varying vec3 vP; uniform vec3 uUp, uDown, uGone;
float h(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main(){ vec3 d = normalize(vP); float a = max(0., d.y); vec3 c = mix(uDown, uUp, pow(a, .42)); c += uDown * 1.1 * exp(-a * 9.);
 float k = dot(d, normalize(vec3(.42, .5, .76))), f = n(d * 3.) * .55 + n(d * 7.) * .28 + n(d * 16.) * .17, gloom = n(d * 5. + 9.) * .6 + n(d * 12. + 3.) * .4; float band = exp(-k * k * 11.) * smoothstep(.25, .85, f + .12);
 c += uGone * band * .62 * smoothstep(.0, .25, a + .1); c -= c * exp(-k * k * 70.) * smoothstep(.45, .75, gloom) * .55; c += vec3(.35, .16, .34) * band * n(d * 4. + 20.) * .22; c += (h(d * 900.) - .5) * .012; gl_FragColor = vec4(c, 1.); }`
export interface Label { id: string; x: number; y: number; up: boolean }

export class Sky {
  private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(58, 1, 0.1, 600); private r: THREE.WebGLRenderer; private uT = { value: 0 }; private uD = { value: 1 }; private uV: { value: number }
  private stars: { id: string; c: Category; p: THREE.Vector3; f: number }[] = []; private points!: THREE.Points; private lines!: LineSegments2; private engravings: { c: Category; o: LineSegments2; strength: number; destination: number }[] = []; private lineMats: LineMaterial[] = []
  private yaw = 0; private pitch = -0.28; private vy = 0; private vp = 0; private zoom = 1; private flight: { from: number[]; a: number[]; t: number; dur: number } | null = null; private w = 1; private h = 1; private t0 = 0; private liveScene = true; private still = 0
  private state = new Map<string, LightState>(); private lightsUp = new Map<string, number>(); private shootingStar: { o: LineSegments2; from: THREE.Vector3; v: THREE.Vector3; t: number } | null = null; private nextOne = 3; private fingers = new Map<number, { x: number; y: number }>(); private moved = 0
  /** part of the screen covered by the page, in pixels: [on the right, at the bottom] */ hiddenPart: [number, number] = [0, 0]
  choiceId: string | null = null; onLabels: ((figure: Label[], stars: Label[]) => void) | null = null; onTap: ((id: string | null, l: LightState | null) => void) | null = null
  constructor(private canvas: HTMLCanvasElement, private calm: boolean, tint: string) {
    this.r = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' }); this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); this.uD.value = this.r.getPixelRatio(); this.uV = { value: calm ? 0 : 1 }
    const down = new THREE.Color(tint).lerp(new THREE.Color('#1c2a5e'), 0.62).multiplyScalar(0.62)
    this.scene.add(new THREE.Mesh(new THREE.SphereGeometry(400, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uUp: { value: new THREE.Color('#050a20') }, uDown: { value: down }, uGone: { value: new THREE.Color('#5d78c4') } }, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: VAULT_F })))
    this.background(); this.entries(); this.hillsides(); this.keys(); this.measure(); this.r.setAnimationLoop(t => this.turn(t))
  }
  private material() { return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: this.uT, uD: this.uD, uV: this.uV }, vertexShader: POINTS_V, fragmentShader: POINTS_F }) }
  private background() {
    const q = rnd(4177), n = 5200, p = new Float32Array(n * 3), s = new Float32Array(n), c = new Float32Array(n * 3), f = new Float32Array(n), axis = new THREE.Vector3(0.42, 0.5, 0.76).normalize(), v = new THREE.Vector3(), tintSet = ['#ffffff', '#cfe0ff', '#ffe9c9', '#a9c4ff', '#ffd0b0'].map(x => new THREE.Color(x))
    for (let i = 0; i < n; i++) {
      do { v.set(q() * 2 - 1, q() * 2 - 1, q() * 2 - 1) } while (v.lengthSq() > 1 || v.lengthSq() < 0.01); v.normalize()
      if (i % 5 < 3) v.addScaledVector(axis, -v.dot(axis) * (0.72 + q() * 0.28)).normalize() // the Milky Way
      if (v.y < -0.12) v.y *= -1
      const l = Math.pow(q(), 7), t = tintSet[(q() * 5) | 0], b = 0.16 + l * 0.8 + q() * 0.16; p.set([v.x * 180, v.y * 180, v.z * 180], i * 3); s[i] = 2.6 + l * 9; f[i] = q(); c[i * 3] = t.r * b; c[i * 3 + 1] = t.g * b; c[i * 3 + 2] = t.b * b
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1)); g.setAttribute('aC', new THREE.BufferAttribute(c, 3)); g.setAttribute('aF', new THREE.BufferAttribute(f, 1)); this.scene.add(new THREE.Points(g, this.material()))
  }
  private thread(wide: number, alive: boolean, opaque = 1) { const m = new LineMaterial({ linewidth: wide, transparent: true, opacity: opaque, depthWrite: false, vertexColors: alive, blending: THREE.AdditiveBlending, color: alive ? '#ffffff' : '#ffd98a' }); this.lineMats.push(m); return m }
  private entries() {
    SKY.forEach((c, i) => c.stars.forEach(s => this.stars.push({ id: s.v.id, c: c.c, p: onSkyDome(i, s.x, s.y), f: (s.x * 0.37 + s.y * 0.11) % 1 })))
    const n = this.stars.length, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.stars.flatMap(s => s.p.toArray())), 3)); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aF', new THREE.BufferAttribute(new Float32Array(this.stars.map(s => s.f)), 1))
    this.points = new THREE.Points(g, this.material()); this.points.renderOrder = 3; this.scene.add(this.points)
    const lg = new LineSegmentsGeometry(); lg.setPositions(SKY.flatMap((c, i) => c.lines.flatMap(([a, b]) => { const A = onSkyDome(i, c.stars[a].x, c.stars[a].y), B = onSkyDome(i, c.stars[b].x, c.stars[b].y), d = B.clone().sub(A).normalize().multiplyScalar(1.7); return [...A.add(d).toArray(), ...B.sub(d).toArray()] })))
    lg.setColors(new Array(SKY.reduce((a, c) => a + c.lines.length, 0) * 6).fill(0.1)); this.lines = new LineSegments2(lg, this.thread(1.7, true)); this.lines.frustumCulled = false; this.lines.renderOrder = 2; this.scene.add(this.lines)
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    SKY.forEach((c, i) => {
      const pos: number[] = []
      for (const piece of FIGURES[c.c].drawing.split(/(?=M)/)) { svg.setAttribute('d', piece); const L = svg.getTotalLength(), k = Math.max(1, Math.ceil(L / 2.6)); let before = svg.getPointAtLength(0); for (let j = 1; j <= k; j++) { const q = svg.getPointAtLength((L * j) / k); pos.push(...onSkyDome(i, before.x, before.y).toArray(), ...onSkyDome(i, q.x, q.y).toArray()); before = q } }
      const g2 = new LineSegmentsGeometry(); g2.setPositions(pos); const o = new LineSegments2(g2, this.thread(1.1, false, 0)); o.frustumCulled = false; o.renderOrder = 1; this.scene.add(o); this.engravings.push({ c: c.c, o, strength: 0, destination: 0.09 })
    })
  }
  private hillsides() {
    const n = 220, layer = (radius: number, tall: number, base: number, c: string, seed: number) => { const v: number[] = [], ix: number[] = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, y = base + tall * (0.5 + 0.28 * Math.sin(a * 3 + seed) + 0.2 * Math.sin(a * 7 + seed * 2) + 0.1 * Math.sin(a * 17 + seed * 3) + 0.05 * Math.sin(a * 41)); v.push(Math.sin(a) * radius, y, -Math.cos(a) * radius, Math.sin(a) * radius, -90, -Math.cos(a) * radius); if (i < n) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.renderOrder = 4; this.scene.add(m) }
    layer(90, 9, -8, '#0a1230', 1.3); layer(70, 7, -9, '#060b1e', 4.1)
    // the lights of the houses, down in the valley
    const q = rnd(91), k = 90, p = new Float32Array(k * 3), s = new Float32Array(k), c = new Float32Array(k * 3), f = new Float32Array(k); for (let i = 0; i < k; i++) { const a = Math.floor(q() * 7) * 0.9 + 0.4 + (q() - 0.5) * 0.34; p.set([Math.sin(a) * 66, -9.4 + q() * 1.8 - Math.abs(q() - 0.5) * 2, -Math.cos(a) * 66], i * 3); s[i] = 4 + q() * 5; f[i] = q(); c.set([1, 0.68, 0.3].map(x => x * (0.35 + q() * 0.5)), i * 3) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1)); g.setAttribute('aC', new THREE.BufferAttribute(c, 3)); g.setAttribute('aF', new THREE.BufferAttribute(f, 1)); const o = new THREE.Points(g, this.material()); o.renderOrder = 5; this.scene.add(o)
  }
  /** Turns on and off according to what has been read. Stars just read burst into bloom. */
  refresh(state: Map<string, LightState>, complete: Set<Category>) {
    for (const [id, l] of state) if (l === 'readOne' && this.state.size && this.state.get(id) !== 'readOne') this.lightsUp.set(id, 1)
    this.state = state; const col = this.lines.geometry as LineSegmentsGeometry, v: number[] = []
    for (const c of SKY) for (const [a, b] of c.lines) { const A = state.get(c.stars[a].v.id), B = state.get(c.stars[b].v.id), k = A === 'readOne' && B === 'readOne' ? GOLD.clone().multiplyScalar(0.85) : A !== 'covered' && B !== 'covered' ? SILVER.clone().multiplyScalar(0.24) : DUST.clone().multiplyScalar(0.16); v.push(...k.toArray(), ...k.toArray()) }
    col.setColors(v); for (const i of this.engravings) i.destination = complete.has(i.c) ? 0.5 : 0.085; this.paint()
  }
  private paint() {
    const s = this.points.geometry.attributes.aS as THREE.BufferAttribute, c = this.points.geometry.attributes.aC as THREE.BufferAttribute, z = Math.min(1.5, 0.7 + this.zoom * 0.42)
    this.stars.forEach((x, i) => { const l = this.state.get(x.id) ?? 'covered', up = this.lightsUp.get(x.id) ?? 0, choice = this.choiceId === x.id ? 1.5 : 1, k = l === 'readOne' ? GOLD : l === 'isOpen' ? SILVER : DUST, f = (l === 'readOne' ? 1 : l === 'isOpen' ? 0.8 : 0.34) * (1 + up * 1.6); s.setX(i, (l === 'covered' ? 11 : l === 'readOne' ? 34 : 27) * choice * z * (1 + up * 1.4)); c.setXYZ(i, k.r * f, k.g * f, k.b * f) })
    s.needsUpdate = c.needsUpdate = true
  }
  measure() { const b = this.canvas.parentElement!; this.w = Math.max(1, b.clientWidth); this.h = Math.max(1, b.clientHeight); this.r.setSize(this.w, this.h, false); this.cam.aspect = this.w / this.h; for (const m of this.lineMats) m.resolution.set(this.w, this.h) }
  private get field() { return (this.w < this.h ? 74 : 56) / this.zoom }
  /** Brings the gaze to a star or a figure, taking the open page into account. */
  watch(o: { id?: string; c?: Category; instantly?: boolean }) {
    const i = o.c ? SKY.findIndex(c => c.c === o.c) : -1, s = o.id ? this.stars.find(x => x.id === o.id) : null; if (!s && i < 0) return
    const d = s ? s.p.clone().normalize() : heading(center(i).az, center(i).el), zoom = s ? 1.75 : this.w < this.h ? 0.9 : 1.16, fov = (((this.w < this.h ? 74 : 56) / zoom) * Math.PI) / 180, perPx = (2 * Math.tan(fov / 2)) / this.h, el = Math.asin(d.y) - Math.atan((this.hiddenPart[1] / 2) * perPx), az = Math.atan2(d.x, -d.z) + Math.atan((this.hiddenPart[0] / 2) * perPx) / Math.max(0.3, Math.cos(Math.asin(d.y)))
    let dy = (az - this.yaw) % (Math.PI * 2); if (dy > Math.PI) dy -= Math.PI * 2; if (dy < -Math.PI) dy += Math.PI * 2
    this.vy = this.vp = 0; if (o.instantly || this.calm) { this.yaw += dy; this.pitch = el; this.zoom = zoom; this.flight = null } else this.flight = { from: [this.yaw, this.pitch, this.zoom], a: [this.yaw + dy, el, zoom], t: 0, dur: 1.1 + Math.abs(dy) * 0.45 }
    this.still = 0
  }
  /** The figure closest to the centre of the gaze. */
  inFront(): Category { let j = 0, m = -2; const d = heading(this.yaw, this.pitch); SKY.forEach((_, i) => { const c = center(i), k = heading(c.az, c.el).dot(d); if (k > m) { m = k; j = i } }); return SKY[j].c }
  widen(k: number) { this.zoom = shut(this.zoom * k, 0.75, 3); this.flight = null }
  turnAround(x: number, y: number) { this.flight = null; this.vy += x; this.vp += y; this.still = 0 }
  private gone: (() => void)[] = []
  private keys() {
    const e = this.canvas, up = <K extends keyof HTMLElementEventMap>(k: K, f: (x: HTMLElementEventMap[K]) => void, o?: AddEventListenerOptions) => { e.addEventListener(k, f, o); this.gone.push(() => e.removeEventListener(k, f)) }
    up('pointerdown', q => { e.setPointerCapture(q.pointerId); this.fingers.set(q.pointerId, { x: q.clientX, y: q.clientY }); this.moved = this.fingers.size > 1 ? 99 : 0; this.flight = null; this.vy = this.vp = 0 })
    up('pointermove', q => {
      const p = this.fingers.get(q.pointerId); if (!p) return; const dx = q.clientX - p.x, dy = q.clientY - p.y
      if (this.fingers.size > 1) { const other = [...this.fingers].find(([k]) => k !== q.pointerId)![1], a = Math.hypot(p.x - other.x, p.y - other.y), b = Math.hypot(q.clientX - other.x, q.clientY - other.y); if (a > 8) this.widen(b / a) } else { const k = (this.field * Math.PI) / 180 / this.h; this.vy = -dx * k * 1.1; this.vp = dy * k * 1.1; this.yaw += this.vy; this.pitch += this.vp }
      this.moved += Math.abs(dx) + Math.abs(dy); p.x = q.clientX; p.y = q.clientY; this.still = 0
    })
    const end = (q: PointerEvent) => { if (!this.fingers.delete(q.pointerId) || q.type === 'pointercancel') return; if (this.moved < 9) { const b = e.getBoundingClientRect(), t = this.touch(q.clientX - b.left, q.clientY - b.top); this.onTap?.(t, t ? this.state.get(t) ?? 'covered' : null) } }
    up('pointerup', end); up('pointercancel', end); up('wheel', q => { q.preventDefault(); this.widen(Math.exp(-q.deltaY * 0.0012)) }, { passive: false })
  }
  private project(p: THREE.Vector3, v = new THREE.Vector3()) { v.copy(p).project(this.cam); return { x: (v.x * 0.5 + 0.5) * this.w, y: (0.5 - v.y * 0.5) * this.h, up: v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1 } }
  touch(x: number, y: number) { let m = 34, id: string | null = null; for (const s of this.stars) { const q = this.project(s.p); if (!q.up) continue; const d = Math.hypot(q.x - x, q.y - y) + (this.state.get(s.id) === 'covered' ? 9 : 0); if (d < m) { m = d; id = s.id } } return id }
  step(dt: number) {
    this.uT.value += dt; this.still += dt
    if (this.flight) { const v = this.flight; v.t += dt; const k = sweet(Math.min(1, v.t / v.dur)), arch = Math.sin(k * Math.PI) * 0.16 * Math.min(1, Math.abs(v.a[0] - v.from[0])); [this.yaw, this.pitch, this.zoom] = v.from.map((d, i) => d + (v.a[i] - d) * k) as [number, number, number]; this.zoom *= 1 - arch; if (v.t >= v.dur) this.flight = null }
    else if (!this.fingers.size) { const f = Math.exp(-dt * 3.4); this.vy *= f; this.vp *= f; this.yaw += this.vy; this.pitch += this.vp; if (!this.calm && !this.choiceId && this.still > 5) this.yaw += dt * 0.012 }
    this.pitch = shut(this.pitch, -0.34, 1.35)
    for (const [k, v] of this.lightsUp) { const n = v - dt * 0.8; if (n <= 0) this.lightsUp.delete(k); else this.lightsUp.set(k, n) } this.paint()
    for (const i of this.engravings) { i.strength += (i.destination - i.strength) * Math.min(1, dt * 1.6); i.o.material.opacity = i.strength * (this.calm ? 1 : 1 + 0.12 * Math.sin(this.uT.value * 0.9)) }
    this.fallingStar(dt)
    this.cam.fov = this.field; this.cam.updateProjectionMatrix(); this.cam.lookAt(heading(this.yaw, this.pitch)); this.cam.updateMatrixWorld()
  }
  private fallingStar(dt: number) {
    if (this.calm) return
    if (!this.shootingStar) { this.nextOne -= dt; if (this.nextOne > 0) return; this.nextOne = 5 + Math.random() * 9; const az = this.yaw + (Math.random() - 0.5) * 1.1, el = 0.6 + Math.random() * 0.5, g = new LineSegmentsGeometry(); g.setPositions([0, 0, 0, 0, 0, 0]); g.setColors([0, 0, 0, 1, 1, 1]); const o = new LineSegments2(g, this.thread(2.2, true)); o.material.resolution.set(this.w, this.h); o.frustumCulled = false; this.scene.add(o); const from = heading(az, el).multiplyScalar(120); this.shootingStar = { o, from, v: heading(az + (Math.random() < 0.5 ? -1 : 1) * (0.3 + Math.random() * 0.3), el - 0.3).multiplyScalar(120).sub(from), t: 0 } }
    const m = this.shootingStar!; m.t += dt / 0.85; const head = Math.min(1, m.t), tail = Math.max(0, m.t - 0.35), a = m.from.clone().addScaledVector(m.v, tail), b = m.from.clone().addScaledVector(m.v, head); (m.o.geometry as LineSegmentsGeometry).setPositions([...a.toArray(), ...b.toArray()]); m.o.material.opacity = Math.max(0, 1 - Math.max(0, m.t - 0.7) / 0.6)
    if (m.t > 1.3) { this.scene.remove(m.o); m.o.geometry.dispose(); this.lineMats = this.lineMats.filter(x => x !== m.o.material); m.o.material.dispose(); this.shootingStar = null }
  }
  private turn(t: number) {
    if (!this.liveScene) return; const dt = Math.min(0.05, (t - this.t0) / 1000 || 0.016); this.t0 = t; if (document.hidden) return; this.step(dt); this.r.render(this.scene, this.cam)
    if (this.onLabels) { const nearbyStars = this.stars.filter(s => this.state.get(s.id) !== 'covered').map(s => ({ id: s.id, ...this.project(s.p) })).filter(q => q.up && q.x < this.w - this.hiddenPart[0] && q.y < this.h - this.hiddenPart[1]), cx = (this.w - this.hiddenPart[0]) / 2, cy = (this.h - this.hiddenPart[1]) / 2; nearbyStars.sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy)); this.onLabels(SKY.map((c, i) => ({ id: c.c, ...this.project(onSkyDome(i, 50, 108)) })), nearbyStars) }
  }
  close() { this.liveScene = false; this.r.setAnimationLoop(null); for (const f of this.gone) f(); this.scene.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach(x => x?.dispose()) }); this.r.dispose() }
}
