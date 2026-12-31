// Where houses, tall buildings, Pokémon Centers and trees of the model stand, with the colours of each town. The models are in houses.ts.
import * as THREE from 'three'
import { PLACES, ROADS } from '../data/places'
import { MODELS } from './houses'
import { onStage, elevation, road } from './terrain'

export interface Piece { loc: number; m: THREE.Matrix4; c?: string }
/** A building: its model, the colours, and how much room it takes (centre, width, depth, height). */
export interface Building extends Piece { type: string; c: string; t: string; x: number; y: number; w: number; d: number; h: number; door: number }
const rnd = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }

/** Merges shapes of different colours into a single geometry: one draw for the graphics card. */
export type Part = [THREE.BufferGeometry, string, /** curved surface: keeps the normals soft */ boolean?]
export function colored(parts: Part[]): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = [], c: number[] = [], k = new THREE.Color()
  for (const [g0, col, roundOne] of parts) { const g = g0.index ? g0.toNonIndexed() : g0; if (!roundOne) g.computeVertexNormals(); k.set(col); p.push(...(g.attributes.position.array as Float32Array)); n.push(...(g.attributes.normal.array as Float32Array)); for (let i = 0; i < g.attributes.position.count; i++) c.push(k.r, k.g, k.b) }
  const g = new THREE.BufferGeometry(); for (const [name, v] of [['position', p], ['normal', n], ['color', c]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(v, 3)); return g
}
/** A mass of leaves: light on top and darker below. White, so the season can tint it. */
function hairdo(g0: THREE.BufferGeometry, bumps = 0) {
  const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position; if (bumps) for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + bumps * Math.sin(x * 7 + y * 5) * Math.sin(z * 6 + y * 4); p.setXYZ(i, x * k, y, z * k) }
  return g
}
function plant(leaves: THREE.BufferGeometry[], trunk: THREE.BufferGeometry) {
  const g = colored([...leaves.map(f => [hairdo(f, 0.07), '#ffffff', true] as Part), [trunk, '#8a5a3c']]), p = g.attributes.position, c = g.attributes.color, up = 2.1
  for (let i = 0; i < p.count; i++) if (c.getZ(i) > 0.9) { const k = 0.66 + 0.4 * Math.min(1, p.getY(i) / up); c.setXYZ(i, k * 0.96, k, k * 0.94) } return g
}
export const fir = () => plant([new THREE.ConeGeometry(0.66, 0.95, 9).translate(0, 0.86, 0), new THREE.ConeGeometry(0.53, 0.85, 9).rotateY(0.3).translate(0, 1.3, 0), new THREE.ConeGeometry(0.37, 0.75, 9).translate(0, 1.72, 0)], new THREE.CylinderGeometry(0.1, 0.14, 0.5, 6).translate(0, 0.25, 0))
export const leafy = () => plant([new THREE.IcosahedronGeometry(0.62, 1).scale(1, 0.86, 1).translate(0, 1.12, 0), new THREE.IcosahedronGeometry(0.42, 1).translate(0.36, 0.98, 0.16), new THREE.IcosahedronGeometry(0.4, 1).translate(-0.34, 1.02, -0.12), new THREE.IcosahedronGeometry(0.4, 1).translate(0.02, 1.52, 0.04)], new THREE.CylinderGeometry(0.1, 0.15, 0.8, 6).translate(0, 0.4, 0))
export const pebble = () => { const g = new THREE.IcosahedronGeometry(0.5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.22 * Math.sin(x * 9 + z * 5) ; p.setXYZ(i, x * k * 1.2, y * 0.72 + 0.14, z * k) } g.computeVertexNormals(); return g }

/** The foliage of each season: firs, then leafy trees. */
export const HAIRDOS: [string[], string[]][] = [
  [['#5fa070', '#4d8f64', '#79ab6b'], ['#f3b0c8', '#f8cedb', '#a8c878', '#8fbf72', '#f0c0d2']],
  [['#3a8058', '#478f60', '#327355'], ['#74b45f', '#62a557', '#90c070', '#55995a', '#a2c472']],
  [['#4f8259', '#5f8b56', '#437355'], ['#e8954d', '#d96f48', '#eab755', '#bf5a42', '#e0a552']],
  [['#c9dfe2', '#b4d1d3', '#dcebee'], ['#f4f8fb', '#e6eef5', '#d6e4ee', '#ffffff', '#dfe5f2']],
]

type City = { n: number; r: number; /** distance between one row of houses and the next */ row?: number; /** buildings right up against each other */ dense?: boolean; walls: string[]; roofs: string[]; /** models and how frequent they are */ mod: [string, number][]; /** buildings that must be there, just once */ singles?: string[]; center?: boolean; /** the colour of the dome */ gym?: string }
const RUIN = { walls: ['#d8bd8a', '#c9aa78', '#e3cd9d'], roofs: ['#c9803f'], mod: [['colonnade', 3], ['portal', 2], ['lowWall', 4]] as [string, number][] }
const CITY: Record<string, City> = {
  'nuvema-town': { n: 6, r: 4.8, row: 2.3, walls: ['#fdf3df', '#f7ead0', '#fbf6ea'], roofs: ['#4f86b8', '#5c97c4', '#c8664d'], mod: [['cottage', 3], ['mansion', 2], ['tallOne', 1]], singles: ['lab'] },
  'accumula-town': { n: 11, r: 5, walls: ['#fbeed6', '#f3dfc4', '#fdf7ea'], roofs: ['#d97a45', '#c9603f', '#e0934f'], mod: [['cottage', 3], ['tallOne', 3], ['mansion', 2], ['apartments', 1]], center: true },
  'striaton-city': { n: 14, r: 5.8, walls: ['#f7efe0', '#e9e2cf', '#fbf6ea'], roofs: ['#5d9c74', '#4b8a7c', '#7aa65c'], mod: [['cottage', 2], ['tallOne', 3], ['mansion', 2], ['apartments', 3]], singles: ['school'], center: true, gym: '#5fae6a' },
  'nacrene-city': { n: 11, r: 5.8, walls: ['#c98d6c', '#b9775a', '#d8a382'], roofs: ['#7a6a66', '#8d7a70', '#5f6f7c'], mod: [['warehouse', 6], ['tallOne', 1], ['cottage', 1]], center: true, gym: 'museum' },
  'castelia-city': { n: 34, r: 7.4, row: 1.8, dense: true, walls: ['#e8ecef', '#c9d8e4', '#b5cbdc', '#e6dccb', '#d5dfd9', '#a9bfd3'], roofs: ['#6c7f92', '#4f8fa8', '#b0755a'], mod: [['tower4a', 2], ['tower7a', 3], ['tower10a', 2], ['tower5b', 2], ['tower9b', 3], ['tower6c', 2], ['tower11c', 2], ['tower14c', 1], ['apartments', 2]], center: true, gym: '#94a52a' },
  'nimbasa-city': { n: 17, r: 6.4, walls: ['#fdf0d2', '#f6d9e2', '#dfe9f6', '#fbe3bd'], roofs: ['#8a63b8', '#e0688f', '#f0b23e', '#4f9fcf'], mod: [['apartments', 4], ['tower4a', 1], ['tower5b', 1], ['tallOne', 2], ['mansion', 1]], center: true, gym: '#e9b92f' },
  'driftveil-city': { n: 14, r: 6, walls: ['#eed9b8', '#e3c79e', '#f5e8d0'], roofs: ['#b9583c', '#a34a3a', '#c97a43', '#6b7f8c'], mod: [['warehouse', 3], ['apartments', 2], ['tallOne', 2], ['mansion', 2], ['row', 1]], center: true, gym: '#c99a4b' },
  'mistralton-city': { n: 9, r: 6, walls: ['#f8f3e6', '#e8eef0', '#fbf6ea'], roofs: ['#4f9fcf', '#7ab648', '#5a8fb0'], mod: [['warehouse', 3], ['cottage', 3], ['mansion', 1]], center: true, gym: '#7fa6e8' },
  'icirrus-city': { n: 11, r: 5.6, walls: ['#d9c3a5', '#c9ae8c', '#e8d9c0'], roofs: ['#6d5a4e', '#7e8f9c', '#5d6f86'], mod: [['cottage', 4], ['tallOne', 3], ['mansion', 2]], center: true, gym: '#7fcfe0' },
  'opelucid-city': { n: 16, r: 6.3, walls: ['#e9dcc4', '#d5c3a4', '#f1e8d6'], roofs: ['#5a4a45', '#74524a', '#3f5560'], mod: [['tallOne', 4], ['mansion', 3], ['apartments', 3], ['cottage', 1]], center: true, gym: '#5b5fc7' },
  'lacunosa-town': { n: 7, r: 3.9, walls: ['#ece3d2', '#f6eedf'], roofs: ['#7b5a86', '#5f6fa0', '#8d6a5a'], mod: [['cottage', 3], ['tallOne', 2]], center: true },
  'undella-town': { n: 8, r: 5, row: 2.2, walls: ['#ffffff', '#f7fbfd', '#fdf5e6'], roofs: ['#3fa3c9', '#58bcd0', '#f0a25c'], mod: [['mansion', 4], ['cottage', 2], ['tallOne', 1]], center: true },
  'anville-town': { n: 7, r: 4.2, walls: ['#f3e2c4', '#e9d2ae'], roofs: ['#a9683f', '#8f5a3c'], mod: [['cottage', 3], ['tallOne', 1], ['warehouse', 1]] },
  'cold-storage': { n: 9, r: 4.6, walls: ['#9fc3d6', '#7fa9c0', '#c9d8e0'], roofs: ['#e08a4a', '#4f8fb0', '#c8543f'], mod: [['stack', 4], ['row', 3]], singles: ['cell'] },
  'route-9': { n: 0, r: 3.4, walls: ['#f3dcc0'], roofs: ['#4f8fb0'], mod: [], singles: ['mart'] },
  'dreamyard': { n: 7, r: 3.6, walls: ['#c7c2bd', '#b5b3b5', '#d8d2c6'], roofs: ['#9a8f88'], mod: [['lowWall', 5], ['portal', 1]] },
  'p2-laboratory': { n: 1, r: 2.4, walls: ['#dfe6ea', '#b9c8d2'], roofs: ['#6f8494'], mod: [['row', 1]], singles: ['lab'] },
  'desert-resort': { n: 9, r: 5, ...RUIN }, 'relic-castle': { n: 9, r: 4.2, ...RUIN },
  'route-4': { n: 5, r: 4.4, walls: ['#ecd9b4', '#dcc294'], roofs: ['#c98a4b', '#b0703f'], mod: [['cottage', 2], ['row', 1]] },
}
const FORESTS: [string, number, number][] = [['pinwheel-forest', 90, 6.5], ['rumination-field', 26, 4], ['lostlorn-forest', 60, 5.5], ['white-forest', 105, 7.5], ['entralink', 18, 3], ['giant-chasm', 22, 4]]
/** Where the roads go: nothing is built or planted there. */
const PATHS = ROADS.flatMap(([a, b]) => { const p = road(a, b); return p.flatMap((q, i) => (i ? [{ x: (q.x + p[i - 1].x) / 2, y: (q.y + p[i - 1].y) / 2 }, q] : [q])) as { x: number; y: number }[] })
const WHEEL = new THREE.Vector3(0, 1, 0)
interface Lot { x: number; y: number; w: number; d: number; h: number }
/** The terrain under a rectangle: the highest point, and whether it is level enough. */
const terrain = (x: number, y: number, w: number, d: number, jump = 0.34) => { let up = -9, down = 9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const q = elevation(x + (i * w) / 2, y + (j * d) / 2); up = Math.max(up, q); down = Math.min(down, q) } return { up, flat: down > 0 && up - down < jump } }
const clearFor = (paths: { x: number; y: number }[], x: number, y: number, w: number, d: number, air: number) => paths.every(p => Math.hypot(Math.max(0, Math.abs(p.x - x) - w / 2), Math.max(0, Math.abs(p.y - y) - d / 2)) > air)
/** Is that point at least this far from the roads? */
export const offRoad = (x: number, y: number, a: number) => clearFor(PATHS, x, y, 0, 0, a)
/** Landmarks have their own plot, away from the roads: the houses arrange themselves around. */
export const SITES: Record<string, Lot> = Object.fromEntries(([['nimbasa-city', 3.4, 1.5, 4.9], ['mistralton-city', 6.4, 1.2, 0.2]] as const).map(([id, w, d, h]) => {
  const l = PLACES.find(q => q.id === id)!, paths = PATHS.filter(p => Math.hypot(p.x - l.x, p.y - l.y) < 14)
  for (const jump of [0.3, 0.6, 1.2]) for (const k of [1, 0.85, 0.7]) for (let r = 1.2; r < 5.8; r += 0.4) for (const a of [-1.57, -1.1, -2.04, -0.7, -2.44, 0, 3.14, 0.6, 2.5, 1.1, 2, 1.57]) { const x = l.x + Math.cos(a) * r, y = l.y + Math.sin(a) * r; if (terrain(x, y, w * k, d, jump).flat && clearFor(paths, x, y, w * k, d, 0.35)) return [id, { x, y, w: w * k, d, h }] }
  return [id, { x: l.x, y: l.y, w, d, h }]
}))

export function createPieces() {
  const houses: Building[] = [], firs: Piece[] = [], leafyOnes: Piece[] = [], centers: Building[] = [], gyms: Building[] = [], pebbles: Piece[] = [], battling: Lot[] = Object.values(SITES), nearbyList = (l: { x: number; y: number }) => ({ paths: PATHS.filter(p => Math.hypot(p.x - l.x, p.y - l.y) < 13), caught: battling.filter(p => Math.hypot(p.x - l.x, p.y - l.y) < 15) })
  const M = (x: number, y: number, h: number, sx: number, sy: number, sz: number, rot = 0) => new THREE.Matrix4().compose(onStage(x, y, h), new THREE.Quaternion().setFromAxisAngle(WHEEL, rot), new THREE.Vector3(sx, sy, sz))
  PLACES.forEach((l, i) => {
    const r = rnd(977 + i * 131), c = CITY[l.id], { paths, caught } = nearbyList(l)
    if (c) {
      const view: Lot[] = [], chosen = <T,>(v: T[]) => v[Math.floor(r() * v.length)]
      const enter = (x: number, y: number, m: { w: number; d: number; h: number }, air = 0.16) => terrain(x, y, m.w, m.d, m.w > 2.8 ? 0.5 : 0.42).flat && clearFor(paths, x, y, m.w, m.d, 0.36) && caught.every(p => Math.abs(p.x - x) > (p.w + m.w) / 2 + air || Math.abs(p.y - y) > (p.d + m.d) / 2 + (c.dense ? 0.3 : 0.62))
        && view.every(p => y < p.y || y - p.y > (p.d + m.d) / 2 + m.h * 0.95 || Math.abs(p.x - x) > (p.w + m.w) / 2) // in front of what people always look for the view stays open
      const raise = (type: string, x: number, y: number, where: Building[], c: string, t: string, s = 1) => { const m = MODELS[type], e: Building = { loc: i, type, c, t, x, y, w: m.w * s, d: m.d * s, h: m.h * s, door: (m.door ?? 0) * s, m: M(x, y, terrain(x, y, m.w * s, m.d * s).up - 0.03, s, s, s) }; caught.push(e); battling.push(e); where.push(e); return e }
      // the buildings people always look for, in front and in sight: first these, then the houses around
      const spot = (sides: number[], type: string, where: Building[], c0 = '#ffffff', t0 = '#ffffff') => { const m = MODELS[type]; for (const q of [0.55, 0.68, 0.42, 0.8, 0.32, 0.95]) for (const a of sides) { const x = l.x + Math.cos(a) * c.r * q, y = l.y + Math.sin(a) * c.r * q * 0.86; if (!enter(x, y, m)) continue; view.push(raise(type, x, y, where, c0, t0)); return } for (let k = 0; k < 900; k++) { const a = k * 2.399, q = c.r * 1.25 * Math.sqrt(k / 900), x = l.x + Math.cos(a) * q, y = l.y + Math.sin(a) * q; if (enter(x, y, { ...m, h: 1 })) { view.push(raise(type, x, y, where, c0, t0)); return } } }
      if (c.center) spot([2.2, 1.9, 2.6, 1.57, 3.1, 1.1, 3.6, 0.6, 4.3, 5.2], 'center', centers)
      if (c.gym) spot([0.8, 1.1, 0.45, 1.4, 0, 1.8, 5.8, 2.3, 5.2, 4.3], c.gym === 'museum' ? 'museum' : 'gym', gyms, '#f4ede0', c.gym === 'museum' ? '#8d7a70' : c.gym)
      for (const u of c.singles ?? []) spot([4.3, 5.1, 3.7, 5.7, 3.1, 0, 2.4, 0.7, 1.6], u, houses, c.walls[0], c.roofs[0])
      // the others in rows, as in the towns of the game: all plots are tried and the most central ones kept
      const step = c.row ?? 2, total = c.mod.reduce((a, m) => a + m[1], 0), rowsOf = Math.ceil(c.r / step) + 1, points: [number, number, number][] = []
      for (let k = -rowsOf; k <= rowsOf; k++) for (let x = -c.r; x <= c.r; x += 0.15) { const y = k * step + 0.35, q = Math.hypot(x / c.r, y / (c.r * 0.9)); if (q <= 1) points.push([l.x + x + (k % 2) * 0.15, l.y + y, q + r() * 0.5]) }
      let howMany = 0; for (const [x, y] of points.sort((a, b) => a[2] - b[2])) {
        if (howMany >= c.n) break; let g = r() * total; const northness = (y - l.y) / c.r; let type = c.mod.find(m => (g -= m[1]) < 0)?.[0] ?? c.mod[0][0]
        if (type.startsWith('tower') && MODELS[type].h > 3.4 - northness * 5) type = northness > 0.35 ? 'apartments' : 'tower5b' // the tallest stand at the back
        const s = 0.94 + r() * 0.1, m = MODELS[type]; if (!enter(x, y, { w: m.w * s, d: m.d * s, h: m.h * s })) continue; raise(type, x, y, houses, chosen(c.walls), chosen(c.roofs), s); howMany++
      }
    }
  })
  // greenery last, when every building already has its place
  PLACES.forEach((l, i) => {
    const r = rnd(5077 + i * 131), { paths, caught } = nearbyList(l), free = (x: number, y: number, r: number) => paths.every(p => Math.hypot(p.x - x, p.y - y) > r)
    const farAway = (x: number, y: number, a: number) => caught.every(p => Math.hypot(Math.max(0, Math.abs(p.x - x) - p.w / 2), Math.max(0, Math.abs(p.y - y) - p.d / 2)) > a)
    const f = FORESTS.find(q => q[0] === l.id), n = f ? f[1] : l.k === 'route' ? 15 : l.k === 'city' ? 8 : l.k === 'ruin' && !['desert-resort', 'relic-castle', 'abyssal-ruins'].includes(l.id) ? 10 : 0, sand = l.id === 'route-4'
    for (let t = 0, k = 0; t < n * 7 && k < n; t++) {
      const a = r() * 6.283, q = f ? Math.sqrt(r()) * f[2] : 1.8 + r() * 4.2, x = l.x + Math.cos(a) * q, y = l.y + Math.sin(a) * q
      if (q < (f ? 1.2 : 1.7) || !free(x, y, 1.15) || PLACES.some(o => o !== l && Math.hypot(o.x - x, o.y - y) < 1.9) || !farAway(x, y, 0.75)) continue
      if (l.k === 'city' && y - l.y > 0.8 && Math.abs(x - l.x) < 5) continue // nothing is planted in front of the houses: it would cover them
      const g = elevation(x, y); if (g < 0.16 || g > 5.5) continue
      if (caught.some(p => p.h > 1.2 && 'type' in p && y > p.y && y - p.y < p.d / 2 + 2.2 && Math.abs(p.x - x) < p.w / 2 + 0.5)) continue // no foliage in front of a facade
      if (l.id === 'lacunosa-town' && Math.abs(Math.hypot(x - l.x, y - l.y) - 4.75) < 1) continue // here are the walls
      if (l.id === 'giant-chasm' && Math.hypot(x - l.x, y - l.y) > 4) continue
      const s = 0.62 + r() * 0.5, m = M(x, y, g - 0.05, s, s * (0.95 + r() * 0.45), s, r() * 6)
      ;(r() < (sand ? 0 : f ? 0.45 : 0.6) ? leafyOnes : firs).push({ loc: i, m }); k++
    }
    const ns = l.k === 'cave' ? 12 : l.k === 'route' || l.k === 'ruin' ? 5 : 0
    for (let t = 0, k = 0; t < ns * 5 && k < ns; t++) { const a = r() * 6.283, q = 1.6 + r() * 4.4, x = l.x + Math.cos(a) * q, y = l.y + Math.sin(a) * q, g = elevation(x, y), s = 0.35 + r() * 0.75; if (g < 0.1 || !free(x, y, 1.1) || !farAway(x, y, 0.6)) continue; pebbles.push({ loc: i, m: M(x, y, g - 0.06, s, s * (0.7 + r() * 0.5), s, r() * 6), c: ['#b9b4b2', '#a39e9f', '#c9c0b6'][k % 3] }); k++ }
  })
  /** Is it free, here? */ const isFree = (x: number, y: number, a = 0.15) => battling.every(p => Math.abs(p.x - x) > p.w / 2 + a || Math.abs(p.y - y) > p.d / 2 + a)
  return { houses, firs, leafyOnes, centers, gyms, pebbles, isFree }
}
