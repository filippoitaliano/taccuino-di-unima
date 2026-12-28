// Il rilievo del plastico: un campo di altezze disegnato a mano, modellato come un plastico.
import * as THREE from 'three'
import { contours } from 'd3-contour'
import { LUOGHI, STRADE, luogo } from '../data/luoghi'

export const W = 160, H = 112            // piano dei luoghi
const X0 = -12, Y0 = -12, DW = 184, DH = 136, CELLA = 0.8
const GW = Math.round(DW / CELLA), GH = Math.round(DH / CELLA)
export const PASSO = 0.62                // spessore di un foglio
export const LIVELLI = 13

// ── rumore ────────────────────────────────────────────────────────────
const h2 = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
export function rumore(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf)
  return (h2(xi, yi) * (1 - u) + h2(xi + 1, yi) * u) * (1 - v) + (h2(xi, yi + 1) * (1 - u) + h2(xi + 1, yi + 1) * u) * v
}
const fbm = (x: number, y: number) => rumore(x, y) * 0.55 + rumore(x * 2.1 + 7, y * 2.1 + 3) * 0.3 + rumore(x * 4.3, y * 4.3 + 11) * 0.15

// ── terraferma: dischi fusi insieme, poi canali scavati ───────────────
const RAGGIO: Record<string, number> = { citta: 8, percorso: 6.5, grotta: 7, bosco: 7.5, edificio: 5.5, rovina: 6.5, ponte: 0, acqua: 0 }
const DISCHI: [number, number, number][] = [
  ...LUOGHI.filter(l => RAGGIO[l.k] && !['abyssal-ruins', 'entralink', 'p2-laboratory', 'route-18'].includes(l.id)).map(l => [l.x, l.y, RAGGIO[l.k]] as [number, number, number]),
  [62, 107, 2.6], [94, 104, 4.2], [105, 98, 5], [76, 37, 3.6], [63, 10, 6],
  [60, 45, 11], [52, 36, 11], [46, 27, 9], [38, 47, 7], [89, 48, 8], [90, 59, 9], [104, 63, 8], [112, 78, 9], [100, 80, 9], [88, 82, 7], [128, 83, 8],
  [131, 36, 11], [127, 28, 9], [119, 20, 9], [122, 45, 9], [13, 58, 9], [19, 38, 9], [30, 32, 9], [85, 22, 8], [93, 31, 7], [97, 18, 8], [67, 66, 8],
  [48, 82, 7], [50, 64, 8], [28, 64, 8], [18, 70, 6], [113, 37, 6], [141, 36, 6], [62, 29, 6], [84, 34, 5], [135, 12, 7], [118, 8, 8], [40, 10, 7], [134, 92, 8],
]
const CANALI: [number, number, number, number, number][] = [ // x1 y1 x2 y2 larghezza
  [43, 47, 42, 58, 2.6], [42, 58, 38, 88, 3.4], [80, 104, 71, 84, 4.6], [71, 84, 67, 79, 3.4],
  [73, 31, 71, 20, 2.4], [71, 20, 70, 0, 2.6], [101, 40, 101, 56, 4.2], [78, 37, 101, 42, 3.2], [101, 40, 106, 30, 2.6], [106, 30, 110, 2, 2.4],
  [118, 104, 119, 95, 4.5],
]
const LAGHI: [number, number, number][] = [[76, 37, 8], [48, 9, 3], [58, 13, 2.2]]
const ISOLE: [number, number, number][] = [[76, 37, 3.6]]
const VETTE: [number, number, number, number][] = [
  [35, 17, 8, 7.5], [27, 14, 7, 5], [44, 11, 5, 3.4], [29, 42, 6, 4], [15, 45, 7, 5], [97, 13, 7, 6], [92, 7, 5, 4], [108, 14, 4, 3], [82, 13, 6, 4.4],
  [130, 35, 6, 3], [136, 13, 5, 3.4], [124, 47, 5, 2.4], [8, 60, 6, 2.6], [90, 45, 5, 3], [87, 63, 4, 2], [70, 47, 5, 2.4], [53, 43, 7, 4], [57, 33, 7, 5], [46, 37, 5, 3],
  [104, 79, 6, 2.8], [96, 83, 5, 2.6], [41, 80, 4, 1.6], [128, 60, 4, 1.4], [146, 94, 4, 1.6], [112, 60, 4, 1.8],
]
// Ripiani: quota fissa (in fogli) per far poggiare bene edifici e torri.
const RIPIANO: Record<string, [number, number]> = {
  'nuvema-town': [0.5, 6], 'accumula-town': [2.5, 5], 'striaton-city': [1.5, 6], 'nacrene-city': [1.5, 6], 'castelia-city': [0.5, 7.5], 'nimbasa-city': [1.5, 7],
  'driftveil-city': [1.5, 6], 'mistralton-city': [2.5, 6.5], 'icirrus-city': [2.5, 6], 'opelucid-city': [2.5, 6.5], 'lacunosa-town': [2.5, 5.5], 'undella-town': [0.5, 5.5],
  'anville-town': [1.5, 4.5], 'dragonspiral-tower': [1.5, 4.5], 'celestial-tower': [4.5, 4], 'pokemon-league': [6.5, 4.5], 'ns-castle': [7.5, 4], 'desert-resort': [1.5, 6],
  'relic-castle': [1.5, 5], 'cold-storage': [0.5, 5], 'dreamyard': [1.5, 4], 'white-forest': [1.5, 7], 'abundant-shrine': [2.5, 4], 'route-9': [2.5, 4], 'liberty-garden': [0.5, 2.4],
  'p2-laboratory': [0.5, 3], 'battle-subway': [1.5, 3], 'pinwheel-forest': [1.5, 6], 'lostlorn-forest': [1.5, 5],
}
const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25 }
/** Sale da 0 a 1 fra `a` e `b` (anche al contrario, se `a` è più grande). */
const liscio = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
function capsula(px: number, py: number, [x1, y1, x2, y2, r]: number[]) {
  const dx = x2 - x1, dy = y2 - y1, t = Math.min(1, Math.max(0, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(px - x1 - dx * t, py - y1 - dy * t) - r
}
/** Valore del campo: < 0 mare, altrimenti la parte intera è il numero del foglio. */
function campo(x: number, y: number) {
  const n = fbm(x * 0.13, y * 0.13) - 0.5
  let d = 99
  for (const [cx, cy, r] of DISCHI) d = smin(d, Math.hypot(x - cx, y - cy) - r, 4)
  for (const c of CANALI) d = Math.max(d, -capsula(x, y, c))
  for (const [cx, cy, r] of LAGHI) d = Math.max(d, r - Math.hypot(x - cx, y - cy))
  for (const [cx, cy, r] of ISOLE) d = Math.min(d, Math.hypot(x - cx, y - cy) - r)
  d += n * 3.4
  if (d > 0) return -d / 3
  let f = Math.min(-d / 2.6, 1.7 + n)
  const dentro = liscio(0.4, 5, -d)
  for (const [vx, vy, r, a] of VETTE) f += a * Math.exp(-(((x - vx) ** 2 + (y - vy) ** 2) / (r * r))) * dentro * (0.8 + n * 0.9)
  const cr = Math.hypot(x - 118, y - 12) // cratere
  f += 5 * Math.exp(-(((cr - 7) / 2.2) ** 2)) * dentro
  if (cr < 5) f = Math.min(f, 0.5 + cr * 0.2)
  for (const l of LUOGHI) { const r = RIPIANO[l.id]; if (r) { const q = Math.hypot(x - l.x, y - l.y); if (q < r[1]) f += (r[0] - f) * liscio(r[1], r[1] * 0.62, q) } }
  return Math.max(0.02, f)
}
const griglia = new Float64Array(GW * GH)
for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
  const bordo = Math.min(i, j, GW - 1 - i, GH - 1 - j)
  griglia[j * GW + i] = bordo < 2 ? -9 : campo(X0 + (i + 0.5) * CELLA, Y0 + (j + 0.5) * CELLA)
}
const fine = 2, CF = CELLA / fine, FW = GW * fine, FH = GH * fine
{ // una lisciata: colline senza grana e coste senza gradini
  for (let giro = 0; giro < 2; giro++) { const p = griglia.slice(); for (let j = 1; j < GH - 1; j++) for (let i = 1; i < GW - 1; i++) { const k = j * GW + i; griglia[k] = (p[k] * 4 + (p[k - 1] + p[k + 1] + p[k - GW] + p[k + GW]) * 2 + p[k - GW - 1] + p[k - GW + 1] + p[k + GW - 1] + p[k + GW + 1]) / 16 } }
}
/** Il campo ricamminato più fitto, con una curva (Catmull-Rom) fra un punto e l'altro. */
const fitta = new Float32Array(FW * FH)
{ const c = (a: number, b: number, d: number, e: number, t: number) => b + 0.5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a))), P = (i: number, j: number) => griglia[Math.min(GH - 1, Math.max(0, j)) * GW + Math.min(GW - 1, Math.max(0, i))]
  for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) { const u = (i + 0.5) / fine - 0.5, v = (j + 0.5) / fine - 0.5, a = Math.floor(u), b = Math.floor(v), x = u - a, r = (n: number) => c(P(a - 1, b + n), P(a, b + n), P(a + 1, b + n), P(a + 2, b + n), x); fitta[j * FW + i] = c(r(-1), r(0), r(1), r(2), v - b) } }
/** Dal campo all'altezza: spiaggia dolce sulla riva, poi colline continue, con un accenno di terrazze come nel gioco. */
function rilievo(f: number) {
  if (f < 0) return f * 1.1
  const g = Math.min(LIVELLI - 0.5, f), i = Math.floor(g), t = g - i, su = i + t + (liscio(0.12, 0.88, t) - t) * 0.55
  return (su + 0.5) * PASSO * liscio(-0.12, 0.5, g) + 0.02
}
const alture = Float32Array.from(fitta, (f, k) => { const x = X0 + ((k % FW) + 0.5) * CF, y = Y0 + (Math.floor(k / FW) + 0.5) * CF, erto = liscio(3, 6.5, f); return rilievo(f) + (erto ? erto * (Math.abs(rumore(x * 0.45, y * 0.45) - 0.5) * -1.7 + 0.35 + (rumore(x * 1.1, y * 1.1) - 0.5) * 0.5) : 0) }) // sulle vette, qualche cresta
/** Quanto è alto il terreno in un punto; -1 in mare. */
export function quota(x: number, y: number) {
  const u = (x - X0) / CF - 0.5, v = (y - Y0) / CF - 0.5, i = Math.floor(u), j = Math.floor(v)
  if (i < 0 || j < 0 || i >= FW - 1 || j >= FH - 1) return -1
  const a = u - i, b = v - j, k = j * FW + i, h = (alture[k] * (1 - a) + alture[k + 1] * a) * (1 - b) + (alture[k + FW] * (1 - a) + alture[k + FW + 1] * a) * b
  return h <= 0.02 ? -1 : h
}
export const inScena = (x: number, y: number, h = 0) => new THREE.Vector3(x - W / 2, h, y - H / 2)
export const uvDi = (x: number, y: number): [number, number] => [(x - X0) / DW, 1 - (y - Y0) / DH]
export const DOMINIO = { X0, Y0, DW, DH }

const aCoord = (p: number[]) => new THREE.Vector2(X0 + p[0] * CELLA, Y0 + p[1] * CELLA)

/** Il terreno: una superficie sola e liscia. Le conche sono un po' più scure delle creste, come se la luce ci arrivasse meno. */
export function creaTerreno(): THREE.BufferGeometry {
  const n = FW * FH, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3), idx: number[] = [], h = (i: number, j: number) => alture[Math.min(FH - 1, Math.max(0, j)) * FW + Math.min(FW - 1, Math.max(0, i))]
  for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) {
    const k = j * FW + i, x = X0 + (i + 0.5) * CF, y = Y0 + (j + 0.5) * CF, q = alture[k]; pos.set([x - W / 2, Math.max(-3, q), y - H / 2], k * 3); uv.set(uvDi(x, y), k * 2)
    let m = 0; for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4], [8, 0], [-8, 0], [0, 8], [0, -8]]) m += Math.max(0, h(i + a, j + b)); const c = Math.min(1.06, Math.max(0.78, 0.98 + (Math.max(0, q) - m / 8) * 0.22)); col.set([c, c, c], k * 3)
    if (i < FW - 1 && j < FH - 1 && Math.max(fitta[k], fitta[k + 1], fitta[k + FW], fitta[k + FW + 1]) > -0.4) idx.push(k, k + FW, k + 1, k + 1, k + FW, k + FW + 1)
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g
}
/** Ponti: da, a, altezza a metà campata. */
export const PONTI: Record<string, { da: [number, number]; a: [number, number]; alt: number }> = {
  'skyarrow-bridge': { da: [73.5, 76.5], a: [62.5, 87], alt: 3.1 }, 'driftveil-drawbridge': { da: [47.6, 56.6], a: [36.4, 57.4], alt: 1.9 }, 'tubeline-bridge': { da: [67.4, 20], a: [74.8, 22], alt: 1.6 }, 'village-bridge': { da: [102, 29.6], a: [110, 29.4], alt: 1.7 }, 'marvelous-bridge': { da: [94.4, 55], a: [107.8, 53.6], alt: 3 },
}
export interface Tappa { u: number; x: number; y: number; ang: number; /** altezza dell'impalcato, se si è su un ponte */ h?: number }
/** La strada fra due luoghi: una curva morbida, che sui ponti segue l'impalcato. La usano il sentiero dipinto, il filo cucito e chi cammina. */
export function strada(a: string, b: string): Tappa[] {
  const A = luogo(a), B = luogo(b), pa = PONTI[a], pb = PONTI[b], meta = (p: { da: [number, number]; a: [number, number] }, u: number) => ({ x: p.da[0] + (p.a[0] - p.da[0]) * u, y: p.da[1] + (p.a[1] - p.da[1]) * u })
  const capo = (p: typeof pa, l: { x: number; y: number }) => (Math.hypot(p.da[0] - l.x, p.da[1] - l.y) < Math.hypot(p.a[0] - l.x, p.a[1] - l.y) ? 0 : 1), linea: { x: number; y: number; h?: number }[] = []
  const campata = (p: typeof pa, da: number, al: number) => { for (let k = 0; k <= 12; k++) { const u = da + ((al - da) * k) / 12; linea.push({ ...meta(p, u), h: 1.1 * (1 - u) ** 2 + 2 * u * (1 - u) * (p.alt * 2 - 0.9) + 1.1 * u * u }) } }
  const da = pa ? meta(pa, capo(pa, B)) : A, al = pb ? meta(pb, capo(pb, A)) : B, L = Math.hypot(al.x - da.x, al.y - da.y) || 1, px = -(al.y - da.y) / L, py = (al.x - da.x) / L, arco = Math.sin(A.x * 3 + B.y) * Math.min(2, L * 0.14)
  if (pa) campata(pa, 0.5, capo(pa, B)); for (let k = 0; k <= 24; k++) { const u = k / 24, e = Math.sin(u * Math.PI) * arco; linea.push({ x: da.x + (al.x - da.x) * u + px * e, y: da.y + (al.y - da.y) * u + py * e }) } if (pb) campata(pb, capo(pb, A), 0.5)
  const s = [0]; for (let k = 1; k < linea.length; k++) s.push(s[k - 1] + Math.hypot(linea[k].x - linea[k - 1].x, linea[k].y - linea[k - 1].y)); const T = s[s.length - 1], n = Math.max(2, Math.floor(T / 1.15)), out: Tappa[] = []
  for (let i = 0, k = 1; i <= n; i++) { const q = (T * i) / n; while (k < s.length - 1 && s[k] < q) k++; const P = linea[k - 1], Q = linea[k], t = s[k] > s[k - 1] ? (q - s[k - 1]) / (s[k] - s[k - 1]) : 0, hp = P.h ?? (Q.h !== undefined ? Q.h : undefined); out.push({ u: i / n, x: P.x + (Q.x - P.x) * t, y: P.y + (Q.y - P.y) * t, ang: -Math.atan2(Q.y - P.y, Q.x - P.x), ...(hp !== undefined && Q.h !== undefined ? { h: hp + (Q.h - hp) * t } : {}) }) }
  return out
}
/** Linee di costa concentriche, come nelle carte nautiche. */
export function creaOnde(): THREE.BufferGeometry[] {
  const gen = contours().size([GW, GH]).smooth(true)
  return [-0.32, -0.72, -1.25, -1.95].map(t => {
    const p: number[] = []
    for (const poli of gen.contour(griglia as unknown as number[], t).coordinates) for (const anello of poli) {
      if (anello.length < 10) continue
      for (let i = 0; i < anello.length - 1; i++) {
        const a = aCoord(anello[i]), b = aCoord(anello[i + 1])
        p.push(a.x - W / 2, 0, a.y - H / 2, b.x - W / 2, 0, b.y - H / 2)
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g
  })
}
/** Acquerello: la tinta del plastico cambia con la stagione. */
const COLORI: Record<string, string[]> = { // primavera, estate, autunno, inverno
  bosco: ['#8fc96e', '#4f9f55', '#c98a45', '#dfeaf3'], prato: ['#9ed56c', '#6cc05c', '#d9b455', '#e9f0f5'],
  citta: ['#e9dfcd', '#e6dcc8', '#e6d5bd', '#e4e6ea'], sabbia: ['#f0cd84', '#f2c971', '#eabd72', '#ecdcbd'], roccia: ['#b9b98f', '#a3ad83', '#c2a684', '#d5dde6'],
}
const FIORI = [['#fff3fa', '#ff9fc4', '#ffe36e'], ['#ffffff', '#ffe04d', '#f7768e'], ['#e2673a', '#f3c04b', '#b9452f'], ['#ffffff', '#ffffff', '#d5e6f2']]
/** I sentieri e le piazze da disegnare: solo quelli dei posti già scoperti. */
export const daDipingere = (noto: (id: string) => boolean) => ({ vie: STRADE.filter(([a, b]) => noto(a) && noto(b)), piazze: LUOGHI.filter(l => l.k === 'citta' && noto(l.id)) })
export function dipingi(stagione: number, noto: (id: string) => boolean = () => true): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 2560; c.height = Math.round(2560 * DH / DW)
  const g = c.getContext('2d')!, s = c.width / DW
  const X = (x: number) => (x - X0) * s, Y = (y: number) => (y - Y0) * s
  g.fillStyle = ['#b5dd84', '#86c96b', '#dfbd68', '#f1f6fa'][stagione]; g.fillRect(0, 0, c.width, c.height)
  const macchia = (x: number, y: number, r: number, col: string, a: number, bordo = 0.45) => {
    const q = g.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), r * s)
    q.addColorStop(0, col); q.addColorStop(bordo, col); q.addColorStop(1, col + '00'); g.globalAlpha = a; g.fillStyle = q
    g.fillRect(X(x - r), Y(y - r), r * 2 * s, r * 2 * s)
  }
  const toni = [['#9ed56c', '#c6e58c', '#83c667'], ['#6cc05c', '#9ad46b', '#54ab55'], ['#d9b455', '#e9cb74', '#c7964a'], ['#e9f0f5', '#ffffff', '#dbe7ef']][stagione]
  for (let i = 0; i < 520; i++) macchia(X0 + h2(i, 1) * DW, Y0 + h2(i, 2) * DH, 2 + h2(i, 3) * 6, toni[i % 3], 0.42, 0.2)
  const terra = (l: { id: string; k: string }) => (['desert-resort', 'relic-castle', 'route-4'].includes(l.id) ? 'sabbia' : l.k === 'bosco' ? 'bosco' : l.k === 'citta' || l.k === 'edificio' ? 'citta' : l.k === 'grotta' ? 'roccia' : 'prato')
  const { vie } = daDipingere(noto)
  for (const l of LUOGHI) { const k = terra(l) === 'citta' && !noto(l.id) ? 'prato' : terra(l); macchia(l.x, l.y, k === 'sabbia' ? 12 : k === 'citta' ? 7 : 9, COLORI[k][stagione], k === 'prato' ? 0.5 : k === 'citta' ? 0.4 : 0.8, k === 'citta' ? 0.4 : 0.55) }
  for (const [x, y, r] of VETTE) macchia(x, y, r, COLORI.roccia[stagione], 0.45)
  if (stagione === 3) for (const [x, y] of [[36, 18], [50, 16], [62, 14], [118, 12], [97, 10], [82, 16]]) macchia(x, y, 14, '#ffffff', 0.85)
  // sentieri di terra battuta: un bordo scuro, poi il chiaro
  g.lineCap = g.lineJoin = 'round'
  for (const [largo, col, a] of [[1.75, ['#a3c06a', '#6fa552', '#b98a47', '#cfdae3'][stagione], 0.6], [1.35, ['#ecd9a8', '#ebd49c', '#e8c994', '#e6e2da'][stagione], 0.95], [0.8, ['#f5e8c4', '#f4e2b6', '#f2dab0', '#f3f1ec'][stagione], 0.6]] as [number, string, number][]) { g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = largo * s; for (const [A, B] of vie) { g.beginPath(); strada(A, B).forEach((p, i) => (i ? g.lineTo(X(p.x), Y(p.y)) : g.moveTo(X(p.x), Y(p.y)))); g.stroke() } }
  // fiori e ciuffi, a gruppetti
  for (let i = 0; i < 2600; i++) { const a = Math.floor(h2(i, 9) * 420), x = X0 + h2(a, 5) * DW + (h2(i, 6) - 0.5) * 5, y = Y0 + h2(a, 7) * DH + (h2(i, 8) - 0.5) * 5; if (LUOGHI.some(l => (terra(l) === 'citta' ? noto(l.id) : ['sabbia', 'roccia'].includes(terra(l))) && Math.hypot(l.x - x, l.y - y) < 7.5)) continue; g.globalAlpha = 0.85; g.fillStyle = FIORI[stagione][a % 3]; g.beginPath(); g.arc(X(x), Y(y), s * (0.07 + h2(i, 4) * 0.06), 0, 7); g.fill() }
  // la terra incognita è un po' più pallida, come una carta non ancora colorata
  const conosciuti = [...LUOGHI.filter(l => noto(l.id)), ...vie.flatMap(([a, b]) => strada(a, b))]
  if (conosciuti.length && !LUOGHI.every(l => noto(l.id))) { const v = document.createElement('canvas'); v.width = Math.round(DW / 2); v.height = Math.round(DH / 2); const q = v.getContext('2d')!, d = q.createImageData(v.width, v.height), tinta = [[226, 236, 214], [214, 230, 210], [240, 226, 196], [246, 250, 253]][stagione]
    for (let j = 0; j < v.height; j++) for (let i = 0; i < v.width; i++) { const x = X0 + (i + 0.5) * 2, y = Y0 + (j + 0.5) * 2; let m = 1e9; for (const p of conosciuti) m = Math.min(m, (p.x - x) ** 2 + (p.y - y) ** 2); d.data.set([...tinta, liscio(7, 15, Math.sqrt(m)) * 118], (j * v.width + i) * 4) }
    q.putImageData(d, 0, 0); g.globalAlpha = 1; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(v, 0, 0, c.width, c.height) }
  g.globalAlpha = 1
  return c
}
/** Le città grandi hanno strade di pietra; nei paesi c'è terra battuta fra le case, e i sassi solo nella piazzetta. */
const DI_PIETRA = ['striaton-city', 'nacrene-city', 'castelia-city', 'nimbasa-city', 'driftveil-city', 'opelucid-city']
/** Dove il suolo è calpestato (rosso) e dove è lastricato (verde): segue le case, non un cerchio. La pietra vera la disegna la scheda grafica, nitida anche da vicino. */
export function campoPiazze(case_: { x: number; y: number; w: number; d: number; loc: number }[], noto: (id: string) => boolean): THREE.DataTexture {
  const F = 4, w = DW * F, h = DH * F, d = new Uint8Array(w * h * 4)
  for (const l of daDipingere(noto).piazze) { const pietra = DI_PIETRA.includes(l.id), i0 = LUOGHI.indexOf(l), mie = case_.filter(c => c.loc === i0).map(c => [c.x, c.y, Math.hypot(c.w, c.d) / 2 + (pietra ? 0.75 : 0.3)])
    for (let j = Math.max(0, Math.floor((l.y - 11 - Y0) * F)); j < Math.min(h, (l.y + 11 - Y0) * F); j++) for (let i = Math.max(0, Math.floor((l.x - 11 - X0) * F)); i < Math.min(w, (l.x + 11 - X0) * F); i++) {
      const x = X0 + (i + 0.5) / F, y = Y0 + (j + 0.5) / F, c = Math.hypot(x - l.x, y - l.y); let s = c - (pietra ? 2.6 : 1.9); for (const [cx, cy, r] of mie) s = smin(s, Math.hypot(x - cx, y - cy) - r, 1.6)
      s += (rumore(x * 0.9, y * 0.9) - 0.5) * 0.9; const k = (j * w + i) * 4; d[k] = Math.max(d[k], 255 * liscio(0.55, -0.55, s)); d[k + 1] = Math.max(d[k + 1], 255 * liscio(0.5, -0.5, pietra ? s + 0.2 : c - 1.7)) } }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t
}
/** Profondità del mare come immagine: 0 a riva, 1 al largo. Serve all'acqua per sapere dove schiarirsi e fare schiuma. */
export function campoMare(): THREE.DataTexture {
  const d = new Uint8Array(GW * GH); for (let i = 0; i < d.length; i++) d[i] = griglia[i] >= 0 ? 0 : Math.min(255, (-griglia[i] / 3.4) * 255)
  const t = new THREE.DataTexture(d, GW, GH, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t
}
