// The clouds over the Unova still to discover. They hide nothing (of what is unknown only the terrain is drawn): they are few, soft and far from where you play.
import * as THREE from 'three'
import { PLACES } from '../data/places'
import { H, onStage, elevation, W } from './terrain'

export interface Point { x: number; y: number }
/** How big a cloud is at this distance from the nearest known place: nothing close by, whole from afar. */
export const NEAR = 9.5, FAR_AWAY = 15
export const fullness = (x: number, y: number, knownIds: Point[]) => { let d = 1e9; for (const p of knownIds) d = Math.min(d, (p.x - x) ** 2 + (p.y - y) ** 2); return THREE.MathUtils.smoothstep(Math.sqrt(d), NEAR, FAR_AWAY) }
/** A little cloud: five round puffs, flat and slightly blue below, white on top. */
export function puff(): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = [], c: number[] = [], up = new THREE.Color('#ffffff'), down = new THREE.Color('#cbdcf0'), k = new THREE.Color()
  for (const [r, x, y, z] of [[0.72, 0, 0.2, 0], [0.52, 0.78, 0.06, 0.08], [0.55, -0.74, 0.08, -0.06], [0.42, 0.34, 0.12, 0.42], [0.36, -1.24, 0, 0.06], [0.33, 1.24, -0.02, 0]]) {
    const g = new THREE.SphereGeometry(r, 16, 10).toNonIndexed(), a = g.attributes.position, b = g.attributes.normal
    for (let i = 0; i < a.count; i++) { let yy = a.getY(i) + y; if (yy < -0.08) yy = -0.08 + (yy + 0.08) * 0.22; p.push(a.getX(i) + x, yy, a.getZ(i) + z); n.push(b.getX(i), b.getY(i), b.getZ(i)); k.lerpColors(down, up, THREE.MathUtils.smoothstep(yy, -0.2, 0.45)); c.push(k.r, k.g, k.b) }
  }
  const g = new THREE.BufferGeometry(); for (const [name, v] of [['position', p], ['normal', n], ['color', c]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(v, 3)); return g
}
interface Cloud extends Point { h: number; s: number; f: number; turn: number; /** how full it should be, and how full it is now */ destination: number; v: number }
/** One here and there, on an irregular chequerboard, only where a place to be discovered some day lies below. */
export function sow(): Cloud[] {
  const out: Cloud[] = []; let a = 7; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647 }
  for (let y = -6; y < H + 8; y += 10) for (let x = -8; x < W + 10; x += 11) { const px = x + (r() - 0.5) * 7, py = y + (r() - 0.5) * 6, s = 1.25 + r() * 1.25, f = r() * 9, turn = (r() - 0.5) * 0.9; if (PLACES.every(l => Math.hypot(l.x - px, l.y - py) > 13)) continue; out.push({ x: px, y: py, h: Math.max(0, elevation(px, py)) + 3.6 + r() * 1.8, s, f, turn, destination: 1, v: 1 }) }
  return out
}
const V = new THREE.Vector3(), Q = new THREE.Vector3()
export class Clouds {
  list = sow(); mesh: THREE.InstancedMesh
  constructor(public mat: THREE.MeshStandardMaterial) { this.mesh = new THREE.InstancedMesh(puff(), mat, this.list.length); this.mesh.frustumCulled = false }
  setUp(knownIds: Point[], instantly: boolean) { for (const p of this.list) { p.destination = fullness(p.x, p.y, knownIds); if (instantly) p.v = p.destination } }
  /** The clouds drift; those between the camera and the point being looked at shrink so as not to cover it. */
  step(dt: number, t: number, cam: THREE.Vector3, mira: THREE.Vector3, still: boolean) {
    const m = this.mesh.instanceMatrix.array as Float32Array, L = V.subVectors(mira, cam).length(); V.normalize(); let n = 0
    for (const p of this.list) {
      p.v = still ? p.destination : p.v + Math.sign(p.destination - p.v) * Math.min(Math.abs(p.destination - p.v), dt / 1.6); if (p.v < 0.02) continue
      const q = onStage(p.x + Math.sin(t * 0.05 + p.f) * 1.3, p.y + Math.cos(t * 0.04 + p.f) * 0.7, p.h + Math.sin(t * 0.4 + p.f * 2) * 0.14 + (1 - p.v) * 3.5), long = Q.subVectors(q, cam).dot(V), gone = long < L + 3 ? THREE.MathUtils.smoothstep(Q.addScaledVector(V, -long).length(), 3 + p.s, 7 + p.s + Math.max(0, long) * 0.06) : 1, s = p.v * p.s * gone; if (s < 0.05) continue
      const c = Math.cos(p.turn) * s, z = Math.sin(p.turn) * s, j = n++ * 16; m.fill(0, j, j + 16); m[j] = c; m[j + 2] = -z; m[j + 5] = s; m[j + 8] = z; m[j + 10] = c; m[j + 12] = q.x; m[j + 13] = q.y; m[j + 14] = q.z; m[j + 15] = 1
    }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true
  }
}
