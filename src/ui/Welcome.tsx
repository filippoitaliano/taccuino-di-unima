import { tr } from '../i18n'
import { ChooseHero } from './Hero'
import { ChooseLanguage } from './Language'
import { useEffect, useState } from 'react'
import { STOPS, LAST_STOP } from '../data/stops'
import { CHALLENGES } from '../data/challenges'
import { useJournal, useView } from '../lib/state'
import { music, play } from '../lib/sounds'
import { tryNetwork } from '../lib/images'
import { newId, snap, useSaves } from '../lib/saves'
import { Shoot } from '../sections/Saves'
import { beginAt } from '../sections/From3ds'
import { useLive } from '../lib/live'
import { Portrait, Type } from './base'
import { species } from '../lib/gamedata'
import { theWorld } from './Scene'

const STARTER = [['grass', 495], ['fire', 498], ['water', 501]] as const
const AFTER = STOPS.reduce<number[]>((a, f, i) => (f.badge ? [...a, i] : a), [])

/** Interview: one question at a time, only about what comes right after what you have already done. */
export function Interview({ end, from }: { end: (m: number) => void; from?: number }) {
  const [badge, setBadge] = useState<number | null>(from === undefined ? null : STOPS.slice(0, from + 1).filter(f => f.badge).length), [q, setQ] = useState(from ?? 0)
  if (badge === null) return <div className="question"><h2>{tr('How many Badges do you have?')}</h2><p>{tr('The number is enough. The questions after this are only about what you’ve just been through.')}</p>
    <div className="numbers">{[0, 1, 2, 3, 4, 5, 6, 7, 8].map(n => <button key={n} onClick={() => { play.tick(); setBadge(n); setQ(n ? AFTER[n - 1] : 0) }}>{n}</button>)}</div></div>
  const next = q + 1, limit = badge < 8 ? AFTER[badge] : LAST_STOP + 1
  if (next >= limit || next > LAST_STOP) return <Fact m={q} end={end} />
  return <div className="question" key={q}><h2>{STOPS[next].ask}</h2><p>{tr('If the name means nothing to you, answer “not yet”.')}</p>
    <div className="choices"><button className="primary" onClick={() => { play.open(); setQ(next) }}>{tr('Yes')}</button><button onClick={() => { play.tick(); end(q) }}>{tr('Not yet')}</button></div>
    <button className="text" onClick={() => setBadge(null)}>{tr('I made a mistake, start again')}</button></div>
}
function Fact({ m, end }: { m: number; end: (m: number) => void }) { useEffect(() => { end(m) }, []); return null }

export function Welcome() {
  const [step, setStep] = useState(0), [name, setName] = useState(''), s = useJournal(), [network, setNetwork] = useState<'no' | 'trial' | 'yes' | 'ko'>('no'), [m, setM] = useState(0), savedOnes = useSaves(x => x.list.length), d = useLive(), from3ds = d.state === 'game' ? d.journey : null, [real, setReal] = useState(false)
  const ready = () => {
    if (real && from3ds) { beginAt(from3ds, d.map); return }
    const id = STARTER.find(x => x[0] === s.starter)![1]
    s.set({ journey: newId(), started: true, m, wins: CHALLENGES.filter(x => x.end <= m).map(x => x.id), name: name.trim() || tr('Wayfarer'), caught: { ...s.caught, [id]: 1 }, seen: { ...s.seen, [id]: 1 } }); snap('stage')
    play.stop(); useView.getState().goTo({ section: 'travel' })
    setTimeout(() => theWorld()?.goTo(STOPS[m].place, { gap: 46, dur: 3.4 }), 60)
  }
  return (
    <div className={'beginning step' + step}>
      {step === 0 && <div className="cover"><h1>{tr('Unova@@cover')}<br />{tr('Notebook@@cover')}</h1><p>{tr('The travel companion for anyone playing Pokémon White. It grows with you, and never tells you anything before its time.')}</p>
        {from3ds && <button className="primary big since-real" onClick={() => { play.open(); setReal(true); setStep(4) }}>{tr('Resume the game of ')}{from3ds.name}{tr(' from the 3DS')}</button>}
        <div className="choices"><button className={from3ds ? 'big' : 'primary big'} onClick={() => { music(true); s.set({ audio: true }); theWorld()?.thunder('nuvema-town'); setStep(1) }}>{tr('Begin with music')}</button><button className="big" onClick={() => { theWorld()?.thunder('nuvema-town'); setStep(1) }}>{tr('Begin in silence')}</button></div><button className="text shoot" onClick={() => { play.tick(); setStep(9) }}>{savedOnes ? tr('Resume a save') : tr('I already have a save')}</button><ChooseLanguage /><p className="disclaimer">{tr('Unofficial fan project, not affiliated with Nintendo, Creatures, GAME FREAK or The Pokémon Company.')}</p></div>}
      {step > 0 && <div className="sheet">
        {step === 1 && <form className="question" onSubmit={e => { e.preventDefault(); play.open(); setStep(2) }}><h2>{tr('Who’s setting out?')}</h2><ChooseHero v={s.hero} f={e => { play.tick(); s.set({ hero: e }) }} /><p>{tr('This will be your character on the map. The name goes on the cover and stays on this device.')}</p><input id="name" value={name} maxLength={14} autoFocus autoComplete="off" aria-label={tr('Your name')} placeholder={tr('Your name')} onChange={e => setName(e.target.value)} /><div className="choices"><button className="primary">{tr('Next@@step')}</button></div></form>}
        {step === 2 && <div className="question"><h2>{tr('Who is your first partner, ')}{name.trim() || tr('wayfarer')}?</h2><div className="starter">{STARTER.map(([k, id]) => <button key={k} className={s.starter === k ? 'yes' : ''} aria-pressed={s.starter === k} onClick={() => { play.tick(); s.set({ starter: k }) }}><Portrait id={id} mode="tavola" /><b>{species(id).n}</b><Type t={species(id).t[0]} /></button>)}</div><div className="choices"><button className="primary" onClick={() => { play.open(); setStep(3) }}>{tr('Let’s go')}</button></div></div>}
        {step === 9 && <Shoot back={() => setStep(0)} />}
        {step === 3 && <Interview end={x => { setM(x); setStep(4) }} />}
        {step === 4 && <div className="question"><h2>{tr('Do you want to see the sprites?')}</h2><p>{tr('On its own the notebook uses specially drawn seals, a different one for every species. If you like, your browser can load the game’s sprites live from the public PokeAPI archive. The app holds no copies.')}</p>
          {network === 'ko' && <p role="alert">{tr('The archive can’t be reached from here. For now I’ll use the seals, you can try again from the options.')}</p>}
          <div className="choices"><button className="primary" disabled={network === 'trial'} onClick={async () => { if (network === 'ko') { ready(); return } setNetwork('trial'); if (await tryNetwork()) { s.set({ images: true }); setNetwork('yes'); ready() } else setNetwork('ko') }}>{network === 'trial' ? tr('Trying to load them…') : network === 'ko' ? tr('All right, let’s go') : tr('Yes, load them')}</button>{network !== 'ko' && <button onClick={() => { s.set({ images: false }); ready() }}>{tr('No, the seals are fine')}</button>}</div></div>}
      </div>}
    </div>
  )
}
