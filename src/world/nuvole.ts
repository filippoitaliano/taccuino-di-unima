// Le nuvole sulla Unima da scoprire. Non nascondono niente (di ciò che non si conosce si disegna solo il terreno): sono poche, morbide e lontane da dove si gioca.
import * as THREE from 'three'
import { LUOGHI } from '../data/luoghi'
import { H, inScena, quota, W } from './terreno'

export interface Punto { x: number; y: number }
/** Quanto è grande una nuvola a questa distanza dal posto conosciuto più vicino: niente nei dintorni, intera da lontano. */
export const VICINO = 9.5, LONTANO = 15
export const pienezza = (x: number, y: number, noti: Punto[]) => { let d = 1e9; for (const p of noti) d = Math.min(d, (p.x - x) ** 2 + (p.y - y) ** 2); return THREE.MathUtils.smoothstep(Math.sqrt(d), VICINO, LONTANO) }
/** Una nuvoletta: cinque sbuffi tondi, piatta sotto e appena azzurra, bianca in cima. */
export function nuvoletta(): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = [], c: number[] = [], su = new THREE.Color('#ffffff'), giu = new THREE.Color('#cbdcf0'), k = new THREE.Color()
  for (const [r, x, y, z] of [[0.72, 0, 0.2, 0], [0.52, 0.78, 0.06, 0.08], [0.55, -0.74, 0.08, -0.06], [0.42, 0.34, 0.12, 0.42], [0.36, -1.24, 0, 0.06], [0.33, 1.24, -0.02, 0]]) {
    const g = new THREE.SphereGeometry(r, 16, 10).toNonIndexed(), a = g.attributes.position, b = g.attributes.normal
    for (let i = 0; i < a.count; i++) { let yy = a.getY(i) + y; if (yy < -0.08) yy = -0.08 + (yy + 0.08) * 0.22; p.push(a.getX(i) + x, yy, a.getZ(i) + z); n.push(b.getX(i), b.getY(i), b.getZ(i)); k.lerpColors(giu, su, THREE.MathUtils.smoothstep(yy, -0.2, 0.45)); c.push(k.r, k.g, k.b) }
  }
  const g = new THREE.BufferGeometry(); for (const [nome, v] of [['position', p], ['normal', n], ['color', c]] as const) g.setAttribute(nome, new THREE.Float32BufferAttribute(v, 3)); return g
}
interface Nuvola extends Punto { h: number; s: number; f: number; giro: number; /** quanto dev'essere piena, e quanto lo è adesso */ meta: number; v: number }
/** Una ogni tanto, a scacchiera irregolare, solo dove sotto c'è un posto che un giorno si scoprirà. */
export function semina(): Nuvola[] {
  const out: Nuvola[] = []; let a = 7; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647 }
  for (let y = -6; y < H + 8; y += 10) for (let x = -8; x < W + 10; x += 11) { const px = x + (r() - 0.5) * 7, py = y + (r() - 0.5) * 6, s = 1.25 + r() * 1.25, f = r() * 9, giro = (r() - 0.5) * 0.9; if (LUOGHI.every(l => Math.hypot(l.x - px, l.y - py) > 13)) continue; out.push({ x: px, y: py, h: Math.max(0, quota(px, py)) + 3.6 + r() * 1.8, s, f, giro, meta: 1, v: 1 }) }
  return out
}
const V = new THREE.Vector3(), Q = new THREE.Vector3()
export class Nuvole {
  lista = semina(); mesh: THREE.InstancedMesh
  constructor(public mat: THREE.MeshStandardMaterial) { this.mesh = new THREE.InstancedMesh(nuvoletta(), mat, this.lista.length); this.mesh.frustumCulled = false }
  imposta(noti: Punto[], subito: boolean) { for (const p of this.lista) { p.meta = pienezza(p.x, p.y, noti); if (subito) p.v = p.meta } }
  /** Le nuvole vanno alla deriva; quelle fra la camera e il punto guardato si fanno piccole per non coprirlo. */
  passo(dt: number, t: number, cam: THREE.Vector3, mira: THREE.Vector3, fermo: boolean) {
    const m = this.mesh.instanceMatrix.array as Float32Array, L = V.subVectors(mira, cam).length(); V.normalize(); let n = 0
    for (const p of this.lista) {
      p.v = fermo ? p.meta : p.v + Math.sign(p.meta - p.v) * Math.min(Math.abs(p.meta - p.v), dt / 1.6); if (p.v < 0.02) continue
      const q = inScena(p.x + Math.sin(t * 0.05 + p.f) * 1.3, p.y + Math.cos(t * 0.04 + p.f) * 0.7, p.h + Math.sin(t * 0.4 + p.f * 2) * 0.14 + (1 - p.v) * 3.5), lungo = Q.subVectors(q, cam).dot(V), via = lungo < L + 3 ? THREE.MathUtils.smoothstep(Q.addScaledVector(V, -lungo).length(), 3 + p.s, 7 + p.s + Math.max(0, lungo) * 0.06) : 1, s = p.v * p.s * via; if (s < 0.05) continue
      const c = Math.cos(p.giro) * s, z = Math.sin(p.giro) * s, j = n++ * 16; m.fill(0, j, j + 16); m[j] = c; m[j + 2] = -z; m[j + 5] = s; m[j + 8] = z; m[j + 10] = c; m[j + 12] = q.x; m[j + 13] = q.y; m[j + 14] = q.z; m[j + 15] = 1
    }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true
  }
}
