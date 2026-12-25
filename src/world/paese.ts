// Case, palazzi, Centri Pokémon e alberi del plastico, con i colori di ogni città. Geometrie originali, istanziate per luogo.
import * as THREE from 'three'
import { LUOGHI, STRADE } from '../data/luoghi'
import { inScena, quota, strada } from './terreno'

export interface Pezzo { loc: number; m: THREE.Matrix4; c?: string }
const rnd = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
export const cassa = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)

/** Unisce forme di colori diversi in una sola geometria: un solo disegno per la scheda grafica. */
export type Parte = [THREE.BufferGeometry, string, /** superficie curva: tiene le normali morbide */ boolean?]
export function colorate(parti: Parte[]): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = [], c: number[] = [], k = new THREE.Color()
  for (const [g0, col, tondo] of parti) { const g = g0.index ? g0.toNonIndexed() : g0; if (!tondo) g.computeVertexNormals(); k.set(col); p.push(...(g.attributes.position.array as Float32Array)); n.push(...(g.attributes.normal.array as Float32Array)); for (let i = 0; i < g.attributes.position.count; i++) c.push(k.r, k.g, k.b) }
  const g = new THREE.BufferGeometry(); for (const [nome, v] of [['position', p], ['normal', n], ['color', c]] as const) g.setAttribute(nome, new THREE.Float32BufferAttribute(v, 3)); return g
}
/** Tetto a due falde, col colmo lungo x. */
export function falde(): THREE.BufferGeometry {
  const A = [-0.5, 0, 0.5], B = [0.5, 0, 0.5], C = [0.5, 0, -0.5], D = [-0.5, 0, -0.5], E = [-0.5, 1, 0], F = [0.5, 1, 0], g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([A, B, F, A, F, E, C, D, E, C, E, F, B, C, F, D, A, E, A, D, C, A, C, B].flat(), 3)); g.computeVertexNormals(); return g
}
const scatola = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z)
/** Tronco di piramide: un tetto a padiglione. */
function padiglione(w: number, h: number, d: number, k: number, y: number) { const g = new THREE.BoxGeometry(w, h, d).translate(0, y + h / 2, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > y + h / 2) { p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) } return g }
const disco = (r: number, x: number, y: number, z: number, da = 0, a = Math.PI * 2) => new THREE.CircleGeometry(r, 20, da, a).translate(x, y, z)

/** Il Centro Pokémon: tetto rosso, porta a vetri e la Ball sopra l'ingresso. */
export const centro = () => colorate([
  [scatola(1.9, 0.12, 1.5), '#d9d4cc'], [scatola(1.7, 0.72, 1.25, 0, 0.1), '#fbf5ea'], [scatola(1.74, 0.1, 1.29, 0, 0.62), '#f0b9a8'],
  [padiglione(2.05, 0.46, 1.6, 0.62, 0.8), '#e2403a'], [scatola(1.1, 0.1, 0.86, 0, 1.25), '#f26a5c'],
  [scatola(0.56, 0.46, 0.1, 0, 0.1, 0.62), '#7cc7e8'], [scatola(0.05, 0.46, 0.13, 0, 0.1, 0.62), '#ffffff'], [scatola(0.34, 0.24, 0.06, -0.56, 0.3, 0.62), '#8fd0ea'], [scatola(0.34, 0.24, 0.06, 0.56, 0.3, 0.62), '#8fd0ea'],
  [scatola(0.86, 0.62, 0.16, 0, 0.72, 0.68), '#fdf8ee'], [disco(0.24, 0, 1.03, 0.765), '#3a3532'], [disco(0.2, 0, 1.03, 0.77, 0, Math.PI), '#e2403a'], [disco(0.2, 0, 1.03, 0.77, Math.PI, Math.PI), '#ffffff'], [scatola(0.42, 0.05, 0.01, 0, 1.005, 0.77), '#3a3532'], [disco(0.075, 0, 1.03, 0.78), '#3a3532'], [disco(0.045, 0, 1.03, 0.785), '#ffffff'],
])
/** La palestra: più larga, con le colonne e lo stemma dorato. */
export const palestra = () => colorate([
  [scatola(2.5, 0.14, 1.9), '#cfcac2'], [scatola(2.2, 0.85, 1.55, 0, 0.12), '#efe6d6'], [scatola(2.34, 0.14, 1.7, 0, 0.94), '#c98f3c'],
  [new THREE.CylinderGeometry(0.82, 0.82, 2.2, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.62, 1).translate(0, 1.08, 0), '#56708f'],
  ...[-0.95, -0.5, 0.5, 0.95].map(x => [new THREE.CylinderGeometry(0.075, 0.09, 0.82, 8).translate(x, 0.53, 0.86), '#ffffff'] as [THREE.BufferGeometry, string]),
  [scatola(0.6, 0.56, 0.08, 0, 0.12, 0.76), '#5a3d34'], [scatola(0.7, 0.62, 0.1, 0, 1.02, 0.8), '#e9b949'], [disco(0.2, 0, 1.33, 0.86), '#fff4d2'], [new THREE.CircleGeometry(0.13, 4).translate(0, 1.33, 0.87), '#d9493a'],
])
/** Una massa di foglie: chiara in cima e più scura sotto. Bianca, così la stagione la può tingere. */
function chioma(g0: THREE.BufferGeometry, bozze = 0) {
  const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position; if (bozze) for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + bozze * Math.sin(x * 7 + y * 5) * Math.sin(z * 6 + y * 4); p.setXYZ(i, x * k, y, z * k) }
  return g
}
function pianta(foglie: THREE.BufferGeometry[], tronco: THREE.BufferGeometry) {
  const g = colorate([...foglie.map(f => [chioma(f, 0.07), '#ffffff', true] as Parte), [tronco, '#8a5a3c']]), p = g.attributes.position, c = g.attributes.color, su = 2.1
  for (let i = 0; i < p.count; i++) if (c.getZ(i) > 0.9) { const k = 0.66 + 0.4 * Math.min(1, p.getY(i) / su); c.setXYZ(i, k * 0.96, k, k * 0.94) } return g
}
export const abete = () => pianta([new THREE.ConeGeometry(0.66, 0.95, 9).translate(0, 0.86, 0), new THREE.ConeGeometry(0.53, 0.85, 9).rotateY(0.3).translate(0, 1.3, 0), new THREE.ConeGeometry(0.37, 0.75, 9).translate(0, 1.72, 0)], new THREE.CylinderGeometry(0.1, 0.14, 0.5, 6).translate(0, 0.25, 0))
export const frondoso = () => pianta([new THREE.IcosahedronGeometry(0.62, 1).scale(1, 0.86, 1).translate(0, 1.12, 0), new THREE.IcosahedronGeometry(0.42, 1).translate(0.36, 0.98, 0.16), new THREE.IcosahedronGeometry(0.4, 1).translate(-0.34, 1.02, -0.12), new THREE.IcosahedronGeometry(0.4, 1).translate(0.02, 1.52, 0.04)], new THREE.CylinderGeometry(0.1, 0.15, 0.8, 6).translate(0, 0.4, 0))
export const sasso = () => { const g = new THREE.IcosahedronGeometry(0.5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.22 * Math.sin(x * 9 + z * 5) ; p.setXYZ(i, x * k * 1.2, y * 0.72 + 0.14, z * k) } g.computeVertexNormals(); return g }

/** Le chiome di ogni stagione: abeti, poi alberi frondosi. */
export const CHIOME: [string[], string[]][] = [
  [['#5fa070', '#4d8f64', '#79ab6b'], ['#f3b0c8', '#f8cedb', '#a8c878', '#8fbf72', '#f0c0d2']],
  [['#3a8058', '#478f60', '#327355'], ['#74b45f', '#62a557', '#90c070', '#55995a', '#a2c472']],
  [['#4f8259', '#5f8b56', '#437355'], ['#e8954d', '#d96f48', '#eab755', '#bf5a42', '#e0a552']],
  [['#c9dfe2', '#b4d1d3', '#dcebee'], ['#f4f8fb', '#e6eef5', '#d6e4ee', '#ffffff', '#dfe5f2']],
]

type Citta = { n: number; r: number; min: number; max: number; lato: number; vuoto?: number; muri: string[]; tetti: string[]; piatti?: boolean; centro?: boolean; palestra?: boolean }
const ROVINA = { muri: ['#d8bd8a', '#c9aa78', '#e3cd9d'], tetti: [], piatti: true }
const CITTA: Record<string, Citta> = {
  'nuvema-town': { n: 7, r: 4.6, min: 0.62, max: 0.8, lato: 1.35, muri: ['#fdf3df', '#f7ead0', '#fbf6ea'], tetti: ['#4f86b8', '#5c97c4', '#c8664d'] },
  'accumula-town': { n: 13, r: 4.6, min: 0.65, max: 1.2, lato: 1.15, muri: ['#fbeed6', '#f3dfc4', '#fdf7ea'], tetti: ['#d97a45', '#c9603f', '#e0934f'], centro: true },
  'striaton-city': { n: 19, r: 5.4, min: 0.7, max: 1.4, lato: 1.15, muri: ['#f7efe0', '#e9e2cf', '#fbf6ea'], tetti: ['#5d9c74', '#4b8a7c', '#7aa65c'], centro: true, palestra: true },
  'nacrene-city': { n: 14, r: 5.4, min: 0.8, max: 1.15, lato: 1.5, muri: ['#c98d6c', '#b9775a', '#d8a382'], tetti: ['#7a6a66', '#8d7a70', '#5f6f7c'], centro: true, palestra: true },
  'castelia-city': { n: 66, r: 6.8, min: 2.2, max: 8.4, lato: 1.1, muri: ['#e8ecef', '#c9d8e4', '#b5cbdc', '#e6dccb', '#d5dfd9', '#a9bfd3'], tetti: ['#6c7f92'], centro: true, palestra: true },
  'nimbasa-city': { n: 26, r: 6, min: 0.9, max: 2.6, lato: 1.2, vuoto: 2.2, muri: ['#fdf0d2', '#f6d9e2', '#dfe9f6', '#fbe3bd'], tetti: ['#8a63b8', '#e0688f', '#f0b23e', '#4f9fcf'], centro: true, palestra: true },
  'driftveil-city': { n: 21, r: 5.6, min: 0.75, max: 1.5, lato: 1.3, muri: ['#eed9b8', '#e3c79e', '#f5e8d0'], tetti: ['#b9583c', '#a34a3a', '#c97a43', '#6b7f8c'], centro: true, palestra: true },
  'mistralton-city': { n: 11, r: 5.4, min: 0.65, max: 1.1, lato: 1.45, vuoto: 1.6, muri: ['#f8f3e6', '#e8eef0', '#fbf6ea'], tetti: ['#4f9fcf', '#7ab648', '#5a8fb0'], centro: true, palestra: true },
  'icirrus-city': { n: 14, r: 5.2, min: 0.65, max: 1.1, lato: 1.15, muri: ['#d9c3a5', '#c9ae8c', '#e8d9c0'], tetti: ['#6d5a4e', '#7e8f9c', '#5d6f86'], centro: true, palestra: true },
  'opelucid-city': { n: 27, r: 5.9, min: 0.85, max: 1.8, lato: 1.25, muri: ['#e9dcc4', '#d5c3a4', '#f1e8d6'], tetti: ['#5a4a45', '#74524a', '#3f5560'], centro: true, palestra: true },
  'lacunosa-town': { n: 9, r: 3.4, min: 0.65, max: 0.95, lato: 1.1, muri: ['#ece3d2', '#f6eedf'], tetti: ['#7b5a86', '#5f6fa0', '#8d6a5a'], centro: true },
  'undella-town': { n: 9, r: 4.6, min: 0.6, max: 1.1, lato: 1.35, muri: ['#ffffff', '#f7fbfd', '#fdf5e6'], tetti: ['#3fa3c9', '#58bcd0', '#f0a25c'], centro: true },
  'anville-town': { n: 8, r: 3.8, min: 0.6, max: 0.9, lato: 1.2, muri: ['#f3e2c4', '#e9d2ae'], tetti: ['#a9683f', '#8f5a3c'] },
  'cold-storage': { n: 10, r: 4, min: 0.9, max: 1.3, lato: 2, muri: ['#9fc3d6', '#d9e4ea', '#e08a4a', '#7fa9c0'], tetti: [], piatti: true },
  'route-9': { n: 3, r: 2, min: 1.4, max: 1.8, lato: 2.6, muri: ['#f3dcc0', '#dfe8ee'], tetti: [], piatti: true },
  'dreamyard': { n: 9, r: 3, min: 0.3, max: 1.3, lato: 1, muri: ['#c7c2bd', '#b5b3b5', '#d8d2c6'], tetti: [], piatti: true },
  'p2-laboratory': { n: 3, r: 1.6, min: 0.8, max: 1.3, lato: 1.5, muri: ['#dfe6ea', '#b9c8d2'], tetti: [], piatti: true },
  'desert-resort': { n: 10, r: 4.6, min: 0.3, max: 1.5, lato: 0.8, ...ROVINA }, 'relic-castle': { n: 12, r: 3.6, min: 0.4, max: 2, lato: 0.9, ...ROVINA },
  'route-4': { n: 6, r: 4, min: 0.6, max: 0.9, lato: 1.15, muri: ['#ecd9b4', '#dcc294'], tetti: ['#c98a4b', '#b0703f'] },
}
const FORESTE: [string, number, number][] = [['pinwheel-forest', 90, 6.5], ['rumination-field', 26, 4], ['lostlorn-forest', 60, 5.5], ['white-forest', 105, 7.5], ['entralink', 18, 3], ['giant-chasm', 22, 4]]
/** Dove passano le strade: lì non si costruisce e non si pianta. */
const VIE = STRADE.flatMap(([a, b]) => strada(a, b))
const RUOTA = new THREE.Vector3(0, 1, 0)

export function creaPezzi() {
  const case_: Pezzo[] = [], tetti: Pezzo[] = [], abeti: Pezzo[] = [], frondosi: Pezzo[] = [], centri: Pezzo[] = [], palestre: Pezzo[] = [], sassi: Pezzo[] = []
  const M = (x: number, y: number, h: number, sx: number, sy: number, sz: number, rot = 0) => new THREE.Matrix4().compose(inScena(x, y, h), new THREE.Quaternion().setFromAxisAngle(RUOTA, rot), new THREE.Vector3(sx, sy, sz))
  const piede = (x: number, y: number, w: number, d = w) => { const a = w / 2, b = d / 2, q = [quota(x, y), quota(x - a, y - b), quota(x + a, y - b), quota(x - a, y + b), quota(x + a, y + b)], m = Math.min(...q); return { m, piano: m > 0 && Math.max(...q) - m < 0.55 } }
  LUOGHI.forEach((l, i) => {
    const r = rnd(977 + i * 131), c = CITTA[l.id], presi: [number, number, number][] = [], vie = VIE.filter(p => Math.hypot(p.x - l.x, p.y - l.y) < 11), libera = (x: number, y: number, r: number) => vie.every(p => Math.hypot(p.x - x, p.y - y) > r)
    if (c) {
      // i due edifici che si cercano sempre, davanti e in vista: prima loro, poi le case intorno
      const posto = (lati: number[], w: number, d: number, dove: Pezzo[]) => { for (const q of [0.6, 0.72, 0.48, 0.84, 0.36]) for (const a of lati) { const x = l.x + Math.cos(a) * c.r * q, y = l.y + Math.sin(a) * c.r * q * 0.86, f = piede(x, y, w, d); if (!f.piano || !libera(x, y, w * 0.5 + 0.35) || presi.some(p => Math.hypot(p[0] - x, p[1] - y) < (p[2] + w) * 0.6)) continue; presi.push([x, y, w * 1.05]); dove.push({ loc: i, m: M(x, y, f.m - 0.04, 1, 1, 1) }); return } }
      if (c.centro) posto([2.2, 1.9, 2.6, 1.57, 3.1, 1.1, 3.6, 0.6, 4.3, 5.2], 1.9, 1.5, centri); if (c.palestra) posto([0.8, 1.1, 0.45, 1.4, 0, 1.8, 5.8, 2.3, 5.2, 4.3], 2.4, 1.8, palestre)
      const tante = presi.length + c.n
      for (let t = 0; t < c.n * 16 && presi.length < tante; t++) {
        const a = r() * 6.283, q = Math.sqrt(r()) * c.r, x = l.x + Math.cos(a) * q, y = l.y + Math.sin(a) * q * 0.86, w = c.lato * (0.82 + r() * 0.36)
        if (q < (c.vuoto ?? 0.8) || !libera(x, y, w * 0.5 + 0.5) || presi.some(p => Math.hypot(p[0] - x, p[1] - y) < (p[2] + w) * (c.piatti || c.max > 4 ? 0.62 : 0.7))) continue
        const f = piede(x, y, w); if (f.m <= 0 || (!f.piano && !c.piatti)) continue
        presi.push([x, y, w])
        const h = c.min + (c.max - c.min) * Math.pow(r(), 1.5) * (0.35 + (1 - q / c.r) * 0.9), d = w * (0.78 + r() * 0.2), muro = c.muri[Math.floor(r() * c.muri.length)], g = f.m - 0.05
        case_.push({ loc: i, m: M(x, y, g, w, h, d), c: muro })
        if (h > 3.6 && r() > 0.35) case_.push({ loc: i, m: M(x, y, g + h, w * 0.62, h * 0.24, d * 0.62), c: muro })
        else if (h > 2 || c.piatti) { if (!c.piatti) case_.push({ loc: i, m: M(x + w * 0.16, y - d * 0.12, g + h, w * 0.3, 0.2, d * 0.3), c: '#aab4bd' }) }
        else { const tetto = c.tetti[Math.floor(r() * c.tetti.length)], gira = r() > 0.6, alto = Math.min(w, d) * (0.42 + r() * 0.14); tetti.push({ loc: i, m: M(x, y, g + h - 0.02, (gira ? d : w) * 1.16, alto, (gira ? w : d) * 1.2, gira ? Math.PI / 2 : 0), c: tetto }); if (r() > 0.45) case_.push({ loc: i, m: M(x + w * 0.24, y - d * 0.18, g + h, 0.15, alto * 1.02, 0.15), c: '#b9705a' }) }
      }
    }
    const f = FORESTE.find(q => q[0] === l.id), n = f ? f[1] : l.k === 'percorso' ? 15 : l.k === 'citta' ? 8 : l.k === 'rovina' && !['desert-resort', 'relic-castle', 'abyssal-ruins'].includes(l.id) ? 10 : 0, sabbia = l.id === 'route-4'
    for (let t = 0, k = 0; t < n * 7 && k < n; t++) {
      const a = r() * 6.283, q = f ? Math.sqrt(r()) * f[2] : 1.8 + r() * 4.2, x = l.x + Math.cos(a) * q, y = l.y + Math.sin(a) * q
      if (q < (f ? 1.2 : 1.7) || !libera(x, y, 1.15) || LUOGHI.some(o => o !== l && Math.hypot(o.x - x, o.y - y) < 1.9) || presi.some(p => Math.hypot(p[0] - x, p[1] - y) < p[2] * 0.6 + 0.45)) continue
      if (l.k === 'citta' && y - l.y > 0.8 && Math.abs(x - l.x) < 5) continue // davanti alle case non si pianta: le coprirebbe
      const g = quota(x, y); if (g < 0.16 || g > 5.5) continue
      if (l.id === 'giant-chasm' && Math.hypot(x - l.x, y - l.y) > 4) continue
      const s = 0.62 + r() * 0.5, m = M(x, y, g - 0.05, s, s * (0.95 + r() * 0.45), s, r() * 6)
      ;(r() < (sabbia ? 0 : f ? 0.45 : 0.6) ? frondosi : abeti).push({ loc: i, m }); k++
    }
    const ns = l.k === 'grotta' ? 12 : l.k === 'percorso' || l.k === 'rovina' ? 5 : 0
    for (let t = 0, k = 0; t < ns * 5 && k < ns; t++) { const a = r() * 6.283, q = 1.6 + r() * 4.4, x = l.x + Math.cos(a) * q, y = l.y + Math.sin(a) * q, g = quota(x, y), s = 0.35 + r() * 0.75; if (g < 0.1 || !libera(x, y, 1.1)) continue; sassi.push({ loc: i, m: M(x, y, g - 0.06, s, s * (0.7 + r() * 0.5), s, r() * 6), c: ['#b9b4b2', '#a39e9f', '#c9c0b6'][k % 3] }); k++ }
  })
  return { case_, tetti, abeti, frondosi, centri, palestre, sassi }
}
