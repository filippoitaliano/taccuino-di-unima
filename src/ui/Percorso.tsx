// Il cammino in una palestra: la sala con il suo enigma, chi la difende, chi la comanda.
import { tr } from '../i18n'
import { inPalio, type Sfida } from '../data/sfide'
import { cammino, chiaveP, faseDi, usePalestre } from '../lib/palestra'
import { useStato } from '../lib/stato'
import { TINTE } from './tinte'

export const vintaQui = (sf: Sfida | null, m: number, vinte: string[]) => !!sf && (m >= sf.fine || vinte.includes(sf.id))
export function Percorso({ loc, sf, noto }: { loc: string; sf: Sfida | null; noto: boolean }) {
  const partita = useStato(s => s.partita), vinta = useStato(s => vintaQui(sf, s.m, s.vinte)), c = usePalestre(p => cammino(p.di, chiaveP(partita, loc))), f = faseDi(c, vinta), n = { sala: 0, allenatori: 1, capo: 2, vinta: 3 }[f]
  const passi = [{ t: tr('The hall'), d: n === 0 ? tr('Find the way: there’s a puzzle.') : tr('You’re inside it.') }, { t: tr('The Trainers'), d: c.vinti ? c.vinti === 1 ? tr('One beaten so far') : tr('{0} beaten so far', c.vinti) : vinta ? tr('Behind you') : tr('No challenges, for now') }, { t: noto && sf ? sf.nome : tr('Who’s in charge here'), d: vinta ? inPalio(sf!) : c.battuto ? tr('You did it! The Badge is on its way.') : c.capo ? tr('Waiting for a rematch.') : tr('At the far end of the hall') }]
  return <ol className="passi-sala" aria-label={tr('How far along you are in the Gym')} style={{ '--c': sf && noto ? TINTE[sf.tipo] : '#f2c14e' } as React.CSSProperties}>{passi.map((p, i) => <li key={i} className={i < n ? 'fatto' : i === n ? 'adesso' : ''} aria-current={i === n ? 'step' : undefined}><b>{p.t}</b><span>{p.d}</span>{i === 1 && c.vinti > 0 && <i aria-hidden>{Array.from({ length: Math.min(8, c.vinti) }, (_, k) => <u key={k} />)}</i>}</li>)}</ol>
}
