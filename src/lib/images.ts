// There are no game images in the project. Two optional sources, up to whoever uses the app:
// 1. the sprites served online by the PokeAPI project, loaded by the browser only if the option is on;
// 2. one's own images, saved only on this device.
import { useEffect, useState } from 'react'
const BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/'
export const urlSprite = (id: number, animated = false, shiny = false) => BASE + 'versions/generation-v/black-white/' + (animated ? 'animated/' : '') + (shiny ? 'shiny/' : '') + id + (animated ? '.gif' : '.png')
export const urlBack = (id: number) => BASE + `versions/generation-v/black-white/animated/back/${id}.gif`
export const urlArtwork = (id: number) => BASE + `other/official-artwork/${id}.png`
export const urlCry = (id: number) => `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/legacy/${id}.ogg`
export const tryNetwork = () => new Promise<boolean>(ok => { const i = new Image(), t = setTimeout(() => ok(false), 9000); i.onload = () => { clearTimeout(t); ok(true) }; i.onerror = () => { clearTimeout(t); ok(false) }; i.src = urlSprite(495) })

let db: Promise<IDBDatabase> | null = null
const open = () => (db ??= new Promise((ok, no) => { const r = indexedDB.open('taccuino-immagini', 1); r.onupgradeneeded = () => r.result.createObjectStore('i'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) }))
const memo = new Map<string, string>(), listeners = new Set<() => void>()
export async function saveMine(k: string, f: Blob | null) {
  const d = await open(), s = d.transaction('i', 'readwrite').objectStore('i')
  await new Promise<void>((ok, no) => { const r = f ? s.put(f, k) : s.delete(k); r.onsuccess = () => ok(); r.onerror = () => no(r.error) })
  if (memo.has(k)) URL.revokeObjectURL(memo.get(k)!); if (f) memo.set(k, URL.createObjectURL(f)); else memo.delete(k); listeners.forEach(x => x())
}
const toText = (b: Blob) => new Promise<string>((ok, no) => { const f = new FileReader(); f.onload = () => ok(String(f.result)); f.onerror = () => no(f.error); f.readAsDataURL(b) })
/** One's own images, ready to go into a save file. */
export async function allMine(): Promise<Record<string, string>> {
  try { const d = await open(), s = d.transaction('i').objectStore('i'), v: [string, Blob][] = []; await new Promise<void>((ok, no) => { const c = s.openCursor(); c.onerror = () => no(c.error); c.onsuccess = () => { const q = c.result; if (q) { v.push([String(q.key), q.value as Blob]); q.continue() } else ok() } }); return Object.fromEntries(await Promise.all(v.map(async ([k, b]) => [k, await toText(b)]))) } catch { return {} }
}
/** Puts back the images of a file, only where there is not one already. Returns how many. */
export async function putMineBack(r: Record<string, string>) {
  let n = 0; for (const [k, t] of Object.entries(r)) if (!(await findMine(k))) try { const [head, body] = t.split(','), b = atob(body), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); await saveMine(k, new Blob([u], { type: /data:([^;]+)/.exec(head)![1] })); n++ } catch { /* unreadable image: skipped */ }
  return n
}
let loaded: Promise<void> | null = null
const load = () => (loaded ??= (async () => { try { const d = await open(), s = d.transaction('i').objectStore('i'); await new Promise<void>((ok, no) => { const c = s.openCursor(); c.onerror = () => no(c.error); c.onsuccess = () => { const q = c.result; if (q) { memo.set(String(q.key), URL.createObjectURL(q.value as Blob)); q.continue() } else { listeners.forEach(x => x()); ok() } } }) } catch { /* without the archive it stays with the seals */ } })())
/** Like useMine, but for the 3D scene: waits for the archive and returns the address of one's own image, if there is one. */
export async function findMine(k: string) { await load(); return memo.get(k) ?? null }
export function useMine(k: string) { const [, n] = useState(0); useEffect(() => { const f = () => n(x => x + 1); listeners.add(f); void load(); return () => { listeners.delete(f) } }, []); return memo.get(k) ?? null }
