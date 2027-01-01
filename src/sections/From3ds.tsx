import { date, money, time, tr } from '../i18n'
import { useEffect, useState } from 'react'
import { place } from '../data/places'
import { heal, ITEMS, amount } from '../lib/bag'
import { can } from '../lib/auto'
import { ballPer, bestHits, lives } from '../lib/advice'
import { STOPS } from '../data/stops'
import { residents, MOVES, TYPE_NAMES, species, visible } from '../lib/gamedata'
import { pair, baseOf, find3ds, connect, merge, asDouble, bindTo, NOTHING_SLOW, whatsNew, SERVICE, sameOne, usePaired, useLive, useBond, useSlow, nearbyList, type Live, type OnField, type Battle, type Nearby } from '../lib/live'
import { openSav, readGame, STATUS_NAMES, type Creature, type SaveData } from '../lib/gen5'
import { effectiveness } from '../lib/battle'
import { howManyBadges } from '../lib/maps'
import { fromFile, remember, keep, useCartridge } from '../lib/cartridge'
import { moment, observe, type Fact } from '../lib/diary'
import { Companions, MedalCase, Pages } from './Companions'
import { welcome, newId, snap, useSaves, type Shot } from '../lib/saves'
import { skyOf, currentData, setClock, useJournal, useSky, useView } from '../lib/state'
import { DAYTIME_NAMES, SEASONS } from '../lib/time'
import { play } from '../lib/sounds'
import { theWorld } from '../ui/Scene'
import { AskJuniper } from '../ui/AskJuniper'
import { close, forgetAll, release, follow as followGame, useDirector } from '../ui/director'
import { Portrait, Type, Title } from '../ui/base'
import { Sphere } from '../ui/ball'
import { arrives } from './Journey'

const notify = (text: string) => useView.getState().goTo({ notice: { text } })
/** Brings into the notebook what has happened on the 3DS. */
function synchronize(p: SaveData, map: number) {
  const s = useJournal.getState(), { m, ...rest } = whatsNew(s, p, map), arrivals = rest.caught ? p.caught.filter(i => !s.caught[i]) : []
  if (Object.keys(rest).length) s.set(rest)
  if (arrivals.length === 1 && !can('announcements')) notify(tr('{0} is in the Pokédex.', species(arrivals[0]).n)) // otherwise the announcements take care of it
  if (m !== undefined) { if (can('announcements')) close(); arrives(m, can('announcements')) } // with an automatic save
}
const livesHere = (id: number, loc: string | null) => { const s = useJournal.getState(); return lives(id, loc, skyOf(s, useView.getState().now).season, s.m) }
/** Celebrates, discreetly, when something big happens. */
function celebrate(l: Fact[]) {
  const f = l.find(x => x.k === 'shiny') ?? l.find(x => x.k === 'evolve'); if (!f?.id || useView.getState().cinema || can('announcements')) return
  play.stop(); useView.getState().goTo({ notice: { text: f.k === 'shiny' ? tr('A shiny {0}! One in eight thousand.', species(f.id).n) : tr('{0} evolved into {1}!', species(f.from!).n, species(f.id).n), action: { name: tr('Look at it'), act: () => useView.getState().goTo({ liveScene: { mode: 'real', id: f.id! } }) } } })
}
/** The line that ties 3DS and notebook together: it lives as long as the app is open. */
export function Thread() {
  useEffect(() => {
    void connect(); let placed = 0, latest = '', who = ''
    const f = (d: Live) => {
      const s = useJournal.getState(), { bond, follow } = useBond.getState(); if (d.state !== 'game' || !d.journey || !s.started || !follow || !sameOne(bond, d.journey, s.journey)) { release(); return setClock(null, null) }
      if (who !== s.journey + d.journey.tid) { if (who) forgetAll(); who = s.journey + d.journey.tid }
      setClock(d.offset, d.place)
      synchronize(d.journey, d.map); celebrate(observe(moment(d, livesHere))); followGame(d)
      const l = useSlow.getState(), p = d.journey, signature = [p.team.map(c => c.pid + ':' + c.exp + ':' + c.st[0]).join(), p.badges, p.money, p.events.length, l.box?.inside.length, l.dayCare?.egg].join('|'), t = Date.now(); if (signature !== latest && t - placed > 4000) { keep(p, l); placed = t; latest = signature }
    }
    f(useLive.getState()); const gone = [useJournal.subscribe((a, b) => { if (a.journey !== b.journey) f(useLive.getState()) }), useLive.subscribe(f), useBond.subscribe(() => f(useLive.getState())), useSlow.subscribe(() => { placed = 0; latest = ''; f(useLive.getState()) })]; return () => gone.forEach(x => x())
  }, [])
  return null
}
/** The place on the 3DS, if this notebook follows it. */
export const useLivePlace = () => { const l = useLive(d => (d.state === 'game' && d.journey ? d.place : null)), me = useFollowing(), m = useJournal(s => s.m); return me && l && place(l).m <= m ? l : null }
export const useFollowing = () => { const p = useLive(d => d.journey), { bond, follow } = useBond(), mine = useJournal(s => s.journey); return !!p && follow && sameOne(bond, p, mine) }
export function beginAt(p: SaveData, map: number) {
  const s = useJournal.getState(), fresh = !s.started; if (!fresh) snap('before', tr('Before following the 3DS'))
  if (fresh) { s.set(merge(currentData(), p, map)); snap('stage') } bindTo(p, useJournal.getState().journey); play.stop()
  if (fresh) { useView.getState().goTo({ section: 'live' }); setTimeout(() => theWorld()?.goTo(STOPS[useJournal.getState().m].place, { gap: 46, dur: 3.4 }), 60) } else notify(tr('From now on the notebook follows the 3DS.'))
}

const hpColor = (hp: number, max: number) => (hp * 2 > max ? '#2f9e58' : hp * 5 > max ? '#d99412' : '#d8392a')
export const Life = ({ c }: { c: { hp: number; hpMax: number } }) => <span className="life" role="img" aria-label={tr('{0} HP out of {1}', c.hp, c.hpMax)}><i style={{ width: (c.hpMax ? Math.max(c.hp ? 3 : 0, (c.hp / c.hpMax) * 100) : 0) + '%', background: hpColor(c.hp, c.hpMax) }} /></span>

function Versus({ n, team }: { n: OnField; team: Creature[] }) {
  const d = species(n.id), fears = TYPE_NAMES.map((_, t) => ({ t, x: effectiveness(t, d.t) })).filter(x => x.x > 1).sort((a, b) => b.x - a.x), ideas = bestHits(n, team)
  return <div className="versus"><button className="challenger" onClick={() => useView.getState().goTo({ section: 'pokedex', pkmn: n.id })} aria-label={tr('Open {0}’s page', d.n)}><Portrait id={n.id} mode="liveScene" /></button>
    <div className="data"><h2>{d.n} <small>{tr('Lv. ')}{n.level}</small></h2><Life c={n} /><div className="types">{d.t.map(t => <Type key={t} t={t} />)}</div></div>
    {n.hp > 0 && <><div className="fears"><h3>{tr('Fears')}</h3><div className="types">{fears.map(x => <Type key={x.t} t={x.t} x={x.x > 2 ? '×4' : undefined} />)}</div></div>
      {ideas.length > 0 && <div className="moves"><h3>{tr('Your best hits')}</h3><ul>{ideas.map((x, i) => <li key={i}><Portrait id={x.c.id} mode="liveScene" /><div><b>{MOVES[x.move][0]}</b><small>{x.c.name || species(x.c.id).n}</small></div><span>{x.hits === 1 ? tr('one hit is enough') : tr('{0} hits', x.hits)}</span></li>)}</ul></div>}</>}</div>
}
/** Outside the English edition the game does not say whether it is a double battle: until there is proof, the player can say so. */
const AsDouble = ({ l }: { l: Battle }) => (l.maybe || l.uncertain ? <div className="choices snug"><button className="text" onClick={() => { play.tick(); asDouble(!l.isDouble) }}>{l.isDouble ? tr('It’s not a double battle') : tr('Is it a double battle? Show the other one too')}</button></div> : null)
/** If whoever is in front of you lives right here, which Ball to throw. */
function WhichBall({ n, p, loc }: { n: OnField; p: SaveData; loc: string | null }) {
  const { season, daytime } = useSky(), m = useJournal(s => s.m); if (!loc || !n.hp || !lives(n.id, loc, season, m)) return null
  const { caughtIt, v, quick } = ballPer(n, p, loc, daytime)
  return <div className={'throwing' + (caughtIt ? '' : ' fresh')}><h3>{caughtIt ? tr('If it’s wild, you already have it') : tr('If it’s wild, you don’t have it yet!')}</h3>{v.length ? <ul>{v.map((x, i) => <li key={x.id} className={i ? '' : 'first'}><Sphere id={x.id} turnAround={!i && !caughtIt} /><b>{ITEMS[x.id]}</b><em>{x.p >= 0.995 ? 100 : (x.p * 100).toFixed(x.p < 0.1 ? 1 : 0)}%</em><small>{x.n === 1 ? tr('last one') : tr('you have ') + x.n}</small></li>)}</ul> : <p>{tr('You have no Balls in your bag.')}</p>}{quick && <p className="note">{tr('On the first turn the Quick Ball: ')}{Math.round(quick.p * 100)}%.</p>}{v.length > 0 && v[0].p < 0.5 && n.hp * 2 > n.hpMax && <p className="note">{tr('Weaken it, or put it to sleep: it goes up a lot.')}</p>}</div>
}
/** What is left to do in the place you are in. */
function AroundHere({ loc, p }: { loc: string; p: SaveData }) {
  const { season } = useSky(), m = useJournal(s => s.m), done = useJournal(s => s.done), goTo = useView(v => v.goTo), l = place(loc); if (l.m > m) return null
  const everyone = residents(loc, m, season).filter(x => visible(x.id, m)), missing = everyone.filter(x => !p.caught.includes(x.id)), total = everyone.reduce((a, x) => a + x.weight, 0), note = l.p.map((x, i) => ({ x, k: loc + ':' + i })).filter(({ x, k }) => x[0] <= m && (x[1] === 'item' || x[1] === 'legend' || x[1] === 'secret') && !done[k])
  if (!everyone.length && !note.length) return null
  return <div className="here-around"><h2>{tr('Around here')}</h2>{everyone.length > 0 && (missing.length ? <><p>{tr('You’re ')}{missing.length === 1 ? tr('still missing one') : tr('still missing {0}', missing.length)}{tr(' of the ')}{everyone.length}{tr(' Pokémon that live here in ')}{SEASONS[season].toLowerCase()}.</p><ul className="missingOnes">{missing.slice(0, 8).map(x => <li key={x.id}><button onClick={() => goTo({ section: 'pokedex', pkmn: x.id })}><Portrait id={x.id} mode="liveScene" /><b>{species(x.id).n}</b><small>{x.weight / total > 0.15 ? tr('common') : x.weight / total > 0.05 ? tr('uncommon') : tr('rare')}</small></button></li>)}</ul></> : <p>{tr('You’ve already caught all the Pokémon that live here in ')}{SEASONS[season].toLowerCase()}{tr('. Great work!')}</p>)}
    {note.length > 0 && <ul className="dots">{note.map(({ x, k }) => <li key={k}>{x[2]}</li>)}</ul>}<div className="choices snug"><button className="text" onClick={() => goTo({ section: 'places', place: loc })}>{tr('All about ')}{l.n}</button></div></div>
}
function Schedule() {
  const from3ds = useView(v => v.from3ds), where = useView(v => v.where), { now, season, daytime } = useSky(); if (!from3ds) return null
  return <p className="schedule"><b>{time(now)}</b> <span>{SEASONS[season]}, {DAYTIME_NAMES[daytime].toLowerCase()}{where === 'desert-resort' || where === 'route-4' ? tr(', sandstorm') : ''}</span></p>
}
/** What is best to do for this partner: healing, PP, item. */
function Tip({ c, p }: { c: Creature; p: SaveData }) {
  const x = heal(p.bag, c), lowPp = c.moves.map((q, i) => ({ q, pp: c.pp[i] })).filter(y => y.pp <= 3)
  const v = [x && (x.whatKind === 'hp' ? tr('{0}: back to {1} HP', ITEMS[x.id], x.hp) : x.whatKind === 'rianima' ? tr('{0}: back on its feet', ITEMS[x.id]) : tr('{0} to cure it', ITEMS[x.id])), ...(c.hp ? lowPp.map(y => (y.pp ? `${MOVES[y.q][0]}: ${y.pp === 1 ? tr('1 PP left') : tr('{0} PP left', y.pp)}` : tr('{0}: out of PP', MOVES[y.q][0]))) : [])].filter(Boolean)
  return v.length ? <ul className="hints">{v.map(t => <li key={t as string}>{t}</li>)}</ul> : null
}
function LiveNow({ d, p, infoCards }: { d: Live; p: SaveData; infoCards: React.ReactNode }) {
  const advice = useDirector(r => r.advice && r.revealed), following = useFollowing(), { bond } = useBond(), s = useJournal(), badge = howManyBadges(p.badges), lost = d.state === 'lost', anotherOne = bond && bond.journey === s.journey && !sameOne(bond, p, s.journey), l = d.place ? place(d.place) : null
  const phone = d.addresses.find(x => /\/\/(192\.168|10|172)\./.test(x)) ?? d.addresses[0]
  return <section className="section from3ds"><header className="topBar"><p className={'signal' + (lost ? ' lost' : '')}>{lost ? tr('Connection lost') : tr('Live')}</p><h1>{l?.n ?? tr('Traveling')}</h1><p className="voice">{p.name}, {p.hours} {p.hours === 1 ? tr('hour') : tr('hours')}{tr(' and ')}{p.minutes}{tr(' minutes played, ')}{money(p.money)}, {badge === 0 ? tr('no Badges') : badge === 1 ? tr('one Badge') : tr('{0} Badges', badge)}.</p>{!lost && <Schedule />}</header>{following && infoCards}
    {!lost && following && <div className="choices"><button className="primary" onClick={() => { play.open(); useView.getState().goTo({ liveScene: { mode: 'live' } }) }}>{d.battle ? tr('Watch the battle live') : tr('Step into the scene')}</button></div>}
    {lost && <p>{tr('The 3DS hasn’t answered for a while: it’s closed, out of Wi-Fi range, or you left the game. I’ll pick up as soon as it’s back.')}</p>}
    {!following && <div className="invite"><p>{anotherOne ? tr('This notebook already follows {0}’s game. If you switch to this one, the two get mixed up: better to start a new notebook.', bond.name) : tr('If the notebook follows this game, your team, Pokédex and stops update by themselves. I’ll save a copy first.')}</p><div className="choices"><button className={anotherOne ? '' : 'primary big'} onClick={() => beginAt(p, d.map)}>{anotherOne ? tr('Follow this one anyway') : tr('Follow this game')}</button></div></div>}
    {d.battle && !advice && <AskJuniper act={() => useDirector.setState({ advice: true, revealed: true })} text={tr('You’re in a battle: ask Juniper')} />}{advice && d.battle && d.battle.foe.map((n, i) => <Versus key={n.id + ':' + i} n={n} team={p.team} />)}{advice && d.battle && <AsDouble l={d.battle} />}{advice && d.battle?.only && d.battle.foe[0] && <WhichBall n={d.battle.foe[0]} p={p} loc={d.place} />}
    <h2>{tr('With you now')}</h2><ul className="gear">{p.team.map((c, i) => c.egg ? <li key={i} className="egg"><i aria-hidden /><div><b>{tr('An egg')}</b></div></li> : <li key={i} className={c.hp ? '' : 'ko'}><button onClick={() => { play.open(); useView.getState().goTo({ card: { c, where: null } }) }}><Portrait id={c.id} mode="liveScene" shiny={c.shiny} /><div><b>{c.name || species(c.id).n}{c.shiny && <em>{tr('shiny')}</em>}</b><small>{tr('Lv. ')}{c.level}{c.hp === 0 ? tr(', fainted') : c.state ? ', ' + (STATUS_NAMES[c.state] ?? c.state) : ''}{c.holds && ITEMS[c.holds] ? tr(', holding {0}', ITEMS[c.holds]) : ''}</small><Life c={c} /><Tip c={c} p={p} /></div><span className="hp">{c.hp}<small>/{c.hpMax}</small></span></button></li>)}</ul>
    {!d.battle && d.place && following && <AroundHere loc={d.place} p={p} />}
    {following && p.bag.length > 0 && <div className="choices"><button onClick={() => useView.getState().goTo({ section: 'tools' })}>{tr('Open the bag')}</button>{amount(p.bag, 421) > 0 && <button onClick={() => useView.getState().goTo({ section: 'travel' })}>{tr('Where to go now')}</button>}</div>}
    {following && <p className="note">{tr('The notebook follows this game and saves by itself at every stop. ')}<button className="text" onClick={() => { useBond.setState({ follow: false }); play.tick() }}>{tr('Stop following it')}</button></p>}
    {phone && <p className="note">{tr('To keep it next to your 3DS, open this on your phone, on the same network: ')}<b className="address">{phone}</b></p>}{SERVICE && !phone && <p className="note">{tr('To keep it next to your 3DS, open this site on your phone too. ')}<button className="text" onClick={() => { play.tick(); pair(null) }}>{tr('Not your 3DS?')}</button></p>}</section>
}
/** Reads a .sav and puts it among the saves, without touching the open notebook. */
export async function fromSav(f: File): Promise<Shot> {
  const rough = openSav(new Uint8Array(await f.arrayBuffer())), p = readGame(rough), data = merge(baseOf(currentData(), p), p), now = new Date(), s: Shot = { id: newId(), kind: 'hand', when: now.getTime(), name: tr('From your game'), sky: skyOf(data, now), data }, r = welcome([s])
  keep(p, fromFile(rough)); if (!r.ok) throw Error(tr('The browser has no room for another save.')); return useSaves.getState().list.find(x => x.id === s.id) ?? s
}
const PAGES = [['nowInGame', tr('Now')], ['companions', tr('Partners')], ['badges', tr('Badge case')], ['diary', tr('Diary')]] as const
export function From3ds() {
  const d = useLive(), l = useSlow(), stopped = useCartridge(s => s.c), liveData = !!d.journey && (d.state === 'game' || d.state === 'lost'), [pageNo, setPageNo] = useState<(typeof PAGES)[number][0]>('nowInGame')
  // while the game is open, look at what is arriving now; otherwise at the last thing that was known
  const k = liveData && !(stopped && stopped.tid === d.journey!.tid && stopped.name === d.journey!.name) ? remember(d.journey!, l ?? NOTHING_SLOW) : stopped
  const infoCards = k && <div className="infoCards" role="tablist">{PAGES.map(([x, n]) => <button key={x} role="tab" aria-selected={pageNo === x} onClick={() => { play.tick(); setPageNo(x) }}>{n}</button>)}</div>
  if (k && pageNo !== 'nowInGame') return <section className="section from3ds"><header className="topBar"><h1>{pageNo === 'companions' ? tr('Partners') : pageNo === 'badges' ? tr('Badge case') : tr('Diary')}</h1>{!liveData && <p className="note">{tr('Trainer ')}{k.name}{tr(', last seen on ')}{date(new Date(k.when), { day: 'numeric', month: 'long' })}.</p>}</header>{infoCards}{pageNo === 'companions' ? <Companions k={k} key={k.tid} /> : pageNo === 'badges' ? <MedalCase k={k} /> : <Pages k={k} />}</section>
  if (liveData) return <LiveNow d={d} p={d.journey!} infoCards={infoCards} />
  return <Waiting d={d} infoCards={infoCards} />
}
/** On the real site: recognising one's own 3DS among the connected ones. */
function Find() {
  const [l, setL] = useState<Nearby[] | null>(null), [farAway, setFarAway] = useState(false), [name, setName] = useState(''), [id, setId] = useState(''), [outcome, setOutcome] = useState(''), choosing = (x: Nearby) => { play.stop(); pair(x.key) }
  useEffect(() => { const gone = new AbortController(); let t: ReturnType<typeof setTimeout>; const turn = async () => { if (!document.hidden) try { setL(await nearbyList(gone.signal)) } catch { if (!gone.signal.aborted) setL(null) } if (!gone.signal.aborted) t = setTimeout(turn, 4000) }; void turn(); return () => { gone.abort(); clearTimeout(t) } }, [])
  const search = async (e: React.FormEvent) => { e.preventDefault(); setOutcome(tr('Searching…')); try { const x = await find3ds(name, id); if (x[0]) choosing(x[0]); else setOutcome(tr('No connected 3DS with this name and number. Check that the game is open.')) } catch (x) { setOutcome((x as Error).message) } }
  return <>
    {l?.length ? <ul className="found">{l.map(x => <li key={x.key}><Sphere id={4} /><div><b>{x.name ? tr('{0}’s game', x.name) : tr('A 3DS running Pokémon')}</b><small>{x.name ? tr('{0} {1} and {2} minutes played', x.hours, x.hours === 1 ? tr('hour') : tr('hours'), x.minutes) : tr('The game isn’t open yet')}</small></div><button className="primary" onClick={() => choosing(x)}>{tr('It’s mine')}</button></li>)}</ul>
      : <div className="waiting"><i aria-hidden /><div role="status"><b>{l ? tr('Looking for your 3DS') : tr('Waking up the live feed')}</b><p>{l ? tr('Start Pokémon White on the 3DS, on the same Wi-Fi network as this device. It takes up to a minute.') : tr('If you haven’t used it for a while it falls asleep: it can take a minute.')}</p></div></div>}
    {farAway ? <form className="farAway" onSubmit={search}><p>{tr('Open the Trainer Card in the game and copy your name and ID number.')}</p><label>{tr('Name')}<input value={name} onChange={e => setName(e.target.value)} maxLength={8} required autoComplete="off" /></label><label>{tr('ID number')}<input value={id} onChange={e => setId(e.target.value.replace(/\D/g, ''))} inputMode="numeric" maxLength={5} required autoComplete="off" /></label><button className="primary">{tr('Search')}</button>{outcome && <p role="status">{outcome}</p>}</form>
      : <div className="choices snug"><button className="text" onClick={() => { play.tick(); setFarAway(true) }}>{tr('On another network? Search with your Trainer Card')}</button></div>}</>
}
const REPO = 'https://github.com/filippoitaliano/taccuino-di-unima'
function Waiting({ d, infoCards }: { d: Live; infoCards: React.ReactNode }) {
  const [steps, setSteps] = useState(false), site = !!SERVICE && !(d.bridge && d.addresses.length), paired = usePaired(x => x.key)
  return <section className="section from3ds"><Title>{tr('From the 3DS')}</Title>{infoCards}
    {site && !paired ? <Find /> : d.bridge || (site && paired) ? <div className="waiting"><i aria-hidden /><div role="status"><b>{d.state === 'title' ? tr('The 3DS is online') : d.state === 'taken' ? tr('The bridge is already open elsewhere') : tr('Waiting for the 3DS')}</b><p>{d.state === 'title' ? tr('Open your game: as soon as it loads, you’ll see it here.') : d.state === 'taken' ? tr('Close the other window where the notebook is running, then restart this one.') : site ? tr('Start Pokémon White. The 3DS connects by itself, but the first time it can take a minute.') : tr('Start Pokémon White on the 3DS, on the same Wi-Fi network as this computer. It takes up to half a minute.')}</p></div></div>
      : <p className="big-text">{tr('Your real game can enter the notebook: where you are, who’s in your party, who you’re battling.')}</p>}
    {site && paired && <div className="choices snug"><button className="text" onClick={() => { play.tick(); pair(null) }}>{tr('Look for another 3DS')}</button></div>}
    <h2>{tr('Live, no wires')}</h2><p>{site ? tr('A small module runs alongside the game and tells this site about your adventure, over your home Wi-Fi. No computer needs to be on.') : tr('A small module runs alongside the game and tells this computer about your adventure, over your home Wi-Fi.')}{tr(' It’s still experimental.')}</p>
    {steps ? <ol className="instructions"><li>{tr('Make a copy of your .sav file.')}</li><li>{tr('Download the ')}<a href={REPO + '/releases'} target="_blank" rel="noreferrer">{tr('files for the SD card')}</a>{tr(' and copy them as the ')}<a href={REPO + '/blob/main/' + tr('mod3ds/README.md')} target="_blank" rel="noreferrer">{tr('guide@@3ds')}</a>{tr(' explains.')}</li><li>{tr('In the game’s settings in TWiLight choose nds-bootstrap ')}<b>{tr('Nightly')}</b>{tr(' and ')}<b>{tr('DS mode')}</b>.</li>{site ? <li>{tr('Start Pokémon White and come back here: when the 3DS connects, tap “It’s mine”.')}</li> : <><li>{tr('On the computer run ')}<b>{'npm run play'}</b>{tr(' and leave the window open.')}</li>{d.bridge ? <li>{tr('Start Pokémon White and come back here.')}</li> : <li>{tr('On that computer open ')}<b>{tr('http://localhost:5173')}</b>{tr(' and start Pokémon White. The live feed arrives there, not on this page: to bring your notebook over, use “Download everything” in Saves.')}</li>}</>}</ol> : <div className="choices"><button onClick={() => setSteps(true)}>{tr('How to set it up')}</button></div>}
    <h2>{tr('Right away, with your save file')}</h2><p>{tr('Copy from the SD card the ')}<b>{tr('.sav')}</b>{tr(' file of Pokémon White. With TWiLight it’s usually in the “saves” folder, next to the game. The notebook only reads it.')}</p>
    <div className="choices"><button className={site ? '' : 'primary'} onClick={() => { useView.getState().goTo({ section: 'saves' }); setTimeout(() => document.querySelector('.toBring')?.scrollIntoView({ block: 'center' }), 60) }}>{tr('Open a .sav file')}</button></div></section>
}
/** Strip on the map: the real team, and who is in front of you. */
export function LiveStrip() {
  const d = useLive(), revealed = useDirector(r => r.revealed), goTo = useView(v => v.goTo), alreadyThere = useView(v => v.isOpen && v.section === 'live'), p = d.journey; if (d.state !== 'game' || !p || alreadyThere) return null
  const n = revealed ? d.battle?.foe.find(x => x.hp > 0) ?? d.battle?.foe[0] : null
  return <button className={'strip plate' + (n ? ' battle' : '')} aria-label={tr('Open the live feed from the 3DS')} onClick={() => { play.tick(); goTo({ section: 'live' }) }}>
    {n ? <><span className="rival"><Portrait id={n.id} mode="liveScene" /><span><b>{species(n.id).n}</b><small>{tr('Lv. ')}{n.level}</small><Life c={n} /></span></span></> : <b className="signal">{d.place ? place(d.place).n : tr('Live')}</b>}
    <span className="six">{p.team.filter(c => !c.egg).map((c, i) => <span key={i} className={c.hp ? '' : 'ko'}><Portrait id={c.id} mode="liveScene" shiny={c.shiny} /><Life c={c} /></span>)}</span></button>
}
