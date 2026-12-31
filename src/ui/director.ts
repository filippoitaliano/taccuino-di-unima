// The automatic direction: listens to the real game and decides what to show, when, and when to step back.
// Three rules: never close what the player opened, do not insist if the player closed it, and stop altogether if automations are off.
import { create } from 'zustand'
import { place } from '../data/places'
import { gymLeader, type Challenge } from '../data/challenges'
import { can, useAuto } from '../lib/auto'
import { arrival, listen, forgetQueue } from '../lib/juniper'
import { whoChallenges, lives } from '../lib/advice'
import { fromHeal, fromBattle, whereIs, learns, useBuildings, type Where } from '../lib/buildings'
import { conclude, useLive, useSlow, type Live } from '../lib/live'
import { enqueue, compareEvents, newInBox, gather, flushQueue, type GameEvent, type Snapshot } from '../lib/events'
import { gymKey, mark } from '../lib/gym'
import { skyOf, useJournal, useView } from '../lib/state'
import { play } from '../lib/sounds'
import { theWorld } from './Scene'

/** `busy`: the scene is still telling how the battle ended. `revealed`: whoever is on the field may be shown; before that, the introduction is still playing on the 3DS. */
export const useDirector = create<{ zone: { loc: string; n: number } | null; busy: boolean; revealed: boolean; /** in this battle the player asked for all the advice */ advice: boolean; rival: Challenge | null; wild: boolean; /** the building the player is in */ spot: Where | null; /** the last healing: how battered the team was, and whether it helped to tell which place this is */ heal: { n: number; t: number; before: Record<number, number>; discovered: boolean } | null; /** the healing machine is at work: leave afterwards */ heals: boolean }>(() => ({ zone: null, busy: false, revealed: true, advice: false, rival: null, wild: false, spot: null, heal: null, heals: false }))
/** How long the introduction of a challenger lasts on the 3DS, and that of a wild one. */
const INTRODUCE = 9000, POPS_UP = 1300
const sky = () => skyOf(useJournal.getState(), useView.getState().now)
/** The player is typing or looking at something else: wait. */
export const isQuiet = () => { const v = useView.getState(); return !v.cinema && !v.planetarium && !v.card && !document.activeElement?.matches('input:not([type=checkbox]),textarea,select') }

let before: Snapshot | null = null, already = new Set<number>(), withBox = false, timer: ReturnType<typeof setTimeout> | undefined, from = 0
let finalOne: Live['battle'] = null, counted = false // the last battle seen, and whether it has already gone into the gym's tally
let wasBattling = false, inBetween = false, fainted = false, closed = false, weAll = false, comeback: ReturnType<typeof setTimeout> | undefined
let beginning = { caught: new Set<number>(), pid: new Set<number>() }, zone: string | null = null, viewed = new Map<string, number>(), waiting: ReturnType<typeof setTimeout> | undefined, count = 0, now: { daytime: string; season: number } | null = null

const alone = () => { const v = useView.getState().liveScene; return v?.mode === 'live' && !!v.alone }
/** Closes the scene, but only if the notebook had opened it. */
export const close = () => { clearTimeout(comeback); if (alone()) { weAll = true; useView.getState().goTo({ liveScene: null }); weAll = false } }
let veilTimer: ReturnType<typeof setTimeout> | undefined, emptyTimer: ReturnType<typeof setTimeout> | undefined, still = 0, whereLater = 0, liveFrom = ''
/** From here on, whoever is on the field can be seen. */
export const reveal = () => { clearTimeout(veilTimer); if (!useDirector.getState().revealed) useDirector.setState({ revealed: true }) }
/** Was it caught during this battle? */
export const captured = (id: number) => { const p = useLive.getState().journey; return !!p && ((p.caught.includes(id) && !beginning.caught.has(id)) || p.team.some(c => c.id === id && !beginning.pid.has(c.pid))) }

function scene(d: Live) {
  const L = d.battle, s = useJournal.getState()
  if (L && !wasBattling) {
    closed = false; clearTimeout(comeback); beginning = { caught: new Set(d.journey!.caught), pid: new Set(d.journey!.team.map(c => c.pid)) }
    const classroom = fromBattle(d.map, useBuildings.getState().learned); if (classroom) learns(d.map, classroom)
    const n = L.foe[0], wild = !!n && (L.only || !!L.couple) && !useDirector.getState().spot && lives(n.id, d.place, sky().season, s.m, n.level), resumes = Date.now() - still < 60000 && whereLater === d.map && !wild // the challenger sends out another one after a long pause
    whereLater = d.map; liveFrom = field(L); clearTimeout(veilTimer); useDirector.setState({ revealed: resumes, ...(!resumes && { advice: false }) }); if (!resumes) veilTimer = setTimeout(reveal, wild ? POPS_UP : INTRODUCE)
    const rival = n && !wild ? whoChallenges(n, d.place, s.m, s.starter) : null; useDirector.setState({ zone: null, wild, rival })
    const q = useDirector.getState().spot, leader = gymLeader(rival); if (leader && q && !q.certain && q.type !== 'gym') learns(d.map, 'gym') // where there is someone in charge, it is the gym
    if (leader && d.place) mark(gymKey(s.journey, d.place), c => ({ ...c, leader: true, beaten: false })); if (resumes && counted && d.place) mark(gymKey(s.journey, d.place), c => ({ ...c, winsCount: Math.max(0, c.winsCount - 1) })); counted = false // it was not over: it was only a pause
  }
  if (L && d.journey!.team.some(c => !c.egg) && d.journey!.team.every(c => c.egg || !c.hp)) fainted = true
  if (L && !useDirector.getState().revealed && field(L) !== liveFrom) reveal() // someone has already struck: on the 3DS everyone can be seen
  if (L) finalOne = L; else if (wasBattling) counted = countWin(d)
  if (!L && wasBattling) { clearTimeout(veilTimer); if (alone()) goBack(6000) }
  // the end of the battle: everyone down for a while, or already walking somewhere else
  clearTimeout(emptyTimer); if (L && d.map !== whereLater) { queueMicrotask(conclude) } else if (L && !L.alive) emptyTimer = setTimeout(() => { still = Date.now(); conclude() }, L.manyOf ? 20000 : useDirector.getState().rival ? 13000 : 8500)
  wasBattling = !!L; if (L) inBetween = true
  if (L) outOfHere()
  enter()
}
/** A challenge won in a gym against someone who does not run it goes into the tally. */
function countWin(d: Live) { const { spot, rival, wild } = useDirector.getState(), sq = d.journey?.team.filter(c => !c.egg) ?? []; if (spot?.type !== 'gym' || wild || !finalOne || finalOne.alive || !sq.some(c => c.hp > 0)) return false; const k = gymKey(useJournal.getState().journey, spot.loc); if (rival) { if (gymLeader(rival)) mark(k, c => ({ ...c, beaten: true })); return false } mark(k, c => ({ ...c, winsCount: c.winsCount + 1 })); return true }
const field = (l: NonNullable<Live['battle']>) => [...l.mine, ...l.foe].map(x => x.id + ':' + x.hp).join()
/** If the scene does not take its leave by itself, it is handled here. */
function goBack(delayTo: number) { clearTimeout(comeback); comeback = setTimeout(() => (useDirector.getState().busy ? goBack(2000) : close()), delayTo) }
/** If there is a battle and nobody is looking at anything else, step into the scene. */
function enter() { if (wasBattling && !closed && can('scenes') && !useView.getState().liveScene && isQuiet()) { play.leap(); useView.getState().goTo({ liveScene: { mode: 'live', alone: true }, sky: false }) } }

// ── the buildings ──
let key = '', refused = '', door: ReturnType<typeof setTimeout> | undefined, gesture = 0, healed = 0
if (typeof document !== 'undefined') for (const k of ['pointerdown', 'keydown', 'wheel']) document.addEventListener(k, () => { gesture = Date.now() }, { capture: true, passive: true })
const interior = () => useView.getState().liveScene?.mode === 'interior'
/** Leaves the building, without counting it as a refusal by the player. */
function outOfHere() { if (interior()) { weAll = true; useView.getState().goTo({ liveScene: null }); weAll = false } }
/** Steps in, if the screen is calm. Whoever is touching the notebook at that moment is left in peace. */
function visit(delayTo = 650) { clearTimeout(door); door = setTimeout(() => {
  const { spot: q, busy } = useDirector.getState(), v = useView.getState(); if (!q || refused === key || !can('scenes') || wasBattling || v.liveScene || (q.doubt && !q.type) || place(q.loc).m > useJournal.getState().m) return
  if (!isQuiet() || busy || Date.now() - gesture < 5000) { visit(1500); return } play.door(); v.goTo({ liveScene: { mode: 'interior', map: q.map }, sky: false })
}, delayTo) }
/** The player taps “Step in”: go right away, and it is no longer a refusal. */
export const enterHere = () => { const q = useDirector.getState().spot; if (!q) return; refused = ''; play.door(); useView.getState().goTo({ liveScene: { mode: 'interior', map: q.map }, sky: false }) }
function exit() { clearTimeout(door); door = setTimeout(() => { if (useDirector.getState().spot) return; if (useDirector.getState().heals) exit(); else outOfHere() }, 900) }
function building(d: Live) {
  const q = d.state === 'game' && d.journey ? whereIs(d.map, useBuildings.getState().learned) : null, previous = useDirector.getState().spot; if (q?.map === previous?.map && q?.type === previous?.type) return
  const k = q ? q.loc + ':' + (q.type ?? q.map) : '', elsewhere = k !== key && !(previous && q?.map === previous.map); if (refused && !elsewhere) refused = k; else if (elsewhere) refused = ''
  key = k; useDirector.setState({ spot: q }); if (!q) { exit(); return } if (!elsewhere && !q.type) return
  const v = useView.getState().liveScene; if (v?.mode === 'interior' && v.map !== q.map && elsewhere) outOfHere(); visit()
}
useBuildings.subscribe(() => building(useLive.getState()))

useView.subscribe((a, b) => {
  if (b.liveScene?.mode === 'interior' && !a.liveScene && !weAll) refused = key // closed by hand: it does not open again for this visit
  if (b.liveScene && !a.liveScene && useDirector.getState().spot) visit(900) // once the battle is over we are still in here
  if (b.liveScene?.mode === 'live' && !a.liveScene && !weAll) { clearTimeout(comeback); if (wasBattling) closed = true } // closed by hand: it does not open again for this battle
  if (wasBattling && (a.liveScene !== b.liveScene || a.cinema !== b.cinema || a.card !== b.card || a.planetarium !== b.planetarium)) queueMicrotask(enter)
})

if (typeof document !== 'undefined') document.addEventListener('focusout', () => setTimeout(enter)) // as soon as they stop typing
useAuto.subscribe((a, b) => { if (a.on && !b.on) { enter(); if (zone && !wasBattling && a.map) theWorld()?.visit(zone) } })

/** The pieces of the game arrive one after another: wait for a moment of calm, then look at what has changed. */
function watch(d: Live) {
  if (d.battle) { clearTimeout(timer); from = 0; return }
  const t = Date.now(); if (!from) from = t; clearTimeout(timer); timer = setTimeout(pull, inBetween ? 1900 : Math.max(60, Math.min(800, 2500 - (t - from))))
}
function pull() {
  from = 0; const d = useLive.getState(), p = d.journey; if (d.state !== 'game' || !p?.whole || d.battle) return
  const nowInGame: Snapshot = { tid: p.tid, name: p.name, time: p.hours * 60 + p.minutes, bag: p.bag, money: p.money, team: p.team, caught: p.caught, battle: inBetween }, fresh = !before || before.tid !== p.tid || before.name !== p.name || nowInGame.time < before.time
  let e = compareEvents(before, nowInGame, already); if (!withBox) e = e.filter(x => x.k !== 'caughtIt' || x.fresh) // until the Boxes are known, whoever comes out of them would look freshly caught
  if (fresh) already = new Set((useSlow.getState().box?.inside ?? []).map(c => c.pid)); p.team.forEach(c => { if (!c.egg) already.add(c.pid) })
  if (fainted && !fresh && !e.some(x => x.k === 'fainted')) e = [{ k: 'fainted' }, ...e.filter(x => x.k !== 'ko')]
  if (before && e.some(x => x.k === 'heal')) {
    const q = useDirector.getState().spot, type = fromHeal(d.map, useBuildings.getState().learned); useDirector.setState({ heal: { n: ++healed, t: Date.now(), before: Object.fromEntries(before.team.map(c => [c.pid, c.hpMax ? c.hp / c.hpMax : 1])), discovered: !!type } }); if (type) learns(d.map, type)
    if (interior() && (type ?? q?.type) === 'center') e = e.filter(x => x.k !== 'heal') // it is watched live
  }
  before = nowInGame; inBetween = fainted = false; announce(gather(e)); listen(e, p.caught.length)
}
const announce = (e: GameEvent[]) => { if (can('announcements')) enqueue(e) }
function boxes() {
  const b = useSlow.getState().box; if (!b) return; if (withBox && before) { const e = newInBox(b.inside, b.names, already, new Set(before.caught)); announce(e); if (e.length) listen(e, before.caught.length) }
  withBox = true; b.inside.forEach(c => { if (!c.egg) already.add(c.pid) })
}
/** The map follows the player, and the sign says where they have arrived. */
function walks(d: Live) {
  if (!d.place || d.place === zone) return
  const previous = zone, loc = d.place, v = useView.getState(); zone = loc; clearTimeout(waiting); if (!can('map') || place(loc).m > useJournal.getState().m) return
  if (!v.cinema) theWorld()?.visit(loc)
  if (previous && v.isOpen && v.section === 'places' && v.place === previous) v.goTo({ place: loc }) // whoever was reading about the previous place now reads about this one
  if (previous) waiting = setTimeout(() => { const t = Date.now(); if (zone === loc && t - (viewed.get(loc) ?? 0) > 90000) { viewed.set(loc, t); useDirector.setState({ zone: { loc, n: ++count } }) } }, 1100) // going back and forth on the border is not enough
}
function clock() {
  const s = useJournal.getState(); if (s.daytime !== null || s.season !== null || !useView.getState().from3ds) { now = null; return }
  const c = sky(), e: GameEvent[] = !now ? [] : now.season !== c.season ? [{ k: 'season', season: c.season }] : now.daytime !== c.daytime ? [{ k: 'now', daytime: c.daytime }] : []; if (e.length) { announce(e); listen(e, 0) } now = { daytime: c.daytime, season: c.season }
}
/** At every piece of news from the 3DS, when the notebook follows that game. */
export function follow(d: Live) { scene(d); watch(d); boxes(); walks(d); building(d); clock(); arrival(d.place) }
/** The 3DS is gone, or the notebook has stopped following it. */
export function release() { clearTimeout(timer); clearTimeout(waiting); clearTimeout(veilTimer); clearTimeout(emptyTimer); from = 0; wasBattling = inBetween = fainted = false; if (alone()) close(); clearTimeout(door); key = refused = ''; useDirector.setState({ spot: null }); outOfHere() }
/** Another game, another notebook: start from scratch. */
export function forgetAll() { release(); before = null; already = new Set(); withBox = false; zone = null; viewed = new Map(); now = null; flushQueue(); forgetQueue(); useDirector.setState({ zone: null, busy: false, revealed: true, rival: null, wild: false, heal: null, heals: false }) }
