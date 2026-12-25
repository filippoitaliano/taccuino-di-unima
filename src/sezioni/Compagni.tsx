// Quello che la cartuccia racconta quando la si ascolta con calma: compagni, Box, medaglie, diario.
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
const Slot = ({ x }: { x: Mio }) => <button className={'nicchia' + (x.c.cromatico ? ' luccica' : '')} onClick={() => apriCarta(x)} aria-label={`${x.c.nome || specie(x.c.id).n}, livello ${x.c.liv}. Apri la carta`}><Ritratto id={x.c.id} modo="vivo" cromatico={x.c.cromatico} /><small>{x.c.liv}</small></button>
const FILTRI = [['tutti', 'Tutti'], ['cromatici', 'Cromatici'], ['talenti', 'I più dotati'], ['doppi', 'Doppioni']] as const
export function Compagni({ k }: { k: Cartuccia }) {
  const [b, setB] = useState(k.box?.attuale ?? 0), [filtro, setF] = useState<(typeof FILTRI)[number][0]>('tutti'), m = useM(), box = k.box, dop = useMemo(() => doppioni(k), [k]), dupl = new Set(dop.map(x => x[0]))
  const v = tutti(k), scelti = filtro === 'cromatici' ? v.filter(x => x.c.cromatico) : filtro === 'talenti' ? [...v].sort((p, q) => giudizio(q.c.iv).t - giudizio(p.c.iv).t).slice(0, 12) : filtro === 'doppi' ? v.filter(x => dupl.has(x.c.id)).sort((p, q) => p.c.id - q.c.id || giudizio(q.c.iv).t - giudizio(p.c.iv).t) : []
  return <><p className="voce">Tocca un compagno per vedere la sua carta: talento, natura, il giorno in cui vi siete conosciuti.</p>
    <h2>In squadra</h2><div className="scaffale sei-posti">{k.squadra.filter(c => !c.uovo).map(c => <Slot key={c.pid} x={{ c, dove: null }} />)}</div>
    {k.pensione && k.pensione.ospiti.length > 0 && <div className="pensione"><h2>Alla Pensione</h2><div className="ospiti">{k.pensione.ospiti.map((o, i) => <button key={i} onClick={() => apriCarta({ c: o.c, dove: null })}><Ritratto id={o.c.id} modo="vivo" /><span><b>{o.c.nome || specie(o.c.id).n}</b><small>{o.liv > o.c.liv ? `dal livello ${o.c.liv} al ${o.liv}` : `livello ${o.liv}`}</small></span></button>)}{k.pensione.uovo && <span className="uovo-pronto"><i aria-hidden /><b>C’è un uovo!</b><small>Passa a ritirarlo sul Percorso 3.</small></span>}</div></div>}
    {box && <><h2>Nel PC <small className="tenue">{box.dentro.length} Pokémon</small></h2><div className="schede" role="group" aria-label="Filtra">{FILTRI.map(([f, n]) => <button key={f} aria-pressed={filtro === f} className={filtro === f ? 'si' : ''} onClick={() => { suona.tic(); setF(f) }}>{n}</button>)}</div>
      {filtro === 'tutti' ? <div className="pc" style={{ '--sfondo': TINTE[(box.sfondi[b] ?? 0) % TINTE.length] } as CSSProperties}><header><button aria-label="Box precedente" onClick={() => { suona.tic(); setB((b + box.aperti - 1) % box.aperti) }}>‹</button><b>{box.nomi[b]}</b><button aria-label="Box successivo" onClick={() => { suona.tic(); setB((b + 1) % box.aperti) }}>›</button></header><div className="scaffale" key={b}>{Array.from({ length: 30 }, (_, i) => { const c = box.dentro.find(x => x.box === b && x.posto === i); return c && !c.uovo ? <Slot key={i} x={{ c, dove: box.nomi[b] }} /> : <span key={i} className={'nicchia vuota' + (c ? ' con-uovo' : '')} aria-hidden /> })}</div></div>
        : scelti.length ? <div className="scaffale">{scelti.map((x, i) => <Slot key={i} x={x} />)}</div> : <p>{filtro === 'cromatici' ? 'Nessun cromatico, per ora. Ne capita uno ogni ottomila incontri circa: il diario tiene il conto dei tuoi.' : 'Nessun doppione.'}</p>}</>}
    {!box && <p className="nota">I Box arrivano con calma: dal 3DS ci mettono qualche secondo, da un file .sav sono subito qui.</p>}
    <h2>Una volta sola</h2><ul className="una-volta">{unaVolta(k).filter(u => u.m <= m && (!u.id || visibile(u.id, m))).map(u => <li key={u.nome} className={u.si ? 'si' : ''}>{u.id ? <Ritratto id={u.id} /> : <i aria-hidden />}<div><b>{u.nome}</b><small>{luogo(u.loc).n}</small></div><span>{u.si ? 'Fatto' : 'Ti aspetta'}</span></li>)}</ul></>
}

export function Medagliere({ k }: { k: Cartuccia }) {
  const [ap, setAp] = useState<number | null>(null), hai = TIPO_MEDAGLIA_NOMI.map((_, i) => !!((k.medaglie >> i) & 1)), n = hai.filter(Boolean).length
  const lucida = (e: React.PointerEvent<HTMLDivElement>) => { const b = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--lx', ((e.clientX - b.left) / b.width).toFixed(3)); e.currentTarget.style.setProperty('--ly', ((e.clientY - b.top) / b.height).toFixed(3)) }
  return <><p className="voce">{n === 0 ? 'L’astuccio è ancora vuoto. Aspetta la prima.' : 'La cartuccia ricorda chi era con te a ogni vittoria. Tocca una medaglia per rivedere quella squadra.'}</p>
    <div className="astuccio" onPointerMove={lucida}>{TIPO_MEDAGLIA_NOMI.map((nome, i) => hai[i] ? <button key={nome} className={'medaglia' + (ap === i ? ' su' : '')} aria-pressed={ap === i} onClick={() => { suona.tic(); setAp(ap === i ? null : i) }} style={{ '--m': TINTE[TIPO_MEDAGLIA[nome]] } as CSSProperties}><Smalto i={i} /><b>{nome}</b></button> : <span key={nome} className="medaglia manca"><i aria-hidden /><b>?</b></span>)}</div>
    {ap !== null && <div className="vittoria" key={ap} aria-live="polite"><h2>Medaglia {TIPO_MEDAGLIA_NOMI[ap]}</h2>{k.album[ap]?.length ? <><p>Con te, quel giorno:</p><div className="podio">{k.album[ap].map((id, j) => <span key={j} style={{ '--i': j } as CSSProperties}><Ritratto id={id} modo="vivo" /><b>{specie(id).n}</b></span>)}</div></> : <p>Di questa vittoria la cartuccia non ricorda la squadra.</p>}</div>}</>
}
/** Otto forme smaltate, disegnate dal taccuino: richiamano il tipo della palestra, non le medaglie ufficiali. */
const FORME = ['M40 8L68 30 58 66H22L12 30z', 'M12 20h56v40H12z', 'M40 8C66 8 70 40 40 72 10 40 14 8 40 8z', 'M46 6L16 46h18l-6 28 36-42H44z', 'M8 58L40 12l32 46-14 12H22z', 'M8 44C30 40 50 28 72 8 70 40 54 62 28 72z', 'M40 6l10 20 22 2-16 16 6 26-22-12-22 12 6-26L8 28l22-2z', 'M40 6c22 12 30 28 22 48L40 74 18 54C10 34 18 18 40 6z']
function Smalto({ i }: { i: number }) { return <svg viewBox="0 0 80 80" aria-hidden><defs><linearGradient id={'sm' + i} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".75" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".28" /></linearGradient></defs><path d={FORME[i]} fill="var(--m)" stroke="#f3e3b0" strokeWidth="4" strokeLinejoin="round" /><path d={FORME[i]} fill={`url(#sm${i})`} /><path d={FORME[i]} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="1.2" strokeLinejoin="round" transform="translate(8 8) scale(.8)" /></svg> }

const ore = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : m + ' min')
export function Pagine({ k }: { k: Cartuccia | null }) {
  const d = useDiario(s => s.d), m = useM(), [quanti, setQ] = useState(40)
  if (!d || (!d.fatti.length && !Object.keys(d.conta).length)) return <><p className="voce">Il diario si scrive da solo mentre giochi con il 3DS collegato: arrivi, catture, evoluzioni, medaglie, e anche le sconfitte.</p>{k?.inizio && <p>La tua avventura è cominciata il {dataLunga(new Date(k.inizio + 'Z'), 'UTC')}.</p>}<p className="nota">Con il solo file .sav queste pagine restano bianche: servono gli attimi, non solo la fotografia finale.</p></>
  const s = d.sessioni.at(-1)!, giorni = new Map<string, typeof d.fatti>(); for (const f of [...d.fatti].reverse().slice(0, quanti)) { const g = dataLunga(new Date(f.t)); giorni.set(g, [...(giorni.get(g) ?? []), f]) }
  const conta = Object.entries(d.conta).map(([id, n]) => ({ id: +id, n })).sort((a, b) => b.n - a.n), tot = conta.reduce((a, x) => a + x.n, 0), guad = s.soldi1 - s.soldi0
  return <><div className="scelte"><button className="primario grande" disabled={tappe(d).length < 2} onClick={() => { suona.apri(); useVista.getState().vai({ cinema: { tipo: 'diario' } }) }}>Rivivi il viaggio</button></div>{tappe(d).length < 2 && <p className="nota">Si accende quando il diario ha almeno due tappe.</p>}
    <h2>L’ultima sessione</h2><dl className="cifre"><div><dd>{ore(minuti(s))}</dd><dt>di gioco</dt></div><div><dd>{s.lotte}</dd><dt>{s.lotte === 1 ? 'lotta' : 'lotte'}</dt></div><div><dd>{s.livelli}</dd><dt>{s.livelli === 1 ? 'livello guadagnato' : 'livelli guadagnati'}</dt></div><div><dd>{guad > 0 ? '+' : ''}{guad.toLocaleString('it-IT')} ₽</dd><dt>nel portafoglio</dt></div></dl>
    {conta.length > 0 && <Caccia conta={conta} tot={tot} m={m} />}
    <h2>Le pagine</h2>{[...giorni].map(([g, l]) => <section key={g} className="giorno"><h3>{g}</h3><ol>{l.map((f, i) => <li key={i} className={f.k}><time>{new Date(f.t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</time>{f.id && f.k !== 'luogo' ? <Ritratto id={f.id} /> : <i aria-hidden />}<p>{racconta(f)}</p></li>)}</ol></section>)}{d.fatti.length > quanti && <button onClick={() => setQ(quanti + 60)}>Sfoglia più indietro</button>}
    {k?.inizio && <p className="nota">L’avventura di {k.nome} è cominciata il {dataLunga(new Date(k.inizio + 'Z'), 'UTC')}.</p>}</>
}
const dataLunga = (d: Date, z?: string) => d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: z })
/** Il contatore di chi cerca un cromatico: incontri e probabilità accumulata. */
function Caccia({ conta, tot, m }: { conta: { id: number; n: number }[]; tot: number; m: number }) {
  const p = 1 - Math.pow(8191 / 8192, tot), v = conta.filter(x => visibile(x.id, m)).slice(0, 5), top = v[0]?.n ?? 1
  return <><h2>Incontri nell’erba</h2><p>{tot === 1 ? 'Un incontro' : `${tot.toLocaleString('it-IT')} incontri`} da quando il taccuino guarda. La probabilità di aver già visto passare un cromatico è del <b>{(p * 100).toLocaleString('it-IT', { maximumFractionDigits: p < 0.1 ? 2 : 0 })}%</b>.</p><ul className="conteggio">{v.map(x => <li key={x.id}><Ritratto id={x.id} /><b>{specie(x.id).n}</b><Barra v={x.n} max={top} c="var(--azione)" /><span>{x.n}</span></li>)}</ul></>
}

/** Dentro una sfida: chi conviene portare tra tutti i Pokémon che hai davvero, Box compresi. */
export function ChiPortare({ nemici, contro }: { nemici: [number, number, number[]][]; contro: string }) {
  const k = useCartuccia(s => s.c), v = useMemo(() => (k ? chiPortare(k, nemici.map(([id, liv, mosse]) => ({ id, liv, mosse })), 6) : []), [k, nemici]); if (!k || !k.box?.dentro.length || !v.length) return null
  const fuori = v.filter(x => x.x.dove)
  return <><h2>Chi portare, tra i tuoi</h2><p>Ho confrontato i {tutti(k).length} Pokémon che hai, Box compresi, con le loro statistiche vere.{fuori.length > 0 && ` ${fuori.length === 1 ? 'Uno aspetta' : fuori.length + ' aspettano'} nel PC.`}</p><ul className="portare">{v.map((s, i) => <li key={i}><button onClick={() => apriCarta(s.x)}><Ritratto id={s.x.c.id} modo="vivo" cromatico={s.x.c.cromatico} /><div><b>{s.x.c.nome || specie(s.x.c.id).n} <small>Lv. {s.x.c.liv}</small></b>{s.contro ? <span>{MOSSE[s.contro.mossa][0]} su {specie(s.contro.id).n}: {s.contro.colpi === 1 ? 'basta un colpo' : s.contro.colpi + ' colpi'}</span> : <span>Senza mosse efficaci</span>}</div><em>{s.x.dove ? 'Box ' + s.x.dove.replace(/^Box /, '') : 'In squadra'}<small>{s.vinte === 0 ? `fatica contro ${contro}` : `avanti in ${s.vinte} su ${nemici.length}`}</small></em></button></li>)}</ul></>
}
/** Le tappe del diario pronte per il racconto sulla mappa. */
export function passiDiario(d: Diario) { return tappe(d).map((x, i) => ({ l: x.l, t: `${i === 0 ? 'Il diario comincia qui' : dataLunga(new Date(x.t))}: ${luogo(x.l).n}. ${x.f.length ? [...x.f].sort((a, b) => peso(b.k) - peso(a.k)).slice(0, 3).sort((a, b) => a.t - b.t).map(racconta).join(' ') : i === 0 ? '' : 'Solo strada, vento e passi.'}`.trim(), chi: x.f.filter(f => f.id && f.k !== 'ko').at(-1)?.id })) }
const peso = (k: string) => ({ medaglia: 9, cromatico: 9, evolve: 7, compagno: 6, dex: 4, ko: 3, livello: 2 })[k] ?? 0
