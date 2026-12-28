// La vita in città, sul plastico: gente che passeggia fra le case, si saluta, e ogni tanto un palloncino che scappa.
import * as THREE from 'three'
import { LUOGHI, luogo } from '../data/luoghi'
import { GENTE, partiDi } from './gente'
import { colorate, SITI, type Edificio } from './paese'
import { inScena, quota } from './terreno'

export interface Ostacolo { x: number; y: number; r: number }
/** Un segmento libero: sempre all'asciutto, quasi in piano e lontano dai muri. */
export function libero(ax: number, ay: number, bx: number, by: number, o: Ostacolo[]): boolean {
  const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(L / 0.3)); let q0 = quota(ax, ay); if (q0 <= 0.05) return false
  for (let i = 0; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, y = ay + ((by - ay) * i) / n, q = quota(x, y); if (q <= 0.05 || Math.abs(q - q0) > 0.3) return false; q0 = q; if (o.some(p => Math.hypot(p.x - x, p.y - y) < p.r)) return false } return true
}
/** Punti in cui fermarsi, sparsi per la città e raggiungibili. */
export function piazze(id: string, o: Ostacolo[], R = 5.4): [number, number][] {
  const l = luogo(id), out: [number, number][] = []; for (let k = 0; k < 160 && out.length < 34; k++) { const a = k * 2.399, q = 0.7 + Math.sqrt(k / 160) * R, x = l.x + Math.cos(a) * q, y = l.y + Math.sin(a) * q * 0.86; if (quota(x, y) > 0.1 && !o.some(p => Math.hypot(p.x - x, p.y - y) < p.r + 0.08) && !out.some(p => Math.hypot(p[0] - x, p[1] - y) < 0.7)) out.push([x, y]) } return out
}
/** Quanto spazio occupa ogni edificio di quel posto. */
export const ingombri = (tutti: Edificio[], i: number): Ostacolo[] => { const s = SITI[LUOGHI[i].id], v: { x: number; y: number; w: number; d: number }[] = tutti.filter(p => p.loc === i); return (s ? [...v, s] : v).flatMap(p => { const r = p.d / 2 + 0.2, n = Math.max(1, Math.ceil((p.w - p.d) / 0.7) + 1); return Array.from({ length: n }, (_, k) => ({ x: p.x + (n === 1 ? 0 : (k / (n - 1) - 0.5) * (p.w - p.d)), y: p.y, r })) }) }

const SEGNI = ['♪', '!', '♥', '…', '?', '☀']
const fumetto = (s: string) => { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d')!; x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect(8, 6, 80, 66, 26); x.fill(); x.beginPath(); x.moveTo(38, 68); x.lineTo(48, 90); x.lineTo(58, 68); x.fill(); x.fillStyle = s === '♥' ? '#e0406a' : s === '!' ? '#e0402f' : '#24303f'; x.font = '700 46px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 48, 40); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }
interface Uno { g: THREE.Group; gambe: THREE.Mesh[]; x: number; y: number; meta: [number, number] | null; ferma: number; fase: number; verso: number; v: number; s: number; alto: number }
export class Passanti {
  g = new THREE.Group(); private loc: string | null = null; private uno: Uno[] = []; private punti: [number, number][] = []; private o: Ostacolo[] = []; private mat = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.9 }); private bolle: { o: THREE.Sprite; t: number; su: () => THREE.Vector3 }[] = []; private tex = new Map<string, THREE.Texture>(); private prossima = 2; private pall: { o: THREE.Mesh; t: number }; private volo = 14
  constructor() { const p = new THREE.Mesh(colorate([[new THREE.SphereGeometry(0.3, 16, 12).scale(1, 1.18, 1), '#ffffff', true], [new THREE.ConeGeometry(0.07, 0.1, 8).translate(0, -0.38, 0), '#ffffff'], [new THREE.CylinderGeometry(0.008, 0.008, 0.9, 4).translate(0, -0.86, 0), '#ffffff']]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 })); p.visible = false; p.castShadow = true; this.pall = { o: p, t: 0 }; this.g.add(p) }
  private vuota() { this.uno.forEach(u => { u.g.removeFromParent(); u.g.traverse(o => (o as THREE.Mesh).geometry?.dispose()) }); this.uno = []; this.bolle.forEach(b => { b.o.removeFromParent(); b.o.material.dispose() }); this.bolle = []; this.pall.o.visible = false }
  /** Cambia città, o svuota le strade se non si è in città. */
  citta(id: string | null, o: Ostacolo[], quanti: number) {
    if (id === this.loc) return; this.loc = id; this.vuota(); if (!id) return; this.o = o; this.punti = piazze(id, o); if (this.punti.length < 3) return
    for (let i = 0; i < quanti; i++) {
      const k = (i * 3 + id.length) % GENTE.length, p = partiDi(GENTE[k], 10), su = (g: THREE.BufferGeometry, x: number, y: number) => g.clone().translate(x, y, 0), g = new THREE.Group(), corpo = new THREE.Mesh(colorate([...p.busto.map(([q, c, r]) => [su(q, 0, 0.46), c, r] as typeof p.busto[0]), ...p.testa.map(([q, c, r]) => [su(q, 0, 0.84), c, r] as typeof p.busto[0]), ...[-1, 1].flatMap(s => p.braccio.map(([q, c, r]) => [q.clone().rotateZ(s * 0.16).translate(s * 0.26, 0.8, 0), c, r] as typeof p.busto[0]))]), this.mat), gambe = [-1, 1].map(s => { const m = new THREE.Mesh(colorate(p.gamba), this.mat); m.position.set(s * 0.12, 0.44, 0); return m }); corpo.castShadow = true; g.add(corpo, ...gambe); this.g.add(g)
      const [x, y] = this.punti[(i * 7) % this.punti.length]; this.uno.push({ g, gambe, x, y, meta: null, ferma: Math.random() * 3, fase: i, verso: i, v: 0.7 + (i % 4) * 0.13, s: i % 4 === 3 ? 0.66 : 0.82, alto: quota(x, y) })
    }
  }
  /** Una nuvoletta sopra qualcuno. */
  dice(s: string, su: () => THREE.Vector3) { let t = this.tex.get(s); if (!t) this.tex.set(s, (t = fumetto(s))); const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); o.renderOrder = 6; this.g.add(o); this.bolle.push({ o, t: 0, su }) }
  passo(dt: number, sc: number, io: { x: number; y: number; h: number; nascosto: boolean }) {
    const tutti = Math.min(1.05, sc)
    for (const u of this.uno) {
      if (!u.meta) { u.ferma -= dt; if (u.ferma < 0) { const v = this.punti.filter(p => { const d = Math.hypot(p[0] - u.x, p[1] - u.y); return d > 0.6 && d < 3.4 && libero(u.x, u.y, p[0], p[1], this.o) }); if (v.length) u.meta = v[Math.floor(Math.random() * v.length)]; else u.ferma = 2 } }
      if (u.meta) { const dx = u.meta[0] - u.x, dy = u.meta[1] - u.y, d = Math.hypot(dx, dy), a = u.v * dt; u.verso = Math.atan2(dx, dy); u.fase += dt * 9; if (d <= a) { u.x = u.meta[0]; u.y = u.meta[1]; u.meta = null; u.ferma = 1.5 + Math.random() * 6 } else { u.x += (dx / d) * a; u.y += (dy / d) * a } u.alto = quota(u.x, u.y) }
      const v = inScena(u.x, u.y, u.alto), o = u.meta ? Math.sin(u.fase) : 0; u.g.position.copy(v); u.g.position.y += u.meta ? Math.abs(Math.cos(u.fase)) * 0.04 : 0; u.g.scale.setScalar(tutti * u.s); let g = u.verso - u.g.rotation.y; g = Math.atan2(Math.sin(g), Math.cos(g)); u.g.rotation.y += g * Math.min(1, dt * 7); u.gambe[0].rotation.x = o * 0.7; u.gambe[1].rotation.x = -o * 0.7
    }
    if (this.uno.length) {
      this.prossima -= dt; if (this.prossima < 0) { this.prossima = 4 + Math.random() * 5; const vicino = this.uno.find(u => Math.hypot(u.x - io.x, u.y - io.y) < 1.7), u = vicino ?? this.uno[Math.floor(Math.random() * this.uno.length)]; this.dice(vicino && !io.nascosto ? '!' : SEGNI[Math.floor(Math.random() * SEGNI.length)], () => u.g.position.clone().setY(u.g.position.y + u.g.scale.y * 1.75)); if (vicino && !io.nascosto) { u.meta = null; u.ferma = 2.5; u.verso = Math.atan2(io.x - u.x, io.y - u.y) } }
      this.volo -= dt; if (this.volo < 0 && !this.pall.o.visible) { this.volo = 26 + Math.random() * 24; const u = this.uno[Math.floor(Math.random() * this.uno.length)]; this.pall.t = 0; this.pall.o.visible = true; this.pall.o.position.copy(u.g.position).add(new THREE.Vector3(0.3, 1.6, 0)); (this.pall.o.material as THREE.MeshStandardMaterial).color.set(['#e2403a', '#ffd34d', '#4f9fcf', '#ee6d92'][Math.floor(Math.random() * 4)]); this.dice('!', () => u.g.position.clone().setY(u.g.position.y + u.g.scale.y * 1.75)) }
    }
    if (this.pall.o.visible) { const p = this.pall; p.t += dt; p.o.position.y += dt * 1.15; p.o.position.x += Math.sin(p.t * 1.3) * dt * 0.5 + dt * 0.25; p.o.rotation.z = Math.sin(p.t * 1.6) * 0.14; p.o.scale.setScalar(tutti * Math.min(1, p.t * 3)); if (p.t > 16) p.o.visible = false }
    for (const b of [...this.bolle]) { b.t += dt; const k = Math.min(1, b.t * 6) * Math.min(1, Math.max(0, (2.2 - b.t) * 5)); b.o.position.copy(b.su()).y += 0.3 + Math.min(0.2, b.t * 0.5); b.o.scale.setScalar(Math.max(0.001, 0.62 * tutti * k * (1 + Math.max(0, 0.25 - b.t) * 1.4))); if (b.t > 2.2) { b.o.removeFromParent(); b.o.material.dispose(); this.bolle = this.bolle.filter(x => x !== b) } }
  }
}
