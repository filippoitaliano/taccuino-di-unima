// People modelled by hand: those working in the buildings, those strolling in town, those cheering in the stands. All original.
import * as THREE from 'three'
import { colored, type Part } from './town'

export interface Look { skin: string; hair: string; cut: 'corto' | 'long' | 'tail' | 'ricci' | 'crocchia'; shirt: string; below: string; skirt?: boolean; hat?: string; /** a lab coat or a long jacket over the top */ labCoat?: string; glasses?: boolean }
export type Pieces = Record<'head' | 'bust' | 'arm' | 'leg', Part[]>
const DARK = '#2c2a33'
/** Every part has its origin at its joint. `f`: how fine the spheres are. */
export function partsOf(a: Look, f = 16): Pieces {
  const R = (r: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, n = f) => new THREE.SphereGeometry(r, n, Math.max(5, Math.round(n * 0.7))).scale(sx, sy, sz).translate(x, y, z), T = (p: number, q: number, h: number, y: number, x = 0, z = 0) => new THREE.CylinderGeometry(p, q, h, Math.max(7, f * 0.7 | 0)).translate(x, y, z), C = a.hair, small = Math.max(6, f >> 1)
  const head: Part[] = [[R(0.36, 1, 0.95, 0.96, 0, 0.33, 0), a.skin, true], ...[-1, 1].map(s => [R(0.052, 0.8, 1.35, 0.5, s * 0.135, 0.28, 0.328, small), DARK, true] as Part), [R(0.385, 1.02, 0.86, 0.94, 0, 0.4, -0.075), C, true], [new THREE.SphereGeometry(0.385, f, 6, 0, Math.PI * 2, 0, Math.PI * 0.32).translate(0, 0.37, 0.03), C, true]]
  if (a.cut === 'long') head.push([R(0.33, 1.08, 1.3, 0.55, 0, 0.1, -0.24), C, true])
  if (a.cut === 'tail') head.push([R(0.15, 1, 1.9, 1, 0, 0.18, -0.48), C, true], [R(0.1, 1, 1, 1, 0, 0.5, -0.42, small), a.shirt, true])
  if (a.cut === 'crocchia') head.push([R(0.17, 1, 0.9, 1, 0, 0.78, -0.12), C, true])
  if (a.cut === 'ricci') for (const [x, y, z] of [[0.3, 0.5, 0], [-0.3, 0.5, 0], [0.18, 0.68, 0.1], [-0.18, 0.68, 0.1], [0, 0.72, -0.12], [0.3, 0.3, -0.2], [-0.3, 0.3, -0.2]]) head.push([R(0.16, 1, 1, 1, x, y, z, small), C, true])
  if (a.hat) head.push([new THREE.SphereGeometry(0.405, f, 8, 0, Math.PI * 2, 0, Math.PI * 0.42).translate(0, 0.42, -0.01), a.hat, true], [new THREE.CylinderGeometry(0.31, 0.31, 0.045, f, 1, false, -Math.PI / 2, Math.PI).translate(0, 0.5, 0.22), a.hat])
  if (a.glasses) head.push(...[-1, 1].map(s => [new THREE.TorusGeometry(0.085, 0.016, 5, 12).translate(s * 0.135, 0.28, 0.36), '#3b4150', true] as Part))
  const bust: Part[] = [[T(0.18, 0.24, 0.42, 0.2), a.shirt, true]]
  if (a.skirt) bust.push([T(0.23, 0.34, 0.26, -0.04), a.below]); else bust.push([T(0.24, 0.24, 0.1, 0.01), a.below])
  if (a.labCoat) bust.push([new THREE.CylinderGeometry(0.2, 0.31, 0.62, f, 1, true, Math.PI * 0.14, Math.PI * 1.72).translate(0, 0.1, 0), a.labCoat, true])
  return { head, bust, arm: [[T(0.07, 0.08, 0.27, -0.12), a.labCoat ?? a.shirt, true], [R(0.075, 1, 1, 1, 0, -0.29, 0, small), a.skin, true]], leg: [[T(0.095, 0.09, 0.34, -0.16), a.skirt ? a.skin : a.below, true], [R(0.115, 0.95, 0.7, 1.35, 0, -0.37, 0.045, small), '#4a3a36', true]] }
}
/** Ordinary people, all different. */
export const FOLK: Look[] = [
  { skin: '#f7cda8', hair: '#5a3a26', cut: 'corto', shirt: '#e2603f', below: '#3c4a63' }, { skin: '#8d5a3c', hair: '#2a1d1a', cut: 'ricci', shirt: '#f2b53a', below: '#46607a' },
  { skin: '#f3c39b', hair: '#c9823c', cut: 'tail', shirt: '#4f9fcf', below: '#f4ead6', skirt: true }, { skin: '#d79c70', hair: '#26222c', cut: 'long', shirt: '#8a63b8', below: '#2f3850' },
  { skin: '#fadbc0', hair: '#e6c36a', cut: 'crocchia', shirt: '#5fae6b', below: '#7a4f3a', skirt: true }, { skin: '#b87a50', hair: '#3a2a24', cut: 'corto', shirt: '#ffffff', below: '#56708f', hat: '#4b8a7c' },
  { skin: '#f7cda8', hair: '#b7bcc6', cut: 'corto', shirt: '#6f7f92', below: '#3b4150', glasses: true }, { skin: '#6f4530', hair: '#1f1a1c', cut: 'tail', shirt: '#ee6d92', below: '#40547c' },
  { skin: '#f3c39b', hair: '#8a3f2b', cut: 'ricci', shirt: '#f7ead0', below: '#7b5a86', skirt: true }, { skin: '#e0ab80', hair: '#46342c', cut: 'corto', shirt: '#d8322f', below: '#26364f', hat: '#26364f' },
]
export const TRADES = {
  nurse: { skin: '#fbd9bf', hair: '#ef9db4', cut: 'crocchia', shirt: '#ffffff', below: '#f4a7b4', skirt: true, labCoat: '#fff2f0' }, guide: { skin: '#d79c70', hair: '#3a2a24', cut: 'tail', shirt: '#f2ead9', below: '#3f5560', labCoat: '#46607a' },
  teacher: { skin: '#e3ab7f', hair: '#7a3f2c', cut: 'crocchia', shirt: '#fff3d6', below: '#5b4a7a', skirt: true, labCoat: '#c95f58', glasses: true },
  science: { skin: '#f7cda8', hair: '#5a4636', cut: 'corto', shirt: '#8fc7a0', below: '#4b4f5c', labCoat: '#ffffff', glasses: true }, clerk: { skin: '#b87a50', hair: '#26222c', cut: 'long', shirt: '#f7f3e8', below: '#2f6fa8', labCoat: '#3f8fd0' }, conductor: { skin: '#f3c39b', hair: '#46342c', cut: 'corto', shirt: '#2f4a3f', below: '#2a3038', labCoat: '#3e6b57', hat: '#2f5145' },
} satisfies Record<string, Look>

const MAT = () => new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.85 })
/** A whole person, with arms and legs that move. */
export class Figure {
  g = new THREE.Group(); walks = false; /** where they look, in radians: 0 is towards the viewer */ heading = 0; /** waves for as long as it is greater than zero */ greeting = 0; skip = 0; gone = false
  private body = new THREE.Group(); private p: Record<string, THREE.Mesh> = {}; private mat = MAT(); private phase = Math.random() * 6; private s = Math.random() * 9
  constructor(p: Pieces) {
    const m = (k: string, v: Part[], x: number, y: number) => { const o = new THREE.Mesh(colored(v), this.mat); o.castShadow = true; o.position.set(x, y, 0); this.p[k] = o; this.body.add(o) }
    m('bust', p.bust, 0, 0.46); m('head', p.head, 0, 0.84); m('armL', p.arm, 0.26, 0.8); m('armR', p.arm, -0.26, 0.8); m('legL', p.leg, 0.12, 0.44); m('legR', p.leg, -0.12, 0.44); this.g.add(this.body)
  }
  step(dt: number, t: number) {
    const p = this.p; if (this.walks) this.phase += dt * 9; this.greeting = Math.max(0, this.greeting - dt); const o = this.walks ? Math.sin(this.phase) : 0, m = (k: string, r: number, q: 'x' | 'z' = 'x') => { p[k].rotation[q] += (r - p[k].rotation[q]) * Math.min(1, dt * 12) }
    m('legL', o * 0.7); m('legR', -o * 0.7); m('armL', -o * 0.75); m('armR', o * 0.75); m('armL', 0.16, 'z'); m('armR', this.greeting > 0 ? -2.6 + Math.sin(t * 11) * 0.3 : -0.16, 'z')
    let g = this.heading - this.g.rotation.y; g = Math.atan2(Math.sin(g), Math.cos(g)); this.g.rotation.y += g * Math.min(1, dt * 8); this.skip = Math.max(0, this.skip - dt * 2.2)
    this.body.position.y = 0.03 + (this.walks ? Math.abs(Math.cos(this.phase)) * 0.06 : 0) + Math.sin(this.skip * Math.PI) * 0.35; p.bust.scale.y = 1 + (this.walks ? 0 : Math.sin(t * 2.1 + this.s) * 0.018)
    p.head.rotation.y = this.walks ? 0 : Math.sin(t * 0.5 + this.s) * Math.max(0, Math.sin(t * 0.23 + this.s)) * 0.5
  }
  toss() { this.gone = true; this.g.removeFromParent(); Object.values(this.p).forEach(m => m.geometry.dispose()); this.mat.dispose() }
}

/** A seated spectator, all in one piece. `pose`: 0 hands in lap, 1 arms in the air, 2 with the little flag. */
function seated(a: Look, pose: number): THREE.BufferGeometry {
  const p = partsOf(a, 9), up = (l: Part[], f: (g: THREE.BufferGeometry) => void): Part[] => l.map(([g, c, r]) => { const q = g.clone(); f(q); return [q, c, r] }), out: Part[] = [...up(p.bust, g => g.translate(0, 0.3, 0)), ...up(p.head, g => g.translate(0, 0.68, 0))]
  for (const s of [-1, 1]) { const raise = pose === 1 || (pose === 2 && s > 0); out.push(...up(p.leg, g => g.rotateX(-1.35).translate(s * 0.12, 0.3, 0.04)), ...up(p.arm, g => (raise ? g.rotateZ(s * 2.55) : g.rotateX(-0.75).rotateZ(s * 0.12)).translate(s * 0.25, 0.64, 0))) }
  if (pose === 2) out.push([new THREE.CylinderGeometry(0.014, 0.014, 0.62, 5).translate(0.46, 1.16, 0), '#f4ead6'], [new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0.46, 1.47, 0, 0.46, 1.2, 0, 0.88, 1.34, 0, 0.46, 1.2, 0, 0.46, 1.47, 0, 0.88, 1.34, 0], 3)), a.shirt])
  return colored(out)
}
/** Amphitheatre stands with real seats, stairs, railing and a cheering crowd. `where` receives the pieces; returns whoever moves them. */
export function grandstand(g: THREE.Group, tint: THREE.Color, r: () => number, uT: { value: number }, isPhone: boolean): { cheering: { value: number } } {
  const open = 1.32, Z = 1.2, FILE = isPhone ? 5 : 6, R0 = 7.9, STEP = 1.02, HEIGHTS = 0.56, cheering = { value: 0.35 }, white = new THREE.Color('#ffffff'), hex = (c: THREE.Color) => '#' + c.getHexString(), light = hex(tint.clone().lerp(white, 0.62)), middle = hex(tint.clone().lerp(white, 0.12)), dim = hex(tint.clone().lerp(new THREE.Color('#1b2030'), 0.55))
  const wallSide = (R: number, y: number, h: number, c: string): Part => [new THREE.CylinderGeometry(R, R, h, 56, 1, true, Math.PI - open, open * 2).translate(0, y + h / 2, Z), c, true], ledge = (R: number, R2: number, y: number, c: string): Part => [new THREE.RingGeometry(R, R2, 56, 1, Math.PI / 2 - open, open * 2).rotateX(-Math.PI / 2).translate(0, y, Z), c]
  const pz: Part[] = [wallSide(R0 - 0.5, 0, 0.92, middle), wallSide(R0 - 0.52, 0.34, 0.2, light), ledge(R0 - 0.5, R0 - 0.36, 0.92, '#f7f3ea'), ledge(R0 - 0.36, R0, 0.6, '#8d95a5')]
  for (let i = 0; i < FILE; i++) { const R = R0 + i * STEP, y = 0.6 + i * HEIGHTS; pz.push(wallSide(R, y, HEIGHTS, i % 2 ? '#c4cad6' : '#d3d8e2'), ledge(R, R + STEP, y + HEIGHTS, '#e3e6ec')) }
  const RF = R0 + FILE * STEP, YF = 0.6 + FILE * HEIGHTS; pz.push(wallSide(RF, YF, 4.2, '#e9e4dc'), wallSide(RF - 0.02, YF + 1.5, 0.5, middle), wallSide(RF - 0.03, YF + 2.1, 0.08, '#e9b949'))
  // the stairs, between one block and the next
  const SCALE = [-0.84, -0.3, 0.3, 0.84]; for (const a of SCALE) for (let k = 0; k < FILE * 2; k++) { const R = R0 + 0.25 + k * STEP / 2, y = 0.6 + (k + 1) * HEIGHTS / 2; pz.push([new THREE.BoxGeometry(0.62, 0.1, STEP / 2).translate(0, y, -R).rotateY(-a).translate(0, 0, Z), '#f7f3ea']) }
  for (let k = 0; k <= 26; k++) { const a = -open + (2 * open * k) / 26; pz.push([new THREE.CylinderGeometry(0.025, 0.025, 0.34, 5).translate(0, 1.08, -(R0 - 0.43)).rotateY(-a).translate(0, 0, Z), '#e9b949']) } pz.push(wallSide(R0 - 0.43, 1.24, 0.045, '#e9b949'))
  for (const a of [-1.12, -0.57, 0, 0.57, 1.12]) pz.push([new THREE.CylinderGeometry(0.2, 0.24, 4.6, 12).translate(0, YF + 2.1, -(RF - 0.2)).rotateY(-a).translate(0, 0, Z), '#ffffff'])
  const o = new THREE.Mesh(colored(pz), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })); o.receiveShadow = true; g.add(o)
  // banners
  for (const a of [-0.84, -0.285, 0.285, 0.84]) { const s = new THREE.Shape(); s.moveTo(-0.55, 0); s.lineTo(0.55, 0); s.lineTo(0.55, -2.1); s.lineTo(0, -2.6); s.lineTo(-0.55, -2.1); const b = new THREE.Mesh(colored([[new THREE.ShapeGeometry(s), middle], [new THREE.CircleGeometry(0.3, 4).translate(0, -1.05, 0.015), '#fff4d2'], [new THREE.CircleGeometry(0.17, 4).translate(0, -1.05, 0.03), dim]]), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 })); b.position.set(Math.sin(a) * (RF - 0.3), YF + 3.7, Z - Math.cos(a) * (RF - 0.3)); b.rotation.y = -a; g.add(b) }
  // seats and people
  const spots: [number, number, number, number][] = []; for (let i = 0; i < FILE; i++) { const R = R0 + i * STEP + 0.42, n = Math.floor((2 * open * R) / 0.86); for (let k = 0; k < n; k++) { const a = -open + ((k + 0.5) * 2 * open) / n; if (SCALE.some(s => Math.abs(s - a) * R < 0.72)) continue; spots.push([Math.sin(a) * R, 0.6 + (i + 1) * HEIGHTS, Z - Math.cos(a) * R, -a]) } }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(1, 1, 1), chair = new THREE.InstancedMesh(colored([[new THREE.BoxGeometry(0.6, 0.08, 0.42).translate(0, 0.2, 0.05), middle], [new THREE.BoxGeometry(0.6, 0.46, 0.07).translate(0, 0.42, -0.2), middle], [new THREE.BoxGeometry(0.1, 0.18, 0.1).translate(0, 0.09, 0), dim]]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), spots.length)
  spots.forEach(([x, y, z, a], i) => chair.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), Q.setFromAxisAngle(Y, a), S))); chair.frustumCulled = false; chair.receiveShadow = true; g.add(chair)
  const fullOnes = spots.filter(() => r() < 0.8), bunches: number[][] = Array.from({ length: FOLK.length }, () => []); let before = -1; fullOnes.forEach((_, i) => { let k = Math.floor(r() * FOLK.length); if (k === before) k = (k + 3) % FOLK.length; before = k; bunches[k].push(i) })
  const canvas = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }); canvas.onBeforeCompile = sh => { sh.uniforms.uT = uT; sh.uniforms.uCheer = cheering; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT, uCheer;').replace('#include <begin_vertex>', '#include <begin_vertex>\n { float f = instanceMatrix[3].x * 5.3 + instanceMatrix[3].y * 9.1, wave = pow(max(0., sin(uT * 1.5 + instanceMatrix[3].x * .5)), 6.); transformed.y += abs(sin(uT * (3.2 + fract(f) * 2.) + f)) * (.03 + uCheer * .16) + wave * uCheer * .3; transformed.x += sin(uT * 1.7 + f) * position.y * .035; }') }
  bunches.forEach((l, k) => { if (!l.length) return; const e = new THREE.InstancedMesh(seated(FOLK[k], k % 3), canvas, l.length); l.forEach((i, j) => { const [x, y, z, a] = fullOnes[i], s = 0.68 + r() * 0.1; e.setMatrixAt(j, M.compose(new THREE.Vector3(x, y + 0.16, z), Q.setFromAxisAngle(Y, a + (r() - 0.5) * 0.4), S.setScalar(s))) }); S.setScalar(1); e.frustumCulled = false; g.add(e) })
  return { cheering }
}
