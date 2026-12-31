// The relief of the scale model: a field of heights drawn by hand, shaped like a model.
import * as THREE from 'three'
import { contours } from 'd3-contour'
import { PLACES, ROADS, place } from '../data/places'

export const W = 160, H = 112            // plane of the places
const X0 = -12, Y0 = -12, DW = 184, DH = 136, CELL = 0.8
const GW = Math.round(DW / CELL), GH = Math.round(DH / CELL)
export const STEP = 0.62                // thickness of a sheet
export const LEVELS = 13

// ── noise ───────────────────────────────────────────────────────────
const h2 = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
export function noise(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf)
  return (h2(xi, yi) * (1 - u) + h2(xi + 1, yi) * u) * (1 - v) + (h2(xi, yi + 1) * (1 - u) + h2(xi + 1, yi + 1) * u) * v
}
const fbm = (x: number, y: number) => noise(x, y) * 0.55 + noise(x * 2.1 + 7, y * 2.1 + 3) * 0.3 + noise(x * 4.3, y * 4.3 + 11) * 0.15

// ── mainland: discs merged together, then carved channels ────────────
const RADIUS: Record<string, number> = { city: 8, route: 6.5, cave: 7, forest: 7.5, building: 5.5, ruin: 6.5, bridge: 0, water: 0 }
const DISCS: [number, number, number][] = [
  ...PLACES.filter(l => RADIUS[l.k] && !['abyssal-ruins', 'entralink', 'p2-laboratory', 'route-18'].includes(l.id)).map(l => [l.x, l.y, RADIUS[l.k]] as [number, number, number]),
  [62, 107, 2.6], [94, 104, 4.2], [105, 98, 5], [76, 37, 3.6], [63, 10, 6],
  [60, 45, 11], [52, 36, 11], [46, 27, 9], [38, 47, 7], [89, 48, 8], [90, 59, 9], [104, 63, 8], [112, 78, 9], [100, 80, 9], [88, 82, 7], [128, 83, 8],
  [131, 36, 11], [127, 28, 9], [119, 20, 9], [122, 45, 9], [13, 58, 9], [19, 38, 9], [30, 32, 9], [85, 22, 8], [93, 31, 7], [97, 18, 8], [67, 66, 8],
  [48, 82, 7], [50, 64, 8], [28, 64, 8], [18, 70, 6], [113, 37, 6], [141, 36, 6], [62, 29, 6], [84, 34, 5], [135, 12, 7], [118, 8, 8], [40, 10, 7], [134, 92, 8],
]
const CHANNELS: [number, number, number, number, number][] = [ // x1 y1 x2 y2 width
  [43, 47, 42, 58, 2.6], [42, 58, 38, 88, 3.4], [80, 104, 71, 84, 4.6], [71, 84, 67, 79, 3.4],
  [73, 31, 71, 20, 2.4], [71, 20, 70, 0, 2.6], [101, 40, 101, 56, 4.2], [78, 37, 101, 42, 3.2], [101, 40, 106, 30, 2.6], [106, 30, 110, 2, 2.4],
  [118, 104, 119, 95, 4.5],
]
const LAKES: [number, number, number][] = [[76, 37, 8], [48, 9, 3], [58, 13, 2.2]]
const ISLANDS: [number, number, number][] = [[76, 37, 3.6]]
const SUMMITS: [number, number, number, number][] = [
  [35, 17, 8, 7.5], [27, 14, 7, 5], [44, 11, 5, 3.4], [29, 42, 6, 4], [15, 45, 7, 5], [97, 13, 7, 6], [92, 7, 5, 4], [108, 14, 4, 3], [82, 13, 6, 4.4],
  [130, 35, 6, 3], [136, 13, 5, 3.4], [124, 47, 5, 2.4], [8, 60, 6, 2.6], [90, 45, 5, 3], [87, 63, 4, 2], [70, 47, 5, 2.4], [53, 43, 7, 4], [57, 33, 7, 5], [46, 37, 5, 3],
  [104, 79, 6, 2.8], [96, 83, 5, 2.6], [41, 80, 4, 1.6], [128, 60, 4, 1.4], [146, 94, 4, 1.6], [112, 60, 4, 1.8],
]
// Shelves: fixed height (in sheets) so that buildings and towers sit well.
const TERRACE: Record<string, [number, number]> = {
  'nuvema-town': [0.5, 6], 'accumula-town': [2.5, 5], 'striaton-city': [1.5, 6], 'nacrene-city': [1.5, 6], 'castelia-city': [0.5, 7.5], 'nimbasa-city': [1.5, 7],
  'driftveil-city': [1.5, 6], 'mistralton-city': [2.5, 6.5], 'icirrus-city': [2.5, 6], 'opelucid-city': [2.5, 6.5], 'lacunosa-town': [2.5, 5.5], 'undella-town': [0.5, 5.5],
  'anville-town': [1.5, 4.5], 'dragonspiral-tower': [1.5, 4.5], 'celestial-tower': [4.5, 4], 'pokemon-league': [6.5, 4.5], 'ns-castle': [7.5, 4], 'desert-resort': [1.5, 6],
  'relic-castle': [1.5, 5], 'cold-storage': [0.5, 5], 'dreamyard': [1.5, 4], 'white-forest': [1.5, 7], 'abundant-shrine': [2.5, 4], 'route-9': [2.5, 4], 'liberty-garden': [0.5, 2.4],
  'p2-laboratory': [0.5, 3], 'battle-subway': [1.5, 3], 'pinwheel-forest': [1.5, 6], 'lostlorn-forest': [1.5, 5],
}
const smoothMin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25 }
/** Rises from 0 to 1 between `a` and `b` (backwards too, if `a` is greater). */
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
function capsule(px: number, py: number, [x1, y1, x2, y2, r]: number[]) {
  const dx = x2 - x1, dy = y2 - y1, t = Math.min(1, Math.max(0, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(px - x1 - dx * t, py - y1 - dy * t) - r
}
/** Value of the field: < 0 sea, otherwise the whole part is the number of the sheet. */
function field(x: number, y: number) {
  const n = fbm(x * 0.13, y * 0.13) - 0.5
  let d = 99
  for (const [cx, cy, r] of DISCS) d = smoothMin(d, Math.hypot(x - cx, y - cy) - r, 4)
  for (const c of CHANNELS) d = Math.max(d, -capsule(x, y, c))
  for (const [cx, cy, r] of LAKES) d = Math.max(d, r - Math.hypot(x - cx, y - cy))
  for (const [cx, cy, r] of ISLANDS) d = Math.min(d, Math.hypot(x - cx, y - cy) - r)
  d += n * 3.4
  if (d > 0) return -d / 3
  let f = Math.min(-d / 2.6, 1.7 + n)
  const inside = smooth(0.4, 5, -d)
  for (const [vx, vy, r, a] of SUMMITS) f += a * Math.exp(-(((x - vx) ** 2 + (y - vy) ** 2) / (r * r))) * inside * (0.8 + n * 0.9)
  const cr = Math.hypot(x - 118, y - 12) // crater
  f += 5 * Math.exp(-(((cr - 7) / 2.2) ** 2)) * inside
  if (cr < 5) f = Math.min(f, 0.5 + cr * 0.2)
  for (const l of PLACES) { const r = TERRACE[l.id]; if (r) { const q = Math.hypot(x - l.x, y - l.y); if (q < r[1]) f += (r[0] - f) * smooth(r[1], r[1] * 0.62, q) } }
  return Math.max(0.02, f)
}
const grid = new Float64Array(GW * GH)
for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
  const edge = Math.min(i, j, GW - 1 - i, GH - 1 - j)
  grid[j * GW + i] = edge < 2 ? -9 : field(X0 + (i + 0.5) * CELL, Y0 + (j + 0.5) * CELL)
}
const end = 2, CF = CELL / end, FW = GW * end, FH = GH * end
{ // a smoothing: hills without grain and coasts without steps
  for (let turn = 0; turn < 2; turn++) { const p = grid.slice(); for (let j = 1; j < GH - 1; j++) for (let i = 1; i < GW - 1; i++) { const k = j * GW + i; grid[k] = (p[k] * 4 + (p[k - 1] + p[k + 1] + p[k - GW] + p[k + GW]) * 2 + p[k - GW - 1] + p[k - GW + 1] + p[k + GW - 1] + p[k + GW + 1]) / 16 } }
}
/** The field embroidered more densely, with a curve (Catmull-Rom) between one point and the next. */
const dense = new Float32Array(FW * FH)
{ const c = (a: number, b: number, d: number, e: number, t: number) => b + 0.5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a))), P = (i: number, j: number) => grid[Math.min(GH - 1, Math.max(0, j)) * GW + Math.min(GW - 1, Math.max(0, i))]
  for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) { const u = (i + 0.5) / end - 0.5, v = (j + 0.5) / end - 0.5, a = Math.floor(u), b = Math.floor(v), x = u - a, r = (n: number) => c(P(a - 1, b + n), P(a, b + n), P(a + 1, b + n), P(a + 2, b + n), x); dense[j * FW + i] = c(r(-1), r(0), r(1), r(2), v - b) } }
/** From field to height: a gentle beach on the shore, then continuous hills, with a hint of terraces as in the game. */
function relief(f: number) {
  if (f < 0) return f * 1.1
  const g = Math.min(LEVELS - 0.5, f), i = Math.floor(g), t = g - i, up = i + t + (smooth(0.12, 0.88, t) - t) * 0.55
  return (up + 0.5) * STEP * smooth(-0.12, 0.5, g) + 0.02
}
const uplands = Float32Array.from(dense, (f, k) => { const x = X0 + ((k % FW) + 0.5) * CF, y = Y0 + (Math.floor(k / FW) + 0.5) * CF, steep = smooth(3, 6.5, f); return relief(f) + (steep ? steep * (Math.abs(noise(x * 0.45, y * 0.45) - 0.5) * -1.7 + 0.35 + (noise(x * 1.1, y * 1.1) - 0.5) * 0.5) : 0) }) // on the peaks, a few ridges
/** How high the terrain is at a point; -1 in the sea. */
export function elevation(x: number, y: number) {
  const u = (x - X0) / CF - 0.5, v = (y - Y0) / CF - 0.5, i = Math.floor(u), j = Math.floor(v)
  if (i < 0 || j < 0 || i >= FW - 1 || j >= FH - 1) return -1
  const a = u - i, b = v - j, k = j * FW + i, h = (uplands[k] * (1 - a) + uplands[k + 1] * a) * (1 - b) + (uplands[k + FW] * (1 - a) + uplands[k + FW + 1] * a) * b
  return h <= 0.02 ? -1 : h
}
export const onStage = (x: number, y: number, h = 0) => new THREE.Vector3(x - W / 2, h, y - H / 2)
export const uvDi = (x: number, y: number): [number, number] => [(x - X0) / DW, 1 - (y - Y0) / DH]
export const DOMAIN = { X0, Y0, DW, DH }

const toCoord = (p: number[]) => new THREE.Vector2(X0 + p[0] * CELL, Y0 + p[1] * CELL)

/** The terrain: a single smooth surface. Hollows are a little darker than ridges, as if less light reached them. */
export function createTerrain(): THREE.BufferGeometry {
  const n = FW * FH, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3), idx: number[] = [], h = (i: number, j: number) => uplands[Math.min(FH - 1, Math.max(0, j)) * FW + Math.min(FW - 1, Math.max(0, i))]
  for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) {
    const k = j * FW + i, x = X0 + (i + 0.5) * CF, y = Y0 + (j + 0.5) * CF, q = uplands[k]; pos.set([x - W / 2, Math.max(-3, q), y - H / 2], k * 3); uv.set(uvDi(x, y), k * 2)
    let m = 0; for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4], [8, 0], [-8, 0], [0, 8], [0, -8]]) m += Math.max(0, h(i + a, j + b)); const c = Math.min(1.06, Math.max(0.78, 0.98 + (Math.max(0, q) - m / 8) * 0.22)); col.set([c, c, c], k * 3)
    if (i < FW - 1 && j < FH - 1 && Math.max(dense[k], dense[k + 1], dense[k + FW], dense[k + FW + 1]) > -0.4) idx.push(k, k + FW, k + 1, k + 1, k + FW, k + FW + 1)
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g
}
/** Bridges: from, to, height at mid-span. */
export const BRIDGES: Record<string, { from: [number, number]; a: [number, number]; alt: number }> = {
  'skyarrow-bridge': { from: [73.5, 76.5], a: [62.5, 87], alt: 3.1 }, 'driftveil-drawbridge': { from: [47.6, 56.6], a: [36.4, 57.4], alt: 1.9 }, 'tubeline-bridge': { from: [67.4, 20], a: [74.8, 22], alt: 1.6 }, 'village-bridge': { from: [102, 29.6], a: [110, 29.4], alt: 1.7 }, 'marvelous-bridge': { from: [94.4, 55], a: [107.8, 53.6], alt: 3 },
}
export interface Stage { u: number; x: number; y: number; angle: number; /** height of the deck, if we are on a bridge */ h?: number }
/** The road between two places: a soft curve that follows the deck on bridges. Used by the painted path, the stitched thread and whoever walks. */
export function road(a: string, b: string): Stage[] {
  const A = place(a), B = place(b), pa = BRIDGES[a], pb = BRIDGES[b], destination = (p: { from: [number, number]; a: [number, number] }, u: number) => ({ x: p.from[0] + (p.a[0] - p.from[0]) * u, y: p.from[1] + (p.a[1] - p.from[1]) * u })
  const leader = (p: typeof pa, l: { x: number; y: number }) => (Math.hypot(p.from[0] - l.x, p.from[1] - l.y) < Math.hypot(p.a[0] - l.x, p.a[1] - l.y) ? 0 : 1), line: { x: number; y: number; h?: number }[] = []
  const archSpan = (p: typeof pa, from: number, al: number) => { for (let k = 0; k <= 12; k++) { const u = from + ((al - from) * k) / 12; line.push({ ...destination(p, u), h: 1.1 * (1 - u) ** 2 + 2 * u * (1 - u) * (p.alt * 2 - 0.9) + 1.1 * u * u }) } }
  const from = pa ? destination(pa, leader(pa, B)) : A, al = pb ? destination(pb, leader(pb, A)) : B, L = Math.hypot(al.x - from.x, al.y - from.y) || 1, px = -(al.y - from.y) / L, py = (al.x - from.x) / L, arch = Math.sin(A.x * 3 + B.y) * Math.min(2, L * 0.14)
  if (pa) archSpan(pa, 0.5, leader(pa, B)); for (let k = 0; k <= 24; k++) { const u = k / 24, e = Math.sin(u * Math.PI) * arch; line.push({ x: from.x + (al.x - from.x) * u + px * e, y: from.y + (al.y - from.y) * u + py * e }) } if (pb) archSpan(pb, leader(pb, A), 0.5)
  const s = [0]; for (let k = 1; k < line.length; k++) s.push(s[k - 1] + Math.hypot(line[k].x - line[k - 1].x, line[k].y - line[k - 1].y)); const T = s[s.length - 1], n = Math.max(2, Math.floor(T / 1.15)), out: Stage[] = []
  for (let i = 0, k = 1; i <= n; i++) { const q = (T * i) / n; while (k < s.length - 1 && s[k] < q) k++; const P = line[k - 1], Q = line[k], t = s[k] > s[k - 1] ? (q - s[k - 1]) / (s[k] - s[k - 1]) : 0, hp = P.h ?? (Q.h !== undefined ? Q.h : undefined); out.push({ u: i / n, x: P.x + (Q.x - P.x) * t, y: P.y + (Q.y - P.y) * t, angle: -Math.atan2(Q.y - P.y, Q.x - P.x), ...(hp !== undefined && Q.h !== undefined ? { h: hp + (Q.h - hp) * t } : {}) }) }
  return out
}
/** Concentric coastlines, as on nautical charts. */
export function createWaves(): THREE.BufferGeometry[] {
  const gen = contours().size([GW, GH]).smooth(true)
  return [-0.32, -0.72, -1.25, -1.95].map(t => {
    const p: number[] = []
    for (const polys of gen.contour(grid as unknown as number[], t).coordinates) for (const ring of polys) {
      if (ring.length < 10) continue
      for (let i = 0; i < ring.length - 1; i++) {
        const a = toCoord(ring[i]), b = toCoord(ring[i + 1])
        p.push(a.x - W / 2, 0, a.y - H / 2, b.x - W / 2, 0, b.y - H / 2)
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g
  })
}
/** Watercolour: the tint of the model changes with the season. */
const COLORS: Record<string, string[]> = { // spring, summer, autumn, winter
  forest: ['#8fc96e', '#4f9f55', '#c98a45', '#dfeaf3'], meadow: ['#9ed56c', '#6cc05c', '#d9b455', '#e9f0f5'],
  city: ['#e9dfcd', '#e6dcc8', '#e6d5bd', '#e4e6ea'], sand: ['#f0cd84', '#f2c971', '#eabd72', '#ecdcbd'], rock: ['#b9b98f', '#a3ad83', '#c2a684', '#d5dde6'],
}
const FLOWERS = [['#fff3fa', '#ff9fc4', '#ffe36e'], ['#ffffff', '#ffe04d', '#f7768e'], ['#e2673a', '#f3c04b', '#b9452f'], ['#ffffff', '#ffffff', '#d5e6f2']]
/** The paths and squares to draw: only those of places already discovered. */
export const toPaint = (isKnown: (id: string) => boolean) => ({ paths: ROADS.filter(([a, b]) => isKnown(a) && isKnown(b)), plazas: PLACES.filter(l => l.k === 'city' && isKnown(l.id)) })
export function paint(season: number, isKnown: (id: string) => boolean = () => true): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 2560; c.height = Math.round(2560 * DH / DW)
  const g = c.getContext('2d')!, s = c.width / DW
  const X = (x: number) => (x - X0) * s, Y = (y: number) => (y - Y0) * s
  g.fillStyle = ['#b5dd84', '#86c96b', '#dfbd68', '#f1f6fa'][season]; g.fillRect(0, 0, c.width, c.height)
  const blot = (x: number, y: number, r: number, col: string, a: number, edge = 0.45) => {
    const q = g.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), r * s)
    q.addColorStop(0, col); q.addColorStop(edge, col); q.addColorStop(1, col + '00'); g.globalAlpha = a; g.fillStyle = q
    g.fillRect(X(x - r), Y(y - r), r * 2 * s, r * 2 * s)
  }
  const tones = [['#9ed56c', '#c6e58c', '#83c667'], ['#6cc05c', '#9ad46b', '#54ab55'], ['#d9b455', '#e9cb74', '#c7964a'], ['#e9f0f5', '#ffffff', '#dbe7ef']][season]
  for (let i = 0; i < 520; i++) blot(X0 + h2(i, 1) * DW, Y0 + h2(i, 2) * DH, 2 + h2(i, 3) * 6, tones[i % 3], 0.42, 0.2)
  const earth = (l: { id: string; k: string }) => (['desert-resort', 'relic-castle', 'route-4'].includes(l.id) ? 'sand' : l.k === 'forest' ? 'forest' : l.k === 'city' || l.k === 'building' ? 'city' : l.k === 'cave' ? 'rock' : 'meadow')
  const { paths } = toPaint(isKnown)
  for (const l of PLACES) { const k = earth(l) === 'city' && !isKnown(l.id) ? 'meadow' : earth(l); blot(l.x, l.y, k === 'sand' ? 12 : k === 'city' ? 7 : 9, COLORS[k][season], k === 'meadow' ? 0.5 : k === 'city' ? 0.4 : 0.8, k === 'city' ? 0.4 : 0.55) }
  for (const [x, y, r] of SUMMITS) blot(x, y, r, COLORS.rock[season], 0.45)
  if (season === 3) for (const [x, y] of [[36, 18], [50, 16], [62, 14], [118, 12], [97, 10], [82, 16]]) blot(x, y, 14, '#ffffff', 0.85)
  // beaten-earth paths: a dark edge, then the light part
  g.lineCap = g.lineJoin = 'round'
  for (const [wide, col, a] of [[1.75, ['#a3c06a', '#6fa552', '#b98a47', '#cfdae3'][season], 0.6], [1.35, ['#ecd9a8', '#ebd49c', '#e8c994', '#e6e2da'][season], 0.95], [0.8, ['#f5e8c4', '#f4e2b6', '#f2dab0', '#f3f1ec'][season], 0.6]] as [number, string, number][]) { g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = wide * s; for (const [A, B] of paths) { g.beginPath(); road(A, B).forEach((p, i) => (i ? g.lineTo(X(p.x), Y(p.y)) : g.moveTo(X(p.x), Y(p.y)))); g.stroke() } }
  // flowers and tufts, in little groups
  for (let i = 0; i < 2600; i++) { const a = Math.floor(h2(i, 9) * 420), x = X0 + h2(a, 5) * DW + (h2(i, 6) - 0.5) * 5, y = Y0 + h2(a, 7) * DH + (h2(i, 8) - 0.5) * 5; if (PLACES.some(l => (earth(l) === 'city' ? isKnown(l.id) : ['sand', 'rock'].includes(earth(l))) && Math.hypot(l.x - x, l.y - y) < 7.5)) continue; g.globalAlpha = 0.85; g.fillStyle = FLOWERS[season][a % 3]; g.beginPath(); g.arc(X(x), Y(y), s * (0.07 + h2(i, 4) * 0.06), 0, 7); g.fill() }
  // unknown land is a little paler, like a map not coloured in yet
  const known = [...PLACES.filter(l => isKnown(l.id)), ...paths.flatMap(([a, b]) => road(a, b))]
  if (known.length && !PLACES.every(l => isKnown(l.id))) { const v = document.createElement('canvas'); v.width = Math.round(DW / 2); v.height = Math.round(DH / 2); const q = v.getContext('2d')!, d = q.createImageData(v.width, v.height), tint = [[226, 236, 214], [214, 230, 210], [240, 226, 196], [246, 250, 253]][season]
    for (let j = 0; j < v.height; j++) for (let i = 0; i < v.width; i++) { const x = X0 + (i + 0.5) * 2, y = Y0 + (j + 0.5) * 2; let m = 1e9; for (const p of known) m = Math.min(m, (p.x - x) ** 2 + (p.y - y) ** 2); d.data.set([...tint, smooth(7, 15, Math.sqrt(m)) * 118], (j * v.width + i) * 4) }
    q.putImageData(d, 0, 0); g.globalAlpha = 1; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(v, 0, 0, c.width, c.height) }
  g.globalAlpha = 1
  return c
}
/** Big towns have stone streets; in villages there is beaten earth among the houses, and cobbles only in the little square. */
const MADE_OF_STONE = ['striaton-city', 'nacrene-city', 'castelia-city', 'nimbasa-city', 'driftveil-city', 'opelucid-city']
/** Where the ground is trodden (red) and where it is paved (green): it follows the houses, not a circle. The real stone is drawn by the graphics card, sharp even up close. */
export function plazaField(houses: { x: number; y: number; w: number; d: number; loc: number }[], isKnown: (id: string) => boolean): THREE.DataTexture {
  const F = 4, w = DW * F, h = DH * F, d = new Uint8Array(w * h * 4)
  for (const l of toPaint(isKnown).plazas) { const stone = MADE_OF_STONE.includes(l.id), i0 = PLACES.indexOf(l), myOnes = houses.filter(c => c.loc === i0).map(c => [c.x, c.y, Math.hypot(c.w, c.d) / 2 + (stone ? 0.75 : 0.3)])
    for (let j = Math.max(0, Math.floor((l.y - 11 - Y0) * F)); j < Math.min(h, (l.y + 11 - Y0) * F); j++) for (let i = Math.max(0, Math.floor((l.x - 11 - X0) * F)); i < Math.min(w, (l.x + 11 - X0) * F); i++) {
      const x = X0 + (i + 0.5) / F, y = Y0 + (j + 0.5) / F, c = Math.hypot(x - l.x, y - l.y); let s = c - (stone ? 2.6 : 1.9); for (const [cx, cy, r] of myOnes) s = smoothMin(s, Math.hypot(x - cx, y - cy) - r, 1.6)
      s += (noise(x * 0.9, y * 0.9) - 0.5) * 0.9; const k = (j * w + i) * 4; d[k] = Math.max(d[k], 255 * smooth(0.55, -0.55, s)); d[k + 1] = Math.max(d[k + 1], 255 * smooth(0.5, -0.5, stone ? s + 0.2 : c - 1.7)) } }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t
}
/** Depth of the sea as an image: 0 at the shore, 1 offshore. The water uses it to know where to lighten and foam. */
export function seaField(): THREE.DataTexture {
  const d = new Uint8Array(GW * GH); for (let i = 0; i < d.length; i++) d[i] = grid[i] >= 0 ? 0 : Math.min(255, (-grid[i] / 3.4) * 255)
  const t = new THREE.DataTexture(d, GW, GH, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t
}
