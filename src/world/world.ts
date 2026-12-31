import * as THREE from 'three'
import { MapControls } from 'three/examples/jsm/controls/MapControls.js'
import { PLACES, ROADS, place } from '../data/places'
import { STOPS } from '../data/stops'
import { SHEETS } from '../data/legends'
import { distance, tilt, bestSide, viewpoint, shortestTurn } from './viewpoint'
import { plazaField, createWaves, createTerrain, paint, onStage, elevation, road, W, H } from './terrain'
import { createStructures, type Structure } from './structures'
import { fir, HAIRDOS, createPieces, offRoad, leafy, pebble, type Building, type Piece } from './town'
import { MODELS } from './houses'
import { Trainer, type Hero } from './trainer'
import { dressBuildings, dressGround } from './textures'
import { Film } from './film'
import { Fauna } from './fauna'
import type { Spot } from '../lib/buildings'
import { footprints, Passersby } from './passersby'
import { Streetlights, Comings, animateSea, tuft, blowOn } from './life'
import { Clouds } from './clouds'
import { GREY, type Weather, type Daytime } from '../lib/time'

const C = (h: string) => new THREE.Color(h)
interface LightState { sun: THREE.Color; i: number; dir: THREE.Vector3; sky: THREE.Color; ground: THREE.Color; ambient: number; background: THREE.Color; sea: THREE.Color; wave: THREE.Color; night: number }
const LIGHTS: Record<Daytime, LightState> = {
  morning: { sun: C('#ffdcb4'), i: 2.5, dir: new THREE.Vector3(62, 38, 26), sky: C('#f3e4ee'), ground: C('#a9b2b0'), ambient: 1.35, background: C('#fbd9c0'), sea: C('#6db9cb'), wave: C('#ffffff'), night: 0 },
  day: { sun: C('#fff6e6'), i: 2.7, dir: new THREE.Vector3(40, 66, 34), sky: C('#dcefff'), ground: C('#a9b9a4'), ambient: 1.35, background: C('#b4e0f4'), sea: C('#3fa9d6'), wave: C('#ffffff'), night: 0 },
  evening: { sun: C('#ffb387'), i: 2.5, dir: new THREE.Vector3(-64, 27, 22), sky: C('#f0b8b4'), ground: C('#8a8cc0'), ambient: 1.5, background: C('#f4b49a'), sea: C('#8193c9'), wave: C('#ffd9c2'), night: 0.45 },
  night: { sun: C('#a9c2ff'), i: 1.05, dir: new THREE.Vector3(-34, 58, -22), sky: C('#4a62a8'), ground: C('#141d3c'), ambient: 0.95, background: C('#101a38'), sea: C('#1a2a59'), wave: C('#7f9be0'), night: 1 },
}
/** The light of the hour, veiled by the weather. */
const veiled = new Map<string, LightState>()
function lightOf(o: Daytime, w: Weather): LightState {
  const k = o + w, already = veiled.get(k); if (already) return already
  const l = LIGHTS[o], g = GREY[w], v = C(w === 'sand' ? '#d6a761' : w === 'snow' ? '#cddcea' : w === 'fog' ? '#d5dee3' : '#71849a').multiplyScalar(1 - l.night * 0.84), n: LightState = { ...l, i: l.i * (1 - g * 0.8), ambient: l.ambient * (1 + (w === 'storm' ? -0.22 : g * 0.14)), sun: l.sun.clone().lerp(C('#dfe8f2'), g * 0.7), sky: l.sky.clone().lerp(v, g * 0.5), ground: l.ground, background: l.background.clone().lerp(v, g), sea: l.sea.clone().lerp(v, g * 0.55), night: Math.min(1, l.night + (w === 'storm' ? 0.35 : 0)) }
  veiled.set(k, n); return n
}
const FOG: Record<Weather, [number, number]> = { clear: [130, 300], clouds: [110, 270], rain: [70, 200], storm: [60, 180], snow: [70, 200], fog: [30, 105], sand: [40, 130] }
export interface WorldState { m: number; season: number; daytime: Daytime; weather: Weather; found: string[]; everything: boolean; network: boolean; companion: number | null; /** where the player really is, if the 3DS says so */ where: string | null; /** how whoever walks on the map is dressed */ hero: Hero }
interface Flight { t: number; dur: number; from: THREE.Vector3; a: THREE.Vector3; camFrom: THREE.Vector3; ca: THREE.Vector3; end?: () => void; /** goes round the target while getting closer: direction, tilt and distance, before and after */ orb?: { az: number; turnAround: number; p0: number; p1: number; d0: number; d1: number } }
const spring = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -9 * t) * Math.cos(t * 9.5))
/** For the camera: starts and stops gently, without the jerk halfway. */
const soft = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2
const SWAYS = 0.07, SLOW_TURN = 70 // how much the view sways when still (radians) and in how many seconds

export class World {
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(34, 1, 1, 420); r: THREE.WebGLRenderer; controls: MapControls
  private sun = new THREE.DirectionalLight(); private hemi = new THREE.HemisphereLight(); private flash = new THREE.PointLight('#8fdcff', 0, 0, 1.4)
  private light = { ...LIGHTS.day, sun: LIGHTS.day.sun.clone(), dir: LIGHTS.day.dir.clone(), sky: LIGHTS.day.sky.clone(), ground: LIGHTS.day.ground.clone(), background: LIGHTS.day.background.clone(), sea: LIGHTS.day.sea.clone(), wave: LIGHTS.day.wave.clone() }
  private earth: THREE.MeshStandardMaterial; private sea: THREE.MeshStandardMaterial; private waves: THREE.LineBasicMaterial[] = []
  private uNight = { value: 0 }; private uClouds = { value: 0 }; private wet = 0; private bow: THREE.Texture; private drop: THREE.Texture; onLightning: (() => void) | null = null; private uT = { value: 0 }; private uPlazas = { value: null as THREE.Texture | null }; private film: Film; private fauna = new Fauna(); private streetlights: Streetlights; private comings = new Comings(); private tint = new THREE.Color()
  private inst: { mesh: THREE.InstancedMesh; pieces: Piece[] }[] = []; private highrises: Building[] = []; private woods: number[] = []; private meadow = 0; private uSnow = { value: 0 }; private structures: Structure[]
  private opensUp = new Float32Array(PLACES.length); private target = new Float32Array(PLACES.length); private delay = new Float32Array(PLACES.length)
  private clouds: Clouds; private knownIds = ''
  private points: { mesh: THREE.InstancedMesh; p: { a: number; b: number; m: THREE.Matrix4; v: number; d: number }[] }
  private me = new Trainer(); private ring: THREE.Mesh; private sheets: { id: string; o: THREE.Group; l: number }[] = []
  private air: THREE.Points; private airV: Float32Array; private state: WorldState = { m: 0, season: 0, daytime: 'day', weather: 'clear', found: [], everything: false, network: false, companion: null, where: null, hero: 'm' }
  private flight: Flight | null = null; private liveScene = true; private t0 = performance.now(); private t = 0; private w = 1; private h = 1; private slowly = 0; private dpr: number
  private margin = { dx: 0, dy: 0, x: 0, y: 0 }; // where the centre should be, and where it is now
  private lightning: THREE.Line | null = null; private shake = 0; title = false; calm: boolean; pause = false; fixed = false
  onLabels: ((p: { id: string; x: number; y: number; v: boolean; nearbyStars: number }[]) => void) | null = null
  onSheet: ((id: string) => void) | null = null; onTap: (() => void) | null = null; onPokemon: ((id: number, loc: string | null) => void) | null = null

  constructor(private canvas: HTMLCanvasElement, calm: boolean) {
    this.calm = calm
    this.r = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' })
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.75); this.r.setPixelRatio(this.dpr)
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap; this.r.shadowMap.autoUpdate = false
    this.r.toneMapping = THREE.NeutralToneMapping; this.r.toneMappingExposure = 0.9
    const mat = (c: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, metalness: 0, flatShading: true, ...o })

    this.scene.background = new THREE.Color(); this.scene.fog = new THREE.Fog('#fff', 130, 300)
    const s = this.sun; s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.05; s.shadow.radius = 3
    s.shadow.camera.near = 1; s.shadow.camera.far = 240
    this.scene.add(s, s.target, this.hemi, this.flash)

    this.earth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 })
    dressGround(this.earth, { uT: this.uT, uClouds: this.uClouds, uSnow: this.uSnow }, this.uPlazas)
    const ground = new THREE.Mesh(createTerrain(), this.earth); ground.receiveShadow = true; this.scene.add(ground)
    const clock = { uT: this.uT, uNight: this.uNight }; this.sea = mat('#74c3dc', { roughness: 0.55, flatShading: false }); animateSea(this.sea, clock)
    const water = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), this.sea); water.receiveShadow = true; this.scene.add(water)
    createWaves().forEach((g, i) => { const m = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.5 - i * 0.1 }); this.waves.push(m); const l = new THREE.LineSegments(g, m); l.position.y = 0.06; this.scene.add(l) })

    // buildings, roofs, trees
    const { houses, firs, leafyOnes, centers, gyms, pebbles, isFree: isClear } = createPieces()
    const leaves = mat('#ffffff', { vertexColors: true, flatShading: false }); blowOn(leaves, clock, 0.02)
    const create = (geo: THREE.BufferGeometry, m: THREE.Material, pieces: Piece[], tints = true) => { const mesh = new THREE.InstancedMesh(geo, m, pieces.length), k = new THREE.Color(); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; if (tints && pieces[0]?.c) pieces.forEach((p, i) => mesh.setColorAt(i, k.set(p.c!))); this.scene.add(mesh); this.inst.push({ mesh, pieces }); return this.inst.length - 1 }
    const me_ = mat('#ffffff', { vertexColors: true, flatShading: false }); dressBuildings(me_, { uNight: this.uNight, uSnow: this.uSnow }); this.highrises = [...houses, ...centers, ...gyms]
    for (const type of new Set(this.highrises.map(p => p.type))) { const v = this.highrises.filter(p => p.type === type), geo = MODELS[type].geo(), k = new THREE.Color(), tint = (say: (p: Building) => string) => new THREE.InstancedBufferAttribute(new Float32Array(v.flatMap(p => k.set(say(p)).toArray())), 3); geo.setAttribute('aWall', tint(p => p.c)); geo.setAttribute('aRoof', tint(p => p.t)); create(geo, me_, v, false) }
    this.woods = [create(fir(), leaves, firs), create(leafy(), leaves, leafyOnes)]; create(pebble(), mat('#ffffff'), pebbles)
    const grass: Piece[] = [], me = mat('#ffffff', { side: THREE.DoubleSide, flatShading: false }); blowOn(me, clock, 0.34)
    PLACES.forEach((l, i) => { const n = l.k === 'route' || l.k === 'ruin' ? 62 : l.k === 'forest' ? 74 : l.k === 'city' ? 16 : 0; if (['desert-resort', 'relic-castle', 'route-4'].includes(l.id)) return; for (let k = 0; k < n; k++) { const a = k * 2.399 + i, q = 1.1 + Math.sqrt(k / n) * 5.4, x = l.x + Math.cos(a) * q + Math.sin(k * 7.1) * 0.5, y = l.y + Math.sin(a) * q + Math.cos(k * 5.3) * 0.5, h = elevation(x, y), city = l.k === 'city'; if (h > 0 && h < 5 && isClear(x, y) && offRoad(x, y, 0.45)) grass.push({ loc: i, m: new THREE.Matrix4().compose(onStage(x, y, h), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a), new THREE.Vector3(1, 1, 1).multiplyScalar((0.7 + ((k * 37) % 10) / 14) * (city ? 0.5 : 1))) }) } })
    this.meadow = create(tuft(), me, grass); this.inst[this.meadow].mesh.castShadow = false
    this.streetlights = new Streetlights(clock); this.scene.add(this.streetlights.o, this.comings.g, this.fauna.g)
    this.structures = createStructures(mat); this.structures.forEach(x => this.scene.add(x.g))

    // stitched roads: little stitches of thread
    const pp: (typeof this.points)['p'] = []
    for (const [a, b] of ROADS) {
      const strokePath = road(a, b), ia = PLACES.findIndex(l => l.id === a), ib = PLACES.findIndex(l => l.id === b)
      for (const { u, x, y, angle, h } of strokePath.slice(1, -1)) {
        const tall = (d: number) => { if (h !== undefined) return h + 0.02; const q = elevation(x + Math.cos(angle) * d, y - Math.sin(angle) * d); return q < 0 ? 0.1 : q }, up = tall(0.3), down = tall(-0.3) // the thread follows the slope
        pp.push({ a: ia, b: ib, v: 0, d: u, m: new THREE.Matrix4().compose(onStage(x, y, (up + down) / 2 + 0.06), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, angle, Math.atan2(up - down, 0.6), 'YXZ')), new THREE.Vector3(1, 1, 1)) })
      }
    }
    this.points = { p: pp, mesh: new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.07, 0.15), mat('#e0402f', { roughness: 0.8 }), pp.length) }
    this.points.mesh.frustumCulled = false; this.scene.add(this.points.mesh)

    this.clouds = new Clouds(mat('#ffffff', { vertexColors: true, emissive: C('#ffffff'), emissiveIntensity: 0.14, flatShading: false, roughness: 1 })); this.scene.add(this.clouds.mesh)

    // the player, with a circle at the feet to find them again from afar
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e0402f', transparent: true, depthWrite: false }))
    this.scene.add(this.me.g, this.ring, this.folk.g)

    // hidden sheets
    const card = mat('#ffffff', { side: THREE.DoubleSide, emissive: C('#ffd76a'), emissiveIntensity: 0.5 })
    for (const x of SHEETS) {
      const l = place(x.l), g = new THREE.Group(), px = l.x + x.dx, py = l.y + x.dy
      const a = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.95), card), b = a.clone(); a.rotation.y = 0.5; a.position.x = -0.27; b.rotation.y = -0.5; b.position.x = 0.27
      g.add(a, b); g.position.copy(onStage(px, py, Math.max(0.1, elevation(px, py)) + 1.15)); this.scene.add(g); this.sheets.push({ id: x.id, o: g, l: PLACES.indexOf(l) })
    }

    // petals, leaves, snow
    const N = 1400, pa = new Float32Array(N * 3); this.airV = new Float32Array(N)
    for (let i = 0; i < N; i++) { pa[i * 3] = (Math.random() - 0.5) * 90; pa[i * 3 + 1] = Math.random() * 30; pa[i * 3 + 2] = (Math.random() - 0.5) * 70; this.airV[i] = Math.random() }
    const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(pa, 3))
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; const cx = cv.getContext('2d')!; cx.fillStyle = '#fff'; cx.beginPath(); cx.ellipse(16, 16, 14, 9, 0.6, 0, 7); cx.fill()
    this.bow = new THREE.CanvasTexture(cv); const cg = document.createElement('canvas'); cg.width = cg.height = 64; const gx = cg.getContext('2d')!; gx.strokeStyle = '#fff'; gx.lineWidth = 2.6; gx.lineCap = 'round'; gx.beginPath(); gx.moveTo(35, 5); gx.lineTo(29, 59); gx.stroke(); this.drop = new THREE.CanvasTexture(cg)
    this.air = new THREE.Points(ag, new THREE.PointsMaterial({ size: 0.42, map: this.bow, transparent: true, depthWrite: false, alphaTest: 0.2 })); this.air.frustumCulled = false; this.scene.add(this.air)

    const c = new MapControls(this.cam, canvas); this.controls = c
    c.enableDamping = true; c.dampingFactor = 0.08; c.minDistance = 16; c.maxDistance = 135; c.minPolarAngle = 0.2; c.maxPolarAngle = 1.12; c.zoomToCursor = true; c.screenSpacePanning = false
    c.addEventListener('start', () => { this.flight = null; this.orbit = null; this.onTap?.() })
    this.goTo('nuvema-town', { gap: 60, instantly: true })
    let down = { x: 0, y: 0 }
    canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY } })
    canvas.addEventListener('pointerup', e => {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7) return
      const b = canvas.getBoundingClientRect(), v = new THREE.Vector3()
      const pk = this.fauna.touch(e.clientX - b.left, e.clientY - b.top, this.cam, b.width, b.height)
      for (const x of this.sheets) { if (!x.o.visible) continue; v.copy(x.o.position).project(this.cam); if (v.z < 1 && Math.hypot((v.x * 0.5 + 0.5) * b.width - (e.clientX - b.left), (-v.y * 0.5 + 0.5) * b.height - (e.clientY - b.top)) < 30) { this.onSheet?.(x.id); return } }
      if (pk) this.onPokemon?.(pk.id, pk.loc)
    })
    canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons) return; const b = canvas.getBoundingClientRect(); canvas.style.cursor = this.fauna.touch(e.clientX - b.left, e.clientY - b.top, this.cam, b.width, b.height) ? 'pointer' : '' })
    canvas.addEventListener('webglcontextlost', e => e.preventDefault())
    this.film = new Film(this.r, this.scene, this.cam)
    this.applyLight(LIGHTS.day, 1)
    requestAnimationFrame(this.turn)
  }

  refresh(n: WorldState, instantly = false) {
    const p = this.state, stag = n.season !== p.season || !this.earth.map
    this.state = n
    PLACES.forEach((l, i) => { const a = n.everything || l.m <= n.m ? 1 : 0; if (this.target[i] !== a) { this.target[i] = a; this.delay[i] = instantly ? 0 : 0.35 + Math.random() * 0.5 } if (instantly) this.opensUp[i] = a })
    // what has not been discovered yet is simply not there: no paths or squares on the ground, only hills
    const knownIds = this.target.join(''), arrivals = knownIds !== this.knownIds; this.knownIds = knownIds
    if (arrivals || instantly) this.clouds.setUp([...PLACES.filter((_, i) => this.target[i]), ...this.points.p.filter(p => this.target[p.a] && this.target[p.b]).map(p => ({ x: p.m.elements[12] + W / 2, y: p.m.elements[14] + H / 2 }))], instantly)
    if (stag || arrivals) { this.earth.map?.dispose(); const x = new THREE.CanvasTexture(paint(n.season, id => this.target[PLACES.findIndex(l => l.id === id)] === 1)); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; this.earth.map = x; this.earth.needsUpdate = true }
    if (arrivals || !this.uPlazas.value) { this.uPlazas.value?.dispose(); this.uPlazas.value = plazaField(this.highrises, id => this.target[PLACES.findIndex(l => l.id === id)] === 1) }
    if (stag) {
      this.uSnow.value = n.season === 3 ? 1 : 0; const col = new THREE.Color()
      this.woods.forEach((k, type) => { const { mesh, pieces } = this.inst[k], tintSet = HAIRDOS[n.season][type]; pieces.forEach((_, i) => { const h = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1; mesh.setColorAt(i, col.set(tintSet[Math.floor(h * tintSet.length)]).multiplyScalar(0.94 + ((i * 37) % 11) * 0.011)) }); mesh.instanceColor!.needsUpdate = true })
      const er = this.inst[this.meadow], te = [['#8fcf6a', '#b4de83', '#f2a9c4'], ['#4fae5c', '#74c66a', '#3f9a58'], ['#d99a3c', '#e8bb5c', '#c9743a'], ['#e9f1f7', '#cfe0ec', '#b9d3c4']][n.season]; er.pieces.forEach((_, i) => er.mesh.setColorAt(i, col.set(te[(i * 5) % 3]))); er.mesh.instanceColor!.needsUpdate = true
      const am = this.air.material as THREE.PointsMaterial; void am
    }
    const am = this.air.material as THREE.PointsMaterial, w = n.weather, raining = w === 'rain' || w === 'storm'; this.air.geometry.setDrawRange(0, raining || w === 'snow' || w === 'sand' ? 1400 : 420)
    if (n.weather !== p.weather || stag) { am.map = raining ? this.drop : this.bow; am.needsUpdate = true; am.color.set(raining ? '#e2f0ff' : w === 'snow' ? '#ffffff' : w === 'sand' ? '#ecc27a' : ['#f7a9c4', '#fff3b0', '#e58a45', '#ffffff'][n.season]); am.size = raining ? 2.3 : w === 'snow' ? 0.42 : w === 'sand' ? 0.26 : [0.46, 0.2, 0.52, 0.3][n.season] }
    if (instantly) this.applyLight(lightOf(n.daytime, n.weather), 1) // whoever opens at night finds it already night
    this.dirty = true
    const f = place(n.where ?? STOPS[n.m].place); this.me.outfit(n.hero); this.me.goTo(f.id, id => { const k = PLACES.findIndex(l => l.id === id); return this.target[k] === 1 }, instantly || this.title)
    this.sheets.forEach(x => { x.o.visible = !n.found.includes(x.id) && this.target[x.l] === 1 })
    if (n.m !== p.m || n.network !== p.network || n.companion !== p.companion || n.where !== p.where || n.everything !== p.everything || stag || instantly) this.fauna.setUp(n.everything ? STOPS.length - 1 : n.m, n.season, n.network, i => this.target[i] === 1, n.companion ? { id: n.companion, x: f.x + 1.6, y: f.y + 2.2 } : null)
  }
  private folk = new Passersby(); private place: { loc: string; type: Spot | null } | null = null
  /** The player has entered a building: on the model they walk to the right door, or to any house if it is not known which. */
  inside(q: { loc: string; type: Spot | null } | null) { this.place = q; if (!q) this.me.enter(null) }
  private knock() {
    const q = this.place; if (!q || this.state.where !== q.loc) return; const i = PLACES.findIndex(l => l.id === q.loc), l = PLACES[i], here = this.highrises.filter(p => p.loc === i)
    const search: Partial<Record<Spot, string[]>> = { center: ['center'], gym: ['gym', 'museum'], museum: ['museum'], school: ['school'], lab: ['lab'], shop: ['apartments', 'mart'] }, correctOnes = here.filter(p => q.type && search[q.type]?.includes(p.type)), houses = here.filter(p => !['center', 'gym', 'museum', 'school', 'lab'].includes(p.type))
    const d = (p: Building) => Math.hypot(p.x - l.x, p.y - l.y), p = [...(correctOnes.length ? correctOnes : houses.length ? houses : here)].sort((a, b) => d(a) - d(b))[0]; if (p) this.me.enter({ x: p.x + p.door, y: p.y + p.d / 2 + 0.1 })
  }
  set effects(v: boolean) { this.film.isOn = v; this.measure() }
  private dirty = true

  /** How much room the card covers, on the right and at the bottom: the centre of the scene moves accordingly, calmly. */
  margins(dx: number, dy = 0) { this.margin.dx = dx; this.margin.dy = dy; if (this.calm) { this.margin.x = dx; this.margin.y = dy; this.shift() } }
  private shift() { const m = this.margin; if (Math.abs(m.x) > 0.5 || Math.abs(m.y) > 0.5) this.cam.setViewOffset(this.w, this.h, m.x / 2, m.y / 2, this.w, this.h); else this.cam.clearViewOffset() }
  measure() {
    const b = this.canvas.parentElement!.getBoundingClientRect(); this.w = Math.max(1, b.width); this.h = Math.max(1, b.height)
    this.r.setSize(this.w, this.h, false); this.cam.aspect = this.w / this.h; this.cam.fov = this.w / this.h < 0.9 ? 44 : 34
    this.shift()
    this.cam.updateProjectionMatrix(); this.film?.measure(this.w, this.h)
  }
  /** Flies to a place. az = angle, pol = tilt. */
  goTo(id: string, o: { gap?: number; az?: number; polar?: number; instantly?: boolean; dur?: number; end?: () => void } = {}) {
    const l = place(id); if (!l) return; this.orbit = null
    const gap = o.gap ?? 44, az = o.az ?? 0, polar = o.polar ?? 0.86, a = onStage(l.x, l.y, Math.max(0, elevation(l.x, l.y)))
    const ca = a.clone().add(new THREE.Vector3(Math.sin(az) * Math.sin(polar), Math.cos(polar), Math.cos(az) * Math.sin(polar)).multiplyScalar(gap))
    if (o.instantly || this.calm) { this.controls.target.copy(a); this.cam.position.copy(ca); this.flight = null; o.end?.(); return }
    const d = this.controls.target.distanceTo(a)
    this.flight = { t: 0, dur: o.dur ?? Math.min(4.2, 1.2 + d * 0.03), from: this.controls.target.clone(), a, camFrom: this.cam.position.clone(), ca, end: o.end }
  }
  /** What stands at each point of the model, and how high it is. */
  private relief: Float32Array | null = null; private orbit: { a: THREE.Vector3; gap: number; professor: Float32Array; az: number; heading: number; t: number } | null = null
  private peaks() {
    if (!this.relief) {
      const g = (this.relief = new Float32Array(W * H)), raise = (x: number, y: number, h: number) => { const i = Math.round(x), j = Math.round(y); if (i >= 0 && j >= 0 && i < W && j < H) g[j * W + i] = Math.max(g[j * W + i], h) }
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) g[j * W + i] = Math.max(0, elevation(i, j))
      for (const p of this.highrises) for (let dx = -p.w / 2; dx <= p.w / 2 + 0.01; dx += p.w / 3) for (let dy = -p.d / 2; dy <= p.d / 2 + 0.01; dy += p.d / 3) raise(p.x + dx, p.y + dy, p.m.elements[13] + p.h)
      for (const { mesh, pieces } of this.woods.map(k => this.inst[k])) { mesh.geometry.computeBoundingBox(); const up = mesh.geometry.boundingBox!.max.y; for (const { m } of pieces) { const e = m.elements, h = e[13] + up * e[5]; for (const [dx, dy] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]) raise(e[12] + W / 2 + dx, e[14] + H / 2 + dy, h) } }
      for (const s of this.structures) { const b = this.footprint(s.g); if (b.max.x - b.min.x < 6 && b.max.z - b.min.z < 6) for (let x = b.min.x; x <= b.max.x; x += 0.8) for (let z = b.min.z; z <= b.max.z; z += 0.8) raise(x + W / 2, z + H / 2, b.max.y) } // you can see through bridges
    }
    const g = this.relief.slice(); this.clouds.list.forEach(p => { if (p.destination < 0.3) return; const r = Math.ceil(p.s); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const x = Math.round(p.x) + i, y = Math.round(p.y) + j; if (x >= 0 && y >= 0 && x < W && y < H) g[y * W + x] = Math.max(g[y * W + x], p.h + p.s * 0.8) } })
    return (x: number, z: number) => { const i = Math.round(x + W / 2), j = Math.round(z + H / 2); return i < 0 || j < 0 || i >= W || j >= H ? 0 : g[j * W + i] }
  }
  private footprint(o: THREE.Object3D) { const s = o.scale.x; o.scale.setScalar(1); o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o); o.scale.setScalar(s); o.updateMatrixWorld(true); return b }
  /** Gets closer to a place and stops. North stays up as in the game: the view moves only a little, just enough for the best side. Then it barely sways, until the map is touched. */
  visit(id: string) {
    const l = place(id), i = PLACES.indexOf(l); if (!l) return
    let r = 2.5, up = 0, foes = 2.5; for (const p of this.woods.flatMap(k => this.inst[k].pieces)) if (p.loc === i) foes = Math.max(foes, Math.hypot(p.m.elements[12] + W / 2 - l.x, p.m.elements[14] + H / 2 - l.y))
    for (const p of this.highrises) if (p.loc === i) { r = Math.max(r, Math.hypot(p.x - l.x, p.y - l.y)); up = Math.max(up, p.m.elements[13] + p.h) } for (const s of this.structures) if (s.loc === id) { const b = this.footprint(s.g); up = Math.max(up, b.max.y); const halfOne = Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2; r = Math.max(r, Math.min(9, halfOne * 0.8)); foes = Math.max(foes, halfOne + 0.6) }
    const base = Math.max(0, elevation(l.x, l.y)), tall = Math.max(0, up - base), narrow = this.w / this.h < 0.9, { gap, plus } = distance(l.k, r, tall, narrow)
    const a = onStage(l.x, l.y, base + Math.min(3.4, tall * 0.36)), professor = viewpoint(a, gap, Math.min(9, Math.max(r, foes)) + 0.6, this.peaks()).map(p => Math.min(p, plus)), now = this.cam.position.clone().sub(this.controls.target), d0 = now.length(), az0 = Math.atan2(now.x, now.z), az1 = bestSide(professor, az0)
    const p0 = Math.acos(THREE.MathUtils.clamp(now.y / d0, -1, 1)), turnAround = shortestTurn(az0, az1), p1 = tilt(professor, az1), ca = a.clone().add(new THREE.Vector3().setFromSphericalCoords(gap, p1, az1))
    if (this.calm) { this.controls.target.copy(a); this.cam.position.copy(ca); this.flight = this.orbit = null; return }
    this.orbit = { a, gap, professor, az: az1, heading: turnAround < 0 ? -1 : 1, t: 0 }; this.flight = { t: 0, dur: THREE.MathUtils.clamp(2.4 + this.controls.target.distanceTo(a) * 0.035 + Math.abs(turnAround) * 1.6, 2.6, 5), from: this.controls.target.clone(), a, camFrom: this.cam.position.clone(), ca, orb: { az: az0, turnAround, p0, p1, d0, d1: gap } }
  }
  zoom(k: number) { this.orbit = null; const v = this.cam.position.clone().sub(this.controls.target); const L = THREE.MathUtils.clamp(v.length() * k, 16, 135); this.flight = { t: 0, dur: 0.45, from: this.controls.target.clone(), a: this.controls.target.clone(), camFrom: this.cam.position.clone(), ca: this.controls.target.clone().add(v.setLength(L)) } }
  /** Draws the way to go: a paper wave running along the routes, and an arc with the little plane if flying is worth it. */
  private gone: { g: THREE.Group; pearls: THREE.InstancedMesh; p: THREE.Vector3[]; plane: THREE.Group | null; curve: THREE.QuadraticBezierCurve3 | null; lives: number } | null = null
  trace(steps: string[] | null, from: string | null = null) {
    if (this.gone) { this.scene.remove(this.gone.g); this.gone.g.traverse(o => { if (o instanceof THREE.Mesh || o instanceof THREE.Line) { o.geometry.dispose(); (o.material as THREE.Material).dispose() } }); this.gone.pearls.dispose(); this.gone = null } if (!steps?.length) return; this.orbit = null
    const up = (id: string, h = 0.6) => { const l = place(id); return onStage(l.x, l.y, Math.max(0.1, elevation(l.x, l.y)) + h) }, p = [up(steps[0])], g = new THREE.Group()
    for (let i = 1; i < steps.length; i++) { const a = PLACES.findIndex(l => l.id === steps[i - 1]), b = PLACES.findIndex(l => l.id === steps[i]), strokePath = this.points.p.filter(x => (x.a === a && x.b === b) || (x.a === b && x.b === a)).sort((x, y) => (x.a === a ? x.d - y.d : y.d - x.d)); for (const x of strokePath) p.push(new THREE.Vector3().setFromMatrixPosition(x.m).setY(x.m.elements[13] + 0.42)); p.push(up(steps[i])) }
    const pearls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 10, 7), new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false }), p.length); pearls.frustumCulled = false; g.add(pearls); let plane: THREE.Group | null = null, curve: THREE.QuadraticBezierCurve3 | null = null
    if (from) {
      const A = up(from, 1), B = up(steps[0], 1), L = A.distanceTo(B); curve = new THREE.QuadraticBezierCurve3(A, A.clone().lerp(B, 0.5).setY(9 + L * 0.34), B)
      const thread = new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.13, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, toneMapped: false })); plane = new THREE.Group()
      const wings = new THREE.BufferGeometry(); wings.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 2.1, -1.35, 0.25, -1.1, 0, 0, -0.75, 0, 0, 2.1, 0, 0, -0.75, 1.35, 0.25, -1.1, 0, 0, 2.1, 0, -0.75, -1, 0, 0, -0.75], 3)); wings.computeVertexNormals()
      plane.add(new THREE.Mesh(wings, new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.35, side: THREE.DoubleSide, flatShading: true }))); g.add(thread, plane)
    }
    this.scene.add(g); this.gone = { g, pearls, p, plane, curve, lives: 26 }; const everyone = curve ? [...p, ...curve.getPoints(8)] : p, box = new THREE.Box3().setFromPoints(everyone), s = box.getSize(new THREE.Vector3()), a = box.getCenter(new THREE.Vector3()).setY(1).add(new THREE.Vector3(0, 0, s.z * 0.07)), gap = THREE.MathUtils.clamp(Math.max(s.x / Math.min(1.5, this.cam.aspect), s.z * 1.15) * 1.75 + 24, 40, 125), ca = a.clone().add(new THREE.Vector3(0, Math.cos(0.72), Math.sin(0.72)).multiplyScalar(gap))
    if (this.calm) { this.controls.target.copy(a); this.cam.position.copy(ca); this.flight = null } else this.flight = { t: 0, dur: 2.1, from: this.controls.target.clone(), a, camFrom: this.cam.position.clone(), ca }
  }
  private run(dt: number, t: number) {
    const v = this.gone; if (!v) return; v.lives -= dt; if (v.lives <= 0) { this.trace(null); return }
    const n = v.p.length, fade = Math.min(1, v.lives / 1.2), hatched = 26 - v.lives, m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), big = THREE.MathUtils.clamp(this.cam.position.distanceTo(this.controls.target) / 62, 0.8, 1.7)
    v.p.forEach((p, i) => { const wave = this.calm ? 0.4 : Math.pow(Math.max(0, Math.sin(t * 5.2 - i * 0.42)), 3), k = Math.max(0.0001, (0.62 + wave * 0.85) * fade * big * (this.calm ? 1 : THREE.MathUtils.clamp(hatched * 34 - i, 0, 1))); v.pearls.setMatrixAt(i, m.compose(p, q, s.setScalar(i === n - 1 ? k * 1.9 : k))) }); v.pearls.instanceMatrix.needsUpdate = true
    if (v.plane && v.curve) { const u = this.calm ? 0.5 : (hatched / 3.4) % 1, here = v.curve.getPoint(u), then = v.curve.getPoint(Math.min(1, u + 0.02)); v.plane.position.copy(here); if (u < 0.98) v.plane.lookAt(then); v.plane.rotateZ(Math.sin(t * 2.6) * 0.22); v.plane.scale.setScalar(big * 1.25 * fade * Math.min(1, u * 9, (1 - u) * 9 + 0.05)) }
  }
  thunder(id = 'nuvema-town') { // paper bolt: used for the title and at key moments
    if (this.calm) return
    const l = place(id), p = onStage(l.x, l.y, 0), pt = [p.clone().setY(34)]; let x = p.x + 4, z = p.z
    for (let y = 30; y > 0; y -= 3.4) { x += (Math.random() - 0.5) * 5; z += (Math.random() - 0.5) * 3; pt.push(new THREE.Vector3(THREE.MathUtils.lerp(p.x, x, y / 34), y, THREE.MathUtils.lerp(p.z, z, y / 34))) }
    pt.push(p); if (this.lightning) { this.scene.remove(this.lightning); this.lightning.geometry.dispose() }
    this.lightning = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pt), new THREE.LineBasicMaterial({ color: '#dff6ff', transparent: true })); this.scene.add(this.lightning)
    this.flash.position.set(p.x, 12, p.z); this.shake = 1
  }
  private applyLight(l: LightState, k: number) {
    const o = this.light; o.sun.lerp(l.sun, k); o.sky.lerp(l.sky, k); o.ground.lerp(l.ground, k); o.background.lerp(l.background, k); o.sea.lerp(l.sea, k); o.wave.lerp(l.wave, k); o.dir.lerp(l.dir, k)
    o.i += (l.i - o.i) * k; o.ambient += (l.ambient - o.ambient) * k; o.night += (l.night - o.night) * k
    const nb = FOG[this.state.weather], fg = this.scene.fog as THREE.Fog; fg.near += (nb[0] - fg.near) * k; fg.far += (nb[1] - fg.far) * k; this.uClouds.value += ((this.calm ? 0 : { clear: 0.13, clouds: 0.34, rain: 0.2, storm: 0.24, snow: 0.12, fog: 0, sand: 0.1 }[this.state.weather]) * (1 - o.night * 0.6) - this.uClouds.value) * k
    this.sun.color.copy(o.sun); this.sun.intensity = o.i; this.hemi.color.copy(o.sky); this.hemi.groundColor.copy(o.ground); this.hemi.intensity = o.ambient * (1 + this.wet * 3)
    ;(this.scene.background as THREE.Color).copy(o.background); this.scene.fog!.color.copy(o.background); this.sea.color.copy(o.sea); this.waves.forEach(m => m.color.copy(o.wave)); this.uNight.value = o.night
    this.clouds.mat.emissive.copy(o.sky); this.clouds.mat.emissiveIntensity = 0.3 - o.night * 0.24; this.tint.copy(o.sun).lerp(new THREE.Color(1, 1, 1), 0.5).multiplyScalar(1.12 - o.night * 0.38)
    this.film.tune({ glow: 0.05 + o.night * 0.42, threshold: 1.6 - o.night * 1.05, vignette: 0.26 + o.night * 0.16, blur: 1 })
  }
  private turn = (now: number) => {
    if (!this.liveScene) return
    requestAnimationFrame(this.turn)
    if (document.hidden || this.pause) { this.t0 = now; return }
    const rough = Math.max(0, (now - this.t0) / 1000); // the first frame may carry a time already gone by
    this.t0 = now
    // if the device struggles, lower the resolution instead of stuttering
    this.slowly = this.slowly * 0.95 + (rough > 0.03 && rough < 0.3 ? 0.05 : 0); if (!this.fixed && this.slowly > 0.7 && this.film.isOn) { this.film.isOn = false; this.slowly = 0 } else if (!this.fixed && this.slowly > 0.7 && this.dpr > 0.8) { this.dpr = Math.max(0.8, this.dpr * 0.8); this.r.setPixelRatio(this.dpr); this.measure(); this.slowly = 0 }
    this.step(Math.min(0.05, rough)); this.film.render(); this.plates()
  }
  /** Moves the scene forward without drawing it (useful for testing too). */
  step(dt: number) {
    this.t += dt; const t = this.calm ? 0 : this.t; this.uT.value = t
    this.applyLight(lightOf(this.state.daytime, this.state.weather), this.calm ? 1 : 1 - Math.exp(-dt * 1.6))

    const mg = this.margin; if (Math.abs(mg.dx - mg.x) + Math.abs(mg.dy - mg.y) > 0.4) { const k = 1 - Math.exp(-dt * 6); mg.x += (mg.dx - mg.x) * k; mg.y += (mg.dy - mg.y) * k; this.shift(); this.cam.updateProjectionMatrix() }
    if (this.flight) {
      const v = this.flight; v.t = Math.min(1, v.t + dt / v.dur); const e = soft(v.t), d = v.from.distanceTo(v.a)
      this.controls.target.lerpVectors(v.from, v.a, e); const q = v.orb, jump = Math.sin(e * Math.PI)
      if (q) this.cam.position.setFromSphericalCoords(THREE.MathUtils.lerp(q.d0, q.d1, e) + jump * Math.min(12, d * 0.16), Math.max(0.25, THREE.MathUtils.lerp(q.p0, q.p1, e) - jump * Math.min(0.14, d * 0.004)), q.az + q.turnAround * e).add(this.controls.target)
      else { this.cam.position.lerpVectors(v.camFrom, v.ca, e); this.cam.position.y += jump * Math.min(12, d * 0.14) }
      if (v.t >= 1) { this.flight = null; v.end?.() }
    } else if (this.orbit && !this.title && !this.calm) { const o = this.orbit; o.t += dt; const az = o.az + o.heading * SWAYS * Math.sin((o.t / SLOW_TURN) * Math.PI * 2) * Math.min(1, o.t / 8); this.controls.target.copy(o.a); this.cam.position.setFromSphericalCoords(o.gap, tilt(o.professor, az), az).add(o.a)
    } else if (this.title && !this.calm) { const v = this.cam.position.clone().sub(this.controls.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.022); this.cam.position.copy(this.controls.target).add(v) }
    const g = this.controls.target; g.x = THREE.MathUtils.clamp(g.x, -W / 2, W / 2); g.z = THREE.MathUtils.clamp(g.z, -H / 2, H / 2)
    this.controls.enabled = !this.flight && !this.title; this.controls.update()

    // pop-up opening of the places
    let moved = this.dirty
    for (let i = 0; i < PLACES.length; i++) { if (this.delay[i] > 0) { this.delay[i] -= dt; moved = true; continue } const d = this.target[i] - this.opensUp[i]; if (d) { this.opensUp[i] = Math.abs(d) < dt / 1.5 ? this.target[i] : this.opensUp[i] + Math.sign(d) * dt / 1.5; moved = true } }
    if (moved) {
      const m = new THREE.Matrix4(), s = new THREE.Matrix4()
      for (const { mesh, pieces } of this.inst) { pieces.forEach((p, i) => { const a = this.opensUp[p.loc], k = a <= 0 ? 0.0001 : spring(Math.min(1, Math.max(0.0001, a * 1.35 - (i % 9) * 0.035))); mesh.setMatrixAt(i, m.copy(p.m).multiply(s.makeScale(Math.min(1, k + 0.2), k, Math.min(1, k + 0.2)))) }); mesh.instanceMatrix.needsUpdate = true }
      for (const x of this.structures) { const a = this.opensUp[PLACES.findIndex(l => l.id === x.loc)], k = a <= 0 ? 0.0001 : Math.max(0.0001, spring(a)); x.g.scale.setScalar(k); x.g.visible = a > 0 }
      this.points.p.forEach((p, i) => { const a = Math.min(this.opensUp[p.a], this.opensUp[p.b]), k = THREE.MathUtils.clamp(a * 2 - p.d, 0.0001, 1); this.points.mesh.setMatrixAt(i, m.copy(p.m).multiply(s.makeScale(k, k, k))) }); this.points.mesh.instanceMatrix.needsUpdate = true
      this.dirty = false; this.streetlights.step(this.opensUp, this.h)
    }
    this.structures.forEach(x => x.g.visible && x.animate!(t, this.light.night))
    this.clouds.step(dt, t, this.cam.position, this.controls.target, this.calm)

    this.waves.forEach((m, i) => { m.opacity = (0.62 - i * 0.12) * (0.62 + 0.38 * Math.sin(t * 0.9 - i * 1.1)) })
    const view = this.cam.position.distanceTo(this.controls.target); this.me.step(dt, t, view, this.calm); this.me.g.visible = this.ring.visible = !this.title; const sc = THREE.MathUtils.clamp(view / 46, 0.7, 2.2)
    if (this.place) this.knock(); const here = this.state.where ?? STOPS[this.state.m].place, j = PLACES.findIndex(l => l.id === here); this.folk.city(!this.title && !this.calm && PLACES[j].k === 'city' && this.opensUp[j] > 0.98 ? here : null, footprints(this.highrises, j), this.w < 700 ? 5 : 8); if (!this.calm) this.folk.step(dt, THREE.MathUtils.clamp(view / 26, 0.8, 2.8), this.me); this.folk.g.visible = !this.title && view < 90
    this.fauna.guide = this.me.behind(1.25 * (this.me.g.scale.x || 1))
    const pu = (t * 0.4) % 1; this.ring.position.copy(this.me.g.position).setY(this.me.h + 0.1); this.ring.scale.setScalar((0.5 + pu * 1.3) * sc); (this.ring.material as THREE.MeshBasicMaterial).opacity = 0.7 * (1 - pu)
    this.run(dt, t); this.sheets.forEach((x, i) => { x.o.rotation.y = t * 1.1 + i; x.o.position.y += Math.sin(t * 2 + i) * 0.0025; x.o.scale.setScalar(sc * 0.9) })

    // particles around the point being looked at
    const ap = this.air.geometry.attributes.position as THREE.BufferAttribute, st = this.state.season, tm = this.state.weather, raining = tm === 'rain' || tm === 'storm', vy = raining ? 34 : tm === 'snow' ? 3.2 : tm === 'sand' ? 0.5 : [1.1, -0.25, 1.7, 1.5][st], vx = raining ? 3 : tm === 'sand' ? 21 : tm === 'snow' ? 1 : st === 2 ? 1.5 : 0.4
    if (tm === 'storm' && !this.calm && !this.title && Math.random() < dt * 0.09) { this.wet = 1; this.onLightning?.() } this.wet = Math.max(0, this.wet - dt * 2.6)
    this.air.position.set(g.x, 0, g.z); this.air.visible = !this.calm
    if (!this.calm) { for (let i = 0; i < this.airV.length; i++) { const v = this.airV[i]; let y = ap.getY(i) - dt * vy * (0.5 + v), x = ap.getX(i) + dt * (Math.sin(t * (0.4 + v) + i) * (raining ? 0 : 1.4) + vx * (0.7 + v * 0.6)); if (y < 0) y = 30; if (y > 30) y = 0; if (x > 45) x = -45; ap.setXYZ(i, x, y, ap.getZ(i)) } ap.needsUpdate = true }
    ;(this.air.material as THREE.PointsMaterial).opacity = raining ? 0.8 : st === 1 && tm !== 'sand' && tm !== 'snow' ? 0.35 + this.light.night * 0.6 : 0.9

    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 1.7); const f = this.shake * (Math.sin(this.shake * 46) > -0.2 ? 1 : 0.2); this.flash.intensity = f * 900; if (this.lightning) (this.lightning.material as THREE.LineBasicMaterial).opacity = f }
    const gap = this.cam.position.distanceTo(g); if (!this.calm) this.comings.step(dt, t, g, this.light.night)
    if (!this.title) this.fauna.step(this.calm ? 0 : dt, t, this.cam, g, gap, this.tint, this.light.dir, i => this.opensUp[i]); this.fauna.g.visible = !this.title
    // shadows: the sun follows the gaze
    const am = THREE.MathUtils.clamp(gap * 0.85, 26, 95), oc = this.sun.shadow.camera
    if (Math.abs(oc.right - am) > am * 0.08) { oc.left = oc.bottom = -am; oc.right = oc.top = am; oc.updateProjectionMatrix() }
    this.sun.target.position.copy(g); this.sun.position.copy(g).add(this.light.dir)
    this.r.shadowMap.needsUpdate = true
  }
  private plates() {
    const gap = this.cam.position.distanceTo(this.controls.target)

    if (this.onLabels) {
      const v = new THREE.Vector3()
      const head = this.me.h + this.me.g.scale.y * 1.75 // the name sits above the hat, not over the face
      this.onLabels(PLACES.map((l, i) => { const base = Math.max(0.2, elevation(l.x, l.y)) + (l.k === 'city' ? 2.2 : 1.2); v.copy(onStage(l.x, l.y, Math.hypot(this.me.x - l.x, this.me.y - l.y) < 3 ? Math.max(base, head) : base)).project(this.cam); return { id: l.id, x: (v.x * 0.5 + 0.5) * this.w, y: (-v.y * 0.5 + 0.5) * this.h, v: this.opensUp[i] > 0.6 && v.z < 1 && !this.title && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.05, nearbyStars: gap } }))
    }
  }
  close() { this.liveScene = false; this.controls.dispose(); this.film.toss(); this.r.dispose() }
}
