// The wildlife of the scale model: the inhabitants of every open area, strolling on the map.
import * as THREE from 'three'
import { PLACES } from '../data/places'
import { residents, species } from '../lib/gamedata'
import { H, W, elevation } from './terrain'
import { Puppet, takeSheet } from './puppets'

interface Beast { id: number; loc: number; x: number; y: number; tx: number; ty: number; h: number; waiting: number; step: number; fly: boolean; water: boolean; phase: number; bulk: number; p: Puppet | null; asked: boolean; born: number; companion?: boolean; follows?: boolean }
/** to scale with the houses and the player: recognisable, but no taller than a door (giants aside) */
const FLYING = 2, bulk = (id: number) => 0.8 + 0.72 * Math.min(1, Math.sqrt(species(id).ht / 22))
export class Fauna {
  g = new THREE.Group(); /** the player: the partner follows behind */ guide: { x: number; y: number; h: number } | null = null; private b: Beast[] = []; private network = false; private v = new THREE.Vector3()
  /** Works out again who is there: only species of areas already reached. */
  setUp(m: number, season: number, network: boolean, opened: (i: number) => boolean, companion: { id: number; x: number; y: number } | null) {
    const oldOnes = new Map(this.b.map(b => [b.loc + ':' + b.id + (b.companion ? 'c' : ''), b])), changed = network !== this.network; this.network = network; this.b = []
    const put = (id: number, loc: number, x: number, y: number, water: boolean, c = false) => {
      const k = loc + ':' + id + (c ? 'c' : ''), v = oldOnes.get(k); oldOnes.delete(k)
      if (v && !changed) { this.b.push(v); if (c) { v.tx = x; v.ty = y } return } v?.p?.toss()
      this.b.push({ id, loc, x, y, tx: x, ty: y, h: Math.max(0.1, elevation(x, y)), waiting: Math.random() * 3, step: 0, fly: !c && species(id).t.includes(FLYING), water, phase: Math.random() * 9, bulk: bulk(id), p: null, asked: false, born: 0, companion: c })
    }
    PLACES.forEach((l, i) => {
      if (!opened(i)) return
      const earth = residents(l.id, m, season, z => !/surf|rod|bridge/.test(z)), water = residents(l.id, m, season, z => /^surf|rod/.test(z)), pick = [...new Set([earth[0], earth[1], earth[3] ?? earth[2]].filter(Boolean).map(x => x.id))]
      pick.forEach((id, k) => { const q = this.search(l.x, l.y, 5.2, false, i * 7 + k * 3); if (q) put(id, i, q[0], q[1], false) })
      if (water[0]) { const q = this.search(l.x, l.y, 13, true, i * 5); if (q) put(water[0].id, i, q[0], q[1], true) }
    })
    if (companion) { const q = this.search(companion.x, companion.y, 2.6, false, 3) ?? [companion.x, companion.y]; put(companion.id, -1, q[0], q[1], false, true) }
    oldOnes.forEach(v => v.p?.toss())
  }
  private search(x: number, y: number, r: number, sea: boolean, seed: number): [number, number] | null {
    for (let i = 0; i < 60; i++) { const a = (seed + i) * 2.399, q = r * (0.28 + 0.72 * Math.sqrt(((seed * 13 + i * 7) % 60) / 60)), px = x + Math.cos(a) * q, py = y + Math.sin(a) * q, h = elevation(px, py); if (sea ? h < 0 && elevation(px + 1, py) < 0 && elevation(px - 1, py) < 0 && elevation(px, py + 1) < 0 && elevation(px, py - 1) < 0 : h > 0 && h < 5) return [px, py] }
    return null
  }
  step(dt: number, t: number, cam: THREE.PerspectiveCamera, center: THREE.Vector3, gap: number, tint: THREE.Color, sun: THREE.Vector3, openingAnim: (i: number) => number) {
    const ladder = THREE.MathUtils.clamp(gap / 40, 0.8, 1.5), radius = Math.min(40, gap * 0.8)
    const closeOnes = this.b.map(b => ({ b, d: Math.hypot(b.x - W / 2 - center.x, b.y - H / 2 - center.z) - (b.companion ? 99 : 0) })).sort((a, b) => a.d - b.d)
    closeOnes.forEach(({ b, d }, i) => {
      const yes = i < 18 && d < radius && gap < 95 && (b.loc < 0 || openingAnim(b.loc) > 0.9)
      if (yes && !b.p && !b.asked) { b.asked = true; void takeSheet(b.id, this.network).then(f => { b.asked = false; if (!this.b.includes(b)) return; b.p = new Puppet(f, b.bulk); this.g.add(b.p.g) }) }
      if (!b.p) return
      b.born = THREE.MathUtils.clamp(b.born + (yes ? dt * 1.8 : -dt * 3), 0, 1); b.p.g.visible = b.born > 0; if (!b.p.g.visible) return
      // strolls in little hops, then stops to look around
      const dx = b.tx - b.x, dy = b.ty - b.y, L = Math.hypot(dx, dy)
      if (b.companion && this.guide) {
        const u = this.guide, ux = u.x - b.x, uy = u.y - b.y, D = Math.hypot(ux, uy); b.tx = b.x; b.ty = b.y
        if (D > 14) { b.x = u.x; b.y = u.y; b.h = u.h; b.born = 0.2 } else if (D > (b.follows ? 0.06 : 0.35)) { b.follows = true; const v = Math.min(D, dt * Math.max(1.3, D * 3)); b.x += (ux / D) * v; b.y += (uy / D) * v; b.step += dt * 9; this.v.set(ux, 0, uy).applyQuaternion(cam.quaternion.clone().invert()); if (Math.abs(this.v.x) > 0.05) b.p.mirror = this.v.x > 0 ? -1 : 1 } else b.follows = false
      } else if (L > 0.12) {
        const v = (b.fly ? 1.5 : b.water ? 0.8 : 1.05) * dt, nx = b.x + (dx / L) * v, ny = b.y + (dy / L) * v, q = elevation(nx, ny)
        if (!b.fly && (b.water ? q > 0 : q < 0 || Math.abs(q - b.h) > 0.7)) { b.tx = b.x; b.ty = b.y } else { b.x = nx; b.y = ny; b.step += dt * 8.5; this.v.set(dx, 0, dy).applyQuaternion(cam.quaternion.clone().invert()); if (Math.abs(this.v.x) > 0.05) b.p.mirror = this.v.x > 0 ? -1 : 1 }
      } else if ((b.waiting -= dt) < 0) {
        b.waiting = 1.5 + Math.random() * 5; const c = b.loc >= 0 ? PLACES[b.loc] : { x: b.x, y: b.y }, r = b.companion ? 1.4 : b.water ? 3 : 2.2, a = Math.random() * 6.28, px = b.x + Math.cos(a) * r, py = b.y + Math.sin(a) * r
        if (b.companion || b.water || Math.hypot(px - c.x, py - c.y) < 6) { b.tx = px; b.ty = py }
      }
      const follows = b.companion && this.guide, still = follows ? !b.follows : L <= 0.12, q = follows ? Math.max(this.guide!.h, elevation(b.x, b.y)) : b.water ? 0.02 : Math.max(0.1, elevation(b.x, b.y)); b.h += (q - b.h) * Math.min(1, dt * 9)
      const jump = still || b.fly || b.water ? 0 : Math.abs(Math.sin(b.step)) * 0.3, entry = b.born < 1 ? Math.sin(b.born * Math.PI) * 1.5 : 0, s = ladder * (b.companion ? 1.1 : 1) * (b.born < 1 ? 0.2 + 0.8 * b.born : 1)
      b.p.g.position.set(b.x - W / 2, b.h, b.y - H / 2); b.p.g.scale.setScalar(s)
      b.p.raise = entry + jump + (b.fly ? 1.15 + Math.sin(t * 1.9 + b.phase) * 0.25 : b.water ? -0.15 + Math.sin(t * 1.4 + b.phase) * 0.1 : 0)
      b.p.squash = 1 + (still ? Math.sin(t * 2.6 + b.phase) * 0.012 : Math.cos(b.step * 2) * 0.05); b.p.step(dt, cam, tint, sun, 0.62, 0.34)
    })
  }
  /** Who is under the finger? */
  touch(px: number, py: number, cam: THREE.Camera, w: number, h: number): { id: number; loc: string | null } | null {
    let best: Beast | null = null, bd = 1e9; const v = this.v
    for (const b of this.b) if (b.p?.g.visible && b.born > 0.8) { v.copy(b.p.g.position); v.y += b.p.raise + b.bulk * 0.5 * b.p.g.scale.y; v.project(cam); if (v.z > 1) continue; const d = Math.hypot((v.x * 0.5 + 0.5) * w - px, (-v.y * 0.5 + 0.5) * h - py); if (d < 34 && d < bd) { bd = d; best = b } }
    return best && { id: best.id, loc: best.loc < 0 ? null : PLACES[best.loc].id }
  }
  get alive() { return this.b.filter(b => b.p?.g.visible).length }
}
