import * as THREE from 'three'
import { MapControls } from 'three/examples/jsm/controls/MapControls.js'
import { LUOGHI, STRADE, luogo } from '../data/luoghi'
import { FERMATE } from '../data/fermate'
import { FOGLI } from '../data/leggende'
import { inclina, migliorLato, panorama, versoCorto } from './panorama'
import { creaOnde, creaTerreno, dipingi, inScena, quota, strada, W, H } from './terreno'
import { creaStrutture, type Struttura } from './oggetti'
import { abete, CHIOME, creaPezzi, fuoriStrada, frondoso, sasso, type Edificio, type Pezzo } from './paese'
import { MODELLI } from './case'
import { Allenatore, type Eroe } from './allenatore'
import { vestiEdifici, vestiTerra } from './trame'
import { Pellicola } from './pellicola'
import { Fauna } from './fauna'
import type { Posto } from '../lib/edifici'
import { ingombri, Passanti } from './passanti'
import { Lampioni, Viavai, animaMare, batuffolo, ciuffo, ventila } from './vita'
import { GRIGIO, type Meteo, type Momento } from '../lib/tempo'

const C = (h: string) => new THREE.Color(h)
interface Luce { sole: THREE.Color; i: number; dir: THREE.Vector3; cielo: THREE.Color; suolo: THREE.Color; amb: number; sfondo: THREE.Color; mare: THREE.Color; onda: THREE.Color; notte: number }
const LUCI: Record<Momento, Luce> = {
  mattino: { sole: C('#ffdcb4'), i: 2.5, dir: new THREE.Vector3(62, 38, 26), cielo: C('#f3e4ee'), suolo: C('#a9b2b0'), amb: 1.35, sfondo: C('#fbd9c0'), mare: C('#6db9cb'), onda: C('#ffffff'), notte: 0 },
  giorno: { sole: C('#fff6e6'), i: 2.7, dir: new THREE.Vector3(40, 66, 34), cielo: C('#dcefff'), suolo: C('#a9b9a4'), amb: 1.35, sfondo: C('#b4e0f4'), mare: C('#3fa9d6'), onda: C('#ffffff'), notte: 0 },
  sera: { sole: C('#ffb387'), i: 2.5, dir: new THREE.Vector3(-64, 27, 22), cielo: C('#f0b8b4'), suolo: C('#8a8cc0'), amb: 1.5, sfondo: C('#f4b49a'), mare: C('#8193c9'), onda: C('#ffd9c2'), notte: 0.45 },
  notte: { sole: C('#a9c2ff'), i: 1.05, dir: new THREE.Vector3(-34, 58, -22), cielo: C('#4a62a8'), suolo: C('#141d3c'), amb: 0.95, sfondo: C('#101a38'), mare: C('#1a2a59'), onda: C('#7f9be0'), notte: 1 },
}
/** La luce dell'ora, velata dal tempo che fa. */
const velate = new Map<string, Luce>()
function luceDi(o: Momento, w: Meteo): Luce {
  const k = o + w, gia = velate.get(k); if (gia) return gia
  const l = LUCI[o], g = GRIGIO[w], v = C(w === 'sabbia' ? '#d6a761' : w === 'neve' ? '#cddcea' : w === 'nebbia' ? '#d5dee3' : '#71849a').multiplyScalar(1 - l.notte * 0.84), n: Luce = { ...l, i: l.i * (1 - g * 0.8), amb: l.amb * (1 + (w === 'temporale' ? -0.22 : g * 0.14)), sole: l.sole.clone().lerp(C('#dfe8f2'), g * 0.7), cielo: l.cielo.clone().lerp(v, g * 0.5), suolo: l.suolo, sfondo: l.sfondo.clone().lerp(v, g), mare: l.mare.clone().lerp(v, g * 0.55), notte: Math.min(1, l.notte + (w === 'temporale' ? 0.35 : 0)) }
  velate.set(k, n); return n
}
const NEBBIA: Record<Meteo, [number, number]> = { sereno: [130, 300], nuvole: [110, 270], pioggia: [70, 200], temporale: [60, 180], neve: [70, 200], nebbia: [30, 105], sabbia: [40, 130] }
export interface StatoMondo { m: number; stagione: number; momento: Momento; meteo: Meteo; trovati: string[]; tutto: boolean; rete: boolean; compagno: number | null; /** dove si trova davvero chi gioca, se il 3DS lo dice */ dove: string | null; /** come è vestito chi cammina sulla mappa */ eroe: Eroe }
interface Volo { t: number; dur: number; da: THREE.Vector3; a: THREE.Vector3; cda: THREE.Vector3; ca: THREE.Vector3; fine?: () => void; /** gira intorno al bersaglio mentre si avvicina: direzione, inclinazione e distanza, prima e dopo */ sfera?: { az: number; gira: number; p0: number; p1: number; d0: number; d1: number } }
const molla = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -9 * t) * Math.cos(t * 9.5))
const dolce = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
/** Per la camera: parte e si ferma piano, senza lo strappo a metà strada. */
const morbido = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2
const ONDEGGIA = 0.07, GIRO_LENTO = 70 // quanto oscilla la vista da fermi (radianti) e in quanti secondi

export class Mondo {
  scena = new THREE.Scene(); cam = new THREE.PerspectiveCamera(34, 1, 1, 420); r: THREE.WebGLRenderer; ctl: MapControls
  private sole = new THREE.DirectionalLight(); private emi = new THREE.HemisphereLight(); private lampo = new THREE.PointLight('#8fdcff', 0, 0, 1.4)
  private luce = { ...LUCI.giorno, sole: LUCI.giorno.sole.clone(), dir: LUCI.giorno.dir.clone(), cielo: LUCI.giorno.cielo.clone(), suolo: LUCI.giorno.suolo.clone(), sfondo: LUCI.giorno.sfondo.clone(), mare: LUCI.giorno.mare.clone(), onda: LUCI.giorno.onda.clone() }
  private terra: THREE.MeshStandardMaterial; private mare: THREE.MeshStandardMaterial; private onde: THREE.LineBasicMaterial[] = []
  private uNotte = { value: 0 }; private uNubi = { value: 0 }; private bagno = 0; private fiocco: THREE.Texture; private goccia: THREE.Texture; suFulmine: (() => void) | null = null; private uT = { value: 0 }; private film: Pellicola; private fauna = new Fauna(); private lampioni: Lampioni; private viavai = new Viavai(); private matNuvole: THREE.MeshStandardMaterial; private tinta = new THREE.Color()
  private ist: { mesh: THREE.InstancedMesh; pezzi: Pezzo[] }[] = []; private palazzi: Edificio[] = []; private boschi: number[] = []; private prato = 0; private uNeve = { value: 0 }; private strutture: Struttura[]
  private apre = new Float32Array(LUOGHI.length); private bersaglio = new Float32Array(LUOGHI.length); private ritardo = new Float32Array(LUOGHI.length)
  private nuvole: THREE.InstancedMesh; private puff: { x: number; y: number; z: number; s: number; f: number; loc: number; v: number }[] = []
  private punti: { mesh: THREE.InstancedMesh; p: { a: number; b: number; m: THREE.Matrix4; v: number; d: number }[] }
  private io = new Allenatore(); private anello: THREE.Mesh; private fogli: { id: string; o: THREE.Group; l: number }[] = []
  private aria: THREE.Points; private ariaV: Float32Array; private stato: StatoMondo = { m: 0, stagione: 0, momento: 'giorno', meteo: 'sereno', trovati: [], tutto: false, rete: false, compagno: null, dove: null, eroe: 'm' }
  private volo: Volo | null = null; private vivo = true; private t0 = performance.now(); private t = 0; private w = 1; private h = 1; private lento = 0; private dpr: number
  private margine = { dx: 0, dy: 0, x: 0, y: 0 }; // dove deve stare il centro, e dove sta adesso
  private fulmine: THREE.Line | null = null; private scossa = 0; titolo = false; calmo: boolean; pausa = false; fisso = false
  suEtichette: ((p: { id: string; x: number; y: number; v: boolean; vic: number }[]) => void) | null = null
  suFoglio: ((id: string) => void) | null = null; suTocco: (() => void) | null = null; suPokemon: ((id: number, loc: string | null) => void) | null = null

  constructor(private tela: HTMLCanvasElement, calmo: boolean) {
    this.calmo = calmo
    this.r = new THREE.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' })
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.75); this.r.setPixelRatio(this.dpr)
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap; this.r.shadowMap.autoUpdate = false
    this.r.toneMapping = THREE.NeutralToneMapping; this.r.toneMappingExposure = 0.9
    const mat = (c: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, metalness: 0, flatShading: true, ...o })

    this.scena.background = new THREE.Color(); this.scena.fog = new THREE.Fog('#fff', 130, 300)
    const s = this.sole; s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.05; s.shadow.radius = 3
    s.shadow.camera.near = 1; s.shadow.camera.far = 240
    this.scena.add(s, s.target, this.emi, this.lampo)

    this.terra = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 })
    vestiTerra(this.terra, { uT: this.uT, uNubi: this.uNubi, uNeve: this.uNeve })
    const suolo = new THREE.Mesh(creaTerreno(), this.terra); suolo.receiveShadow = true; this.scena.add(suolo)
    const orologio = { uT: this.uT, uNotte: this.uNotte }; this.mare = mat('#74c3dc', { roughness: 0.55, flatShading: false }); animaMare(this.mare, orologio)
    const acqua = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), this.mare); acqua.receiveShadow = true; this.scena.add(acqua)
    creaOnde().forEach((g, i) => { const m = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.5 - i * 0.1 }); this.onde.push(m); const l = new THREE.LineSegments(g, m); l.position.y = 0.06; this.scena.add(l) })

    // edifici, tetti, alberi
    const { case_, abeti, frondosi, centri, palestre, sassi, libero: sgombro } = creaPezzi()
    const foglie = mat('#ffffff', { vertexColors: true, flatShading: false }); ventila(foglie, orologio, 0.02)
    const crea = (geo: THREE.BufferGeometry, m: THREE.Material, pezzi: Pezzo[], tinge = true) => { const mesh = new THREE.InstancedMesh(geo, m, pezzi.length), k = new THREE.Color(); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; if (tinge && pezzi[0]?.c) pezzi.forEach((p, i) => mesh.setColorAt(i, k.set(p.c!))); this.scena.add(mesh); this.ist.push({ mesh, pezzi }); return this.ist.length - 1 }
    const me_ = mat('#ffffff', { vertexColors: true, flatShading: false }); vestiEdifici(me_, { uNotte: this.uNotte, uNeve: this.uNeve }); this.palazzi = [...case_, ...centri, ...palestre]
    for (const tipo of new Set(this.palazzi.map(p => p.tipo))) { const v = this.palazzi.filter(p => p.tipo === tipo), geo = MODELLI[tipo].geo(), k = new THREE.Color(), tinta = (di: (p: Edificio) => string) => new THREE.InstancedBufferAttribute(new Float32Array(v.flatMap(p => k.set(di(p)).toArray())), 3); geo.setAttribute('aMuro', tinta(p => p.c)); geo.setAttribute('aTetto', tinta(p => p.t)); crea(geo, me_, v, false) }
    this.boschi = [crea(abete(), foglie, abeti), crea(frondoso(), foglie, frondosi)]; crea(sasso(), mat('#ffffff'), sassi)
    const erba: Pezzo[] = [], me = mat('#ffffff', { side: THREE.DoubleSide, flatShading: false }); ventila(me, orologio, 0.34)
    LUOGHI.forEach((l, i) => { const n = l.k === 'percorso' || l.k === 'rovina' ? 62 : l.k === 'bosco' ? 74 : l.k === 'citta' ? 16 : 0; if (['desert-resort', 'relic-castle', 'route-4'].includes(l.id)) return; for (let k = 0; k < n; k++) { const a = k * 2.399 + i, q = 1.1 + Math.sqrt(k / n) * 5.4, x = l.x + Math.cos(a) * q + Math.sin(k * 7.1) * 0.5, y = l.y + Math.sin(a) * q + Math.cos(k * 5.3) * 0.5, h = quota(x, y), citta = l.k === 'citta'; if (h > 0 && h < 5 && sgombro(x, y) && fuoriStrada(x, y, 0.45)) erba.push({ loc: i, m: new THREE.Matrix4().compose(inScena(x, y, h), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a), new THREE.Vector3(1, 1, 1).multiplyScalar((0.7 + ((k * 37) % 10) / 14) * (citta ? 0.5 : 1))) }) } })
    this.prato = crea(ciuffo(), me, erba); this.ist[this.prato].mesh.castShadow = false
    this.lampioni = new Lampioni(orologio); this.scena.add(this.lampioni.o, this.viavai.g, this.fauna.g)
    this.strutture = creaStrutture(mat); this.strutture.forEach(x => this.scena.add(x.g))

    // strade cucite: piccoli punti di filo
    const pp: (typeof this.punti)['p'] = []
    for (const [a, b] of STRADE) {
      const tratto = strada(a, b), ia = LUOGHI.findIndex(l => l.id === a), ib = LUOGHI.findIndex(l => l.id === b)
      for (const { u, x, y, ang, h } of tratto.slice(1, -1)) {
        const alto = (d: number) => { if (h !== undefined) return h + 0.02; const q = quota(x + Math.cos(ang) * d, y - Math.sin(ang) * d); return q < 0 ? 0.1 : q }, su = alto(0.3), giu = alto(-0.3) // il filo segue la pendenza
        pp.push({ a: ia, b: ib, v: 0, d: u, m: new THREE.Matrix4().compose(inScena(x, y, (su + giu) / 2 + 0.06), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ang, Math.atan2(su - giu, 0.6), 'YXZ')), new THREE.Vector3(1, 1, 1)) })
      }
    }
    this.punti = { p: pp, mesh: new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.07, 0.15), mat('#e0402f', { roughness: 0.8 }), pp.length) }
    this.punti.mesh.frustumCulled = false; this.scena.add(this.punti.mesh)

    // nuvole di carta sulle zone non ancora raggiunte
    const lista = this.puff
    const casuale = (() => { let a = 7; return () => { a = (a * 16807) % 2147483647; return a / 2147483647 } })()
    for (let y = -8; y < H + 10; y += 5.2) for (let x = -10; x < W + 12; x += 5.2) {
      let loc = -1, best = 1e9
      LUOGHI.forEach((l, i) => { const d = Math.hypot(l.x - x, l.y - y); if (d < best) { best = d; loc = i } })
      if (best > 17) continue
      const suolo = Math.max(0, quota(x, y))
      for (let k = 0; k < 3; k++) lista.push({ x: x + (casuale() - 0.5) * 5, z: y + (casuale() - 0.5) * 5, y: suolo * 0.8 + 1.9 + casuale() * 2.6, s: 2.5 + casuale() * 2.1, f: casuale() * 9, loc, v: 1 })
    }
    this.matNuvole = mat('#ffffff', { emissive: C('#ffffff'), emissiveIntensity: 0.14, flatShading: false, roughness: 1 })
    this.nuvole = new THREE.InstancedMesh(batuffolo(), this.matNuvole, lista.length)
    this.nuvole.castShadow = this.nuvole.receiveShadow = true; this.nuvole.frustumCulled = false; this.scena.add(this.nuvole)

    // chi gioca, con un cerchio ai piedi per ritrovarlo da lontano
    this.anello = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e0402f', transparent: true, depthWrite: false }))
    this.scena.add(this.io.g, this.anello, this.gente.g)

    // fogli nascosti
    const carta = mat('#ffffff', { side: THREE.DoubleSide, emissive: C('#ffd76a'), emissiveIntensity: 0.5 })
    for (const x of FOGLI) {
      const l = luogo(x.l), g = new THREE.Group(), px = l.x + x.dx, py = l.y + x.dy
      const a = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.95), carta), b = a.clone(); a.rotation.y = 0.5; a.position.x = -0.27; b.rotation.y = -0.5; b.position.x = 0.27
      g.add(a, b); g.position.copy(inScena(px, py, Math.max(0.1, quota(px, py)) + 1.15)); this.scena.add(g); this.fogli.push({ id: x.id, o: g, l: LUOGHI.indexOf(l) })
    }

    // petali, foglie, neve
    const N = 1400, pa = new Float32Array(N * 3); this.ariaV = new Float32Array(N)
    for (let i = 0; i < N; i++) { pa[i * 3] = (Math.random() - 0.5) * 90; pa[i * 3 + 1] = Math.random() * 30; pa[i * 3 + 2] = (Math.random() - 0.5) * 70; this.ariaV[i] = Math.random() }
    const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(pa, 3))
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; const cx = cv.getContext('2d')!; cx.fillStyle = '#fff'; cx.beginPath(); cx.ellipse(16, 16, 14, 9, 0.6, 0, 7); cx.fill()
    this.fiocco = new THREE.CanvasTexture(cv); const cg = document.createElement('canvas'); cg.width = cg.height = 64; const gx = cg.getContext('2d')!; gx.strokeStyle = '#fff'; gx.lineWidth = 2.6; gx.lineCap = 'round'; gx.beginPath(); gx.moveTo(35, 5); gx.lineTo(29, 59); gx.stroke(); this.goccia = new THREE.CanvasTexture(cg)
    this.aria = new THREE.Points(ag, new THREE.PointsMaterial({ size: 0.42, map: this.fiocco, transparent: true, depthWrite: false, alphaTest: 0.2 })); this.aria.frustumCulled = false; this.scena.add(this.aria)

    const c = new MapControls(this.cam, tela); this.ctl = c
    c.enableDamping = true; c.dampingFactor = 0.08; c.minDistance = 16; c.maxDistance = 135; c.minPolarAngle = 0.2; c.maxPolarAngle = 1.12; c.zoomToCursor = true; c.screenSpacePanning = false
    c.addEventListener('start', () => { this.volo = null; this.orbita = null; this.suTocco?.() })
    this.vai('nuvema-town', { dist: 60, subito: true })
    let giu = { x: 0, y: 0 }
    tela.addEventListener('pointerdown', e => { giu = { x: e.clientX, y: e.clientY } })
    tela.addEventListener('pointerup', e => {
      if (Math.hypot(e.clientX - giu.x, e.clientY - giu.y) > 7) return
      const b = tela.getBoundingClientRect(), v = new THREE.Vector3()
      const pk = this.fauna.tocca(e.clientX - b.left, e.clientY - b.top, this.cam, b.width, b.height)
      for (const x of this.fogli) { if (!x.o.visible) continue; v.copy(x.o.position).project(this.cam); if (v.z < 1 && Math.hypot((v.x * 0.5 + 0.5) * b.width - (e.clientX - b.left), (-v.y * 0.5 + 0.5) * b.height - (e.clientY - b.top)) < 30) { this.suFoglio?.(x.id); return } }
      if (pk) this.suPokemon?.(pk.id, pk.loc)
    })
    tela.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons) return; const b = tela.getBoundingClientRect(); tela.style.cursor = this.fauna.tocca(e.clientX - b.left, e.clientY - b.top, this.cam, b.width, b.height) ? 'pointer' : '' })
    tela.addEventListener('webglcontextlost', e => e.preventDefault())
    this.film = new Pellicola(this.r, this.scena, this.cam)
    this.applicaLuce(LUCI.giorno, 1)
    requestAnimationFrame(this.giro)
  }

  aggiorna(n: StatoMondo, subito = false) {
    const p = this.stato, stag = n.stagione !== p.stagione || !this.terra.map
    this.stato = n
    if (stag) {
      this.terra.map?.dispose(); const x = new THREE.CanvasTexture(dipingi(n.stagione)); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; this.terra.map = x; this.terra.needsUpdate = true
      this.uNeve.value = n.stagione === 3 ? 1 : 0; const col = new THREE.Color()
      this.boschi.forEach((k, tipo) => { const { mesh, pezzi } = this.ist[k], tinte = CHIOME[n.stagione][tipo]; pezzi.forEach((_, i) => { const h = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1; mesh.setColorAt(i, col.set(tinte[Math.floor(h * tinte.length)]).multiplyScalar(0.94 + ((i * 37) % 11) * 0.011)) }); mesh.instanceColor!.needsUpdate = true })
      const er = this.ist[this.prato], te = [['#8fcf6a', '#b4de83', '#f2a9c4'], ['#4fae5c', '#74c66a', '#3f9a58'], ['#d99a3c', '#e8bb5c', '#c9743a'], ['#e9f1f7', '#cfe0ec', '#b9d3c4']][n.stagione]; er.pezzi.forEach((_, i) => er.mesh.setColorAt(i, col.set(te[(i * 5) % 3]))); er.mesh.instanceColor!.needsUpdate = true
      const am = this.aria.material as THREE.PointsMaterial; void am
    }
    LUOGHI.forEach((l, i) => { const a = n.tutto || l.m <= n.m ? 1 : 0; if (this.bersaglio[i] !== a) { this.bersaglio[i] = a; this.ritardo[i] = subito ? 0 : 0.35 + Math.random() * 0.5 } if (subito) this.apre[i] = a })
    const am = this.aria.material as THREE.PointsMaterial, w = n.meteo, piove = w === 'pioggia' || w === 'temporale'; this.aria.geometry.setDrawRange(0, piove || w === 'neve' || w === 'sabbia' ? 1400 : 420)
    if (n.meteo !== p.meteo || stag) { am.map = piove ? this.goccia : this.fiocco; am.needsUpdate = true; am.color.set(piove ? '#e2f0ff' : w === 'neve' ? '#ffffff' : w === 'sabbia' ? '#ecc27a' : ['#f7a9c4', '#fff3b0', '#e58a45', '#ffffff'][n.stagione]); am.size = piove ? 2.3 : w === 'neve' ? 0.42 : w === 'sabbia' ? 0.26 : [0.46, 0.2, 0.52, 0.3][n.stagione] }
    if (subito) this.applicaLuce(luceDi(n.momento, n.meteo), 1) // chi apre di notte trova già la notte
    this.sporco = true
    const f = luogo(n.dove ?? FERMATE[n.m].luogo); this.io.veste(n.eroe); this.io.vai(f.id, id => { const k = LUOGHI.findIndex(l => l.id === id); return this.bersaglio[k] === 1 }, subito || this.titolo)
    this.fogli.forEach(x => { x.o.visible = !n.trovati.includes(x.id) && this.bersaglio[x.l] === 1 })
    if (n.m !== p.m || n.rete !== p.rete || n.compagno !== p.compagno || n.dove !== p.dove || n.tutto !== p.tutto || stag || subito) this.fauna.imposta(n.tutto ? FERMATE.length - 1 : n.m, n.stagione, n.rete, i => this.bersaglio[i] === 1, n.compagno ? { id: n.compagno, x: f.x + 1.6, y: f.y + 2.2 } : null)
  }
  private gente = new Passanti(); private dove_: { loc: string; tipo: Posto | null } | null = null
  /** Chi gioca è entrato in un edificio: sul plastico cammina fino alla porta giusta, o a una casa qualunque se non si sa quale. */
  dentro(q: { loc: string; tipo: Posto | null } | null) { this.dove_ = q; if (!q) this.io.entra(null) }
  private bussa() {
    const q = this.dove_; if (!q || this.stato.dove !== q.loc) return; const i = LUOGHI.findIndex(l => l.id === q.loc), l = LUOGHI[i], qui = this.palazzi.filter(p => p.loc === i)
    const cerca: Partial<Record<Posto, string[]>> = { centro: ['centro'], palestra: ['palestra', 'museo'], museo: ['museo'], scuola: ['scuola'], laboratorio: ['laboratorio'], negozio: ['palazzina', 'emporio'] }, giusti = qui.filter(p => q.tipo && cerca[q.tipo]?.includes(p.tipo)), case_ = qui.filter(p => !['centro', 'palestra', 'museo', 'scuola', 'laboratorio'].includes(p.tipo))
    const d = (p: Edificio) => Math.hypot(p.x - l.x, p.y - l.y), p = [...(giusti.length ? giusti : case_.length ? case_ : qui)].sort((a, b) => d(a) - d(b))[0]; if (p) this.io.entra({ x: p.x + p.porta, y: p.y + p.d / 2 + 0.1 })
  }
  set effetti(v: boolean) { this.film.accesa = v; this.misura() }
  private sporco = true

  /** Quanto spazio copre la card, a destra e in basso: il centro della scena si sposta di conseguenza, con calma. */
  margini(dx: number, dy = 0) { this.margine.dx = dx; this.margine.dy = dy; if (this.calmo) { this.margine.x = dx; this.margine.y = dy; this.sposta() } }
  private sposta() { const m = this.margine; if (Math.abs(m.x) > 0.5 || Math.abs(m.y) > 0.5) this.cam.setViewOffset(this.w, this.h, m.x / 2, m.y / 2, this.w, this.h); else this.cam.clearViewOffset() }
  misura() {
    const b = this.tela.parentElement!.getBoundingClientRect(); this.w = Math.max(1, b.width); this.h = Math.max(1, b.height)
    this.r.setSize(this.w, this.h, false); this.cam.aspect = this.w / this.h; this.cam.fov = this.w / this.h < 0.9 ? 44 : 34
    this.sposta()
    this.cam.updateProjectionMatrix(); this.film?.misura(this.w, this.h)
  }
  /** Vola su un luogo. az = angolo, pol = inclinazione. */
  vai(id: string, o: { dist?: number; az?: number; pol?: number; subito?: boolean; dur?: number; fine?: () => void } = {}) {
    const l = luogo(id); if (!l) return; this.orbita = null
    const dist = o.dist ?? 44, az = o.az ?? 0, pol = o.pol ?? 0.86, a = inScena(l.x, l.y, Math.max(0, quota(l.x, l.y)))
    const ca = a.clone().add(new THREE.Vector3(Math.sin(az) * Math.sin(pol), Math.cos(pol), Math.cos(az) * Math.sin(pol)).multiplyScalar(dist))
    if (o.subito || this.calmo) { this.ctl.target.copy(a); this.cam.position.copy(ca); this.volo = null; o.fine?.(); return }
    const d = this.ctl.target.distanceTo(a)
    this.volo = { t: 0, dur: o.dur ?? Math.min(4.2, 1.2 + d * 0.03), da: this.ctl.target.clone(), a, cda: this.cam.position.clone(), ca, fine: o.fine }
  }
  /** Che cosa c'è in ogni punto del plastico, e quanto è alto. */
  private rilievo: Float32Array | null = null; private orbita: { a: THREE.Vector3; dist: number; prof: Float32Array; az: number; verso: number; t: number } | null = null
  private cime() {
    if (!this.rilievo) {
      const g = (this.rilievo = new Float32Array(W * H)), alza = (x: number, y: number, h: number) => { const i = Math.round(x), j = Math.round(y); if (i >= 0 && j >= 0 && i < W && j < H) g[j * W + i] = Math.max(g[j * W + i], h) }
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) g[j * W + i] = Math.max(0, quota(i, j))
      for (const p of this.palazzi) for (let dx = -p.w / 2; dx <= p.w / 2 + 0.01; dx += p.w / 3) for (let dy = -p.d / 2; dy <= p.d / 2 + 0.01; dy += p.d / 3) alza(p.x + dx, p.y + dy, p.m.elements[13] + p.h)
      for (const { mesh, pezzi } of this.boschi.map(k => this.ist[k])) { mesh.geometry.computeBoundingBox(); const su = mesh.geometry.boundingBox!.max.y; for (const { m } of pezzi) { const e = m.elements, h = e[13] + su * e[5]; for (const [dx, dy] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]) alza(e[12] + W / 2 + dx, e[14] + H / 2 + dy, h) } }
      for (const s of this.strutture) { const b = this.ingombro(s.g); if (b.max.x - b.min.x < 6 && b.max.z - b.min.z < 6) for (let x = b.min.x; x <= b.max.x; x += 0.8) for (let z = b.min.z; z <= b.max.z; z += 0.8) alza(x + W / 2, z + H / 2, b.max.y) } // i ponti si guardano attraverso
    }
    const g = this.rilievo.slice(); this.puff.forEach(p => { if (this.bersaglio[p.loc]) return; const r = Math.ceil(p.s); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const x = Math.round(p.x) + i, y = Math.round(p.z) + j; if (i * i + j * j <= p.s * p.s && x >= 0 && y >= 0 && x < W && y < H) g[y * W + x] = Math.max(g[y * W + x], p.y + p.s * 0.8) } })
    return (x: number, z: number) => { const i = Math.round(x + W / 2), j = Math.round(z + H / 2); return i < 0 || j < 0 || i >= W || j >= H ? 0 : g[j * W + i] }
  }
  private ingombro(o: THREE.Object3D) { const s = o.scale.x; o.scale.setScalar(1); o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o); o.scale.setScalar(s); o.updateMatrixWorld(true); return b }
  /** Si avvicina a un posto e si ferma. Il nord resta in alto come nel gioco: la vista si sposta di poco, quanto basta per il lato migliore. Poi ondeggia appena, finché non si tocca la mappa. */
  visita(id: string) {
    const l = luogo(id), i = LUOGHI.indexOf(l); if (!l) return
    let r = 2.5, su = 0, suoi = 2.5; for (const p of this.boschi.flatMap(k => this.ist[k].pezzi)) if (p.loc === i) suoi = Math.max(suoi, Math.hypot(p.m.elements[12] + W / 2 - l.x, p.m.elements[14] + H / 2 - l.y))
    for (const p of this.palazzi) if (p.loc === i) { r = Math.max(r, Math.hypot(p.x - l.x, p.y - l.y)); su = Math.max(su, p.m.elements[13] + p.h) } for (const s of this.strutture) if (s.loc === id) { const b = this.ingombro(s.g); su = Math.max(su, b.max.y); const mezza = Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2; r = Math.max(r, Math.min(9, mezza * 0.8)); suoi = Math.max(suoi, mezza + 0.6) }
    const base = Math.max(0, quota(l.x, l.y)), alto = Math.max(0, su - base), stretto = this.w / this.h < 0.9, dist = THREE.MathUtils.clamp((9 + Math.min(9, r) * 1.05 + alto * 0.95) * (stretto ? 1.16 : 1), 17, stretto ? 36 : 31)
    const a = inScena(l.x, l.y, base + Math.min(3.4, alto * 0.36)), prof = panorama(a, dist, Math.min(9, Math.max(r, suoi)) + 0.6, this.cime()), ora = this.cam.position.clone().sub(this.ctl.target), d0 = ora.length(), az0 = Math.atan2(ora.x, ora.z), az1 = migliorLato(prof, az0)
    const p0 = Math.acos(THREE.MathUtils.clamp(ora.y / d0, -1, 1)), gira = versoCorto(az0, az1), p1 = inclina(prof, az1), ca = a.clone().add(new THREE.Vector3().setFromSphericalCoords(dist, p1, az1))
    if (this.calmo) { this.ctl.target.copy(a); this.cam.position.copy(ca); this.volo = this.orbita = null; return }
    this.orbita = { a, dist, prof, az: az1, verso: gira < 0 ? -1 : 1, t: 0 }; this.volo = { t: 0, dur: THREE.MathUtils.clamp(2.4 + this.ctl.target.distanceTo(a) * 0.035 + Math.abs(gira) * 1.6, 2.6, 5), da: this.ctl.target.clone(), a, cda: this.cam.position.clone(), ca, sfera: { az: az0, gira, p0, p1, d0, d1: dist } }
  }
  zoom(k: number) { this.orbita = null; const v = this.cam.position.clone().sub(this.ctl.target); const L = THREE.MathUtils.clamp(v.length() * k, 16, 135); this.volo = { t: 0, dur: 0.45, da: this.ctl.target.clone(), a: this.ctl.target.clone(), cda: this.cam.position.clone(), ca: this.ctl.target.clone().add(v.setLength(L)) } }
  /** Disegna la strada da fare: un'onda di carta che corre sui percorsi, e un arco con l'aeroplanino se conviene volare. */
  private via: { g: THREE.Group; perle: THREE.InstancedMesh; p: THREE.Vector3[]; aereo: THREE.Group | null; curva: THREE.QuadraticBezierCurve3 | null; vive: number } | null = null
  traccia(passi: string[] | null, da: string | null = null) {
    if (this.via) { this.scena.remove(this.via.g); this.via.g.traverse(o => { if (o instanceof THREE.Mesh || o instanceof THREE.Line) { o.geometry.dispose(); (o.material as THREE.Material).dispose() } }); this.via.perle.dispose(); this.via = null } if (!passi?.length) return; this.orbita = null
    const su = (id: string, h = 0.6) => { const l = luogo(id); return inScena(l.x, l.y, Math.max(0.1, quota(l.x, l.y)) + h) }, p = [su(passi[0])], g = new THREE.Group()
    for (let i = 1; i < passi.length; i++) { const a = LUOGHI.findIndex(l => l.id === passi[i - 1]), b = LUOGHI.findIndex(l => l.id === passi[i]), tratto = this.punti.p.filter(x => (x.a === a && x.b === b) || (x.a === b && x.b === a)).sort((x, y) => (x.a === a ? x.d - y.d : y.d - x.d)); for (const x of tratto) p.push(new THREE.Vector3().setFromMatrixPosition(x.m).setY(x.m.elements[13] + 0.42)); p.push(su(passi[i])) }
    const perle = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 10, 7), new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false }), p.length); perle.frustumCulled = false; g.add(perle); let aereo: THREE.Group | null = null, curva: THREE.QuadraticBezierCurve3 | null = null
    if (da) {
      const A = su(da, 1), B = su(passi[0], 1), L = A.distanceTo(B); curva = new THREE.QuadraticBezierCurve3(A, A.clone().lerp(B, 0.5).setY(9 + L * 0.34), B)
      const filo = new THREE.Mesh(new THREE.TubeGeometry(curva, 60, 0.13, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, toneMapped: false })); aereo = new THREE.Group()
      const ali = new THREE.BufferGeometry(); ali.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 2.1, -1.35, 0.25, -1.1, 0, 0, -0.75, 0, 0, 2.1, 0, 0, -0.75, 1.35, 0.25, -1.1, 0, 0, 2.1, 0, -0.75, -1, 0, 0, -0.75], 3)); ali.computeVertexNormals()
      aereo.add(new THREE.Mesh(ali, new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.35, side: THREE.DoubleSide, flatShading: true }))); g.add(filo, aereo)
    }
    this.scena.add(g); this.via = { g, perle, p, aereo, curva, vive: 26 }; const tutti = curva ? [...p, ...curva.getPoints(8)] : p, box = new THREE.Box3().setFromPoints(tutti), s = box.getSize(new THREE.Vector3()), a = box.getCenter(new THREE.Vector3()).setY(1).add(new THREE.Vector3(0, 0, s.z * 0.07)), dist = THREE.MathUtils.clamp(Math.max(s.x / Math.min(1.5, this.cam.aspect), s.z * 1.15) * 1.75 + 24, 40, 125), ca = a.clone().add(new THREE.Vector3(0, Math.cos(0.72), Math.sin(0.72)).multiplyScalar(dist))
    if (this.calmo) { this.ctl.target.copy(a); this.cam.position.copy(ca); this.volo = null } else this.volo = { t: 0, dur: 2.1, da: this.ctl.target.clone(), a, cda: this.cam.position.clone(), ca }
  }
  private corri(dt: number, t: number) {
    const v = this.via; if (!v) return; v.vive -= dt; if (v.vive <= 0) { this.traccia(null); return }
    const n = v.p.length, sfuma = Math.min(1, v.vive / 1.2), nato = 26 - v.vive, m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), grande = THREE.MathUtils.clamp(this.cam.position.distanceTo(this.ctl.target) / 62, 0.8, 1.7)
    v.p.forEach((p, i) => { const onda = this.calmo ? 0.4 : Math.pow(Math.max(0, Math.sin(t * 5.2 - i * 0.42)), 3), k = Math.max(0.0001, (0.62 + onda * 0.85) * sfuma * grande * (this.calmo ? 1 : THREE.MathUtils.clamp(nato * 34 - i, 0, 1))); v.perle.setMatrixAt(i, m.compose(p, q, s.setScalar(i === n - 1 ? k * 1.9 : k))) }); v.perle.instanceMatrix.needsUpdate = true
    if (v.aereo && v.curva) { const u = this.calmo ? 0.5 : (nato / 3.4) % 1, qui = v.curva.getPoint(u), poi = v.curva.getPoint(Math.min(1, u + 0.02)); v.aereo.position.copy(qui); if (u < 0.98) v.aereo.lookAt(poi); v.aereo.rotateZ(Math.sin(t * 2.6) * 0.22); v.aereo.scale.setScalar(grande * 1.25 * sfuma * Math.min(1, u * 9, (1 - u) * 9 + 0.05)) }
  }
  tuono(id = 'nuvema-town') { // saetta di carta: usata al titolo e nei momenti chiave
    if (this.calmo) return
    const l = luogo(id), p = inScena(l.x, l.y, 0), pt = [p.clone().setY(34)]; let x = p.x + 4, z = p.z
    for (let y = 30; y > 0; y -= 3.4) { x += (Math.random() - 0.5) * 5; z += (Math.random() - 0.5) * 3; pt.push(new THREE.Vector3(THREE.MathUtils.lerp(p.x, x, y / 34), y, THREE.MathUtils.lerp(p.z, z, y / 34))) }
    pt.push(p); if (this.fulmine) { this.scena.remove(this.fulmine); this.fulmine.geometry.dispose() }
    this.fulmine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pt), new THREE.LineBasicMaterial({ color: '#dff6ff', transparent: true })); this.scena.add(this.fulmine)
    this.lampo.position.set(p.x, 12, p.z); this.scossa = 1
  }
  private applicaLuce(l: Luce, k: number) {
    const o = this.luce; o.sole.lerp(l.sole, k); o.cielo.lerp(l.cielo, k); o.suolo.lerp(l.suolo, k); o.sfondo.lerp(l.sfondo, k); o.mare.lerp(l.mare, k); o.onda.lerp(l.onda, k); o.dir.lerp(l.dir, k)
    o.i += (l.i - o.i) * k; o.amb += (l.amb - o.amb) * k; o.notte += (l.notte - o.notte) * k
    const nb = NEBBIA[this.stato.meteo], fg = this.scena.fog as THREE.Fog; fg.near += (nb[0] - fg.near) * k; fg.far += (nb[1] - fg.far) * k; this.uNubi.value += ((this.calmo ? 0 : { sereno: 0.13, nuvole: 0.34, pioggia: 0.2, temporale: 0.24, neve: 0.12, nebbia: 0, sabbia: 0.1 }[this.stato.meteo]) * (1 - o.notte * 0.6) - this.uNubi.value) * k
    this.sole.color.copy(o.sole); this.sole.intensity = o.i; this.emi.color.copy(o.cielo); this.emi.groundColor.copy(o.suolo); this.emi.intensity = o.amb * (1 + this.bagno * 3)
    ;(this.scena.background as THREE.Color).copy(o.sfondo); this.scena.fog!.color.copy(o.sfondo); this.mare.color.copy(o.mare); this.onde.forEach(m => m.color.copy(o.onda)); this.uNotte.value = o.notte
    this.matNuvole.emissive.copy(o.cielo); this.matNuvole.emissiveIntensity = 0.3 - o.notte * 0.24; this.tinta.copy(o.sole).lerp(new THREE.Color(1, 1, 1), 0.5).multiplyScalar(1.12 - o.notte * 0.38)
    this.film.regola({ bagliore: 0.05 + o.notte * 0.42, soglia: 1.6 - o.notte * 1.05, vignetta: 0.26 + o.notte * 0.16, sfoca: 1 })
  }
  private giro = (ora: number) => {
    if (!this.vivo) return
    requestAnimationFrame(this.giro)
    if (document.hidden || this.pausa) { this.t0 = ora; return }
    const grezzo = Math.max(0, (ora - this.t0) / 1000); // il primo fotogramma può portare un'ora già passata
    this.t0 = ora
    // se il dispositivo fatica, abbassa la risoluzione invece di scattare
    this.lento = this.lento * 0.95 + (grezzo > 0.03 && grezzo < 0.3 ? 0.05 : 0); if (!this.fisso && this.lento > 0.7 && this.film.accesa) { this.film.accesa = false; this.lento = 0 } else if (!this.fisso && this.lento > 0.7 && this.dpr > 0.8) { this.dpr = Math.max(0.8, this.dpr * 0.8); this.r.setPixelRatio(this.dpr); this.misura(); this.lento = 0 }
    this.passo(Math.min(0.05, grezzo)); this.film.gira(); this.targhe()
  }
  /** Avanza la scena senza disegnarla (utile anche per provarla). */
  passo(dt: number) {
    this.t += dt; const t = this.calmo ? 0 : this.t; this.uT.value = t
    this.applicaLuce(luceDi(this.stato.momento, this.stato.meteo), this.calmo ? 1 : 1 - Math.exp(-dt * 1.6))

    const mg = this.margine; if (Math.abs(mg.dx - mg.x) + Math.abs(mg.dy - mg.y) > 0.4) { const k = 1 - Math.exp(-dt * 6); mg.x += (mg.dx - mg.x) * k; mg.y += (mg.dy - mg.y) * k; this.sposta(); this.cam.updateProjectionMatrix() }
    if (this.volo) {
      const v = this.volo; v.t = Math.min(1, v.t + dt / v.dur); const e = morbido(v.t), d = v.da.distanceTo(v.a)
      this.ctl.target.lerpVectors(v.da, v.a, e); const q = v.sfera, salto = Math.sin(e * Math.PI)
      if (q) this.cam.position.setFromSphericalCoords(THREE.MathUtils.lerp(q.d0, q.d1, e) + salto * Math.min(12, d * 0.16), Math.max(0.25, THREE.MathUtils.lerp(q.p0, q.p1, e) - salto * Math.min(0.14, d * 0.004)), q.az + q.gira * e).add(this.ctl.target)
      else { this.cam.position.lerpVectors(v.cda, v.ca, e); this.cam.position.y += salto * Math.min(12, d * 0.14) }
      if (v.t >= 1) { this.volo = null; v.fine?.() }
    } else if (this.orbita && !this.titolo && !this.calmo) { const o = this.orbita; o.t += dt; const az = o.az + o.verso * ONDEGGIA * Math.sin((o.t / GIRO_LENTO) * Math.PI * 2) * Math.min(1, o.t / 8); this.ctl.target.copy(o.a); this.cam.position.setFromSphericalCoords(o.dist, inclina(o.prof, az), az).add(o.a)
    } else if (this.titolo && !this.calmo) { const v = this.cam.position.clone().sub(this.ctl.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.022); this.cam.position.copy(this.ctl.target).add(v) }
    const g = this.ctl.target; g.x = THREE.MathUtils.clamp(g.x, -W / 2, W / 2); g.z = THREE.MathUtils.clamp(g.z, -H / 2, H / 2)
    this.ctl.enabled = !this.volo && !this.titolo; this.ctl.update()

    // apertura pop-up dei luoghi
    let mosso = this.sporco
    for (let i = 0; i < LUOGHI.length; i++) { if (this.ritardo[i] > 0) { this.ritardo[i] -= dt; mosso = true; continue } const d = this.bersaglio[i] - this.apre[i]; if (d) { this.apre[i] = Math.abs(d) < dt / 1.5 ? this.bersaglio[i] : this.apre[i] + Math.sign(d) * dt / 1.5; mosso = true } }
    if (mosso) {
      const m = new THREE.Matrix4(), s = new THREE.Matrix4()
      for (const { mesh, pezzi } of this.ist) { pezzi.forEach((p, i) => { const a = this.apre[p.loc], k = a <= 0 ? 0.0001 : molla(Math.min(1, Math.max(0.0001, a * 1.35 - (i % 9) * 0.035))); mesh.setMatrixAt(i, m.copy(p.m).multiply(s.makeScale(Math.min(1, k + 0.2), k, Math.min(1, k + 0.2)))) }); mesh.instanceMatrix.needsUpdate = true }
      for (const x of this.strutture) { const a = this.apre[LUOGHI.findIndex(l => l.id === x.loc)], k = a <= 0 ? 0.0001 : Math.max(0.0001, molla(a)); x.g.scale.setScalar(k); x.g.visible = a > 0 }
      this.punti.p.forEach((p, i) => { const a = Math.min(this.apre[p.a], this.apre[p.b]), k = THREE.MathUtils.clamp(a * 2 - p.d, 0.0001, 1); this.punti.mesh.setMatrixAt(i, m.copy(p.m).multiply(s.makeScale(k, k, k))) }); this.punti.mesh.instanceMatrix.needsUpdate = true
      this.sporco = false; this.lampioni.passo(this.apre, this.h)
    }
    this.strutture.forEach(x => x.g.visible && x.anima!(t, this.luce.notte))
    const nm = this.nuvole.instanceMatrix.array as Float32Array
    let nn = 0; this.puff.forEach(p => { const a = this.apre[p.loc]; if (a >= 1) return; const k = Math.max(0.0001, (1 - dolce(a)) * p.s), j = nn++ * 16; // le nuvole già sollevate non si disegnano
      nm[j] = nm[j + 5] = nm[j + 10] = k; nm[j + 15] = 1; nm[j + 12] = p.x - W / 2 + Math.sin(t * 0.18 + p.f) * 0.7; nm[j + 13] = p.y + Math.sin(t * 0.5 + p.f * 2) * 0.16 + a * 7; nm[j + 14] = p.z - H / 2 + Math.cos(t * 0.14 + p.f) * 0.5 }); this.nuvole.count = nn; this.nuvole.instanceMatrix.needsUpdate = true

    this.onde.forEach((m, i) => { m.opacity = (0.62 - i * 0.12) * (0.62 + 0.38 * Math.sin(t * 0.9 - i * 1.1)) })
    const vista = this.cam.position.distanceTo(this.ctl.target); this.io.passo(dt, t, vista, this.calmo); this.io.g.visible = this.anello.visible = !this.titolo; const sc = THREE.MathUtils.clamp(vista / 46, 0.7, 2.2)
    if (this.dove_) this.bussa(); const qui = this.stato.dove ?? FERMATE[this.stato.m].luogo, j = LUOGHI.findIndex(l => l.id === qui); this.gente.citta(!this.titolo && !this.calmo && LUOGHI[j].k === 'citta' && this.apre[j] > 0.98 ? qui : null, ingombri(this.palazzi, j), this.w < 700 ? 5 : 8); if (!this.calmo) this.gente.passo(dt, THREE.MathUtils.clamp(vista / 26, 0.8, 2.8), this.io); this.gente.g.visible = !this.titolo && vista < 90
    this.fauna.guida = this.io.dietro(1.25 * (this.io.g.scale.x || 1))
    const pu = (t * 0.4) % 1; this.anello.position.copy(this.io.g.position).setY(this.io.h + 0.1); this.anello.scale.setScalar((0.5 + pu * 1.3) * sc); (this.anello.material as THREE.MeshBasicMaterial).opacity = 0.7 * (1 - pu)
    this.corri(dt, t); this.fogli.forEach((x, i) => { x.o.rotation.y = t * 1.1 + i; x.o.position.y += Math.sin(t * 2 + i) * 0.0025; x.o.scale.setScalar(sc * 0.9) })

    // particelle attorno al punto guardato
    const ap = this.aria.geometry.attributes.position as THREE.BufferAttribute, st = this.stato.stagione, mt = this.stato.meteo, piove = mt === 'pioggia' || mt === 'temporale', vy = piove ? 34 : mt === 'neve' ? 3.2 : mt === 'sabbia' ? 0.5 : [1.1, -0.25, 1.7, 1.5][st], vx = piove ? 3 : mt === 'sabbia' ? 21 : mt === 'neve' ? 1 : st === 2 ? 1.5 : 0.4
    if (mt === 'temporale' && !this.calmo && !this.titolo && Math.random() < dt * 0.09) { this.bagno = 1; this.suFulmine?.() } this.bagno = Math.max(0, this.bagno - dt * 2.6)
    this.aria.position.set(g.x, 0, g.z); this.aria.visible = !this.calmo
    if (!this.calmo) { for (let i = 0; i < this.ariaV.length; i++) { const v = this.ariaV[i]; let y = ap.getY(i) - dt * vy * (0.5 + v), x = ap.getX(i) + dt * (Math.sin(t * (0.4 + v) + i) * (piove ? 0 : 1.4) + vx * (0.7 + v * 0.6)); if (y < 0) y = 30; if (y > 30) y = 0; if (x > 45) x = -45; ap.setXYZ(i, x, y, ap.getZ(i)) } ap.needsUpdate = true }
    ;(this.aria.material as THREE.PointsMaterial).opacity = piove ? 0.8 : st === 1 && mt !== 'sabbia' && mt !== 'neve' ? 0.35 + this.luce.notte * 0.6 : 0.9

    if (this.scossa > 0) { this.scossa = Math.max(0, this.scossa - dt * 1.7); const f = this.scossa * (Math.sin(this.scossa * 46) > -0.2 ? 1 : 0.2); this.lampo.intensity = f * 900; if (this.fulmine) (this.fulmine.material as THREE.LineBasicMaterial).opacity = f }
    const dist = this.cam.position.distanceTo(g); if (!this.calmo) this.viavai.passo(dt, t, g, this.luce.notte)
    if (!this.titolo) this.fauna.passo(this.calmo ? 0 : dt, t, this.cam, g, dist, this.tinta, this.luce.dir, i => this.apre[i]); this.fauna.g.visible = !this.titolo
    // ombre: il sole segue lo sguardo
    const am = THREE.MathUtils.clamp(dist * 0.85, 26, 95), oc = this.sole.shadow.camera
    if (Math.abs(oc.right - am) > am * 0.08) { oc.left = oc.bottom = -am; oc.right = oc.top = am; oc.updateProjectionMatrix() }
    this.sole.target.position.copy(g); this.sole.position.copy(g).add(this.luce.dir)
    this.r.shadowMap.needsUpdate = true
  }
  private targhe() {
    const dist = this.cam.position.distanceTo(this.ctl.target)

    if (this.suEtichette) {
      const v = new THREE.Vector3()
      const testa = this.io.h + this.io.g.scale.y * 1.75 // il nome sta sopra il cappello, non sul viso
      this.suEtichette(LUOGHI.map((l, i) => { const base = Math.max(0.2, quota(l.x, l.y)) + (l.k === 'citta' ? 2.2 : 1.2); v.copy(inScena(l.x, l.y, Math.hypot(this.io.x - l.x, this.io.y - l.y) < 3 ? Math.max(base, testa) : base)).project(this.cam); return { id: l.id, x: (v.x * 0.5 + 0.5) * this.w, y: (-v.y * 0.5 + 0.5) * this.h, v: this.apre[i] > 0.6 && v.z < 1 && !this.titolo && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.05, vic: dist } }))
    }
  }
  chiudi() { this.vivo = false; this.ctl.dispose(); this.film.butta(); this.r.dispose() }
}
