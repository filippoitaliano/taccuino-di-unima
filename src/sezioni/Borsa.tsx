// La borsa della cartuccia, e tutto quello che si può consigliare sapendo che cosa c'è dentro.
import { tr } from '../i18n'
import { aCheServe } from '../lib/oggetti'
import { Oggetto } from '../ui/oggetto'
import { useMemo } from 'react'
import { FERMATE } from '../data/fermate'
import { luogo } from '../data/luoghi'
import { conMN, evoluzioni, impara, leMN, macchina, mtUtili, OGGETTI, quanti, raggiunta, rotta, strumentiUtili, tasche, type Borsa } from '../lib/borsa'
import { MOSSE, MT, specie } from '../lib/dati'
import { useM, useStato, useVista } from '../lib/stato'
import { suona } from '../lib/suoni'
import { ilMondo } from '../ui/Scena'
import { Ritratto, Tipo } from '../ui/base'
import { Palla } from '../ui/palla'
import { useLuogoVivo } from './Dal3ds'

export const Quanti = ({ n }: { n: number }) => <em className="quanti">×{n}</em>
const nomi = (l: string[]) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + tr(' or ') + l.at(-1))
/** La strada fino alla prossima fermata, a piedi o in volo, senza nominare posti ancora coperti. */
export function ComeCiArrivi() {
  const m = useStato(s => s.m), borsa = useStato(s => s.borsa), squadra = useStato(s => s.squadra), vivo = useLuogoVivo(), p = FERMATE[m + 1], da = vivo ?? FERMATE[m].luogo
  const [r, volo, meglio] = useMemo(() => { const v = leMN(borsa, squadra)[1]; if (!p) return [null, v, null]; const a = rotta(da, p.luogo, m, v.sa !== null), b = v.sa === null && v.ho ? rotta(da, p.luogo, m, true) : null; return [a, v, b?.volo ? b : null] }, [borsa, squadra, da, m, p])
  if (!p || !r) return null
  const nome = (id: string) => (luogo(id).m <= m ? luogo(id).n : tr('beyond the clouds')), tappe = r.passi, salti = meglio && tappe.length - meglio.passi.length - 1
  if (!r.volo && tappe.length < 2) return <p className="arrivato">{tr('You’re already in the right place: ')}<b>{nome(da)}</b>.</p>
  const lunga = tappe.length > 6 ? [...tappe.slice(0, 3), null, ...tappe.slice(-2)] : tappe
  return <div className="tratta"><h3>{tr('How to get there')}{vivo && <small>{tr(' from where you are now')}</small>}</h3>
    <ol>{r.volo && <li className="vola"><span>{nome(da)}</span></li>}{lunga.map((id, i) => id === null ? <li key="mezzo" className="mezzo"><span>{tr('another ')}{tappe.length - 5}{tr(' stops')}</span></li> : <li key={id} className={i === lunga.length - 1 ? 'meta' : ''}><span>{nome(id)}</span></li>)}</ol>
    {r.volo && <p>{tr('With ')}<b>{tr('Fly')}</b>{tr(' you land in ')}{nome(r.volo)}{volo.sa !== null && <>{tr(': your ride is ')}{specie(squadra[volo.sa].id).n}</>}.</p>}
    {meglio && <p>{tr('You have HM02 Fly')}{volo.puo.length ? <>{tr(' and ')}{nomi(volo.puo.map(i => specie(squadra[i].id).n))}{tr(' can learn it: you’d land in ')}{nome(meglio.volo!)}{tr(', with ')}{salti}{tr(' fewer stops.')}</> : <>{tr(', but nobody in your party can learn it. A Flying-type Pokémon would save you ')}{salti}{tr(' stops.')}</>}</p>}
    <div className="scelte strette"><button onClick={() => { suona.apri(); ilMondo()?.traccia(tappe, r.volo ? da : null) }}>{tr('Show on the map')}</button></div></div>
}
/** Che cosa della borsa serve contro questi avversari. Se non c'è niente da dire, non dice niente. */
export function DallaBorsa({ nemici, contro }: { nemici: [number, number, number[]][]; contro: string }) {
  const borsa = useStato(s => s.borsa), squadra = useStato(s => s.squadra), m = useStato(s => s.m)
  const { mt, st, ev, scorte } = useMemo(() => { const n = nemici.map(([id, liv, mosse]) => ({ id, liv, mosse, iv: 25 })), t = tasche(borsa); return { mt: mtUtili(borsa, squadra, n), st: strumentiUtili(borsa, squadra, squadra.map(x => x.tiene ?? 0)), ev: evoluzioni(borsa, squadra, m), scorte: t.cure.filter(([id]) => id <= 37) } }, [borsa, squadra, nemici, m])
  if (!borsa.length || !squadra.length) return null
  const chi = (i: number) => specie(squadra[i].id).n
  return <div className="dalla-borsa"><h2>{tr('With what’s in your bag')}</h2>
    {mt.length + st.length + ev.length > 0 ? <ul>
      {mt.map(x => <li key={x.id}><Ritratto id={squadra[x.chi].id} modo="vivo" /><div><b>{tr('Teach ')}{MOSSE[x.mossa][0]}{tr(' to ')}{chi(x.chi)}</b><span>{OGGETTI[x.id]}{tr(': it hits much harder against ')}{x.contro.slice(0, 3).map(i => specie(i).n).join(', ')}{tr('. TMs are never used up.')}</span></div><Tipo t={MOSSE[x.mossa][1]} solo /></li>)}
      {st.slice(0, 3).map(x => <li key={x.id}><Ritratto id={squadra[x.chi].id} modo="vivo" /><div><b>{tr('Give ')}{OGGETTI[x.id]}{tr(' to ')}{chi(x.chi)}</b><span>{tr('Its moves of this type do a fifth more damage.')}</span></div><Tipo t={x.tipo} solo /></li>)}
      {ev.slice(0, 3).map(x => <li key={x.chi + ':' + x.in}><Ritratto id={squadra[x.chi].id} modo="vivo" /><div><b>{chi(x.chi)} {x.come === 'livello' ? tr('is about to evolve') : tr('can evolve right now')}</b><span>{x.come === 'livello' ? (x.manca === 1 ? tr('At the next level') : tr('In {0} levels', x.manca)) : tr('With {0}, which you already have', OGGETTI[x.id!])}{x.nota ? tr(' it becomes {0}', specie(x.in).n) : tr(' a surprise is waiting')}.</span></div></li>)}</ul> : <p>{tr('No TM or item that would change things against ')}{contro}{tr(': strategy is what counts.')}</p>}
    {scorte.length > 0 ? <p className="scorte">{tr('Medicine ready: ')}{scorte.map(([id, n], i) => <span key={id}>{i > 0 && ', '}{OGGETTI[id]} <Quanti n={n} /></span>)}.</p> : <p className="scorte">{tr('You have no medicine: stop by a Poké Mart before you go in.')}</p>}</div>
}
/** La scheda «Borsa» degli Strumenti. */
export function LaBorsa() {
  const borsa = useStato(s => s.borsa), squadra = useStato(s => s.squadra), m = useM(), vai = useVista(v => v.vai), t = tasche(borsa), mn = leMN(borsa, squadra), nome = (i: number) => specie(squadra[i].id).n
  if (!borsa.length) return <><p className="grande-testo">{tr('If the notebook reads your game, here you’ll find your real bag and what you can do with it.')}</p><div className="scelte"><button className="primario" onClick={() => vai({ sez: 'diretta' })}>{tr('Connect the 3DS or open a .sav')}</button></div></>
  const Lista = ({ l, titolo }: { l: Borsa; titolo: string }) => l.length > 0 && <><h2>{titolo}</h2><ul className="tasca">{l.map(([id, n]) => <li key={id}><Oggetto id={id} /><div><b>{OGGETTI[id]}</b><small>{aCheServe(id)}</small></div><Quanti n={n} /></li>)}</ul></>
  const ho = mn.filter(x => x.ho), restano = 6 - ho.length
  return <>{t.ball.length > 0 && <><h2>{tr('Balls')}</h2><ul className="rastrelliera">{t.ball.map(([id, n]) => <li key={id}><Palla id={id} /><b>{OGGETTI[id]}</b><Quanti n={n} /></li>)}</ul></>}
    <h2>{tr('Travel moves')}</h2>{ho.length > 0 ? <ul className="viaggio-mn">{ho.map(x => { const posti = conMN(x.n, m); return <li key={x.n} className={x.sa !== null ? 'pronta' : ''}><span className="sigla">{tr('HM0')}{x.n}</span><div><b>{MOSSE[x.mossa][0]}</b><span>{x.sa !== null ? tr('{0} uses it.', nome(x.sa)) : x.puo.length ? tr('{0} can learn it.', nomi(x.puo.map(nome))) : tr('Nobody in your party can learn it.')}{x.n === 2 && x.sa !== null ? tr(' You can land in {0} cities.', FERMATE.map(f => f.luogo).filter((l, i, a) => a.indexOf(l) === i && luogo(l).k === 'citta' && raggiunta(l, m)).length) : ''}</span>{posti.map(p => <button key={p.l + p.i} className="testo" onClick={() => vai({ sez: 'luoghi', luogo: p.l })}>{luogo(p.l).n}: {p.t}</button>)}</div></li> })}</ul> : <p>{tr('No HMs, for now.')}</p>}{restano > 0 && ho.length > 0 && <p className="nota">{restano === 1 ? tr('One is missing') : tr('{0} are missing', restano)}{tr(': they come with the journey.')}</p>}
    <Lista l={t.cure} titolo={tr('Medicine and vitamins')} /><Lista l={t.bacche} titolo={tr('Berries')} />
    {t.mt.length > 0 && <><h2>{tr('TMs')}</h2><ul className="mt">{t.mt.map(([id]) => { const q = MT[macchina(id)!], chi = squadra.filter(x => impara(x.id, q)); return <li key={id}><Tipo t={MOSSE[q][1]} solo /><div><b>{MOSSE[q][0]}</b><small>{OGGETTI[id]}{MOSSE[q][3] ? tr(', power {0}', MOSSE[q][3]) : ''}</small></div><span className="chi">{chi.map(x => <span key={x.id} className={x.mosse.includes(q) ? 'sa' : ''} title={specie(x.id).n + (x.mosse.includes(q) ? tr(' knows it') : tr(' can learn it'))}><Ritratto id={x.id} /></span>)}{!chi.length && <small>{tr('nobody')}</small>}</span></li> })}</ul><p className="nota">{tr('On the right, who in your party can learn it. A solid border means they already know it.')}</p></>}
    <Lista l={t.altro} titolo={tr('Other items')} /><Lista l={t.base} titolo={tr('Key items')} />{quanti(borsa, 1) > 0 && <p className="nota">{tr('I never recommend the Master Ball: that one’s up to you.')}</p>}</>
}
