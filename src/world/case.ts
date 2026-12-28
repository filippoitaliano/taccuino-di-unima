// I modellini degli edifici: case, botteghe, grattacieli, magazzini, rovine. Costruiti pezzo per pezzo, così ogni finestra ha la sua cornice.
// La facciata guarda sempre a sud (+z), il terreno è a quota zero e ogni edificio porta con sé le fondamenta, per i pendii.
import * as THREE from 'three'

/** Ogni vetro ha un numero suo, da 3 in su: serve a decidere quali finestre si accendono la sera. */
/** Un colore, oppure la parte da tingere: 'muro', 'tetto' (con ':0.9' per schiarire o scurire) o 'vetro'. */
type P = [THREE.BufferGeometry, string, /** superficie curva */ boolean?]
export interface Modello { geo: () => THREE.BufferGeometry; /** ingombro a terra, gronde comprese */ w: number; d: number; h: number; /** dov'è la porta */ porta?: number }
const PARTI = ['', 'muro', 'tetto', 'vetro']
export function monta(parti: P[]): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = [], c: number[] = [], q: number[] = [], k = new THREE.Color(); let vetri = 0
  for (const [g0, col, tondo] of parti) {
    const g = g0.index ? g0.toNonIndexed() : g0, [nome, luce] = col.split(':'), i = Math.max(0, PARTI.indexOf(nome)); const id = i === 3 ? 3 + (++vetri % 97) / 100 : i; if (!tondo) g.computeVertexNormals(); if (i) k.setScalar(+(luce ?? 1)); else k.set(col)
    p.push(...(g.attributes.position.array as Float32Array)); n.push(...(g.attributes.normal.array as Float32Array)); for (let v = 0; v < g.attributes.position.count; v++) { c.push(k.r, k.g, k.b); q.push(id) }
  }
  const g = new THREE.BufferGeometry(); for (const [nome, v, t] of [['position', p, 3], ['normal', n, 3], ['color', c, 3], ['parte', q, 1]] as const) g.setAttribute(nome, new THREE.Float32BufferAttribute(v, t)); return g
}
const LEGNO = '#8a5a3c', PIETRA = '#b9b0a4', BIANCO = '#fbf7ee', ZINCO = '#9aa5ae', VERDE = '#6aa858'
const B = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z)
const C = (r: number, h: number, x = 0, y = 0, z = 0, r2 = r, n = 12) => new THREE.CylinderGeometry(r2, r, h, n).translate(x, y + h / 2, z)
const palla = (r: number, x: number, y: number, z: number) => new THREE.IcosahedronGeometry(r, 1).translate(x, y, z)
const disco = (r: number, x: number, y: number, z: number, da = 0, a = Math.PI * 2) => new THREE.CircleGeometry(r, 20, da, a).translate(x, y, z)
const piega = (parti: P[], ry: number, x: number, y: number, z: number): P[] => parti.map(([g, c, t]) => [g.rotateY(ry).translate(x, y, z), c, t])
const fondamenta = (w: number, d: number, x = 0, z = 0): P => [B(w + 0.07, 0.66, d + 0.07, x, -0.6, z), PIETRA]

/** Una finestra vera: cornice, vetro, crociera e davanzale; volendo i fiori o le persiane. */
function finestra(x: number, y: number, z: number, w = 0.24, h = 0.26, o: { ry?: number; fiori?: string; persiane?: boolean; nuda?: boolean } = {}): P[] {
  const out: P[] = [[B(w + 0.07, h + 0.07, 0.05, 0, -h / 2 - 0.035), BIANCO], [new THREE.PlaneGeometry(w, h).translate(0, 0, 0.031), 'vetro']]
  if (!o.nuda) out.push([B(0.02, h, 0.02, 0, -h / 2, 0.028), BIANCO], [B(w, 0.02, 0.02, 0, -0.01, 0.028), BIANCO], [B(w + 0.13, 0.03, 0.1, 0, -h / 2 - 0.06, 0.03), BIANCO])
  if (o.persiane) for (const s of [-1, 1]) out.push([B(0.09, h + 0.05, 0.03, s * (w / 2 + 0.085), -h / 2 - 0.025, 0.02), 'tetto:.9'])
  if (o.fiori) { out.push([B(w + 0.08, 0.07, 0.1, 0, -h / 2 - 0.1, 0.09), LEGNO]); for (let i = -1; i <= 1; i++) out.push([palla(0.05, i * w * 0.36, -h / 2 - 0.015, 0.095), i ? o.fiori : '#ffe27a', true]) }
  return piega(out, o.ry ?? 0, x, y, z)
}
/** Una porta con telaio, oblò, maniglia e gradino. */
const porta = (x: number, z: number, colore = '#a8533a', w = 0.27, h = 0.5): P[] => [[B(w + 0.09, h + 0.05, 0.05, x, 0.04, z), BIANCO], [B(w, h, 0.07, x, 0.04, z), colore], [new THREE.PlaneGeometry(w * 0.5, h * 0.26).translate(x, h * 0.78, z + 0.041), 'vetro'], [palla(0.022, x + w * 0.34, h * 0.48, z + 0.045), '#f0c24a', true], [B(w + 0.2, 0.06, 0.2, x, 0, z + 0.12), PIETRA]]
/** Tetto a due falde con lo spessore e la gronda. Il colmo corre lungo z; con ry = 90° lungo x. */
function tetto(luce: number, lungo: number, alto: number, y: number, o: { ry?: number; x?: number; z?: number; gronda?: number; sp?: number; muro?: boolean } = {}): P[] {
  const g = o.gronda ?? 0.13, sp = o.sp ?? 0.07, s = alto / (luce / 2), H = luce / 2 + g
  const ala = (sp: number, L: number, dz = 0, giu = 0) => { const f = new THREE.Shape(); f.moveTo(-H, -g * s - giu); f.lineTo(0, alto - giu); f.lineTo(H, -g * s - giu); f.lineTo(H, -g * s + sp); f.lineTo(0, alto + sp * 1.15); f.lineTo(-H, -g * s + sp); return new THREE.ExtrudeGeometry(f, { depth: L, bevelEnabled: false }).translate(0, 0, dz - L / 2) }
  const out: P[] = [[ala(sp, lungo + g * 2), 'tetto'], [B(0.09, 0.05, lungo + g * 2 + 0.02, 0, alto + sp - 0.01), 'tetto:.82']]
  for (const k of [-1, 1]) out.push([ala(sp + 0.012, 0.045, k * (lungo / 2 + g + 0.012), 0.03), BIANCO])
  if (o.muro !== false) { const t = new THREE.Shape(); t.moveTo(-luce / 2, 0); t.lineTo(luce / 2, 0); t.lineTo(0, alto); out.push([new THREE.ExtrudeGeometry(t, { depth: lungo, bevelEnabled: false }).translate(0, 0, -lungo / 2), 'muro']) }
  return piega(out, o.ry ?? 0, o.x ?? 0, y, o.z ?? 0)
}
const camino = (x: number, y: number, z: number, h: number): P[] => [[B(0.17, h, 0.17, x, y, z), '#b9705a'], [B(0.23, 0.05, 0.23, x, y + h, z), PIETRA], [C(0.05, 0.08, x, y + h + 0.05, z, 0.05, 8), '#8f4f3e', true]]
const siepe = (w: number, x: number, z: number): P[] => [[B(w, 0.15, 0.13, x, 0, z), VERDE], ...[-0.3, 0.1, 0.36].map((k, i) => [palla(0.05, x + k * w, 0.15, z + 0.03), ['#f4a3bd', '#ffffff', '#ffd76a'][i], true] as P)]
/** Una pensilina inclinata, a righe o tinta unita. */
function tenda(w: number, x: number, y: number, z: number, righe = 0, sporge = 0.3): P[] { const n = righe || 1, out: P[] = []; for (let i = 0; i < n; i++) out.push([new THREE.BoxGeometry(w / n, 0.035, sporge).translate(0, 0, sporge / 2).rotateX(0.42).translate(x - w / 2 + (w / n) * (i + 0.5), y, z), i % 2 ? BIANCO : 'tetto']); return out }
/** Un tetto piano col parapetto. */
const terrazzo = (w: number, d: number, y: number, c = 'tetto'): P[] => [[B(w, 0.04, d, 0, y), '#c4beb4'], [B(w + 0.1, 0.13, 0.08, 0, y, d / 2 + 0.01), c], [B(w + 0.1, 0.13, 0.08, 0, y, -d / 2 - 0.01), c], [B(0.08, 0.13, d - 0.06, w / 2 + 0.01, y), c], [B(0.08, 0.13, d - 0.06, -w / 2 - 0.01, y), c]]
const NORD = Math.PI, EST = Math.PI / 2, OVEST = -Math.PI / 2

function casetta(): P[] {
  const w = 1.36, d = 1.05, h = 0.68, f = d / 2
  return [fondamenta(w, d), [B(w, h, d), 'muro'], [B(w + 0.02, 0.12, d + 0.02), 'muro:.8'], ...tetto(d, w, 0.46, h, { ry: EST }), ...porta(-0.3, f), ...tenda(0.5, -0.3, 0.68, f), [B(0.035, 0.6, 0.035, -0.52, 0, f + 0.24), LEGNO], [B(0.035, 0.6, 0.035, -0.08, 0, f + 0.24), LEGNO],
    ...finestra(0.32, 0.4, f, 0.32, 0.26, { persiane: true, fiori: '#e8587a' }), ...finestra(w / 2, 0.4, 0, 0.28, 0.26, { ry: EST }), ...finestra(-w / 2, 0.4, 0, 0.28, 0.26, { ry: OVEST }), ...finestra(0, 0.4, -f, 0.28, 0.26, { ry: NORD }), ...camino(0.38, h + 0.12, -0.2, 0.46), ...siepe(0.46, 0.36, f + 0.2)]
}
function casaAlta(): P[] {
  const w = 1.16, d = 1.12, h = 1.18, f = d / 2, out: P[] = [fondamenta(w, d), [B(w, h, d), 'muro'], [B(w + 0.03, 0.05, d + 0.03, 0, 0.62), BIANCO], ...tetto(w, d, 0.52, h), ...porta(-0.27, f, '#3f6f8f'), ...finestra(0.25, 0.36, f, 0.3, 0.26, { persiane: true }), ...finestra(0, 0.92, f, 0.3, 0.34), [disco(0.12, 0, h + 0.2, f + 0.02), BIANCO], [disco(0.085, 0, h + 0.2, f + 0.03), 'vetro'],
    ...finestra(w / 2, 0.36, 0, 0.28, 0.26, { ry: EST }), ...finestra(w / 2, 0.92, 0, 0.28, 0.26, { ry: EST }), ...finestra(-w / 2, 0.92, 0, 0.28, 0.26, { ry: OVEST }), ...finestra(-w / 2, 0.36, 0, 0.28, 0.26, { ry: OVEST }), ...finestra(0, 0.92, -f, 0.28, 0.26, { ry: NORD }), ...camino(-0.3, h + 0.2, -0.28, 0.5)]
  out.push([B(0.86, 0.05, 0.27, 0, 0.66, f + 0.13), BIANCO], [B(0.86, 0.035, 0.035, 0, 0.88, f + 0.25), LEGNO]); for (let i = 0; i < 7; i++) out.push([B(0.026, 0.18, 0.026, -0.41 + i * 0.137, 0.71, f + 0.25), LEGNO]); for (const s of [-1, 1]) out.push([B(0.035, 0.035, 0.24, s * 0.41, 0.88, f + 0.13), LEGNO]); return out
}
function villa(): P[] {
  const w = 1.62, d = 0.95, h = 0.76, f = d / 2, ax = 0.4, ad = 0.44, aw = 0.74, af = f + ad
  return [fondamenta(w, d), fondamenta(aw, ad, ax, f + ad / 2), [B(w, h, d), 'muro'], [B(aw, h, ad, ax, 0, f + ad / 2), 'muro'], [B(w + 0.02, 0.12, d + 0.02), 'muro:.8'], ...tetto(d, w, 0.5, h, { ry: EST }), ...tetto(aw, ad + 0.36, 0.4, h, { x: ax, z: f + ad / 2 - 0.18 }),
    ...porta(-0.18, f, '#4b7a55'), ...tenda(0.42, -0.18, 0.7, f), ...finestra(-0.56, 0.42, f, 0.24, 0.28, { persiane: true }), ...finestra(ax, 0.42, af, 0.4, 0.32, { fiori: '#f28bb0' }), [disco(0.09, ax, h + 0.15, af + 0.02), BIANCO], [disco(0.06, ax, h + 0.15, af + 0.03), 'vetro'], ...finestra(w / 2, 0.42, -0.05, 0.28, 0.28, { ry: EST }), ...finestra(-w / 2, 0.42, 0, 0.28, 0.28, { ry: OVEST }), ...finestra(-0.4, 0.42, -f, 0.28, 0.28, { ry: NORD }), ...finestra(0.4, 0.42, -f, 0.28, 0.28, { ry: NORD }), ...camino(-0.52, h + 0.14, -0.18, 0.5), ...siepe(0.42, -0.58, f + 0.22)]
}
function palazzina(): P[] {
  const w = 1.42, d = 1.12, h = 1.72, f = d / 2, out: P[] = [fondamenta(w, d), [B(w, h, d), 'muro'], [B(w + 0.04, 0.5, d + 0.04), 'muro:.86'], [B(w + 0.08, 0.06, d + 0.08, 0, 0.58), BIANCO], ...terrazzo(w, d, h), ...porta(-0.48, f + 0.02, '#4a5a6a', 0.26, 0.46), [B(0.74, 0.4, 0.05, 0.2, 0.08, f + 0.02), BIANCO], [new THREE.PlaneGeometry(0.66, 0.32).translate(0.2, 0.28, f + 0.051), 'vetro'], [B(0.025, 0.34, 0.02, 0.2, 0.11, f + 0.05), BIANCO], ...tenda(0.86, 0.2, 0.56, f + 0.03, 7, 0.34)]
  for (const y of [0.94, 1.4]) { for (const x of [-0.45, 0, 0.45]) out.push(...finestra(x, y, f, 0.24, 0.27, { fiori: y > 1 && !x ? '#e8587a' : undefined }), ...finestra(x, y, -f, 0.24, 0.27, { ry: NORD })); for (const z of [-0.26, 0.26]) out.push(...finestra(w / 2, y, z, 0.24, 0.27, { ry: EST }), ...finestra(-w / 2, y, z, 0.24, 0.27, { ry: OVEST })) }
  out.push([B(0.4, 0.28, 0.4, -0.38, h, -0.24), 'muro:.92'], [B(0.48, 0.05, 0.48, -0.38, h + 0.28, -0.24), 'tetto'], [C(0.14, 0.24, 0.36, h + 0.1, -0.2), '#b98a5a', true], [C(0.17, 0.1, 0.36, h + 0.34, -0.2, 0.02), '#8f6a45', true]); return out
}
/** Un grattacielo: base con l'ingresso, corpo a piani e la parte alta più stretta. */
const torre = (piani: number, stile: 0 | 1 | 2) => (): P[] => {
  const w = 1.5, d = 1.3, p = 0.36, giu = Math.ceil(piani * (stile === 1 ? 1 : 0.62)), out: P[] = [fondamenta(w, d), [B(w, 0.56, d), 'muro:.8'], [B(w + 0.1, 0.07, d + 0.1, 0, 0.56), BIANCO], [B(0.62, 0.42, 0.05, 0, 0.04, d / 2), BIANCO], [new THREE.PlaneGeometry(0.54, 0.36).translate(0, 0.24, d / 2 + 0.03), 'vetro'], [B(0.025, 0.36, 0.02, 0, 0.06, d / 2 + 0.03), BIANCO], [B(0.8, 0.05, 0.26, 0, 0.49, d / 2 + 0.13), 'tetto'], ...[-0.55, 0.55].flatMap(x => finestra(x, 0.3, d / 2, 0.24, 0.24, { nuda: true }))]
  const corpo = (w: number, d: number, y: number, n: number) => {
    out.push([B(w, n * p, d, 0, y), 'muro'])
    for (const [L, z, ry] of [[w, d / 2, 0], [w, d / 2, NORD], [d, w / 2, EST], [d, w / 2, OVEST]]) {
      const muro: P[] = [], k = Math.max(2, Math.round(L / 0.34)), passo = (L - 0.16) / k
      if (stile === 1) for (let i = 0; i < k; i++) { const x = -L / 2 + 0.08 + passo * (i + 0.5); for (let j = 0; j < n; j++) muro.push([new THREE.PlaneGeometry(passo * 0.62, p * 0.8).translate(x, y + (j + 0.5) * p, z + 0.014), 'vetro']); if (i) muro.push([B(0.05, n * p, 0.05, x - passo / 2, y, z), 'muro:1.08']) }
      else for (let j = 0; j < n; j++) { const yy = y + (j + 0.52) * p; if (stile === 2) { for (let i = 0; i < k; i++) muro.push([new THREE.PlaneGeometry(passo, p * 0.5).translate(-L / 2 + 0.08 + passo * (i + 0.5), yy, z + 0.014), 'vetro']); muro.push([B(L + 0.05, 0.05, 0.05, 0, y + j * p - 0.01, z), BIANCO]); for (let i = 1; i < k; i++) muro.push([B(0.03, p * 0.5, 0.02, -L / 2 + 0.08 + passo * i, yy - p * 0.25, z + 0.01), 'muro:.9']) } else for (let i = 0; i < k; i++) { const x = -L / 2 + 0.08 + passo * (i + 0.5); muro.push([B(passo * 0.74, p * 0.7, 0.03, x, yy - p * 0.35, z), 'muro:1.1'], [new THREE.PlaneGeometry(passo * 0.56, p * 0.54).translate(x, yy, z + 0.022), 'vetro']) } }
      out.push(...piega(muro, ry, 0, 0, 0))
    }
    return y + n * p
  }
  let y = corpo(w, d, 0.63, giu); if (giu < piani) { out.push(...terrazzo(w, d, y, BIANCO)); y = corpo(w * 0.7, d * 0.7, y + 0.04, piani - giu); out.push(...terrazzo(w * 0.7, d * 0.7, y, 'tetto')) } else out.push(...terrazzo(w, d, y, 'tetto'))
  if (stile === 0) out.push([C(0.17, 0.3, 0.1, y + 0.12, 0), '#a9825c', true], [C(0.2, 0.14, 0.1, y + 0.42, 0, 0.02), '#7d5d40', true]); else if (stile === 1) out.push([B(0.5, 0.26, 0.4, -0.24, y + 0.04, -0.12), ZINCO], [B(0.32, 0.18, 0.32, 0.36, y + 0.04, 0.12), ZINCO]); else out.push([B(0.42, 0.24, 0.42, 0, y + 0.04), 'muro:.9'], [C(0.03, 1.1, 0, y + 0.28, 0, 0.012, 6), ZINCO, true], [palla(0.05, 0, y + 1.4, 0), '#e0402f', true])
  return out
}
const altaTorre = (piani: number, stile: number) => 0.67 + piani * 0.36 + [0.56, 0.32, 1.45][stile]
function capannone(): P[] {
  const w = 1.94, d = 1.3, h = 0.86, f = d / 2, out: P[] = [fondamenta(w, d), [B(w, h, d), 'muro'], [B(w + 0.02, 0.16, d + 0.02), 'muro:.8'], ...tetto(d, w, 0.36, h, { ry: EST, gronda: 0.09 }), [B(0.92, 0.7, 0.05, -0.25, 0.04, f), BIANCO], [B(0.4, 0.62, 0.07, -0.46, 0.05, f), 'tetto:.95'], [B(0.4, 0.62, 0.07, -0.04, 0.05, f), 'tetto:.95'], [B(1.06, 0.05, 0.1, -0.25, 0.74, f + 0.02), ZINCO]]
  for (const x of [-0.46, -0.04]) for (const s of [-1, 1]) out.push([new THREE.BoxGeometry(0.035, 0.68, 0.02).rotateZ(s * 0.52).translate(x, 0.36, f + 0.045), BIANCO])
  out.push(...finestra(0.62, 0.46, f, 0.36, 0.26), ...finestra(w / 2, 0.5, 0, 0.5, 0.26, { ry: EST }), ...finestra(-w / 2, 0.5, 0, 0.5, 0.26, { ry: OVEST }), [disco(0.13, 0, 0, 0).rotateY(EST).translate(w / 2 + 0.012, h + 0.13, 0), BIANCO], [B(0.2, 0.2, 0.2, 0.55, 0, f + 0.19), '#b98a5a'], [B(0.2, 0.2, 0.2, 0.78, 0, f + 0.17), '#a67748'], [B(0.18, 0.18, 0.18, 0.66, 0.2, f + 0.18), '#c79a68']); for (const x of [-0.5, 0.5]) out.push([B(0.34, 0.12, 0.34, x, h + 0.34), ZINCO]); return out
}
function scuola(): P[] {
  const w = 2.2, d = 1.1, h = 1.2, f = d / 2, out: P[] = [fondamenta(w, d), fondamenta(0.66, 0.3, 0, f + 0.15), [B(w, h, d), 'muro'], [B(w + 0.03, 0.14, d + 0.03), 'muro:.8'], [B(w + 0.04, 0.05, d + 0.04, 0, 0.63), BIANCO], ...tetto(d, w, 0.44, h, { ry: EST }), [B(0.66, h + 0.1, 0.3, 0, 0, f + 0.15), 'muro:1.04'], ...tetto(0.66, 0.62, 0.32, h + 0.1, { z: f - 0.01 }), ...porta(0, f + 0.3, '#5d86b8', 0.36, 0.5), [disco(0.15, 0, 1, f + 0.315), LEGNO], [disco(0.12, 0, 1, f + 0.325), '#ffffff'], [B(0.02, 0.09, 0.01, 0, 1, f + 0.33), '#24303f'], [B(0.07, 0.02, 0.01, 0.03, 0.99, f + 0.33), '#24303f']]
  for (const y of [0.36, 0.92]) for (const s of [-1, 1]) { for (const x of [0.52, 0.86]) out.push(...finestra(s * x, y, f, 0.22, 0.28), ...finestra(s * x, y, -f, 0.22, 0.28, { ry: NORD })); out.push(...finestra(s * (w / 2), y, 0, 0.3, 0.28, { ry: s * EST })) }
  const t = h + 0.42; out.push([B(0.34, 0.2, 0.34, 0, t, -0.05), 'muro'], ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => [B(0.05, 0.26, 0.05, a * 0.12, t + 0.2, b * 0.12 - 0.05), BIANCO] as P), [C(0.075, 0.12, 0, t + 0.26, -0.05, 0.03), '#e9b949', true], [new THREE.ConeGeometry(0.3, 0.26, 4).rotateY(Math.PI / 4).translate(0, t + 0.59, -0.05), 'tetto'])
  out.push([C(0.02, 1.2, -0.86, 0, f + 0.32, 0.014, 6), ZINCO, true], [B(0.3, 0.18, 0.015, -0.7, 0.98, f + 0.32), '#e0402f'], ...siepe(0.6, 0.72, f + 0.2)); return out
}
function museo(): P[] {
  const w = 2.5, d = 1.5, h = 1.1, f = d / 2, out: P[] = [fondamenta(w, d), fondamenta(1.7, 0.4, 0, f + 0.2), [B(w, h, d), 'muro'], [B(w + 0.06, 0.16, d + 0.06), 'muro:.84'], [B(w + 0.12, 0.1, d + 0.12, 0, h), BIANCO], [B(1.7, 0.1, 0.44, 0, 0, f + 0.22), PIETRA], [B(1.8, 0.05, 0.6, 0, 0, f + 0.3), PIETRA], [B(1.64, 0.12, 0.42, 0, 0.98, f + 0.2), BIANCO], ...tetto(1.56, 0.4, 0.34, 1.1, { z: f + 0.2, gronda: 0.06 }), [disco(0.12, 0, 1.23, f + 0.415), '#e9b949'],
    [B(0.44, 0.62, 0.05, 0, 0.1, f), BIANCO], [B(0.17, 0.54, 0.07, -0.1, 0.1, f), '#7a4a34'], [B(0.17, 0.54, 0.07, 0.1, 0.1, f), '#7a4a34'], [new THREE.CylinderGeometry(0.5, 0.5, 1.9, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.75, 1).translate(0, h + 0.1, -0.12), 'vetro', true]]
  for (const x of [-0.7, -0.35, 0.35, 0.7]) out.push([C(0.075, 0.78, x, 0.14, f + 0.32, 0.062), '#ffffff', true], [B(0.19, 0.05, 0.19, x, 0.1, f + 0.32), BIANCO], [B(0.19, 0.06, 0.19, x, 0.92, f + 0.32), BIANCO]); for (let i = 0; i < 6; i++) out.push([new THREE.TorusGeometry(0.505, 0.018, 5, 16, Math.PI).rotateY(EST).scale(1, 0.75, 1).translate(-0.94 + i * 0.376, h + 0.1, -0.12), BIANCO])
  for (const s of [-1, 1]) out.push([B(0.24, 0.62, 0.03, s * 1.05, 0.36, f + 0.03), s < 0 ? '#d9493a' : '#3f7fb0'], [B(0.3, 0.035, 0.06, s * 1.05, 0.98, f + 0.03), '#e9b949'], ...finestra(s * (w / 2), 0.62, -0.3, 0.3, 0.42, { ry: s * EST }), ...finestra(s * (w / 2), 0.62, 0.3, 0.3, 0.42, { ry: s * EST })); return out
}
function laboratorio(): P[] {
  const w = 1.75, d = 1.2, h = 0.86, f = d / 2, out: P[] = [fondamenta(w, d), [B(w, h, d), 'muro'], [B(w + 0.03, 0.13, d + 0.03), 'tetto:.95'], ...terrazzo(w, d, h, 'tetto'), [B(0.5, 0.56, 0.05, -0.32, 0.04, f), BIANCO], [new THREE.PlaneGeometry(0.42, 0.5).translate(-0.32, 0.31, f + 0.03), 'vetro'], [B(0.025, 0.5, 0.02, -0.32, 0.06, f + 0.03), BIANCO], [B(0.66, 0.05, 0.28, -0.32, 0.64, f + 0.14), 'tetto'], [B(0.6, 0.05, 0.24, -0.32, 0, f + 0.14), PIETRA], ...finestra(0.42, 0.44, f, 0.5, 0.3), ...finestra(w / 2, 0.46, 0, 0.44, 0.3, { ry: EST }), ...finestra(-w / 2, 0.46, 0, 0.44, 0.3, { ry: OVEST })]
  out.push([C(0.36, 0.14, 0.36, h + 0.04, -0.08), 'muro', true], [new THREE.SphereGeometry(0.34, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2).translate(0.36, h + 0.18, -0.08), ZINCO, true], [new THREE.BoxGeometry(0.12, 0.12, 0.42).rotateX(-0.6).translate(0.36, h + 0.42, 0.14), BIANCO], [C(0.022, 0.6, -0.5, h, -0.3, 0.014, 6), ZINCO, true], [new THREE.SphereGeometry(0.15, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(2.2).translate(-0.5, h + 0.6, -0.3), BIANCO, true]); return out
}
function emporio(): P[] {
  const w = 3, d = 1.6, h = 1.3, f = d / 2, out: P[] = [fondamenta(w, d), [B(w, h, d), 'muro'], [B(w + 0.04, 0.12, d + 0.04, 0, 0.62), 'tetto'], ...terrazzo(w, d, h, 'tetto'), [B(1.3, 0.62, 0.3, 0, 0, f + 0.12), 'muro:1.05'], [new THREE.PlaneGeometry(1.1, 0.46).translate(0, 0.28, f + 0.282), 'vetro'], [B(1.5, 0.06, 0.46, 0, 0.62, f + 0.2), 'tetto'], [B(1.24, 0.34, 0.1, 0, 0.86, f + 0.04), '#e0402f'], [B(1.02, 0.07, 0.02, 0, 1.03, f + 0.1), '#ffffff'], [B(0.7, 0.05, 0.02, 0, 0.94, f + 0.1), '#ffe27a']]
  for (const x of [-0.36, 0, 0.36]) out.push([B(0.03, 0.46, 0.02, x, 0.05, f + 0.285), BIANCO]); for (const s of [-1, 1]) out.push(...finestra(s * 1.08, 0.34, f, 0.5, 0.34), ...finestra(s * 1.08, 0.95, f, 0.5, 0.24), ...finestra(s * (w / 2), 0.9, 0, 0.7, 0.28, { ry: s * EST }), [B(0.4, 0.2, 0.3, s * 0.8, h + 0.04, -0.3), ZINCO]); return out
}
const cassone = (x: number, y: number, z: number, c: string, L = 1.5): P[] => { const out: P[] = [[B(L, 0.5, 0.56, x, y, z), c], [B(L + 0.03, 0.04, 0.59, x, y, z), '#5b656e'], [B(L + 0.03, 0.04, 0.59, x, y + 0.47, z), '#5b656e']]; for (let i = 0; i < 9; i++) out.push([B(0.05, 0.4, 0.62, x - L / 2 + 0.11 + (i * (L - 0.22)) / 8, y + 0.05, z), c === 'muro' ? 'muro:.9' : c]); for (const s of [-1, 1]) out.push([B(0.02, 0.36, 0.02, x + L / 2 + 0.012, y + 0.07, z + s * 0.05), ZINCO]); return out }
const pila = (): P[] => [fondamenta(1.62, 1.34), ...cassone(0, 0.06, -0.33, 'muro'), ...cassone(0, 0.06, 0.33, 'tetto'), ...cassone(0.03, 0.57, -0.33, '#d8dfe4')]
const fila = (): P[] => [fondamenta(1.62, 0.7), ...cassone(0, 0.06, 0, 'tetto'), ...cassone(-0.04, 0.57, 0, 'muro')]
function cella(): P[] { const w = 2.1, d = 1.3, h = 1.05, f = d / 2, out: P[] = [fondamenta(w, d), [B(w, h, d), 'muro'], [B(w + 0.03, 0.14, d + 0.03, 0, 0.8), '#4f9fcf'], ...terrazzo(w, d, h, BIANCO)]; for (const x of [-0.6, 0.1]) { out.push([B(0.56, 0.6, 0.05, x, 0.04, f), ZINCO]); for (let i = 0; i < 5; i++) out.push([B(0.5, 0.095, 0.07, x, 0.06 + i * 0.11, f), i % 2 ? '#dfe6ea' : '#eef2f4']) } out.push(...porta(0.72, f, '#4f7f9f', 0.24, 0.46)); for (const x of [-0.5, 0.3]) out.push([B(0.44, 0.24, 0.44, x, h + 0.04, -0.1), ZINCO], [C(0.17, 0.03, x, h + 0.28, -0.1), '#4a545f', true]); return out }
const colonna = (x: number, z: number, h: number, rotta = false): P[] => [[B(0.34, 0.1, 0.34, x, 0.1, z), 'muro:.92'], [C(0.13, h, x, 0.2, z, 0.115, 10), 'muro', true], ...(rotta ? [] : [[B(0.34, 0.09, 0.34, x, h + 0.2, z), 'muro:.95'] as P])]
const colonnato = (): P[] => [[B(1.9, 0.7, 0.9, 0, -0.6), 'muro:.84'], ...colonna(-0.7, 0.1, 1.15), ...colonna(-0.2, 0.1, 1.15), [B(0.94, 0.17, 0.32, -0.45, 1.44, 0.1), 'muro:.9'], ...colonna(0.3, 0.1, 0.72, true), ...colonna(0.75, 0.1, 0.36, true), [new THREE.CylinderGeometry(0.12, 0.12, 0.5, 10).rotateZ(EST).rotateY(0.5).translate(0.5, 0.22, 0.36), 'muro:.94', true]]
const portale = (): P[] => [[B(1.5, 0.66, 0.76, 0, -0.6), 'muro:.84'], ...[-1, 1].flatMap(s => [[B(0.36, 1.1, 0.42, s * 0.48, 0.06), 'muro'], [B(0.44, 0.1, 0.5, s * 0.48, 1.1), 'muro:.9'], [B(0.44, 0.12, 0.5, s * 0.48, 0.06), 'muro:.88']] as P[]), [B(1.5, 0.26, 0.46, 0, 1.2), 'muro:.96'], [B(1.1, 0.12, 0.36, 0, 1.46), 'muro:.9'], [B(0.2, 0.2, 0.03, 0, 1.23, 0.235), '#c9803f']]
const muretto = (): P[] => [[B(1.44, 0.64, 1.04, 0, -0.6), 'muro:.8'], [B(1.3, 0.34, 0.16, 0, 0, -0.42), 'muro'], [B(0.8, 0.34, 0.16, -0.25, 0.34, -0.42), 'muro'], [B(0.36, 0.3, 0.16, -0.47, 0.68, -0.42), 'muro'], [B(0.16, 0.34, 0.7, -0.57, 0, 0.01), 'muro:.96'], [B(0.16, 0.3, 0.32, -0.57, 0.34, -0.18), 'muro:.96'], [new THREE.BoxGeometry(0.24, 0.16, 0.2).rotateY(0.6).translate(0.2, 0.1, 0.1), 'muro:.9'], [new THREE.BoxGeometry(0.16, 0.12, 0.16).rotateY(1.1).translate(0.46, 0.09, 0.28), 'muro:.94']]

/** Il Centro Pokémon: tetto rosso, porta a vetri e la Ball sopra l'ingresso. */
function centro(): P[] {
  const padiglione = (w: number, h: number, d: number, k: number, y: number) => { const g = B(w, h, d, 0, y), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > y + h / 2) { p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) } return g }, f = 0.63
  const out: P[] = [fondamenta(1.8, 1.32), [B(1.72, 0.78, 1.26, 0, 0), '#fbf5ea'], [B(1.75, 0.12, 1.29), '#e2403a'], [B(1.75, 0.06, 1.29, 0, 0.62), '#f0a896'], [B(2.04, 0.07, 1.58, 0, 0.76), '#ffffff'], [padiglione(2, 0.42, 1.54, 0.6, 0.83), '#e2403a'], [B(1.1, 0.08, 0.84, 0, 1.24), '#f26a5c'],
    [B(0.8, 0.59, 0.2, 0, 0, f + 0.05), '#ffffff'], [B(0.94, 0.06, 0.4, 0, 0.6, f + 0.14), '#e2403a'], [new THREE.PlaneGeometry(0.56, 0.46).translate(0, 0.29, f + 0.157), 'vetro'], [B(0.03, 0.46, 0.02, 0, 0.06, f + 0.155), '#ffffff'], [B(0.8, 0.05, 0.3, 0, 0, f + 0.26), PIETRA], [B(0.62, 0.54, 0.37, 0, 0.83, 0.625), '#ffffff'], [B(0.72, 0.06, 0.43, 0, 1.37, 0.625), '#e2403a'],
    [disco(0.22, 0, 1.1, 0.815), '#3a3532'], [disco(0.186, 0, 1.1, 0.822, 0, Math.PI), '#e2403a'], [disco(0.186, 0, 1.1, 0.822, Math.PI, Math.PI), '#ffffff'], [B(0.38, 0.042, 0.01, 0, 1.079, 0.822), '#3a3532'], [disco(0.072, 0, 1.1, 0.834), '#3a3532'], [disco(0.043, 0, 1.1, 0.841), '#ffffff']]
  for (const s of [-1, 1]) out.push(...finestra(s * 0.63, 0.36, f, 0.26, 0.26, { nuda: true }), ...finestra(s * 0.86, 0.36, 0, 0.5, 0.26, { ry: s * EST, nuda: true }), ...siepe(0.34, s * 0.66, f + 0.2)); return out
}
/** La palestra: la cupola prende il colore del tipo di chi la guida. */
function palestra(): P[] {
  const w = 2.2, d = 1.5, f = d / 2, out: P[] = [fondamenta(2.4, 1.7), [B(2.4, 0.1, 1.7), '#cfcac2'], [B(w, 0.92, d, 0, 0.06), '#f1e9da'], [B(w + 0.03, 0.12, d + 0.03, 0, 0.1), 'tetto:.8'], [B(w + 0.14, 0.12, d + 0.14, 0, 0.96), 'tetto:.9'], [new THREE.CylinderGeometry(0.74, 0.74, w - 0.04, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.62, 1).translate(0, 1.08, 0), 'tetto', true]]
  for (const x of [-0.72, 0, 0.72]) out.push([new THREE.TorusGeometry(0.75, 0.03, 5, 20, Math.PI).rotateY(EST).scale(1, 0.62, 1).translate(x, 1.08, 0), BIANCO]); for (const s of [-1, 1]) { for (const x of [0.46, 0.98]) out.push([C(0.075, 0.78, s * x, 0.16, f + 0.02, 0.066), '#ffffff', true], [B(0.2, 0.06, 0.2, s * x, 0.1, f + 0.02), 'tetto:.9'], [B(0.2, 0.05, 0.2, s * x, 0.91, f + 0.02), BIANCO]); out.push(...finestra(s * 0.72, 0.54, f, 0.24, 0.4, { nuda: true }), ...finestra(s * (w / 2), 0.54, 0, 0.6, 0.32, { ry: s * EST })) }
  out.push([B(0.56, 0.62, 0.05, 0, 0.1, f), BIANCO], [B(0.23, 0.54, 0.07, -0.125, 0.1, f), '#5a3d34'], [B(0.23, 0.54, 0.07, 0.125, 0.1, f), '#5a3d34'], [B(0.8, 0.06, 0.3, 0, 0, f + 0.26), PIETRA], [B(0.76, 0.5, 0.12, 0, 0.98, f + 0.05), '#e9b949'], [disco(0.19, 0, 1.23, f + 0.12), '#fff4d2'], [new THREE.CircleGeometry(0.13, 4).translate(0, 1.23, f + 0.13), 'tetto']); return out
}

const M = (f: () => P[], w: number, d: number, h: number, porta = 0): Modello => ({ geo: () => monta(f()), w, d, h, porta })
export const MODELLI: Record<string, Modello> = {
  casetta: M(casetta, 1.62, 1.35, 1.3, -0.3), alta: M(casaAlta, 1.42, 1.4, 1.9, -0.27), villa: M(villa, 1.88, 1.95, 1.4, -0.18), palazzina: M(palazzina, 1.54, 1.3, 2.1, -0.48), capannone: M(capannone, 2.12, 1.5, 1.35, -0.25),
  scuola: M(scuola, 2.46, 1.9, 2.35), museo: M(museo, 2.66, 2.5, 1.7), laboratorio: M(laboratorio, 1.85, 1.4, 1.5, -0.32), emporio: M(emporio, 3.1, 2.1, 1.5), pila: M(pila, 1.7, 1.42, 1.1), fila: M(fila, 1.7, 0.78, 1.1), cella: M(cella, 2.2, 1.4, 1.4, 0.72),
  colonnato: M(colonnato, 1.9, 0.95, 1.65), portale: M(portale, 1.5, 0.8, 1.6), muretto: M(muretto, 1.45, 1.05, 1), centro: M(centro, 2.04, 1.62, 1.35), palestra: M(palestra, 2.44, 1.76, 1.6),
  ...Object.fromEntries(([[4, 0], [7, 0], [10, 0], [5, 1], [9, 1], [6, 2], [11, 2], [14, 2]] as [number, 0 | 1 | 2][]).map(([n, s]) => [`torre${n}${'abc'[s]}`, M(torre(n, s), 1.6, 1.45, altaTorre(n, s))])),
}
