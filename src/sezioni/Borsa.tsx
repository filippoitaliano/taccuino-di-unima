// La borsa della cartuccia, e tutto quello che si può consigliare sapendo che cosa c'è dentro.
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
const nomi = (l: string[]) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' o ' + l.at(-1))
/** La strada fino alla prossima fermata, a piedi o in volo, senza nominare posti ancora coperti. */
export function ComeCiArrivi() {
  const m = useStato(s => s.m), borsa = useStato(s => s.borsa), squadra = useStato(s => s.squadra), vivo = useLuogoVivo(), p = FERMATE[m + 1], da = vivo ?? FERMATE[m].luogo
  const [r, volo, meglio] = useMemo(() => { const v = leMN(borsa, squadra)[1]; if (!p) return [null, v, null]; const a = rotta(da, p.luogo, m, v.sa !== null), b = v.sa === null && v.ho ? rotta(da, p.luogo, m, true) : null; return [a, v, b?.volo ? b : null] }, [borsa, squadra, da, m, p])
  if (!p || !r) return null
  const nome = (id: string) => (luogo(id).m <= m ? luogo(id).n : 'oltre le nuvole'), tappe = r.passi, salti = meglio && tappe.length - meglio.passi.length - 1
  if (!r.volo && tappe.length < 2) return <p className="arrivato">Sei già nel posto giusto: <b>{nome(da)}</b>.</p>
  const lunga = tappe.length > 6 ? [...tappe.slice(0, 3), null, ...tappe.slice(-2)] : tappe
  return <div className="tratta"><h3>Come ci arrivi{vivo && <small> da dove sei adesso</small>}</h3>
    <ol>{r.volo && <li className="vola"><span>{nome(da)}</span></li>}{lunga.map((id, i) => id === null ? <li key="mezzo" className="mezzo"><span>altre {tappe.length - 5} tappe</span></li> : <li key={id} className={i === lunga.length - 1 ? 'meta' : ''}><span>{nome(id)}</span></li>)}</ol>
    {r.volo && <p>Con <b>Volo</b> atterri a {nome(r.volo)}{volo.sa !== null && <>: ti porta {specie(squadra[volo.sa].id).n}</>}.</p>}
    {meglio && <p>Hai la MN02 Volo{volo.puo.length ? <> e {nomi(volo.puo.map(i => specie(squadra[i].id).n))} può impararla: atterreresti a {nome(meglio.volo!)}, con {salti} tappe in meno.</> : <>, ma nessuno in squadra può impararla. Un Pokémon Volante ti farebbe saltare {salti} tappe.</>}</p>}
    <div className="scelte strette"><button onClick={() => { suona.apri(); ilMondo()?.traccia(tappe, r.volo ? da : null) }}>Mostra sulla mappa</button></div></div>
}
/** Che cosa della borsa serve contro questi avversari. Se non c'è niente da dire, non dice niente. */
export function DallaBorsa({ nemici, contro }: { nemici: [number, number, number[]][]; contro: string }) {
  const borsa = useStato(s => s.borsa), squadra = useStato(s => s.squadra), m = useStato(s => s.m)
  const { mt, st, ev, scorte } = useMemo(() => { const n = nemici.map(([id, liv, mosse]) => ({ id, liv, mosse, iv: 25 })), t = tasche(borsa); return { mt: mtUtili(borsa, squadra, n), st: strumentiUtili(borsa, squadra, squadra.map(x => x.tiene ?? 0)), ev: evoluzioni(borsa, squadra, m), scorte: t.cure.filter(([id]) => id <= 37) } }, [borsa, squadra, nemici, m])
  if (!borsa.length || !squadra.length) return null
  const chi = (i: number) => specie(squadra[i].id).n
  return <div className="dalla-borsa"><h2>Con quello che hai in borsa</h2>
    {mt.length + st.length + ev.length > 0 ? <ul>
      {mt.map(x => <li key={x.id}><Ritratto id={squadra[x.chi].id} modo="vivo" /><div><b>Insegna {MOSSE[x.mossa][0]} a {chi(x.chi)}</b><span>{OGGETTI[x.id]}: colpisce molto meglio {x.contro.slice(0, 3).map(i => specie(i).n).join(', ')}. Le MT non si consumano.</span></div><Tipo t={MOSSE[x.mossa][1]} solo /></li>)}
      {st.slice(0, 3).map(x => <li key={x.id}><Ritratto id={squadra[x.chi].id} modo="vivo" /><div><b>Fai tenere {OGGETTI[x.id]} a {chi(x.chi)}</b><span>Le sue mosse di questo tipo fanno un quinto di danni in più.</span></div><Tipo t={x.tipo} solo /></li>)}
      {ev.slice(0, 3).map(x => <li key={x.chi + ':' + x.in}><Ritratto id={squadra[x.chi].id} modo="vivo" /><div><b>{chi(x.chi)} {x.come === 'livello' ? 'sta per evolversi' : 'può evolversi subito'}</b><span>{x.come === 'livello' ? (x.manca === 1 ? 'Al prossimo livello' : `Tra ${x.manca} livelli`) : `Con ${OGGETTI[x.id!]}, che hai già`}{x.nota ? ` diventa ${specie(x.in).n}` : ' ti aspetta una sorpresa'}.</span></div></li>)}</ul> : <p>Nessuna MT o strumento che cambi le cose contro {contro}: conta la strategia.</p>}
    {scorte.length > 0 ? <p className="scorte">Cure pronte: {scorte.map(([id, n], i) => <span key={id}>{i > 0 && ', '}{OGGETTI[id]} <Quanti n={n} /></span>)}.</p> : <p className="scorte">Non hai cure: passa da un Pokémon Market prima di entrare.</p>}</div>
}
/** La scheda «Borsa» degli Strumenti. */
export function LaBorsa() {
  const borsa = useStato(s => s.borsa), squadra = useStato(s => s.squadra), m = useM(), vai = useVista(v => v.vai), t = tasche(borsa), mn = leMN(borsa, squadra), nome = (i: number) => specie(squadra[i].id).n
  if (!borsa.length) return <><p className="grande-testo">Se il taccuino legge la tua cartuccia, qui trovi la borsa vera e quello che puoi farci.</p><div className="scelte"><button className="primario" onClick={() => vai({ sez: 'diretta' })}>Collega il 3DS o apri un .sav</button></div></>
  const Lista = ({ l, titolo }: { l: Borsa; titolo: string }) => l.length > 0 && <><h2>{titolo}</h2><ul className="tasca">{l.map(([id, n]) => <li key={id}><Oggetto id={id} /><div><b>{OGGETTI[id]}</b><small>{aCheServe(id)}</small></div><Quanti n={n} /></li>)}</ul></>
  const ho = mn.filter(x => x.ho), restano = 6 - ho.length
  return <>{t.ball.length > 0 && <><h2>Ball</h2><ul className="rastrelliera">{t.ball.map(([id, n]) => <li key={id}><Palla id={id} /><b>{OGGETTI[id]}</b><Quanti n={n} /></li>)}</ul></>}
    <h2>Mosse da viaggio</h2>{ho.length > 0 ? <ul className="viaggio-mn">{ho.map(x => { const posti = conMN(x.n, m); return <li key={x.n} className={x.sa !== null ? 'pronta' : ''}><span className="sigla">MN0{x.n}</span><div><b>{MOSSE[x.mossa][0]}</b><span>{x.sa !== null ? `La usa ${nome(x.sa)}.` : x.puo.length ? `Può impararla ${nomi(x.puo.map(nome))}.` : 'Nessuno in squadra può impararla.'}{x.n === 2 && x.sa !== null ? ` Puoi atterrare in ${FERMATE.map(f => f.luogo).filter((l, i, a) => a.indexOf(l) === i && luogo(l).k === 'citta' && raggiunta(l, m)).length} città.` : ''}</span>{posti.map(p => <button key={p.l + p.i} className="testo" onClick={() => vai({ sez: 'luoghi', luogo: p.l })}>{luogo(p.l).n}: {p.t}</button>)}</div></li> })}</ul> : <p>Nessuna MN, per ora.</p>}{restano > 0 && ho.length > 0 && <p className="nota">{restano === 1 ? 'Ne manca una' : `Ne mancano ${restano}`}: arrivano con il viaggio.</p>}
    <Lista l={t.cure} titolo="Cure e vitamine" /><Lista l={t.bacche} titolo="Bacche" />
    {t.mt.length > 0 && <><h2>MT</h2><ul className="mt">{t.mt.map(([id]) => { const q = MT[macchina(id)!], chi = squadra.filter(x => impara(x.id, q)); return <li key={id}><Tipo t={MOSSE[q][1]} solo /><div><b>{MOSSE[q][0]}</b><small>{OGGETTI[id]}{MOSSE[q][3] ? ', potenza ' + MOSSE[q][3] : ''}</small></div><span className="chi">{chi.map(x => <span key={x.id} className={x.mosse.includes(q) ? 'sa' : ''} title={specie(x.id).n + (x.mosse.includes(q) ? ' la conosce' : ' può impararla')}><Ritratto id={x.id} /></span>)}{!chi.length && <small>nessuno</small>}</span></li> })}</ul><p className="nota">A destra chi in squadra può impararla. Un bordo pieno vuol dire che la conosce già.</p></>}
    <Lista l={t.altro} titolo="Altri strumenti" /><Lista l={t.base} titolo="Strumenti importanti" />{quanti(borsa, 1) > 0 && <p className="nota">La Master Ball non te la consiglio mai: quella la decidi tu.</p>}</>
}
