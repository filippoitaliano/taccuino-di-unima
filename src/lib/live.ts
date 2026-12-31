// The game on the 3DS, live: reads what the home bridge (bridge/bridge.ts) or the site's service (bridge/service.ts) sends, and translates it for the notebook.
import { tr } from '../i18n'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { stored } from './stored'
import { STOPS } from '../data/stops'
import { CHALLENGES } from '../data/challenges'
import { gathered } from './bag'
import { alreadyDone } from './cartridge'
import { residents, DEX, species } from './gamedata'
import { SIZE, readBoxes, readStart, readGame, readDayCare, type Depot, type SaveData, type DayCare } from './gen5'
import { stopOf, placeOfMap } from './maps'
import { SLOW_PIECES, PIECES, offsetOf, mergeGeo, type Slow, type SlowName, type PieceName, type Wave, type WaveState } from './pieces'
import { EMPTY, type SaveState } from './state'

export interface OnField { id: number; hp: number; hpMax: number; level: number }
export interface Pairs { mine: OnField[]; foe: OnField[] }
/** Who is on the field: one per side, or two in a double battle. */
export interface Battle extends Pairs {
  /** there is only one Pokémon in front: it may be wild */ only: boolean
  /** how many of theirs are still standing, bench included; the game shows at most three per side */ alive: number
  manyOf: boolean
  /** four on the field: yes, no, or not known yet. A non-English game does not say: see `investigate` */ isDouble?: boolean
  /** the game does not say and there is no proof yet: the player said so, or it was gathered from the place */ uncertain?: boolean
  /** if it is not (yet) a double battle, who else there would be */ maybe?: Pairs
  /** my second one belongs to whoever is battling at my side */ friendly?: boolean
  /** two wild ones together, in dark grass */ couple?: boolean
  /** how many times a Pokémon identical to the one just fainted has come in: mine, theirs, then the second ones */ twins?: number[]
}
export interface Live { bridge: boolean; state: WaveState; journey: SaveData | null; map: number; place: string | null; battle: Battle | null; offset: number | null; addresses: string[] }
const NOTHING: Live = { bridge: false, state: 'searching', journey: null, map: 0, place: null, battle: null, offset: null, addresses: [] }
export const useLive = create<Live>(() => NOTHING)

const byte = (b: string) => Uint8Array.from(atob(b), c => c.charCodeAt(0)), NOTE = new Set(DEX.map(d => d.id))
/** Who is on the field now. `null` if there is no battle: the proof is that one of ours is really in front.
 *  `sure`: the double-battle flag is in its place (English edition). Otherwise whoever waits on the bench is not revealed: they are kept in `maybe`. */
export function readBattle(v: Uint8Array, team: { id: number; hpMax: number }[], sure = true): Battle | null {
  const d = new DataView(v.buffer, v.byteOffset, v.byteLength), sides = [0, 1, 2, 3].map(l => { const o = 4 + l * 52; return Array.from({ length: Math.min(3, d.getUint8(o)) }, (_, i) => { const q = o + 4 + i * 16; return { id: d.getUint16(q, true), hpMax: d.getUint16(q + 2, true), hp: d.getUint16(q + 4, true), level: d.getUint8(q + 12), fake: !!((d.getUint8(o + 1) >> i) & 1) } }) })
  const mine0 = sides[0][0]; if (!mine0 || !sides[1].length || !team.some(c => c.id === mine0.id && c.hpMax === mine0.hpMax)) return null
  const plus = d.getUint8(2), together = sides[2].length > 0 || sides[3].length > 0, amount = together || !sure || plus < 1 || plus > 3 ? 1 : Math.min(plus + 1, 3)
  const clean = (l: (OnField & { fake: boolean })[], from = 0, a = amount) => l.slice(from, a).filter(c => NOTE.has(c.id) && !c.fake).map(({ fake: _, ...c }) => { void _; return c }) // whoever uses Illusion is not given away
  const common = { only: sides[1].length === 1 && !sides[3].length, alive: [...sides[1], ...sides[3]].filter(c => c.hp > 0).length, manyOf: sides[1].length > 2 }
  // with another person beside or in front there are always four: whoever is alone on a side sends out two
  if (together) return { ...common, mine: sides[2].length ? [...clean(sides[0]), ...clean(sides[2])] : clean(sides[0], 0, 2), foe: sides[3].length ? [...clean(sides[1]), ...clean(sides[3])] : clean(sides[1], 0, 2), isDouble: true, ...(sides[2].length && { friendly: true }) }
  const maybe = sure || sides[0].length < 2 ? null : { mine: clean(sides[0], 1, 2), foe: clean(sides[1], 1, 2) }
  return { ...common, mine: clean(sides[0]), foe: clean(sides[1]), ...(amount > 1 && { isDouble: true }), ...(maybe?.foe.length && { maybe }) }
}
const who = (x: OnField) => [x.id, x.level, x.hpMax].join(':'), sameOnes = (a?: OnField, b?: OnField) => !!a && !!b && who(a) === who(b)
/** Everyone who might be on the field, double battle or not. */
const pairs = (l: Battle): Pairs => (l.maybe ? { mine: [...l.mine, ...l.maybe.mine], foe: [...l.foe, ...l.maybe.foe] } : l)
/** Puts the second ones on the field, or sends them back to the bench. */
export function allFour(l: Battle, isDouble: boolean | undefined, uncertain: boolean): Battle { const { maybe: _, uncertain: __, ...r } = l, t = pairs(l); void _; void __; return isDouble ? { ...r, ...{ mine: t.mine, foe: t.foe }, isDouble, ...(uncertain && { uncertain }) } : { ...r, mine: t.mine.slice(0, 1), foe: t.foe.slice(0, 1), isDouble, maybe: { mine: t.mine.slice(1), foe: t.foe.slice(1) } } }
/** What the player said, challenge by challenge: it holds even if the challenge is repeated. */
const sayings = new Map<string, boolean>(), challenge = (l: Battle) => pairs(l).foe.map(who).sort().join()
/** The game does not say whether it is a double battle, but it can be worked out. Nobody loses HP on the bench: if the second one does while the first stays in its place, both are on the field.
 *  If instead the two swap places it is a switch, and then only one is on the field. */
export function investigate(now: Battle, before: Battle | null, inPair = false): Battle {
  if (!now.maybe) return now
  const o = pairs(now), p = before && pairs(before); let isDouble = before ? before.isDouble : sayings.get(challenge(now)), uncertain = before ? !!before.uncertain : !!isDouble; const couple = before ? !!before.couple : inPair
  if (!before && isDouble === undefined && inPair) isDouble = uncertain = true
  for (const k of ['mine', 'foe'] as const) { const [a, b] = p?.[k] ?? [], [c, d] = o[k]; if (!a || !b || sameOnes(a, b)) continue; if (sameOnes(a, c) && sameOnes(b, d) && d.hp < b.hp) { isDouble = true; uncertain = false } else if (sameOnes(a, d) && sameOnes(b, c)) { isDouble = false; uncertain = false } }
  return { ...allFour(now, isDouble, uncertain), ...(couple && isDouble && { couple }) }
}
/** The player says what kind of battle is in front of them. */
export function asDouble(yes: boolean) { const l = useLive.getState().battle; if (!l || (!l.maybe && !l.uncertain)) return; sayings.set(challenge(l), yes); useLive.setState({ battle: allFour(l, yes, yes) }) }
/** Two of those living in the dark grass here: it is the only place where wild ones come out in pairs. */
const inDarkGrass = (l: Battle, loc: string | null) => !!loc && !!l.maybe && !l.manyOf && pairs(l).foe.length === 2 && [0, 1, 2, 3].some(s => { const v = residents(loc, 30, s, m => m === 'dark-grass'); return pairs(l).foe.every(n => v.some(x => x.id === n.id && n.level >= x.a && n.level <= x.b)) })
/** The game's memory sometimes keeps the last battle even after the end: once declared over, that very same scene no longer counts. */
let concluded: string | null = null
const signature = (l: Battle) => pairs(l).foe.map(x => [x.id, x.hpMax, x.level, x.hp].join()).join(';')
export function conclude() { const d = useLive.getState(); if (!d.battle) return; concluded = signature(d.battle); useLive.setState({ battle: null }) }
/** Two identical Pokémon in a row (same species, level and HP) can only be told apart in memory like this: one was down, and now it is up. So another one has come in. */
export function twins(now: Battle, before: Battle | null): Battle {
  const fresh = (a?: OnField, b?: OnField) => +!!(a && b && !a.hp && b.hp > 0 && sameOnes(a, b)), n = [0, 1].flatMap(i => (['mine', 'foe'] as const).map((k, j) => (before?.twins?.[i * 2 + j] ?? 0) + fresh(before?.[k][i], now[k][i]))); while (n.length > 2 && !n[n.length - 1] && !n[n.length - 2]) n.length -= 2
  return n.some(Boolean) ? { ...now, twins: n } : now
}
/** Translates one wave. If the memory was halfway through a write, the previous data stays valid. */
export function readWave(o: Wave, before: Live = NOTHING): Live {
  const base = { ...NOTHING, bridge: true, state: o.state, offset: o.clock && offsetOf(o.clock), addresses: o.addresses }
  // “searching” after a game had already been seen: the service has restarted, and the 3DS is about to come back.
  if (o.state === 'lost' || (o.state === 'searching' && before.journey)) return { ...before, ...base, state: 'lost', journey: before.journey, map: before.map, place: before.place, battle: null }
  if (o.state !== 'game' || !o.pieces) return base
  try {
    const d = new Uint8Array(SIZE); for (const k of Object.keys(PIECES) as PieceName[]) d.set(byte(o.pieces[k]).subarray(0, PIECES[k].len), PIECES[k].start)
    const p = readGame(d); if (!p.whole && before.journey?.tid === p.tid && before.journey.name === p.name) p.team = before.journey.team
    const v = o.liveData ? byte(o.liveData) : null, liveData = v ? v[0] | (v[1] << 8) : 0, map = placeOfMap(liveData) ? liveData : p.map, readOne = v ? readBattle(v, p.team, o.game[3] === 'O') : null, battle = readOne && concluded !== signature(readOne) ? twins(investigate(readOne, before.battle, !before.battle && inDarkGrass(readOne, placeOfMap(map))), before.battle) : null
    if (battle || !readOne) concluded = null
    if (battle) p.team = p.team.map(c => { const x = battle.mine.find(y => y.id === c.id && y.hpMax === c.hpMax && y.level === c.level); return x ? { ...c, hp: x.hp } : c })
    return { ...base, journey: p, map, place: placeOfMap(map), battle }
  } catch { return { ...base, state: 'title' } }
}

/** What arrives in its own time: Boxes, Day Care, starting date. */
export interface SlowData { box: Depot | null; dayCare: DayCare | null; beginning: string | null }
export const NOTHING_SLOW: SlowData = { box: null, dayCare: null, beginning: null }
export const useSlow = create<SlowData>(() => NOTHING_SLOW)
export function addSlow(before: SlowData, l: Slow): SlowData {
  const d = new Uint8Array(SIZE), have = (k: SlowName) => { const x = l[k]; if (!x) return false; const b = byte(x); if (b.length !== SLOW_PIECES[k].len) return false; d.set(b, SLOW_PIECES[k].start); return true }
  return { box: have('boxes') ? readBoxes(d) : before.box, dayCare: have('dayCare') ? readDayCare(d) : before.dayCare, beginning: have('adventure') ? readStart(d) : before.beginning }
}

// ── from the cartridge to the notebook ──
const STARTER = [['grass', 495], ['fire', 498], ['water', 501]] as const
/** Merges a real game into a notebook. It only adds: it does not close stops again nor remove Pokémon already marked. */
export function merge(s: SaveState, p: SaveData, map = p.map): SaveState {
  const m = Math.max(s.m, stopOf({ ...p, map })), mark = (already: Record<number, 1>, ids: number[]) => { const arrivals = ids.filter(i => !already[i]); return arrivals.length ? { ...already, ...Object.fromEntries(arrivals.map(i => [i, 1 as const])) } : already }
  const team = p.team.filter(c => !c.egg).map(c => ({ id: c.id, level: c.level, moves: c.moves, ...(c.holds ? { holds: c.holds } : {}) })), root = (id: number) => { let r = species(id); while (r.f) r = species(r.f); return r.id }
  const foes = STARTER.filter(([, id]) => p.caught.includes(id) || team.some(c => root(c.id) === id)), caught = mark(s.caught, p.caught), wins = CHALLENGES.filter(x => x.end <= m && !s.wins.includes(x.id)).map(x => x.id)
  const grip = [...new Set([...gathered(p.bag), ...alreadyDone(p.events)])].filter(k => !s.done[k])
  return {
    ...s, m, hero: s.hero ?? p.hero, caught, seen: mark(s.seen, [...p.seen, ...p.caught]), team: !p.whole || !team.length || JSON.stringify(team) === JSON.stringify(s.team) ? s.team : team, wins: wins.length ? [...s.wins, ...wins] : s.wins,
    done: grip.length ? { ...s.done, ...Object.fromEntries(grip.map(k => [k, 1 as const])) } : s.done,
    bag: JSON.stringify(p.bag) === JSON.stringify(s.bag) ? s.bag : p.bag, // this one does get updated both ways: items are used up
    ...(s.started ? {} : { started: true, name: p.name.slice(0, 14) || tr('Wayfarer'), journey: 'cartuccia-' + p.tid.toString(36) + Date.now().toString(36) }), ...(!s.started && foes.length === 1 ? { starter: foes[0][0] } : {}),
  }
}
/** Only the fields that really change, so as not to rewrite the notebook at every second of play. */
export function whatsNew(s: SaveState, p: SaveData, map?: number): Partial<SaveState> { const n = merge(s, p, map); return Object.fromEntries((['seen', 'caught', 'team', 'bag', 'done', 'wins', 'm', 'hero'] as const).filter(k => n[k] !== s[k]).map(k => [k, n[k]])) }

/** Which cartridge game follows which notebook. */
export interface Bond { tid: number; name: string; journey: string }
export const useBond = create<{ bond: Bond | null; follow: boolean }>()(persist(() => ({ bond: null as Bond | null, follow: true as boolean }), { name: 'taccuino-di-unima-3ds', version: 1, storage: stored() }))
export const bindTo = (p: SaveData, journey: string) => useBond.setState({ bond: { tid: p.tid, name: p.name, journey }, follow: true })
export const sameOne = (l: Bond | null, p: SaveData, journey: string) => !!l && l.tid === p.tid && l.name === p.name && l.journey === journey
/** The notebook to start from for a game read from a file: the open one, unless it already follows another cartridge. */
export const baseOf = (s: SaveState, p: SaveData): SaveState => { const l = useBond.getState().bond; return !s.started || (l && l.journey === s.journey && (l.tid !== p.tid || l.name !== p.name)) ? { ...EMPTY, images: s.images, audio: s.audio, calm: s.calm, effects: s.effects, theme: s.theme } : s }
export const whereAmI = (d: Live, m: number) => (d.state === 'game' && d.place ? d.place : STOPS[m].place)

// ── the line ──
/** The service that brings the live feed to a real site (bridge/service.ts). Empty if the notebook only runs at home. */
export const SERVICE: string = (import.meta.env?.VITE_DIRETTA ?? '').replace(/\/$/, '')
/** Which 3DS this browser listens to. */
export const usePaired = create<{ key: string | null }>()(persist(() => ({ key: null as string | null }), { name: 'taccuino-di-unima-abbinato', version: 1, storage: stored() }))
/** A 3DS connected to the service, before it is recognised. */
export interface Nearby { key: string; state: string; game: string; name: string | null; hours: number; minutes: number }
const ask = async (gone: string, signal?: AbortSignal): Promise<Nearby[]> => { const r = await fetch(SERVICE + gone, { signal: signal }); if (!r.ok) throw Error(r.status === 429 ? tr('Too many attempts: wait a minute.') : tr('The service isn’t responding.')); return (await r.json()) as Nearby[] }
/** The 3DS consoles switched on in the same home network. */
export const nearbyList = (signal?: AbortSignal) => ask('/nearby', signal)
/** From another network: name and ID number, as they appear on the Trainer Card. */
export const find3ds = (name: string, id: string) => ask('/find?' + new URLSearchParams({ name, id }))

let thread: EventSource | null = null, last: Wave | null = null, retry: ReturnType<typeof setTimeout> | undefined, isHidden: ReturnType<typeof setTimeout> | undefined, house = false
const arrives = (o: Wave) => { last = o; useLive.setState(readWave(o, useLive.getState()), true) }
function open(where: string) {
  if (thread) return; const f = (thread = new EventSource(where)), read = <T,>(act: (x: T) => void) => (e: Event) => { try { act(JSON.parse((e as MessageEvent<string>).data) as T) } catch { /* one garbled message does not stop the live feed */ } }
  f.onmessage = read<Wave>(arrives)
  f.addEventListener('change', read<Partial<Wave>>(d => { if (last) arrives(mergeGeo(last, d)) }))
  f.addEventListener('slow', read<Slow>(l => useSlow.setState(addSlow(useSlow.getState(), l))))
  f.onerror = () => {
    const d = useLive.getState(); if (d.state !== 'searching') useLive.setState({ ...d, state: d.journey ? 'lost' : 'searching', battle: null })
    if (f.readyState === EventSource.CLOSED && thread === f) { thread = null; clearTimeout(retry); retry = setTimeout(() => open(where), 5000) } // The service is waking up: left alone, the browser would give up.
  }
}
const detach = () => { clearTimeout(retry); thread?.close(); thread = null; last = null }
const toSite = () => { const k = usePaired.getState().key; if (SERVICE && k) open(`${SERVICE}/live?key=${k}`) }
/** Looks for the home bridge first, then for the site's service. If neither is there, that is the end of it. */
export async function connect() {
  if (thread || typeof EventSource === 'undefined' || !/^https?:$/.test(location.protocol)) return
  const gone = new AbortController(); try { const r = await fetch('./live', { signal: gone.signal, headers: { Accept: 'text/event-stream' } }); house = r.ok && !!r.headers.get('content-type')?.startsWith('text/event-stream'); gone.abort() } catch { /* no bridge */ }
  if (house) return open('./live')
  toSite(); if (!SERVICE) return
  // A page forgotten open would keep the free service awake for nothing.
  document.addEventListener('visibilitychange', () => { clearTimeout(isHidden); if (!document.hidden) toSite(); else isHidden = setTimeout(() => { if (useLive.getState().state !== 'game') detach() }, 600000) })
}
export function pair(key: string | null) { usePaired.setState({ key }); if (house) return; detach(); useLive.setState(NOTHING, true); toSite() }
