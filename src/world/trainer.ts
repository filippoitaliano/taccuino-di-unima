// The player, on the scale model: a little trainer modelled by hand, walking along the roads when you change area.
import * as THREE from 'three'
import { PLACES, ROADS } from '../data/places'
import { onStage, elevation, road } from './terrain'
import { colored, type Part } from './town'

export type Hero = 'm' | 'f'
export interface Point { x: number; y: number; h: number; sea: boolean }
const round = (r: number, sx: number, sy: number, sz: number, x: number, y: number, z: number) => new THREE.SphereGeometry(r, 18, 14).scale(sx, sy, sz).translate(x, y, z)
const tube = (a: number, b: number, h: number, x: number, y: number, z = 0) => new THREE.CylinderGeometry(a, b, h, 12).translate(x, y, z)
const SKIN = '#f7cda8', DARK = '#2c2a33'
/** Every part has its origin at its joint, so rotating it is enough. */
export function parts(e: Hero): Record<'head' | 'bust' | 'arm' | 'leg', Part[]> {
  const eyes: Part[] = [-1, 1].flatMap(s => [[round(0.055, 0.8, 1.35, 0.5, s * 0.135, 0.27, 0.325), DARK, true], [round(0.018, 1, 1, 1, s * 0.135 + 0.015, 0.31, 0.352), '#ffffff', true]] as Part[])
  const faceShape: Part[] = [[round(0.36, 1, 0.95, 0.96, 0, 0.33, 0), SKIN, true], ...eyes]
  if (e === 'm') return {
    head: [...faceShape, [round(0.375, 1.02, 0.82, 0.92, 0, 0.36, -0.07), '#6a4428', true], [new THREE.SphereGeometry(0.4, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.47).translate(0, 0.4, -0.01), '#d8322f', true], [new THREE.SphereGeometry(0.405, 14, 10, Math.PI * 0.28, Math.PI * 0.44, 0.1, Math.PI * 0.36).translate(0, 0.4, -0.01), '#ffffff', true], [new THREE.CylinderGeometry(0.31, 0.31, 0.045, 18, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 0.95).translate(0, 0.42, 0.24), '#d8322f']],
    bust: [[tube(0.19, 0.26, 0.42, 0, 0.2), '#2f6fc4', true], [tube(0.262, 0.262, 0.07, 0, 0.01), '#20242e'], [new THREE.BoxGeometry(0.09, 0.36, 0.05).translate(0, 0.2, 0.215), '#f4f4f0'], [round(0.2, 1, 1.15, 0.7, 0, 0.22, -0.26), '#26364f', true]],
    arm: [[tube(0.075, 0.085, 0.27, 0, -0.12), '#2f6fc4', true], [round(0.078, 1, 1, 1, 0, -0.29, 0), SKIN, true]],
    leg: [[tube(0.1, 0.095, 0.34, 0, -0.16), '#3b4150', true], [round(0.12, 0.95, 0.7, 1.35, 0, -0.37, 0.045), '#c93a34', true]],
  }
  return {
    head: [...faceShape, [round(0.38, 1.03, 0.92, 0.9, 0, 0.33, -0.08), '#7b4a2b', true], [round(0.17, 1.25, 1, 1, 0, 0.3, -0.44), '#7b4a2b', true], [round(0.19, 1.2, 1.35, 1, 0, 0.05, -0.55), '#85522f', true], [round(0.14, 1, 1.3, 1, 0, -0.2, -0.56), '#7b4a2b', true], [new THREE.SphereGeometry(0.4, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.47).translate(0, 0.4, -0.01), '#ffffff', true], [new THREE.CylinderGeometry(0.31, 0.31, 0.045, 18, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 0.95).translate(0, 0.42, 0.24), '#ee6d92'], [round(0.1, 1, 1, 0.35, 0, 0.6, 0.33), '#ee6d92', true]],
    bust: [[tube(0.17, 0.22, 0.42, 0, 0.2), '#ffffff', true], [new THREE.CylinderGeometry(0.185, 0.23, 0.34, 12, 1, true, Math.PI * 0.2, Math.PI * 1.6).translate(0, 0.23, 0), '#2a2a32'], [tube(0.235, 0.25, 0.14, 0, 0), '#6ea4d2'], [round(0.18, 1, 1.1, 0.65, 0, 0.2, -0.25), '#ee6d92', true]],
    arm: [[tube(0.06, 0.06, 0.27, 0, -0.12), SKIN, true], [tube(0.075, 0.075, 0.06, 0, -0.23), '#2a2a32'], [round(0.07, 1, 1, 1, 0, -0.29, 0), SKIN, true]],
    leg: [[tube(0.08, 0.075, 0.2, 0, -0.08), SKIN, true], [tube(0.095, 0.1, 0.2, 0, -0.24), '#2a2a32', true], [round(0.115, 0.95, 0.7, 1.35, 0, -0.37, 0.045), '#2a2a32', true]],
  }
}
/** Height at which the feet rest: the road, the deck of a bridge, or the surface of the water. */
const pose = (p: { x: number; y: number; h?: number }): Point => { const q = elevation(p.x, p.y); return { x: p.x, y: p.y, h: p.h ?? (q > 0 ? q : 0.05), sea: p.h === undefined && q <= 0 } }
const PATHS = new Map<string, [string, Point[]][]>()
for (const [a, b] of ROADS) { const p = road(a, b).map(pose); for (const [k, v, l] of [[a, b, p], [b, a, [...p].reverse()]] as [string, string, Point[]][]) PATHS.set(k, [...(PATHS.get(k) ?? []), [v, l]]) }
/** The shortest walk between two places already open; null if there is none within walking distance. */
export function walkPath(from: string, a: string, opening: (id: string) => boolean, maximum = 5): Point[] | null {
  const before = new Map<string, [string, Point[]] | null>([[from, null]]); let edge = [from]
  for (let k = 0; k < maximum && edge.length && !before.has(a); k++) { const then: string[] = []; for (const q of edge) for (const [v, l] of PATHS.get(q) ?? []) if (!before.has(v) && opening(v)) { before.set(v, [q, l]); then.push(v) } edge = then }
  if (!before.has(a)) return null
  const strokes: Point[][] = []; for (let q = a; before.get(q); q = before.get(q)![0]) strokes.unshift(before.get(q)![1]); return strokes.flat()
}
/** Behind a building the outline remains. The depth is shifted a step towards the viewer, so the body does not cover itself. */
const seeThrough = new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.5, depthFunc: THREE.GreaterDepth, depthWrite: false, toneMapped: false, fog: false })
seeThrough.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vec4 pv = projectionMatrix * (mvPosition + vec4(0., 0., 2.2, 0.)); gl_Position.z = pv.z / pv.w * gl_Position.w;') }
export class Trainer {
  g = new THREE.Group(); /** where it is, in map coordinates */ x = 0; y = 0; h = 0; walks = false
  private body = new THREE.Group(); private pieces: Record<string, THREE.Mesh> = {}; private boat: THREE.Mesh; private who: Hero | null = null; private mat = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.85 })
  private loc: string | null = null; private row: Point[] = []; private outside: Point[] = []; private stepV = 2; private phase = 0; private waiting = 4; private heading = 0.5; private sea = 0; private jump = 0; private destination: Point | null = null; private opening: (id: string) => boolean = () => true
  constructor() {
    for (const k of ['bust', 'head', 'armL', 'armR', 'legL', 'legR']) { const m = new THREE.Mesh(new THREE.BufferGeometry(), this.mat); m.castShadow = true; const o = new THREE.Mesh(m.geometry, seeThrough); o.renderOrder = 5; m.add(o); this.pieces[k] = m; this.body.add(m) }
    const p = this.pieces; p.bust.position.y = 0.46; p.head.position.y = 0.84; p.armL.position.set(0.26, 0.8, 0); p.armR.position.set(-0.26, 0.8, 0); p.legL.position.set(0.12, 0.44, 0); p.legR.position.set(-0.12, 0.44, 0)
    this.boat = new THREE.Mesh(colored([[new THREE.SphereGeometry(0.62, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(0.8, 0.55, 1.25).translate(0, 0.3, 0), '#ffffff', true], [new THREE.CylinderGeometry(0.62, 0.62, 0.05, 20).scale(0.84, 1, 1.29).translate(0, 0.3, 0), '#e0402f']]), this.mat); this.boat.castShadow = true
    this.g.add(this.body, this.boat); this.outfit('m')
  }
  outfit(e: Hero) {
    if (e === this.who) return; this.who = e; const p = parts(e); Object.values(this.pieces).forEach(m => m.geometry.dispose())
    this.pieces.bust.geometry = colored(p.bust); this.pieces.head.geometry = colored(p.head); this.pieces.armL.geometry = colored(p.arm); this.pieces.armR.geometry = colored(p.arm); this.pieces.legL.geometry = colored(p.leg); this.pieces.legR.geometry = colored(p.leg); Object.values(this.pieces).forEach(m => { (m.children[0] as THREE.Mesh).geometry = m.geometry })
  }
  private trail: Point[] = []
  private put(p: Point) { this.x = p.x; this.y = p.y; this.h = p.h; this.sea = p.sea ? 1 : 0; const gone = PATHS.get(this.loc ?? '')?.find(v => this.opening(v[0]) && !v[1][2]?.sea)?.[1]; this.trail = gone ? [...gone.slice(1, 3).reverse(), p] : [p] }
  /** The point of the road just walked that lies `d` steps back: the partner walks there. */
  behind(d: number): { x: number; y: number; h: number } { let here: { x: number; y: number; h: number } = this; for (let i = this.trail.length - 1; i >= 0; i--) { const p = this.trail[i], s = Math.hypot(p.x - here.x, p.y - here.y); if (s >= d) { const k = d / s; return { x: here.x + (p.x - here.x) * k, y: here.y + (p.y - here.y) * k, h: here.h + (p.h - here.h) * k } } d -= s; here = p } return { x: here.x, y: here.y, h: here.h } }
  /** Goes to a place: on foot if it is near, with a leap if it is far. */
  goTo(id: string, opening: (id: string) => boolean, instantly: boolean) {
    this.opening = opening; const l = PLACES.find(q => q.id === id)!, here = pose(this.center(id) ?? l), cameFrom = this.loc; if (cameFrom === id && !instantly) return; this.loc = id; this.door = null
    if (instantly || !cameFrom) { this.row = []; this.outside = []; this.destination = null; this.jump = 0; this.put(here); return }
    const gone = this.destination ? null : walkPath(cameFrom, id, opening)
    if (!gone) { this.row = []; this.outside = []; this.destination = here; this.jump = Math.max(this.jump, 0.001); return }
    // whoever changes their mind halfway goes back along the road first, without cutting across the fields
    const rest = this.row.length && !this.strolling ? this.row : [...this.outside].reverse(); this.row = [...rest, ...gone]; this.outside = []; this.strolling = false
    let L = 0, a: { x: number; y: number } = this; for (const p of this.row) { L += Math.hypot(p.x - a.x, p.y - a.y); a = p } this.stepV = THREE.MathUtils.clamp(L / 6, 2, 6)
  }
  private strolling = false; private door: { p: Point; inside: boolean; k: number } | null = null
  /** Goes in through a door and disappears behind it; with null it comes back out. */
  enter(p: { x: number; y: number } | null) { if (!p) { if (this.door) this.door.inside = false; return } if (this.door?.inside && this.door.p.x === p.x && this.door.p.y === p.y) return; if (this.destination || (this.row.length && !this.strolling)) return; const q = pose(p); this.door = { p: q, inside: true, k: this.door?.k ?? 0 }; this.row = []; this.stepV = 2 }
  get isHidden() { return !!this.door && this.door.k > 0.5 }
  /** Where the road goes in that place: on bridges it is the deck, not the water below. */
  private center(id: string) { return PATHS.get(id)?.[0]?.[1][0] }
  /** When standing still, now and then a few steps back and forth along a local road. */
  private wander() {
    const paths = (PATHS.get(this.loc!) ?? []).filter(v => this.opening(v[0])); if (!paths.length) return
    const [, l] = paths[Math.floor(Math.random() * paths.length)], n = Math.floor(Math.random() * 4), up = l.slice(0, n + 1).filter(p => !p.sea); this.row = [...[...this.outside].reverse(), ...up]; this.outside = up; this.strolling = true; this.stepV = 1.25
  }
  step(dt: number, t: number, gap: number, calm: boolean) {
    const u = this.door; if (u) { // towards the door, then inside; and the other way round when leaving
      const arrived = Math.hypot(u.p.x - this.x, u.p.y - this.y) < 0.12; if (u.inside) { if (!arrived && !this.row.length) { if (calm) this.put(u.p); else { this.row = [u.p]; this.outside = [u.p]; this.strolling = true } } if (arrived) u.k = Math.min(1, u.k + dt * 3.2) } else { u.k = Math.max(0, u.k - dt * 3.2); if (!u.k) { this.door = null; this.waiting = 1.2 } }
    }
    if (calm && (this.row.length || this.destination)) { this.put(this.destination ?? this.row[this.row.length - 1]); this.row = []; this.outside = []; this.destination = null; this.jump = 0 }
    if (this.jump > 0) { this.jump += dt / 0.55; if (this.jump >= 1 && this.destination) { this.put(this.destination); this.destination = null } if (this.jump >= 2) this.jump = 0 }
    let advance = this.jump ? 0 : this.stepV * dt; this.walks = this.row.length > 0 && !this.jump
    while (advance > 0 && this.row.length) {
      const p = this.row[0], dx = p.x - this.x, dy = p.y - this.y, d = Math.hypot(dx, dy); if (d > 0.02) this.heading = Math.atan2(dx, dy)
      if (d <= advance) { this.x = p.x; this.y = p.y; this.h = p.h; advance -= d; this.row.shift() } else { const k = advance / d; this.x += dx * k; this.y += dy * k; const q = elevation(this.x, this.y), straight = this.h + (p.h - this.h) * k, u = this.trail[this.trail.length - 1]; if (!u || Math.hypot(u.x - this.x, u.y - this.y) > 0.4) { this.trail.push({ x: this.x, y: this.y, h: this.h, sea: false }); if (this.trail.length > 24) this.trail.shift() } this.h = q > 0 && Math.abs(q - straight) < 0.5 ? q : straight; advance = 0 }
    }
    if (!this.walks && !calm && this.loc && !this.jump && !this.door) { this.waiting -= dt; if (this.waiting < 0) { this.waiting = 5 + Math.random() * 7; this.wander() } }
    const sc = THREE.MathUtils.clamp(gap / 26, 0.8, 2.8), gone = (this.jump ? Math.abs(1 - this.jump) : 1) * (1 - (this.door?.k ?? 0)), water = elevation(this.x, this.y) <= 0 && this.h < 0.4; this.sea += ((water ? 1 : 0) - this.sea) * Math.min(1, dt * 7)
    const v = this.g.position.copy(onStage(this.x, this.y, this.h)); v.y += (this.jump ? (1 - gone) * 5 : 0) + (water ? Math.sin(t * 2) * 0.05 : 0); this.g.scale.setScalar(Math.max(0.0001, sc * gone))
    let turn = this.heading - this.g.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); this.g.rotation.y += this.jump ? dt * 14 : turn * Math.min(1, dt * 9)
    this.boat.scale.setScalar(Math.max(0.0001, this.sea)); const p = this.pieces, feet = this.walks && this.sea < 0.5; if (feet) this.phase += dt * (5 + (this.stepV / sc) * 1.7); const o = feet ? Math.sin(this.phase) : 0, m = (k: string, r: number) => { p[k].rotation.x += (r - p[k].rotation.x) * Math.min(1, dt * 16) }
    m('legL', o * 0.75); m('legR', -o * 0.75); m('armL', -o * 0.8); m('armR', o * 0.8); p.armL.rotation.z = 0.16; p.armR.rotation.z = -0.16
    this.body.position.y = 0.03 + this.sea * 0.2 + (feet ? Math.abs(Math.cos(this.phase)) * 0.07 : 0); p.bust.scale.y = 1 + (feet ? 0 : Math.sin(t * 2.1) * 0.018)
    p.head.rotation.y += ((feet ? 0 : Math.sin(t * 0.5) * Math.max(0, Math.sin(t * 0.23)) * 0.6) - p.head.rotation.y) * Math.min(1, dt * 4); p.head.position.y = 0.84 + (feet ? 0 : Math.sin(t * 2.1) * 0.008)
  }
}
