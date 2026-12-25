// La fauna del plastico: gli abitanti di ogni zona aperta, a spasso sulla carta.
import * as THREE from 'three'
import { LUOGHI } from '../data/luoghi'
import { abitanti, specie } from '../lib/dati'
import { H, W, quota } from './terreno'
import { Pupazzo, prendiFoglio } from './pupazzi'

interface Bestia { id: number; loc: number; x: number; y: number; tx: number; ty: number; h: number; attesa: number; passo: number; vola: boolean; acqua: boolean; fase: number; mole: number; p: Pupazzo | null; chiesto: boolean; nasce: number; compagno?: boolean; segue?: boolean }
/** in scala con le case e con chi gioca: riconoscibili, ma non più alti di una porta (salvo i giganti) */
const VOLANTE = 2, mole = (id: number) => 0.8 + 0.72 * Math.min(1, Math.sqrt(specie(id).ht / 22))
export class Fauna {
  g = new THREE.Group(); /** chi gioca: il compagno gli va dietro */ guida: { x: number; y: number; h: number } | null = null; private b: Bestia[] = []; private rete = false; private v = new THREE.Vector3()
  /** Ricalcola chi c'è: solo specie delle zone già raggiunte. */
  imposta(m: number, stagione: number, rete: boolean, aperti: (i: number) => boolean, compagno: { id: number; x: number; y: number } | null) {
    const vecchie = new Map(this.b.map(b => [b.loc + ':' + b.id + (b.compagno ? 'c' : ''), b])), cambio = rete !== this.rete; this.rete = rete; this.b = []
    const metti = (id: number, loc: number, x: number, y: number, acqua: boolean, c = false) => {
      const k = loc + ':' + id + (c ? 'c' : ''), v = vecchie.get(k); vecchie.delete(k)
      if (v && !cambio) { this.b.push(v); if (c) { v.tx = x; v.ty = y } return } v?.p?.butta()
      this.b.push({ id, loc, x, y, tx: x, ty: y, h: Math.max(0.1, quota(x, y)), attesa: Math.random() * 3, passo: 0, vola: !c && specie(id).t.includes(VOLANTE), acqua, fase: Math.random() * 9, mole: mole(id), p: null, chiesto: false, nasce: 0, compagno: c })
    }
    LUOGHI.forEach((l, i) => {
      if (!aperti(i)) return
      const terra = abitanti(l.id, m, stagione, z => !/surf|rod|bridge/.test(z)), acqua = abitanti(l.id, m, stagione, z => /^surf|rod/.test(z)), pick = [...new Set([terra[0], terra[1], terra[3] ?? terra[2]].filter(Boolean).map(x => x.id))]
      pick.forEach((id, k) => { const q = this.cerca(l.x, l.y, 5.2, false, i * 7 + k * 3); if (q) metti(id, i, q[0], q[1], false) })
      if (acqua[0]) { const q = this.cerca(l.x, l.y, 13, true, i * 5); if (q) metti(acqua[0].id, i, q[0], q[1], true) }
    })
    if (compagno) { const q = this.cerca(compagno.x, compagno.y, 2.6, false, 3) ?? [compagno.x, compagno.y]; metti(compagno.id, -1, q[0], q[1], false, true) }
    vecchie.forEach(v => v.p?.butta())
  }
  private cerca(x: number, y: number, r: number, mare: boolean, seme: number): [number, number] | null {
    for (let i = 0; i < 60; i++) { const a = (seme + i) * 2.399, q = r * (0.28 + 0.72 * Math.sqrt(((seme * 13 + i * 7) % 60) / 60)), px = x + Math.cos(a) * q, py = y + Math.sin(a) * q, h = quota(px, py); if (mare ? h < 0 && quota(px + 1, py) < 0 && quota(px - 1, py) < 0 && quota(px, py + 1) < 0 && quota(px, py - 1) < 0 : h > 0 && h < 5) return [px, py] }
    return null
  }
  passo(dt: number, t: number, cam: THREE.PerspectiveCamera, centro: THREE.Vector3, dist: number, tinta: THREE.Color, sole: THREE.Vector3, apertura: (i: number) => number) {
    const scala = THREE.MathUtils.clamp(dist / 40, 0.8, 1.5), raggio = Math.min(40, dist * 0.8)
    const vicine = this.b.map(b => ({ b, d: Math.hypot(b.x - W / 2 - centro.x, b.y - H / 2 - centro.z) - (b.compagno ? 99 : 0) })).sort((a, b) => a.d - b.d)
    vicine.forEach(({ b, d }, i) => {
      const si = i < 18 && d < raggio && dist < 95 && (b.loc < 0 || apertura(b.loc) > 0.9)
      if (si && !b.p && !b.chiesto) { b.chiesto = true; void prendiFoglio(b.id, this.rete).then(f => { b.chiesto = false; if (!this.b.includes(b)) return; b.p = new Pupazzo(f, b.mole); this.g.add(b.p.g) }) }
      if (!b.p) return
      b.nasce = THREE.MathUtils.clamp(b.nasce + (si ? dt * 1.8 : -dt * 3), 0, 1); b.p.g.visible = b.nasce > 0; if (!b.p.g.visible) return
      // passeggia a saltelli, poi si ferma a guardarsi intorno
      const dx = b.tx - b.x, dy = b.ty - b.y, L = Math.hypot(dx, dy)
      if (b.compagno && this.guida) {
        const u = this.guida, ux = u.x - b.x, uy = u.y - b.y, D = Math.hypot(ux, uy); b.tx = b.x; b.ty = b.y
        if (D > 14) { b.x = u.x; b.y = u.y; b.h = u.h; b.nasce = 0.2 } else if (D > (b.segue ? 0.06 : 0.35)) { b.segue = true; const v = Math.min(D, dt * Math.max(1.3, D * 3)); b.x += (ux / D) * v; b.y += (uy / D) * v; b.passo += dt * 9; this.v.set(ux, 0, uy).applyQuaternion(cam.quaternion.clone().invert()); if (Math.abs(this.v.x) > 0.05) b.p.specchio = this.v.x > 0 ? -1 : 1 } else b.segue = false
      } else if (L > 0.12) {
        const v = (b.vola ? 1.5 : b.acqua ? 0.8 : 1.05) * dt, nx = b.x + (dx / L) * v, ny = b.y + (dy / L) * v, q = quota(nx, ny)
        if (!b.vola && (b.acqua ? q > 0 : q < 0 || Math.abs(q - b.h) > 0.7)) { b.tx = b.x; b.ty = b.y } else { b.x = nx; b.y = ny; b.passo += dt * 8.5; this.v.set(dx, 0, dy).applyQuaternion(cam.quaternion.clone().invert()); if (Math.abs(this.v.x) > 0.05) b.p.specchio = this.v.x > 0 ? -1 : 1 }
      } else if ((b.attesa -= dt) < 0) {
        b.attesa = 1.5 + Math.random() * 5; const c = b.loc >= 0 ? LUOGHI[b.loc] : { x: b.x, y: b.y }, r = b.compagno ? 1.4 : b.acqua ? 3 : 2.2, a = Math.random() * 6.28, px = b.x + Math.cos(a) * r, py = b.y + Math.sin(a) * r
        if (b.compagno || b.acqua || Math.hypot(px - c.x, py - c.y) < 6) { b.tx = px; b.ty = py }
      }
      const segue = b.compagno && this.guida, fermo = segue ? !b.segue : L <= 0.12, q = segue ? Math.max(this.guida!.h, quota(b.x, b.y)) : b.acqua ? 0.02 : Math.max(0.1, quota(b.x, b.y)); b.h += (q - b.h) * Math.min(1, dt * 9)
      const salto = fermo || b.vola || b.acqua ? 0 : Math.abs(Math.sin(b.passo)) * 0.3, ent = b.nasce < 1 ? Math.sin(b.nasce * Math.PI) * 1.5 : 0, s = scala * (b.compagno ? 1.1 : 1) * (b.nasce < 1 ? 0.2 + 0.8 * b.nasce : 1)
      b.p.g.position.set(b.x - W / 2, b.h, b.y - H / 2); b.p.g.scale.setScalar(s)
      b.p.alza = ent + salto + (b.vola ? 1.15 + Math.sin(t * 1.9 + b.fase) * 0.25 : b.acqua ? -0.15 + Math.sin(t * 1.4 + b.fase) * 0.1 : 0)
      b.p.schiaccia = 1 + (fermo ? Math.sin(t * 2.6 + b.fase) * 0.012 : Math.cos(b.passo * 2) * 0.05); b.p.passo(dt, cam, tinta, sole, 0.62, 0.34)
    })
  }
  /** Chi c'è sotto il dito? */
  tocca(px: number, py: number, cam: THREE.Camera, w: number, h: number): { id: number; loc: string | null } | null {
    let best: Bestia | null = null, bd = 1e9; const v = this.v
    for (const b of this.b) if (b.p?.g.visible && b.nasce > 0.8) { v.copy(b.p.g.position); v.y += b.p.alza + b.mole * 0.5 * b.p.g.scale.y; v.project(cam); if (v.z > 1) continue; const d = Math.hypot((v.x * 0.5 + 0.5) * w - px, (-v.y * 0.5 + 0.5) * h - py); if (d < 34 && d < bd) { bd = d; best = b } }
    return best && { id: best.id, loc: best.loc < 0 ? null : LUOGHI[best.loc].id }
  }
  get vivi() { return this.b.filter(b => b.p?.g.visible).length }
}
