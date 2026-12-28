// Chi gioca, sul plastico: un piccolo allenatore modellato a mano, che cammina lungo le strade quando si cambia zona.
import * as THREE from 'three'
import { LUOGHI, STRADE } from '../data/luoghi'
import { inScena, quota, strada } from './terreno'
import { colorate, type Parte } from './paese'

export type Eroe = 'm' | 'f'
export interface Punto { x: number; y: number; h: number; mare: boolean }
const rotondo = (r: number, sx: number, sy: number, sz: number, x: number, y: number, z: number) => new THREE.SphereGeometry(r, 18, 14).scale(sx, sy, sz).translate(x, y, z)
const tubo = (a: number, b: number, h: number, x: number, y: number, z = 0) => new THREE.CylinderGeometry(a, b, h, 12).translate(x, y, z)
const PELLE = '#f7cda8', SCURO = '#2c2a33'
/** Ogni parte ha l'origine nella sua giuntura, così le basta ruotare. */
export function parti(e: Eroe): Record<'testa' | 'busto' | 'braccio' | 'gamba', Parte[]> {
  const occhi: Parte[] = [-1, 1].flatMap(s => [[rotondo(0.055, 0.8, 1.35, 0.5, s * 0.135, 0.27, 0.325), SCURO, true], [rotondo(0.018, 1, 1, 1, s * 0.135 + 0.015, 0.31, 0.352), '#ffffff', true]] as Parte[])
  const viso: Parte[] = [[rotondo(0.36, 1, 0.95, 0.96, 0, 0.33, 0), PELLE, true], ...occhi]
  if (e === 'm') return {
    testa: [...viso, [rotondo(0.375, 1.02, 0.82, 0.92, 0, 0.36, -0.07), '#6a4428', true], [new THREE.SphereGeometry(0.4, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.47).translate(0, 0.4, -0.01), '#d8322f', true], [new THREE.SphereGeometry(0.405, 14, 10, Math.PI * 0.28, Math.PI * 0.44, 0.1, Math.PI * 0.36).translate(0, 0.4, -0.01), '#ffffff', true], [new THREE.CylinderGeometry(0.31, 0.31, 0.045, 18, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 0.95).translate(0, 0.42, 0.24), '#d8322f']],
    busto: [[tubo(0.19, 0.26, 0.42, 0, 0.2), '#2f6fc4', true], [tubo(0.262, 0.262, 0.07, 0, 0.01), '#20242e'], [new THREE.BoxGeometry(0.09, 0.36, 0.05).translate(0, 0.2, 0.215), '#f4f4f0'], [rotondo(0.2, 1, 1.15, 0.7, 0, 0.22, -0.26), '#26364f', true]],
    braccio: [[tubo(0.075, 0.085, 0.27, 0, -0.12), '#2f6fc4', true], [rotondo(0.078, 1, 1, 1, 0, -0.29, 0), PELLE, true]],
    gamba: [[tubo(0.1, 0.095, 0.34, 0, -0.16), '#3b4150', true], [rotondo(0.12, 0.95, 0.7, 1.35, 0, -0.37, 0.045), '#c93a34', true]],
  }
  return {
    testa: [...viso, [rotondo(0.38, 1.03, 0.92, 0.9, 0, 0.33, -0.08), '#7b4a2b', true], [rotondo(0.17, 1.25, 1, 1, 0, 0.3, -0.44), '#7b4a2b', true], [rotondo(0.19, 1.2, 1.35, 1, 0, 0.05, -0.55), '#85522f', true], [rotondo(0.14, 1, 1.3, 1, 0, -0.2, -0.56), '#7b4a2b', true], [new THREE.SphereGeometry(0.4, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.47).translate(0, 0.4, -0.01), '#ffffff', true], [new THREE.CylinderGeometry(0.31, 0.31, 0.045, 18, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 0.95).translate(0, 0.42, 0.24), '#ee6d92'], [rotondo(0.1, 1, 1, 0.35, 0, 0.6, 0.33), '#ee6d92', true]],
    busto: [[tubo(0.17, 0.22, 0.42, 0, 0.2), '#ffffff', true], [new THREE.CylinderGeometry(0.185, 0.23, 0.34, 12, 1, true, Math.PI * 0.2, Math.PI * 1.6).translate(0, 0.23, 0), '#2a2a32'], [tubo(0.235, 0.25, 0.14, 0, 0), '#6ea4d2'], [rotondo(0.18, 1, 1.1, 0.65, 0, 0.2, -0.25), '#ee6d92', true]],
    braccio: [[tubo(0.06, 0.06, 0.27, 0, -0.12), PELLE, true], [tubo(0.075, 0.075, 0.06, 0, -0.23), '#2a2a32'], [rotondo(0.07, 1, 1, 1, 0, -0.29, 0), PELLE, true]],
    gamba: [[tubo(0.08, 0.075, 0.2, 0, -0.08), PELLE, true], [tubo(0.095, 0.1, 0.2, 0, -0.24), '#2a2a32', true], [rotondo(0.115, 0.95, 0.7, 1.35, 0, -0.37, 0.045), '#2a2a32', true]],
  }
}
/** Altezza a cui si posano i piedi: la strada, l'impalcato di un ponte, oppure il pelo dell'acqua. */
const posa = (p: { x: number; y: number; h?: number }): Punto => { const q = quota(p.x, p.y); return { x: p.x, y: p.y, h: p.h ?? (q > 0 ? q : 0.05), mare: p.h === undefined && q <= 0 } }
const VIE = new Map<string, [string, Punto[]][]>()
for (const [a, b] of STRADE) { const p = strada(a, b).map(posa); for (const [k, v, l] of [[a, b, p], [b, a, [...p].reverse()]] as [string, string, Punto[]][]) VIE.set(k, [...(VIE.get(k) ?? []), [v, l]]) }
/** Il cammino più corto fra due luoghi già aperti; null se non ce n'è uno a portata di gambe. */
export function cammino(da: string, a: string, aperto: (id: string) => boolean, massimo = 5): Punto[] | null {
  const prima = new Map<string, [string, Punto[]] | null>([[da, null]]); let bordo = [da]
  for (let k = 0; k < massimo && bordo.length && !prima.has(a); k++) { const poi: string[] = []; for (const q of bordo) for (const [v, l] of VIE.get(q) ?? []) if (!prima.has(v) && aperto(v)) { prima.set(v, [q, l]); poi.push(v) } bordo = poi }
  if (!prima.has(a)) return null
  const tratti: Punto[][] = []; for (let q = a; prima.get(q); q = prima.get(q)![0]) tratti.unshift(prima.get(q)![1]); return tratti.flat()
}
/** Dietro a un palazzo resta la sagoma. La profondità è spostata di un passo verso chi guarda, così il corpo non copre sé stesso. */
const traspare = new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.5, depthFunc: THREE.GreaterDepth, depthWrite: false, toneMapped: false, fog: false })
traspare.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vec4 pv = projectionMatrix * (mvPosition + vec4(0., 0., 2.2, 0.)); gl_Position.z = pv.z / pv.w * gl_Position.w;') }
export class Allenatore {
  g = new THREE.Group(); /** dove si trova, in coordinate della mappa */ x = 0; y = 0; h = 0; cammina = false
  private corpo = new THREE.Group(); private pezzi: Record<string, THREE.Mesh> = {}; private barca: THREE.Mesh; private chi: Eroe | null = null; private mat = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.85 })
  private loc: string | null = null; private fila: Punto[] = []; private fuori: Punto[] = []; private passoV = 2; private fase = 0; private attesa = 4; private verso = 0.5; private mare = 0; private salto = 0; private meta: Punto | null = null; private aperto: (id: string) => boolean = () => true
  constructor() {
    for (const k of ['busto', 'testa', 'braccioS', 'braccioD', 'gambaS', 'gambaD']) { const m = new THREE.Mesh(new THREE.BufferGeometry(), this.mat); m.castShadow = true; const o = new THREE.Mesh(m.geometry, traspare); o.renderOrder = 5; m.add(o); this.pezzi[k] = m; this.corpo.add(m) }
    const p = this.pezzi; p.busto.position.y = 0.46; p.testa.position.y = 0.84; p.braccioS.position.set(0.26, 0.8, 0); p.braccioD.position.set(-0.26, 0.8, 0); p.gambaS.position.set(0.12, 0.44, 0); p.gambaD.position.set(-0.12, 0.44, 0)
    this.barca = new THREE.Mesh(colorate([[new THREE.SphereGeometry(0.62, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(0.8, 0.55, 1.25).translate(0, 0.3, 0), '#ffffff', true], [new THREE.CylinderGeometry(0.62, 0.62, 0.05, 20).scale(0.84, 1, 1.29).translate(0, 0.3, 0), '#e0402f']]), this.mat); this.barca.castShadow = true
    this.g.add(this.corpo, this.barca); this.veste('m')
  }
  veste(e: Eroe) {
    if (e === this.chi) return; this.chi = e; const p = parti(e); Object.values(this.pezzi).forEach(m => m.geometry.dispose())
    this.pezzi.busto.geometry = colorate(p.busto); this.pezzi.testa.geometry = colorate(p.testa); this.pezzi.braccioS.geometry = colorate(p.braccio); this.pezzi.braccioD.geometry = colorate(p.braccio); this.pezzi.gambaS.geometry = colorate(p.gamba); this.pezzi.gambaD.geometry = colorate(p.gamba); Object.values(this.pezzi).forEach(m => { (m.children[0] as THREE.Mesh).geometry = m.geometry })
  }
  private scia: Punto[] = []
  private metti(p: Punto) { this.x = p.x; this.y = p.y; this.h = p.h; this.mare = p.mare ? 1 : 0; const via = VIE.get(this.loc ?? '')?.find(v => this.aperto(v[0]) && !v[1][2]?.mare)?.[1]; this.scia = via ? [...via.slice(1, 3).reverse(), p] : [p] }
  /** Il punto della strada appena fatta che sta `d` passi indietro: lì cammina il compagno. */
  dietro(d: number): { x: number; y: number; h: number } { let qui: { x: number; y: number; h: number } = this; for (let i = this.scia.length - 1; i >= 0; i--) { const p = this.scia[i], s = Math.hypot(p.x - qui.x, p.y - qui.y); if (s >= d) { const k = d / s; return { x: qui.x + (p.x - qui.x) * k, y: qui.y + (p.y - qui.y) * k, h: qui.h + (p.h - qui.h) * k } } d -= s; qui = p } return { x: qui.x, y: qui.y, h: qui.h } }
  /** Va in un luogo: a piedi se è vicino, con un balzo se è lontano. */
  vai(id: string, aperto: (id: string) => boolean, subito: boolean) {
    this.aperto = aperto; const l = LUOGHI.find(q => q.id === id)!, qui = posa(this.centro(id) ?? l), era = this.loc; if (era === id && !subito) return; this.loc = id; this.porta = null
    if (subito || !era) { this.fila = []; this.fuori = []; this.meta = null; this.salto = 0; this.metti(qui); return }
    const via = this.meta ? null : cammino(era, id, aperto)
    if (!via) { this.fila = []; this.fuori = []; this.meta = qui; this.salto = Math.max(this.salto, 0.001); return }
    // chi cambia idea a metà strada torna prima sui suoi passi, senza tagliare per i campi
    const resto = this.fila.length && !this.spasso ? this.fila : [...this.fuori].reverse(); this.fila = [...resto, ...via]; this.fuori = []; this.spasso = false
    let L = 0, a: { x: number; y: number } = this; for (const p of this.fila) { L += Math.hypot(p.x - a.x, p.y - a.y); a = p } this.passoV = THREE.MathUtils.clamp(L / 6, 2, 6)
  }
  private spasso = false; private porta: { p: Punto; dentro: boolean; k: number } | null = null
  /** Entra da una porta e sparisce dietro; con null torna fuori. */
  entra(p: { x: number; y: number } | null) { if (!p) { if (this.porta) this.porta.dentro = false; return } if (this.porta?.dentro && this.porta.p.x === p.x && this.porta.p.y === p.y) return; if (this.meta || (this.fila.length && !this.spasso)) return; const q = posa(p); this.porta = { p: q, dentro: true, k: this.porta?.k ?? 0 }; this.fila = []; this.passoV = 2 }
  get nascosto() { return !!this.porta && this.porta.k > 0.5 }
  /** Dove passa la strada in quel luogo: sui ponti è l'impalcato, non l'acqua sotto. */
  private centro(id: string) { return VIE.get(id)?.[0]?.[1][0] }
  /** Da fermi, ogni tanto due passi avanti e indietro lungo una strada del posto. */
  private gironzola() {
    const vie = (VIE.get(this.loc!) ?? []).filter(v => this.aperto(v[0])); if (!vie.length) return
    const [, l] = vie[Math.floor(Math.random() * vie.length)], n = Math.floor(Math.random() * 4), su = l.slice(0, n + 1).filter(p => !p.mare); this.fila = [...[...this.fuori].reverse(), ...su]; this.fuori = su; this.spasso = true; this.passoV = 1.25
  }
  passo(dt: number, t: number, dist: number, calmo: boolean) {
    const u = this.porta; if (u) { // verso la porta, poi dentro; e il contrario quando si esce
      const arrivato = Math.hypot(u.p.x - this.x, u.p.y - this.y) < 0.12; if (u.dentro) { if (!arrivato && !this.fila.length) { if (calmo) this.metti(u.p); else { this.fila = [u.p]; this.fuori = [u.p]; this.spasso = true } } if (arrivato) u.k = Math.min(1, u.k + dt * 3.2) } else { u.k = Math.max(0, u.k - dt * 3.2); if (!u.k) { this.porta = null; this.attesa = 1.2 } }
    }
    if (calmo && (this.fila.length || this.meta)) { this.metti(this.meta ?? this.fila[this.fila.length - 1]); this.fila = []; this.fuori = []; this.meta = null; this.salto = 0 }
    if (this.salto > 0) { this.salto += dt / 0.55; if (this.salto >= 1 && this.meta) { this.metti(this.meta); this.meta = null } if (this.salto >= 2) this.salto = 0 }
    let avanza = this.salto ? 0 : this.passoV * dt; this.cammina = this.fila.length > 0 && !this.salto
    while (avanza > 0 && this.fila.length) {
      const p = this.fila[0], dx = p.x - this.x, dy = p.y - this.y, d = Math.hypot(dx, dy); if (d > 0.02) this.verso = Math.atan2(dx, dy)
      if (d <= avanza) { this.x = p.x; this.y = p.y; this.h = p.h; avanza -= d; this.fila.shift() } else { const k = avanza / d; this.x += dx * k; this.y += dy * k; const q = quota(this.x, this.y), dritto = this.h + (p.h - this.h) * k, u = this.scia[this.scia.length - 1]; if (!u || Math.hypot(u.x - this.x, u.y - this.y) > 0.4) { this.scia.push({ x: this.x, y: this.y, h: this.h, mare: false }); if (this.scia.length > 24) this.scia.shift() } this.h = q > 0 && Math.abs(q - dritto) < 0.5 ? q : dritto; avanza = 0 }
    }
    if (!this.cammina && !calmo && this.loc && !this.salto && !this.porta) { this.attesa -= dt; if (this.attesa < 0) { this.attesa = 5 + Math.random() * 7; this.gironzola() } }
    const sc = THREE.MathUtils.clamp(dist / 26, 0.8, 2.8), via = (this.salto ? Math.abs(1 - this.salto) : 1) * (1 - (this.porta?.k ?? 0)), acqua = quota(this.x, this.y) <= 0 && this.h < 0.4; this.mare += ((acqua ? 1 : 0) - this.mare) * Math.min(1, dt * 7)
    const v = this.g.position.copy(inScena(this.x, this.y, this.h)); v.y += (this.salto ? (1 - via) * 5 : 0) + (acqua ? Math.sin(t * 2) * 0.05 : 0); this.g.scale.setScalar(Math.max(0.0001, sc * via))
    let giro = this.verso - this.g.rotation.y; giro = Math.atan2(Math.sin(giro), Math.cos(giro)); this.g.rotation.y += this.salto ? dt * 14 : giro * Math.min(1, dt * 9)
    this.barca.scale.setScalar(Math.max(0.0001, this.mare)); const p = this.pezzi, piedi = this.cammina && this.mare < 0.5; if (piedi) this.fase += dt * (5 + (this.passoV / sc) * 1.7); const o = piedi ? Math.sin(this.fase) : 0, m = (k: string, r: number) => { p[k].rotation.x += (r - p[k].rotation.x) * Math.min(1, dt * 16) }
    m('gambaS', o * 0.75); m('gambaD', -o * 0.75); m('braccioS', -o * 0.8); m('braccioD', o * 0.8); p.braccioS.rotation.z = 0.16; p.braccioD.rotation.z = -0.16
    this.corpo.position.y = 0.03 + this.mare * 0.2 + (piedi ? Math.abs(Math.cos(this.fase)) * 0.07 : 0); p.busto.scale.y = 1 + (piedi ? 0 : Math.sin(t * 2.1) * 0.018)
    p.testa.rotation.y += ((piedi ? 0 : Math.sin(t * 0.5) * Math.max(0, Math.sin(t * 0.23)) * 0.6) - p.testa.rotation.y) * Math.min(1, dt * 4); p.testa.position.y = 0.84 + (piedi ? 0 : Math.sin(t * 2.1) * 0.008)
  }
}
