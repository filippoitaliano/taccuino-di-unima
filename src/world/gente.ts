// Persone modellate a mano: chi lavora negli edifici, chi passeggia in città, chi fa il tifo sugli spalti. Tutte originali.
import * as THREE from 'three'
import { colorate, type Parte } from './paese'

export interface Aspetto { pelle: string; capelli: string; taglio: 'corto' | 'lungo' | 'coda' | 'ricci' | 'crocchia'; maglia: string; sotto: string; gonna?: boolean; cappello?: string; /** un camice o una giacca lunga sopra la maglia */ camice?: string; occhiali?: boolean }
export type Pezzi = Record<'testa' | 'busto' | 'braccio' | 'gamba', Parte[]>
const SCURO = '#2c2a33'
/** Ogni parte ha l'origine nella sua giuntura. `f`: quanto sono fini le sfere. */
export function partiDi(a: Aspetto, f = 16): Pezzi {
  const R = (r: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, n = f) => new THREE.SphereGeometry(r, n, Math.max(5, Math.round(n * 0.7))).scale(sx, sy, sz).translate(x, y, z), T = (p: number, q: number, h: number, y: number, x = 0, z = 0) => new THREE.CylinderGeometry(p, q, h, Math.max(7, f * 0.7 | 0)).translate(x, y, z), C = a.capelli, piccolo = Math.max(6, f >> 1)
  const testa: Parte[] = [[R(0.36, 1, 0.95, 0.96, 0, 0.33, 0), a.pelle, true], ...[-1, 1].map(s => [R(0.052, 0.8, 1.35, 0.5, s * 0.135, 0.28, 0.328, piccolo), SCURO, true] as Parte), [R(0.385, 1.02, 0.86, 0.94, 0, 0.4, -0.075), C, true], [new THREE.SphereGeometry(0.385, f, 6, 0, Math.PI * 2, 0, Math.PI * 0.32).translate(0, 0.37, 0.03), C, true]]
  if (a.taglio === 'lungo') testa.push([R(0.33, 1.08, 1.3, 0.55, 0, 0.1, -0.24), C, true])
  if (a.taglio === 'coda') testa.push([R(0.15, 1, 1.9, 1, 0, 0.18, -0.48), C, true], [R(0.1, 1, 1, 1, 0, 0.5, -0.42, piccolo), a.maglia, true])
  if (a.taglio === 'crocchia') testa.push([R(0.17, 1, 0.9, 1, 0, 0.78, -0.12), C, true])
  if (a.taglio === 'ricci') for (const [x, y, z] of [[0.3, 0.5, 0], [-0.3, 0.5, 0], [0.18, 0.68, 0.1], [-0.18, 0.68, 0.1], [0, 0.72, -0.12], [0.3, 0.3, -0.2], [-0.3, 0.3, -0.2]]) testa.push([R(0.16, 1, 1, 1, x, y, z, piccolo), C, true])
  if (a.cappello) testa.push([new THREE.SphereGeometry(0.405, f, 8, 0, Math.PI * 2, 0, Math.PI * 0.42).translate(0, 0.42, -0.01), a.cappello, true], [new THREE.CylinderGeometry(0.31, 0.31, 0.045, f, 1, false, -Math.PI / 2, Math.PI).translate(0, 0.5, 0.22), a.cappello])
  if (a.occhiali) testa.push(...[-1, 1].map(s => [new THREE.TorusGeometry(0.085, 0.016, 5, 12).translate(s * 0.135, 0.28, 0.36), '#3b4150', true] as Parte))
  const busto: Parte[] = [[T(0.18, 0.24, 0.42, 0.2), a.maglia, true]]
  if (a.gonna) busto.push([T(0.23, 0.34, 0.26, -0.04), a.sotto]); else busto.push([T(0.24, 0.24, 0.1, 0.01), a.sotto])
  if (a.camice) busto.push([new THREE.CylinderGeometry(0.2, 0.31, 0.62, f, 1, true, Math.PI * 0.14, Math.PI * 1.72).translate(0, 0.1, 0), a.camice, true])
  return { testa, busto, braccio: [[T(0.07, 0.08, 0.27, -0.12), a.camice ?? a.maglia, true], [R(0.075, 1, 1, 1, 0, -0.29, 0, piccolo), a.pelle, true]], gamba: [[T(0.095, 0.09, 0.34, -0.16), a.gonna ? a.pelle : a.sotto, true], [R(0.115, 0.95, 0.7, 1.35, 0, -0.37, 0.045, piccolo), '#4a3a36', true]] }
}
/** Gente qualunque, tutta diversa. */
export const GENTE: Aspetto[] = [
  { pelle: '#f7cda8', capelli: '#5a3a26', taglio: 'corto', maglia: '#e2603f', sotto: '#3c4a63' }, { pelle: '#8d5a3c', capelli: '#2a1d1a', taglio: 'ricci', maglia: '#f2b53a', sotto: '#46607a' },
  { pelle: '#f3c39b', capelli: '#c9823c', taglio: 'coda', maglia: '#4f9fcf', sotto: '#f4ead6', gonna: true }, { pelle: '#d79c70', capelli: '#26222c', taglio: 'lungo', maglia: '#8a63b8', sotto: '#2f3850' },
  { pelle: '#fadbc0', capelli: '#e6c36a', taglio: 'crocchia', maglia: '#5fae6b', sotto: '#7a4f3a', gonna: true }, { pelle: '#b87a50', capelli: '#3a2a24', taglio: 'corto', maglia: '#ffffff', sotto: '#56708f', cappello: '#4b8a7c' },
  { pelle: '#f7cda8', capelli: '#b7bcc6', taglio: 'corto', maglia: '#6f7f92', sotto: '#3b4150', occhiali: true }, { pelle: '#6f4530', capelli: '#1f1a1c', taglio: 'coda', maglia: '#ee6d92', sotto: '#40547c' },
  { pelle: '#f3c39b', capelli: '#8a3f2b', taglio: 'ricci', maglia: '#f7ead0', sotto: '#7b5a86', gonna: true }, { pelle: '#e0ab80', capelli: '#46342c', taglio: 'corto', maglia: '#d8322f', sotto: '#26364f', cappello: '#26364f' },
]
export const MESTIERI = {
  infermiera: { pelle: '#fbd9bf', capelli: '#ef9db4', taglio: 'crocchia', maglia: '#ffffff', sotto: '#f4a7b4', gonna: true, camice: '#fff2f0' }, guida: { pelle: '#d79c70', capelli: '#3a2a24', taglio: 'coda', maglia: '#f2ead9', sotto: '#3f5560', camice: '#46607a' },
  maestra: { pelle: '#e3ab7f', capelli: '#7a3f2c', taglio: 'crocchia', maglia: '#fff3d6', sotto: '#5b4a7a', gonna: true, camice: '#c95f58', occhiali: true },
  scienza: { pelle: '#f7cda8', capelli: '#5a4636', taglio: 'corto', maglia: '#8fc7a0', sotto: '#4b4f5c', camice: '#ffffff', occhiali: true }, commessa: { pelle: '#b87a50', capelli: '#26222c', taglio: 'lungo', maglia: '#f7f3e8', sotto: '#2f6fa8', camice: '#3f8fd0' }, capotreno: { pelle: '#f3c39b', capelli: '#46342c', taglio: 'corto', maglia: '#2f4a3f', sotto: '#2a3038', camice: '#3e6b57', cappello: '#2f5145' },
} satisfies Record<string, Aspetto>

const MAT = () => new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.85 })
/** Una persona intera, con braccia e gambe che si muovono. */
export class Figura {
  g = new THREE.Group(); cammina = false; /** dove guarda, in radianti: 0 è verso chi osserva */ verso = 0; /** saluta con la mano finché è maggiore di zero */ saluto = 0; salta = 0; via = false
  private corpo = new THREE.Group(); private p: Record<string, THREE.Mesh> = {}; private mat = MAT(); private fase = Math.random() * 6; private s = Math.random() * 9
  constructor(p: Pezzi) {
    const m = (k: string, v: Parte[], x: number, y: number) => { const o = new THREE.Mesh(colorate(v), this.mat); o.castShadow = true; o.position.set(x, y, 0); this.p[k] = o; this.corpo.add(o) }
    m('busto', p.busto, 0, 0.46); m('testa', p.testa, 0, 0.84); m('braccioS', p.braccio, 0.26, 0.8); m('braccioD', p.braccio, -0.26, 0.8); m('gambaS', p.gamba, 0.12, 0.44); m('gambaD', p.gamba, -0.12, 0.44); this.g.add(this.corpo)
  }
  passo(dt: number, t: number) {
    const p = this.p; if (this.cammina) this.fase += dt * 9; this.saluto = Math.max(0, this.saluto - dt); const o = this.cammina ? Math.sin(this.fase) : 0, m = (k: string, r: number, q: 'x' | 'z' = 'x') => { p[k].rotation[q] += (r - p[k].rotation[q]) * Math.min(1, dt * 12) }
    m('gambaS', o * 0.7); m('gambaD', -o * 0.7); m('braccioS', -o * 0.75); m('braccioD', o * 0.75); m('braccioS', 0.16, 'z'); m('braccioD', this.saluto > 0 ? -2.6 + Math.sin(t * 11) * 0.3 : -0.16, 'z')
    let g = this.verso - this.g.rotation.y; g = Math.atan2(Math.sin(g), Math.cos(g)); this.g.rotation.y += g * Math.min(1, dt * 8); this.salta = Math.max(0, this.salta - dt * 2.2)
    this.corpo.position.y = 0.03 + (this.cammina ? Math.abs(Math.cos(this.fase)) * 0.06 : 0) + Math.sin(this.salta * Math.PI) * 0.35; p.busto.scale.y = 1 + (this.cammina ? 0 : Math.sin(t * 2.1 + this.s) * 0.018)
    p.testa.rotation.y = this.cammina ? 0 : Math.sin(t * 0.5 + this.s) * Math.max(0, Math.sin(t * 0.23 + this.s)) * 0.5
  }
  butta() { this.via = true; this.g.removeFromParent(); Object.values(this.p).forEach(m => m.geometry.dispose()); this.mat.dispose() }
}

/** Uno spettatore seduto, tutto d'un pezzo. `posa`: 0 mani in grembo, 1 braccia al cielo, 2 con la bandierina. */
function seduto(a: Aspetto, posa: number): THREE.BufferGeometry {
  const p = partiDi(a, 9), su = (l: Parte[], f: (g: THREE.BufferGeometry) => void): Parte[] => l.map(([g, c, r]) => { const q = g.clone(); f(q); return [q, c, r] }), out: Parte[] = [...su(p.busto, g => g.translate(0, 0.3, 0)), ...su(p.testa, g => g.translate(0, 0.68, 0))]
  for (const s of [-1, 1]) { const alza = posa === 1 || (posa === 2 && s > 0); out.push(...su(p.gamba, g => g.rotateX(-1.35).translate(s * 0.12, 0.3, 0.04)), ...su(p.braccio, g => (alza ? g.rotateZ(s * 2.55) : g.rotateX(-0.75).rotateZ(s * 0.12)).translate(s * 0.25, 0.64, 0))) }
  if (posa === 2) out.push([new THREE.CylinderGeometry(0.014, 0.014, 0.62, 5).translate(0.46, 1.16, 0), '#f4ead6'], [new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0.46, 1.47, 0, 0.46, 1.2, 0, 0.88, 1.34, 0, 0.46, 1.2, 0, 0.46, 1.47, 0, 0.88, 1.34, 0], 3)), a.maglia])
  return colorate(out)
}
/** Spalti ad anfiteatro con posti veri, scale, transenna e pubblico che fa il tifo. `dove` riceve i pezzi; restituisce chi li muove. */
export function spalti(g: THREE.Group, tinta: THREE.Color, r: () => number, uT: { value: number }, telefono: boolean): { tifo: { value: number } } {
  const apri = 1.32, Z = 1.2, FILE = telefono ? 5 : 6, R0 = 7.9, PASSO = 1.02, ALTO = 0.56, tifo = { value: 0.35 }, bianco = new THREE.Color('#ffffff'), hex = (c: THREE.Color) => '#' + c.getHexString(), chiaro = hex(tinta.clone().lerp(bianco, 0.62)), medio = hex(tinta.clone().lerp(bianco, 0.12)), cupo = hex(tinta.clone().lerp(new THREE.Color('#1b2030'), 0.55))
  const parete = (R: number, y: number, h: number, c: string): Parte => [new THREE.CylinderGeometry(R, R, h, 56, 1, true, Math.PI - apri, apri * 2).translate(0, y + h / 2, Z), c, true], piano = (R: number, R2: number, y: number, c: string): Parte => [new THREE.RingGeometry(R, R2, 56, 1, Math.PI / 2 - apri, apri * 2).rotateX(-Math.PI / 2).translate(0, y, Z), c]
  const pz: Parte[] = [parete(R0 - 0.5, 0, 0.92, medio), parete(R0 - 0.52, 0.34, 0.2, chiaro), piano(R0 - 0.5, R0 - 0.36, 0.92, '#f7f3ea'), piano(R0 - 0.36, R0, 0.6, '#8d95a5')]
  for (let i = 0; i < FILE; i++) { const R = R0 + i * PASSO, y = 0.6 + i * ALTO; pz.push(parete(R, y, ALTO, i % 2 ? '#c4cad6' : '#d3d8e2'), piano(R, R + PASSO, y + ALTO, '#e3e6ec')) }
  const RF = R0 + FILE * PASSO, YF = 0.6 + FILE * ALTO; pz.push(parete(RF, YF, 4.2, '#e9e4dc'), parete(RF - 0.02, YF + 1.5, 0.5, medio), parete(RF - 0.03, YF + 2.1, 0.08, '#e9b949'))
  // le scale, tra un settore e l'altro
  const SCALE = [-0.84, -0.3, 0.3, 0.84]; for (const a of SCALE) for (let k = 0; k < FILE * 2; k++) { const R = R0 + 0.25 + k * PASSO / 2, y = 0.6 + (k + 1) * ALTO / 2; pz.push([new THREE.BoxGeometry(0.62, 0.1, PASSO / 2).translate(0, y, -R).rotateY(-a).translate(0, 0, Z), '#f7f3ea']) }
  for (let k = 0; k <= 26; k++) { const a = -apri + (2 * apri * k) / 26; pz.push([new THREE.CylinderGeometry(0.025, 0.025, 0.34, 5).translate(0, 1.08, -(R0 - 0.43)).rotateY(-a).translate(0, 0, Z), '#e9b949']) } pz.push(parete(R0 - 0.43, 1.24, 0.045, '#e9b949'))
  for (const a of [-1.12, -0.57, 0, 0.57, 1.12]) pz.push([new THREE.CylinderGeometry(0.2, 0.24, 4.6, 12).translate(0, YF + 2.1, -(RF - 0.2)).rotateY(-a).translate(0, 0, Z), '#ffffff'])
  const o = new THREE.Mesh(colorate(pz), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })); o.receiveShadow = true; g.add(o)
  // stendardi
  for (const a of [-0.84, -0.285, 0.285, 0.84]) { const s = new THREE.Shape(); s.moveTo(-0.55, 0); s.lineTo(0.55, 0); s.lineTo(0.55, -2.1); s.lineTo(0, -2.6); s.lineTo(-0.55, -2.1); const b = new THREE.Mesh(colorate([[new THREE.ShapeGeometry(s), medio], [new THREE.CircleGeometry(0.3, 4).translate(0, -1.05, 0.015), '#fff4d2'], [new THREE.CircleGeometry(0.17, 4).translate(0, -1.05, 0.03), cupo]]), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 })); b.position.set(Math.sin(a) * (RF - 0.3), YF + 3.7, Z - Math.cos(a) * (RF - 0.3)); b.rotation.y = -a; g.add(b) }
  // posti e persone
  const posti: [number, number, number, number][] = []; for (let i = 0; i < FILE; i++) { const R = R0 + i * PASSO + 0.42, n = Math.floor((2 * apri * R) / 0.86); for (let k = 0; k < n; k++) { const a = -apri + ((k + 0.5) * 2 * apri) / n; if (SCALE.some(s => Math.abs(s - a) * R < 0.72)) continue; posti.push([Math.sin(a) * R, 0.6 + (i + 1) * ALTO, Z - Math.cos(a) * R, -a]) } }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(1, 1, 1), sedia = new THREE.InstancedMesh(colorate([[new THREE.BoxGeometry(0.6, 0.08, 0.42).translate(0, 0.2, 0.05), medio], [new THREE.BoxGeometry(0.6, 0.46, 0.07).translate(0, 0.42, -0.2), medio], [new THREE.BoxGeometry(0.1, 0.18, 0.1).translate(0, 0.09, 0), cupo]]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), posti.length)
  posti.forEach(([x, y, z, a], i) => sedia.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), Q.setFromAxisAngle(Y, a), S))); sedia.frustumCulled = false; sedia.receiveShadow = true; g.add(sedia)
  const pieni = posti.filter(() => r() < 0.8), mazzi: number[][] = Array.from({ length: GENTE.length }, () => []); let prima = -1; pieni.forEach((_, i) => { let k = Math.floor(r() * GENTE.length); if (k === prima) k = (k + 3) % GENTE.length; prima = k; mazzi[k].push(i) })
  const tela = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }); tela.onBeforeCompile = sh => { sh.uniforms.uT = uT; sh.uniforms.uTifo = tifo; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT, uTifo;').replace('#include <begin_vertex>', '#include <begin_vertex>\n { float f = instanceMatrix[3].x * 5.3 + instanceMatrix[3].y * 9.1, onda = pow(max(0., sin(uT * 1.5 + instanceMatrix[3].x * .5)), 6.); transformed.y += abs(sin(uT * (3.2 + fract(f) * 2.) + f)) * (.03 + uTifo * .16) + onda * uTifo * .3; transformed.x += sin(uT * 1.7 + f) * position.y * .035; }') }
  mazzi.forEach((l, k) => { if (!l.length) return; const e = new THREE.InstancedMesh(seduto(GENTE[k], k % 3), tela, l.length); l.forEach((i, j) => { const [x, y, z, a] = pieni[i], s = 0.68 + r() * 0.1; e.setMatrixAt(j, M.compose(new THREE.Vector3(x, y + 0.16, z), Q.setFromAxisAngle(Y, a + (r() - 0.5) * 0.4), S.setScalar(s))) }); S.setScalar(1); e.frustumCulled = false; g.add(e) })
  return { tifo }
}
