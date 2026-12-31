// Live: a diorama at eye level. Paper wings, grass in the wind, sky and light of the real hour.
import { biomeOf, type Biome } from '../lib/biome'
import * as THREE from 'three'
import { species } from '../lib/gamedata'
import { GREY, type Weather, type Daytime } from '../lib/time'
import { TINTS } from '../ui/tints'
import type { Spot } from '../lib/buildings'
import { colored, type Part } from './town'
import { Figure, FOLK, partsOf, grandstand, type Look } from './people'
import { furnish, hall, type Furnishing } from './interiors'
import { parts, type Hero } from './trainer'
import { treeGeo, mergeGeo } from './structures'
import { Hits, inPerson } from './hits'
import { Film } from './film'
import { Puppet, takeSheet, type Pose } from './puppets'

const C = (h: THREE.ColorRepresentation) => new THREE.Color(h)
const SKY: Record<Daytime, { up: string; down: string; sun: string; i: number; dir: [number, number, number]; ambient: number; ground: string; night: number }> = {
  morning: { up: '#6fb6e6', down: '#ffdcb8', sun: '#ffd9a8', i: 2.5, dir: [16, 9, 6], ambient: 1.3, ground: '#a8b48c', night: 0 },
  day: { up: '#2f9be0', down: '#cdeefa', sun: '#fff3da', i: 2.8, dir: [9, 17, 9], ambient: 1.35, ground: '#9fb78c', night: 0 },
  evening: { up: '#3c3f94', down: '#ff9a5f', sun: '#ff9a5a', i: 2.7, dir: [-17, 6, 3], ambient: 1.05, ground: '#84607a', night: 0.4 },
  night: { up: '#060d2a', down: '#2c4a92', sun: '#a9c4ff', i: 1.9, dir: [-8, 13, 7], ambient: 1.25, ground: '#1c2c5c', night: 1 },
}
// colours by season: ground, grass (three shades), foliage (three shades), hills
const STAG = [
  { ground: '#8fc862', grass: ['#7cc255', '#a8dc74', '#5fae4e'], leaf: ['#f3a5c2', '#fbcadb', '#e987ab'], hill: '#86c17c' },
  { ground: '#7dbb55', grass: ['#6fb84c', '#93cf5f', '#54a24f'], leaf: ['#6dba63', '#8acb6c', '#4f9f5c'], hill: '#74b67c' },
  { ground: '#d99c42', grass: ['#d98f35', '#eab655', '#bf6c2e'], leaf: ['#e2702c', '#f0a040', '#c94a2a'], hill: '#cf8a4d' },
  { ground: '#edf4fa', grass: ['#dfeaf3', '#f7fbfe', '#b7cfe0'], leaf: ['#f4f9fd', '#dbe8f2', '#c3d6e4'], hill: '#cbdcea' },
]
const rnd = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
const flower = () => { const s = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, q = 0.034 + 0.034 * Math.abs(Math.sin(a * 2.5)); if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q); else s.moveTo(q, 0) } return new THREE.ShapeGeometry(s) }
const sweet = (t: number) => t * t * (3 - 2 * t), narrow = (x: number) => Math.min(1, Math.max(0, x))
const mat = (c: THREE.ColorRepresentation, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, flatShading: true, ...o })
/** The small towns, where battles take place in the square among the houses and not among tall buildings. */
const TOWNS = new Set(['nuvema-town', 'accumula-town', 'striaton-city', 'nacrene-city', 'mistralton-city', 'icirrus-city', 'lacunosa-town', 'undella-town', 'anville-town'])
export interface Scenario { biome: Biome; season: number; daytime: Daytime; seed?: number; type?: number; weather: Weather; /** inside a building */ spot?: Spot; loc?: string; /** there is a battle here: the furniture moves further away */ battle?: boolean; /** the challenge everyone was waiting for: lights and cheering at full blast */ leader?: boolean }
interface Actor { p: Puppet; id: number; x: number; z: number; t: number; pose: Pose; vx: number; gone: number; base: number }
type Triple = [number, number, number]
interface Action { t: number; dur: number; f: (k: number, dt: number) => void; end?: () => void }

const DIR = new THREE.Vector3(), HERE = new THREE.Vector3()
export class LiveScene {
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(34, 1, 0.1, 260); r: THREE.WebGLRenderer; film: Film; pause = false; fixed = false; private world = new THREE.Group()
  private sun = new THREE.DirectionalLight(); private hemi = new THREE.HemisphereLight(); private hit = new THREE.PointLight('#fff', 0, 14, 1.3)
  private uT = { value: 0 }; private uClearing = { value: new THREE.Vector4(0, 0, 1.4, 1) }; private uShake = { value: new THREE.Vector4(0, 0, 1.2, 0) }
  private actors: Actor[] = []; private actions: Action[] = []; private air?: { o: THREE.Points; v: Float32Array; k: string }; private confetti: THREE.InstancedMesh; private confettiBits: { p: THREE.Vector3; v: THREE.Vector3; r: number; g: number; life: number }[] = []
  private tip = { x: 0, y: 0 }; private angle = 0; private angularV = 0; private up = 0; private view = { d: 9.4, h: 1.75, my: 1.25, x: 0, mx: 0 }; private destination = { ...this.view }; private shaken = 0
  private below = 0; private flashes = false; private hemi0 = 1; private flash = 0; onThunder: (() => void) | null = null; private liveScene = true; private t0 = 0; private t = 0; private slowly = 0; private dpr = 1; private w = 1; private h = 1; private tint = new THREE.Color(1, 1, 1); private reflection = false; private scenario?: Scenario; private animate: ((t: number) => void)[] = []; private M = new THREE.Matrix4(); private sphere: THREE.Group; private ruler = new THREE.Group()
  /** the room we are in, with those who work there; and those who came to visit */ furnishing: Furnishing | null = null; residents: Figure[] = []; private guests: Figure[] = []; private cheering: { value: number } | null = null; onTap: ((a: Actor) => void) | null = null
  hits: Hits; private shot: (Parameters<LiveScene['shoot']>[0] & { t: number }) | null = null; private pass: { p: THREE.Vector3; s: THREE.Vector3; r: number; f: number; t: number; dur: number } | null = null; private gaze = new THREE.Vector3(); private steps = new WeakMap<Figure, number>(); private roll = 0; private push = 0; private field = 1; private still = 0; private slowness = 1; private howLong = 0; private fov0 = 34
  constructor(private canvas: HTMLCanvasElement, private calm: boolean, effects: boolean) {
    this.r = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true })
    this.dpr = Math.min(devicePixelRatio || 1, 1.75); this.r.setPixelRatio(this.dpr); this.r.toneMapping = THREE.NeutralToneMapping; this.r.toneMappingExposure = 0.92; this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap
    const s = this.sun; s.castShadow = true; s.shadow.mapSize.set(1536, 1536); s.shadow.bias = -0.0008; s.shadow.normalBias = 0.04; Object.assign(s.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, afar: 60 }); s.target.position.set(0, 0, -2)
    this.scene.add(s, s.target, this.hemi, this.hit, this.world, this.ruler)
    this.confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.09), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 140); this.confetti.frustumCulled = false; this.confetti.setColorAt(0, C('#fff')); this.scene.add(this.confetti)
    for (let i = 0; i < 140; i++) { this.confettiBits.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: Math.random() * 6, g: 1, life: 0 }); this.confetti.setMatrixAt(i, this.M.makeScale(0, 0, 0)) }
    this.hits = new Hits((d, f, end) => this.act(d, f, end)); this.scene.add(this.hits.g)
    this.sphere = this.createBall(); this.sphere.visible = false; this.scene.add(this.sphere)
    this.film = new Film(this.r, this.scene, this.cam); this.film.isOn = effects
    let down: number | null = null, x0 = 0, from = [0, 0, 0]
    canvas.addEventListener('pointerdown', e => { down = e.pointerId; x0 = e.clientX; from = [e.clientX, e.clientY, performance.now()]; canvas.setPointerCapture(e.pointerId) })
    canvas.addEventListener('pointermove', e => { const b = canvas.getBoundingClientRect(); this.tip = { x: ((e.clientX - b.left) / b.width) * 2 - 1, y: ((e.clientY - b.top) / b.height) * 2 - 1 }; if (down === e.pointerId) { this.angularV -= (e.clientX - x0) * 0.0042; x0 = e.clientX } })
    const up = () => { down = null }; canvas.addEventListener('pointerup', e => { up(); if (this.onTap && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 8 && performance.now() - from[2] < 450) { const a = this.whoseTurn(e.clientX, e.clientY); if (a) this.onTap(a) } }); canvas.addEventListener('pointercancel', up)
    requestAnimationFrame(this.turn)
  }

  // ── scenery ────────────────────────────────────────────────────────
  prepare(s: Scenario) {
    this.scenario = s; this.emptyOut(); this.world.position.z = s.battle && s.spot && s.spot !== 'gym' ? -1.5 : 0; this.scene.background = null; if (s.spot && s.spot !== 'gym') { this.room(s, s.spot); return }
    const c = SKY[s.daytime], r = rnd(1000 + (s.seed ?? 1) * 97), st = STAG[s.season], shut = ['cave', 'crystals', 'tower', 'ruin', 'gym', 'highrise'].includes(s.biome)
    const g = this.world, addMesh = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, shades = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = shades; o.receiveShadow = shades; g.add(o); return o }
    const above = C(shut ? { cave: '#1a1c2c', crystals: '#0b1a3a', tower: '#1f2036', ruin: '#3a2a22', gym: '#5d6c92', highrise: '#241a30' }[s.biome as 'cave'] : c.up), below = C(shut ? { cave: '#4a4a5e', crystals: '#1e5f9c', tower: '#5a5878', ruin: '#a8743e', gym: '#b9c4dc', highrise: '#6b4a68' }[s.biome as 'cave'] : s.biome === 'desert' && c.night < 0.3 ? '#ffe2b0' : c.down)
    const gr = shut ? 0 : GREY[s.weather], leaden = C(s.weather === 'sand' ? '#c99a58' : s.weather === 'snow' ? '#c3d3e4' : s.weather === 'fog' ? '#cfd9df' : '#66788e').multiplyScalar(1 - c.night * 0.82); above.lerp(leaden, gr); below.lerp(leaden.clone().lerp(C('#ffffff'), 0.25 * (1 - c.night)), gr * 0.85); this.flashes = !shut && s.weather === 'storm'
    this.scene.fog = new THREE.Fog(below, s.biome === 'gym' ? 20 : shut ? 9 : s.weather === 'fog' ? 5 : 20 - gr * 9, s.biome === 'gym' ? 60 : shut ? 34 : s.weather === 'fog' ? 30 : s.weather === 'sand' ? 40 : 88 - gr * 26)
    // graded sky with sun or moon and stars
    const cm = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: above }, b: { value: below }, n: { value: shut ? 0 : c.night * (1 - gr) }, s: { value: new THREE.Vector3(...c.dir).setZ(-Math.abs(c.dir[2]) - 14).normalize() }, d: { value: C(c.sun) }, v: { value: shut ? 0 : 1 - gr }, uT: this.uT }, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'uniform vec3 a, b, s, d; uniform float n, v, uT; varying vec3 p; float h(vec3 q){return fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5);} void main(){ vec3 q = normalize(p); float y = clamp(q.y * 1.7 + .02, 0., 1.); vec3 c = mix(b, a, pow(y, .62)); float k = dot(q, s); c += v * d * (smoothstep(.9965, .998, k) * (1.6 - n * .3) + pow(max(k, 0.), 60.) * .35 + pow(max(k, 0.), 7.) * .16); vec3 g = floor(q * 95.); float r = h(g); vec3 f = fract(q * 95.) - .5; c += n * step(.9915, r) * smoothstep(.34, .0, length(f)) * (.7 + .5 * sin(uT * 2. + r * 900.)) * smoothstep(.02, .3, q.y) * 1.5; gl_FragColor = vec4(c, 1.); }' })
    const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 20), cm); skyMesh.renderOrder = -5; g.add(skyMesh)
    this.sun.color.set(shut ? { cave: '#ffd9a8', crystals: '#8fd2ff', tower: '#cdd6ff', ruin: '#ffcf8a', gym: '#ffffff', highrise: '#ffe6cf' }[s.biome as 'cave'] : c.sun); this.sun.intensity = shut ? 2.1 : c.i * (1 - gr * 0.62); if (gr) this.sun.color.lerp(C('#dfe8f2'), gr * 0.7); this.sun.position.fromArray(shut ? [5, 15, 7] : c.dir).add(this.sun.target.position)
    this.hemi.color.copy(above).lerp(C('#ffffff'), shut ? 0.25 : 0.62 - c.night * 0.45); this.hemi.groundColor.set(shut ? below : c.ground); this.hemi.intensity = this.hemi0 = shut ? 1.5 : c.ambient * (1 + gr * 0.18)
    this.tint.copy(this.sun.color).lerp(C('#ffffff'), 0.55).multiplyScalar((shut ? 1.02 : 1.12 - c.night * 0.34) * (1 - gr * 0.14)); this.reflection = s.biome === 'sea'; this.r.toneMappingExposure = { gym: 0.86, highrise: 0.95 }[s.biome as 'gym'] ?? (shut ? 1.1 : s.season === 3 ? 1 : 1.16)
    this.film.tune({ focus: [0.5, 0.5], amplitude: [0.62, 0.36], blur: 1, saturate: 1.12, glow: s.biome === 'gym' ? 0.1 : shut ? 0.4 : 0.07 + c.night * 0.36, threshold: s.biome === 'gym' ? 1.5 : shut ? 0.9 : 1.6 - c.night * 0.8, vignette: shut ? 0.5 : 0.3 + c.night * 0.15 })

    // wings: cut-out hills, paler and paler towards the horizon
    const layerOf = (z: number, tall: number, wave: number, col: THREE.Color, tooth = 0) => {
      const sh = new THREE.Shape(), L = Math.abs(z) * 1.6 + 26, N = 70, f = r() * 50; sh.moveTo(-L, -3)
      for (let i = 0; i <= N; i++) { const x = -L + (2 * L * i) / N, k = Math.abs(x) < 7 ? 0.72 : 1; sh.lineTo(x, (tall * (0.55 + 0.45 * Math.sin(x * wave + f) * Math.sin(x * wave * 0.43 + f * 2)) + (tooth ? ((i * 7919) % 5) * tooth : 0)) * k) } sh.lineTo(L, -3)
      const o = addMesh(new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false }), mat(col), 0, 0, z, false); o.receiveShadow = true
    }
    const farAway = (hex: string, k: number) => C(hex).lerp(below, k)
    if (!shut) {
      if (s.biome === 'desert') { [[-13, 1.2, 0.2, 0.1], [-22, 2.6, 0.13, 0.28], [-36, 5, 0.09, 0.5], [-56, 9, 0.06, 0.72]].forEach(([z, a, o, k]) => layerOf(z, a, o, farAway('#e2b368', k))) }
      else if (s.biome === 'city' && TOWNS.has(s.loc ?? '')) this.town(g, r, c.night, st, farAway, s.season === 3)
      else if (s.biome === 'city') { [[-15, 4.5, 0.1], [-26, 9, 0.32], [-42, 17, 0.56]].forEach(([z, a, k], j) => { const sh = new THREE.Group(); for (let i = 0; i < 26; i++) { const x = (i - 13) * (2.6 + j * 1.5) + r() * 1.3, h = a * (0.45 + r() * 0.75), w = 1.7 + r() * 1.5 + j; if (Math.abs(x) < 2.4 - j * 0.5) continue; const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1.6).translate(0, h / 2, 0), this.wall(farAway(['#f0e2d2', '#c9d6ea', '#f3cdbb', '#dfe6ee', '#cfe2d6'][i % 5], k), c.night, 1 - k * 0.6)); o.position.set(x, 0, z + r() * 2); o.castShadow = o.receiveShadow = j < 1; sh.add(o) } g.add(sh) }) }
      else if (s.biome === 'sea') { [[-46, 5, 0.09, 0.55], [-64, 9, 0.06, 0.76]].forEach(([z, a, o, k]) => layerOf(z, a, o, farAway(st.hill, k))) }
      else { [[-12, 1.5, 0.27, 0.06], [-19, 3, 0.19, 0.24], [-30, 5.6, 0.12, 0.46], [-48, 10, 0.075, 0.68], [-70, 17, 0.05, 0.82]].forEach(([z, a, o, k]) => layerOf(z, a * (s.biome === 'forest' ? 1.35 : 1), o, farAway(st.hill, k))) }
      const nm = new THREE.MeshBasicMaterial({ color: C('#ffffff').lerp(below, 0.3 + c.night * 0.5), fog: false, transparent: true, opacity: 0.92 }), nu: [THREE.Mesh, number][] = [] // cut-out clouds
      for (let i = 0; i < 7; i++) { const sh = new THREE.Shape(), L = 5 + r() * 6; sh.moveTo(-L, 0); for (let k = 0; k < 6; k++) { const x = -L + (2 * L * (k + 1)) / 6; sh.quadraticCurveTo(x - L / 6, 1.4 + Math.sin((k + 0.5) * 0.6) * 3 * (0.6 + r() * 0.6), x, k === 5 ? 0 : 0.9) } const o = new THREE.Mesh(new THREE.ShapeGeometry(sh), nm); o.position.set((r() - 0.5) * 110, 17 + r() * 17, -66 - i * 2); g.add(o); nu.push([o, 0.3 + r() * 0.5]) }
      this.animate.push(t => nu.forEach(([o, v], i) => { o.position.x = ((((o.userData.x ??= o.position.x) + t * v + 70) % 140) + 140) % 140 - 70 + i * 0 }))
    }
    // ground
    const col = { meadow: st.ground, forest: C(st.ground).multiplyScalar(0.82), cave: '#6c6880', crystals: '#2d4f86', desert: '#e9bd6e', sea: '#2f9fd0', city: '#d5d9dc', tower: '#77748f', ruin: '#c08a4c', gym: '#aab4c2', highrise: '#cfc3cf' }[s.biome]
    if (s.biome === 'sea') {
      const m = mat(C(col).lerp(below, 0.12), { flatShading: false, roughness: 0.4 }); m.onBeforeCompile = sh => { sh.uniforms.uT = this.uT; sh.uniforms.uN = { value: c.night }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vQ = (modelMatrix * vec4(position,1.)).xyz;')
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ; uniform float uT, uN; float hq(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float rq(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hq(i),hq(i+vec2(1,0)),f.x),mix(hq(i+vec2(0,1)),hq(i+vec2(1,1)),f.x),f.y);}')
          .replace('#include <color_fragment>', '#include <color_fragment>\n vec2 u = vQ.xz * vec2(.55, 1.5); float o = rq(u + vec2(uT * .3, uT * .22)) * .6 + rq(u * 2.3 - vec2(uT * .35, 0.)) * .4; diffuseColor.rgb *= .78 + .42 * o; float d = length(vQ.xz); float an = smoothstep(.75, 1., sin(d * 5.2 - uT * 2.6)) * smoothstep(4.4, 1., d) * step(.9, d); float cr = smoothstep(.7, .78, o) * .55; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), max(an * .7, cr) * (1. - uN * .55));')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { vec2 q = vQ.xz * vec2(3.2, 6.); float h = hq(floor(q)); totalEmissiveRadiance += vec3(1.,.95,.82) * step(.93, h) * pow(max(0., sin(uT * 2.4 + h * 700.)), 10.) * 1.5 * smoothstep(9., 0., abs(vQ.x + 2.)); }') }
      const a = addMesh(new THREE.PlaneGeometry(220, 220).rotateX(-Math.PI / 2), m, 0, 0, 0, false); a.receiveShadow = true
      for (let i = 0; i < 9; i++) { const x = (i % 2 ? 1 : -1) * (5 + r() * 12), h = 0.7 + r() * 2.8; addMesh(new THREE.IcosahedronGeometry(1, 0).scale(0.9 + r(), h, 0.9 + r()), mat(C('#8d94a5').lerp(below, 0.12)), x, h * 0.2, -5 - r() * 20) }
    } else {
      const pg = new THREE.PlaneGeometry(130, 110, 90, 80).rotateX(-Math.PI / 2), pp = pg.attributes.position, cc: number[] = [], b = C(col as string)
      for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), z = pp.getZ(i), d = Math.hypot(x, z), k = narrow((d - 4) / 10), n = Math.sin(x * 0.6 + r() * 0.2) * Math.sin(z * 0.5) ; if (!shut && s.biome !== 'city') pp.setY(i, n * 0.4 * k + (s.biome === 'desert' ? Math.sin(x * 0.25 + z * 0.4) * 0.7 * k : 0)); const q = 0.9 + r() * 0.16; cc.push(b.r * q, b.g * q, b.b * q) }
      pg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); pg.computeVertexNormals(); addMesh(pg, mat('#ffffff', { vertexColors: true, flatShading: s.biome !== 'city' }), 0, 0, -30).castShadow = false
    }
    // grass
    const dense = { meadow: 1, forest: 0.7, desert: 0.05, city: 0 }[s.biome as 'meadow'] ?? 0
    if (dense) {
      const n = Math.round((innerWidth < 900 ? 4200 : 8200) * dense * (s.season === 3 ? 0.42 : 1)), blade = new THREE.BufferGeometry(); blade.setAttribute('position', new THREE.Float32BufferAttribute([-0.045, 0, 0, 0.045, 0, 0, -0.032, 0.5, 0.02, 0.045, 0, 0, 0.032, 0.5, 0.02, -0.032, 0.5, 0.02, -0.032, 0.5, 0.02, 0.032, 0.5, 0.02, 0, 1, 0.09], 3)); blade.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: 27 }, (_, i) => (i % 3 === 1 ? 1 : i % 3 === 2 ? 0.25 : 0)), 3))
      const m = mat('#ffffff', { side: THREE.DoubleSide, flatShading: false }); m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uT: this.uT, uClearing: this.uClearing, uShake: this.uShake }); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; uniform vec4 uClearing, uShake; varying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\n { vec3 b = instanceMatrix[3].xyz; float y2 = position.y * position.y; vY = position.y; float v = sin(uT * 1.6 + b.x * .55 + b.z * .4) * .6 + sin(uT * 3.7 + b.x * 1.9) * .22; vec2 d = b.xz - uClearing.xy; float l = length(d); float a = smoothstep(uClearing.z, uClearing.z * .35, l) * uClearing.w; float f = smoothstep(uShake.z, 0., length(b.xz - uShake.xy)) * uShake.w; mat3 inv = transpose(mat3(instanceMatrix)); vec3 w = vec3(v * .24 + d.x / max(l, .1) * a * .9 + sin(uT * 31. + b.x * 9.) * f * .34, 0., v * .1 + d.y / max(l, .1) * a * .9); transformed += normalize(inv * w + 1e-5) * length(w) * y2; transformed.y *= 1. - a * .72; }'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= .66 + .52 * vY;') }
      const e = new THREE.InstancedMesh(blade, m, n), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), co = new THREE.Color(); e.frustumCulled = false; e.receiveShadow = true
      for (let i = 0; i < n; i++) { const nearbyOne = i < n * 0.8, z = nearbyOne ? 5.6 - Math.pow(r(), 0.85) * 15 : -9 - r() * 12, x = (r() - 0.5) * (nearbyOne ? 13 + Math.abs(z) * 1.3 : 46), path = Math.abs(x - Math.sin(z * 0.3) * 1.2) < 0.9 && z < -2.4, h = (0.34 + r() * 0.42) * (path ? 0.25 : 1) * (z > 3 ? 1.35 : 1); e.setMatrixAt(i, this.M.compose(new THREE.Vector3(x, -0.02, z), q.setFromAxisAngle(Y, r() * 6.28), new THREE.Vector3(0.9 + r() * 0.6, h, 1))); e.setColorAt(i, s.biome === 'desert' ? co.set('#b9a24f') : co.set(st.grass[Math.floor(r() * 3)]).multiplyScalar(0.92 + r() * 0.2)) }
      g.add(e)
      if (s.season < 2) { const f = new THREE.InstancedMesh(flower(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 90); for (let i = 0; i < 90; i++) { const z = 1.6 - r() * 12; f.setMatrixAt(i, this.M.compose(new THREE.Vector3((i % 2 ? 1 : -1) * (1.5 + r() * 8), 0.4 + r() * 0.22, z), q.setFromEuler(new THREE.Euler(-0.9 + r() * 0.6, r() - 0.5, 0)), new THREE.Vector3(1, 1, 1))); f.setColorAt(i, co.set(['#ffffff', '#ffd84f', '#ff8fb0', '#a9b8ff'][i % 4]).multiplyScalar(1 - c.night * 0.6)) } g.add(f) }
    }
    // trees, trunks and foliage
    if (s.biome === 'meadow' || s.biome === 'forest' || s.biome === 'city') {
      const avenue = s.biome === 'city', n = s.biome === 'forest' ? 46 : avenue ? 12 : 20, mm = mat('#ffffff'), ti = new THREE.InstancedMesh(treeGeo(), mm, n), co = new THREE.Color(); ti.castShadow = ti.receiveShadow = true; ti.frustumCulled = false
      mm.onBeforeCompile = sh => { sh.uniforms.uT = this.uT; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.x += sin(uT * 1.2 + instanceMatrix[3].x) * position.y * position.y * .012;') }
      for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, z = -3.4 - r() * 17, x = side * (3.9 + r() * (s.biome === 'forest' ? 9 : 15) + Math.abs(z) * 0.12), k = avenue ? 1.5 + r() * 0.5 : 1.9 + r() * 1.7; ti.setMatrixAt(i, this.M.compose(avenue ? new THREE.Vector3(side * 6.1, 0, 0.5 - Math.floor(i / 2) * 2.9) : new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6), new THREE.Vector3(k, k * (1 + r() * 0.5), k))); ti.setColorAt(i, co.set(st.leaf[Math.floor(r() * 3)])) } g.add(ti)
      if (s.biome === 'forest') {
        for (let i = 0; i < 9; i++) { const x = (i % 2 ? 1 : -1) * (3.2 + r() * 5), z = -1 - r() * 9, w = 0.28 + r() * 0.3; addMesh(new THREE.CylinderGeometry(w * 0.8, w * 1.25, 14, 7).translate(0, 7, 0), mat(C('#6b4d42').lerp(below, 0.1)), x, 0, z).rotation.z = (r() - 0.5) * 0.08 }
        const lm = new THREE.MeshBasicMaterial({ color: C(c.sun), transparent: true, opacity: 0.09 - c.night * 0.04, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), does: THREE.Mesh[] = []
        for (let i = 0; i < 6; i++) { const o = new THREE.Mesh(new THREE.PlaneGeometry(1 + r() * 1.4, 16), lm); o.position.set(-6 + i * 2.5 + r(), 5.4, -2.5 - r() * 5); o.rotation.z = -0.42; g.add(o); does.push(o) } this.animate.push(t => does.forEach((o, i) => { o.scale.x = 1 + Math.sin(t * 0.4 + i * 1.9) * 0.35 }))
      }
    }
    if (s.biome === 'desert') { for (let i = 0; i < 9; i++) { const x = (i % 2 ? 1 : -1) * (3.6 + r() * 9), z = -2.5 - r() * 12, h = 0.8 + r() * 3.4; addMesh(new THREE.CylinderGeometry(0.42, 0.5, h, 8).translate(0, h / 2, 0), mat('#d9a95f'), x, -0.1, z).rotation.z = (r() - 0.5) * 0.3; if (r() > 0.5) addMesh(new THREE.BoxGeometry(1.3, 0.34, 1.3), mat('#e7bd76'), x, h, z) } }
    if (s.biome === 'cave' || s.biome === 'crystals') {
      const rock = mat(s.biome === 'cave' ? '#5d5a73' : '#2f4a7c'), lu = s.biome === 'cave' ? '#ffb35c' : '#5cc8ff', cr = mat(lu, { emissive: C(lu), emissiveIntensity: 1.5 }), fly: THREE.Mesh[] = []
      for (let i = 0; i < 46; i++) { const down = i % 2, x = (r() - 0.5) * 30, z = -1.5 - r() * 17, h = 1 + r() * 4.2; if (!down && Math.abs(x) < 3.2) continue; const o = addMesh(new THREE.ConeGeometry(0.35 + r() * 0.75, h, 6), rock, x, down ? 9.2 - h / 2 - r() : h / 2 - 0.1, z); if (down) o.rotation.x = Math.PI }
      for (const side of [-1, 1]) for (let i = 0; i < 8; i++) addMesh(new THREE.IcosahedronGeometry(2.3 + r() * 1.6, 0), rock, side * (7.4 + r() * 3), r() * 6, 2 - i * 2.8)
      for (let i = 0; i < (s.biome === 'crystals' ? 26 : 10); i++) { const x = (r() - 0.5) * 17, z = -1.8 - r() * 13; if (Math.abs(x) < 2.3) continue; const k = 0.22 + r() * 0.55, up = s.biome === 'crystals' && i % 2; const o = addMesh(new THREE.OctahedronGeometry(k).scale(0.62, 1.5, 0.62), cr, x, up ? 1.6 + r() * 3 : k * 0.9, z, false); o.rotation.set((r() - 0.5) * 0.7, r() * 3, (r() - 0.5) * 0.7); if (up) fly.push(o) }
      const pl = new THREE.PointLight(lu, 26, 17, 1.6); pl.position.set(-4, 2, -4); const p2 = pl.clone(); p2.position.set(4.6, 1.6, -6); g.add(pl, p2); this.animate.push(t => { fly.forEach((o, i) => { o.position.y += Math.sin(t * 0.9 + i * 1.7) * 0.003; o.rotation.y = t * 0.3 + i }); pl.intensity = 24 + Math.sin(t * 2.3) * 4 })
    }
    if (s.biome === 'city') { for (const side of [-1, 1]) for (let i = 0; i < 4; i++) { const x = side * 4.3, z = 1.5 - i * 4.4; addMesh(new THREE.CylinderGeometry(0.05, 0.07, 3.3, 6).translate(0, 1.65, 0), mat('#3b4553'), x, 0, z); addMesh(new THREE.OctahedronGeometry(0.21), mat('#fff0c8', { emissive: C('#ffbf5e'), emissiveIntensity: c.night > 0.3 ? 3.2 : 0.1 }), x, 3.45, z, false); if (c.night > 0.3 && i < 2) { const p = new THREE.PointLight('#ffbd66', 13, 9, 1.7); p.position.set(x, 3.2, z); g.add(p) } } for (let i = -9; i < 4; i++) addMesh(new THREE.BoxGeometry(1.5, 0.02, 0.36), mat('#f3f6f9'), 0, 0.012, i * 1.9, false).receiveShadow = true }
    if (s.biome === 'tower' || s.biome === 'ruin' || s.biome === 'highrise') {
      const pi = mat({ tower: '#8c8aa6', ruin: '#c58f52', highrise: '#efe6ee' }[s.biome as 'tower']), ba = mat({ tower: '#5f5d7a', ruin: '#8f6236', highrise: '#8b5f80' }[s.biome as 'tower']), fi = mat('#ffe2a0', { emissive: C(s.biome === 'tower' ? '#9fb4ff' : '#ffa53d'), emissiveIntensity: 3 }), fires: THREE.Mesh[] = []
      for (const side of [-1, 1]) for (let i = 0; i < 7; i++) { const x = side * (4.1 + (i % 2) * 0.2), z = 2 - i * 3; const routeLine = s.biome === 'ruin' && r() > 0.6; addMesh(new THREE.CylinderGeometry(0.46, 0.52, routeLine ? 2 + r() * 2 : 9, 10).translate(0, routeLine ? 1.2 : 4.5, 0), pi, x, 0, z); addMesh(new THREE.BoxGeometry(1.35, 0.4, 1.35), ba, x, 0.2, z); fires.push(addMesh(new THREE.OctahedronGeometry(0.15).scale(1, 1.8, 1), fi, x - side * 0.85, 1.35, z, false)) }
      addMesh(new THREE.BoxGeometry(24, 11, 0.6), ba, 0, 5.5, -19); addMesh(new THREE.BoxGeometry(3.3, 0.04, 26), mat({ tower: '#474566', ruin: '#a56f38', highrise: '#b3324a' }[s.biome as 'tower']), 0, 0.02, -7, false).receiveShadow = true
      const p = new THREE.PointLight(s.biome === 'tower' ? '#a9baff' : '#ffb35c', 30, 18, 1.5); p.position.set(0, 4, -8); g.add(p); this.animate.push(t => fires.forEach((o, i) => { o.scale.y = 1 + Math.sin(t * 9 + i * 2) * 0.16 }))
    }
    if (s.biome === 'gym') {
      const tc = C(TINTS[s.type ?? 0]); addMesh(new THREE.RingGeometry(2.7, 2.82, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: tc }), 0, 0.02, 0, false); addMesh(new THREE.RingGeometry(5.9, 6.05, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 0, 0.018, 0, false); addMesh(new THREE.BoxGeometry(11.8, 0.02, 0.12), new THREE.MeshBasicMaterial({ color: tc }), 0, 0.02, 0, false)
      this.cheering = grandstand(g, tc, r, this.uT, innerWidth < 900).cheering; if (s.loc) hall(s.loc, g, r, this.animate)
      for (const x of [-5.5, 5.5]) { const l = new THREE.SpotLight(s.leader ? C('#ffffff').lerp(tc, 0.35) : '#ffffff', s.leader ? 150 : 70, 26, s.leader ? 0.34 : 0.42, 0.6, 1.5); l.position.set(x, 11, 4); l.target.position.set(-x * 0.35, 0, -0.5); g.add(l, l.target) } const row = new THREE.PointLight('#fff1da', s.leader ? 26 : 46, 17, 1.3); row.position.set(0, 7.5, -4); g.add(row)
    }
    this.createAir(s, shut, c.night)
  }
  private wall(col: THREE.Color, night: number, strength: number) { // fronts with windows, lit when it gets dark
    const m = mat(col, { flatShading: false }); m.onBeforeCompile = sh => { sh.uniforms.uN = { value: night * strength }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ; varying vec3 vN2;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vQ = (modelMatrix * vec4(position,1.)).xyz; vN2 = normal;')
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ, vN2; uniform float uN;').replace('#include <color_fragment>', '#include <color_fragment>\n vec2 u = vec2(abs(vN2.x) > .5 ? vQ.z : vQ.x, vQ.y) / vec2(.62, .8), q = fract(u); float fi = step(abs(vN2.y), .5) * step(.24, q.x) * step(q.x, .76) * step(.28, q.y) * step(q.y, .78), ac = step(.45, fract(sin(dot(floor(u), vec2(41.3, 289.1))) * 45758.5)); diffuseColor.rgb *= 1. - .22 * fi * (1. - uN);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1., .72, .34) * fi * ac * uN * 1.5;') }
    return m
  }
  /** A village square: two rows of gabled houses with lit panes in the evening, the hills behind, and people stopping to watch. */
  private town(g: THREE.Group, r: () => number, night: number, st: { leaf: string[] }, farAway: (c: string, k: number) => THREE.Color, snow: boolean) {
    for (const [z, h, k] of [[-46, 7, 0.45], [-34, 4.6, 0.25]]) for (let i = 0; i < 9; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(9 + r() * 5, h * (0.6 + r() * 0.6), 5), new THREE.MeshStandardMaterial({ color: farAway(st.leaf[i % st.leaf.length], k), roughness: 1 })); o.position.set((i - 4) * 10 + r() * 4, -0.4, z); g.add(o) }
    const P: Part[] = [], V: Part[] = [], walls = ['#fbeed8', '#f6dfc6', '#e9f0ee', '#f8e6e0', '#fff6e6'], roofs = ['#c8553d', '#3f7fa8', '#5d9a6a', '#d08a3c', '#8a5f8f']
    for (const [z, n, step] of [[-11.5, 8, 4.9], [-18, 10, 5.6]]) for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * step + (r() - 0.5) * 0.7, w = 3.1 + r() * 0.8, h = 2.1 + r() * 1.1 + (z < -15 ? 1.2 : 0), d = 2.8, f = z + d / 2, up = 1.2 + r() * 0.5, m = walls[Math.floor(r() * 5)], te = C(roofs[Math.floor(r() * 5)]).lerp(C('#ffffff'), snow ? 0.72 : 0).getStyle(), mo = (q: THREE.BufferGeometry, X: number, Y: number, Z = 0) => q.translate(x + X, Y, f + Z), boxGeo = (a: number, b: number, e: number) => new THREE.BoxGeometry(a, b, e)
      const fr = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, up)]); P.push([mo(boxGeo(w, h, d), 0, h / 2, -d / 2), m], [new THREE.ExtrudeGeometry(fr, { depth: d, bevelEnabled: false }).translate(x, h, z - d / 2), m], [mo(boxGeo(w + 0.08, 0.34, d + 0.08), 0, 0.17, -d / 2), '#b9a58e']); const a = Math.atan2(up, w / 2), L = Math.hypot(up, w / 2) + 0.36
      for (const l of [-1, 1]) P.push([boxGeo(L, 0.16, d + 0.6).translate(0, 0.08, 0).rotateZ(-l * a).translate(x + l * (w / 4 + 0.13), h + up / 2 - 0.13, z), te]); P.push([boxGeo(0.42, 1.1, 0.42).translate(x + w * 0.26, h + up * 0.72, z - 0.5), '#b98f78'], [mo(boxGeo(0.86, 1.52, 0.1), -w * 0.2, 0.76, 0.03), '#ffffff'], [mo(boxGeo(0.68, 1.42, 0.1), -w * 0.2, 0.71, 0.06), te], [mo(new THREE.SphereGeometry(0.05, 8, 6), -w * 0.2 + 0.24, 0.7, 0.13), '#ffe08a'], [mo(boxGeo(1.1, 0.1, 0.5), -w * 0.2, 1.66, 0.22), te])
      for (const [X, Y] of [[w * 0.24, 1.15], ...(h > 2.6 ? [[-w * 0.2, h - 0.5], [w * 0.24, h - 0.5]] : [])]) { P.push([mo(boxGeo(0.94, 0.88, 0.08), X, Y, 0.02), '#ffffff'], [mo(boxGeo(0.06, 0.74, 0.04), X, Y, 0.09), '#ffffff'], [mo(boxGeo(0.78, 0.06, 0.04), X, Y, 0.09), '#ffffff'], [mo(boxGeo(0.98, 0.18, 0.24), X, Y - 0.5, 0.1), '#8a5a3c']); V.push([mo(boxGeo(0.78, 0.72, 0.03), X, Y, 0.07), '#ffffff']); for (let q = -2; q < 3; q++) P.push([mo(new THREE.SphereGeometry(0.1, 7, 5), X + q * 0.19, Y - 0.37, 0.16), ['#ee6d92', '#ffd34d', '#ffffff'][(q + 2 + i) % 3], true]) }
    }
    const o = new THREE.Mesh(colored(P), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })); o.castShadow = o.receiveShadow = true; g.add(o, new THREE.Mesh(colored(V), new THREE.MeshStandardMaterial({ vertexColors: true, color: night > 0.3 ? '#ffd98a' : '#a9d3ea', roughness: 0.2, emissive: C('#ffb84d'), emissiveIntensity: night > 0.3 ? 1.1 : 0 })))
    for (const [i, x] of [-5.3, -3.9, 0.9, 5.2].entries()) { const f = new Figure(partsOf(FOLK[Math.floor(r() * FOLK.length)])); f.g.position.set(x, 0, -7.4 - (i % 2) * 0.7); f.heading = f.g.rotation.y = -x * 0.07; this.scene.add(f.g); this.residents.push(f) }
  }
  /** A furnished interior, with the light of that hour. */
  private room(s: Scenario, spot: Exclude<Spot, 'gym'>) {
    const A = furnish(spot, this.world, { season: s.season, daytime: s.daytime, weather: s.weather, loc: s.loc ?? '', wide: this.w / this.h }, rnd(1000 + (s.seed ?? 1) * 97), this.animate), l = A.light; this.furnishing = A; this.flashes = false; this.reflection = false
    this.scene.background = C(A.background); this.scene.fog = new THREE.Fog(A.background, 18, 40); this.sun.color.set(l.sun); this.sun.intensity = l.i; this.sun.position.set(4.5, 13, 9).add(this.sun.target.position); this.hemi.color.set(l.ambient); this.hemi.groundColor.set(l.down); this.hemi.intensity = this.hemi0 = l.ai; this.tint.set(l.sun).lerp(C('#ffffff'), 0.6).multiplyScalar(1.04); this.r.toneMappingExposure = l.exposure
    this.film.tune({ focus: [0.5, 0.5], amplitude: [0.7, 0.42], blur: 0.6, saturate: 1.08, glow: 0.12, threshold: 1.4, vignette: 0.28 })
    for (const x of A.folk) { const f = new Figure(partsOf(x.a)); f.g.position.set(x.x, x.y ?? 0, x.z + this.world.position.z); f.g.scale.setScalar(x.s ?? 1); f.heading = f.g.rotation.y = x.heading; this.scene.add(f.g); this.residents.push(f) }
    this.createAir({ ...s, biome: 'highrise' }, true, 0)
  }
  private createAir(s: Scenario, shut: boolean, night: number) {
    const k = shut ? (s.biome === 'crystals' ? 'sparkles' : 'dust') : s.weather === 'sand' || s.weather === 'snow' ? s.weather : s.weather === 'rain' || s.weather === 'storm' ? 'rain' : s.biome === 'desert' ? 'dust' : s.biome === 'sea' ? 'splashes' : s.season === 1 ? (night > 0.3 ? 'fireflies' : 'pollen') : s.season === 0 ? 'petals' : 'leaves'
    const n = { rain: 900, snow: 620, sand: 380 }[k as 'snow'] ?? 170, p = new Float32Array(n * 3), v = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * 22; p[i * 3 + 1] = Math.random() * 9; p[i * 3 + 2] = 5 - Math.random() * 16; v[i] = Math.random() }
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; const x = cv.getContext('2d')!, roundOne = ['fireflies', 'sparkles', 'pollen', 'dust', 'splashes', 'snow', 'sand'].includes(k)
    if (roundOne) { const q = x.createRadialGradient(16, 16, 0, 16, 16, 15); q.addColorStop(0, '#fff'); q.addColorStop(0.35, '#ffffffcc'); q.addColorStop(1, '#fff0'); x.fillStyle = q; x.fillRect(0, 0, 32, 32) } else { x.fillStyle = '#fff'; x.beginPath(); k === 'rain' ? x.ellipse(16, 16, 1.5, 15, -0.08, 0, 7) : x.ellipse(16, 16, 14, 8, 0.6, 0, 7); x.fill() }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const shines = k === 'fireflies' || k === 'sparkles'
    const o = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, size: { fireflies: 0.17, sparkles: 0.13, pollen: 0.07, dust: 0.06, splashes: 0.05, snow: 0.17, sand: 0.06, rain: 0.62, petals: 0.17, leaves: 0.21 }[k], color: C({ fireflies: '#eaff7a', sparkles: '#7fdcff', pollen: '#fff6c9', dust: '#ffe9c4', splashes: '#ffffff', snow: '#ffffff', sand: '#f7d79a', rain: '#e6f1ff', petals: '#ffb7cf', leaves: '#e8823a' }[k]!).multiplyScalar(shines ? 2.6 : 1 - night * 0.45), blending: shines ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: 0.9 })); o.frustumCulled = false; this.world.add(o); this.air = { o, v, k }
  }
  private createBall() { // folded ball: half blue, half white, a dark band
    const g = new THREE.Group(), f = (a: number, b: number, c: string) => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 5, 0, 6.2832, a, b), mat(c)); o.castShadow = true; g.add(o) }
    f(0, 1.45, '#0a63cf'); f(1.45, 0.24, '#11151b'); f(1.69, 1.45, '#ffffff'); const d = new THREE.Mesh(new THREE.OctahedronGeometry(0.075), mat('#ffd34d', { emissive: C('#ffb300'), emissiveIntensity: 0.4 })); d.position.z = 0.24; g.add(d); return g
  }
  private emptyOut() { this.residents.forEach(f => f.toss()); this.residents = []; this.furnishing = null; this.cheering = null; this.animate = []; this.air = undefined; this.world.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose(); for (const x of [m.material].flat()) if (x) { (x as THREE.PointsMaterial).map?.dispose(); x.dispose() } }); this.world.clear() }

  // ── actors ─────────────────────────────────────────────────────────
  async enter(id: number, o: { x?: number; z?: number; tall?: number; pose?: Pose; network: boolean; mode?: 'leap' | 'instantly' | 'cala'; mirror?: boolean }): Promise<Actor> {
    const f = await takeSheet(id, o.network, o.pose ?? 'inFront'), p = new Puppet(f, o.tall ?? this.height(id)), a: Actor = { p, id, x: o.x ?? 0, z: o.z ?? 0, t: Math.random() * 6, pose: o.pose ?? 'inFront', vx: 0, gone: 0, base: species(id).t.includes(2) && (o.pose ?? 'inFront') !== 'behind' ? 0.45 : 0 }
    if (o.mirror) p.mirror = -1; p.g.position.set(a.x, 0, a.z); this.scene.add(p.g); this.actors.push(a)
    if (o.mode === 'leap' && !this.calm) { p.squash = 0.3; this.act(0.62, k => { p.raise = Math.sin(k * Math.PI) * 1.9 + a.base * k; p.squash = k < 0.75 ? 0.6 + k * 0.7 : 1.1 - Math.sin((k - 0.75) * 12.5) * 0.26; p.g.scale.setScalar(0.25 + 0.75 * Math.min(1, k * 1.7)) }, () => { p.squash = 1; this.shaken = 0.35; this.burst(a.x, 0.1, a.z, STAG[this.scenario?.season ?? 0].grass, 34, 3.4) }) }
    else if (o.mode === 'cala' && !this.calm) this.act(0.55, k => { p.raise = (1 - k) * (1 - k) * 5 + a.base; p.white = 1 - k }, () => { p.white = 0; this.shaken = 0.25; this.burst(a.x, 0.1, a.z, ['#ffffff', '#d5dce5'], 18, 2.4) })
    else p.raise = a.base
    return a
  }
  /** Height on stage: respects the proportions but keeps everyone visible. */
  height(id: number) { return 1.35 + 1.55 * Math.min(1, Math.sqrt(species(id).ht / 26)) }
  gone() { this.guests.forEach(f => f.toss()); this.guests = []; this.actors.forEach(a => a.p.toss()); this.actors = []; this.actions = []; this.hits.reset(); this.shot = this.pass = null; this.still = this.howLong = 0; this.sphere.visible = false; this.uClearing.value.w = 0; this.ruler.clear() }
  remove(a: Actor) { a.p.toss(); this.actors = this.actors.filter(x => x !== a) }
  act(dur: number, f: (k: number, dt: number) => void, end?: () => void) { this.actions.push({ t: 0, dur, f, end }) }
  pauseFor(s: number) { return new Promise<void>(ok => this.act(this.calm ? s * 0.4 : s, () => {}, ok)) }
  rustling(x: number, z: number, strength: number) { this.uShake.value.set(x, z, 1.5, strength) }
  clearing(r: number, w: number) { this.uClearing.value.set(0, 0, r, w) }
  frame(v: Partial<LiveScene['view']>, instantly = false) { Object.assign(this.destination, v); if (instantly) Object.assign(this.view, this.destination) }
  turnAround(a: number) { this.angularV = a }
  burst(x: number, y: number, z: number, colors: string[], n = 40, v = 4) { const c = new THREE.Color(); let k = 0; for (let i = 0; i < this.confettiBits.length && k < n; i++) { const q = this.confettiBits[i]; if (q.life > 0) continue; k++; const a = Math.random() * 6.28; q.p.set(x, y, z); q.v.set(Math.cos(a) * v * Math.random(), v * (0.5 + Math.random() * 0.8), Math.sin(a) * v * Math.random() * 0.6); q.life = 0.7 + Math.random() * 0.8; q.g = 8; this.confetti.setColorAt(i, c.set(colors[k % colors.length])) } this.confetti.instanceColor!.needsUpdate = true }
  /** An attack: the one striking takes a run-up, the hit goes off, time stops for an instant, the one taking it flies back.
   *  With `cinematic` the camera follows everything up close. `impact` comes at the right instant: that is when HP and graphics are updated. */
  async attachTo(a: Actor, b: Actor, type: number, strength: number, o: { cinematic?: boolean; ko?: boolean; impact?: () => void } = {}) {
    if (this.calm) { await this.pauseFor(0.4); o.impact?.(); return }
    const x0 = a.x, z0 = a.z, dx = b.x - a.x, dz = b.z - a.z, s = Math.sign(dx) || 1, body = inPerson(type), goes = body ? 0.66 : 0.16, H = b.p.tall * 0.52 + b.base, spread = this.narrow ? 1.35 : 1, spot = (k: number, y = 0) => a.p.g.position.set(x0 + dx * k, y, z0 + dz * k)
    if (o.cinematic) { const mine = a.pose === 'behind', m = Math.max(3.5, a.p.tall * 1.9) * spread; if (mine) this.shoot({ from: [a.x - 1.5, 0.75, a.z + m], a: [a.x - 0.7, 0.55, a.z + m * 0.82], up: [b.x * 0.35, 1.25, b.z], roll: [0.05, 0.11], field: [1, 0.86], dur: 0.5 }); else this.shoot({ from: [a.x - 1.5, 0.65, a.z + m * 1.05], a: [a.x - 0.6, 0.5, a.z + m * 0.85], up: [a.x, a.p.tall * 0.55, a.z], roll: [-0.05, -0.12], field: [1, 0.88], dur: 0.5 }) }
    await new Promise<void>(ok => this.act(o.cinematic ? 0.34 : 0.2, k => { const e = Math.sin(k * Math.PI * 0.5); a.p.squash = 1 - e * 0.16; spot(-0.05 * e); a.p.fold = s * 0.1 * e }, ok))
    if (o.cinematic) { const m = Math.max(3.9, b.p.tall * 2.05) * spread; this.shoot({ from: [b.x - s * 2.6, 1.15, b.z + m * 1.25], a: [b.x - s * 1.1, 0.85, b.z + m], up: [b.x, H, b.z], roll: [s * 0.03, s * 0.1], field: [1.08, 0.94], dur: 0.6, softer: true }) }
    void new Promise<void>(ok => this.act(body ? 0.17 : 0.13, k => { const e = 1 - (1 - k) * (1 - k); a.p.squash = 0.84 + e * 0.24; spot(-0.05 + (goes + 0.05) * e, body ? Math.sin(k * Math.PI) * 0.25 : 0); a.p.fold = -s * 0.2 * e; if (body) this.hits.spray(a.p.g.position.clone().setY(0.3), ['#ffffff'], 2, 0.8, 0, 0.35) }, ok)); if (body) await this.pauseFor(0.15)
    await this.hits.part(type, new THREE.Vector3(x0 + dx * goes, a.p.tall * 0.55 + a.base, z0 + dz * goes + 0.2), new THREE.Vector3(b.x, H, b.z + 0.15), b.p.tall, strength, this.cam)
    o.impact?.(); const up = new THREE.Vector3(b.x, H, b.z + 0.15); this.hits.arrives(type, up, strength, this.cam); this.burst(b.x, H, b.z + 0.15, [TINTS[type], '#ffffff', TINTS[type]], 14 + strength * 40, 3 + strength * 4)
    if (this.scenario?.biome === 'city') this.residents.forEach((f, i) => { f.greeting = 0.9 + i * 0.2 }); if (this.cheering) this.cheering.value = 1.2
    this.hit.color.set(TINTS[type]); this.hit.position.set(b.x, 1.4, b.z + 1); this.shaken = 0.35 + strength * 0.75; if (o.cinematic) this.still = 0.07 + strength * 0.12
    this.act(0.42, k => { const e = 1 - k * k * (3 - 2 * k); spot(goes * e, body ? Math.sin(k * Math.PI) * 0.7 : 0); a.p.fold *= 0.86; a.p.squash += (1 - a.p.squash) * 0.2 }, () => { a.p.g.position.set(x0, 0, z0); a.p.fold = 0; a.p.squash = 1 })
    const fly = 0.25 + strength * 0.75
    await new Promise<void>(ok => this.act(o.ko ? 0.4 : 0.55, k => { const e = Math.sin(Math.min(1, k * 1.3) * Math.PI), recoil = o.ko ? k * fly * 1.3 : e * fly * 0.6; b.p.g.position.set(b.x + s * recoil + Math.sin(k * 44) * 0.09 * (1 - k), 0, b.z); b.p.raise = b.base + (o.ko ? Math.sin(k * Math.PI * 0.6) * fly * 1.1 : e * strength * 0.5); b.p.fold = -s * (o.ko ? k * 0.5 : e * 0.22); b.p.white = Math.max(0, 0.85 - k * 4); this.hit.intensity = (1 - k) * 60 }, () => { if (!o.ko) { b.p.g.position.set(b.x, 0, b.z); b.p.raise = b.base; b.p.fold = 0 } b.p.white = 0; this.hit.intensity = 0; ok() }))
    if (o.cinematic && !o.ko) this.release()
  }
  // ── the film camera ────────────────────────────────────────────────
  get narrow() { return this.w / this.h < 0.8 }
  /** A shot: starts from one point and glides towards another. Without `softer` it is a clean cut. It stays there until another one comes, or until it is let go. */
  shoot(q: { from: Triple; a: Triple; up: Triple; upTo?: Triple; roll?: [number, number]; field?: [number, number]; dur: number; softer?: boolean }) { if (this.calm) return; if (q.softer) this.dispatch(0.32); else this.pass = null; this.shot = { ...q, t: 0 } }
  /** Goes back to the usual shot, calmly. */
  release(dur = 0.8) { if (!this.shot) return; this.dispatch(dur); this.shot = null }
  private dispatch(dur: number) { this.pass = { p: this.cam.position.clone(), s: this.gaze.clone(), r: this.roll, f: this.field, t: 0, dur } }
  slowDown(howMuch: number, s: number) { if (!this.calm) { this.slowness = howMuch; this.howLong = s } }
  /** Where it is on the screen, as a percentage. */
  where(a: Actor): [number, number] { const v = new THREE.Vector3(a.p.g.position.x, a.p.tall * 0.55 + a.p.raise, a.z).project(this.cam); return [Math.min(88, Math.max(12, (v.x * 0.5 + 0.5) * 100)), Math.min(70, Math.max(18, (0.5 - v.y * 0.5) * 100))] }
  // ── in the buildings ───────────────────────────────────────────────
  /** Indoors, Pokémon stand next to people: a little smaller than in the grass. */
  indoorHeight(id: number) { return 0.72 + 0.95 * Math.min(1, Math.sqrt(species(id).ht / 26)) }
  guest(who: Hero | Look, x: number, z: number, heading = 0) { const f = new Figure(typeof who === 'string' ? parts(who) : partsOf(who)); f.g.position.set(x, 0, z); f.heading = f.g.rotation.y = heading; this.scene.add(f.g); this.guests.push(f); return f }
  /** Walks in a straight line to a point, then looks where told. */
  stroll(f: Figure, x: number, z: number, then = 0, v = 2.3) { const p = f.g.position, x0 = p.x, z0 = p.z, L = Math.hypot(x - x0, z - z0); if (this.calm || L < 0.05) { p.set(x, 0, z); f.heading = then; return Promise.resolve() } f.walks = true; f.heading = Math.atan2(x - x0, z - z0); const n = (this.steps.get(f) ?? 0) + 1; this.steps.set(f, n); const mine = () => this.steps.get(f) === n /* a new order cancels the previous one */; return new Promise<void>(ok => this.act(L / v, k => { if (mine()) { p.x = x0 + (x - x0) * k; p.z = z0 + (z - z0) * k } }, () => { if (mine()) { f.walks = false; f.heading = then } ok() })) }
  /** A little hop of joy, with confetti. */
  party(a: Actor, colors = ['#ff8fb0', '#ffffff', '#ffd34d'], n = 14) { this.burst(a.x, a.p.tall * 0.8 + a.base, a.z + 0.1, colors, n, 2.6); if (!this.calm) this.act(0.55, k => { a.p.raise = a.base + Math.sin(k * Math.PI) * 0.55; a.p.squash = 1 + Math.sin(k * Math.PI * 2) * 0.09 }, () => { a.p.raise = a.base; a.p.squash = 1 }) }
  /** Healing: everyone goes back into their Ball, the Balls are placed on the machine one at a time, the light does its work, and here they all are again. */
  async healAll(who: Actor[], sound: { pose: (i: number) => void; works: () => void; end: () => void; outside: (i: number) => void }) {
    const m = this.furnishing?.machine; if (!m || !who.length) return; const mine = this.scenario, ballList: THREE.Object3D[] = [], inf = this.residents[0], arch = (o: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, d: number, end?: () => void) => new Promise<void>(ok => this.act(d, k => { o.position.lerpVectors(a, b, sweet(k)); o.position.y += Math.sin(k * Math.PI) * 1.1; o.rotation.x = k * 12.57 }, () => { o.rotation.x = 0; end?.(); ok() })); if (inf) inf.greeting = 1.6
    try {
      await Promise.all(who.slice(0, 6).map(async (a, i) => { await this.pauseFor(0.3 + i * 0.42); const p = this.sphere.clone(); p.scale.setScalar(0.52); p.visible = true; const up = new THREE.Vector3(a.x, a.p.tall * 0.5, a.z); p.position.copy(up); ballList[i] = p; await new Promise<void>(ok => this.act(0.3, k => { a.p.white = Math.min(1, k * 2.4); a.p.g.scale.setScalar(Math.max(0.001, 1 - sweet(k))) }, ok)); a.p.g.visible = false; this.scene.add(p); await arch(p, up, m.spots[i], 0.62); sound.pose(i); this.act(0.25, k => m.powerOn(i, k)) }))
      await this.pauseFor(0.35); sound.works(); await new Promise<void>(ok => this.act(this.calm ? 0.8 : 2.5, k => { m.radius(Math.sin(k * Math.PI) * (0.8 + 0.2 * Math.sin(k * 60))); if (!this.calm) who.forEach((_, i) => { if (i < 6) { m.powerOn(i, 0.4 + 0.6 * Math.pow(Math.max(0, Math.sin(k * 16 - i * 0.9)), 2)); ballList[i].position.y = m.spots[i].y + Math.abs(Math.sin(k * 16 - i * 0.9)) * 0.07 } }) }, ok)); m.radius(0); sound.end()
      await Promise.all(who.slice(0, 6).map(async (a, i) => { await this.pauseFor(0.2 + i * 0.16); m.powerOn(i, 0); await arch(ballList[i], m.spots[i].clone(), new THREE.Vector3(a.x, 0.4, a.z), 0.5); ballList[i].removeFromParent(); sound.outside(i); a.p.g.visible = true; await new Promise<void>(ok => this.act(0.32, k => { a.p.white = 1 - k; a.p.g.scale.setScalar(0.2 + 0.8 * sweet(k)) }, () => { a.p.white = 0; a.p.g.scale.setScalar(1); ok() })); this.party(a, ['#8dffd0', '#ffffff', '#ffd34d', '#ff8fb0'], 18) }))
    } finally { ballList.forEach(p => p?.removeFromParent()); if (this.scenario === mine) m.radius(0) }
  }
  /** Who is under the finger. */
  private whoseTurn(x: number, y: number) { const b = this.canvas.getBoundingClientRect(), v = new THREE.Vector3(); let m: Actor | null = null, q = 96; for (const a of this.actors) { v.set(a.x, a.p.tall * 0.5 + a.base, a.z).project(this.cam); const d = Math.hypot(b.left + (v.x * 0.5 + 0.5) * b.width - x, b.top + (0.5 - v.y * 0.5) * b.height - y); if (d < q) { q = d; m = a } } return m }
  exhausted(a: Actor) { return new Promise<void>(ok => this.act(0.6, k => { a.p.raise = a.base - k * a.p.tall * 0.7; a.p.opaque(1 - k) }, () => { this.remove(a); ok() })) }
  /** Throw: arc, suction, three shakes at most. Returns when the ball stops or opens again. */
  async throwIt(a: Actor, shakes: number, caughtIt: boolean, sound: (q: 'throwIt' | 'inside' | 'shake' | 'caughtIt' | 'outside') => void) {
    const p = this.sphere, from = new THREE.Vector3(0.9, 0.9, 6.4), met = new THREE.Vector3(a.x, a.p.tall * 0.55 + a.base, a.z + 0.3), up = a.p.tall + 0.6; p.visible = true; p.scale.setScalar(1); p.rotation.set(0, 0, 0); sound('throwIt')
    await new Promise<void>(ok => this.act(0.62, k => { p.position.lerpVectors(from, met, k); p.position.y += Math.sin(k * Math.PI) * 1.7; p.rotation.x = -k * 13 }, ok))
    sound('inside'); this.burst(met.x, met.y, met.z, ['#ffffff', '#ffe48a', '#8fd0ff'], 26, 3)
    await new Promise<void>(ok => this.act(0.5, k => { a.p.white = Math.min(1, k * 3); a.p.g.scale.setScalar(Math.max(0.001, 1 - sweet(k))); p.position.y = met.y + sweet(k) * (up - met.y) }, ok)); a.p.g.visible = false
    await new Promise<void>(ok => this.act(0.62, k => { const y = k < 0.5 ? 1 - Math.pow(k * 2, 2) : Math.abs(Math.sin((k - 0.5) * 9)) * (1 - k) * 0.4; p.position.y = 0.22 + y * up; p.rotation.x *= 0.9 }, () => { p.position.y = 0.22; p.rotation.x = 0; ok() }))
    for (let i = 0; i < shakes; i++) { await this.pauseFor(0.42); sound('shake'); await new Promise<void>(ok => this.act(0.42, k => { p.rotation.z = Math.sin(k * Math.PI * 2) * 0.5; p.position.x = met.x - Math.sin(k * Math.PI * 2) * 0.12 }, ok)) }
    await this.pauseFor(0.4)
    if (caughtIt) { sound('caughtIt'); this.burst(met.x, 0.3, met.z, ['#ffd34d', '#ffffff', '#ff8fb0', '#8fd0ff'], 70, 5); await this.pauseFor(0.9) }
    else { sound('outside'); p.visible = false; a.p.g.visible = true; this.burst(met.x, 0.4, met.z, ['#ffffff', '#e0402f'], 34, 4); await new Promise<void>(ok => this.act(0.4, k => { a.p.white = 1 - k; a.p.g.scale.setScalar(0.2 + 0.8 * sweet(k)) }, () => { a.p.white = 0; a.p.g.scale.setScalar(1); ok() })) }
  }
  /** A tailor's tape measure and a figure a metre and a half tall, to see how big it really is. */
  rulerStick(pokemonHeight: number, x: number) {
    this.ruler.clear(); const end = Math.max(2, Math.ceil(pokemonHeight + 0.4)), pz: THREE.BufferGeometry[] = [new THREE.BoxGeometry(0.07, end, 0.05).translate(0, end / 2, 0)]; for (let i = 1; i <= end * 2; i++) pz.push(new THREE.BoxGeometry(i % 2 ? 0.16 : 0.32, 0.025, 0.05).translate(0.1, i / 2, 0))
    const a = new THREE.Mesh(mergeGeo(pz), mat('#e0402f')); a.position.set(x - 0.75, 0, -0.1); a.castShadow = true
    // generic outline of the player, cut out of card: cap, backpack, brisk step
    const c = document.createElement('canvas'); c.width = 360; c.height = 620; const q = c.getContext('2d')!; q.lineCap = q.lineJoin = 'round'
    const figure = (col: string, e: number) => { q.strokeStyle = q.fillStyle = col; const strokePath = (w: number, ...p: number[]) => { q.lineWidth = w + e; q.beginPath(); q.moveTo(p[0], p[1]); for (let k = 2; k < p.length; k += 4) q.quadraticCurveTo(p[k], p[k + 1], p[k + 2], p[k + 3]); q.stroke() }
      strokePath(50, 164, 372, 150, 470, 134, 572); strokePath(50, 200, 372, 216, 470, 226, 572); strokePath(34, 128, 590, 116, 592, 104, 592); strokePath(34, 230, 590, 244, 592, 256, 592) // legs and shoes
      strokePath(92, 182, 232, 182, 300, 182, 350); strokePath(74, 118, 236, 108, 280, 118, 316); strokePath(32, 150, 210, 128, 280, 150, 336); strokePath(32, 214, 210, 262, 254, 268, 186) // torso, backpack, arms
      strokePath(30, 268, 186, 270, 176, 272, 166); strokePath(34, 182, 190, 182, 176, 182, 168); q.lineWidth = e; q.beginPath(); q.ellipse(184, 112, 53, 58, 0, 0, 7); q.fill(); q.stroke(); q.beginPath(); q.ellipse(180, 84, 60, 44, 0, Math.PI, 0); q.fill(); q.stroke(); strokePath(16, 190, 86, 232, 82, 262, 94) } // head, cap and visor
    figure('#ffffff', 26); figure('#17202c', 0); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace
    const b = new THREE.Mesh(new THREE.PlaneGeometry(1.5 * 360 / 576, 1.5 * 620 / 576).translate(0, 1.5 * 310 / 576 - 0.03, 0), new THREE.MeshStandardMaterial({ map: tx, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 })); b.position.set(x, 0, 0); b.castShadow = true; this.ruler.add(a, b)
  }
  photo(): Promise<Blob | null> { this.film.render(); return new Promise(ok => this.canvas.toBlob(ok, 'image/png')) }

  // ── loop ───────────────────────────────────────────────────────────
  /** Pixels covered by the plate at the bottom: the scene rises accordingly. */
  set margin(v: number) { this.below = v; this.measure() }
  measure() { const b = this.canvas.parentElement!.getBoundingClientRect(); this.w = Math.max(1, b.width); this.h = Math.max(1, b.height); this.r.setSize(this.w, this.h, false); this.cam.aspect = this.w / this.h; this.cam.fov = (this.fov0 = this.cam.aspect < 0.8 ? 50 : 34) * this.field; this.hits.tall = this.h * this.dpr * (this.cam.aspect < 0.8 ? 1.07 : 1.63) * 0.5; this.cam.setViewOffset(this.w, this.h, 0, this.below * 0.42, this.w, this.h); this.cam.updateProjectionMatrix(); this.film.measure(this.w, this.h) }
  step(real: number) {
    // the freeze frame of the impact and the slow motion hold for the scene, not for the camera
    this.still = Math.max(0, this.still - real); this.howLong = Math.max(0, this.howLong - real); const dt = real * (this.still ? 0.04 : this.howLong ? this.slowness : 1); this.hits.step(dt)
    this.t += dt; const t = this.calm ? 0 : this.t; this.uT.value = t
    for (const a of [...this.actions]) { a.t += dt; const k = Math.min(1, a.t / a.dur); a.f(k, dt); if (k >= 1) { this.actions = this.actions.filter(x => x !== a); a.end?.() } }
    const v = this.view, m = this.destination, k = 1 - Math.exp(-dt * 2.6); for (const q of Object.keys(v) as (keyof typeof v)[]) v[q] += (m[q] - v[q]) * k
    this.angularV = THREE.MathUtils.clamp(this.angularV, -0.62, 0.62); this.angle += (this.angularV + (this.calm ? 0 : this.tip.x * 0.07) - this.angle) * Math.min(1, dt * 4); this.up += ((this.calm ? 0 : -this.tip.y * 0.22) - this.up) * Math.min(1, dt * 3); this.shaken = Math.max(0, this.shaken - dt * 1.4)
    const sc = this.shaken * this.shaken * 0.32, d = v.d
    this.cam.position.set(v.x + Math.sin(this.angle) * d + Math.sin(t * 0.33) * 0.07 + (Math.random() - 0.5) * sc, Math.max(0.35, v.h + this.up + Math.sin(t * 0.47) * 0.04 + (Math.random() - 0.5) * sc), Math.cos(this.angle) * d); this.gaze.set(v.mx, v.my, 0); let ro = 0, ca = 1
    const q = this.shot; if (q) { q.t += real; const u = sweet(Math.min(1, q.t / q.dur)), up2 = q.upTo ?? q.up, m = (a: number, b: number) => a + (b - a) * u; this.cam.position.set(m(q.from[0], q.a[0]) + (Math.random() - 0.5) * sc, m(q.from[1], q.a[1]) + (Math.random() - 0.5) * sc, m(q.from[2], q.a[2])); this.gaze.set(m(q.up[0], up2[0]), m(q.up[1], up2[1]), m(q.up[2], up2[2])); if (q.roll) ro = m(...q.roll); if (q.field) ca = m(...q.field) }
    const c = this.pass; if (c) { c.t += real; const u = sweet(Math.min(1, c.t / c.dur)); this.cam.position.lerpVectors(c.p, this.cam.position, u); this.gaze.lerpVectors(c.s, this.gaze, u); ro = c.r + (ro - c.r) * u; ca = c.f + (ca - c.f) * u; if (c.t >= c.dur) this.pass = null }
    // the sprites are made of pixels: while filming, the camera never gets close enough to make them grainy
    let back = 0; const tg = Math.tan((this.fov0 * ca * Math.PI) / 360); if (q || c) { DIR.subVectors(this.gaze, this.cam.position).normalize(); for (const a of this.actors) { HERE.set(a.p.g.position.x, a.p.tall * 0.5, a.p.g.position.z).sub(this.cam.position); const z = HERE.dot(DIR), l = Math.sqrt(Math.max(0, HERE.lengthSq() - z * z)); if (z > 0.2 && l < z * tg * Math.max(1, this.cam.aspect) * 1.2 + 0.6) back = Math.max(back, a.p.tall / (2 * tg * (this.narrow ? 0.34 : 0.42)) - z) } }
    this.push = q && !q.softer && q.t <= real * 1.5 ? back : this.push + (back - this.push) * Math.min(1, real * 7); if (this.push > 0.001 && (q || c)) { this.cam.position.addScaledVector(DIR, -this.push); this.cam.position.y = Math.max(0.4, this.cam.position.y) }
    this.roll = ro; if (Math.abs(ca - this.field) > 0.0005) { this.field = ca; this.cam.fov = this.fov0 * ca; this.cam.updateProjectionMatrix() } this.cam.lookAt(this.gaze); if (ro) this.cam.rotateZ(ro)
    for (const f of this.residents) f.step(this.calm ? 0 : dt, t); for (const f of this.guests) f.step(this.calm ? 1 : dt, t); if (this.cheering) this.cheering.value += ((this.calm ? 0 : this.scenario?.leader ? 0.9 : this.scenario?.battle ? 0.14 : 0.3) - this.cheering.value) * Math.min(1, dt * 0.9)
    this.animate.forEach(f => f(t)); if (this.flashes && !this.calm && Math.random() < dt * 0.11) { this.flash = 1; this.onThunder?.() } this.flash = Math.max(0, this.flash - dt * 2.4); this.hemi.intensity = this.hemi0 * (1 + this.flash * (0.6 + 0.4 * Math.sin(this.flash * 30)) * 2.6)
    for (const a of this.actors) { a.t += dt; const p = a.p; if (!this.actions.length || p.squash === 1 || Math.abs(p.squash - 1) < 0.03) { p.squash = 1 + Math.sin(a.t * 2.3) * 0.012; if (a.base) p.raise += (a.base + Math.sin(a.t * 1.8) * 0.13 - p.raise) * Math.min(1, dt * 5) } p.step(this.calm ? 0 : dt, this.cam, this.tint, this.sun.position, 0.25, this.reflection ? 0.16 : 0.36) }
    this.confettiBits.forEach((q, i) => { if (q.life <= 0) return; q.life -= dt; q.v.y -= q.g * dt; q.v.multiplyScalar(1 - dt * 1.4); q.p.addScaledVector(q.v, dt); if (q.p.y < 0.03) { q.p.y = 0.03; q.v.set(0, 0, 0) } const s = q.life <= 0 ? 0 : Math.min(1, q.life * 3); this.M.makeRotationFromEuler(new THREE.Euler(q.r + this.t * 6, q.r * 2 + this.t * 4, 0)).scale(new THREE.Vector3(s, s, s)).setPosition(q.p); this.confetti.setMatrixAt(i, this.M) }); this.confetti.instanceMatrix.needsUpdate = true
    if (this.air && !this.calm) { const { o, v: w, k: q } = this.air, p = o.geometry.attributes.position as THREE.BufferAttribute, gy = { rain: 15, snow: 0.8, petals: 0.55, leaves: 0.75, sand: 0.15 }[q as 'snow'] ?? -0.12, vx = { sand: 5.5, leaves: 0.9, petals: 0.55, rain: 1.2 }[q as 'leaves'] ?? 0.08; for (let i = 0; i < w.length; i++) { let x = p.getX(i) + dt * (vx * (0.6 + w[i]) + Math.sin(t * (0.6 + w[i]) + i) * 0.4), y = p.getY(i) - dt * gy * (0.6 + w[i] * 0.8) + (q === 'fireflies' ? Math.sin(t * 1.3 + i * 2) * 0.004 : 0); if (x > 11) x = -11; if (y < 0) y = 9; if (y > 9) y = 0; p.setXYZ(i, x, y, p.getZ(i)) } p.needsUpdate = true }
  }
  private turn = (now: number) => {
    if (!this.liveScene) return; requestAnimationFrame(this.turn); const g = (now - this.t0) / 1000; this.t0 = now; if (document.hidden || this.pause) return
    this.slowly = this.slowly * 0.95 + (g > 0.03 && g < 0.3 ? 0.05 : 0); if (!this.fixed && this.slowly > 0.7) { if (this.film.isOn) this.film.isOn = false; else if (this.dpr > 0.8) { this.dpr = Math.max(0.8, this.dpr * 0.8); this.r.setPixelRatio(this.dpr); this.measure() } this.slowly = 0 }
    this.step(Math.min(0.05, g)); this.film.render()
  }
  close() { this.liveScene = false; this.gone(); this.hits.toss(); this.emptyOut(); this.film.toss(); this.r.dispose() }
}
export type { Actor, Biome }
export { biomeOf }
