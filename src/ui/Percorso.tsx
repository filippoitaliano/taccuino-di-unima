// Il cammino in una palestra: la sala con il suo enigma, chi la difende, chi la comanda.
import type { Sfida } from '../data/sfide'
import { cammino, chiaveP, faseDi, usePalestre } from '../lib/palestra'
import { useStato } from '../lib/stato'
import { TINTE } from './tinte'

export const vintaQui = (sf: Sfida | null, m: number, vinte: string[]) => !!sf && (m >= sf.fine || vinte.includes(sf.id))
export function Percorso({ loc, sf, noto }: { loc: string; sf: Sfida | null; noto: boolean }) {
  const partita = useStato(s => s.partita), vinta = useStato(s => vintaQui(sf, s.m, s.vinte)), c = usePalestre(p => cammino(p.di, chiaveP(partita, loc))), f = faseDi(c, vinta), n = { sala: 0, allenatori: 1, capo: 2, vinta: 3 }[f]
  const passi = [{ t: 'La sala', d: n === 0 ? 'Cerca la strada: c’è un enigma.' : 'Ci sei dentro.' }, { t: 'Gli allenatori', d: c.vinti ? `${c.vinti === 1 ? 'Uno battuto' : c.vinti + ' battuti'} finora` : vinta ? 'Superati' : 'Nessuna sfida, per ora' }, { t: noto && sf ? sf.nome : 'Chi comanda qui', d: vinta ? sf!.premio!.split(' e ')[0] : c.battuto ? 'Ce l’hai fatta! Arriva la medaglia.' : c.capo ? 'Ti aspetta per la rivincita.' : 'In fondo alla sala' }]
  return <ol className="passi-sala" aria-label="A che punto sei in palestra" style={{ '--c': sf && noto ? TINTE[sf.tipo] : '#f2c14e' } as React.CSSProperties}>{passi.map((p, i) => <li key={i} className={i < n ? 'fatto' : i === n ? 'adesso' : ''} aria-current={i === n ? 'step' : undefined}><b>{p.t}</b><span>{p.d}</span>{i === 1 && c.vinti > 0 && <i aria-hidden>{Array.from({ length: Math.min(8, c.vinti) }, (_, k) => <u key={k} />)}</i>}</li>)}</ol>
}
