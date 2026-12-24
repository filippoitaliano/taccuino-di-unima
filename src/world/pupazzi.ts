// Pupazzi: figure piatte in una scena tridimensionale, come sagome di un teatrino.
// La figura arriva, in quest'ordine: da un'immagine messa da chi usa l'app, dallo sprite caricato in diretta da PokeAPI
// (solo se l'opzione è accesa) oppure dal sigillo di carta. Nel progetto non c'è nessuna copia delle immagini.
import * as THREE from 'three'
import { decompressFrames, parseGIF } from 'gifuct-js'
import { specie } from '../lib/dati'
import { trovaMia, urlDietro, urlSprite, urlTavola } from '../lib/immagini'
import { SEGNI, tagli } from '../ui/sigillo'
import { TINTE } from '../ui/tinte'

export interface Foglio { tex: THREE.CanvasTexture; cols: number; rows: number; n: number; fine: number[]; dur: number; asp: number; tipo: 'pixel' | 'tavola' | 'sigillo' | 'mia' }
const tela = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c }
function rifila(d: Uint8ClampedArray, w: number, h: number, b = [w, h, 0, 0]) { // rettangolo dei pixel visibili
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 20) { if (x < b[0]) b[0] = x; if (x > b[2]) b[2] = x; if (y < b[1]) b[1] = y; if (y > b[3]) b[3] = y }
  return b
}
function foglio(c: HTMLCanvasElement, tipo: Foglio['tipo'], cols = 1, rows = 1, n = 1, fine = [1], asp = c.width / c.height): Foglio {
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = tipo !== 'pixel'
  tex.magFilter = tipo === 'pixel' ? THREE.NearestFilter : THREE.LinearFilter; tex.minFilter = tipo === 'pixel' ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter
  return { tex, cols, rows, n, fine, dur: fine[fine.length - 1], asp, tipo }
}
async function daGif(url: string): Promise<Foglio> {
  const r = await fetch(url); if (!r.ok) throw Error(String(r.status))
  const g = parseGIF(await r.arrayBuffer()), fr = decompressFrames(g, true), w = g.lsd.width, h = g.lsd.height
  const c = tela(w, h), x = c.getContext('2d', { willReadFrequently: true })!, pezzo = tela(w, h), px = pezzo.getContext('2d')!, pose: ImageData[] = []
  let b = [w, h, 0, 0]
  for (const f of fr) {
    const prima = f.disposalType === 3 ? x.getImageData(0, 0, w, h) : null, { left, top, width, height } = f.dims
    pezzo.width = width; pezzo.height = height; px.putImageData(new ImageData(new Uint8ClampedArray(f.patch), width, height), 0, 0); x.drawImage(pezzo, left, top)
    const d = x.getImageData(0, 0, w, h); pose.push(d); b = rifila(d.data, w, h, b)
    if (f.disposalType === 2) x.clearRect(left, top, width, height); else if (prima) x.putImageData(prima, 0, 0)
  }
  const bw = b[2] - b[0] + 1, bh = b[3] - b[1] + 1, cw = bw + 2, ch = bh + 2, cols = Math.min(pose.length, Math.floor(2048 / cw)), rows = Math.ceil(pose.length / cols)
  const a = tela(cols * cw, rows * ch), ax = a.getContext('2d')!; let t = 0; const fine: number[] = []
  pose.forEach((p, i) => { ax.putImageData(p, (i % cols) * cw + 1 - b[0], Math.floor(i / cols) * ch + 1 - b[1], b[0], b[1], bw, bh); t += Math.max(20, fr[i].delay || 100) / 1000; fine.push(t) })
  return foglio(a, 'pixel', cols, rows, pose.length, fine, cw / ch)
}
async function daImmagine(url: string, tipo: Foglio['tipo']): Promise<Foglio> {
  const i = new Image(); i.crossOrigin = 'anonymous'; i.src = url; await i.decode()
  const k = Math.min(1, 640 / Math.max(i.naturalWidth, i.naturalHeight)), c = tela(Math.round(i.naturalWidth * k), Math.round(i.naturalHeight * k)), x = c.getContext('2d', { willReadFrequently: true })!
  x.drawImage(i, 0, 0, c.width, c.height); const b = rifila(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height), o = tela(b[2] - b[0] + 3, b[3] - b[1] + 3); o.getContext('2d')!.drawImage(c, 1 - b[0], 1 - b[1])
  return foglio(o, tipo)
}
/** Il sigillo ritagliato e montato su un piedino di cartone. */
function daSigillo(id: number): Foglio {
  const s = specie(id), c = tela(256, 300), x = c.getContext('2d')!, [a, b, d] = tagli(id), t1 = TINTE[s.t[0]], t2 = TINTE[s.t[1] ?? s.t[0]], mix = (p: string, q: string, k: number) => '#' + new THREE.Color(p).lerp(new THREE.Color(q), k).getHexString()
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(96, 298); x.lineTo(112, 200); x.lineTo(144, 200); x.lineTo(160, 298); x.fill()
  x.scale(2.44, 2.44); x.translate(2.5, 2); x.lineJoin = 'round'; x.strokeStyle = '#fff'; x.lineWidth = 5
  for (const [p, col] of [[a, t1], [b, mix(t2, '#ffffff', 0.32)], [d, mix(t1, '#0b1424', 0.24)]] as const) { const q = new Path2D(p); if (p === a) x.stroke(q); x.save(); x.shadowColor = '#0b142466'; x.shadowBlur = 5; x.shadowOffsetY = 4; x.fillStyle = col; x.fill(q); x.restore() }
  x.translate(36.5, 36.5); x.scale(1.125, 1.125); x.fillStyle = '#fff'; x.fill(new Path2D(SEGNI[s.t[0]]), 'evenodd')
  return foglio(c, 'sigillo')
}
const memo = new Map<string, Promise<Foglio>>(); let coda: Promise<unknown> = Promise.resolve()
export type Posa = 'davanti' | 'dietro' | 'tavola'
export function prendiFoglio(id: number, rete: boolean, posa: Posa = 'davanti'): Promise<Foglio> {
  const k = id + posa + rete, gia = memo.get(k); if (gia) { memo.delete(k); memo.set(k, gia); return gia }
  const lavoro = async (): Promise<Foglio> => {
    const mia = await trovaMia('p' + id); if (mia) return daImmagine(mia, 'mia')
    if (!rete) return daSigillo(id)
    try { return posa === 'tavola' ? await daImmagine(urlTavola(id), 'tavola') : await daGif(posa === 'dietro' ? urlDietro(id) : urlSprite(id, true)) }
    catch { try { return await daImmagine(urlSprite(id), 'pixel') } catch { memo.delete(k); return daSigillo(id) } }
  }
  const p = coda.then(lavoro); coda = p.catch(() => {}); memo.set(k, p) // uno alla volta: decodificare non deve far scattare la scena
  if (memo.size > 90) { const [v, f] = memo.entries().next().value!; memo.delete(v); void f.then(x => x.tex.dispose()) }
  return p
}
/** Dopo aver cambiato o tolto un'immagine propria. */
export const scordaFogli = (id: number) => { for (const k of [...memo.keys()]) if (parseInt(k) === id) memo.delete(k) }

const piano = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0)
export class Pupazzo {
  g = new THREE.Group(); corpo: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; ombra: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>
  specchio = 1; schiaccia = 1; alza = 0; piega = 0; bianco = 0; tempo = Math.random() * 3; ritmo = 1; private tex: THREE.Texture; private ot: THREE.Texture
  private uB = { value: 0 }
  constructor(public f: Foglio, public alto: number) {
    this.tex = f.tex.clone(); this.ot = this.tex; this.tex.repeat.set(1 / f.cols, 1 / f.rows)
    const m = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, alphaTest: f.tipo === 'pixel' ? 0.5 : 0.08, side: THREE.DoubleSide, toneMapped: true })
    m.onBeforeCompile = sh => { sh.uniforms.uB = this.uB; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uB;').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.6), uB);') }
    this.corpo = new THREE.Mesh(piano, m); this.corpo.renderOrder = 3
    this.ombra = new THREE.Mesh(piano, new THREE.MeshBasicMaterial({ map: this.ot, color: 0x0b1424, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); this.ombra.renderOrder = 2
    this.ombra.rotation.order = this.corpo.rotation.order = 'YXZ'; this.g.add(this.ombra, this.corpo); this.posa()
  }
  private posa() { let t = (this.tempo % this.f.dur + this.f.dur) % this.f.dur, i = this.f.fine.findIndex(x => t < x); if (i < 0) i = 0; this.tex.offset.set((i % this.f.cols) / this.f.cols, 1 - (Math.floor(i / this.f.cols) + 1) / this.f.rows) }
  /** tinta = luce dell'ora; sole = verso della luce; inclina = quanto la sagoma si piega verso chi guarda. */
  passo(dt: number, cam: THREE.Camera, tinta: THREE.Color, sole: THREE.Vector3, inclina = 0.5, forza = 0.32) {
    this.tempo += dt * this.ritmo; this.posa(); this.uB.value = this.bianco
    const p = this.g.position, dx = cam.position.x - p.x, dz = cam.position.z - p.z, dy = cam.position.y - p.y, w = this.alto * this.f.asp, s = this.schiaccia
    this.corpo.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)) * inclina, Math.atan2(dx, dz), this.piega)
    this.corpo.scale.set(w * (2 - s) * this.specchio, this.alto * s, 1); this.corpo.position.y = this.alza; this.corpo.material.color.copy(tinta)
    this.ombra.rotation.set(-Math.PI / 2, Math.atan2(sole.x, sole.z), 0); this.ombra.scale.set(w * this.specchio * 0.96, this.alto * Math.min(1.25, 0.35 + Math.hypot(sole.x, sole.z) / Math.max(8, sole.y) * 0.6), 1)
    this.ombra.position.set(-sole.x * this.alza * 0.012, 0.03, -sole.z * this.alza * 0.012); this.ombra.material.opacity = forza / (1 + this.alza * 0.35)
  }
  cambia(f: Foglio) { this.f = f; this.tex.dispose(); this.tex = f.tex.clone(); this.tex.repeat.set(1 / f.cols, 1 / f.rows); this.corpo.material.map = this.ombra.material.map = this.tex; this.corpo.material.alphaTest = f.tipo === 'pixel' ? 0.5 : 0.08; this.corpo.material.needsUpdate = true; this.posa() }
  opaco(v: number) { this.corpo.material.opacity = v; this.ombra.visible = v > 0.5 }
  butta() { this.g.removeFromParent(); this.tex.dispose(); this.corpo.material.dispose(); this.ombra.material.dispose() }
}
