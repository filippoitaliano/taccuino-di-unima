// Town life, on the scale model: people strolling among the houses, greeting each other, and now and then a balloon that gets away.
import * as THREE from 'three'
import { PLACES, place } from '../data/places'
import { FOLK, partsOf } from './people'
import { colored, SITES, type Building } from './town'
import { onStage, elevation } from './terrain'

export interface Obstacle { x: number; y: number; r: number }
/** A free segment: always on dry land, almost level and away from the walls. */
export function isClear(ax: number, ay: number, bx: number, by: number, o: Obstacle[]): boolean {
  const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(L / 0.3)); let q0 = elevation(ax, ay); if (q0 <= 0.05) return false
  for (let i = 0; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, y = ay + ((by - ay) * i) / n, q = elevation(x, y); if (q <= 0.05 || Math.abs(q - q0) > 0.3) return false; q0 = q; if (o.some(p => Math.hypot(p.x - x, p.y - y) < p.r)) return false } return true
}
/** Points to stop at, scattered around town and reachable. */
export function plazas(id: string, o: Obstacle[], R = 5.4): [number, number][] {
  const l = place(id), out: [number, number][] = []; for (let k = 0; k < 160 && out.length < 34; k++) { const a = k * 2.399, q = 0.7 + Math.sqrt(k / 160) * R, x = l.x + Math.cos(a) * q, y = l.y + Math.sin(a) * q * 0.86; if (elevation(x, y) > 0.1 && !o.some(p => Math.hypot(p.x - x, p.y - y) < p.r + 0.08) && !out.some(p => Math.hypot(p[0] - x, p[1] - y) < 0.7)) out.push([x, y]) } return out
}
/** How much room each building of that place takes up. */
export const footprints = (everyone: Building[], i: number): Obstacle[] => { const s = SITES[PLACES[i].id], v: { x: number; y: number; w: number; d: number }[] = everyone.filter(p => p.loc === i); return (s ? [...v, s] : v).flatMap(p => { const r = p.d / 2 + 0.2, n = Math.max(1, Math.ceil((p.w - p.d) / 0.7) + 1); return Array.from({ length: n }, (_, k) => ({ x: p.x + (n === 1 ? 0 : (k / (n - 1) - 0.5) * (p.w - p.d)), y: p.y, r })) }) }

const SIGNS = ['♪', '!', '♥', '…', '?', '☀']
const balloon = (s: string) => { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d')!; x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect(8, 6, 80, 66, 26); x.fill(); x.beginPath(); x.moveTo(38, 68); x.lineTo(48, 90); x.lineTo(58, 68); x.fill(); x.fillStyle = s === '♥' ? '#e0406a' : s === '!' ? '#e0402f' : '#24303f'; x.font = '700 46px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 48, 40); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }
interface One { g: THREE.Group; legs: THREE.Mesh[]; x: number; y: number; destination: [number, number] | null; stopped: number; phase: number; heading: number; v: number; s: number; tall: number }
export class Passersby {
  g = new THREE.Group(); private loc: string | null = null; private one: One[] = []; private points: [number, number][] = []; private o: Obstacle[] = []; private mat = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.9 }); private bubbles: { o: THREE.Sprite; t: number; up: () => THREE.Vector3 }[] = []; private tex = new Map<string, THREE.Texture>(); private nextOne = 2; private ballHeld: { o: THREE.Mesh; t: number }; private flight = 14
  constructor() { const p = new THREE.Mesh(colored([[new THREE.SphereGeometry(0.3, 16, 12).scale(1, 1.18, 1), '#ffffff', true], [new THREE.ConeGeometry(0.07, 0.1, 8).translate(0, -0.38, 0), '#ffffff'], [new THREE.CylinderGeometry(0.008, 0.008, 0.9, 4).translate(0, -0.86, 0), '#ffffff']]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 })); p.visible = false; p.castShadow = true; this.ballHeld = { o: p, t: 0 }; this.g.add(p) }
  private emptyOne() { this.one.forEach(u => { u.g.removeFromParent(); u.g.traverse(o => (o as THREE.Mesh).geometry?.dispose()) }); this.one = []; this.bubbles.forEach(b => { b.o.removeFromParent(); b.o.material.dispose() }); this.bubbles = []; this.ballHeld.o.visible = false }
  /** Changes town, or empties the streets if we are not in one. */
  city(id: string | null, o: Obstacle[], amount: number) {
    if (id === this.loc) return; this.loc = id; this.emptyOne(); if (!id) return; this.o = o; this.points = plazas(id, o); if (this.points.length < 3) return
    for (let i = 0; i < amount; i++) {
      const k = (i * 3 + id.length) % FOLK.length, p = partsOf(FOLK[k], 10), up = (g: THREE.BufferGeometry, x: number, y: number) => g.clone().translate(x, y, 0), g = new THREE.Group(), body = new THREE.Mesh(colored([...p.bust.map(([q, c, r]) => [up(q, 0, 0.46), c, r] as typeof p.bust[0]), ...p.head.map(([q, c, r]) => [up(q, 0, 0.84), c, r] as typeof p.bust[0]), ...[-1, 1].flatMap(s => p.arm.map(([q, c, r]) => [q.clone().rotateZ(s * 0.16).translate(s * 0.26, 0.8, 0), c, r] as typeof p.bust[0]))]), this.mat), legs = [-1, 1].map(s => { const m = new THREE.Mesh(colored(p.leg), this.mat); m.position.set(s * 0.12, 0.44, 0); return m }); body.castShadow = true; g.add(body, ...legs); this.g.add(g)
      const [x, y] = this.points[(i * 7) % this.points.length]; this.one.push({ g, legs, x, y, destination: null, stopped: Math.random() * 3, phase: i, heading: i, v: 0.7 + (i % 4) * 0.13, s: i % 4 === 3 ? 0.66 : 0.82, tall: elevation(x, y) })
    }
  }
  /** A little balloon above someone. */
  dice(s: string, up: () => THREE.Vector3) { let t = this.tex.get(s); if (!t) this.tex.set(s, (t = balloon(s))); const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); o.renderOrder = 6; this.g.add(o); this.bubbles.push({ o, t: 0, up }) }
  step(dt: number, sc: number, me: { x: number; y: number; h: number; isHidden: boolean }) {
    const everyone = Math.min(1.05, sc)
    for (const u of this.one) {
      if (!u.destination) { u.stopped -= dt; if (u.stopped < 0) { const v = this.points.filter(p => { const d = Math.hypot(p[0] - u.x, p[1] - u.y); return d > 0.6 && d < 3.4 && isClear(u.x, u.y, p[0], p[1], this.o) }); if (v.length) u.destination = v[Math.floor(Math.random() * v.length)]; else u.stopped = 2 } }
      if (u.destination) { const dx = u.destination[0] - u.x, dy = u.destination[1] - u.y, d = Math.hypot(dx, dy), a = u.v * dt; u.heading = Math.atan2(dx, dy); u.phase += dt * 9; if (d <= a) { u.x = u.destination[0]; u.y = u.destination[1]; u.destination = null; u.stopped = 1.5 + Math.random() * 6 } else { u.x += (dx / d) * a; u.y += (dy / d) * a } u.tall = elevation(u.x, u.y) }
      const v = onStage(u.x, u.y, u.tall), o = u.destination ? Math.sin(u.phase) : 0; u.g.position.copy(v); u.g.position.y += u.destination ? Math.abs(Math.cos(u.phase)) * 0.04 : 0; u.g.scale.setScalar(everyone * u.s); let g = u.heading - u.g.rotation.y; g = Math.atan2(Math.sin(g), Math.cos(g)); u.g.rotation.y += g * Math.min(1, dt * 7); u.legs[0].rotation.x = o * 0.7; u.legs[1].rotation.x = -o * 0.7
    }
    if (this.one.length) {
      this.nextOne -= dt; if (this.nextOne < 0) { this.nextOne = 4 + Math.random() * 5; const nearbyOne = this.one.find(u => Math.hypot(u.x - me.x, u.y - me.y) < 1.7), u = nearbyOne ?? this.one[Math.floor(Math.random() * this.one.length)]; this.dice(nearbyOne && !me.isHidden ? '!' : SIGNS[Math.floor(Math.random() * SIGNS.length)], () => u.g.position.clone().setY(u.g.position.y + u.g.scale.y * 1.75)); if (nearbyOne && !me.isHidden) { u.destination = null; u.stopped = 2.5; u.heading = Math.atan2(me.x - u.x, me.y - u.y) } }
      this.flight -= dt; if (this.flight < 0 && !this.ballHeld.o.visible) { this.flight = 26 + Math.random() * 24; const u = this.one[Math.floor(Math.random() * this.one.length)]; this.ballHeld.t = 0; this.ballHeld.o.visible = true; this.ballHeld.o.position.copy(u.g.position).add(new THREE.Vector3(0.3, 1.6, 0)); (this.ballHeld.o.material as THREE.MeshStandardMaterial).color.set(['#e2403a', '#ffd34d', '#4f9fcf', '#ee6d92'][Math.floor(Math.random() * 4)]); this.dice('!', () => u.g.position.clone().setY(u.g.position.y + u.g.scale.y * 1.75)) }
    }
    if (this.ballHeld.o.visible) { const p = this.ballHeld; p.t += dt; p.o.position.y += dt * 1.15; p.o.position.x += Math.sin(p.t * 1.3) * dt * 0.5 + dt * 0.25; p.o.rotation.z = Math.sin(p.t * 1.6) * 0.14; p.o.scale.setScalar(everyone * Math.min(1, p.t * 3)); if (p.t > 16) p.o.visible = false }
    for (const b of [...this.bubbles]) { b.t += dt; const k = Math.min(1, b.t * 6) * Math.min(1, Math.max(0, (2.2 - b.t) * 5)); b.o.position.copy(b.up()).y += 0.3 + Math.min(0.2, b.t * 0.5); b.o.scale.setScalar(Math.max(0.001, 0.62 * everyone * k * (1 + Math.max(0, 0.25 - b.t) * 1.4))); if (b.t > 2.2) { b.o.removeFromParent(); b.o.material.dispose(); this.bubbles = this.bubbles.filter(x => x !== b) } }
  }
}
