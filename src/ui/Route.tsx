// The path through a gym: the hall with its puzzle, who defends it, who runs it.
import { tr } from '../i18n'
import { atStake, type Challenge } from '../data/challenges'
import { progressOf, gymKey, phaseOf, useGyms } from '../lib/gym'
import { useJournal } from '../lib/state'
import { TINTS } from './tints'

export const wonHere = (sf: Challenge | null, m: number, wins: string[]) => !!sf && (m >= sf.end || wins.includes(sf.id))
export function Route({ loc, sf, isKnown }: { loc: string; sf: Challenge | null; isKnown: boolean }) {
  const journey = useJournal(s => s.journey), won = useJournal(s => wonHere(sf, s.m, s.wins)), c = useGyms(p => progressOf(p.byGym, gymKey(journey, loc))), f = phaseOf(c, won), n = { hall: 0, trainers: 1, leader: 2, won: 3 }[f]
  const steps = [{ t: tr('The hall'), d: n === 0 ? tr('Find the way: there’s a puzzle.') : tr('You’re inside it.') }, { t: tr('The Trainers'), d: c.winsCount ? c.winsCount === 1 ? tr('One beaten so far') : tr('{0} beaten so far', c.winsCount) : won ? tr('Behind you') : tr('No challenges, for now') }, { t: isKnown && sf ? sf.name : tr('Who’s in charge here'), d: won ? atStake(sf!) : c.beaten ? tr('You did it! The Badge is on its way.') : c.leader ? tr('Waiting for a rematch.') : tr('At the far end of the hall') }]
  return <ol className="steps-hall" aria-label={tr('How far along you are in the Gym')} style={{ '--c': sf && isKnown ? TINTS[sf.type] : '#f2c14e' } as React.CSSProperties}>{steps.map((p, i) => <li key={i} className={i < n ? 'isDone' : i === n ? 'nowInGame' : ''} aria-current={i === n ? 'step' : undefined}><b>{p.t}</b><span>{p.d}</span>{i === 1 && c.winsCount > 0 && <i aria-hidden>{Array.from({ length: Math.min(8, c.winsCount) }, (_, k) => <u key={k} />)}</i>}</li>)}</ol>
}
