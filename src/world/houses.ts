// The models of the buildings: houses, shops, skyscrapers, warehouses, ruins. Built piece by piece, so every window has its own frame.
// The front always faces south (+z), the ground is at height zero and every building brings its own foundations, for the slopes.
import * as THREE from 'three'

/** Every pane has a number of its own, from 3 up: it decides which windows light up in the evening. */
/** A colour, or the part to tint: 'wall', 'roof' (with ':0.9' to lighten or darken) or 'glass'. */
type P = [THREE.BufferGeometry, string, /** curved surface */ boolean?]
export interface Model { geo: () => THREE.BufferGeometry; /** footprint on the ground, eaves included */ w: number; d: number; h: number; /** where the door is */ door?: number }
const PARTS = ['', 'wall', 'roof', 'glass']
export function assemble(parts: P[]): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = [], c: number[] = [], q: number[] = [], k = new THREE.Color(); let panes = 0
  for (const [g0, col, roundOne] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0, [name, light] = col.split(':'), i = Math.max(0, PARTS.indexOf(name)); const id = i === 3 ? 3 + (++panes % 97) / 100 : i; if (!roundOne) g.computeVertexNormals(); if (i) k.setScalar(+(light ?? 1)); else k.set(col)
    p.push(...(g.attributes.position.array as Float32Array)); n.push(...(g.attributes.normal.array as Float32Array)); for (let v = 0; v < g.attributes.position.count; v++) { c.push(k.r, k.g, k.b); q.push(id) }
  }
  const g = new THREE.BufferGeometry(); for (const [name, v, t] of [['position', p, 3], ['normal', n, 3], ['color', c, 3], ['part', q, 1]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(v, t)); return g
}
const TIMBER = '#8a5a3c', STONE = '#b9b0a4', WHITE = '#fbf7ee', ZINC = '#9aa5ae', GREEN = '#6aa858'
const B = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z)
const C = (r: number, h: number, x = 0, y = 0, z = 0, r2 = r, n = 12) => new THREE.CylinderGeometry(r2, r, h, n).translate(x, y + h / 2, z)
const sphere = (r: number, x: number, y: number, z: number) => new THREE.IcosahedronGeometry(r, 1).translate(x, y, z)
const disc = (r: number, x: number, y: number, z: number, from = 0, a = Math.PI * 2) => new THREE.CircleGeometry(r, 20, from, a).translate(x, y, z)
const fold = (parts: P[], ry: number, x: number, y: number, z: number): P[] => parts.map(([g, c, t]) => [g.rotateY(ry).translate(x, y, z), c, t])
const foundation = (w: number, d: number, x = 0, z = 0): P => [B(w + 0.07, 0.66, d + 0.07, x, -0.6, z), STONE]

/** A real window: frame, pane, crossbar and sill; flowers or shutters on request. */
function window(x: number, y: number, z: number, w = 0.24, h = 0.26, o: { ry?: number; flowers?: string; shutters?: boolean; bareOne?: boolean } = {}): P[] {
  const out: P[] = [[B(w + 0.07, h + 0.07, 0.05, 0, -h / 2 - 0.035), WHITE], [new THREE.PlaneGeometry(w, h).translate(0, 0, 0.031), 'glass']]
  if (!o.bareOne) out.push([B(0.02, h, 0.02, 0, -h / 2, 0.028), WHITE], [B(w, 0.02, 0.02, 0, -0.01, 0.028), WHITE], [B(w + 0.13, 0.03, 0.1, 0, -h / 2 - 0.06, 0.03), WHITE])
  if (o.shutters) for (const s of [-1, 1]) out.push([B(0.09, h + 0.05, 0.03, s * (w / 2 + 0.085), -h / 2 - 0.025, 0.02), 'roof:.9'])
  if (o.flowers) { out.push([B(w + 0.08, 0.07, 0.1, 0, -h / 2 - 0.1, 0.09), TIMBER]); for (let i = -1; i <= 1; i++) out.push([sphere(0.05, i * w * 0.36, -h / 2 - 0.015, 0.095), i ? o.flowers : '#ffe27a', true]) }
  return fold(out, o.ry ?? 0, x, y, z)
}
/** A door with frame, porthole, handle and step. */
const door = (x: number, z: number, color = '#a8533a', w = 0.27, h = 0.5): P[] => [[B(w + 0.09, h + 0.05, 0.05, x, 0.04, z), WHITE], [B(w, h, 0.07, x, 0.04, z), color], [new THREE.PlaneGeometry(w * 0.5, h * 0.26).translate(x, h * 0.78, z + 0.041), 'glass'], [sphere(0.022, x + w * 0.34, h * 0.48, z + 0.045), '#f0c24a', true], [B(w + 0.2, 0.06, 0.2, x, 0, z + 0.12), STONE]]
/** A gabled roof with its thickness and eaves. The ridge runs along z; with ry = 90° along x. */
function roof(light: number, long: number, tall: number, y: number, o: { ry?: number; x?: number; z?: number; eaves?: number; sp?: number; wall?: boolean } = {}): P[] {
  const g = o.eaves ?? 0.13, sp = o.sp ?? 0.07, s = tall / (light / 2), H = light / 2 + g
  const wing = (sp: number, L: number, dz = 0, down = 0) => { const f = new THREE.Shape(); f.moveTo(-H, -g * s - down); f.lineTo(0, tall - down); f.lineTo(H, -g * s - down); f.lineTo(H, -g * s + sp); f.lineTo(0, tall + sp * 1.15); f.lineTo(-H, -g * s + sp); return new THREE.ExtrudeGeometry(f, { depth: L, bevelEnabled: false }).translate(0, 0, dz - L / 2) }
  const out: P[] = [[wing(sp, long + g * 2), 'roof'], [B(0.09, 0.05, long + g * 2 + 0.02, 0, tall + sp - 0.01), 'roof:.82']]
  for (const k of [-1, 1]) out.push([wing(sp + 0.012, 0.045, k * (long / 2 + g + 0.012), 0.03), WHITE])
  if (o.wall !== false) { const t = new THREE.Shape(); t.moveTo(-light / 2, 0); t.lineTo(light / 2, 0); t.lineTo(0, tall); out.push([new THREE.ExtrudeGeometry(t, { depth: long, bevelEnabled: false }).translate(0, 0, -long / 2), 'wall']) }
  return fold(out, o.ry ?? 0, o.x ?? 0, y, o.z ?? 0)
}
const chimney = (x: number, y: number, z: number, h: number): P[] => [[B(0.17, h, 0.17, x, y, z), '#b9705a'], [B(0.23, 0.05, 0.23, x, y + h, z), STONE], [C(0.05, 0.08, x, y + h + 0.05, z, 0.05, 8), '#8f4f3e', true]]
const hedge = (w: number, x: number, z: number): P[] => [[B(w, 0.15, 0.13, x, 0, z), GREEN], ...[-0.3, 0.1, 0.36].map((k, i) => [sphere(0.05, x + k * w, 0.15, z + 0.03), ['#f4a3bd', '#ffffff', '#ffd76a'][i], true] as P)]
/** A slanted awning, striped or plain. */
function awning(w: number, x: number, y: number, z: number, rowsOf = 0, sticksOut = 0.3): P[] { const n = rowsOf || 1, out: P[] = []; for (let i = 0; i < n; i++) out.push([new THREE.BoxGeometry(w / n, 0.035, sticksOut).translate(0, 0, sticksOut / 2).rotateX(0.42).translate(x - w / 2 + (w / n) * (i + 0.5), y, z), i % 2 ? WHITE : 'roof']); return out }
/** A flat roof with its parapet. */
const terrace = (w: number, d: number, y: number, c = 'roof'): P[] => [[B(w, 0.04, d, 0, y), '#c4beb4'], [B(w + 0.1, 0.13, 0.08, 0, y, d / 2 + 0.01), c], [B(w + 0.1, 0.13, 0.08, 0, y, -d / 2 - 0.01), c], [B(0.08, 0.13, d - 0.06, w / 2 + 0.01, y), c], [B(0.08, 0.13, d - 0.06, -w / 2 - 0.01, y), c]]
const NORTH = Math.PI, EAST = Math.PI / 2, WEST = -Math.PI / 2

function cottage(): P[] {
  const w = 1.36, d = 1.05, h = 0.68, f = d / 2
  return [foundation(w, d), [B(w, h, d), 'wall'], [B(w + 0.02, 0.12, d + 0.02), 'wall:.8'], ...roof(d, w, 0.46, h, { ry: EAST }), ...door(-0.3, f), ...awning(0.5, -0.3, 0.68, f), [B(0.035, 0.6, 0.035, -0.52, 0, f + 0.24), TIMBER], [B(0.035, 0.6, 0.035, -0.08, 0, f + 0.24), TIMBER],
    ...window(0.32, 0.4, f, 0.32, 0.26, { shutters: true, flowers: '#e8587a' }), ...window(w / 2, 0.4, 0, 0.28, 0.26, { ry: EAST }), ...window(-w / 2, 0.4, 0, 0.28, 0.26, { ry: WEST }), ...window(0, 0.4, -f, 0.28, 0.26, { ry: NORTH }), ...chimney(0.38, h + 0.12, -0.2, 0.46), ...hedge(0.46, 0.36, f + 0.2)]
}
function tallHouse(): P[] {
  const w = 1.16, d = 1.12, h = 1.18, f = d / 2, out: P[] = [foundation(w, d), [B(w, h, d), 'wall'], [B(w + 0.03, 0.05, d + 0.03, 0, 0.62), WHITE], ...roof(w, d, 0.52, h), ...door(-0.27, f, '#3f6f8f'), ...window(0.25, 0.36, f, 0.3, 0.26, { shutters: true }), ...window(0, 0.92, f, 0.3, 0.34), [disc(0.12, 0, h + 0.2, f + 0.02), WHITE], [disc(0.085, 0, h + 0.2, f + 0.03), 'glass'],
    ...window(w / 2, 0.36, 0, 0.28, 0.26, { ry: EAST }), ...window(w / 2, 0.92, 0, 0.28, 0.26, { ry: EAST }), ...window(-w / 2, 0.92, 0, 0.28, 0.26, { ry: WEST }), ...window(-w / 2, 0.36, 0, 0.28, 0.26, { ry: WEST }), ...window(0, 0.92, -f, 0.28, 0.26, { ry: NORTH }), ...chimney(-0.3, h + 0.2, -0.28, 0.5)]
  out.push([B(0.86, 0.05, 0.27, 0, 0.66, f + 0.13), WHITE], [B(0.86, 0.035, 0.035, 0, 0.88, f + 0.25), TIMBER]); for (let i = 0; i < 7; i++) out.push([B(0.026, 0.18, 0.026, -0.41 + i * 0.137, 0.71, f + 0.25), TIMBER]); for (const s of [-1, 1]) out.push([B(0.035, 0.035, 0.24, s * 0.41, 0.88, f + 0.13), TIMBER]); return out
}
function mansion(): P[] {
  const w = 1.62, d = 0.95, h = 0.76, f = d / 2, ax = 0.4, ad = 0.44, aw = 0.74, af = f + ad
  return [foundation(w, d), foundation(aw, ad, ax, f + ad / 2), [B(w, h, d), 'wall'], [B(aw, h, ad, ax, 0, f + ad / 2), 'wall'], [B(w + 0.02, 0.12, d + 0.02), 'wall:.8'], ...roof(d, w, 0.5, h, { ry: EAST }), ...roof(aw, ad + 0.36, 0.4, h, { x: ax, z: f + ad / 2 - 0.18 }),
    ...door(-0.18, f, '#4b7a55'), ...awning(0.42, -0.18, 0.7, f), ...window(-0.56, 0.42, f, 0.24, 0.28, { shutters: true }), ...window(ax, 0.42, af, 0.4, 0.32, { flowers: '#f28bb0' }), [disc(0.09, ax, h + 0.15, af + 0.02), WHITE], [disc(0.06, ax, h + 0.15, af + 0.03), 'glass'], ...window(w / 2, 0.42, -0.05, 0.28, 0.28, { ry: EAST }), ...window(-w / 2, 0.42, 0, 0.28, 0.28, { ry: WEST }), ...window(-0.4, 0.42, -f, 0.28, 0.28, { ry: NORTH }), ...window(0.4, 0.42, -f, 0.28, 0.28, { ry: NORTH }), ...chimney(-0.52, h + 0.14, -0.18, 0.5), ...hedge(0.42, -0.58, f + 0.22)]
}
function apartments(): P[] {
  const w = 1.42, d = 1.12, h = 1.72, f = d / 2, out: P[] = [foundation(w, d), [B(w, h, d), 'wall'], [B(w + 0.04, 0.5, d + 0.04), 'wall:.86'], [B(w + 0.08, 0.06, d + 0.08, 0, 0.58), WHITE], ...terrace(w, d, h), ...door(-0.48, f + 0.02, '#4a5a6a', 0.26, 0.46), [B(0.74, 0.4, 0.05, 0.2, 0.08, f + 0.02), WHITE], [new THREE.PlaneGeometry(0.66, 0.32).translate(0.2, 0.28, f + 0.051), 'glass'], [B(0.025, 0.34, 0.02, 0.2, 0.11, f + 0.05), WHITE], ...awning(0.86, 0.2, 0.56, f + 0.03, 7, 0.34)]
  for (const y of [0.94, 1.4]) { for (const x of [-0.45, 0, 0.45]) out.push(...window(x, y, f, 0.24, 0.27, { flowers: y > 1 && !x ? '#e8587a' : undefined }), ...window(x, y, -f, 0.24, 0.27, { ry: NORTH })); for (const z of [-0.26, 0.26]) out.push(...window(w / 2, y, z, 0.24, 0.27, { ry: EAST }), ...window(-w / 2, y, z, 0.24, 0.27, { ry: WEST })) }
  out.push([B(0.4, 0.28, 0.4, -0.38, h, -0.24), 'wall:.92'], [B(0.48, 0.05, 0.48, -0.38, h + 0.28, -0.24), 'roof'], [C(0.14, 0.24, 0.36, h + 0.1, -0.2), '#b98a5a', true], [C(0.17, 0.1, 0.36, h + 0.34, -0.2, 0.02), '#8f6a45', true]); return out
}
/** A skyscraper: base with the entrance, body made of floors and a narrower top. */
const tower = (floors: number, style: 0 | 1 | 2) => (): P[] => {
  const w = 1.5, d = 1.3, p = 0.36, down = Math.ceil(floors * (style === 1 ? 1 : 0.62)), out: P[] = [foundation(w, d), [B(w, 0.56, d), 'wall:.8'], [B(w + 0.1, 0.07, d + 0.1, 0, 0.56), WHITE], [B(0.62, 0.42, 0.05, 0, 0.04, d / 2), WHITE], [new THREE.PlaneGeometry(0.54, 0.36).translate(0, 0.24, d / 2 + 0.03), 'glass'], [B(0.025, 0.36, 0.02, 0, 0.06, d / 2 + 0.03), WHITE], [B(0.8, 0.05, 0.26, 0, 0.49, d / 2 + 0.13), 'roof'], ...[-0.55, 0.55].flatMap(x => window(x, 0.3, d / 2, 0.24, 0.24, { bareOne: true }))]
  const body = (w: number, d: number, y: number, n: number) => {
    out.push([B(w, n * p, d, 0, y), 'wall'])
    for (const [L, z, ry] of [[w, d / 2, 0], [w, d / 2, NORTH], [d, w / 2, EAST], [d, w / 2, WEST]]) {
      const wall: P[] = [], k = Math.max(2, Math.round(L / 0.34)), step = (L - 0.16) / k
      if (style === 1) for (let i = 0; i < k; i++) { const x = -L / 2 + 0.08 + step * (i + 0.5); for (let j = 0; j < n; j++) wall.push([new THREE.PlaneGeometry(step * 0.62, p * 0.8).translate(x, y + (j + 0.5) * p, z + 0.014), 'glass']); if (i) wall.push([B(0.05, n * p, 0.05, x - step / 2, y, z), 'wall:1.08']) }
      else for (let j = 0; j < n; j++) { const yy = y + (j + 0.52) * p; if (style === 2) { for (let i = 0; i < k; i++) wall.push([new THREE.PlaneGeometry(step, p * 0.5).translate(-L / 2 + 0.08 + step * (i + 0.5), yy, z + 0.014), 'glass']); wall.push([B(L + 0.05, 0.05, 0.05, 0, y + j * p - 0.01, z), WHITE]); for (let i = 1; i < k; i++) wall.push([B(0.03, p * 0.5, 0.02, -L / 2 + 0.08 + step * i, yy - p * 0.25, z + 0.01), 'wall:.9']) } else for (let i = 0; i < k; i++) { const x = -L / 2 + 0.08 + step * (i + 0.5); wall.push([B(step * 0.74, p * 0.7, 0.03, x, yy - p * 0.35, z), 'wall:1.1'], [new THREE.PlaneGeometry(step * 0.56, p * 0.54).translate(x, yy, z + 0.022), 'glass']) } }
      out.push(...fold(wall, ry, 0, 0, 0))
    }
    return y + n * p
  }
  let y = body(w, d, 0.63, down); if (down < floors) { out.push(...terrace(w, d, y, WHITE)); y = body(w * 0.7, d * 0.7, y + 0.04, floors - down); out.push(...terrace(w * 0.7, d * 0.7, y, 'roof')) } else out.push(...terrace(w, d, y, 'roof'))
  if (style === 0) out.push([C(0.17, 0.3, 0.1, y + 0.12, 0), '#a9825c', true], [C(0.2, 0.14, 0.1, y + 0.42, 0, 0.02), '#7d5d40', true]); else if (style === 1) out.push([B(0.5, 0.26, 0.4, -0.24, y + 0.04, -0.12), ZINC], [B(0.32, 0.18, 0.32, 0.36, y + 0.04, 0.12), ZINC]); else out.push([B(0.42, 0.24, 0.42, 0, y + 0.04), 'wall:.9'], [C(0.03, 1.1, 0, y + 0.28, 0, 0.012, 6), ZINC, true], [sphere(0.05, 0, y + 1.4, 0), '#e0402f', true])
  return out
}
const highTower = (floors: number, style: number) => 0.67 + floors * 0.36 + [0.56, 0.32, 1.45][style]
function warehouse(): P[] {
  const w = 1.94, d = 1.3, h = 0.86, f = d / 2, out: P[] = [foundation(w, d), [B(w, h, d), 'wall'], [B(w + 0.02, 0.16, d + 0.02), 'wall:.8'], ...roof(d, w, 0.36, h, { ry: EAST, eaves: 0.09 }), [B(0.92, 0.7, 0.05, -0.25, 0.04, f), WHITE], [B(0.4, 0.62, 0.07, -0.46, 0.05, f), 'roof:.95'], [B(0.4, 0.62, 0.07, -0.04, 0.05, f), 'roof:.95'], [B(1.06, 0.05, 0.1, -0.25, 0.74, f + 0.02), ZINC]]
  for (const x of [-0.46, -0.04]) for (const s of [-1, 1]) out.push([new THREE.BoxGeometry(0.035, 0.68, 0.02).rotateZ(s * 0.52).translate(x, 0.36, f + 0.045), WHITE])
  out.push(...window(0.62, 0.46, f, 0.36, 0.26), ...window(w / 2, 0.5, 0, 0.5, 0.26, { ry: EAST }), ...window(-w / 2, 0.5, 0, 0.5, 0.26, { ry: WEST }), [disc(0.13, 0, 0, 0).rotateY(EAST).translate(w / 2 + 0.012, h + 0.13, 0), WHITE], [B(0.2, 0.2, 0.2, 0.55, 0, f + 0.19), '#b98a5a'], [B(0.2, 0.2, 0.2, 0.78, 0, f + 0.17), '#a67748'], [B(0.18, 0.18, 0.18, 0.66, 0.2, f + 0.18), '#c79a68']); for (const x of [-0.5, 0.5]) out.push([B(0.34, 0.12, 0.34, x, h + 0.34), ZINC]); return out
}
function school(): P[] {
  const w = 2.2, d = 1.1, h = 1.2, f = d / 2, out: P[] = [foundation(w, d), foundation(0.66, 0.3, 0, f + 0.15), [B(w, h, d), 'wall'], [B(w + 0.03, 0.14, d + 0.03), 'wall:.8'], [B(w + 0.04, 0.05, d + 0.04, 0, 0.63), WHITE], ...roof(d, w, 0.44, h, { ry: EAST }), [B(0.66, h + 0.1, 0.3, 0, 0, f + 0.15), 'wall:1.04'], ...roof(0.66, 0.62, 0.32, h + 0.1, { z: f - 0.01 }), ...door(0, f + 0.3, '#5d86b8', 0.36, 0.5), [disc(0.15, 0, 1, f + 0.315), TIMBER], [disc(0.12, 0, 1, f + 0.325), '#ffffff'], [B(0.02, 0.09, 0.01, 0, 1, f + 0.33), '#24303f'], [B(0.07, 0.02, 0.01, 0.03, 0.99, f + 0.33), '#24303f']]
  for (const y of [0.36, 0.92]) for (const s of [-1, 1]) { for (const x of [0.52, 0.86]) out.push(...window(s * x, y, f, 0.22, 0.28), ...window(s * x, y, -f, 0.22, 0.28, { ry: NORTH })); out.push(...window(s * (w / 2), y, 0, 0.3, 0.28, { ry: s * EAST })) }
  const t = h + 0.42; out.push([B(0.34, 0.2, 0.34, 0, t, -0.05), 'wall'], ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => [B(0.05, 0.26, 0.05, a * 0.12, t + 0.2, b * 0.12 - 0.05), WHITE] as P), [C(0.075, 0.12, 0, t + 0.26, -0.05, 0.03), '#e9b949', true], [new THREE.ConeGeometry(0.3, 0.26, 4).rotateY(Math.PI / 4).translate(0, t + 0.59, -0.05), 'roof'])
  out.push([C(0.02, 1.2, -0.86, 0, f + 0.32, 0.014, 6), ZINC, true], [B(0.3, 0.18, 0.015, -0.7, 0.98, f + 0.32), '#e0402f'], ...hedge(0.6, 0.72, f + 0.2)); return out
}
function museum(): P[] {
  const w = 2.5, d = 1.5, h = 1.1, f = d / 2, out: P[] = [foundation(w, d), foundation(1.7, 0.4, 0, f + 0.2), [B(w, h, d), 'wall'], [B(w + 0.06, 0.16, d + 0.06), 'wall:.84'], [B(w + 0.12, 0.1, d + 0.12, 0, h), WHITE], [B(1.7, 0.1, 0.44, 0, 0, f + 0.22), STONE], [B(1.8, 0.05, 0.6, 0, 0, f + 0.3), STONE], [B(1.64, 0.12, 0.42, 0, 0.98, f + 0.2), WHITE], ...roof(1.56, 0.4, 0.34, 1.1, { z: f + 0.2, eaves: 0.06 }), [disc(0.12, 0, 1.23, f + 0.415), '#e9b949'],
    [B(0.44, 0.62, 0.05, 0, 0.1, f), WHITE], [B(0.17, 0.54, 0.07, -0.1, 0.1, f), '#7a4a34'], [B(0.17, 0.54, 0.07, 0.1, 0.1, f), '#7a4a34'], [new THREE.CylinderGeometry(0.5, 0.5, 1.9, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.75, 1).translate(0, h + 0.1, -0.12), 'glass', true]]
  for (const x of [-0.7, -0.35, 0.35, 0.7]) out.push([C(0.075, 0.78, x, 0.14, f + 0.32, 0.062), '#ffffff', true], [B(0.19, 0.05, 0.19, x, 0.1, f + 0.32), WHITE], [B(0.19, 0.06, 0.19, x, 0.92, f + 0.32), WHITE]); for (let i = 0; i < 6; i++) out.push([new THREE.TorusGeometry(0.505, 0.018, 5, 16, Math.PI).rotateY(EAST).scale(1, 0.75, 1).translate(-0.94 + i * 0.376, h + 0.1, -0.12), WHITE])
  for (const s of [-1, 1]) out.push([B(0.24, 0.62, 0.03, s * 1.05, 0.36, f + 0.03), s < 0 ? '#d9493a' : '#3f7fb0'], [B(0.3, 0.035, 0.06, s * 1.05, 0.98, f + 0.03), '#e9b949'], ...window(s * (w / 2), 0.62, -0.3, 0.3, 0.42, { ry: s * EAST }), ...window(s * (w / 2), 0.62, 0.3, 0.3, 0.42, { ry: s * EAST })); return out
}
function lab(): P[] {
  const w = 1.75, d = 1.2, h = 0.86, f = d / 2, out: P[] = [foundation(w, d), [B(w, h, d), 'wall'], [B(w + 0.03, 0.13, d + 0.03), 'roof:.95'], ...terrace(w, d, h, 'roof'), [B(0.5, 0.56, 0.05, -0.32, 0.04, f), WHITE], [new THREE.PlaneGeometry(0.42, 0.5).translate(-0.32, 0.31, f + 0.03), 'glass'], [B(0.025, 0.5, 0.02, -0.32, 0.06, f + 0.03), WHITE], [B(0.66, 0.05, 0.28, -0.32, 0.64, f + 0.14), 'roof'], [B(0.6, 0.05, 0.24, -0.32, 0, f + 0.14), STONE], ...window(0.42, 0.44, f, 0.5, 0.3), ...window(w / 2, 0.46, 0, 0.44, 0.3, { ry: EAST }), ...window(-w / 2, 0.46, 0, 0.44, 0.3, { ry: WEST })]
  out.push([C(0.36, 0.14, 0.36, h + 0.04, -0.08), 'wall', true], [new THREE.SphereGeometry(0.34, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2).translate(0.36, h + 0.18, -0.08), ZINC, true], [new THREE.BoxGeometry(0.12, 0.12, 0.42).rotateX(-0.6).translate(0.36, h + 0.42, 0.14), WHITE], [C(0.022, 0.6, -0.5, h, -0.3, 0.014, 6), ZINC, true], [new THREE.SphereGeometry(0.15, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(2.2).translate(-0.5, h + 0.6, -0.3), WHITE, true]); return out
}
function mart(): P[] {
  const w = 3, d = 1.6, h = 1.3, f = d / 2, out: P[] = [foundation(w, d), [B(w, h, d), 'wall'], [B(w + 0.04, 0.12, d + 0.04, 0, 0.62), 'roof'], ...terrace(w, d, h, 'roof'), [B(1.3, 0.62, 0.3, 0, 0, f + 0.12), 'wall:1.05'], [new THREE.PlaneGeometry(1.1, 0.46).translate(0, 0.28, f + 0.282), 'glass'], [B(1.5, 0.06, 0.46, 0, 0.62, f + 0.2), 'roof'], [B(1.24, 0.34, 0.1, 0, 0.86, f + 0.04), '#e0402f'], [B(1.02, 0.07, 0.02, 0, 1.03, f + 0.1), '#ffffff'], [B(0.7, 0.05, 0.02, 0, 0.94, f + 0.1), '#ffe27a']]
  for (const x of [-0.36, 0, 0.36]) out.push([B(0.03, 0.46, 0.02, x, 0.05, f + 0.285), WHITE]); for (const s of [-1, 1]) out.push(...window(s * 1.08, 0.34, f, 0.5, 0.34), ...window(s * 1.08, 0.95, f, 0.5, 0.24), ...window(s * (w / 2), 0.9, 0, 0.7, 0.28, { ry: s * EAST }), [B(0.4, 0.2, 0.3, s * 0.8, h + 0.04, -0.3), ZINC]); return out
}
const crate = (x: number, y: number, z: number, c: string, L = 1.5): P[] => { const out: P[] = [[B(L, 0.5, 0.56, x, y, z), c], [B(L + 0.03, 0.04, 0.59, x, y, z), '#5b656e'], [B(L + 0.03, 0.04, 0.59, x, y + 0.47, z), '#5b656e']]; for (let i = 0; i < 9; i++) out.push([B(0.05, 0.4, 0.62, x - L / 2 + 0.11 + (i * (L - 0.22)) / 8, y + 0.05, z), c === 'wall' ? 'wall:.9' : c]); for (const s of [-1, 1]) out.push([B(0.02, 0.36, 0.02, x + L / 2 + 0.012, y + 0.07, z + s * 0.05), ZINC]); return out }
const stack = (): P[] => [foundation(1.62, 1.34), ...crate(0, 0.06, -0.33, 'wall'), ...crate(0, 0.06, 0.33, 'roof'), ...crate(0.03, 0.57, -0.33, '#d8dfe4')]
const row = (): P[] => [foundation(1.62, 0.7), ...crate(0, 0.06, 0, 'roof'), ...crate(-0.04, 0.57, 0, 'wall')]
function cell(): P[] { const w = 2.1, d = 1.3, h = 1.05, f = d / 2, out: P[] = [foundation(w, d), [B(w, h, d), 'wall'], [B(w + 0.03, 0.14, d + 0.03, 0, 0.8), '#4f9fcf'], ...terrace(w, d, h, WHITE)]; for (const x of [-0.6, 0.1]) { out.push([B(0.56, 0.6, 0.05, x, 0.04, f), ZINC]); for (let i = 0; i < 5; i++) out.push([B(0.5, 0.095, 0.07, x, 0.06 + i * 0.11, f), i % 2 ? '#dfe6ea' : '#eef2f4']) } out.push(...door(0.72, f, '#4f7f9f', 0.24, 0.46)); for (const x of [-0.5, 0.3]) out.push([B(0.44, 0.24, 0.44, x, h + 0.04, -0.1), ZINC], [C(0.17, 0.03, x, h + 0.28, -0.1), '#4a545f', true]); return out }
const column = (x: number, z: number, h: number, routeLine = false): P[] => [[B(0.34, 0.1, 0.34, x, 0.1, z), 'wall:.92'], [C(0.13, h, x, 0.2, z, 0.115, 10), 'wall', true], ...(routeLine ? [] : [[B(0.34, 0.09, 0.34, x, h + 0.2, z), 'wall:.95'] as P])]
const colonnade = (): P[] => [[B(1.9, 0.7, 0.9, 0, -0.6), 'wall:.84'], ...column(-0.7, 0.1, 1.15), ...column(-0.2, 0.1, 1.15), [B(0.94, 0.17, 0.32, -0.45, 1.44, 0.1), 'wall:.9'], ...column(0.3, 0.1, 0.72, true), ...column(0.75, 0.1, 0.36, true), [new THREE.CylinderGeometry(0.12, 0.12, 0.5, 10).rotateZ(EAST).rotateY(0.5).translate(0.5, 0.22, 0.36), 'wall:.94', true]]
const portal = (): P[] => [[B(1.5, 0.66, 0.76, 0, -0.6), 'wall:.84'], ...[-1, 1].flatMap(s => [[B(0.36, 1.1, 0.42, s * 0.48, 0.06), 'wall'], [B(0.44, 0.1, 0.5, s * 0.48, 1.1), 'wall:.9'], [B(0.44, 0.12, 0.5, s * 0.48, 0.06), 'wall:.88']] as P[]), [B(1.5, 0.26, 0.46, 0, 1.2), 'wall:.96'], [B(1.1, 0.12, 0.36, 0, 1.46), 'wall:.9'], [B(0.2, 0.2, 0.03, 0, 1.23, 0.235), '#c9803f']]
const lowWall = (): P[] => [[B(1.44, 0.64, 1.04, 0, -0.6), 'wall:.8'], [B(1.3, 0.34, 0.16, 0, 0, -0.42), 'wall'], [B(0.8, 0.34, 0.16, -0.25, 0.34, -0.42), 'wall'], [B(0.36, 0.3, 0.16, -0.47, 0.68, -0.42), 'wall'], [B(0.16, 0.34, 0.7, -0.57, 0, 0.01), 'wall:.96'], [B(0.16, 0.3, 0.32, -0.57, 0.34, -0.18), 'wall:.96'], [new THREE.BoxGeometry(0.24, 0.16, 0.2).rotateY(0.6).translate(0.2, 0.1, 0.1), 'wall:.9'], [new THREE.BoxGeometry(0.16, 0.12, 0.16).rotateY(1.1).translate(0.46, 0.09, 0.28), 'wall:.94']]

/** The Pokémon Center: red roof, glass door and the Ball above the entrance. */
function center(): P[] {
  const pavilion = (w: number, h: number, d: number, k: number, y: number) => { const g = B(w, h, d, 0, y), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > y + h / 2) { p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) } return g }, f = 0.63
  const out: P[] = [foundation(1.8, 1.32), [B(1.72, 0.78, 1.26, 0, 0), '#fbf5ea'], [B(1.75, 0.12, 1.29), '#e2403a'], [B(1.75, 0.06, 1.29, 0, 0.62), '#f0a896'], [B(2.04, 0.07, 1.58, 0, 0.76), '#ffffff'], [pavilion(2, 0.42, 1.54, 0.6, 0.83), '#e2403a'], [B(1.1, 0.08, 0.84, 0, 1.24), '#f26a5c'],
    [B(0.8, 0.59, 0.2, 0, 0, f + 0.05), '#ffffff'], [B(0.94, 0.06, 0.4, 0, 0.6, f + 0.14), '#e2403a'], [new THREE.PlaneGeometry(0.56, 0.46).translate(0, 0.29, f + 0.157), 'glass'], [B(0.03, 0.46, 0.02, 0, 0.06, f + 0.155), '#ffffff'], [B(0.8, 0.05, 0.3, 0, 0, f + 0.26), STONE], [B(0.62, 0.54, 0.37, 0, 0.83, 0.625), '#ffffff'], [B(0.72, 0.06, 0.43, 0, 1.37, 0.625), '#e2403a'],
    [disc(0.22, 0, 1.1, 0.815), '#3a3532'], [disc(0.186, 0, 1.1, 0.822, 0, Math.PI), '#e2403a'], [disc(0.186, 0, 1.1, 0.822, Math.PI, Math.PI), '#ffffff'], [B(0.38, 0.042, 0.01, 0, 1.079, 0.822), '#3a3532'], [disc(0.072, 0, 1.1, 0.834), '#3a3532'], [disc(0.043, 0, 1.1, 0.841), '#ffffff']]
  for (const s of [-1, 1]) out.push(...window(s * 0.63, 0.36, f, 0.26, 0.26, { bareOne: true }), ...window(s * 0.86, 0.36, 0, 0.5, 0.26, { ry: s * EAST, bareOne: true }), ...hedge(0.34, s * 0.66, f + 0.2)); return out
}
/** The gym: the dome takes the colour of its leader's type. */
function gym(): P[] {
  const w = 2.2, d = 1.5, f = d / 2, out: P[] = [foundation(2.4, 1.7), [B(2.4, 0.1, 1.7), '#cfcac2'], [B(w, 0.92, d, 0, 0.06), '#f1e9da'], [B(w + 0.03, 0.12, d + 0.03, 0, 0.1), 'roof:.8'], [B(w + 0.14, 0.12, d + 0.14, 0, 0.96), 'roof:.9'], [new THREE.CylinderGeometry(0.74, 0.74, w - 0.04, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.62, 1).translate(0, 1.08, 0), 'roof', true]]
  for (const x of [-0.72, 0, 0.72]) out.push([new THREE.TorusGeometry(0.75, 0.03, 5, 20, Math.PI).rotateY(EAST).scale(1, 0.62, 1).translate(x, 1.08, 0), WHITE]); for (const s of [-1, 1]) { for (const x of [0.46, 0.98]) out.push([C(0.075, 0.78, s * x, 0.16, f + 0.02, 0.066), '#ffffff', true], [B(0.2, 0.06, 0.2, s * x, 0.1, f + 0.02), 'roof:.9'], [B(0.2, 0.05, 0.2, s * x, 0.91, f + 0.02), WHITE]); out.push(...window(s * 0.72, 0.54, f, 0.24, 0.4, { bareOne: true }), ...window(s * (w / 2), 0.54, 0, 0.6, 0.32, { ry: s * EAST })) }
  out.push([B(0.56, 0.62, 0.05, 0, 0.1, f), WHITE], [B(0.23, 0.54, 0.07, -0.125, 0.1, f), '#5a3d34'], [B(0.23, 0.54, 0.07, 0.125, 0.1, f), '#5a3d34'], [B(0.8, 0.06, 0.3, 0, 0, f + 0.26), STONE], [B(0.76, 0.5, 0.12, 0, 0.98, f + 0.05), '#e9b949'], [disc(0.19, 0, 1.23, f + 0.12), '#fff4d2'], [new THREE.CircleGeometry(0.13, 4).translate(0, 1.23, f + 0.13), 'roof']); return out
}

const M = (f: () => P[], w: number, d: number, h: number, door = 0): Model => ({ geo: () => assemble(f()), w, d, h, door })
export const MODELS: Record<string, Model> = {
  cottage: M(cottage, 1.62, 1.35, 1.3, -0.3), tallOne: M(tallHouse, 1.42, 1.4, 1.9, -0.27), mansion: M(mansion, 1.88, 1.95, 1.4, -0.18), apartments: M(apartments, 1.54, 1.3, 2.1, -0.48), warehouse: M(warehouse, 2.12, 1.5, 1.35, -0.25),
  school: M(school, 2.46, 1.9, 2.35), museum: M(museum, 2.66, 2.5, 1.7), lab: M(lab, 1.85, 1.4, 1.5, -0.32), mart: M(mart, 3.1, 2.1, 1.5), stack: M(stack, 1.7, 1.42, 1.1), row: M(row, 1.7, 0.78, 1.1), cell: M(cell, 2.2, 1.4, 1.4, 0.72),
  colonnade: M(colonnade, 1.9, 0.95, 1.65), portal: M(portal, 1.5, 0.8, 1.6), lowWall: M(lowWall, 1.45, 1.05, 1), center: M(center, 2.04, 1.62, 1.35), gym: M(gym, 2.44, 1.76, 1.6),
  ...Object.fromEntries(([[4, 0], [7, 0], [10, 0], [5, 1], [9, 1], [6, 2], [11, 2], [14, 2]] as [number, 0 | 1 | 2][]).map(([n, s]) => [`tower${n}${'abc'[s]}`, M(tower(n, s), 1.6, 1.45, highTower(n, s))])),
}
