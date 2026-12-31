// Bridges, towers and landmarks: original shapes, one per place, that “open” like a pop-up book.
import * as THREE from 'three'
import { place } from '../data/places'
import { SITES, offRoad } from './town'
import { BRIDGES, elevation, onStage } from './terrain'

export function treeGeo() { // two overlapping paper cones
  const parts = [new THREE.CylinderGeometry(0.09, 0.12, 0.5, 5).translate(0, 0.25, 0), new THREE.ConeGeometry(0.62, 1.15, 7).translate(0, 0.95, 0), new THREE.ConeGeometry(0.44, 0.95, 7).translate(0, 1.5, 0)]
  return mergeGeo(parts)
}
export function mergeGeo(parts: THREE.BufferGeometry[]) {
  const p: number[] = [], n: number[] = []
  for (const g0 of parts) { const g = g0.index ? g0.toNonIndexed() : g0; g.computeVertexNormals(); p.push(...(g.attributes.position.array as Float32Array)); n.push(...(g.attributes.normal.array as Float32Array)) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3))
  return g
}

export interface Structure { loc: string; g: THREE.Group; animate?: (t: number, night: number) => void }
export function createStructures(mat: (c: string, o?: Partial<THREE.MeshStandardMaterialParameters>) => THREE.MeshStandardMaterial): Structure[] {
  const out: Structure[] = []
  const white = mat('#ffffff'), grey = mat('#cfd6dc'), dark = mat('#4a545f'), accent = mat('#d9493a'), light = mat('#fff2cf', { emissive: new THREE.Color('#ffc766'), emissiveIntensity: 0 })
  const fresh = (id: string, dx = 0, dy = 0) => { const l = place(id), g = new THREE.Group(); g.position.copy(onStage(l.x + dx, l.y + dy, Math.max(0, elevation(l.x + dx, l.y + dy)))); return g }
  const addMesh = (g: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o }

  // Bridges: a deck between two points, with pylons and stays
  const bridge = (id: string, from: [number, number], a: [number, number], alt: number, style: 'cavi' | 'arch' | 'tube' | 'houses') => {
    const g = new THREE.Group(), A = onStage(...from), B = onStage(...a), L = A.distanceTo(B)
    g.position.copy(A).lerp(B, 0.5); g.rotation.y = -Math.atan2(B.z - A.z, B.x - A.x)
    const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-L / 2, 1, 0), new THREE.Vector3(0, alt * 2 - 1, 0), new THREE.Vector3(L / 2, 1, 0))
    const N = Math.max(10, Math.round(L * 1.6))
    for (let i = 0; i < N; i++) {
      const p = c.getPoint((i + 0.5) / N), t = c.getTangent((i + 0.5) / N)
      const o = style === 'tube' ? addMesh(g, new THREE.CylinderGeometry(0.75, 0.75, (L / N) * 0.8, 14, 1, true).rotateZ(Math.PI / 2), grey, p.x, p.y + 0.5, 0) : addMesh(g, new THREE.BoxGeometry((L / N) * 1.04, 0.2, 1.3), id === 'driftveil-drawbridge' ? accent : white, p.x, p.y, 0)
      o.rotation.z = Math.atan2(t.y, t.x)
      if (style === 'houses' && i % 2 && i > 1 && i < N - 2) addMesh(g, new THREE.BoxGeometry(0.6, 0.55 + (i % 3) * 0.2, 0.6), i % 4 === 1 ? white : grey, p.x, p.y + 0.45, i % 4 === 1 ? 0.3 : -0.3)
    }
    if (style === 'cavi') for (const x of [-L * 0.27, L * 0.27]) {
      const base = c.getPoint(x / L + 0.5).y
      for (const z of [-0.72, 0.72]) addMesh(g, new THREE.BoxGeometry(0.26, alt + 4.6, 0.2), grey, x, (alt + 4.6) / 2 - 0.4, z)
      addMesh(g, new THREE.BoxGeometry(0.3, 0.26, 1.7), grey, x, alt + 3.9, 0)
      const pt: number[] = []
      for (let k = 1; k <= 7; k++) for (const s of [-1, 1]) for (const z of [-0.6, 0.6]) { const dx = s * k * L * 0.034; pt.push(x, alt + 4, z, x + dx, base + 0.1, z) }
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pt, 3)); g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#7d8994' })))
    }
    if (style === 'arch') for (const z of [-0.7, 0.7]) { const o = addMesh(g, new THREE.TorusGeometry(L * 0.33, 0.12, 6, 30, Math.PI), grey, 0, alt * 0.35, z); o.scale.y = 0.62 }
    out.push({ loc: id, g })
  }
  for (const [id, style] of [['skyarrow-bridge', 'cavi'], ['driftveil-drawbridge', 'arch'], ['tubeline-bridge', 'tube'], ['village-bridge', 'houses'], ['marvelous-bridge', 'cavi']] as const) { const p = BRIDGES[id]; bridge(id, p.from, p.a, p.alt, style) }

  { // Ancient tower: offset discs rising in a spiral
    const g = fresh('dragonspiral-tower')
    for (let i = 0; i < 13; i++) addMesh(g, new THREE.CylinderGeometry(1.75 - i * 0.085, 1.85 - i * 0.085, 0.5, 8), i % 2 ? grey : white, 0, 0.25 + i * 0.56, 0).rotation.y = i * 0.21
    addMesh(g, new THREE.ConeGeometry(0.85, 1, 8), dark, 0, 7.9, 0); out.push({ loc: 'dragonspiral-tower', g })
  }
  { // Bell tower
    const g = fresh('celestial-tower')
    for (let i = 0; i < 5; i++) addMesh(g, new THREE.CylinderGeometry(1.2 - i * 0.14, 1.32 - i * 0.14, 0.95, 6), i % 2 ? grey : white, 0, 0.48 + i * 0.98, 0)
    for (let i = 0; i < 4; i++) addMesh(g, new THREE.BoxGeometry(0.1, 0.9, 0.1), dark, Math.cos(i * 1.57 + 0.78) * 0.42, 5.3, Math.sin(i * 1.57 + 0.78) * 0.42)
    addMesh(g, new THREE.ConeGeometry(0.75, 0.55, 6), dark, 0, 6, 0)
    const c = addMesh(g, new THREE.ConeGeometry(0.27, 0.45, 10), light, 0, 5.35, 0)
    out.push({ loc: 'celestial-tower', g, animate: t => { c.rotation.z = Math.sin(t * 2.2) * 0.28 } })
  }
  { // Ferris wheel, with the cabins always upright
    const q = SITES['nimbasa-city'], l = place('nimbasa-city'), g = fresh('nimbasa-city', q.x - l.x, q.y - l.y), r = new THREE.Group(), cab: THREE.Object3D[] = [], colors = ['#e0688f', '#f0b23e', '#4f9fcf', '#7ab648', '#8a63b8'].map(c => mat(c)), R = 1.62; r.position.y = 2.3; r.scale.z = 1
    addMesh(g, new THREE.BoxGeometry(q.w - 0.1, 0.5, q.d - 0.2), grey, 0, -0.17, 0)
    for (const z of [-0.2, 0.2]) { addMesh(r, new THREE.TorusGeometry(R, 0.045, 6, 40), accent, 0, 0, z); addMesh(r, new THREE.TorusGeometry(R * 0.55, 0.025, 5, 30), white, 0, 0, z); for (let i = 0; i < 5; i++) addMesh(r, new THREE.BoxGeometry(0.035, R * 2, 0.035), white, 0, 0, z).rotation.z = (i / 5) * Math.PI }
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283, k = new THREE.Group(); k.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); addMesh(k, new THREE.BoxGeometry(0.03, 0.03, 0.42), dark); addMesh(k, new THREE.BoxGeometry(0.3, 0.16, 0.28), colors[i % 5], 0, -0.28); addMesh(k, new THREE.BoxGeometry(0.27, 0.14, 0.25), light, 0, -0.13); addMesh(k, new THREE.BoxGeometry(0.32, 0.05, 0.3), white, 0, -0.04); r.add(k); cab.push(k) }
    addMesh(r, new THREE.CylinderGeometry(0.16, 0.16, 0.62, 14).rotateX(Math.PI / 2), accent)
    for (const z of [-0.36, 0.36]) for (const s of [-1, 1]) addMesh(g, new THREE.BoxGeometry(0.11, 2.5, 0.09).translate(0, -1.25, 0), dark, 0, 2.3, z).rotation.z = s * 0.42
    addMesh(g, new THREE.BoxGeometry(0.42, 0.34, 0.3), accent, 1.25, 0.24, 0.4); addMesh(g, new THREE.ConeGeometry(0.34, 0.2, 4).rotateY(Math.PI / 4), white, 1.25, 0.51, 0.4)
    g.add(r); out.push({ loc: 'nimbasa-city', g, animate: t => { r.rotation.z = t * 0.12; cab.forEach(k => { k.rotation.z = -r.rotation.z }) } })
  }
  { // Lighthouse with its beam
    const g = fresh('liberty-garden')
    addMesh(g, new THREE.CylinderGeometry(0.3, 0.46, 2.3, 10), white, 0, 1.15, 0); addMesh(g, new THREE.CylinderGeometry(0.4, 0.4, 0.14, 10), accent, 0, 2.3, 0)
    addMesh(g, new THREE.CylinderGeometry(0.22, 0.22, 0.4, 10), light, 0, 2.55, 0); addMesh(g, new THREE.ConeGeometry(0.36, 0.36, 10), accent, 0, 2.92, 0)
    const fm = new THREE.MeshBasicMaterial({ color: '#ffe6a8', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
    const f = new THREE.Mesh(new THREE.ConeGeometry(1.7, 9, 20, 1, true).rotateZ(Math.PI / 2).translate(4.5, 0, 0), fm); f.position.y = 2.55; g.add(f)
    out.push({ loc: 'liberty-garden', g, animate: (t, n) => { f.rotation.y = t * 0.7; fm.opacity = n * 0.24 } })
  }
  { // League: tiers of steps and four towers
    const g = fresh('pokemon-league')
    for (let i = 0; i < 4; i++) addMesh(g, new THREE.BoxGeometry(4.6 - i * 0.9, 0.4, 3.8 - i * 0.7), i % 2 ? grey : white, 0, 0.2 + i * 0.4, 0)
    for (const [x, z] of [[-1.9, -1.5], [1.9, -1.5], [-1.9, 1.5], [1.9, 1.5]]) { addMesh(g, new THREE.CylinderGeometry(0.24, 0.32, 2.6, 6), white, x, 1.3, z); addMesh(g, new THREE.ConeGeometry(0.4, 0.7, 6), dark, x, 2.9, z) }
    addMesh(g, new THREE.OctahedronGeometry(0.55), light, 0, 2.7, 0); out.push({ loc: 'pokemon-league', g })
  }
  { // Palace: dark spires
    const g = fresh('ns-castle')
    addMesh(g, new THREE.BoxGeometry(3.4, 1.7, 2.6), grey, 0, 0.85, 0)
    for (const [x, z, h] of [[-1.5, -1, 3.4], [1.5, -1, 3.4], [0, 0, 4.7], [-1.5, 1, 2.6], [1.5, 1, 2.6]]) { addMesh(g, new THREE.CylinderGeometry(0.34, 0.44, h, 8), white, x, h / 2, z); addMesh(g, new THREE.ConeGeometry(0.5, 1.4, 8), dark, x, h + 0.7, z) }
    out.push({ loc: 'ns-castle', g })
  }
  { // Runway and paper plane
    const q = SITES['mistralton-city'], l = place('mistralton-city'), g = fresh('mistralton-city', q.x - l.x, q.y - l.y)
    addMesh(g, new THREE.BoxGeometry(q.w, 0.6, q.d - 0.1), dark, 0, -0.22, 0); for (const s of [-1, 1]) { addMesh(g, new THREE.BoxGeometry(q.w - 0.1, 0.02, 0.04), white, 0, 0.085, s * (q.d / 2 - 0.14)); for (let i = -1; i <= 1; i++) addMesh(g, new THREE.BoxGeometry(0.34, 0.02, 0.06), white, s * (q.w / 2 - 0.34), 0.085, i * 0.2); for (let i = 0; i < 6; i++) addMesh(g, new THREE.BoxGeometry(0.06, 0.1, 0.06), light, (i / 5 - 0.5) * (q.w - 0.2), 0.12, s * (q.d / 2 - 0.06)) }
    for (let i = -3; i <= 3; i++) addMesh(g, new THREE.BoxGeometry(q.w * 0.07, 0.02, 0.07), white, i * q.w * 0.115, 0.085, 0)
    const p = new THREE.Group(), s = new THREE.BufferGeometry()
    s.setAttribute('position', new THREE.Float32BufferAttribute([1, 0, 0, -0.7, 0.12, 0.75, -0.55, 0.05, 0.08, 1, 0, 0, -0.55, 0.05, -0.08, -0.7, 0.12, -0.75, 1, 0, 0, -0.55, 0.05, 0.08, -0.6, -0.32, 0, 1, 0, 0, -0.6, -0.32, 0, -0.55, 0.05, -0.08], 3)); s.computeVertexNormals()
    const am = white.clone(); am.side = THREE.DoubleSide; addMesh(p, s, am); g.add(p)
    out.push({ loc: 'mistralton-city', g, animate: t => { const a = t * 0.33; p.position.set(Math.cos(a) * 7, 5 + Math.sin(a * 2) * 0.7, Math.sin(a) * 5); p.rotation.set(0.32, -a - Math.PI / 2, 0, 'YXZ') } })
  }
  { // Sunken stepped ruins, just below the surface of the water
    const g = new THREE.Group(); g.position.copy(onStage(154, 42, -0.1))
    for (let i = 0; i < 4; i++) addMesh(g, new THREE.BoxGeometry(4 - i, 0.3, 4 - i), grey, 0, i * 0.3, 0); out.push({ loc: 'abyssal-ruins', g })
  }
  { // Town walls: they follow the terrain and open where the road goes through, with two turrets at the sides
    const l = place('lacunosa-town'), g = fresh('lacunosa-town'), h0 = Math.max(0, elevation(l.x, l.y)), R = 4.75, N = 44, opening = Array.from({ length: N }, (_, i) => { const a = (i / N) * 6.283, x = l.x + Math.cos(a) * R, y = l.y + Math.sin(a) * R; return elevation(x, y) <= 0 || !offRoad(x, y, 0.62) })
    for (let i = 0; i < N; i++) { if (opening[i]) continue; const a = (i / N) * 6.283, x = Math.cos(a) * R, z = Math.sin(a) * R, y = elevation(l.x + x, l.y + z) - h0, L = (6.283 * R) / N, o = addMesh(g, new THREE.BoxGeometry(L + 0.05, 1.5, 0.24), grey, x, y + 0.1, z); o.rotation.y = -a + Math.PI / 2
      const c = addMesh(g, new THREE.BoxGeometry(L + 0.06, 0.08, 0.34), white, x, y + 0.88, z); c.rotation.y = o.rotation.y; for (const s of [-0.25, 0.25]) { const m = addMesh(g, new THREE.BoxGeometry(L * 0.28, 0.16, 0.3), grey, x - Math.sin(a) * L * s, y + 0.99, z + Math.cos(a) * L * s); m.rotation.y = o.rotation.y }
      if (opening[(i + 1) % N] || opening[(i + N - 1) % N]) { addMesh(g, new THREE.CylinderGeometry(0.27, 0.31, 2, 10), white, x, y + 0.4, z); addMesh(g, new THREE.ConeGeometry(0.4, 0.5, 10), dark, x, y + 1.65, z) } }
    out.push({ loc: 'lacunosa-town', g })
  }
  { // Little temple
    const g = fresh('abundant-shrine')
    addMesh(g, new THREE.BoxGeometry(1.5, 0.3, 1.5), grey, 0, 0.15, 0); addMesh(g, new THREE.BoxGeometry(0.9, 0.8, 0.9), white, 0, 0.7, 0); addMesh(g, new THREE.ConeGeometry(1.2, 0.8, 4), accent, 0, 1.5, 0).rotation.y = 0.785
    out.push({ loc: 'abundant-shrine', g })
  }
  { // Floating crystals at the entrance of the cave
    const g = fresh('chargestone-cave'), blue = mat('#7fd0f2', { emissive: new THREE.Color('#2aa9e6'), emissiveIntensity: 0.35 }), cr: THREE.Mesh[] = []
    for (let i = 0; i < 7; i++) { const a = i * 0.9; cr.push(addMesh(g, new THREE.OctahedronGeometry(0.28 + (i % 3) * 0.16), blue, Math.cos(a) * (1 + (i % 2)), 1.2 + (i % 4) * 0.5, Math.sin(a) * 1.4)) }
    out.push({ loc: 'chargestone-cave', g, animate: t => cr.forEach((c, i) => { c.position.y = 1.4 + (i % 4) * 0.5 + Math.sin(t * 0.9 + i) * 0.22; c.rotation.y = t * 0.4 + i }) })
  }
  { // Sphere of leaves at the centre of the region
    const g = fresh('entralink'), o = addMesh(g, new THREE.IcosahedronGeometry(1.15, 1), mat('#f4c9dc', { emissive: new THREE.Color('#ff9ecb'), emissiveIntensity: 0.12 }), 0, 2.6, 0)
    out.push({ loc: 'entralink', g, animate: t => { o.rotation.y = t * 0.2; o.position.y = 2.6 + Math.sin(t * 0.7) * 0.2 } })
  }
  out.forEach(s => { s.g.traverse(o => { if ((o as THREE.Mesh).isMesh) o.castShadow = true }) })
  return out.map(s => { const a = s.animate; return { ...s, animate: (t, n) => { light.emissiveIntensity = n * 1.5; a?.(t, n) } } })
}
