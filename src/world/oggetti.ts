// Edifici, alberi e strutture: forme di carta originali, istanziate per luogo così da "aprirsi" come un libro pop-up.
import * as THREE from 'three'
import { LUOGHI, luogo } from '../data/luoghi'
import { quota, inScena } from './terreno'

const rnd = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
export interface Pezzo { loc: number; m: THREE.Matrix4 }
export const cassa = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)

type Citta = { n: number; r: number; min: number; max: number; lato: number; vuoto?: number }
const CITTA: Record<string, Citta> = {
  'nuvema-town': { n: 7, r: 4.6, min: 0.6, max: 1, lato: 1.1 }, 'accumula-town': { n: 16, r: 4.4, min: 0.7, max: 1.6, lato: 1 }, 'striaton-city': { n: 24, r: 5, min: 0.8, max: 1.9, lato: 1 },
  'nacrene-city': { n: 18, r: 5, min: 0.8, max: 1.3, lato: 1.5 }, 'castelia-city': { n: 74, r: 6.6, min: 2.2, max: 8.4, lato: 1.05 }, 'nimbasa-city': { n: 34, r: 5.8, min: 1, max: 3, lato: 1.15, vuoto: 2 },
  'driftveil-city': { n: 26, r: 5.2, min: 0.8, max: 1.9, lato: 1.25 }, 'mistralton-city': { n: 13, r: 5.2, min: 0.7, max: 1.4, lato: 1.5, vuoto: 1.6 }, 'icirrus-city': { n: 17, r: 5, min: 0.7, max: 1.4, lato: 1 },
  'opelucid-city': { n: 34, r: 5.6, min: 1, max: 3.2, lato: 1.15 }, 'lacunosa-town': { n: 13, r: 3.4, min: 0.7, max: 1.2, lato: 1 }, 'undella-town': { n: 11, r: 4.4, min: 0.7, max: 1.4, lato: 1.2 },
  'anville-town': { n: 8, r: 3.6, min: 0.6, max: 1, lato: 1.1 }, 'cold-storage': { n: 10, r: 4, min: 0.9, max: 1.3, lato: 2 }, 'route-9': { n: 3, r: 2, min: 1.6, max: 2.2, lato: 2.6 },
  'dreamyard': { n: 9, r: 3, min: 0.3, max: 1.3, lato: 1 }, 'p2-laboratory': { n: 3, r: 1.6, min: 0.8, max: 1.3, lato: 1.5 }, 'desert-resort': { n: 10, r: 4.6, min: 0.3, max: 1.5, lato: 0.8 },
  'relic-castle': { n: 12, r: 3.6, min: 0.4, max: 2, lato: 0.9 }, 'route-4': { n: 7, r: 4, min: 0.6, max: 1.2, lato: 1.1 },
}
const FORESTE: [string, number, number][] = [['pinwheel-forest', 90, 6.5], ['rumination-field', 26, 4], ['lostlorn-forest', 60, 5.5], ['white-forest', 105, 7.5], ['entralink', 18, 3], ['giant-chasm', 22, 4]]

export function creaPezzi() {
  const case_: Pezzo[] = [], tetti: Pezzo[] = [], alberi: Pezzo[] = []
  const M = (x: number, y: number, h: number, sx: number, sy: number, sz: number, rot = 0) =>
    new THREE.Matrix4().compose(inScena(x, y, h), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot), new THREE.Vector3(sx, sy, sz))
  LUOGHI.forEach((l, i) => {
    const r = rnd(977 + i * 131)
    const c = CITTA[l.id]
    if (c) {
      const presi: [number, number, number][] = []
      for (let t = 0; t < c.n * 14 && presi.length < c.n; t++) {
        const a = r() * 6.283, q = Math.sqrt(r()) * c.r, x = l.x + Math.cos(a) * q, y = l.y + Math.sin(a) * q * 0.86, w = c.lato * (0.75 + r() * 0.5)
        if (q < (c.vuoto ?? 0.8) || presi.some(p => Math.hypot(p[0] - x, p[1] - y) < (p[2] + w) * 0.62)) continue
        const g = Math.min(quota(x - w / 2, y - w / 2), quota(x + w / 2, y + w / 2), quota(x, y))
        if (g < 0) continue
        presi.push([x, y, w])
        const centro = 1 - q / c.r, h = c.min + (c.max - c.min) * Math.pow(r(), 1.5) * (0.35 + centro * 0.9)
        const d = w * (0.8 + r() * 0.4)
        case_.push({ loc: i, m: M(x, y, g, w, h, d) })
        if (h > 3.6 && r() > 0.35) case_.push({ loc: i, m: M(x, y, g + h, w * 0.62, h * 0.24, d * 0.62) })
        else if (h < 2 && !['cold-storage', 'desert-resort', 'relic-castle', 'dreamyard', 'route-9'].includes(l.id)) tetti.push({ loc: i, m: M(x, y, g + h, w * 0.8, 0.5 + r() * 0.3, d * 0.8, Math.PI / 4) })
      }
    }
    const f = FORESTE.find(q => q[0] === l.id)
    const n = f ? f[1] : l.k === 'percorso' ? 13 : l.k === 'citta' ? 6 : l.k === 'rovina' && !['desert-resort', 'relic-castle', 'abyssal-ruins'].includes(l.id) ? 10 : 0
    for (let t = 0, k = 0; t < n * 6 && k < n; t++) {
      const a = r() * 6.283, q = f ? Math.sqrt(r()) * f[2] : 1.8 + r() * 4.2, x = l.x + Math.cos(a) * q, y = l.y + Math.sin(a) * q
      if (q < (f ? 1.2 : 1.7) || LUOGHI.some(o => o !== l && Math.hypot(o.x - x, o.y - y) < 1.9)) continue
      const g = quota(x, y); if (g < 0 || g > 5.5) continue
      if (l.id === 'giant-chasm' && Math.hypot(x - l.x, y - l.y) > 4) continue
      const s = 0.62 + r() * 0.6
      alberi.push({ loc: i, m: M(x, y, g, s, s * (1.1 + r() * 0.7), s, r() * 3) }); k++
    }
  })
  return { case_, tetti, alberi }
}

export function alberoGeo() { // due coni di carta sovrapposti
  const parti = [new THREE.CylinderGeometry(0.09, 0.12, 0.5, 5).translate(0, 0.25, 0), new THREE.ConeGeometry(0.62, 1.15, 7).translate(0, 0.95, 0), new THREE.ConeGeometry(0.44, 0.95, 7).translate(0, 1.5, 0)]
  return unisci(parti)
}
export function unisci(parti: THREE.BufferGeometry[]) {
  const p: number[] = [], n: number[] = []
  for (const g0 of parti) { const g = g0.index ? g0.toNonIndexed() : g0; g.computeVertexNormals(); p.push(...(g.attributes.position.array as Float32Array)); n.push(...(g.attributes.normal.array as Float32Array)) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3))
  return g
}

export interface Struttura { loc: string; g: THREE.Group; anima?: (t: number, notte: number) => void }
export function creaStrutture(mat: (c: string, o?: Partial<THREE.MeshStandardMaterialParameters>) => THREE.MeshStandardMaterial): Struttura[] {
  const out: Struttura[] = []
  const bianco = mat('#ffffff'), grigio = mat('#cfd6dc'), scuro = mat('#4a545f'), accento = mat('#d9493a'), luce = mat('#fff2cf', { emissive: new THREE.Color('#ffc766'), emissiveIntensity: 0 })
  const nuovo = (id: string, dx = 0, dy = 0) => { const l = luogo(id), g = new THREE.Group(); g.position.copy(inScena(l.x + dx, l.y + dy, Math.max(0, quota(l.x + dx, l.y + dy)))); return g }
  const agg = (g: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o }

  // Ponti: impalcato fra due punti, con piloni e tiranti
  const ponte = (id: string, da: [number, number], a: [number, number], alt: number, stile: 'cavi' | 'arco' | 'tubo' | 'case') => {
    const g = new THREE.Group(), A = inScena(...da), B = inScena(...a), L = A.distanceTo(B)
    g.position.copy(A).lerp(B, 0.5); g.rotation.y = -Math.atan2(B.z - A.z, B.x - A.x)
    const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-L / 2, 1, 0), new THREE.Vector3(0, alt * 2 - 1, 0), new THREE.Vector3(L / 2, 1, 0))
    const N = Math.max(10, Math.round(L * 1.6))
    for (let i = 0; i < N; i++) {
      const p = c.getPoint((i + 0.5) / N), t = c.getTangent((i + 0.5) / N)
      const o = stile === 'tubo' ? agg(g, new THREE.CylinderGeometry(0.75, 0.75, (L / N) * 0.8, 14, 1, true).rotateZ(Math.PI / 2), grigio, p.x, p.y + 0.5, 0) : agg(g, new THREE.BoxGeometry((L / N) * 1.04, 0.2, 1.3), id === 'driftveil-drawbridge' ? accento : bianco, p.x, p.y, 0)
      o.rotation.z = Math.atan2(t.y, t.x)
      if (stile === 'case' && i % 2 && i > 1 && i < N - 2) agg(g, new THREE.BoxGeometry(0.6, 0.55 + (i % 3) * 0.2, 0.6), i % 4 === 1 ? bianco : grigio, p.x, p.y + 0.45, i % 4 === 1 ? 0.3 : -0.3)
    }
    if (stile === 'cavi') for (const x of [-L * 0.27, L * 0.27]) {
      const base = c.getPoint(x / L + 0.5).y
      for (const z of [-0.72, 0.72]) agg(g, new THREE.BoxGeometry(0.26, alt + 4.6, 0.2), grigio, x, (alt + 4.6) / 2 - 0.4, z)
      agg(g, new THREE.BoxGeometry(0.3, 0.26, 1.7), grigio, x, alt + 3.9, 0)
      const pt: number[] = []
      for (let k = 1; k <= 7; k++) for (const s of [-1, 1]) for (const z of [-0.6, 0.6]) { const dx = s * k * L * 0.034; pt.push(x, alt + 4, z, x + dx, base + 0.1, z) }
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pt, 3)); g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#7d8994' })))
    }
    if (stile === 'arco') for (const z of [-0.7, 0.7]) { const o = agg(g, new THREE.TorusGeometry(L * 0.33, 0.12, 6, 30, Math.PI), grigio, 0, alt * 0.35, z); o.scale.y = 0.62 }
    out.push({ loc: id, g })
  }
  ponte('skyarrow-bridge', [73.5, 76.5], [62.5, 87], 3.1, 'cavi')
  ponte('driftveil-drawbridge', [47.6, 56.6], [36.4, 57.4], 1.9, 'arco')
  ponte('tubeline-bridge', [67.4, 20], [74.8, 22], 1.6, 'tubo')
  ponte('village-bridge', [102, 29.6], [110, 29.4], 1.7, 'case')
  ponte('marvelous-bridge', [94.4, 55], [107.8, 53.6], 3, 'cavi')

  { // Torre antica: dischi sfalsati che salgono a spirale
    const g = nuovo('dragonspiral-tower')
    for (let i = 0; i < 13; i++) agg(g, new THREE.CylinderGeometry(1.75 - i * 0.085, 1.85 - i * 0.085, 0.5, 8), i % 2 ? grigio : bianco, 0, 0.25 + i * 0.56, 0).rotation.y = i * 0.21
    agg(g, new THREE.ConeGeometry(0.85, 1, 8), scuro, 0, 7.9, 0); out.push({ loc: 'dragonspiral-tower', g })
  }
  { // Torre della campana
    const g = nuovo('celestial-tower')
    for (let i = 0; i < 5; i++) agg(g, new THREE.CylinderGeometry(1.2 - i * 0.14, 1.32 - i * 0.14, 0.95, 6), i % 2 ? grigio : bianco, 0, 0.48 + i * 0.98, 0)
    for (let i = 0; i < 4; i++) agg(g, new THREE.BoxGeometry(0.1, 0.9, 0.1), scuro, Math.cos(i * 1.57 + 0.78) * 0.42, 5.3, Math.sin(i * 1.57 + 0.78) * 0.42)
    agg(g, new THREE.ConeGeometry(0.75, 0.55, 6), scuro, 0, 6, 0)
    const c = agg(g, new THREE.ConeGeometry(0.27, 0.45, 10), luce, 0, 5.35, 0)
    out.push({ loc: 'celestial-tower', g, anima: t => { c.rotation.z = Math.sin(t * 2.2) * 0.28 } })
  }
  { // Ruota panoramica
    const g = nuovo('nimbasa-city', 0.2, 0), r = new THREE.Group(); r.position.y = 2.7
    agg(r, new THREE.TorusGeometry(2, 0.07, 6, 36), accento)
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; const b = agg(r, new THREE.BoxGeometry(0.05, 4, 0.05), grigio); b.rotation.z = a; agg(r, new THREE.BoxGeometry(0.36, 0.36, 0.36), luce, Math.cos(a) * 2, Math.sin(a) * 2, 0) }
    for (const s of [-1, 1]) { const o = agg(g, new THREE.BoxGeometry(0.12, 2.9, 0.12), scuro, s * 0.7, 1.35, 0); o.rotation.z = s * 0.5 }
    g.add(r); g.rotation.y = 0.35; out.push({ loc: 'nimbasa-city', g, anima: t => { r.rotation.z = t * 0.16 } })
  }
  { // Faro con fascio di luce
    const g = nuovo('liberty-garden')
    agg(g, new THREE.CylinderGeometry(0.3, 0.46, 2.3, 10), bianco, 0, 1.15, 0); agg(g, new THREE.CylinderGeometry(0.4, 0.4, 0.14, 10), accento, 0, 2.3, 0)
    agg(g, new THREE.CylinderGeometry(0.22, 0.22, 0.4, 10), luce, 0, 2.55, 0); agg(g, new THREE.ConeGeometry(0.36, 0.36, 10), accento, 0, 2.92, 0)
    const fm = new THREE.MeshBasicMaterial({ color: '#ffe6a8', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
    const f = new THREE.Mesh(new THREE.ConeGeometry(1.7, 9, 20, 1, true).rotateZ(Math.PI / 2).translate(4.5, 0, 0), fm); f.position.y = 2.55; g.add(f)
    out.push({ loc: 'liberty-garden', g, anima: (t, n) => { f.rotation.y = t * 0.7; fm.opacity = n * 0.24 } })
  }
  { // Lega: gradinate e quattro torri
    const g = nuovo('pokemon-league')
    for (let i = 0; i < 4; i++) agg(g, new THREE.BoxGeometry(4.6 - i * 0.9, 0.4, 3.8 - i * 0.7), i % 2 ? grigio : bianco, 0, 0.2 + i * 0.4, 0)
    for (const [x, z] of [[-1.9, -1.5], [1.9, -1.5], [-1.9, 1.5], [1.9, 1.5]]) { agg(g, new THREE.CylinderGeometry(0.24, 0.32, 2.6, 6), bianco, x, 1.3, z); agg(g, new THREE.ConeGeometry(0.4, 0.7, 6), scuro, x, 2.9, z) }
    agg(g, new THREE.OctahedronGeometry(0.55), luce, 0, 2.7, 0); out.push({ loc: 'pokemon-league', g })
  }
  { // Palazzo: guglie scure
    const g = nuovo('ns-castle')
    agg(g, new THREE.BoxGeometry(3.4, 1.7, 2.6), grigio, 0, 0.85, 0)
    for (const [x, z, h] of [[-1.5, -1, 3.4], [1.5, -1, 3.4], [0, 0, 4.7], [-1.5, 1, 2.6], [1.5, 1, 2.6]]) { agg(g, new THREE.CylinderGeometry(0.34, 0.44, h, 8), bianco, x, h / 2, z); agg(g, new THREE.ConeGeometry(0.5, 1.4, 8), scuro, x, h + 0.7, z) }
    out.push({ loc: 'ns-castle', g })
  }
  { // Pista e aeroplanino di carta
    const g = nuovo('mistralton-city')
    agg(g, new THREE.BoxGeometry(7.6, 0.06, 1), scuro, 0, 0.04, 0)
    for (let i = -3; i <= 3; i++) agg(g, new THREE.BoxGeometry(0.5, 0.02, 0.07), bianco, i, 0.09, 0)
    const p = new THREE.Group(), s = new THREE.BufferGeometry()
    s.setAttribute('position', new THREE.Float32BufferAttribute([1, 0, 0, -0.7, 0.12, 0.75, -0.55, 0.05, 0.08, 1, 0, 0, -0.55, 0.05, -0.08, -0.7, 0.12, -0.75, 1, 0, 0, -0.55, 0.05, 0.08, -0.6, -0.32, 0, 1, 0, 0, -0.6, -0.32, 0, -0.55, 0.05, -0.08], 3)); s.computeVertexNormals()
    const am = bianco.clone(); am.side = THREE.DoubleSide; agg(p, s, am); g.add(p)
    out.push({ loc: 'mistralton-city', g, anima: t => { const a = t * 0.33; p.position.set(Math.cos(a) * 7, 5 + Math.sin(a * 2) * 0.7, Math.sin(a) * 5); p.rotation.set(0.32, -a - Math.PI / 2, 0, 'YXZ') } })
  }
  { // Rovine sommerse a gradoni, appena sotto il pelo dell'acqua
    const g = new THREE.Group(); g.position.copy(inScena(154, 42, -0.1))
    for (let i = 0; i < 4; i++) agg(g, new THREE.BoxGeometry(4 - i, 0.3, 4 - i), grigio, 0, i * 0.3, 0); out.push({ loc: 'abyssal-ruins', g })
  }
  { // Mura del paese
    const g = nuovo('lacunosa-town')
    for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283; if (i === 5 || i === 15) continue; const o = agg(g, new THREE.BoxGeometry(1.4, 1.15, 0.3), grigio, Math.cos(a) * 4.3, 0.55, Math.sin(a) * 4.3); o.rotation.y = -a + Math.PI / 2 }
    out.push({ loc: 'lacunosa-town', g })
  }
  { // Tempietto
    const g = nuovo('abundant-shrine')
    agg(g, new THREE.BoxGeometry(1.5, 0.3, 1.5), grigio, 0, 0.15, 0); agg(g, new THREE.BoxGeometry(0.9, 0.8, 0.9), bianco, 0, 0.7, 0); agg(g, new THREE.ConeGeometry(1.2, 0.8, 4), accento, 0, 1.5, 0).rotation.y = 0.785
    out.push({ loc: 'abundant-shrine', g })
  }
  { // Cristalli sospesi all'ingresso della cava
    const g = nuovo('chargestone-cave'), blu = mat('#7fd0f2', { emissive: new THREE.Color('#2aa9e6'), emissiveIntensity: 0.35 }), cr: THREE.Mesh[] = []
    for (let i = 0; i < 7; i++) { const a = i * 0.9; cr.push(agg(g, new THREE.OctahedronGeometry(0.28 + (i % 3) * 0.16), blu, Math.cos(a) * (1 + (i % 2)), 1.2 + (i % 4) * 0.5, Math.sin(a) * 1.4)) }
    out.push({ loc: 'chargestone-cave', g, anima: t => cr.forEach((c, i) => { c.position.y = 1.4 + (i % 4) * 0.5 + Math.sin(t * 0.9 + i) * 0.22; c.rotation.y = t * 0.4 + i }) })
  }
  { // Sfera di foglie al centro della regione
    const g = nuovo('entralink'), o = agg(g, new THREE.IcosahedronGeometry(1.15, 1), mat('#f4c9dc', { emissive: new THREE.Color('#ff9ecb'), emissiveIntensity: 0.12 }), 0, 2.6, 0)
    out.push({ loc: 'entralink', g, anima: t => { o.rotation.y = t * 0.2; o.position.y = 2.6 + Math.sin(t * 0.7) * 0.2 } })
  }
  { // Museo con lucernario, cannoni a parte
    const g = nuovo('nacrene-city')
    agg(g, new THREE.BoxGeometry(2.3, 1.2, 1.4), bianco, 0, 0.6, 0); agg(g, new THREE.CylinderGeometry(0.7, 0.7, 2.3, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), grigio, 0, 1.2, 0); out.push({ loc: 'nacrene-city', g })
  }
  out.forEach(s => { s.g.traverse(o => { if ((o as THREE.Mesh).isMesh) o.castShadow = true }) })
  return out.map(s => { const a = s.anima; return { ...s, anima: (t, n) => { luce.emissiveIntensity = n * 1.5; a?.(t, n) } } })
}
