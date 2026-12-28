// Dal vivo: un diorama ad altezza d'occhi. Quinte di carta, erba al vento, cielo e luce dell'ora vera.
import { biomaDi, type Bioma } from '../lib/bioma'
import * as THREE from 'three'
import { specie } from '../lib/dati'
import { GRIGIO, type Meteo, type Momento } from '../lib/tempo'
import { TINTE } from '../ui/tinte'
import type { Posto } from '../lib/edifici'
import { colorate, type Parte } from './paese'
import { Figura, GENTE, partiDi, spalti, type Aspetto } from './gente'
import { arreda, sala, type Arredo } from './interni'
import { parti, type Eroe } from './allenatore'
import { alberoGeo, unisci } from './oggetti'
import { Colpi, diPersona } from './colpi'
import { Pellicola } from './pellicola'
import { Pupazzo, prendiFoglio, type Posa } from './pupazzi'

const C = (h: THREE.ColorRepresentation) => new THREE.Color(h)
const CIELO: Record<Momento, { su: string; giu: string; sole: string; i: number; dir: [number, number, number]; amb: number; suolo: string; notte: number }> = {
  mattino: { su: '#6fb6e6', giu: '#ffdcb8', sole: '#ffd9a8', i: 2.5, dir: [16, 9, 6], amb: 1.3, suolo: '#a8b48c', notte: 0 },
  giorno: { su: '#2f9be0', giu: '#cdeefa', sole: '#fff3da', i: 2.8, dir: [9, 17, 9], amb: 1.35, suolo: '#9fb78c', notte: 0 },
  sera: { su: '#3c3f94', giu: '#ff9a5f', sole: '#ff9a5a', i: 2.7, dir: [-17, 6, 3], amb: 1.05, suolo: '#84607a', notte: 0.4 },
  notte: { su: '#060d2a', giu: '#2c4a92', sole: '#a9c4ff', i: 1.9, dir: [-8, 13, 7], amb: 1.25, suolo: '#1c2c5c', notte: 1 },
}
// colori per stagione: suolo, erba (tre tinte), chiome (tre tinte), colline
const STAG = [
  { suolo: '#8fc862', erba: ['#7cc255', '#a8dc74', '#5fae4e'], foglia: ['#f3a5c2', '#fbcadb', '#e987ab'], colle: '#86c17c' },
  { suolo: '#7dbb55', erba: ['#6fb84c', '#93cf5f', '#54a24f'], foglia: ['#6dba63', '#8acb6c', '#4f9f5c'], colle: '#74b67c' },
  { suolo: '#d99c42', erba: ['#d98f35', '#eab655', '#bf6c2e'], foglia: ['#e2702c', '#f0a040', '#c94a2a'], colle: '#cf8a4d' },
  { suolo: '#edf4fa', erba: ['#dfeaf3', '#f7fbfe', '#b7cfe0'], foglia: ['#f4f9fd', '#dbe8f2', '#c3d6e4'], colle: '#cbdcea' },
]
const rnd = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
const fiore = () => { const s = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, q = 0.034 + 0.034 * Math.abs(Math.sin(a * 2.5)); if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q); else s.moveTo(q, 0) } return new THREE.ShapeGeometry(s) }
const dolce = (t: number) => t * t * (3 - 2 * t), stretto = (x: number) => Math.min(1, Math.max(0, x))
const mat = (c: THREE.ColorRepresentation, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, flatShading: true, ...o })
/** Le città piccole, dove si lotta in piazza fra le case e non fra i palazzi. */
const PAESI = new Set(['nuvema-town', 'accumula-town', 'striaton-city', 'nacrene-city', 'mistralton-city', 'icirrus-city', 'lacunosa-town', 'undella-town', 'anville-town'])
export interface Scenario { bioma: Bioma; stagione: number; momento: Momento; seme?: number; tipo?: number; meteo: Meteo; /** dentro a un edificio */ posto?: Posto; loc?: string; /** si lotta qui: l'arredo si fa più in là */ lotta?: boolean; /** la sfida che tutti aspettavano: luci e tifo al massimo */ capo?: boolean }
interface Attore { p: Pupazzo; id: number; x: number; z: number; t: number; posa: Posa; vx: number; via: number; base: number }
type Terna = [number, number, number]
interface Azione { t: number; dur: number; f: (k: number, dt: number) => void; fine?: () => void }

const DIR = new THREE.Vector3(), QUI = new THREE.Vector3()
export class Vivo {
  scena = new THREE.Scene(); cam = new THREE.PerspectiveCamera(34, 1, 0.1, 260); r: THREE.WebGLRenderer; film: Pellicola; pausa = false; fisso = false; private mondo = new THREE.Group()
  private sole = new THREE.DirectionalLight(); private emi = new THREE.HemisphereLight(); private colpo = new THREE.PointLight('#fff', 0, 14, 1.3)
  private uT = { value: 0 }; private uVuoto = { value: new THREE.Vector4(0, 0, 1.4, 1) }; private uScossa = { value: new THREE.Vector4(0, 0, 1.2, 0) }
  private attori: Attore[] = []; private azioni: Azione[] = []; private aria?: { o: THREE.Points; v: Float32Array; k: string }; private coriandoli: THREE.InstancedMesh; private cor: { p: THREE.Vector3; v: THREE.Vector3; r: number; g: number; vita: number }[] = []
  private punta = { x: 0, y: 0 }; private ang = 0; private angV = 0; private su = 0; private vista = { d: 9.4, h: 1.75, my: 1.25, x: 0, mx: 0 }; private meta = { ...this.vista }; private scosso = 0
  private sotto = 0; private lampi = false; private emi0 = 1; private lampo = 0; suTuono: (() => void) | null = null; private vivo = true; private t0 = 0; private t = 0; private lento = 0; private dpr = 1; private w = 1; private h = 1; private tinta = new THREE.Color(1, 1, 1); private riflesso = false; private scenario?: Scenario; private anima: ((t: number) => void)[] = []; private M = new THREE.Matrix4(); private palla: THREE.Group; private regolo = new THREE.Group()
  /** la stanza in cui ci si trova, con chi ci lavora; e chi è venuto in visita */ arredo: Arredo | null = null; abitanti: Figura[] = []; private ospiti: Figura[] = []; private tifo: { value: number } | null = null; suTocco: ((a: Attore) => void) | null = null
  colpi: Colpi; private ripresa: (Parameters<Vivo['riprendi']>[0] & { t: number }) | null = null; private passa: { p: THREE.Vector3; s: THREE.Vector3; r: number; f: number; t: number; dur: number } | null = null; private sguardo = new THREE.Vector3(); private passi = new WeakMap<Figura, number>(); private rollio = 0; private spinta = 0; private campo = 1; private fermo = 0; private lentezza = 1; private perQuanto = 0; private fov0 = 34
  constructor(private tela: HTMLCanvasElement, private calmo: boolean, effetti: boolean) {
    this.r = new THREE.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true })
    this.dpr = Math.min(devicePixelRatio || 1, 1.75); this.r.setPixelRatio(this.dpr); this.r.toneMapping = THREE.NeutralToneMapping; this.r.toneMappingExposure = 0.92; this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap
    const s = this.sole; s.castShadow = true; s.shadow.mapSize.set(1536, 1536); s.shadow.bias = -0.0008; s.shadow.normalBias = 0.04; Object.assign(s.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 60 }); s.target.position.set(0, 0, -2)
    this.scena.add(s, s.target, this.emi, this.colpo, this.mondo, this.regolo)
    this.coriandoli = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.09), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 140); this.coriandoli.frustumCulled = false; this.coriandoli.setColorAt(0, C('#fff')); this.scena.add(this.coriandoli)
    for (let i = 0; i < 140; i++) { this.cor.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: Math.random() * 6, g: 1, vita: 0 }); this.coriandoli.setMatrixAt(i, this.M.makeScale(0, 0, 0)) }
    this.colpi = new Colpi((d, f, fine) => this.fai(d, f, fine)); this.scena.add(this.colpi.g)
    this.palla = this.creaPalla(); this.palla.visible = false; this.scena.add(this.palla)
    this.film = new Pellicola(this.r, this.scena, this.cam); this.film.accesa = effetti
    let giu: number | null = null, x0 = 0, da = [0, 0, 0]
    tela.addEventListener('pointerdown', e => { giu = e.pointerId; x0 = e.clientX; da = [e.clientX, e.clientY, performance.now()]; tela.setPointerCapture(e.pointerId) })
    tela.addEventListener('pointermove', e => { const b = tela.getBoundingClientRect(); this.punta = { x: ((e.clientX - b.left) / b.width) * 2 - 1, y: ((e.clientY - b.top) / b.height) * 2 - 1 }; if (giu === e.pointerId) { this.angV -= (e.clientX - x0) * 0.0042; x0 = e.clientX } })
    const su = () => { giu = null }; tela.addEventListener('pointerup', e => { su(); if (this.suTocco && Math.hypot(e.clientX - da[0], e.clientY - da[1]) < 8 && performance.now() - da[2] < 450) { const a = this.chiTocca(e.clientX, e.clientY); if (a) this.suTocco(a) } }); tela.addEventListener('pointercancel', su)
    requestAnimationFrame(this.giro)
  }

  // ── scenografia ─────────────────────────────────────────────────────
  prepara(s: Scenario) {
    this.scenario = s; this.svuota(); this.mondo.position.z = s.lotta && s.posto && s.posto !== 'palestra' ? -1.5 : 0; this.scena.background = null; if (s.posto && s.posto !== 'palestra') { this.stanza(s, s.posto); return }
    const c = CIELO[s.momento], r = rnd(1000 + (s.seme ?? 1) * 97), st = STAG[s.stagione], chiuso = ['grotta', 'cristalli', 'torre', 'rovina', 'palestra', 'palazzo'].includes(s.bioma)
    const g = this.mondo, agg = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, ombre = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = ombre; o.receiveShadow = ombre; g.add(o); return o }
    const sopra = C(chiuso ? { grotta: '#1a1c2c', cristalli: '#0b1a3a', torre: '#1f2036', rovina: '#3a2a22', palestra: '#5d6c92', palazzo: '#241a30' }[s.bioma as 'grotta'] : c.su), sotto = C(chiuso ? { grotta: '#4a4a5e', cristalli: '#1e5f9c', torre: '#5a5878', rovina: '#a8743e', palestra: '#b9c4dc', palazzo: '#6b4a68' }[s.bioma as 'grotta'] : s.bioma === 'deserto' && c.notte < 0.3 ? '#ffe2b0' : c.giu)
    const gr = chiuso ? 0 : GRIGIO[s.meteo], plumbeo = C(s.meteo === 'sabbia' ? '#c99a58' : s.meteo === 'neve' ? '#c3d3e4' : s.meteo === 'nebbia' ? '#cfd9df' : '#66788e').multiplyScalar(1 - c.notte * 0.82); sopra.lerp(plumbeo, gr); sotto.lerp(plumbeo.clone().lerp(C('#ffffff'), 0.25 * (1 - c.notte)), gr * 0.85); this.lampi = !chiuso && s.meteo === 'temporale'
    this.scena.fog = new THREE.Fog(sotto, s.bioma === 'palestra' ? 20 : chiuso ? 9 : s.meteo === 'nebbia' ? 5 : 20 - gr * 9, s.bioma === 'palestra' ? 60 : chiuso ? 34 : s.meteo === 'nebbia' ? 30 : s.meteo === 'sabbia' ? 40 : 88 - gr * 26)
    // cielo sfumato con sole o luna e stelle
    const cm = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: sopra }, b: { value: sotto }, n: { value: chiuso ? 0 : c.notte * (1 - gr) }, s: { value: new THREE.Vector3(...c.dir).setZ(-Math.abs(c.dir[2]) - 14).normalize() }, d: { value: C(c.sole) }, v: { value: chiuso ? 0 : 1 - gr }, uT: this.uT }, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'uniform vec3 a, b, s, d; uniform float n, v, uT; varying vec3 p; float h(vec3 q){return fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5);} void main(){ vec3 q = normalize(p); float y = clamp(q.y * 1.7 + .02, 0., 1.); vec3 c = mix(b, a, pow(y, .62)); float k = dot(q, s); c += v * d * (smoothstep(.9965, .998, k) * (1.6 - n * .3) + pow(max(k, 0.), 60.) * .35 + pow(max(k, 0.), 7.) * .16); vec3 g = floor(q * 95.); float r = h(g); vec3 f = fract(q * 95.) - .5; c += n * step(.9915, r) * smoothstep(.34, .0, length(f)) * (.7 + .5 * sin(uT * 2. + r * 900.)) * smoothstep(.02, .3, q.y) * 1.5; gl_FragColor = vec4(c, 1.); }' })
    const cie = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 20), cm); cie.renderOrder = -5; g.add(cie)
    this.sole.color.set(chiuso ? { grotta: '#ffd9a8', cristalli: '#8fd2ff', torre: '#cdd6ff', rovina: '#ffcf8a', palestra: '#ffffff', palazzo: '#ffe6cf' }[s.bioma as 'grotta'] : c.sole); this.sole.intensity = chiuso ? 2.1 : c.i * (1 - gr * 0.62); if (gr) this.sole.color.lerp(C('#dfe8f2'), gr * 0.7); this.sole.position.fromArray(chiuso ? [5, 15, 7] : c.dir).add(this.sole.target.position)
    this.emi.color.copy(sopra).lerp(C('#ffffff'), chiuso ? 0.25 : 0.62 - c.notte * 0.45); this.emi.groundColor.set(chiuso ? sotto : c.suolo); this.emi.intensity = this.emi0 = chiuso ? 1.5 : c.amb * (1 + gr * 0.18)
    this.tinta.copy(this.sole.color).lerp(C('#ffffff'), 0.55).multiplyScalar((chiuso ? 1.02 : 1.12 - c.notte * 0.34) * (1 - gr * 0.14)); this.riflesso = s.bioma === 'mare'; this.r.toneMappingExposure = { palestra: 0.86, palazzo: 0.95 }[s.bioma as 'palestra'] ?? (chiuso ? 1.1 : s.stagione === 3 ? 1 : 1.16)
    this.film.regola({ fuoco: [0.5, 0.5], ampiezza: [0.62, 0.36], sfoca: 1, satura: 1.12, bagliore: s.bioma === 'palestra' ? 0.1 : chiuso ? 0.4 : 0.07 + c.notte * 0.36, soglia: s.bioma === 'palestra' ? 1.5 : chiuso ? 0.9 : 1.6 - c.notte * 0.8, vignetta: chiuso ? 0.5 : 0.3 + c.notte * 0.15 })

    // quinte: colline ritagliate, sempre più pallide verso l'orizzonte
    const quinta = (z: number, alto: number, onda: number, col: THREE.Color, dente = 0) => {
      const sh = new THREE.Shape(), L = Math.abs(z) * 1.6 + 26, N = 70, f = r() * 50; sh.moveTo(-L, -3)
      for (let i = 0; i <= N; i++) { const x = -L + (2 * L * i) / N, k = Math.abs(x) < 7 ? 0.72 : 1; sh.lineTo(x, (alto * (0.55 + 0.45 * Math.sin(x * onda + f) * Math.sin(x * onda * 0.43 + f * 2)) + (dente ? ((i * 7919) % 5) * dente : 0)) * k) } sh.lineTo(L, -3)
      const o = agg(new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false }), mat(col), 0, 0, z, false); o.receiveShadow = true
    }
    const lontano = (hex: string, k: number) => C(hex).lerp(sotto, k)
    if (!chiuso) {
      if (s.bioma === 'deserto') { [[-13, 1.2, 0.2, 0.1], [-22, 2.6, 0.13, 0.28], [-36, 5, 0.09, 0.5], [-56, 9, 0.06, 0.72]].forEach(([z, a, o, k]) => quinta(z, a, o, lontano('#e2b368', k))) }
      else if (s.bioma === 'citta' && PAESI.has(s.loc ?? '')) this.paese(g, r, c.notte, st, lontano, s.stagione === 3)
      else if (s.bioma === 'citta') { [[-15, 4.5, 0.1], [-26, 9, 0.32], [-42, 17, 0.56]].forEach(([z, a, k], j) => { const sh = new THREE.Group(); for (let i = 0; i < 26; i++) { const x = (i - 13) * (2.6 + j * 1.5) + r() * 1.3, h = a * (0.45 + r() * 0.75), w = 1.7 + r() * 1.5 + j; if (Math.abs(x) < 2.4 - j * 0.5) continue; const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1.6).translate(0, h / 2, 0), this.muro(lontano(['#f0e2d2', '#c9d6ea', '#f3cdbb', '#dfe6ee', '#cfe2d6'][i % 5], k), c.notte, 1 - k * 0.6)); o.position.set(x, 0, z + r() * 2); o.castShadow = o.receiveShadow = j < 1; sh.add(o) } g.add(sh) }) }
      else if (s.bioma === 'mare') { [[-46, 5, 0.09, 0.55], [-64, 9, 0.06, 0.76]].forEach(([z, a, o, k]) => quinta(z, a, o, lontano(st.colle, k))) }
      else { [[-12, 1.5, 0.27, 0.06], [-19, 3, 0.19, 0.24], [-30, 5.6, 0.12, 0.46], [-48, 10, 0.075, 0.68], [-70, 17, 0.05, 0.82]].forEach(([z, a, o, k]) => quinta(z, a * (s.bioma === 'bosco' ? 1.35 : 1), o, lontano(st.colle, k))) }
      const nm = new THREE.MeshBasicMaterial({ color: C('#ffffff').lerp(sotto, 0.3 + c.notte * 0.5), fog: false, transparent: true, opacity: 0.92 }), nu: [THREE.Mesh, number][] = [] // nuvole ritagliate
      for (let i = 0; i < 7; i++) { const sh = new THREE.Shape(), L = 5 + r() * 6; sh.moveTo(-L, 0); for (let k = 0; k < 6; k++) { const x = -L + (2 * L * (k + 1)) / 6; sh.quadraticCurveTo(x - L / 6, 1.4 + Math.sin((k + 0.5) * 0.6) * 3 * (0.6 + r() * 0.6), x, k === 5 ? 0 : 0.9) } const o = new THREE.Mesh(new THREE.ShapeGeometry(sh), nm); o.position.set((r() - 0.5) * 110, 17 + r() * 17, -66 - i * 2); g.add(o); nu.push([o, 0.3 + r() * 0.5]) }
      this.anima.push(t => nu.forEach(([o, v], i) => { o.position.x = ((((o.userData.x ??= o.position.x) + t * v + 70) % 140) + 140) % 140 - 70 + i * 0 }))
    }
    // suolo
    const col = { prato: st.suolo, bosco: C(st.suolo).multiplyScalar(0.82), grotta: '#6c6880', cristalli: '#2d4f86', deserto: '#e9bd6e', mare: '#2f9fd0', citta: '#d5d9dc', torre: '#77748f', rovina: '#c08a4c', palestra: '#aab4c2', palazzo: '#cfc3cf' }[s.bioma]
    if (s.bioma === 'mare') {
      const m = mat(C(col).lerp(sotto, 0.12), { flatShading: false, roughness: 0.4 }); m.onBeforeCompile = sh => { sh.uniforms.uT = this.uT; sh.uniforms.uN = { value: c.notte }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vQ = (modelMatrix * vec4(position,1.)).xyz;')
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ; uniform float uT, uN; float hq(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float rq(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hq(i),hq(i+vec2(1,0)),f.x),mix(hq(i+vec2(0,1)),hq(i+vec2(1,1)),f.x),f.y);}')
          .replace('#include <color_fragment>', '#include <color_fragment>\n vec2 u = vQ.xz * vec2(.55, 1.5); float o = rq(u + vec2(uT * .3, uT * .22)) * .6 + rq(u * 2.3 - vec2(uT * .35, 0.)) * .4; diffuseColor.rgb *= .78 + .42 * o; float d = length(vQ.xz); float an = smoothstep(.75, 1., sin(d * 5.2 - uT * 2.6)) * smoothstep(4.4, 1., d) * step(.9, d); float cr = smoothstep(.7, .78, o) * .55; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), max(an * .7, cr) * (1. - uN * .55));')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { vec2 q = vQ.xz * vec2(3.2, 6.); float h = hq(floor(q)); totalEmissiveRadiance += vec3(1.,.95,.82) * step(.93, h) * pow(max(0., sin(uT * 2.4 + h * 700.)), 10.) * 1.5 * smoothstep(9., 0., abs(vQ.x + 2.)); }') }
      const a = agg(new THREE.PlaneGeometry(220, 220).rotateX(-Math.PI / 2), m, 0, 0, 0, false); a.receiveShadow = true
      for (let i = 0; i < 9; i++) { const x = (i % 2 ? 1 : -1) * (5 + r() * 12), h = 0.7 + r() * 2.8; agg(new THREE.IcosahedronGeometry(1, 0).scale(0.9 + r(), h, 0.9 + r()), mat(C('#8d94a5').lerp(sotto, 0.12)), x, h * 0.2, -5 - r() * 20) }
    } else {
      const pg = new THREE.PlaneGeometry(130, 110, 90, 80).rotateX(-Math.PI / 2), pp = pg.attributes.position, cc: number[] = [], b = C(col as string)
      for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), z = pp.getZ(i), d = Math.hypot(x, z), k = stretto((d - 4) / 10), n = Math.sin(x * 0.6 + r() * 0.2) * Math.sin(z * 0.5) ; if (!chiuso && s.bioma !== 'citta') pp.setY(i, n * 0.4 * k + (s.bioma === 'deserto' ? Math.sin(x * 0.25 + z * 0.4) * 0.7 * k : 0)); const q = 0.9 + r() * 0.16; cc.push(b.r * q, b.g * q, b.b * q) }
      pg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); pg.computeVertexNormals(); agg(pg, mat('#ffffff', { vertexColors: true, flatShading: s.bioma !== 'citta' }), 0, 0, -30).castShadow = false
    }
    // erba
    const fitta = { prato: 1, bosco: 0.7, deserto: 0.05, citta: 0 }[s.bioma as 'prato'] ?? 0
    if (fitta) {
      const n = Math.round((innerWidth < 900 ? 4200 : 8200) * fitta * (s.stagione === 3 ? 0.42 : 1)), lama = new THREE.BufferGeometry(); lama.setAttribute('position', new THREE.Float32BufferAttribute([-0.045, 0, 0, 0.045, 0, 0, -0.032, 0.5, 0.02, 0.045, 0, 0, 0.032, 0.5, 0.02, -0.032, 0.5, 0.02, -0.032, 0.5, 0.02, 0.032, 0.5, 0.02, 0, 1, 0.09], 3)); lama.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: 27 }, (_, i) => (i % 3 === 1 ? 1 : i % 3 === 2 ? 0.25 : 0)), 3))
      const m = mat('#ffffff', { side: THREE.DoubleSide, flatShading: false }); m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uT: this.uT, uVuoto: this.uVuoto, uScossa: this.uScossa }); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; uniform vec4 uVuoto, uScossa; varying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\n { vec3 b = instanceMatrix[3].xyz; float y2 = position.y * position.y; vY = position.y; float v = sin(uT * 1.6 + b.x * .55 + b.z * .4) * .6 + sin(uT * 3.7 + b.x * 1.9) * .22; vec2 d = b.xz - uVuoto.xy; float l = length(d); float a = smoothstep(uVuoto.z, uVuoto.z * .35, l) * uVuoto.w; float f = smoothstep(uScossa.z, 0., length(b.xz - uScossa.xy)) * uScossa.w; mat3 inv = transpose(mat3(instanceMatrix)); vec3 w = vec3(v * .24 + d.x / max(l, .1) * a * .9 + sin(uT * 31. + b.x * 9.) * f * .34, 0., v * .1 + d.y / max(l, .1) * a * .9); transformed += normalize(inv * w + 1e-5) * length(w) * y2; transformed.y *= 1. - a * .72; }'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= .66 + .52 * vY;') }
      const e = new THREE.InstancedMesh(lama, m, n), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), co = new THREE.Color(); e.frustumCulled = false; e.receiveShadow = true
      for (let i = 0; i < n; i++) { const vicino = i < n * 0.8, z = vicino ? 5.6 - Math.pow(r(), 0.85) * 15 : -9 - r() * 12, x = (r() - 0.5) * (vicino ? 13 + Math.abs(z) * 1.3 : 46), sentiero = Math.abs(x - Math.sin(z * 0.3) * 1.2) < 0.9 && z < -2.4, h = (0.34 + r() * 0.42) * (sentiero ? 0.25 : 1) * (z > 3 ? 1.35 : 1); e.setMatrixAt(i, this.M.compose(new THREE.Vector3(x, -0.02, z), q.setFromAxisAngle(Y, r() * 6.28), new THREE.Vector3(0.9 + r() * 0.6, h, 1))); e.setColorAt(i, s.bioma === 'deserto' ? co.set('#b9a24f') : co.set(st.erba[Math.floor(r() * 3)]).multiplyScalar(0.92 + r() * 0.2)) }
      g.add(e)
      if (s.stagione < 2) { const f = new THREE.InstancedMesh(fiore(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 90); for (let i = 0; i < 90; i++) { const z = 1.6 - r() * 12; f.setMatrixAt(i, this.M.compose(new THREE.Vector3((i % 2 ? 1 : -1) * (1.5 + r() * 8), 0.4 + r() * 0.22, z), q.setFromEuler(new THREE.Euler(-0.9 + r() * 0.6, r() - 0.5, 0)), new THREE.Vector3(1, 1, 1))); f.setColorAt(i, co.set(['#ffffff', '#ffd84f', '#ff8fb0', '#a9b8ff'][i % 4]).multiplyScalar(1 - c.notte * 0.6)) } g.add(f) }
    }
    // alberi, tronchi e chiome
    if (s.bioma === 'prato' || s.bioma === 'bosco' || s.bioma === 'citta') {
      const viale = s.bioma === 'citta', n = s.bioma === 'bosco' ? 46 : viale ? 12 : 20, mm = mat('#ffffff'), ti = new THREE.InstancedMesh(alberoGeo(), mm, n), co = new THREE.Color(); ti.castShadow = ti.receiveShadow = true; ti.frustumCulled = false
      mm.onBeforeCompile = sh => { sh.uniforms.uT = this.uT; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.x += sin(uT * 1.2 + instanceMatrix[3].x) * position.y * position.y * .012;') }
      for (let i = 0; i < n; i++) { const lato = i % 2 ? 1 : -1, z = -3.4 - r() * 17, x = lato * (3.9 + r() * (s.bioma === 'bosco' ? 9 : 15) + Math.abs(z) * 0.12), k = viale ? 1.5 + r() * 0.5 : 1.9 + r() * 1.7; ti.setMatrixAt(i, this.M.compose(viale ? new THREE.Vector3(lato * 6.1, 0, 0.5 - Math.floor(i / 2) * 2.9) : new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6), new THREE.Vector3(k, k * (1 + r() * 0.5), k))); ti.setColorAt(i, co.set(st.foglia[Math.floor(r() * 3)])) } g.add(ti)
      if (s.bioma === 'bosco') {
        for (let i = 0; i < 9; i++) { const x = (i % 2 ? 1 : -1) * (3.2 + r() * 5), z = -1 - r() * 9, w = 0.28 + r() * 0.3; agg(new THREE.CylinderGeometry(w * 0.8, w * 1.25, 14, 7).translate(0, 7, 0), mat(C('#6b4d42').lerp(sotto, 0.1)), x, 0, z).rotation.z = (r() - 0.5) * 0.08 }
        const lm = new THREE.MeshBasicMaterial({ color: C(c.sole), transparent: true, opacity: 0.09 - c.notte * 0.04, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), fa: THREE.Mesh[] = []
        for (let i = 0; i < 6; i++) { const o = new THREE.Mesh(new THREE.PlaneGeometry(1 + r() * 1.4, 16), lm); o.position.set(-6 + i * 2.5 + r(), 5.4, -2.5 - r() * 5); o.rotation.z = -0.42; g.add(o); fa.push(o) } this.anima.push(t => fa.forEach((o, i) => { o.scale.x = 1 + Math.sin(t * 0.4 + i * 1.9) * 0.35 }))
      }
    }
    if (s.bioma === 'deserto') { for (let i = 0; i < 9; i++) { const x = (i % 2 ? 1 : -1) * (3.6 + r() * 9), z = -2.5 - r() * 12, h = 0.8 + r() * 3.4; agg(new THREE.CylinderGeometry(0.42, 0.5, h, 8).translate(0, h / 2, 0), mat('#d9a95f'), x, -0.1, z).rotation.z = (r() - 0.5) * 0.3; if (r() > 0.5) agg(new THREE.BoxGeometry(1.3, 0.34, 1.3), mat('#e7bd76'), x, h, z) } }
    if (s.bioma === 'grotta' || s.bioma === 'cristalli') {
      const roccia = mat(s.bioma === 'grotta' ? '#5d5a73' : '#2f4a7c'), lu = s.bioma === 'grotta' ? '#ffb35c' : '#5cc8ff', cr = mat(lu, { emissive: C(lu), emissiveIntensity: 1.5 }), vola: THREE.Mesh[] = []
      for (let i = 0; i < 46; i++) { const giu = i % 2, x = (r() - 0.5) * 30, z = -1.5 - r() * 17, h = 1 + r() * 4.2; if (!giu && Math.abs(x) < 3.2) continue; const o = agg(new THREE.ConeGeometry(0.35 + r() * 0.75, h, 6), roccia, x, giu ? 9.2 - h / 2 - r() : h / 2 - 0.1, z); if (giu) o.rotation.x = Math.PI }
      for (const lato of [-1, 1]) for (let i = 0; i < 8; i++) agg(new THREE.IcosahedronGeometry(2.3 + r() * 1.6, 0), roccia, lato * (7.4 + r() * 3), r() * 6, 2 - i * 2.8)
      for (let i = 0; i < (s.bioma === 'cristalli' ? 26 : 10); i++) { const x = (r() - 0.5) * 17, z = -1.8 - r() * 13; if (Math.abs(x) < 2.3) continue; const k = 0.22 + r() * 0.55, su = s.bioma === 'cristalli' && i % 2; const o = agg(new THREE.OctahedronGeometry(k).scale(0.62, 1.5, 0.62), cr, x, su ? 1.6 + r() * 3 : k * 0.9, z, false); o.rotation.set((r() - 0.5) * 0.7, r() * 3, (r() - 0.5) * 0.7); if (su) vola.push(o) }
      const pl = new THREE.PointLight(lu, 26, 17, 1.6); pl.position.set(-4, 2, -4); const p2 = pl.clone(); p2.position.set(4.6, 1.6, -6); g.add(pl, p2); this.anima.push(t => { vola.forEach((o, i) => { o.position.y += Math.sin(t * 0.9 + i * 1.7) * 0.003; o.rotation.y = t * 0.3 + i }); pl.intensity = 24 + Math.sin(t * 2.3) * 4 })
    }
    if (s.bioma === 'citta') { for (const lato of [-1, 1]) for (let i = 0; i < 4; i++) { const x = lato * 4.3, z = 1.5 - i * 4.4; agg(new THREE.CylinderGeometry(0.05, 0.07, 3.3, 6).translate(0, 1.65, 0), mat('#3b4553'), x, 0, z); agg(new THREE.OctahedronGeometry(0.21), mat('#fff0c8', { emissive: C('#ffbf5e'), emissiveIntensity: c.notte > 0.3 ? 3.2 : 0.1 }), x, 3.45, z, false); if (c.notte > 0.3 && i < 2) { const p = new THREE.PointLight('#ffbd66', 13, 9, 1.7); p.position.set(x, 3.2, z); g.add(p) } } for (let i = -9; i < 4; i++) agg(new THREE.BoxGeometry(1.5, 0.02, 0.36), mat('#f3f6f9'), 0, 0.012, i * 1.9, false).receiveShadow = true }
    if (s.bioma === 'torre' || s.bioma === 'rovina' || s.bioma === 'palazzo') {
      const pi = mat({ torre: '#8c8aa6', rovina: '#c58f52', palazzo: '#efe6ee' }[s.bioma as 'torre']), ba = mat({ torre: '#5f5d7a', rovina: '#8f6236', palazzo: '#8b5f80' }[s.bioma as 'torre']), fi = mat('#ffe2a0', { emissive: C(s.bioma === 'torre' ? '#9fb4ff' : '#ffa53d'), emissiveIntensity: 3 }), fuochi: THREE.Mesh[] = []
      for (const lato of [-1, 1]) for (let i = 0; i < 7; i++) { const x = lato * (4.1 + (i % 2) * 0.2), z = 2 - i * 3; const rotta = s.bioma === 'rovina' && r() > 0.6; agg(new THREE.CylinderGeometry(0.46, 0.52, rotta ? 2 + r() * 2 : 9, 10).translate(0, rotta ? 1.2 : 4.5, 0), pi, x, 0, z); agg(new THREE.BoxGeometry(1.35, 0.4, 1.35), ba, x, 0.2, z); fuochi.push(agg(new THREE.OctahedronGeometry(0.15).scale(1, 1.8, 1), fi, x - lato * 0.85, 1.35, z, false)) }
      agg(new THREE.BoxGeometry(24, 11, 0.6), ba, 0, 5.5, -19); agg(new THREE.BoxGeometry(3.3, 0.04, 26), mat({ torre: '#474566', rovina: '#a56f38', palazzo: '#b3324a' }[s.bioma as 'torre']), 0, 0.02, -7, false).receiveShadow = true
      const p = new THREE.PointLight(s.bioma === 'torre' ? '#a9baff' : '#ffb35c', 30, 18, 1.5); p.position.set(0, 4, -8); g.add(p); this.anima.push(t => fuochi.forEach((o, i) => { o.scale.y = 1 + Math.sin(t * 9 + i * 2) * 0.16 }))
    }
    if (s.bioma === 'palestra') {
      const tc = C(TINTE[s.tipo ?? 0]); agg(new THREE.RingGeometry(2.7, 2.82, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: tc }), 0, 0.02, 0, false); agg(new THREE.RingGeometry(5.9, 6.05, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 0, 0.018, 0, false); agg(new THREE.BoxGeometry(11.8, 0.02, 0.12), new THREE.MeshBasicMaterial({ color: tc }), 0, 0.02, 0, false)
      this.tifo = spalti(g, tc, r, this.uT, innerWidth < 900).tifo; if (s.loc) sala(s.loc, g, r, this.anima)
      for (const x of [-5.5, 5.5]) { const l = new THREE.SpotLight(s.capo ? C('#ffffff').lerp(tc, 0.35) : '#ffffff', s.capo ? 150 : 70, 26, s.capo ? 0.34 : 0.42, 0.6, 1.5); l.position.set(x, 11, 4); l.target.position.set(-x * 0.35, 0, -0.5); g.add(l, l.target) } const fila = new THREE.PointLight('#fff1da', s.capo ? 26 : 46, 17, 1.3); fila.position.set(0, 7.5, -4); g.add(fila)
    }
    this.creaAria(s, chiuso, c.notte)
  }
  private muro(col: THREE.Color, notte: number, forza: number) { // facciate con finestre, accese quando fa buio
    const m = mat(col, { flatShading: false }); m.onBeforeCompile = sh => { sh.uniforms.uN = { value: notte * forza }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ; varying vec3 vN2;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vQ = (modelMatrix * vec4(position,1.)).xyz; vN2 = normal;')
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ, vN2; uniform float uN;').replace('#include <color_fragment>', '#include <color_fragment>\n vec2 u = vec2(abs(vN2.x) > .5 ? vQ.z : vQ.x, vQ.y) / vec2(.62, .8), q = fract(u); float fi = step(abs(vN2.y), .5) * step(.24, q.x) * step(q.x, .76) * step(.28, q.y) * step(q.y, .78), ac = step(.45, fract(sin(dot(floor(u), vec2(41.3, 289.1))) * 45758.5)); diffuseColor.rgb *= 1. - .22 * fi * (1. - uN);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1., .72, .34) * fi * ac * uN * 1.5;') }
    return m
  }
  /** Una piazza di paese: due file di case a falde coi vetri accesi la sera, le colline dietro, e chi si ferma a guardare. */
  private paese(g: THREE.Group, r: () => number, notte: number, st: { foglia: string[] }, lontano: (c: string, k: number) => THREE.Color, neve: boolean) {
    for (const [z, h, k] of [[-46, 7, 0.45], [-34, 4.6, 0.25]]) for (let i = 0; i < 9; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(9 + r() * 5, h * (0.6 + r() * 0.6), 5), new THREE.MeshStandardMaterial({ color: lontano(st.foglia[i % st.foglia.length], k), roughness: 1 })); o.position.set((i - 4) * 10 + r() * 4, -0.4, z); g.add(o) }
    const P: Parte[] = [], V: Parte[] = [], muri = ['#fbeed8', '#f6dfc6', '#e9f0ee', '#f8e6e0', '#fff6e6'], tetti = ['#c8553d', '#3f7fa8', '#5d9a6a', '#d08a3c', '#8a5f8f']
    for (const [z, n, passo] of [[-11.5, 8, 4.9], [-18, 10, 5.6]]) for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * passo + (r() - 0.5) * 0.7, w = 3.1 + r() * 0.8, h = 2.1 + r() * 1.1 + (z < -15 ? 1.2 : 0), d = 2.8, f = z + d / 2, su = 1.2 + r() * 0.5, m = muri[Math.floor(r() * 5)], te = C(tetti[Math.floor(r() * 5)]).lerp(C('#ffffff'), neve ? 0.72 : 0).getStyle(), mo = (q: THREE.BufferGeometry, X: number, Y: number, Z = 0) => q.translate(x + X, Y, f + Z), scat = (a: number, b: number, e: number) => new THREE.BoxGeometry(a, b, e)
      const fr = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, su)]); P.push([mo(scat(w, h, d), 0, h / 2, -d / 2), m], [new THREE.ExtrudeGeometry(fr, { depth: d, bevelEnabled: false }).translate(x, h, z - d / 2), m], [mo(scat(w + 0.08, 0.34, d + 0.08), 0, 0.17, -d / 2), '#b9a58e']); const a = Math.atan2(su, w / 2), L = Math.hypot(su, w / 2) + 0.36
      for (const l of [-1, 1]) P.push([scat(L, 0.16, d + 0.6).translate(0, 0.08, 0).rotateZ(-l * a).translate(x + l * (w / 4 + 0.13), h + su / 2 - 0.13, z), te]); P.push([scat(0.42, 1.1, 0.42).translate(x + w * 0.26, h + su * 0.72, z - 0.5), '#b98f78'], [mo(scat(0.86, 1.52, 0.1), -w * 0.2, 0.76, 0.03), '#ffffff'], [mo(scat(0.68, 1.42, 0.1), -w * 0.2, 0.71, 0.06), te], [mo(new THREE.SphereGeometry(0.05, 8, 6), -w * 0.2 + 0.24, 0.7, 0.13), '#ffe08a'], [mo(scat(1.1, 0.1, 0.5), -w * 0.2, 1.66, 0.22), te])
      for (const [X, Y] of [[w * 0.24, 1.15], ...(h > 2.6 ? [[-w * 0.2, h - 0.5], [w * 0.24, h - 0.5]] : [])]) { P.push([mo(scat(0.94, 0.88, 0.08), X, Y, 0.02), '#ffffff'], [mo(scat(0.06, 0.74, 0.04), X, Y, 0.09), '#ffffff'], [mo(scat(0.78, 0.06, 0.04), X, Y, 0.09), '#ffffff'], [mo(scat(0.98, 0.18, 0.24), X, Y - 0.5, 0.1), '#8a5a3c']); V.push([mo(scat(0.78, 0.72, 0.03), X, Y, 0.07), '#ffffff']); for (let q = -2; q < 3; q++) P.push([mo(new THREE.SphereGeometry(0.1, 7, 5), X + q * 0.19, Y - 0.37, 0.16), ['#ee6d92', '#ffd34d', '#ffffff'][(q + 2 + i) % 3], true]) }
    }
    const o = new THREE.Mesh(colorate(P), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })); o.castShadow = o.receiveShadow = true; g.add(o, new THREE.Mesh(colorate(V), new THREE.MeshStandardMaterial({ vertexColors: true, color: notte > 0.3 ? '#ffd98a' : '#a9d3ea', roughness: 0.2, emissive: C('#ffb84d'), emissiveIntensity: notte > 0.3 ? 1.1 : 0 })))
    for (const [i, x] of [-5.3, -3.9, 0.9, 5.2].entries()) { const f = new Figura(partiDi(GENTE[Math.floor(r() * GENTE.length)])); f.g.position.set(x, 0, -7.4 - (i % 2) * 0.7); f.verso = f.g.rotation.y = -x * 0.07; this.scena.add(f.g); this.abitanti.push(f) }
  }
  /** Un interno arredato, con la luce di quell'ora. */
  private stanza(s: Scenario, posto: Exclude<Posto, 'palestra'>) {
    const A = arreda(posto, this.mondo, { stagione: s.stagione, momento: s.momento, meteo: s.meteo, loc: s.loc ?? '', largo: this.w / this.h }, rnd(1000 + (s.seme ?? 1) * 97), this.anima), l = A.luce; this.arredo = A; this.lampi = false; this.riflesso = false
    this.scena.background = C(A.sfondo); this.scena.fog = new THREE.Fog(A.sfondo, 18, 40); this.sole.color.set(l.sole); this.sole.intensity = l.i; this.sole.position.set(4.5, 13, 9).add(this.sole.target.position); this.emi.color.set(l.amb); this.emi.groundColor.set(l.giu); this.emi.intensity = this.emi0 = l.ai; this.tinta.set(l.sole).lerp(C('#ffffff'), 0.6).multiplyScalar(1.04); this.r.toneMappingExposure = l.espo
    this.film.regola({ fuoco: [0.5, 0.5], ampiezza: [0.7, 0.42], sfoca: 0.6, satura: 1.08, bagliore: 0.12, soglia: 1.4, vignetta: 0.28 })
    for (const x of A.gente) { const f = new Figura(partiDi(x.a)); f.g.position.set(x.x, x.y ?? 0, x.z + this.mondo.position.z); f.g.scale.setScalar(x.s ?? 1); f.verso = f.g.rotation.y = x.verso; this.scena.add(f.g); this.abitanti.push(f) }
    this.creaAria({ ...s, bioma: 'palazzo' }, true, 0)
  }
  private creaAria(s: Scenario, chiuso: boolean, notte: number) {
    const k = chiuso ? (s.bioma === 'cristalli' ? 'scintille' : 'polvere') : s.meteo === 'sabbia' || s.meteo === 'neve' ? s.meteo : s.meteo === 'pioggia' || s.meteo === 'temporale' ? 'pioggia' : s.bioma === 'deserto' ? 'polvere' : s.bioma === 'mare' ? 'spruzzi' : s.stagione === 1 ? (notte > 0.3 ? 'lucciole' : 'pollini') : s.stagione === 0 ? 'petali' : 'foglie'
    const n = { pioggia: 900, neve: 620, sabbia: 380 }[k as 'neve'] ?? 170, p = new Float32Array(n * 3), v = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * 22; p[i * 3 + 1] = Math.random() * 9; p[i * 3 + 2] = 5 - Math.random() * 16; v[i] = Math.random() }
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; const x = cv.getContext('2d')!, tondo = ['lucciole', 'scintille', 'pollini', 'polvere', 'spruzzi', 'neve', 'sabbia'].includes(k)
    if (tondo) { const q = x.createRadialGradient(16, 16, 0, 16, 16, 15); q.addColorStop(0, '#fff'); q.addColorStop(0.35, '#ffffffcc'); q.addColorStop(1, '#fff0'); x.fillStyle = q; x.fillRect(0, 0, 32, 32) } else { x.fillStyle = '#fff'; x.beginPath(); k === 'pioggia' ? x.ellipse(16, 16, 1.5, 15, -0.08, 0, 7) : x.ellipse(16, 16, 14, 8, 0.6, 0, 7); x.fill() }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const brilla = k === 'lucciole' || k === 'scintille'
    const o = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, size: { lucciole: 0.17, scintille: 0.13, pollini: 0.07, polvere: 0.06, spruzzi: 0.05, neve: 0.17, sabbia: 0.06, pioggia: 0.62, petali: 0.17, foglie: 0.21 }[k], color: C({ lucciole: '#eaff7a', scintille: '#7fdcff', pollini: '#fff6c9', polvere: '#ffe9c4', spruzzi: '#ffffff', neve: '#ffffff', sabbia: '#f7d79a', pioggia: '#e6f1ff', petali: '#ffb7cf', foglie: '#e8823a' }[k]!).multiplyScalar(brilla ? 2.6 : 1 - notte * 0.45), blending: brilla ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: 0.9 })); o.frustumCulled = false; this.mondo.add(o); this.aria = { o, v, k }
  }
  private creaPalla() { // sfera piegata: metà blu, metà bianca, una fascia scura
    const g = new THREE.Group(), f = (a: number, b: number, c: string) => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 5, 0, 6.2832, a, b), mat(c)); o.castShadow = true; g.add(o) }
    f(0, 1.45, '#0a63cf'); f(1.45, 0.24, '#11151b'); f(1.69, 1.45, '#ffffff'); const d = new THREE.Mesh(new THREE.OctahedronGeometry(0.075), mat('#ffd34d', { emissive: C('#ffb300'), emissiveIntensity: 0.4 })); d.position.z = 0.24; g.add(d); return g
  }
  private svuota() { this.abitanti.forEach(f => f.butta()); this.abitanti = []; this.arredo = null; this.tifo = null; this.anima = []; this.aria = undefined; this.mondo.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose(); for (const x of [m.material].flat()) if (x) { (x as THREE.PointsMaterial).map?.dispose(); x.dispose() } }); this.mondo.clear() }

  // ── attori ──────────────────────────────────────────────────────────
  async entra(id: number, o: { x?: number; z?: number; alto?: number; posa?: Posa; rete: boolean; modo?: 'balzo' | 'subito' | 'cala'; specchio?: boolean }): Promise<Attore> {
    const f = await prendiFoglio(id, o.rete, o.posa ?? 'davanti'), p = new Pupazzo(f, o.alto ?? this.altezza(id)), a: Attore = { p, id, x: o.x ?? 0, z: o.z ?? 0, t: Math.random() * 6, posa: o.posa ?? 'davanti', vx: 0, via: 0, base: specie(id).t.includes(2) && (o.posa ?? 'davanti') !== 'dietro' ? 0.45 : 0 }
    if (o.specchio) p.specchio = -1; p.g.position.set(a.x, 0, a.z); this.scena.add(p.g); this.attori.push(a)
    if (o.modo === 'balzo' && !this.calmo) { p.schiaccia = 0.3; this.fai(0.62, k => { p.alza = Math.sin(k * Math.PI) * 1.9 + a.base * k; p.schiaccia = k < 0.75 ? 0.6 + k * 0.7 : 1.1 - Math.sin((k - 0.75) * 12.5) * 0.26; p.g.scale.setScalar(0.25 + 0.75 * Math.min(1, k * 1.7)) }, () => { p.schiaccia = 1; this.scosso = 0.35; this.scoppia(a.x, 0.1, a.z, STAG[this.scenario?.stagione ?? 0].erba, 34, 3.4) }) }
    else if (o.modo === 'cala' && !this.calmo) this.fai(0.55, k => { p.alza = (1 - k) * (1 - k) * 5 + a.base; p.bianco = 1 - k }, () => { p.bianco = 0; this.scosso = 0.25; this.scoppia(a.x, 0.1, a.z, ['#ffffff', '#d5dce5'], 18, 2.4) })
    else p.alza = a.base
    return a
  }
  /** Altezza di scena: rispetta le proporzioni ma tiene tutti visibili. */
  altezza(id: number) { return 1.35 + 1.55 * Math.min(1, Math.sqrt(specie(id).ht / 26)) }
  via() { this.ospiti.forEach(f => f.butta()); this.ospiti = []; this.attori.forEach(a => a.p.butta()); this.attori = []; this.azioni = []; this.colpi.azzera(); this.ripresa = this.passa = null; this.fermo = this.perQuanto = 0; this.palla.visible = false; this.uVuoto.value.w = 0; this.regolo.clear() }
  togli(a: Attore) { a.p.butta(); this.attori = this.attori.filter(x => x !== a) }
  fai(dur: number, f: (k: number, dt: number) => void, fine?: () => void) { this.azioni.push({ t: 0, dur, f, fine }) }
  attendi(s: number) { return new Promise<void>(ok => this.fai(this.calmo ? s * 0.4 : s, () => {}, ok)) }
  fruscio(x: number, z: number, forza: number) { this.uScossa.value.set(x, z, 1.5, forza) }
  radura(r: number, w: number) { this.uVuoto.value.set(0, 0, r, w) }
  inquadra(v: Partial<Vivo['vista']>, subito = false) { Object.assign(this.meta, v); if (subito) Object.assign(this.vista, this.meta) }
  gira(a: number) { this.angV = a }
  scoppia(x: number, y: number, z: number, colori: string[], n = 40, v = 4) { const c = new THREE.Color(); let k = 0; for (let i = 0; i < this.cor.length && k < n; i++) { const q = this.cor[i]; if (q.vita > 0) continue; k++; const a = Math.random() * 6.28; q.p.set(x, y, z); q.v.set(Math.cos(a) * v * Math.random(), v * (0.5 + Math.random() * 0.8), Math.sin(a) * v * Math.random() * 0.6); q.vita = 0.7 + Math.random() * 0.8; q.g = 8; this.coriandoli.setColorAt(i, c.set(colori[k % colori.length])) } this.coriandoli.instanceColor!.needsUpdate = true }
  /** Un attacco: chi colpisce prende lo slancio, il colpo parte, il tempo si ferma un istante, chi subisce vola indietro.
   *  Con `cine` la camera segue tutto da vicino. `impatto` arriva nell'istante giusto: lì si aggiornano i PS e la grafica. */
  async attacca(a: Attore, b: Attore, tipo: number, forza: number, o: { cine?: boolean; ko?: boolean; impatto?: () => void } = {}) {
    if (this.calmo) { await this.attendi(0.4); o.impatto?.(); return }
    const x0 = a.x, z0 = a.z, dx = b.x - a.x, dz = b.z - a.z, s = Math.sign(dx) || 1, corpo = diPersona(tipo), va = corpo ? 0.66 : 0.16, H = b.p.alto * 0.52 + b.base, lar = this.stretto ? 1.35 : 1, posto = (k: number, y = 0) => a.p.g.position.set(x0 + dx * k, y, z0 + dz * k)
    if (o.cine) { const mio = a.posa === 'dietro', m = Math.max(3.5, a.p.alto * 1.9) * lar; if (mio) this.riprendi({ da: [a.x - 1.5, 0.75, a.z + m], a: [a.x - 0.7, 0.55, a.z + m * 0.82], su: [b.x * 0.35, 1.25, b.z], rollio: [0.05, 0.11], campo: [1, 0.86], dur: 0.5 }); else this.riprendi({ da: [a.x - 1.5, 0.65, a.z + m * 1.05], a: [a.x - 0.6, 0.5, a.z + m * 0.85], su: [a.x, a.p.alto * 0.55, a.z], rollio: [-0.05, -0.12], campo: [1, 0.88], dur: 0.5 }) }
    await new Promise<void>(ok => this.fai(o.cine ? 0.34 : 0.2, k => { const e = Math.sin(k * Math.PI * 0.5); a.p.schiaccia = 1 - e * 0.16; posto(-0.05 * e); a.p.piega = s * 0.1 * e }, ok))
    if (o.cine) { const m = Math.max(3.9, b.p.alto * 2.05) * lar; this.riprendi({ da: [b.x - s * 2.6, 1.15, b.z + m * 1.25], a: [b.x - s * 1.1, 0.85, b.z + m], su: [b.x, H, b.z], rollio: [s * 0.03, s * 0.1], campo: [1.08, 0.94], dur: 0.6, morbida: true }) }
    void new Promise<void>(ok => this.fai(corpo ? 0.17 : 0.13, k => { const e = 1 - (1 - k) * (1 - k); a.p.schiaccia = 0.84 + e * 0.24; posto(-0.05 + (va + 0.05) * e, corpo ? Math.sin(k * Math.PI) * 0.25 : 0); a.p.piega = -s * 0.2 * e; if (corpo) this.colpi.spruzza(a.p.g.position.clone().setY(0.3), ['#ffffff'], 2, 0.8, 0, 0.35) }, ok)); if (corpo) await this.attendi(0.15)
    await this.colpi.parte(tipo, new THREE.Vector3(x0 + dx * va, a.p.alto * 0.55 + a.base, z0 + dz * va + 0.2), new THREE.Vector3(b.x, H, b.z + 0.15), b.p.alto, forza, this.cam)
    o.impatto?.(); const su = new THREE.Vector3(b.x, H, b.z + 0.15); this.colpi.arriva(tipo, su, forza, this.cam); this.scoppia(b.x, H, b.z + 0.15, [TINTE[tipo], '#ffffff', TINTE[tipo]], 14 + forza * 40, 3 + forza * 4)
    if (this.scenario?.bioma === 'citta') this.abitanti.forEach((f, i) => { f.saluto = 0.9 + i * 0.2 }); if (this.tifo) this.tifo.value = 1.2
    this.colpo.color.set(TINTE[tipo]); this.colpo.position.set(b.x, 1.4, b.z + 1); this.scosso = 0.35 + forza * 0.75; if (o.cine) this.fermo = 0.07 + forza * 0.12
    this.fai(0.42, k => { const e = 1 - k * k * (3 - 2 * k); posto(va * e, corpo ? Math.sin(k * Math.PI) * 0.7 : 0); a.p.piega *= 0.86; a.p.schiaccia += (1 - a.p.schiaccia) * 0.2 }, () => { a.p.g.position.set(x0, 0, z0); a.p.piega = 0; a.p.schiaccia = 1 })
    const vola = 0.25 + forza * 0.75
    await new Promise<void>(ok => this.fai(o.ko ? 0.4 : 0.55, k => { const e = Math.sin(Math.min(1, k * 1.3) * Math.PI), ind = o.ko ? k * vola * 1.3 : e * vola * 0.6; b.p.g.position.set(b.x + s * ind + Math.sin(k * 44) * 0.09 * (1 - k), 0, b.z); b.p.alza = b.base + (o.ko ? Math.sin(k * Math.PI * 0.6) * vola * 1.1 : e * forza * 0.5); b.p.piega = -s * (o.ko ? k * 0.5 : e * 0.22); b.p.bianco = Math.max(0, 0.85 - k * 4); this.colpo.intensity = (1 - k) * 60 }, () => { if (!o.ko) { b.p.g.position.set(b.x, 0, b.z); b.p.alza = b.base; b.p.piega = 0 } b.p.bianco = 0; this.colpo.intensity = 0; ok() }))
    if (o.cine && !o.ko) this.lascia()
  }
  // ── la macchina da presa ────────────────────────────────────────────
  get stretto() { return this.w / this.h < 0.8 }
  /** Un'inquadratura: parte da un punto, scivola verso un altro. Senza `morbida` è uno stacco netto. Resta lì finché non ne arriva un'altra, o finché non si lascia. */
  riprendi(q: { da: Terna; a: Terna; su: Terna; suA?: Terna; rollio?: [number, number]; campo?: [number, number]; dur: number; morbida?: boolean }) { if (this.calmo) return; if (q.morbida) this.parto(0.32); else this.passa = null; this.ripresa = { ...q, t: 0 } }
  /** Torna all'inquadratura di sempre, con calma. */
  lascia(dur = 0.8) { if (!this.ripresa) return; this.parto(dur); this.ripresa = null }
  private parto(dur: number) { this.passa = { p: this.cam.position.clone(), s: this.sguardo.clone(), r: this.rollio, f: this.campo, t: 0, dur } }
  rallenta(quanto: number, s: number) { if (!this.calmo) { this.lentezza = quanto; this.perQuanto = s } }
  /** Dove si trova sullo schermo, in percentuale. */
  dove(a: Attore): [number, number] { const v = new THREE.Vector3(a.p.g.position.x, a.p.alto * 0.55 + a.p.alza, a.z).project(this.cam); return [Math.min(88, Math.max(12, (v.x * 0.5 + 0.5) * 100)), Math.min(70, Math.max(18, (0.5 - v.y * 0.5) * 100))] }
  // ── negli edifici ───────────────────────────────────────────────────
  /** Dentro casa i Pokémon stanno accanto alle persone: un po' più piccoli che nell'erba. */
  altezzaDentro(id: number) { return 0.72 + 0.95 * Math.min(1, Math.sqrt(specie(id).ht / 26)) }
  ospite(chi: Eroe | Aspetto, x: number, z: number, verso = 0) { const f = new Figura(typeof chi === 'string' ? parti(chi) : partiDi(chi)); f.g.position.set(x, 0, z); f.verso = f.g.rotation.y = verso; this.scena.add(f.g); this.ospiti.push(f); return f }
  /** Cammina in linea retta fino a un punto, poi guarda dove le si dice. */
  passeggia(f: Figura, x: number, z: number, poi = 0, v = 2.3) { const p = f.g.position, x0 = p.x, z0 = p.z, L = Math.hypot(x - x0, z - z0); if (this.calmo || L < 0.05) { p.set(x, 0, z); f.verso = poi; return Promise.resolve() } f.cammina = true; f.verso = Math.atan2(x - x0, z - z0); const n = (this.passi.get(f) ?? 0) + 1; this.passi.set(f, n); const mia = () => this.passi.get(f) === n /* un ordine nuovo cancella quello di prima */; return new Promise<void>(ok => this.fai(L / v, k => { if (mia()) { p.x = x0 + (x - x0) * k; p.z = z0 + (z - z0) * k } }, () => { if (mia()) { f.cammina = false; f.verso = poi } ok() })) }
  /** Un saltello di gioia, coi coriandoli. */
  festa(a: Attore, colori = ['#ff8fb0', '#ffffff', '#ffd34d'], n = 14) { this.scoppia(a.x, a.p.alto * 0.8 + a.base, a.z + 0.1, colori, n, 2.6); if (!this.calmo) this.fai(0.55, k => { a.p.alza = a.base + Math.sin(k * Math.PI) * 0.55; a.p.schiaccia = 1 + Math.sin(k * Math.PI * 2) * 0.09 }, () => { a.p.alza = a.base; a.p.schiaccia = 1 }) }
  /** Le cure: ognuno torna nella Ball, le Ball si posano sulla macchina una alla volta, la luce lavora, e riecco tutti. */
  async curaTutti(chi: Attore[], suono: { posa: (i: number) => void; lavora: () => void; fine: () => void; fuori: (i: number) => void }) {
    const m = this.arredo?.macchina; if (!m || !chi.length) return; const mia = this.scenario, palle: THREE.Object3D[] = [], inf = this.abitanti[0], arco = (o: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, d: number, fine?: () => void) => new Promise<void>(ok => this.fai(d, k => { o.position.lerpVectors(a, b, dolce(k)); o.position.y += Math.sin(k * Math.PI) * 1.1; o.rotation.x = k * 12.57 }, () => { o.rotation.x = 0; fine?.(); ok() })); if (inf) inf.saluto = 1.6
    try {
      await Promise.all(chi.slice(0, 6).map(async (a, i) => { await this.attendi(0.3 + i * 0.42); const p = this.palla.clone(); p.scale.setScalar(0.52); p.visible = true; const su = new THREE.Vector3(a.x, a.p.alto * 0.5, a.z); p.position.copy(su); palle[i] = p; await new Promise<void>(ok => this.fai(0.3, k => { a.p.bianco = Math.min(1, k * 2.4); a.p.g.scale.setScalar(Math.max(0.001, 1 - dolce(k))) }, ok)); a.p.g.visible = false; this.scena.add(p); await arco(p, su, m.posti[i], 0.62); suono.posa(i); this.fai(0.25, k => m.accendi(i, k)) }))
      await this.attendi(0.35); suono.lavora(); await new Promise<void>(ok => this.fai(this.calmo ? 0.8 : 2.5, k => { m.raggio(Math.sin(k * Math.PI) * (0.8 + 0.2 * Math.sin(k * 60))); if (!this.calmo) chi.forEach((_, i) => { if (i < 6) { m.accendi(i, 0.4 + 0.6 * Math.pow(Math.max(0, Math.sin(k * 16 - i * 0.9)), 2)); palle[i].position.y = m.posti[i].y + Math.abs(Math.sin(k * 16 - i * 0.9)) * 0.07 } }) }, ok)); m.raggio(0); suono.fine()
      await Promise.all(chi.slice(0, 6).map(async (a, i) => { await this.attendi(0.2 + i * 0.16); m.accendi(i, 0); await arco(palle[i], m.posti[i].clone(), new THREE.Vector3(a.x, 0.4, a.z), 0.5); palle[i].removeFromParent(); suono.fuori(i); a.p.g.visible = true; await new Promise<void>(ok => this.fai(0.32, k => { a.p.bianco = 1 - k; a.p.g.scale.setScalar(0.2 + 0.8 * dolce(k)) }, () => { a.p.bianco = 0; a.p.g.scale.setScalar(1); ok() })); this.festa(a, ['#8dffd0', '#ffffff', '#ffd34d', '#ff8fb0'], 18) }))
    } finally { palle.forEach(p => p?.removeFromParent()); if (this.scenario === mia) m.raggio(0) }
  }
  /** Chi c'è sotto il dito. */
  private chiTocca(x: number, y: number) { const b = this.tela.getBoundingClientRect(), v = new THREE.Vector3(); let m: Attore | null = null, q = 96; for (const a of this.attori) { v.set(a.x, a.p.alto * 0.5 + a.base, a.z).project(this.cam); const d = Math.hypot(b.left + (v.x * 0.5 + 0.5) * b.width - x, b.top + (0.5 - v.y * 0.5) * b.height - y); if (d < q) { q = d; m = a } } return m }
  esausto(a: Attore) { return new Promise<void>(ok => this.fai(0.6, k => { a.p.alza = a.base - k * a.p.alto * 0.7; a.p.opaco(1 - k) }, () => { this.togli(a); ok() })) }
  /** Lancio: arco, risucchio, tre oscillazioni al massimo. Restituisce quando la sfera si ferma o si riapre. */
  async lancia(a: Attore, scosse: number, preso: boolean, suono: (q: 'lancia' | 'dentro' | 'scossa' | 'preso' | 'fuori') => void) {
    const p = this.palla, da = new THREE.Vector3(0.9, 0.9, 6.4), met = new THREE.Vector3(a.x, a.p.alto * 0.55 + a.base, a.z + 0.3), su = a.p.alto + 0.6; p.visible = true; p.scale.setScalar(1); p.rotation.set(0, 0, 0); suono('lancia')
    await new Promise<void>(ok => this.fai(0.62, k => { p.position.lerpVectors(da, met, k); p.position.y += Math.sin(k * Math.PI) * 1.7; p.rotation.x = -k * 13 }, ok))
    suono('dentro'); this.scoppia(met.x, met.y, met.z, ['#ffffff', '#ffe48a', '#8fd0ff'], 26, 3)
    await new Promise<void>(ok => this.fai(0.5, k => { a.p.bianco = Math.min(1, k * 3); a.p.g.scale.setScalar(Math.max(0.001, 1 - dolce(k))); p.position.y = met.y + dolce(k) * (su - met.y) }, ok)); a.p.g.visible = false
    await new Promise<void>(ok => this.fai(0.62, k => { const y = k < 0.5 ? 1 - Math.pow(k * 2, 2) : Math.abs(Math.sin((k - 0.5) * 9)) * (1 - k) * 0.4; p.position.y = 0.22 + y * su; p.rotation.x *= 0.9 }, () => { p.position.y = 0.22; p.rotation.x = 0; ok() }))
    for (let i = 0; i < scosse; i++) { await this.attendi(0.42); suono('scossa'); await new Promise<void>(ok => this.fai(0.42, k => { p.rotation.z = Math.sin(k * Math.PI * 2) * 0.5; p.position.x = met.x - Math.sin(k * Math.PI * 2) * 0.12 }, ok)) }
    await this.attendi(0.4)
    if (preso) { suono('preso'); this.scoppia(met.x, 0.3, met.z, ['#ffd34d', '#ffffff', '#ff8fb0', '#8fd0ff'], 70, 5); await this.attendi(0.9) }
    else { suono('fuori'); p.visible = false; a.p.g.visible = true; this.scoppia(met.x, 0.4, met.z, ['#ffffff', '#e0402f'], 34, 4); await new Promise<void>(ok => this.fai(0.4, k => { a.p.bianco = 1 - k; a.p.g.scale.setScalar(0.2 + 0.8 * dolce(k)) }, () => { a.p.bianco = 0; a.p.g.scale.setScalar(1); ok() })) }
  }
  /** Un metro da sarta e una sagoma di un metro e mezzo, per capire quanto è grande davvero. */
  righello(altoPokemon: number, x: number) {
    this.regolo.clear(); const fine = Math.max(2, Math.ceil(altoPokemon + 0.4)), pz: THREE.BufferGeometry[] = [new THREE.BoxGeometry(0.07, fine, 0.05).translate(0, fine / 2, 0)]; for (let i = 1; i <= fine * 2; i++) pz.push(new THREE.BoxGeometry(i % 2 ? 0.16 : 0.32, 0.025, 0.05).translate(0.1, i / 2, 0))
    const a = new THREE.Mesh(unisci(pz), mat('#e0402f')); a.position.set(x - 0.75, 0, -0.1); a.castShadow = true
    // sagoma generica di chi gioca, ritagliata nel cartoncino: berretto, zaino, passo svelto
    const c = document.createElement('canvas'); c.width = 360; c.height = 620; const q = c.getContext('2d')!; q.lineCap = q.lineJoin = 'round'
    const figura = (col: string, e: number) => { q.strokeStyle = q.fillStyle = col; const tratto = (w: number, ...p: number[]) => { q.lineWidth = w + e; q.beginPath(); q.moveTo(p[0], p[1]); for (let k = 2; k < p.length; k += 4) q.quadraticCurveTo(p[k], p[k + 1], p[k + 2], p[k + 3]); q.stroke() }
      tratto(50, 164, 372, 150, 470, 134, 572); tratto(50, 200, 372, 216, 470, 226, 572); tratto(34, 128, 590, 116, 592, 104, 592); tratto(34, 230, 590, 244, 592, 256, 592) // gambe e scarpe
      tratto(92, 182, 232, 182, 300, 182, 350); tratto(74, 118, 236, 108, 280, 118, 316); tratto(32, 150, 210, 128, 280, 150, 336); tratto(32, 214, 210, 262, 254, 268, 186) // busto, zaino, braccia
      tratto(30, 268, 186, 270, 176, 272, 166); tratto(34, 182, 190, 182, 176, 182, 168); q.lineWidth = e; q.beginPath(); q.ellipse(184, 112, 53, 58, 0, 0, 7); q.fill(); q.stroke(); q.beginPath(); q.ellipse(180, 84, 60, 44, 0, Math.PI, 0); q.fill(); q.stroke(); tratto(16, 190, 86, 232, 82, 262, 94) } // testa, berretto e visiera
    figura('#ffffff', 26); figura('#17202c', 0); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace
    const b = new THREE.Mesh(new THREE.PlaneGeometry(1.5 * 360 / 576, 1.5 * 620 / 576).translate(0, 1.5 * 310 / 576 - 0.03, 0), new THREE.MeshStandardMaterial({ map: tx, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 })); b.position.set(x, 0, 0); b.castShadow = true; this.regolo.add(a, b)
  }
  foto(): Promise<Blob | null> { this.film.gira(); return new Promise(ok => this.tela.toBlob(ok, 'image/png')) }

  // ── ciclo ───────────────────────────────────────────────────────────
  /** Pixel coperti dalla targa in basso: la scena si alza di conseguenza. */
  set margine(v: number) { this.sotto = v; this.misura() }
  misura() { const b = this.tela.parentElement!.getBoundingClientRect(); this.w = Math.max(1, b.width); this.h = Math.max(1, b.height); this.r.setSize(this.w, this.h, false); this.cam.aspect = this.w / this.h; this.cam.fov = (this.fov0 = this.cam.aspect < 0.8 ? 50 : 34) * this.campo; this.colpi.alto = this.h * this.dpr * (this.cam.aspect < 0.8 ? 1.07 : 1.63) * 0.5; this.cam.setViewOffset(this.w, this.h, 0, this.sotto * 0.42, this.w, this.h); this.cam.updateProjectionMatrix(); this.film.misura(this.w, this.h) }
  passo(vero: number) {
    // il fermo immagine dell'impatto e il rallentatore valgono per la scena, non per la camera
    this.fermo = Math.max(0, this.fermo - vero); this.perQuanto = Math.max(0, this.perQuanto - vero); const dt = vero * (this.fermo ? 0.04 : this.perQuanto ? this.lentezza : 1); this.colpi.passo(dt)
    this.t += dt; const t = this.calmo ? 0 : this.t; this.uT.value = t
    for (const a of [...this.azioni]) { a.t += dt; const k = Math.min(1, a.t / a.dur); a.f(k, dt); if (k >= 1) { this.azioni = this.azioni.filter(x => x !== a); a.fine?.() } }
    const v = this.vista, m = this.meta, k = 1 - Math.exp(-dt * 2.6); for (const q of Object.keys(v) as (keyof typeof v)[]) v[q] += (m[q] - v[q]) * k
    this.angV = THREE.MathUtils.clamp(this.angV, -0.62, 0.62); this.ang += (this.angV + (this.calmo ? 0 : this.punta.x * 0.07) - this.ang) * Math.min(1, dt * 4); this.su += ((this.calmo ? 0 : -this.punta.y * 0.22) - this.su) * Math.min(1, dt * 3); this.scosso = Math.max(0, this.scosso - dt * 1.4)
    const sc = this.scosso * this.scosso * 0.32, d = v.d
    this.cam.position.set(v.x + Math.sin(this.ang) * d + Math.sin(t * 0.33) * 0.07 + (Math.random() - 0.5) * sc, Math.max(0.35, v.h + this.su + Math.sin(t * 0.47) * 0.04 + (Math.random() - 0.5) * sc), Math.cos(this.ang) * d); this.sguardo.set(v.mx, v.my, 0); let ro = 0, ca = 1
    const q = this.ripresa; if (q) { q.t += vero; const u = dolce(Math.min(1, q.t / q.dur)), su2 = q.suA ?? q.su, m = (a: number, b: number) => a + (b - a) * u; this.cam.position.set(m(q.da[0], q.a[0]) + (Math.random() - 0.5) * sc, m(q.da[1], q.a[1]) + (Math.random() - 0.5) * sc, m(q.da[2], q.a[2])); this.sguardo.set(m(q.su[0], su2[0]), m(q.su[1], su2[1]), m(q.su[2], su2[2])); if (q.rollio) ro = m(...q.rollio); if (q.campo) ca = m(...q.campo) }
    const c = this.passa; if (c) { c.t += vero; const u = dolce(Math.min(1, c.t / c.dur)); this.cam.position.lerpVectors(c.p, this.cam.position, u); this.sguardo.lerpVectors(c.s, this.sguardo, u); ro = c.r + (ro - c.r) * u; ca = c.f + (ca - c.f) * u; if (c.t >= c.dur) this.passa = null }
    // gli sprite sono fatti di pixel: nelle riprese la camera non si avvicina mai tanto da sgranarli
    let indietro = 0; const tg = Math.tan((this.fov0 * ca * Math.PI) / 360); if (q || c) { DIR.subVectors(this.sguardo, this.cam.position).normalize(); for (const a of this.attori) { QUI.set(a.p.g.position.x, a.p.alto * 0.5, a.p.g.position.z).sub(this.cam.position); const z = QUI.dot(DIR), l = Math.sqrt(Math.max(0, QUI.lengthSq() - z * z)); if (z > 0.2 && l < z * tg * Math.max(1, this.cam.aspect) * 1.2 + 0.6) indietro = Math.max(indietro, a.p.alto / (2 * tg * (this.stretto ? 0.34 : 0.42)) - z) } }
    this.spinta = q && !q.morbida && q.t <= vero * 1.5 ? indietro : this.spinta + (indietro - this.spinta) * Math.min(1, vero * 7); if (this.spinta > 0.001 && (q || c)) { this.cam.position.addScaledVector(DIR, -this.spinta); this.cam.position.y = Math.max(0.4, this.cam.position.y) }
    this.rollio = ro; if (Math.abs(ca - this.campo) > 0.0005) { this.campo = ca; this.cam.fov = this.fov0 * ca; this.cam.updateProjectionMatrix() } this.cam.lookAt(this.sguardo); if (ro) this.cam.rotateZ(ro)
    for (const f of this.abitanti) f.passo(this.calmo ? 0 : dt, t); for (const f of this.ospiti) f.passo(this.calmo ? 1 : dt, t); if (this.tifo) this.tifo.value += ((this.calmo ? 0 : this.scenario?.capo ? 0.9 : this.scenario?.lotta ? 0.14 : 0.3) - this.tifo.value) * Math.min(1, dt * 0.9)
    this.anima.forEach(f => f(t)); if (this.lampi && !this.calmo && Math.random() < dt * 0.11) { this.lampo = 1; this.suTuono?.() } this.lampo = Math.max(0, this.lampo - dt * 2.4); this.emi.intensity = this.emi0 * (1 + this.lampo * (0.6 + 0.4 * Math.sin(this.lampo * 30)) * 2.6)
    for (const a of this.attori) { a.t += dt; const p = a.p; if (!this.azioni.length || p.schiaccia === 1 || Math.abs(p.schiaccia - 1) < 0.03) { p.schiaccia = 1 + Math.sin(a.t * 2.3) * 0.012; if (a.base) p.alza += (a.base + Math.sin(a.t * 1.8) * 0.13 - p.alza) * Math.min(1, dt * 5) } p.passo(this.calmo ? 0 : dt, this.cam, this.tinta, this.sole.position, 0.25, this.riflesso ? 0.16 : 0.36) }
    this.cor.forEach((q, i) => { if (q.vita <= 0) return; q.vita -= dt; q.v.y -= q.g * dt; q.v.multiplyScalar(1 - dt * 1.4); q.p.addScaledVector(q.v, dt); if (q.p.y < 0.03) { q.p.y = 0.03; q.v.set(0, 0, 0) } const s = q.vita <= 0 ? 0 : Math.min(1, q.vita * 3); this.M.makeRotationFromEuler(new THREE.Euler(q.r + this.t * 6, q.r * 2 + this.t * 4, 0)).scale(new THREE.Vector3(s, s, s)).setPosition(q.p); this.coriandoli.setMatrixAt(i, this.M) }); this.coriandoli.instanceMatrix.needsUpdate = true
    if (this.aria && !this.calmo) { const { o, v: w, k: q } = this.aria, p = o.geometry.attributes.position as THREE.BufferAttribute, gy = { pioggia: 15, neve: 0.8, petali: 0.55, foglie: 0.75, sabbia: 0.15 }[q as 'neve'] ?? -0.12, vx = { sabbia: 5.5, foglie: 0.9, petali: 0.55, pioggia: 1.2 }[q as 'foglie'] ?? 0.08; for (let i = 0; i < w.length; i++) { let x = p.getX(i) + dt * (vx * (0.6 + w[i]) + Math.sin(t * (0.6 + w[i]) + i) * 0.4), y = p.getY(i) - dt * gy * (0.6 + w[i] * 0.8) + (q === 'lucciole' ? Math.sin(t * 1.3 + i * 2) * 0.004 : 0); if (x > 11) x = -11; if (y < 0) y = 9; if (y > 9) y = 0; p.setXYZ(i, x, y, p.getZ(i)) } p.needsUpdate = true }
  }
  private giro = (ora: number) => {
    if (!this.vivo) return; requestAnimationFrame(this.giro); const g = (ora - this.t0) / 1000; this.t0 = ora; if (document.hidden || this.pausa) return
    this.lento = this.lento * 0.95 + (g > 0.03 && g < 0.3 ? 0.05 : 0); if (!this.fisso && this.lento > 0.7) { if (this.film.accesa) this.film.accesa = false; else if (this.dpr > 0.8) { this.dpr = Math.max(0.8, this.dpr * 0.8); this.r.setPixelRatio(this.dpr); this.misura() } this.lento = 0 }
    this.passo(Math.min(0.05, g)); this.film.gira()
  }
  chiudi() { this.vivo = false; this.via(); this.colpi.butta(); this.svuota(); this.film.butta(); this.r.dispose() }
}
export type { Attore, Bioma }
export { biomaDi }
