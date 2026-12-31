// Quello che la cartuccia racconta quando la si ascolta con calma: compagni, Box, medaglie, diario.
import { date, money, num, time, tr } from '../i18n'
import { useMemo, useState, type CSSProperties } from 'react'
import { chiPortare, doppioni, giudizio, tutti, unaVolta, useCartuccia, type Cartuccia, type Mio } from '../lib/cartuccia'
import { minuti, racconta, tappe, useDiario, type Diario } from '../lib/diario'
import { MOSSE, specie, visibile } from '../lib/dati'
import { TIPO_MEDAGLIA_NOMI } from '../lib/nomi'
import { luogo } from '../data/luoghi'
import { useM, useVista } from '../lib/stato'
import { suona } from '../lib/suoni'
import { Barra, Ritratto, TINTE, TIPO_MEDAGLIA } from '../ui/base'

const apriCarta = (x: Mio) => { suona.apri(); useVista.getState().vai({ carta: { c: x.c, dove: x.dove } }) }
const Slot = ({ x }: { x: Mio }) => <button className={'nicchia' + (x.c.cromatico ? ' luccica' : '')} onClick={() => apriCarta(x)} aria-label={tr('{0}, level {1}. Open the card', x.c.nome || specie(x.c.id).n, x.c.liv)}><Ritratto id={x.c.id} modo="vivo" cromatico={x.c.cromatico} /><small>{x.c.liv}</small></button>
const FILTRI = [['tutti', tr('All')], ['cromatici', tr('Shiny Pokémon')], ['talenti', tr('Most talented')], ['doppi', tr('Duplicates')]] as const
export function Compagni({ k }: { k: Cartuccia }) {
  const [b, setB] = useState(k.box?.attuale ?? 0), [filtro, setF] = useState<(typeof FILTRI)[number][0]>('tutti'), m = useM(), box = k.box, dop = useMemo(() => doppioni(k), [k]), dupl = new Set(dop.map(x => x[0]))
  const v = tutti(k), scelti = filtro === 'cromatici' ? v.filter(x => x.c.cromatico) : filtro === 'talenti' ? [...v].sort((p, q) => giudizio(q.c.iv).t - giudizio(p.c.iv).t).slice(0, 12) : filtro === 'doppi' ? v.filter(x => dupl.has(x.c.id)).sort((p, q) => p.c.id - q.c.id || giudizio(q.c.iv).t - giudizio(p.c.iv).t) : []
  return <><p className="voce">{tr('Tap a partner to see its card: talent, nature, the day you met.')}</p>
    <h2>{tr('In your party')}</h2><div className="scaffale sei-posti">{k.squadra.filter(c => !c.uovo).map(c => <Slot key={c.pid} x={{ c, dove: null }} />)}</div>
    {k.pensione && k.pensione.ospiti.length > 0 && <div className="pensione"><h2>{tr('At the Day Care')}</h2><div className="ospiti">{k.pensione.ospiti.map((o, i) => <button key={i} onClick={() => apriCarta({ c: o.c, dove: null })}><Ritratto id={o.c.id} modo="vivo" /><span><b>{o.c.nome || specie(o.c.id).n}</b><small>{o.liv > o.c.liv ? tr('from level {0} to {1}', o.c.liv, o.liv) : tr('level {0}', o.liv)}</small></span></button>)}{k.pensione.uovo && <span className="uovo-pronto"><i aria-hidden /><b>{tr('There’s an egg!')}</b><small>{tr('Stop by Route 3 to pick it up.')}</small></span>}</div></div>}
    {box && <><h2>{tr('In the PC ')}<small className="tenue">{box.dentro.length}{tr(' Pokémon')}</small></h2><div className="schede" role="group" aria-label={tr('Filter@@verb')}>{FILTRI.map(([f, n]) => <button key={f} aria-pressed={filtro === f} className={filtro === f ? 'si' : ''} onClick={() => { suona.tic(); setF(f) }}>{n}</button>)}</div>
      {filtro === 'tutti' ? <div className="pc" style={{ '--sfondo': TINTE[(box.sfondi[b] ?? 0) % TINTE.length] } as CSSProperties}><header><button aria-label={tr('Previous Box')} onClick={() => { suona.tic(); setB((b + box.aperti - 1) % box.aperti) }}>‹</button><b>{box.nomi[b]}</b><button aria-label={tr('Next Box')} onClick={() => { suona.tic(); setB((b + 1) % box.aperti) }}>›</button></header><div className="scaffale" key={b}>{Array.from({ length: 30 }, (_, i) => { const c = box.dentro.find(x => x.box === b && x.posto === i); return c && !c.uovo ? <Slot key={i} x={{ c, dove: box.nomi[b] }} /> : <span key={i} className={'nicchia vuota' + (c ? ' con-uovo' : '')} aria-hidden /> })}</div></div>
        : scelti.length ? <div className="scaffale">{scelti.map((x, i) => <Slot key={i} x={x} />)}</div> : <p>{filtro === 'cromatici' ? tr('No shiny, for now. One turns up in roughly every eight thousand encounters: the diary keeps count of yours.') : tr('No duplicates.')}</p>}</>}
    {!box && <p className="nota">{tr('The Boxes take their time: from the 3DS they need a few seconds, from a .sav file they’re here at once.')}</p>}
    <h2>{tr('Only once')}</h2><ul className="una-volta">{unaVolta(k).filter(u => u.m <= m && (!u.id || visibile(u.id, m))).map(u => <li key={u.nome} className={u.si ? 'si' : ''}>{u.id ? <Ritratto id={u.id} /> : <i aria-hidden />}<div><b>{u.nome}</b><small>{luogo(u.loc).n}</small></div><span>{u.si ? tr('Done') : tr('Waiting for you')}</span></li>)}</ul></>
}

export function Medagliere({ k }: { k: Cartuccia }) {
  const [ap, setAp] = useState<number | null>(null), hai = TIPO_MEDAGLIA_NOMI.map((_, i) => !!((k.medaglie >> i) & 1)), n = hai.filter(Boolean).length
  const lucida = (e: React.PointerEvent<HTMLDivElement>) => { const b = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--lx', ((e.clientX - b.left) / b.width).toFixed(3)); e.currentTarget.style.setProperty('--ly', ((e.clientY - b.top) / b.height).toFixed(3)) }
  return <><p className="voce">{n === 0 ? tr('The case is still empty. It’s waiting for the first one.') : tr('Your game remembers who was with you at every victory. Tap a Badge to see that team again.')}</p>
    <div className="astuccio" onPointerMove={lucida}>{TIPO_MEDAGLIA_NOMI.map((nome, i) => hai[i] ? <button key={nome} className={'medaglia' + (ap === i ? ' su' : '')} aria-pressed={ap === i} onClick={() => { suona.tic(); setAp(ap === i ? null : i) }} style={{ '--m': TINTE[TIPO_MEDAGLIA[nome]] } as CSSProperties}><Smalto i={i} /><b>{nome}</b></button> : <span key={nome} className="medaglia manca"><i aria-hidden /><b>?</b></span>)}</div>
    {ap !== null && <div className="vittoria" key={ap} aria-live="polite"><h2>{tr('Badge: ')}{TIPO_MEDAGLIA_NOMI[ap]}</h2>{k.album[ap]?.length ? <><p>{tr('With you, that day:')}</p><div className="podio">{k.album[ap].map((id, j) => <span key={j} style={{ '--i': j } as CSSProperties}><Ritratto id={id} modo="vivo" /><b>{specie(id).n}</b></span>)}</div></> : <p>{tr('Your game doesn’t remember the team for this victory.')}</p>}</div>}</>
}
/** Otto forme smaltate, disegnate dal taccuino: richiamano il tipo della palestra, non le medaglie ufficiali. */
const FORME = ['M40 8L68 30 58 66H22L12 30z', 'M12 20h56v40H12z', 'M40 8C66 8 70 40 40 72 10 40 14 8 40 8z', 'M46 6L16 46h18l-6 28 36-42H44z', 'M8 58L40 12l32 46-14 12H22z', 'M8 44C30 40 50 28 72 8 70 40 54 62 28 72z', 'M40 6l10 20 22 2-16 16 6 26-22-12-22 12 6-26L8 28l22-2z', 'M40 6c22 12 30 28 22 48L40 74 18 54C10 34 18 18 40 6z']
function Smalto({ i }: { i: number }) { return <svg viewBox="0 0 80 80" aria-hidden><defs><linearGradient id={'sm' + i} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".75" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".28" /></linearGradient></defs><path d={FORME[i]} fill="var(--m)" stroke="#f3e3b0" strokeWidth="4" strokeLinejoin="round" /><path d={FORME[i]} fill={`url(#sm${i})`} /><path d={FORME[i]} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="1.2" strokeLinejoin="round" transform="translate(8 8) scale(.8)" /></svg> }

const ore = (m: number) => (m >= 60 ? tr('{0} h {1} min', Math.floor(m / 60), m % 60) : tr('{0} min', m))
export function Pagine({ k }: { k: Cartuccia | null }) {
  const d = useDiario(s => s.d), m = useM(), [quanti, setQ] = useState(40)
  if (!d || (!d.fatti.length && !Object.keys(d.conta).length)) return <><p className="voce">{tr('The diary writes itself while you play with the 3DS connected: arrivals, catches, evolutions, Badges, and defeats too.')}</p>{k?.inizio && <p>{tr('Your adventure began on ')}{dataLunga(new Date(k.inizio + 'Z'), 'UTC')}.</p>}<p className="nota">{tr('With only the .sav file these pages stay blank: they need the moments, not just the final photograph.')}</p></>
  const s = d.sessioni.at(-1)!, giorni = new Map<string, typeof d.fatti>(); for (const f of [...d.fatti].reverse().slice(0, quanti)) { const g = dataLunga(new Date(f.t)); giorni.set(g, [...(giorni.get(g) ?? []), f]) }
  const conta = Object.entries(d.conta).map(([id, n]) => ({ id: +id, n })).sort((a, b) => b.n - a.n), tot = conta.reduce((a, x) => a + x.n, 0), guad = s.soldi1 - s.soldi0
  return <><div className="scelte"><button className="primario grande" disabled={tappe(d).length < 2} onClick={() => { suona.apri(); useVista.getState().vai({ cinema: { tipo: 'diario' } }) }}>{tr('Relive the journey')}</button></div>{tappe(d).length < 2 && <p className="nota">{tr('It lights up when the diary has at least two stops.')}</p>}
    <h2>{tr('The last session')}</h2><dl className="cifre"><div><dd>{ore(minuti(s))}</dd><dt>{tr('of play')}</dt></div><div><dd>{s.lotte}</dd><dt>{s.lotte === 1 ? tr('battle') : tr('battles')}</dt></div><div><dd>{s.livelli}</dd><dt>{s.livelli === 1 ? tr('level gained') : tr('levels gained')}</dt></div><div><dd>{guad > 0 ? '+' : ''}{money(guad)}</dd><dt>{tr('in your wallet')}</dt></div></dl>
    {conta.length > 0 && <Caccia conta={conta} tot={tot} m={m} />}
    <h2>{tr('The pages')}</h2>{[...giorni].map(([g, l]) => <section key={g} className="giorno"><h3>{g}</h3><ol>{l.map((f, i) => <li key={i} className={f.k}><time>{time(new Date(f.t))}</time>{f.id && f.k !== 'luogo' ? <Ritratto id={f.id} /> : <i aria-hidden />}<p>{racconta(f)}</p></li>)}</ol></section>)}{d.fatti.length > quanti && <button onClick={() => setQ(quanti + 60)}>{tr('Leaf further back')}</button>}
    {k?.inizio && <p className="nota">{tr('The adventure of ')}{k.nome}{tr(' began on ')}{dataLunga(new Date(k.inizio + 'Z'), 'UTC')}.</p>}</>
}
const dataLunga = (d: Date, z?: string) => date(d, { day: 'numeric', month: 'long', year: 'numeric', timeZone: z })
/** Il contatore di chi cerca un cromatico: incontri e probabilità accumulata. */
function Caccia({ conta, tot, m }: { conta: { id: number; n: number }[]; tot: number; m: number }) {
  const p = 1 - Math.pow(8191 / 8192, tot), v = conta.filter(x => visibile(x.id, m)).slice(0, 5), top = v[0]?.n ?? 1
  return <><h2>{tr('Encounters in the grass')}</h2><p>{tot === 1 ? tr('One encounter') : tr('{0} encounters', num(tot))}{tr(' since the notebook has been watching. The chance of having already seen a shiny go by is ')}<b>{num(p * 100, { maximumFractionDigits: p < 0.1 ? 2 : 0 })}%</b>.</p><ul className="conteggio">{v.map(x => <li key={x.id}><Ritratto id={x.id} /><b>{specie(x.id).n}</b><Barra v={x.n} max={top} c="var(--azione)" /><span>{x.n}</span></li>)}</ul></>
}

/** Dentro una sfida: chi conviene portare tra tutti i Pokémon che hai davvero, Box compresi. */
export function ChiPortare({ nemici, contro }: { nemici: [number, number, number[]][]; contro: string }) {
  const k = useCartuccia(s => s.c), v = useMemo(() => (k ? chiPortare(k, nemici.map(([id, liv, mosse]) => ({ id, liv, mosse })), 6) : []), [k, nemici]); if (!k || !k.box?.dentro.length || !v.length) return null
  const fuori = v.filter(x => x.x.dove)
  return <><h2>{tr('Who to bring, among yours')}</h2><p>{tr('I compared the ')}{tutti(k).length}{tr(' Pokémon you have, Boxes included, using their real stats.')}{fuori.length > 0 && tr(' {0} in the PC.', fuori.length === 1 ? tr('One is waiting') : tr('{0} are waiting', fuori.length))}</p><ul className="portare">{v.map((s, i) => <li key={i}><button onClick={() => apriCarta(s.x)}><Ritratto id={s.x.c.id} modo="vivo" cromatico={s.x.c.cromatico} /><div><b>{s.x.c.nome || specie(s.x.c.id).n} <small>{tr('Lv. ')}{s.x.c.liv}</small></b>{s.contro ? <span>{MOSSE[s.contro.mossa][0]}{tr(' out of ')}{specie(s.contro.id).n}: {s.contro.colpi === 1 ? tr('one hit is enough') : tr('{0} hits', s.contro.colpi)}</span> : <span>{tr('No effective moves')}</span>}</div><em>{s.x.dove ? tr('Box ') + s.x.dove.replace(/^Box /, '') : tr('In your party')}<small>{s.vinte === 0 ? tr('struggles against {0}', contro) : tr('ahead against {0} of {1}', s.vinte, nemici.length)}</small></em></button></li>)}</ul></>
}
/** Le tappe del diario pronte per il racconto sulla mappa. */
export function passiDiario(d: Diario) { return tappe(d).map((x, i) => ({ l: x.l, t: `${i === 0 ? tr('The diary begins here') : dataLunga(new Date(x.t))}: ${luogo(x.l).n}. ${x.f.length ? [...x.f].sort((a, b) => peso(b.k) - peso(a.k)).slice(0, 3).sort((a, b) => a.t - b.t).map(racconta).join(' ') : i === 0 ? '' : tr('Just road, wind and footsteps.')}`.trim(), chi: x.f.filter(f => f.id && f.k !== 'ko').at(-1)?.id })) }
const peso = (k: string) => ({ medaglia: 9, cromatico: 9, evolve: 7, compagno: 6, dex: 4, ko: 3, livello: 2 })[k] ?? 0
