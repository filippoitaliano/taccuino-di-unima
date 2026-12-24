// Nel progetto non c'è nessuna immagine di gioco. Due fonti facoltative, a scelta di chi usa l'app:
// 1. gli sprite serviti in rete dal progetto PokeAPI, caricati dal browser solo se l'opzione è accesa;
// 2. immagini proprie, salvate soltanto su questo dispositivo.
import { useEffect, useState } from 'react'
const BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/'
export const urlSprite = (id: number, animato = false, cromatico = false) => BASE + 'versions/generation-v/black-white/' + (animato ? 'animated/' : '') + (cromatico ? 'shiny/' : '') + id + (animato ? '.gif' : '.png')
export const urlDietro = (id: number) => BASE + `versions/generation-v/black-white/animated/back/${id}.gif`
export const urlTavola = (id: number) => BASE + `other/official-artwork/${id}.png`
export const urlVerso = (id: number) => `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/legacy/${id}.ogg`
export const provaRete = () => new Promise<boolean>(ok => { const i = new Image(), t = setTimeout(() => ok(false), 9000); i.onload = () => { clearTimeout(t); ok(true) }; i.onerror = () => { clearTimeout(t); ok(false) }; i.src = urlSprite(495) })

let db: Promise<IDBDatabase> | null = null
const apri = () => (db ??= new Promise((ok, no) => { const r = indexedDB.open('taccuino-immagini', 1); r.onupgradeneeded = () => r.result.createObjectStore('i'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) }))
const memo = new Map<string, string>(), ascolto = new Set<() => void>()
export async function salvaMia(k: string, f: Blob | null) {
  const d = await apri(), s = d.transaction('i', 'readwrite').objectStore('i')
  await new Promise<void>((ok, no) => { const r = f ? s.put(f, k) : s.delete(k); r.onsuccess = () => ok(); r.onerror = () => no(r.error) })
  if (memo.has(k)) URL.revokeObjectURL(memo.get(k)!); if (f) memo.set(k, URL.createObjectURL(f)); else memo.delete(k); ascolto.forEach(x => x())
}
const inTesto = (b: Blob) => new Promise<string>((ok, no) => { const f = new FileReader(); f.onload = () => ok(String(f.result)); f.onerror = () => no(f.error); f.readAsDataURL(b) })
/** Le immagini proprie, pronte per finire in un file di salvataggio. */
export async function tutteMie(): Promise<Record<string, string>> {
  try { const d = await apri(), s = d.transaction('i').objectStore('i'), v: [string, Blob][] = []; await new Promise<void>((ok, no) => { const c = s.openCursor(); c.onerror = () => no(c.error); c.onsuccess = () => { const q = c.result; if (q) { v.push([String(q.key), q.value as Blob]); q.continue() } else ok() } }); return Object.fromEntries(await Promise.all(v.map(async ([k, b]) => [k, await inTesto(b)]))) } catch { return {} }
}
/** Rimette le immagini di un file, solo dove non ce n'è già una. Restituisce quante. */
export async function rimettiMie(r: Record<string, string>) {
  let n = 0; for (const [k, t] of Object.entries(r)) if (!(await trovaMia(k))) try { const [testa, corpo] = t.split(','), b = atob(corpo), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); await salvaMia(k, new Blob([u], { type: /data:([^;]+)/.exec(testa)![1] })); n++ } catch { /* immagine illeggibile: si salta */ }
  return n
}
let caricate: Promise<void> | null = null
const carica = () => (caricate ??= (async () => { try { const d = await apri(), s = d.transaction('i').objectStore('i'); await new Promise<void>((ok, no) => { const c = s.openCursor(); c.onerror = () => no(c.error); c.onsuccess = () => { const q = c.result; if (q) { memo.set(String(q.key), URL.createObjectURL(q.value as Blob)); q.continue() } else { ascolto.forEach(x => x()); ok() } } }) } catch { /* senza archivio si resta ai sigilli */ } })())
/** Come useMia, ma per la scena 3D: aspetta l'archivio e restituisce l'indirizzo dell'immagine propria, se c'è. */
export async function trovaMia(k: string) { await carica(); return memo.get(k) ?? null }
export function useMia(k: string) { const [, n] = useState(0); useEffect(() => { const f = () => n(x => x + 1); ascolto.add(f); void carica(); return () => { ascolto.delete(f) } }, []); return memo.get(k) ?? null }
