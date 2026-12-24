// Il rilievo del plastico: un campo di altezze disegnato a mano, tagliato in strati di carta.
import * as THREE from 'three'
import { contours } from 'd3-contour'
import { LUOGHI } from '../data/luoghi'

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
export function quota(x: number, y: number) { // altezza del foglio più alto in quel punto
  const i = Math.floor((x - X0) / CELLA), j = Math.floor((y - Y0) / CELLA)
  if (i < 0 || j < 0 || i >= GW || j >= GH) return -1
  const f = griglia[j * GW + i]
  return f < 0 ? -1 : (Math.min(LIVELLI - 1, Math.floor(f)) + 1) * PASSO
}
export const inScena = (x: number, y: number, h = 0) => new THREE.Vector3(x - W / 2, h, y - H / 2)
export const uvDi = (x: number, y: number): [number, number] => [(x - X0) / DW, 1 - (y - Y0) / DH]
export const DOMINIO = { X0, Y0, DW, DH }

const aCoord = (p: number[]) => new THREE.Vector2(X0 + p[0] * CELLA, Y0 + p[1] * CELLA)

export function creaStrati(): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = []
  const gen = contours().size([GW, GH]).smooth(true)
  for (let k = 0; k < LIVELLI; k++) {
    const forma = gen.contour(griglia as unknown as number[], k === 0 ? 0.001 : k)
    for (const poli of forma.coordinates) {
      if (poli[0].length < 7) continue
      const s = new THREE.Shape(poli[0].map(aCoord))
      s.holes.push(...poli.slice(1).filter(b => b.length > 6).map(b => new THREE.Path(b.map(aCoord))))
      const g = new THREE.ExtrudeGeometry(s, { depth: PASSO, bevelEnabled: false, curveSegments: 1 })
      const P = g.attributes.position, N = g.attributes.normal
      const chiaro = 0.93 + k * 0.007
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i)
        pos.push(x - W / 2, (k + 1) * PASSO - z, y - H / 2)
        nor.push(N.getX(i), -N.getZ(i), N.getY(i))
        uv.push(...uvDi(x, y))
        const lato = Math.abs(N.getZ(i)) < 0.5 ? 0.9 : 1
        col.push(chiaro * lato, chiaro * lato, chiaro * lato)
      }
      g.dispose()
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  return g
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
  bosco: ['#eb9dbb', '#5fb56c', '#e2803a', '#dfeaf3'], prato: ['#a5d873', '#74c768', '#e6b04f', '#e9f0f5'],
  citta: ['#e6e3e6', '#e2e6e4', '#e8e0d8', '#e4e9ef'], sabbia: ['#efc878', '#f2c565', '#e6b769', '#ecdcbd'], roccia: ['#c3bdc8', '#b9c0bb', '#c9b5a5', '#d5dde6'],
}
export function dipingi(stagione: number): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 1536; c.height = Math.round(1536 * DH / DW)
  const g = c.getContext('2d')!, s = c.width / DW
  const X = (x: number) => (x - X0) * s, Y = (y: number) => (y - Y0) * s
  g.fillStyle = ['#d9e9b8', '#b9deaa', '#eed5a2', '#f3f7fb'][stagione]; g.fillRect(0, 0, c.width, c.height)
  const macchia = (x: number, y: number, r: number, col: string, a: number) => {
    const q = g.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), r * s)
    q.addColorStop(0, col); q.addColorStop(0.65, col); q.addColorStop(1, col + '00'); g.globalAlpha = a; g.fillStyle = q
    g.fillRect(X(x - r), Y(y - r), r * 2 * s, r * 2 * s)
  }
  for (let i = 0; i < 260; i++) macchia(h2(i, 1) * W, h2(i, 2) * H, 3 + h2(i, 3) * 6, COLORI.prato[stagione], 0.5)
  for (const l of LUOGHI) {
    const k = ['desert-resort', 'relic-castle', 'route-4'].includes(l.id) ? 'sabbia' : l.k === 'bosco' ? 'bosco' : l.k === 'citta' || l.k === 'edificio' ? 'citta' : l.k === 'grotta' ? 'roccia' : 'prato'
    macchia(l.x, l.y, k === 'sabbia' ? 12 : 9, COLORI[k][stagione], k === 'prato' ? 0.5 : 0.8)
  }
  for (const [x, y, r] of VETTE) macchia(x, y, r, COLORI.roccia[stagione], 0.55)
  if (stagione === 3) for (const [x, y] of [[36, 18], [50, 16], [62, 14], [118, 12], [97, 10], [82, 16]]) macchia(x, y, 14, '#ffffff', 0.85)
  g.globalAlpha = 1 // reticolo da carta geografica e fibra della carta
  g.strokeStyle = 'rgba(30,45,60,.07)'; g.lineWidth = 1
  for (let x = X0; x < X0 + DW; x += 8) { g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), c.height); g.stroke() }
  for (let y = Y0; y < Y0 + DH; y += 8) { g.beginPath(); g.moveTo(0, Y(y)); g.lineTo(c.width, Y(y)); g.stroke() }
  const d = g.getImageData(0, 0, c.width, c.height)
  for (let i = 0; i < d.data.length; i += 4) { const n = (Math.random() - 0.5) * 11; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n }
  g.putImageData(d, 0, 0)
  return c
}
/** Profondità del mare come immagine: 0 a riva, 1 al largo. Serve all'acqua per sapere dove schiarirsi e fare schiuma. */
export function campoMare(): THREE.DataTexture {
  const d = new Uint8Array(GW * GH); for (let i = 0; i < d.length; i++) d[i] = griglia[i] >= 0 ? 0 : Math.min(255, (-griglia[i] / 3.4) * 255)
  const t = new THREE.DataTexture(d, GW, GH, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t
}
