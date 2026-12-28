// Dove sorgono case, palazzi, Centri Pokémon e alberi del plastico, con i colori di ogni città. I modellini stanno in case.ts.
import * as THREE from 'three'
import { LUOGHI, STRADE } from '../data/luoghi'
import { MODELLI } from './case'
import { inScena, quota, strada } from './terreno'

export interface Pezzo { loc: number; m: THREE.Matrix4; c?: string }
/** Un edificio: il suo modello, i colori, e quanto spazio prende (centro, larghezza, profondità, altezza). */
export interface Edificio extends Pezzo { tipo: string; c: string; t: string; x: number; y: number; w: number; d: number; h: number; porta: number }
const rnd = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }

/** Unisce forme di colori diversi in una sola geometria: un solo disegno per la scheda grafica. */
export type Parte = [THREE.BufferGeometry, string, /** superficie curva: tiene le normali morbide */ boolean?]
export function colorate(parti: Parte[]): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = [], c: number[] = [], k = new THREE.Color()
  for (const [g0, col, tondo] of parti) { const g = g0.index ? g0.toNonIndexed() : g0; if (!tondo) g.computeVertexNormals(); k.set(col); p.push(...(g.attributes.position.array as Float32Array)); n.push(...(g.attributes.normal.array as Float32Array)); for (let i = 0; i < g.attributes.position.count; i++) c.push(k.r, k.g, k.b) }
  const g = new THREE.BufferGeometry(); for (const [nome, v] of [['position', p], ['normal', n], ['color', c]] as const) g.setAttribute(nome, new THREE.Float32BufferAttribute(v, 3)); return g
}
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

type Citta = { n: number; r: number; /** distanza fra una fila di case e l'altra */ fila?: number; /** palazzi l'uno a ridosso dell'altro */ fitta?: boolean; muri: string[]; tetti: string[]; /** modelli e quanto sono frequenti */ mod: [string, number][]; /** edifici che ci devono essere, una volta sola */ unici?: string[]; centro?: boolean; /** il colore della cupola */ palestra?: string }
const ROVINA = { muri: ['#d8bd8a', '#c9aa78', '#e3cd9d'], tetti: ['#c9803f'], mod: [['colonnato', 3], ['portale', 2], ['muretto', 4]] as [string, number][] }
const CITTA: Record<string, Citta> = {
  'nuvema-town': { n: 6, r: 4.8, fila: 2.3, muri: ['#fdf3df', '#f7ead0', '#fbf6ea'], tetti: ['#4f86b8', '#5c97c4', '#c8664d'], mod: [['casetta', 3], ['villa', 2], ['alta', 1]], unici: ['laboratorio'] },
  'accumula-town': { n: 11, r: 5, muri: ['#fbeed6', '#f3dfc4', '#fdf7ea'], tetti: ['#d97a45', '#c9603f', '#e0934f'], mod: [['casetta', 3], ['alta', 3], ['villa', 2], ['palazzina', 1]], centro: true },
  'striaton-city': { n: 14, r: 5.8, muri: ['#f7efe0', '#e9e2cf', '#fbf6ea'], tetti: ['#5d9c74', '#4b8a7c', '#7aa65c'], mod: [['casetta', 2], ['alta', 3], ['villa', 2], ['palazzina', 3]], unici: ['scuola'], centro: true, palestra: '#5fae6a' },
  'nacrene-city': { n: 11, r: 5.8, muri: ['#c98d6c', '#b9775a', '#d8a382'], tetti: ['#7a6a66', '#8d7a70', '#5f6f7c'], mod: [['capannone', 6], ['alta', 1], ['casetta', 1]], centro: true, palestra: 'museo' },
  'castelia-city': { n: 34, r: 7.4, fila: 1.8, fitta: true, muri: ['#e8ecef', '#c9d8e4', '#b5cbdc', '#e6dccb', '#d5dfd9', '#a9bfd3'], tetti: ['#6c7f92', '#4f8fa8', '#b0755a'], mod: [['torre4a', 2], ['torre7a', 3], ['torre10a', 2], ['torre5b', 2], ['torre9b', 3], ['torre6c', 2], ['torre11c', 2], ['torre14c', 1], ['palazzina', 2]], centro: true, palestra: '#94a52a' },
  'nimbasa-city': { n: 17, r: 6.4, muri: ['#fdf0d2', '#f6d9e2', '#dfe9f6', '#fbe3bd'], tetti: ['#8a63b8', '#e0688f', '#f0b23e', '#4f9fcf'], mod: [['palazzina', 4], ['torre4a', 1], ['torre5b', 1], ['alta', 2], ['villa', 1]], centro: true, palestra: '#e9b92f' },
  'driftveil-city': { n: 14, r: 6, muri: ['#eed9b8', '#e3c79e', '#f5e8d0'], tetti: ['#b9583c', '#a34a3a', '#c97a43', '#6b7f8c'], mod: [['capannone', 3], ['palazzina', 2], ['alta', 2], ['villa', 2], ['fila', 1]], centro: true, palestra: '#c99a4b' },
  'mistralton-city': { n: 9, r: 6, muri: ['#f8f3e6', '#e8eef0', '#fbf6ea'], tetti: ['#4f9fcf', '#7ab648', '#5a8fb0'], mod: [['capannone', 3], ['casetta', 3], ['villa', 1]], centro: true, palestra: '#7fa6e8' },
  'icirrus-city': { n: 11, r: 5.6, muri: ['#d9c3a5', '#c9ae8c', '#e8d9c0'], tetti: ['#6d5a4e', '#7e8f9c', '#5d6f86'], mod: [['casetta', 4], ['alta', 3], ['villa', 2]], centro: true, palestra: '#7fcfe0' },
  'opelucid-city': { n: 16, r: 6.3, muri: ['#e9dcc4', '#d5c3a4', '#f1e8d6'], tetti: ['#5a4a45', '#74524a', '#3f5560'], mod: [['alta', 4], ['villa', 3], ['palazzina', 3], ['casetta', 1]], centro: true, palestra: '#5b5fc7' },
  'lacunosa-town': { n: 7, r: 3.9, muri: ['#ece3d2', '#f6eedf'], tetti: ['#7b5a86', '#5f6fa0', '#8d6a5a'], mod: [['casetta', 3], ['alta', 2]], centro: true },
  'undella-town': { n: 8, r: 5, fila: 2.2, muri: ['#ffffff', '#f7fbfd', '#fdf5e6'], tetti: ['#3fa3c9', '#58bcd0', '#f0a25c'], mod: [['villa', 4], ['casetta', 2], ['alta', 1]], centro: true },
  'anville-town': { n: 7, r: 4.2, muri: ['#f3e2c4', '#e9d2ae'], tetti: ['#a9683f', '#8f5a3c'], mod: [['casetta', 3], ['alta', 1], ['capannone', 1]] },
  'cold-storage': { n: 9, r: 4.6, muri: ['#9fc3d6', '#7fa9c0', '#c9d8e0'], tetti: ['#e08a4a', '#4f8fb0', '#c8543f'], mod: [['pila', 4], ['fila', 3]], unici: ['cella'] },
  'route-9': { n: 0, r: 3.4, muri: ['#f3dcc0'], tetti: ['#4f8fb0'], mod: [], unici: ['emporio'] },
  'dreamyard': { n: 7, r: 3.6, muri: ['#c7c2bd', '#b5b3b5', '#d8d2c6'], tetti: ['#9a8f88'], mod: [['muretto', 5], ['portale', 1]] },
  'p2-laboratory': { n: 1, r: 2.4, muri: ['#dfe6ea', '#b9c8d2'], tetti: ['#6f8494'], mod: [['fila', 1]], unici: ['laboratorio'] },
  'desert-resort': { n: 9, r: 5, ...ROVINA }, 'relic-castle': { n: 9, r: 4.2, ...ROVINA },
  'route-4': { n: 5, r: 4.4, muri: ['#ecd9b4', '#dcc294'], tetti: ['#c98a4b', '#b0703f'], mod: [['casetta', 2], ['fila', 1]] },
}
const FORESTE: [string, number, number][] = [['pinwheel-forest', 90, 6.5], ['rumination-field', 26, 4], ['lostlorn-forest', 60, 5.5], ['white-forest', 105, 7.5], ['entralink', 18, 3], ['giant-chasm', 22, 4]]
/** Dove passano le strade: lì non si costruisce e non si pianta. */
const VIE = STRADE.flatMap(([a, b]) => { const p = strada(a, b); return p.flatMap((q, i) => (i ? [{ x: (q.x + p[i - 1].x) / 2, y: (q.y + p[i - 1].y) / 2 }, q] : [q])) as { x: number; y: number }[] })
const RUOTA = new THREE.Vector3(0, 1, 0)
interface Lotto { x: number; y: number; w: number; d: number; h: number }
/** Il terreno sotto un rettangolo: la quota più alta, e se è abbastanza piano. */
const terreno = (x: number, y: number, w: number, d: number, salto = 0.34) => { let su = -9, giu = 9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const q = quota(x + (i * w) / 2, y + (j * d) / 2); su = Math.max(su, q); giu = Math.min(giu, q) } return { su, piano: giu > 0 && su - giu < salto } }
const sgombra = (vie: { x: number; y: number }[], x: number, y: number, w: number, d: number, aria: number) => vie.every(p => Math.hypot(Math.max(0, Math.abs(p.x - x) - w / 2), Math.max(0, Math.abs(p.y - y) - d / 2)) > aria)
/** Quel punto è lontano almeno così dalle strade? */
export const fuoriStrada = (x: number, y: number, a: number) => sgombra(VIE, x, y, 0, 0, a)
/** I monumenti hanno il loro lotto, lontano dalle strade: le case si dispongono intorno. */
export const SITI: Record<string, Lotto> = Object.fromEntries(([['nimbasa-city', 3.4, 1.5, 4.9], ['mistralton-city', 6.4, 1.2, 0.2]] as const).map(([id, w, d, h]) => {
  const l = LUOGHI.find(q => q.id === id)!, vie = VIE.filter(p => Math.hypot(p.x - l.x, p.y - l.y) < 14)
  for (const salto of [0.3, 0.6, 1.2]) for (const k of [1, 0.85, 0.7]) for (let r = 1.2; r < 5.8; r += 0.4) for (const a of [-1.57, -1.1, -2.04, -0.7, -2.44, 0, 3.14, 0.6, 2.5, 1.1, 2, 1.57]) { const x = l.x + Math.cos(a) * r, y = l.y + Math.sin(a) * r; if (terreno(x, y, w * k, d, salto).piano && sgombra(vie, x, y, w * k, d, 0.35)) return [id, { x, y, w: w * k, d, h }] }
  return [id, { x: l.x, y: l.y, w, d, h }]
}))

export function creaPezzi() {
  const case_: Edificio[] = [], abeti: Pezzo[] = [], frondosi: Pezzo[] = [], centri: Edificio[] = [], palestre: Edificio[] = [], sassi: Pezzo[] = [], lotti: Lotto[] = Object.values(SITI), vicini = (l: { x: number; y: number }) => ({ vie: VIE.filter(p => Math.hypot(p.x - l.x, p.y - l.y) < 13), presi: lotti.filter(p => Math.hypot(p.x - l.x, p.y - l.y) < 15) })
  const M = (x: number, y: number, h: number, sx: number, sy: number, sz: number, rot = 0) => new THREE.Matrix4().compose(inScena(x, y, h), new THREE.Quaternion().setFromAxisAngle(RUOTA, rot), new THREE.Vector3(sx, sy, sz))
  LUOGHI.forEach((l, i) => {
    const r = rnd(977 + i * 131), c = CITTA[l.id], { vie, presi } = vicini(l)
    if (c) {
      const vista: Lotto[] = [], scelto = <T,>(v: T[]) => v[Math.floor(r() * v.length)]
      const entra = (x: number, y: number, m: { w: number; d: number; h: number }, aria = 0.16) => terreno(x, y, m.w, m.d, m.w > 2.8 ? 0.5 : 0.42).piano && sgombra(vie, x, y, m.w, m.d, 0.36) && presi.every(p => Math.abs(p.x - x) > (p.w + m.w) / 2 + aria || Math.abs(p.y - y) > (p.d + m.d) / 2 + (c.fitta ? 0.3 : 0.62))
        && vista.every(p => y < p.y || y - p.y > (p.d + m.d) / 2 + m.h * 0.95 || Math.abs(p.x - x) > (p.w + m.w) / 2) // davanti a chi si cerca sempre la vista resta aperta
      const alza = (tipo: string, x: number, y: number, dove: Edificio[], c: string, t: string, s = 1) => { const m = MODELLI[tipo], e: Edificio = { loc: i, tipo, c, t, x, y, w: m.w * s, d: m.d * s, h: m.h * s, porta: (m.porta ?? 0) * s, m: M(x, y, terreno(x, y, m.w * s, m.d * s).su - 0.03, s, s, s) }; presi.push(e); lotti.push(e); dove.push(e); return e }
      // gli edifici che si cercano sempre, davanti e in vista: prima loro, poi le case intorno
      const posto = (lati: number[], tipo: string, dove: Edificio[], c0 = '#ffffff', t0 = '#ffffff') => { const m = MODELLI[tipo]; for (const q of [0.55, 0.68, 0.42, 0.8, 0.32, 0.95]) for (const a of lati) { const x = l.x + Math.cos(a) * c.r * q, y = l.y + Math.sin(a) * c.r * q * 0.86; if (!entra(x, y, m)) continue; vista.push(alza(tipo, x, y, dove, c0, t0)); return } for (let k = 0; k < 900; k++) { const a = k * 2.399, q = c.r * 1.25 * Math.sqrt(k / 900), x = l.x + Math.cos(a) * q, y = l.y + Math.sin(a) * q; if (entra(x, y, { ...m, h: 1 })) { vista.push(alza(tipo, x, y, dove, c0, t0)); return } } }
      if (c.centro) posto([2.2, 1.9, 2.6, 1.57, 3.1, 1.1, 3.6, 0.6, 4.3, 5.2], 'centro', centri)
      if (c.palestra) posto([0.8, 1.1, 0.45, 1.4, 0, 1.8, 5.8, 2.3, 5.2, 4.3], c.palestra === 'museo' ? 'museo' : 'palestra', palestre, '#f4ede0', c.palestra === 'museo' ? '#8d7a70' : c.palestra)
      for (const u of c.unici ?? []) posto([4.3, 5.1, 3.7, 5.7, 3.1, 0, 2.4, 0.7, 1.6], u, case_, c.muri[0], c.tetti[0])
      // le altre in file, come nelle città del gioco: si provano tutti i lotti e si tengono i più centrali
      const passo = c.fila ?? 2, tot = c.mod.reduce((a, m) => a + m[1], 0), righe = Math.ceil(c.r / passo) + 1, punti: [number, number, number][] = []
      for (let k = -righe; k <= righe; k++) for (let x = -c.r; x <= c.r; x += 0.15) { const y = k * passo + 0.35, q = Math.hypot(x / c.r, y / (c.r * 0.9)); if (q <= 1) punti.push([l.x + x + (k % 2) * 0.15, l.y + y, q + r() * 0.5]) }
      let quante = 0; for (const [x, y] of punti.sort((a, b) => a[2] - b[2])) {
        if (quante >= c.n) break; let g = r() * tot; const nord = (y - l.y) / c.r; let tipo = c.mod.find(m => (g -= m[1]) < 0)?.[0] ?? c.mod[0][0]
        if (tipo.startsWith('torre') && MODELLI[tipo].h > 3.4 - nord * 5) tipo = nord > 0.35 ? 'palazzina' : 'torre5b' // i più alti stanno dietro
        const s = 0.94 + r() * 0.1, m = MODELLI[tipo]; if (!entra(x, y, { w: m.w * s, d: m.d * s, h: m.h * s })) continue; alza(tipo, x, y, case_, scelto(c.muri), scelto(c.tetti), s); quante++
      }
    }
  })
  // il verde per ultimo, quando ogni edificio ha già il suo posto
  LUOGHI.forEach((l, i) => {
    const r = rnd(5077 + i * 131), { vie, presi } = vicini(l), libera = (x: number, y: number, r: number) => vie.every(p => Math.hypot(p.x - x, p.y - y) > r)
    const lontano = (x: number, y: number, a: number) => presi.every(p => Math.hypot(Math.max(0, Math.abs(p.x - x) - p.w / 2), Math.max(0, Math.abs(p.y - y) - p.d / 2)) > a)
    const f = FORESTE.find(q => q[0] === l.id), n = f ? f[1] : l.k === 'percorso' ? 15 : l.k === 'citta' ? 8 : l.k === 'rovina' && !['desert-resort', 'relic-castle', 'abyssal-ruins'].includes(l.id) ? 10 : 0, sabbia = l.id === 'route-4'
    for (let t = 0, k = 0; t < n * 7 && k < n; t++) {
      const a = r() * 6.283, q = f ? Math.sqrt(r()) * f[2] : 1.8 + r() * 4.2, x = l.x + Math.cos(a) * q, y = l.y + Math.sin(a) * q
      if (q < (f ? 1.2 : 1.7) || !libera(x, y, 1.15) || LUOGHI.some(o => o !== l && Math.hypot(o.x - x, o.y - y) < 1.9) || !lontano(x, y, 0.75)) continue
      if (l.k === 'citta' && y - l.y > 0.8 && Math.abs(x - l.x) < 5) continue // davanti alle case non si pianta: le coprirebbe
      const g = quota(x, y); if (g < 0.16 || g > 5.5) continue
      if (presi.some(p => p.h > 1.2 && 'tipo' in p && y > p.y && y - p.y < p.d / 2 + 2.2 && Math.abs(p.x - x) < p.w / 2 + 0.5)) continue // nessuna chioma davanti a una facciata
      if (l.id === 'lacunosa-town' && Math.abs(Math.hypot(x - l.x, y - l.y) - 4.75) < 1) continue // qui ci sono le mura
      if (l.id === 'giant-chasm' && Math.hypot(x - l.x, y - l.y) > 4) continue
      const s = 0.62 + r() * 0.5, m = M(x, y, g - 0.05, s, s * (0.95 + r() * 0.45), s, r() * 6)
      ;(r() < (sabbia ? 0 : f ? 0.45 : 0.6) ? frondosi : abeti).push({ loc: i, m }); k++
    }
    const ns = l.k === 'grotta' ? 12 : l.k === 'percorso' || l.k === 'rovina' ? 5 : 0
    for (let t = 0, k = 0; t < ns * 5 && k < ns; t++) { const a = r() * 6.283, q = 1.6 + r() * 4.4, x = l.x + Math.cos(a) * q, y = l.y + Math.sin(a) * q, g = quota(x, y), s = 0.35 + r() * 0.75; if (g < 0.1 || !libera(x, y, 1.1) || !lontano(x, y, 0.6)) continue; sassi.push({ loc: i, m: M(x, y, g - 0.06, s, s * (0.7 + r() * 0.5), s, r() * 6), c: ['#b9b4b2', '#a39e9f', '#c9c0b6'][k % 3] }); k++ }
  })
  /** È libero, qui? */ const libero = (x: number, y: number, a = 0.15) => lotti.every(p => Math.abs(p.x - x) > p.w / 2 + a || Math.abs(p.y - y) > p.d / 2 + a)
  return { case_, abeti, frondosi, centri, palestre, sassi, libero }
}
