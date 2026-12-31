// Puppets: flat figures in a three-dimensional scene, like the cut-outs of a toy theatre.
// The figure comes, in this order: from an image supplied by whoever uses the app, from the sprite loaded live from PokeAPI
// (only if the option is on) or from the paper seal. There is no copy of the images in the project.
import * as THREE from 'three'
import { decompressFrames, parseGIF } from 'gifuct-js'
import { species } from '../lib/gamedata'
import { findMine, urlBack, urlSprite, urlArtwork } from '../lib/images'
import { SIGNS, cuts } from '../ui/seal'
import { TINTS } from '../ui/tints'

export interface Sheet { tex: THREE.CanvasTexture; cols: number; rows: number; n: number; end: number[]; dur: number; aspectRatio: number; type: 'pixel' | 'tavola' | 'seal' | 'mine' }
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c }
function trim(d: Uint8ClampedArray, w: number, h: number, b = [w, h, 0, 0]) { // rectangle of the visible pixels
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 20) { if (x < b[0]) b[0] = x; if (x > b[2]) b[2] = x; if (y < b[1]) b[1] = y; if (y > b[3]) b[3] = y }
  return b
}
function sheet(c: HTMLCanvasElement, type: Sheet['type'], cols = 1, rows = 1, n = 1, end = [1], aspectRatio = c.width / c.height): Sheet {
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = type !== 'pixel'
  tex.magFilter = type === 'pixel' ? THREE.NearestFilter : THREE.LinearFilter; tex.minFilter = type === 'pixel' ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter
  return { tex, cols, rows, n, end, dur: end[end.length - 1], aspectRatio, type }
}
async function fromGif(url: string): Promise<Sheet> {
  const r = await fetch(url); if (!r.ok) throw Error(String(r.status))
  const g = parseGIF(await r.arrayBuffer()), fr = decompressFrames(g, true), w = g.lsd.width, h = g.lsd.height
  const c = canvas(w, h), x = c.getContext('2d', { willReadFrequently: true })!, piece = canvas(w, h), px = piece.getContext('2d')!, pose: ImageData[] = []
  let b = [w, h, 0, 0]
  for (const f of fr) {
    const before = f.disposalType === 3 ? x.getImageData(0, 0, w, h) : null, { left, top, width, height } = f.dims
    piece.width = width; piece.height = height; px.putImageData(new ImageData(new Uint8ClampedArray(f.patch), width, height), 0, 0); x.drawImage(piece, left, top)
    const d = x.getImageData(0, 0, w, h); pose.push(d); b = trim(d.data, w, h, b)
    if (f.disposalType === 2) x.clearRect(left, top, width, height); else if (before) x.putImageData(before, 0, 0)
  }
  const bw = b[2] - b[0] + 1, bh = b[3] - b[1] + 1, cw = bw + 2, ch = bh + 2, cols = Math.min(pose.length, Math.floor(2048 / cw)), rows = Math.ceil(pose.length / cols)
  const a = canvas(cols * cw, rows * ch), ax = a.getContext('2d')!; let t = 0; const end: number[] = []
  pose.forEach((p, i) => { ax.putImageData(p, (i % cols) * cw + 1 - b[0], Math.floor(i / cols) * ch + 1 - b[1], b[0], b[1], bw, bh); t += Math.max(20, fr[i].delay || 100) / 1000; end.push(t) })
  return sheet(a, 'pixel', cols, rows, pose.length, end, cw / ch)
}
async function fromImage(url: string, type: Sheet['type']): Promise<Sheet> {
  const i = new Image(); i.crossOrigin = 'anonymous'; i.src = url; await i.decode()
  const k = Math.min(1, 640 / Math.max(i.naturalWidth, i.naturalHeight)), c = canvas(Math.round(i.naturalWidth * k), Math.round(i.naturalHeight * k)), x = c.getContext('2d', { willReadFrequently: true })!
  x.drawImage(i, 0, 0, c.width, c.height); const b = trim(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height), o = canvas(b[2] - b[0] + 3, b[3] - b[1] + 3); o.getContext('2d')!.drawImage(c, 1 - b[0], 1 - b[1])
  return sheet(o, type)
}
/** The seal, cut out and mounted on a small cardboard stand. */
function fromSeal(id: number): Sheet {
  const s = species(id), c = canvas(256, 300), x = c.getContext('2d')!, [a, b, d] = cuts(id), t1 = TINTS[s.t[0]], t2 = TINTS[s.t[1] ?? s.t[0]], mix = (p: string, q: string, k: number) => '#' + new THREE.Color(p).lerp(new THREE.Color(q), k).getHexString()
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(96, 298); x.lineTo(112, 200); x.lineTo(144, 200); x.lineTo(160, 298); x.fill()
  x.scale(2.44, 2.44); x.translate(2.5, 2); x.lineJoin = 'round'; x.strokeStyle = '#fff'; x.lineWidth = 5
  for (const [p, col] of [[a, t1], [b, mix(t2, '#ffffff', 0.32)], [d, mix(t1, '#0b1424', 0.24)]] as const) { const q = new Path2D(p); if (p === a) x.stroke(q); x.save(); x.shadowColor = '#0b142466'; x.shadowBlur = 5; x.shadowOffsetY = 4; x.fillStyle = col; x.fill(q); x.restore() }
  x.translate(36.5, 36.5); x.scale(1.125, 1.125); x.fillStyle = '#fff'; x.fill(new Path2D(SIGNS[s.t[0]]), 'evenodd')
  return sheet(c, 'seal')
}
const memo = new Map<string, Promise<Sheet>>(); let tail: Promise<unknown> = Promise.resolve()
export type Pose = 'inFront' | 'behind' | 'tavola'
export function takeSheet(id: number, network: boolean, pose: Pose = 'inFront'): Promise<Sheet> {
  const k = id + pose + network, already = memo.get(k); if (already) { memo.delete(k); memo.set(k, already); return already }
  const job = async (): Promise<Sheet> => {
    const mine = await findMine('p' + id); if (mine) return fromImage(mine, 'mine')
    if (!network) return fromSeal(id)
    try { return pose === 'tavola' ? await fromImage(urlArtwork(id), 'tavola') : await fromGif(pose === 'behind' ? urlBack(id) : urlSprite(id, true)) }
    catch { try { return await fromImage(urlSprite(id), 'pixel') } catch { memo.delete(k); return fromSeal(id) } }
  }
  const p = tail.then(job); tail = p.catch(() => {}); memo.set(k, p) // uno alla volta: decodificare non deve far scattare la scena
  if (memo.size > 90) { const [v, f] = memo.entries().next().value!; memo.delete(v); void f.then(x => x.tex.dispose()) }
  return p
}
/** Dopo aver cambiato o tolto un'immagine propria. */
export const forgetSheets = (id: number) => { for (const k of [...memo.keys()]) if (parseInt(k) === id) memo.delete(k) }

const slowListeners = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0)
export class Puppet {
  g = new THREE.Group(); body: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; shade: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>
  mirror = 1; squash = 1; raise = 0; fold = 0; white = 0; time = Math.random() * 3; rhythm = 1; private tex: THREE.Texture; private ot: THREE.Texture
  private uB = { value: 0 }
  constructor(public f: Sheet, public tall: number) {
    this.tex = f.tex.clone(); this.ot = this.tex; this.tex.repeat.set(1 / f.cols, 1 / f.rows)
    const m = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, alphaTest: f.type === 'pixel' ? 0.5 : 0.08, side: THREE.DoubleSide, toneMapped: true })
    m.onBeforeCompile = sh => { sh.uniforms.uB = this.uB; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uB;').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.6), uB);') }
    this.body = new THREE.Mesh(slowListeners, m); this.body.renderOrder = 3
    this.shade = new THREE.Mesh(slowListeners, new THREE.MeshBasicMaterial({ map: this.ot, color: 0x0b1424, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); this.shade.renderOrder = 2
    this.shade.rotation.order = this.body.rotation.order = 'YXZ'; this.g.add(this.shade, this.body); this.pose()
  }
  private pose() { let t = (this.time % this.f.dur + this.f.dur) % this.f.dur, i = this.f.end.findIndex(x => t < x); if (i < 0) i = 0; this.tex.offset.set((i % this.f.cols) / this.f.cols, 1 - (Math.floor(i / this.f.cols) + 1) / this.f.rows) }
  /** tinta = luce dell'ora; sole = verso della luce; inclina = quanto la sagoma si piega verso chi guarda. */
  step(dt: number, cam: THREE.Camera, tint: THREE.Color, sun: THREE.Vector3, tilt = 0.5, strength = 0.32) {
    this.time += dt * this.rhythm; this.pose(); this.uB.value = this.white
    const p = this.g.position, dx = cam.position.x - p.x, dz = cam.position.z - p.z, dy = cam.position.y - p.y, w = this.tall * this.f.aspectRatio, s = this.squash
    this.body.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)) * tilt, Math.atan2(dx, dz), this.fold)
    this.body.scale.set(w * (2 - s) * this.mirror, this.tall * s, 1); this.body.position.y = this.raise; this.body.material.color.copy(tint)
    this.shade.rotation.set(-Math.PI / 2, Math.atan2(sun.x, sun.z), 0); this.shade.scale.set(w * this.mirror * 0.96, this.tall * Math.min(1.25, 0.35 + Math.hypot(sun.x, sun.z) / Math.max(8, sun.y) * 0.6), 1)
    this.shade.position.set(-sun.x * this.raise * 0.012, 0.03, -sun.z * this.raise * 0.012); this.shade.material.opacity = strength / (1 + this.raise * 0.35)
  }
  change(f: Sheet) { this.f = f; this.tex.dispose(); this.tex = f.tex.clone(); this.tex.repeat.set(1 / f.cols, 1 / f.rows); this.body.material.map = this.shade.material.map = this.tex; this.body.material.alphaTest = f.type === 'pixel' ? 0.5 : 0.08; this.body.material.needsUpdate = true; this.pose() }
  opaque(v: number) { this.body.material.opacity = v; this.shade.visible = v > 0.5 }
  toss() { this.g.removeFromParent(); this.tex.dispose(); this.body.material.dispose(); this.shade.material.dispose() }
}
