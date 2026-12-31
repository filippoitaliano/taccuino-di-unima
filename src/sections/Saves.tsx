import { date, time, tr } from '../i18n'
import { useEffect, useRef, useState } from 'react'
import { STOPS, badgesAt } from '../data/stops'
import { welcome, load, hiddenPart, pack, fileName, putBack, rename, snap, unpack, emptyOut, titleOf, remove, useSaves, type Shot } from '../lib/saves'
import { toCode, currentData, useJournal, useView } from '../lib/state'
import { putMineBack, allMine } from '../lib/images'
import { play } from '../lib/sounds'
import { fromSav } from './From3ds'
import { Window } from '../ui/Sky'
import { theWorld } from '../ui/Scene'
import { Portrait, Stamp, MEDAL_KIND, Title } from '../ui/base'

const notify = (text: string, name?: string, act?: () => void) => useView.getState().goTo({ notice: { text, ...(name && act ? { action: { name, act } } : {}) } })
/** “Today, 21:40”, “yesterday, 9:05”, “December 24, 18:30”. */
export function when(t: number, now = new Date()) {
  const d = new Date(t), day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), g = Math.round((day(now) - day(d)) / 864e5), h = time(d)
  return (g === 0 ? tr('today') : g === 1 ? tr('yesterday') : date(d, { day: 'numeric', month: 'long', ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) })) + ', ' + h
}
const FULL = tr('I can’t save: the browser has no room. Download a file, then delete a few saves.')
export function saveNow(name = '') {
  const s = snap('hand', name); if (!s) { play.no(); notify(FULL); return null }
  play.caughtIt(); void navigator.storage?.persist?.().catch(() => {}); notify(tr('Saved: {0}', titleOf(s))); return s
}
function restart(s: Shot) {
  const back = load(s), house = () => { useView.getState().goTo({ section: 'travel', place: null, pkmn: null, challenge: null, cinema: null, liveScene: null }); setTimeout(() => theWorld()?.goTo(STOPS[useJournal.getState().m].place, { gap: 46, dur: 2.6 }), 80) }
  play.stop(); house(); notify(tr('Loaded: {0}', titleOf(s)), tr('Undo'), () => { back(); play.tick(); house(); notify(tr('Everything as before.')) })
}
function download(text: string, name: string) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); notify(tr('File ready: you’ll find it in your downloads.')) }

function Postcard({ s, up, open }: { s: Shot; up: boolean; open: () => void }) {
  const m = useJournal(x => x.m), started = useJournal(x => x.started), mine = useJournal(x => x.journey), hiddenAhead = hiddenPart(s, m, started), f = STOPS[s.data.m], badge = badgesAt(s.data.m), caught = Object.keys(s.data.caught).length, [name, setName] = useState<string | null>(null)
  return <li className={'postcard' + (up ? ' up' : '')}><button className="frontSide" aria-expanded={up} onClick={() => { play.tick(); open() }}>
    <span className="scenery"><Window {...s.sky} /></span>
    <span className="rowsOf"><b>{hiddenAhead ? tr('A stop further ahead than yours') : titleOf(s)}</b><small>{!hiddenAhead && s.name ? f.name + ', ' : ''}{when(s.when)}</small>{!hiddenAhead && s.data.team.length > 0 && <span className="row">{s.data.team.map((x, i) => <Portrait key={i} id={x.id} />)}</span>}</span>
    {!hiddenAhead && f.badge && <span className="postmark"><Stamp name={f.badge} type={MEDAL_KIND[f.badge]} /></span>}</button>
    {up && <div className="backSide"><p>{hiddenAhead ? tr('It comes from a file and goes beyond where you are: if you load it, places you haven’t seen yet are revealed.') : <>{badge === 1 ? tr('One Badge') : badge ? tr('{0} Badges', badge) : tr('No Badges yet')}, {caught === 1 ? tr('one Pokémon caught') : caught + tr(' Pokémon caught')}{s.data.found.length > 0 && `, ${s.data.found.length} ${s.data.found.length === 1 ? tr('page found') : tr('pages found')}`}.{started && s.data.journey !== mine && tr(' {0}’s notebook, another game.', s.data.name)}</>}</p>
      {name !== null ? <form className="christening" onSubmit={e => { e.preventDefault(); rename(s.id, name); setName(null) }}><input aria-label={tr('Name of the save')} value={name} maxLength={40} autoFocus placeholder={f.name} onChange={e => setName(e.target.value)} /><button className="primary">{tr('Done')}</button></form> :
      <div className="choices snug"><button className="primary" onClick={() => restart(s)}>{tr('Load')}</button><button onClick={() => download(pack([s]), hiddenAhead ? 'taccuino-unima.json' : fileName([s]))}>{tr('Download file')}</button>{!hiddenAhead && <button onClick={() => setName(s.name)}>{tr('Rename')}</button>}<button onClick={() => { remove(s.id); play.tick(); notify(tr('Save deleted.'), tr('Undo'), () => { putBack(s) }) }}>{tr('Delete')}</button></div>}</div>}
  </li>
}
function Catalogue({ l, line, amount = 6 }: { l: Shot[]; line?: boolean; amount?: number }) {
  const [up, setUp] = useState<string | null>(null), [everyone, setEveryone] = useState(false), v = everyone ? l : l.slice(0, amount)
  return <><ul className={'postcards' + (line ? ' in-line' : '')}>{v.map(s => <Postcard key={s.id} s={s} up={up === s.id} open={() => setUp(up === s.id ? null : s.id)} />)}</ul>{l.length > amount && <button className="text" onClick={() => setEveryone(!everyone)}>{everyone ? tr('Show only the latest') : tr('Show all {0}', l.length)}</button>}</>
}
/** Opening a file or pasting a code: it ends up in the list, not on top of the current game. */
function Door({ after }: { after?: (s: Shot) => void }) {
  const file = useRef<HTMLInputElement>(null), [codeText, setCodeText] = useState(''), [msg, setMsg] = useState<{ t: string; s?: Shot; bad?: boolean } | null>(null), [above, setAbove] = useState(false), outcome = useRef<HTMLDivElement>(null)
  useEffect(() => { if (msg) outcome.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }, [msg])
  const read = async (text: string) => {
    try {
      const st = useJournal.getState(), { shots, images } = unpack(text), r = welcome(shots); if (!r.ok) throw Error(FULL)
      const im = await putMineBack(images), first = r.arrivals[0] ?? useSaves.getState().list.find(x => x.id === shots[0].id); setCodeText(''); play.open()
      setMsg({ t: (r.arrivals.length ? (r.arrivals.length === 1 ? tr('Added one save.') : tr('Added {0} saves.', r.arrivals.length)) : tr('These saves were already here.')) + (r.arrivals.length && r.already ? tr(' The other {0} were already here.', r.already) : '') + (im ? ` ${im === 1 ? tr('Restored one of your images') : tr('Restored {0} of your images', im)}.` : '') + (first && hiddenPart(first, st.m, st.started) ? tr(' The most recent goes beyond where you are: if you load it, you’ll discover new places.') : ''), s: first })
    } catch (e) { play.no(); setMsg({ t: (e as Error).message, bad: true }) }
  }
  const take = async (f?: File | null) => { if (!f) return; if (f.size > 60e6) { setMsg({ t: tr('This file is too large to be a notebook save.'), bad: true }); return }
    if (/\.(sav|dsv|sa[0-9])$/i.test(f.name)) { try { const st = useJournal.getState(), s = await fromSav(f); play.open(); setMsg({ t: tr('Read the Pokémon White game: {0} Pokémon in the party, {1} in the Pokédex.', s.data.team.length, Object.keys(s.data.caught).length) + (hiddenPart(s, st.m, st.started) ? tr(' It goes beyond where you are in the notebook: if you load it, you’ll discover new places.') : ''), s }) } catch (e) { play.no(); setMsg({ t: (e as Error).message, bad: true }) } return }
    await read(await f.text()) }
  return <div className={'door' + (above ? ' above' : '')} onDragOver={e => { e.preventDefault(); setAbove(true) }} onDragLeave={() => setAbove(false)} onDrop={e => { e.preventDefault(); setAbove(false); void take(e.dataTransfer.files[0]) }}>
    <input ref={file} id="f-save" type="file" accept=".json,.sav,.dsv,application/json,text/plain" hidden onChange={e => { void take(e.target.files?.[0]); e.target.value = '' }} /><div className="choices"><button className={after ? 'primary' : ''} onClick={() => file.current?.click()}>{tr('Open a file')}</button></div>
    <details><summary>{tr('I have a code')}</summary><textarea id="o-cod" aria-label={tr('Save code')} rows={3} placeholder={tr('Paste the code here')} value={codeText} onChange={e => setCodeText(e.target.value)} /><div className="choices"><button disabled={!codeText.trim()} onClick={() => void read(codeText)}>{tr('Read the code')}</button></div></details>
    {msg && <div ref={outcome} className={'outcome' + (msg.bad ? ' bad' : '')} role={msg.bad ? 'alert' : 'status'}><p>{msg.t}</p>{msg.s && <button className="primary" onClick={() => { setMsg(null); (after ?? restart)(msg.s!) }}>{tr('Load it now')}</button>}</div>}</div>
}
/** From the cover: picking up a game on a notebook still empty. */
export function Shoot({ back }: { back: () => void }) {
  const l = useSaves(x => x.list)
  return <div className="question"><h2>{tr('Resume the journey')}</h2>{l.length ? <Catalogue l={l} amount={4} /> : <p>{tr('There are no saves on this device. If you’ve downloaded one, open it here.')}</p>}<Door after={restart} /><button className="text back" onClick={back}>{tr('Cover')}</button></div>
}
export function Saves() {
  const l = useSaves(x => x.list), mine = useJournal(s => s.journey), m = useJournal(s => s.m), [name, setName] = useState(''), [codeText, setCodeText] = useState(''), [gone, setGone] = useState(false), [waiting, setWaiting] = useState(false)
  const hand = l.filter(s => s.kind === 'hand'), stages = l.filter(s => s.kind === 'stage' && s.data.journey === mine), others = l.filter(s => s.kind === 'stage' && s.data.journey !== mine), before = l.filter(s => s.kind === 'before')
  return <section className="section"><Title>{tr('Saves')}</Title>
    <form className="saveIt-now" onSubmit={e => { e.preventDefault(); if (saveNow(name)) setName('') }}><input id="n-save" aria-label={tr('Name of the save')} value={name} maxLength={40} autoComplete="off" placeholder={tr('A name, if you like ({0})', STOPS[m].name)} onChange={e => setName(e.target.value)} /><button className="primary big">{tr('Save now')}</button></form>
    <p className="note">{tr('The current game is always kept by itself anyway. A save is a point to go back to. It covers the notebook: you save the DS game inside the game itself.')}</p>
    {hand.length > 0 && <><h2>{tr('Made by you')}</h2><Catalogue l={hand} /></>}
    <h2>{tr('Automatic')}</h2>{stages.length ? <Catalogue l={stages} line /> : <p>{tr('Every time you reach a stop or win a Badge, the notebook saves by itself.')}</p>}
    {others.length > 0 && <><h2>{tr('Other games')}</h2><Catalogue l={others} amount={3} /></>}
    {before.length > 0 && <><h2>{tr('Safety copies')}</h2><p>{tr('Made a moment before loading, correcting the stop or starting over.')}</p><Catalogue l={before} amount={3} /></>}
    <h2>{tr('On another device')}</h2><p>{tr('Saves live in this browser. To take them elsewhere, or keep a copy, download a file and open it over there. The full file also includes the images you added. Here you can also open Pokémon White’s ')}<b>{tr('.sav')}</b>{tr(' file.')}</p>
    <div className="choices"><button className="primary" disabled={waiting} onClick={async () => { setWaiting(true); const everyone = l.length ? l : [snap('hand')].filter(x => x !== null); if (everyone.length) download(pack(everyone, await allMine()), fileName([])); else notify(FULL); setWaiting(false) }}>{tr('Download everything')}</button><button onClick={async () => { const c = toCode(currentData()); try { await navigator.clipboard.writeText(c); setCodeText(''); notify(tr('Code copied.')) } catch { setCodeText(c) } }}>{tr('Copy as code')}</button></div>
    {codeText && <><p>{tr('I can’t copy it by myself: select it here.')}</p><textarea aria-label={tr('Your code')} rows={3} readOnly value={codeText} onFocus={e => e.target.select()} /></>}
    <Door />
    {l.length > 0 && (gone ? <div className="confirm"><p>{tr('I’ll delete all ')}{l.length}{tr(' saves from this browser. The current game stays. This can’t be undone.')}</p><div className="choices"><button className="danger" onClick={() => { emptyOut(); setGone(false); notify(tr('Saves deleted.')) }}>{tr('Delete all')}</button><button onClick={() => setGone(false)}>{tr('Keep them')}</button></div></div> : <button className="text" onClick={() => setGone(true)}>{tr('Delete all saves')}</button>)}</section>
}
