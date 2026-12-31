// Dal vivo: la regia delle scene ad altezza d'occhi.
import { num, tr } from '../i18n'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Vivo as Teatro, biomaDi, type Attore, type Scenario } from '../world/vivo'
import type { Foglio } from '../world/pupazzi'
import { FERMATE } from '../data/fermate'
import { luogo } from '../data/luoghi'
import { capoPalestra, inPalio, SFIDE, squadraDi, type Sfida } from '../data/sfide'
import { MOSSE, specie, type Abitante } from '../lib/dati'
import { cattura, type Combattente } from '../lib/lotta'
import { simula, type Evento } from '../lib/duello'
import { urlVerso } from '../lib/immagini'
import { useStato, useTempo, useVista, type Vivo as Scelta } from '../lib/stato'
import { NOMI_METEO, NOMI_MOMENTO, STAGIONI, meteoDi } from '../lib/tempo'
import { suona } from '../lib/suoni'
import { inDoppio, useDiretta } from '../lib/diretta'
import { Ritratto, Tipo, TINTE } from './base'
import { Palla } from './palla'
import { capoDi, Interno } from './Interno'
import { doveE, NOMI_POSTO, useEdifici, type Dove } from '../lib/edifici'
import { Busto } from './Aralia'
import { ChiediAralia } from './Chiedi'
import { aspettoDi } from '../data/sfidanti'
import type { Figura } from '../world/gente'
import { catturato, chiudi, svela, useRegia } from './regista'
import { chiSbuca } from './sbuca'
import { Parola, Quadri, Sfera, useQuadri } from './Anime'
import { battute, fotografa, type Battuta, type Campione, type Foto } from '../lib/battute'
import { useAuto } from '../lib/auto'
import { cammino, chiaveP, usePalestre } from '../lib/palestra'
import { ballPer, chiamalo, colpiMigliori } from '../lib/consigli'
import { efficacia } from '../lib/lotta'
import { OGGETTI } from '../lib/borsa'
import { TIPI } from '../lib/dati'

const verso = (id: number) => { const s = useStato.getState(); if (s.immagini && s.audio) { const a = new Audio(urlVerso(id)); a.volume = 0.35; a.play().catch(() => {}) } }
export default function Vivo({ scelta }: { scelta: Scelta }) {
  const tela = useRef<HTMLCanvasElement>(null), [t, setT] = useState<Teatro | null>(null), [senza, setSenza] = useState(false), vai = useVista(v => v.vai), calmo = useStato(s => s.calmo), effetti = useStato(s => s.effetti), tempo = useTempo()
  const imparati = useEdifici(e => e.imparati), dentro = scelta.modo === 'interno' ? doveE(scelta.mappa, imparati) : null, nel = useRegia(r => r.posto), stanza = dentro ?? (scelta.modo === 'diretta' && nel && !nel.dubbio ? nel : null) // si lotta nell'edificio in cui ci si trova
  const quaggiu = useDiretta(d => d.luogo), loc = dentro ? dentro.loc : scelta.modo === 'incontro' || scelta.modo === 'gruppo' ? scelta.loc : scelta.modo === 'lotta' ? SFIDE.find(x => x.id === scelta.sfida)!.luogo : (scelta.modo === 'diretta' || scelta.modo === 'evolve') && quaggiu ? quaggiu : FERMATE[useStato.getState().m].luogo, l = luogo(loc)
  const manuale = useStato(s => s.meteo), meteo = manuale ?? meteoDi(loc, tempo.stagione, tempo.ora)
  useEffect(() => { let w: Teatro; try { w = new Teatro(tela.current!, calmo, effetti) } catch { setSenza(true); return } w.misura(); w.suTuono = suona.tuono; const ro = new ResizeObserver(() => w.misura()); ro.observe(tela.current!.parentElement!); if (import.meta.env.DEV) Object.assign(window, { __vivo: w }); setT(w); return () => { ro.disconnect(); w.chiudi(); setT(null) } }, [calmo, effetti])
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === tr('Escape')) vai({ vivo: null }) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [vai])
  const inLotta = useDiretta(d => !!d.lotta), rivale = useRegia(r => (inLotta || r.occupata ? r.rivale : null)), sf = scelta.modo === 'lotta' ? SFIDE.find(x => x.id === scelta.sfida)! : scelta.modo === 'diretta' ? rivale : null
  const sp = stanza?.tipo === 'palestra' ? capoDi(loc, useStato.getState().starter) : null, arena = !!sp || (!!sf && capoPalestra(sf)) // i rivali sfidano dove si trovano, non in palestra
  const scen: Scenario = { bioma: arena ? 'palestra' : biomaDi(l), loc, posto: arena ? 'palestra' : stanza ? stanza.tipo ?? 'casa' : undefined, lotta: !dentro, capo: scelta.modo === 'diretta' && inLotta && arena && !!sf, tipo: (sp ?? sf)?.tipo, stagione: tempo.stagione, momento: tempo.momento, meteo, seme: [...loc].reduce((a, c) => a + c.charCodeAt(0), 0) }
  const chiave = [scen.bioma, scen.tipo, scen.stagione, scen.momento, scen.meteo, scen.seme, scen.posto, scen.lotta, scen.capo].join()
  useEffect(() => { t?.prepara(scen) }, [t, chiave]) // eslint-disable-line react-hooks/exhaustive-deps
  const casa = useRef<HTMLDivElement>(null); useEffect(() => { if (!t || !casa.current) return; const ro = new ResizeObserver(() => { const h = casa.current?.querySelector<HTMLElement>('.regia')?.offsetHeight ?? 0; t.margine = h; casa.current?.style.setProperty('--regia', h + 'px') }), mo = new MutationObserver(() => { const e = casa.current?.querySelector('.regia'); if (e) ro.observe(e) }); mo.observe(casa.current, { childList: true, subtree: true }); const e = casa.current.querySelector('.regia'); if (e) ro.observe(e); return () => { ro.disconnect(); mo.disconnect() } }, [t])
  const scatta = async () => { const b = await t!.foto(); if (!b) return; suona.foglio(); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `unima-${loc}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000) }
  return <div className="dalvivo" ref={casa} role="dialog" aria-modal="true" aria-label={tr('Live: ') + l.n}><div className="palco"><canvas ref={tela} aria-hidden /></div>
    <header>{scelta.modo === 'diretta' && <ChiHaiDavanti loc={l.n} stanza={stanza} />}<div className="targa insegna"><b>{sf && scelta.modo !== 'diretta' ? sf.nome : stanza ? (stanza.tipo ? NOMI_POSTO[stanza.tipo] : tr('A new place')) : l.n}</b><span>{stanza ? l.n + ' · ' : ''}{STAGIONI[tempo.stagione]}, {NOMI_MOMENTO[tempo.momento].toLowerCase()}, {NOMI_METEO[meteo].toLowerCase()}</span></div><div className="comandi"><button onClick={scatta} disabled={!t} aria-label={tr('Take a photo')}><svg viewBox="0 0 20 20" aria-hidden><path d="M2 6h4l1.5-2h5L14 6h4v10H2z" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="10" cy="11" r="3" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg></button><button autoFocus onClick={() => vai({ vivo: null })} aria-label={tr('Leave the scene')}>✕</button></div></header>
    {scelta.modo === 'diretta' && scelta.sola && !calmo && <i className="lampo" aria-hidden />}{senza && <div className="regia"><p>{tr('This device can’t show scenes in 3D.')}</p></div>}
    {t && (scelta.modo === 'incontro' ? <Incontro t={t} loc={scelta.loc} /> : scelta.modo === 'evolve' ? <Evolve t={t} {...scelta} /> : scelta.modo === 'vero' ? <Vero t={t} id={scelta.id} /> : scelta.modo === 'gruppo' ? <Gruppo t={t} /> : scelta.modo === 'diretta' ? <Diretta t={t} /> : scelta.modo === 'interno' ? <Interno t={t} dove={dentro} key={dentro?.tipo ?? 'nuovo'} /> : <Lotta t={t} sfida={scelta.sfida} />)}
  </div>
}

function Incontro({ t, loc }: { t: Teatro; loc: string }) {
  const s = useStato(), m = useM2(), { stagione } = useTempo(), vai = useVista(v => v.vai), [chi, setChi] = useState<(Abitante & { liv: number }) | null>(null), [ps, setPs] = useState(1), [fase, setFase] = useState<'cerca' | 'ecco' | 'lancio' | 'preso'>('cerca'), [detto, setDetto] = useState(''), att = useRef<Attore | null>(null), giro = useRef(0)
  const gente = chiSbuca(loc, m, stagione), tot = gente.reduce((a, x) => a + x.peso, 0), mare = biomaDi(luogo(loc)) === 'mare'
  const cerca = useCallback(async () => {
    const g = ++giro.current, w = chiSbuca(loc, m, stagione), somma = w.reduce((a, x) => a + x.peso, 0); if (!w.length) return
    let r = Math.random() * somma, x = w[0]; for (const q of w) if ((r -= q.peso) < 0) { x = q; break }
    t.via(); att.current = null; setChi(null); setPs(1); setDetto(''); setFase('cerca'); t.radura(1.5, 0); t.inquadra({ d: 8, h: 1.35, my: 1.1, x: 0, mx: 0 }); t.gira(0)
    const pr = import('../world/pupazzi').then(p => p.prendiFoglio(x.id, useStato.getState().immagini))
    for (const px of [-2.4 + Math.random(), 1.8 - Math.random(), 0]) { suona.fruscio(); t.fai(0.8, k => t.fruscio(px, 0, Math.sin(k * Math.PI))); await t.attendi(0.62); if (g !== giro.current) return }
    await pr; if (g !== giro.current) return
    const a = await t.entra(x.id, { rete: useStato.getState().immagini, modo: 'balzo' }); if (g !== giro.current) { t.togli(a); return }
    att.current = a; t.radura(0.55 + a.p.alto * a.p.f.asp * 0.42, 1); const H = a.p.alto + a.base; t.inquadra({ d: Math.max(5.2, H * 2.9), h: 0.95 + H * 0.2, my: H * 0.5 }); suona.balzo(); verso(x.id)
    setChi({ ...x, liv: x.a + Math.floor(Math.random() * (x.b - x.a + 1)) }); setFase('ecco'); const st = useStato.getState(); if (!st.visti[x.id]) st.set({ visti: { ...st.visti, [x.id]: 1 } })
  }, [t, loc, m, stagione])
  useEffect(() => { void cerca(); return () => { giro.current++; t.via() } }, [cerca, t])
  if (!gente.length) return <div className="regia"><p>{tr('There are no wild Pokémon to meet here, for now.')}</p></div>
  const d = chi && specie(chi.id), p = d ? cattura(d.c, ps, 1, 1) : 0
  const lancia = async () => { const a = att.current; if (!a || !d) return; const g = giro.current; setFase('lancio'); setDetto(tr('Go…')); const q = Math.pow(p, 1 / 3); let n = 0; while (n < 3 && Math.random() < q) n++; const ok = n === 3
    await t.lancia(a, ok ? 3 : n, ok, k => suona[k]()); if (g !== giro.current) return; if (ok) { setFase('preso'); setDetto('') } else { setFase('ecco'); setDetto([tr('It broke free right away!'), tr('One wobble and it’s off!'), tr('So close!')][n]) } }
  const colpisci = async () => { const a = att.current; if (!a) return; setPs(x => Math.max(0.08, x * 0.5)); suona.colpo(); t.scoppia(0, a.p.alto * 0.5, 0.2, ['#ffffff', '#ffd34d'], 26, 4); t.fai(0.4, k => { a.p.g.position.x = Math.sin(k * 40) * 0.12 * (1 - k); a.p.bianco = Math.max(0, 0.9 - k * 3) }, () => { a.p.g.position.x = 0; a.p.bianco = 0 }) }
  return <div className="regia" aria-live="polite">{!chi || !d ? <p className="voce">{mare ? tr('Something ripples the water…') : ['grotta', 'cristalli', 'rovina', 'torre'].includes(biomaDi(luogo(loc))) ? tr('A shadow moves…') : tr('Something moves in the grass…')}</p> : fase === 'preso' ? <><h2>{d.n}{tr(', caught!')}</h2><p>{tr('This is just for fun. If you caught it in your game too, mark it.')}</p><div className="scelte">{!s.presi[chi.id] && <button className="primario" onClick={() => { suona.apri(); s.scambia('presi', chi.id) }}>{tr('Mark as caught')}</button>}<button onClick={() => void cerca()}>{tr('Search again')}</button></div></> : <>
    <div className="nome-vivo"><h2>{d.n}</h2><div className="tipi">{d.t.map(x => <Tipo key={x} t={x} />)}</div><span>{tr('Lv. ')}{chi.liv}</span><span>{Math.max(1, Math.round((chi.peso / tot) * 100))}{tr('% of encounters here')}</span>{s.presi[chi.id] && <span>{tr('Already caught')}</span>}</div>
    <div className="ps" role="meter" aria-label={tr('Health points')} aria-valuenow={Math.round(ps * 100)}><i style={{ transform: `scaleX(${ps})` }} className={ps < 0.25 ? 'poco' : ps < 0.5 ? 'meta' : ''} /></div>
    <p>{detto || tr('With a normal Ball you have a {0}% chance.', Math.max(1, Math.round(p * 100)))}</p>
    <div className="scelte"><button className="primario" disabled={fase !== 'ecco'} onClick={() => void lancia()}>{tr('Throw')}</button><button disabled={fase !== 'ecco' || ps <= 0.1} onClick={() => void colpisci()}>{tr('Weaken')}</button><button disabled={fase === 'lancio'} onClick={() => void cerca()}>{tr('Search again')}</button><button disabled={fase === 'lancio'} onClick={() => vai({ vivo: null, sez: 'pokedex', pkmn: chi.id })}>{tr('Open page')}</button></div></>}</div>
}
type Targhe = { mio: (Campione | null)[]; suo: (Campione | null)[] }
const VUOTE: Targhe = { mio: [null, null], suo: [null, null] }
const Targa = ({ n, mia, nome, botta, due }: { n: { id: number; ps: number; psMax: number; liv: number }; mia: boolean; nome: string; botta?: boolean; /** in doppio: 1 il primo, 2 il secondo */ due?: number }) => { const v = n.psMax ? n.ps / n.psMax : 0; return <div className={'targa stato ' + (mia ? 'mia' : 'sua') + (botta ? ' botta' : '') + (due ? ' in-due' + (due > 1 ? ' secondo' : '') : '')} style={{ borderColor: TINTE[specie(n.id).t[0]], '--suo': TINTE[specie(n.id).t[0]] } as CSSProperties}><b>{nome}</b><small>{tr('Lv. ')}{n.liv}</small><div className="ps"><i style={{ transform: `scaleX(${v})` }} className={v < 0.2 ? 'poco' : v < 0.5 ? 'meta' : ''} /></div>{mia && <span className="numeri">{n.ps}/{n.psMax}</span>}</div> }
/** Con chi si sta lottando, detto chiaro per tutta la lotta: capopalestra, allenatore, rivale o selvatico. */
function ChiHaiDavanti({ loc, stanza }: { loc: string; stanza: Dove | null }) {
  const L = useDiretta(d => !!d.lotta), { rivale, selvatico, occupata } = useRegia(), partita = useStato(s => s.partita), vinti = usePalestre(p => (stanza ? cammino(p.di, chiaveP(partita, stanza.loc)).vinti : 0)); if (!L && !occupata) return null
  const capo = capoPalestra(rivale), in_ = stanza?.tipo === 'palestra'
  return <div className={'avverso' + (capo ? ' capo' : rivale ? ' emulo' : selvatico ? ' selvatico' : '')} style={{ '--c': rivale ? TINTE[rivale.tipo] : undefined } as CSSProperties}><b>{rivale ? rivale.nome : selvatico ? tr('Wild Pokémon@@one') : in_ ? tr('Gym Trainer') : stanza?.tipo === 'scuola' ? tr('Classroom challenge') : tr('Trainer@@m')}</b><span>{capo ? tr('Gym Leader · at stake: {0}', inPalio(rivale!)) : rivale ? rivale.ruolo.split(' · ')[0] : in_ ? tr('Challenge no. {0} before the Leader', vinti + (L ? 1 : 0) || 1) : selvatico ? tr('Lives around here · {0}', loc) : tr('Your eyes met')}</span></div>
}
/** La lotta vera, mentre succede sul 3DS. Quando non si lotta, il primo della squadra passeggia nel posto in cui sei. */
function Diretta({ t }: { t: Teatro }) {
  const p = useDiretta(d => d.partita), vera = useDiretta(d => d.lotta), qui = useDiretta(d => d.luogo), stato = useDiretta(d => d.stato), rete = useStato(s => s.immagini), eroe = useStato(s => s.eroe), calmo = useStato(s => s.calmo), anime = useAuto(a => a.anime) && !calmo, str = innerWidth / innerHeight < 0.8, X = str ? 1.2 : 1.95
  const selvatico = useRegia(r => r.selvatico), rivale = useRegia(r => r.rivale), svelato = useRegia(r => r.svelato), posto = useRegia(r => r.posto)
  // la lotta resta in scena un momento anche dopo la fine, per raccontare com'è andata
  const [L, setL] = useState(vera), [accesa, setAccesa] = useState(!!vera), [giro, setGiro] = useState(0); if (vera && vera !== L) setL(vera); if (!!vera !== accesa) { setAccesa(!!vera); if (vera) setGiro(giro + 1) }
  const primo = p?.squadra.find(c => !c.uovo && c.ps > 0), amico = !!L?.amico, persona = !!L && !selvatico, { q, mostra, togli } = useQuadri()
  const chiama = (c: Campione) => { const v = useDiretta.getState().partita?.squadra ?? []; return (v.find(x => x.id === c.id && x.psMax === c.psMax) ?? v.find(x => x.id === c.id))?.nome || specie(c.id).n }
  // quello che si vede adesso: segue la scena, non i dati, così la barra scende quando il colpo arriva
  const [hud, setHud] = useState<Targhe>(VUOTE), [botta, setBotta] = useState<string | null>(null), [ko, setKo] = useState<string | null>(null), [voce, setVoce] = useState('')
  const mio = useRef<(Attore | null)[]>([null, null]), suo = useRef<(Attore | null)[]>([null, null]), doppia = !!L?.doppia, inDue = useRef(doppia), tocca = useRef({ mio: 0, suo: 0 }), chi = useRef<{ lui: Figura; io: Figura } | null>(null), foto = useRef<Foto | null>(null), coda = useRef<Battuta[]>([]), corre = useRef<Promise<void> | null>(null), turno = useRef(0), visti = useRef(new Set<string>())
  const metti = (k: 'mio' | 'suo', i: number, c: Campione | null) => setHud(h => ({ ...h, [k]: h[k].map((x, j) => (j === i ? c : x)) })), primoVivo = (r: { current: (Attore | null)[] }) => r.current.find(Boolean) ?? null
  /** Il posto di ognuno: di fronte, o due contro due a scaletta. */
  const POSTO = (m: boolean, i: number): [number, number] => (!inDue.current ? (m ? [-X, 1.1] : [X, -1.6]) : m ? (str ? [[-0.55, 1.5], [-1.95, 0.5]] : [[-1.35, 1.5], [-3.25, 0.55]])[i] : (str ? [[0.5, -1.3], [1.95, -2.3]] : [[1.2, -1.3], [3.2, -2.1]])[i]) as [number, number]
  const base = useCallback((lotta: boolean) => t.inquadra(lotta && inDue.current ? { d: str ? 13.4 : 11, h: 2.5, my: str ? 1.7 : 1.15, x: 0, mx: 0 } : lotta ? { d: str ? 12 : 9.6, h: 2.1, my: str ? 0.6 : 1.15, x: 0, mx: 0 } : { d: str ? 8 : 6.6, h: 1.4, my: str ? 0.4 : 0.9, x: 0, mx: 0 }), [t, str])
  // si apre il sipario; quando si chiude, tutto quello che era in coda decade
  useEffect(() => { t.via(); t.radura(L ? 4.6 : 1.2, L ? 0.7 : 1); base(!!L); return () => { turno.current++; coda.current = []; corre.current = null; foto.current = null; visti.current.clear(); t.via(); togli(); setKo(null); setHud(VUOTE); mio.current = [null, null]; suo.current = [null, null]; chi.current = null } }, [t, !L, giro, rete]) // eslint-disable-line react-hooks/exhaustive-deps

  // chi sfida arriva di persona; quando manda in campo qualcuno fa un passo indietro
  const LUI = doppia ? (str ? [2.7, -4.3] : [4.5, -4]) : str ? [2.3, -3.3] : [3.75, -3.2], IO = doppia ? (str ? [-2.5, -0.9] : [-4.7, -0.5]) : str ? [-1.75, 0.2] : [-3.7, 0.5]
  useEffect(() => { if (!persona || !L) return; const n = L.suo[0], gia = useRegia.getState().svelato, a = gia ? LUI : [str ? 0.75 : 1.25, -1.5], b = gia ? IO : [str ? -0.85 : -1.6, 1], f = t.ospite(aspettoDi(rivale?.id ?? null, (n?.id ?? 0) + (n?.liv ?? 0) * 3), gia ? a[0] : a[0] + 2.4, gia ? a[1] : a[1] - 1.6, -0.45), g = t.ospite(eroe ?? 'm', gia ? b[0] : b[0] - 1.8, gia ? b[1] : b[1] + 1.4, Math.PI - 0.5); f.g.scale.setScalar(str ? 0.95 : 1.12); g.g.scale.setScalar(str ? 0.85 : 1); chi.current = { lui: f, io: g }
    let via = false; if (!gia) { suona.apri(); void t.passeggia(f, a[0], a[1], -0.35).then(() => { f.saluto = 1.6 }); void t.passeggia(g, b[0], b[1], Math.PI - 0.55); t.inquadra({ d: str ? 9.5 : 7.6, h: 1.7, my: str ? 0.5 : 1.05 })
      // la presentazione, a stacchi: i passi, lo sguardo di chi sfida, e i due di fronte
      if (anime) void (async () => { const m = str ? 1.5 : 1.12, qx = str ? 0 : -0.95, qy = str ? 0 : 0.42 /* sugli schermi larghi chi sfida sta a destra della scritta */, ancora = () => !via && !useRegia.getState().svelato; t.riprendi({ da: [a[0] + 2, 0.35, a[1] + 3.2 * m], a: [a[0] + 0.9, 0.45, a[1] + 2.9 * m], su: [a[0] + 1.1 + qx, 0.75 + qy, a[1] - 0.6], suA: [a[0] + qx, 0.95 + qy, a[1]], rollio: [-0.12, -0.05], dur: 1.7 }); await t.attendi(1.8); if (!ancora()) return
        t.riprendi({ da: [a[0] - 0.9, 1.15, a[1] + 3.6 * m], a: [a[0] - 0.35, 1.2, a[1] + 2.9 * m], su: [a[0] + qx * 0.8, 1.2 + qy, a[1]], rollio: [0.09, 0.03], dur: 2.3 }); await t.attendi(2.3); if (!ancora()) return
        t.riprendi({ da: [b[0] - 1.3, 0.8, b[1] + 3.6 * m], a: [b[0] - 0.7, 1.15, b[1] + 3 * m], su: [a[0] * 0.55, 1, a[1]], rollio: [-0.07, 0], dur: 2.4 }); await t.attendi(2.5); if (ancora()) t.lascia(1) })() }
    return () => { via = true; f.butta(); g.butta(); chi.current = null } }, [t, persona, giro, rivale?.id, eroe]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const c = chi.current; if (!L || !svelato || !c) return; base(true); t.lascia(0.6); c.lui.saluto = 0.7; void t.passeggia(c.lui, LUI[0], LUI[1], -0.6, 3.4); void t.passeggia(c.io, IO[0], IO[1], Math.PI - 0.9, 3.4) }, [svelato, giro]) // eslint-disable-line react-hooks/exhaustive-deps
  // da due a quattro, anche a lotta cominciata: chi c'è già si stringe per fare posto
  useEffect(() => { inDue.current = doppia; if (!L || !svelato) return; base(true); for (const [m, r] of [[true, mio], [false, suo]] as const) r.current.forEach((a, i) => { if (!a) return; const x0 = a.x, z0 = a.z, [x, z] = POSTO(m, i); if (x === x0 && z === z0) return; t.fai(0.5, k => { const e = k * k * (3 - 2 * k); a.x = x0 + (x - x0) * e; a.z = z0 + (z - z0) * e; a.p.g.position.set(a.x, 0, a.z) }) })
    const c = chi.current; if (c) { void t.passeggia(c.lui, LUI[0], LUI[1], -0.6, 3.4); void t.passeggia(c.io, IO[0], IO[1], Math.PI - 0.9, 3.4) } }, [doppia]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── la regia: una battuta alla volta ──
  const manda = async (b: Extract<Battuta, { k: 'entra' }>, svelto: boolean, vivo: () => boolean) => {
    const r = b.mio ? mio : suo, i = b.posto, m = str ? 1.35 : 1, [x, z] = POSTO(b.mio, i), alto = t.altezza(b.c.id) * (b.mio ? 0.82 : 1) * (inDue.current ? 0.88 : 1), suoi = b.mio && i > 0 && amico, primi = !foto.current?.suo.some(Boolean); if (r.current[i]) { t.togli(r.current[i]!); r.current[i] = null }
    setVoce(suoi ? tr('{0} battles at your side!', specie(b.c.id).n) : b.mio ? tr('Go, {0}!', chiama(b.c)) : selvatico ? (i ? tr('And there’s a {0} too!', specie(b.c.id).n) : tr('A wild {0}!', specie(b.c.id).n)) : i ? tr('And {0} too!', specie(b.c.id).n) : rivale ? tr('{0} sends out {1}!', rivale.nome, specie(b.c.id).n) : tr('Here’s {0}!', specie(b.c.id).n))
    if (!b.mio && chi.current) chi.current.lui.saluto = 0.6; if (selvatico && !b.mio) suona.fruscio(); else suona.lancia()
    if (anime && !svelto && !i && !(b.mio && primi)) t.riprendi(b.mio ? { da: [x - 1.6, 0.6, z + 4.2 * m], a: [x - 0.9, 0.7, z + 3.7 * m], su: [x + 0.4, 1.7, z], suA: [x + 0.5, alto * 0.6, z], rollio: [0.1, 0.03], dur: 1 } : { da: [x - 1.2, 0.5, z + Math.max(4, alto * 2.3) * m], a: [x - 0.3, 0.75, z + Math.max(3.5, alto * 1.95) * m], su: [x, 1.9, z], suA: [x, alto * 0.52, z], rollio: [-0.1, -0.02], dur: 1.1 }); else if (i) t.lascia(0.4)
    const a = await t.entra(b.c.id, { rete, x, z, alto, posa: b.mio ? 'dietro' : undefined, modo: selvatico && !b.mio ? 'balzo' : 'cala' }); if (!vivo()) { t.togli(a); return }
    const [x1, z1] = POSTO(b.mio, i); if (x1 !== x || z1 !== z) { a.x = x1; a.z = z1; a.p.g.position.set(x1, 0, z1) } // nel frattempo è diventata in doppio
    r.current[i] = a; metti(b.mio ? 'mio' : 'suo', i, b.c); await t.attendi(svelto ? 0.25 : 0.6); if (!vivo()) return; verso(b.c.id); t.colpi.onda(x1, z1, TINTE[specie(b.c.id).t[0]], 2.4); await t.attendi(svelto ? 0.1 : i || inDue.current ? 0.35 : 0.75)
  }
  const colpisce = async (b: Extract<Battuta, { k: 'colpo' }>, svelto: boolean, vivo: () => boolean) => {
    // in doppio il 3DS dice chi è stato colpito, non da chi: se dall'altra parte sono in due, attaccano un po' per uno e la voce non fa nomi
    const ka = b.mio ? 'mio' : 'suo', k = b.mio ? 'suo' : 'mio', A = (b.mio ? mio : suo).current, B = b.mio ? suo : mio, pronti = [0, 1].filter(i => A[i] && foto.current?.[ka][i]), chiA = pronti.length > 1 ? tocca.current[ka]++ % 2 : pronti[0] ?? 0, certo = pronti.length === 1
    const da = foto.current?.[ka][chiA], a = A[chiA], v = B.current[b.posto], alleato = (m: boolean, i: number) => m && i > 0 && amico, nA = da && (b.mio && !alleato(true, chiA) ? chiama(da) : specie(da.id).n), nV = b.mio || alleato(true, b.posto) ? specie(b.c.id).n : chiama(b.c)
    const scende = () => { metti(k, b.posto, b.c); setBotta(k + b.posto); setTimeout(() => setBotta(null), 400) }; if (!a || !v || !da) { scende(); if (b.ko && v) { B.current[b.posto] = null; await t.esausto(v); if (vivo()) metti(k, b.posto, null) } return }
    const tipo = specie(da.id).t[0], prima = !visti.current.has(k + da.id), forte = b.ko || b.forza >= 0.4; visti.current.add(k + da.id)
    if (anime && !svelto && certo && (forte || prima)) { suona.taglio(); await Promise.all([mostra({ k: 'taglio', mio: b.mio, id: da.id, nome: nA! })]); if (!vivo()) return }
    setVoce(!certo ? tr('{0} is hit!', nV) : b.mio ? tr('{0} attacks!', nA) : tr('{0} hits {1}!', nA, nV))
    await t.attacca(a, v, tipo, b.forza, { cine: anime && !svelto && (certo || b.ko), ko: b.ko, impatto: () => { if (!vivo()) return; scende(); if (b.forza > 0.35 || b.ko) suona.schianto(); else suona.colpo(); if (!anime) return; const [x, y] = t.dove(v); void mostra({ k: 'impatto', x, y, tipo, ko: b.ko, parola: b.ko ? tr('KO!') : b.forza >= 0.5 ? tr('What a blow!') : b.forza >= 0.25 ? tr('Hit!') : undefined }); if (b.ko) { setKo(TINTE[tipo]); t.rallenta(0.22, 0.62); setTimeout(() => setKo(null), 620) } } }); if (!vivo()) return
    if (b.ko) { B.current[b.posto] = null; await t.esausto(v); if (!vivo()) return; setVoce(b.mio ? tr('{0} fainted!', nV) : tr('{0} can’t go on.', nV)); if (!b.mio) suona.no(); t.lascia(); await t.attendi(svelto ? 0.1 : 0.7); if (vivo()) metti(k, b.posto, null) } else await t.attendi(svelto ? 0.05 : 0.35)
  }
  const gira = () => { if (corre.current) return; const io = turno.current, vivo = () => io === turno.current
    corre.current = (async () => { while (vivo() && coda.current.length) { const b = coda.current.shift()!, svelto = coda.current.length > (inDue.current ? 4 : 2) // se la partita è già più avanti, la scena si sbriga
      try { if (b.k === 'entra') await manda(b, svelto, vivo); else if (b.k === 'colpo') await colpisce(b, svelto, vivo); else if (b.k === 'esce') { const r = b.mio ? mio : suo, a = r.current[b.posto]; if (a) t.togli(a); r.current[b.posto] = null; metti(b.mio ? 'mio' : 'suo', b.posto, null) }
        else { metti(b.mio ? 'mio' : 'suo', b.posto, b.c); const a = (b.mio ? mio : suo).current[b.posto]; if (b.k === 'livello') { setVoce(tr('{0} grew to level {1}!', chiama(b.c), b.c.liv)); suona.fermata(); if (a) { t.festa(a, ['#ffd34d', '#ffffff', '#8fd0ff'], 40); t.colpi.sale(a.x, a.z, a.p.alto, ['#ffd34d', '#ffffff', '#ffb03a']) } } else { setVoce(tr('{0} regains strength.', b.mio ? chiama(b.c) : specie(b.c.id).n)); suona.posa(2); if (a) t.colpi.sale(a.x, a.z, a.p.alto) } await t.attendi(0.9) } } catch { /* un'immagine che non arriva non ferma la lotta */ } }
      if (vivo()) corre.current = null })() }
  useEffect(() => { if (!L || !svelato) return; const f = fotografa(L), v = battute(foto.current, f); foto.current = f; if (v.length) { coda.current.push(...v); gira() } }, [L, svelato, giro, t, rete]) // eslint-disable-line react-hooks/exhaustive-deps
  // senza lotta, il primo della squadra passeggia qui
  const kP = !L && primo ? primo.id : 0; useEffect(() => { if (!kP) return; let via = false, a: Attore | null = null; void t.entra(kP, { rete, x: 0, z: 0, alto: t.altezza(kP), modo: 'cala' }).then(x => { if (via) t.togli(x); else a = x }); return () => { via = true; if (a) t.togli(a) } }, [t, kP, rete])
  // tra un colpo e l'altro la camera non sta ferma: ogni tanto cambia sguardo, e scivola piano
  useEffect(() => { if (!L || !vera || !svelato || !anime) return; let i = 0; const g = setInterval(() => { if (document.hidden || corre.current || !primoVivo(mio) || !primoVivo(suo)) return; const m = (str ? 1.4 : 1) * (inDue.current ? 1.22 : 1), h = primoVivo(suo)!.p.alto, v = ([
      { da: [-3.1, 1.7, 5.6 * m], a: [-2.3, 1.45, 5 * m], su: [X * 0.6, 1.05, -1.2], rollio: [0.04, 0.015] }, { da: [2.6, 0.45, 8.2 * m], a: [0.4, 0.6, 7.6 * m], su: [0, 1.15, -0.4], rollio: [-0.05, -0.01] }, inDue.current ? { da: [1.6, 1.9, 7.4 * m], a: [2.2, 1.6, 6.8 * m], su: [0.3, 1, -0.6], rollio: [0.05, 0.02] } : { da: [X - 1.5, 0.8, -1.6 + Math.max(3.8, h * 2.2) * m], a: [X - 0.7, 0.95, -1.6 + Math.max(3.5, h * 2) * m], su: [X, h * 0.52, -1.6], rollio: [0.05, 0.02] },
      ...(chi.current ? [{ da: [LUI[0] - 1.6, 1.1, LUI[1] + 3.1 * m], a: [LUI[0] - 1.1, 1.15, LUI[1] + 2.6 * m], su: [LUI[0], 1.05, LUI[1]], rollio: [-0.05, -0.02] }] : [])] as const)[i++ % (chi.current ? 4 : 3)]
      t.riprendi({ ...(v as unknown as { da: [number, number, number]; a: [number, number, number]; su: [number, number, number]; rollio: [number, number] }), dur: 6.4 }); setTimeout(() => { if (!corre.current) t.lascia(1.2) }, 5600) }, 9500); return () => clearInterval(g) }, [t, !L, !vera, svelato, anime, giro]) // eslint-disable-line react-hooks/exhaustive-deps

  // com'è finita: preso, sconfitto o scappato. Prima si finisce di raccontare; poi la scena si congeda da sola, e il riepilogo arriva sulla mappa
  useEffect(() => {
    useRegia.setState({ occupata: !!L }); if (vera || !L) return
    let via = false; const n = L.suo.find(x => x.ps > 0) ?? L.suo[0], resto = (ms: number) => new Promise<void>(ok => setTimeout(ok, ms)), nome = n ? specie(n.id).n : '', stremati = !!p && p.squadra.some(c => !c.uovo) && p.squadra.every(c => c.uovo || !c.ps)
    void (async () => {
      await Promise.race([corre.current ?? Promise.resolve(), resto(7000)]); if (via) return; t.lascia()
      if (stremati) { setVoce(tr('The team can’t go on. At the Pokémon Center they’ll be back on their feet.')); await resto(2600) }
      else if (n && n.ps > 0) {
        for (let i = 0; i < 6 && !via && !catturato(n.id); i++) await resto(400) // il Pokédex e la squadra arrivano un attimo dopo
        if (via) return; const quale = suo.current.findIndex(x => x?.id === n.id), a = suo.current[quale] ?? null
        if (catturato(n.id)) { setVoce(tr('You throw the Ball…')); if (a) { suo.current[quale] = null; if (anime) t.riprendi({ da: [a.x - 1.5, 0.9, a.z + 6], a: [a.x - 0.5, 0.7, a.z + 4.4], su: [a.x, 1, a.z], rollio: [0.06, 0], dur: 5 }); await Promise.race([t.lancia(a, 3, true, k => suona[k]()), resto(9000)]) } if (via) return; setVoce(tr('Gotcha! {0} travels with you.', nome)); await resto(1300) }
        else { setVoce(selvatico ? tr('{0} goes back into the grass.', nome) : tr('The battle is over.')); if (a && selvatico) { suo.current[quale] = null; suona.fruscio(); t.fai(0.7, k => { a.p.g.position.x = a.x + k * k * 5; a.p.opaco(1 - k) }, () => t.togli(a)) } await resto(1500) }
      } else { const b = primoVivo(mio); setVoce(rivale ? tr('You beat {0}!', rivale.nome) : tr('You won!')); suona.apri(); if (chi.current) chi.current.io.saluto = 2; if (b) { t.festa(b); t.scoppia(b.x, 2, b.z, ['#ffd34d', '#ffffff', '#8fd0ff'], 60, 5) }
        const f = L.mio.find((x, i) => x.ps > 0 && !(i && amico)) ?? L.mio[0] ?? primo; if (anime && persona && f) { await resto(450); if (via) return; suona.fermata(); await mostra({ k: 'trionfo', id: f.id, titolo: tr('Victory!'), nome: capo ? inPalio(rivale!) + '!' : rivale ? tr('{0} gives up', rivale.nome) : tr('Well done, {0}!', chiama(f as Campione)) }) } else await resto(2000) }
      if (via) return; useRegia.setState({ occupata: false }); chiudi(); setL(null) // se la scena l'aveva aperta chi gioca, resta aperta
    })(); return () => { via = true }
  }, [vera, !L]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { useRegia.setState({ occupata: false }) }, [])
  // nell'erba si aspetta: ogni tanto qualcosa si muove
  useEffect(() => { if (L) return; const g = setInterval(() => { if (document.hidden) return; const x = (Math.random() < 0.5 ? -1 : 1) * (1.6 + Math.random() * 1.8), z = -1 + Math.random() * 1.6; suona.fruscio(); t.fai(0.9, k => t.fruscio(x, z, Math.sin(k * Math.PI))) }, 5200); return () => clearInterval(g) }, [t, !L]) // eslint-disable-line react-hooks/exhaustive-deps
  // lo stile vale per tutta la scena, telaio compreso
  const segno = useRef<HTMLElement>(null); useEffect(() => { const c = segno.current?.closest('.dalvivo'); if (!c) return; c.classList.toggle('anime', anime && !!L); c.classList.toggle('attimo', !!ko); return () => c.classList.remove('anime', 'attimo') }, [anime, !L, ko])
  const capo = capoPalestra(rivale), presenta = persona && !svelato && !!vera, davanti = L && svelato ? L.suo.filter(x => x.ps > 0) : [], chiedibile = !!vera && svelato && !!(L?.incerta || (L?.forse && L.doppia === undefined))
  return <><i className="alone" ref={segno} style={{ '--c': ko ?? undefined } as CSSProperties} aria-hidden /><Quadri q={q} />{presenta && <div className={'presenta' + (capo ? ' capo' : '')} key={giro} style={{ '--sfida': rivale ? TINTE[rivale.tipo] : '#d8432c' } as CSSProperties}><div>{anime && <Sfera />}{capo && <span className="grado">{tr('Gym Leader')}</span>}<h2>{anime ? <Parola t={rivale ? rivale.nome : posto?.tipo === 'palestra' ? tr('In the Gym') : posto?.tipo === 'scuola' ? tr('In class!') : tr('A challenge!')} c={rivale ? TINTE[rivale.tipo] : '#d8432c'} /> : rivale ? rivale.nome : posto?.tipo === 'palestra' ? tr('Gym challenge') : tr('A challenge!')}</h2><p>{capo ? tr('At stake: {0}', inPalio(rivale!)) : rivale ? rivale.ruolo.split(' · ')[0] : posto?.tipo === 'palestra' ? tr('Defends the Gym: the Leader is further in.') : tr('Someone’s eyes met yours.')}</p></div></div>}
    {L && (['suo', 'mio'] as const).flatMap(k => hud[k].map((c, i) => c && <Targa key={k + i} n={c} mia={k === 'mio'} nome={k === 'mio' && !(i && amico) ? chiama(c) : specie(c.id).n} botta={botta === k + i} due={doppia ? i + 1 : 0} />))}<div className="regia" aria-live="polite"><p className="voce">{stato !== 'gioco' ? tr('The 3DS isn’t responding. I’ll pick up as soon as it’s back.') : presenta ? tr('Who will they send out?') : L ? (svelato && voce) || (selvatico ? tr('Something is moving…') : tr('The battle has begun on your 3DS.')) : primo ? tr('{0} walks with you.', primo.nome || specie(primo.id).n) : tr('Waiting for your team.')}</p>
    {presenta && <div className="scelte"><button onClick={() => { suona.tic(); svela() }}>{tr('Already on the field')}</button></div>}
    {L ? <>{vera && davanti.length > 0 && p && <Suggerimenti chi={davanti} p={p} loc={qui} key={[davanti.map(x => x.id + ':' + x.liv), giro, L.gemelli].join()} />}{chiedibile && <div className="scelte"><button className="testo" onClick={() => { suona.tic(); inDoppio(!L.doppia) }}>{L.doppia ? tr('No, it’s not a double battle') : tr('Is it a double battle?')}</button></div>}</> : qui && stato === 'gioco' && <NellErba loc={qui} />}</div></>
}
/** In lotta non si suggerisce niente, come sul 3DS. Se però lo si chiede ad Aralia, racconta punti deboli, colpi e Ball. */
function Suggerimenti({ chi, p, loc }: { chi: Campione[]; p: NonNullable<ReturnType<typeof useDiretta.getState>['partita']>; loc: string | null }) {
  const { momento } = useTempo(), [chiesto, setChiesto] = useState(false), [quale, setQuale] = useState(0), n = chi[quale] ?? chi[0], selvatico = useRegia(r => r.selvatico); if (!chiesto) return <ChiediAralia fai={() => setChiesto(true)} />
  const d = specie(n.id), teme = TIPI.map((_, i) => ({ i, x: efficacia(i, d.t) })).filter(x => x.x > 1).sort((a, b) => b.x - a.x), idee = colpiMigliori(n, p.squadra, 2), ball = selvatico && loc ? ballPer(n, p, loc, momento) : null, b = ball?.v[0]
  return <div className="lezione"><span className="tondo"><Busto u="felice" /></span><div>{chi.length > 1 && <div className="scelte" role="group" aria-label={tr('Against whom')}>{chi.map((x, i) => <button key={i} aria-pressed={x === n} onClick={() => { suona.tic(); setQuale(i) }}>{specie(x.id).n}</button>)}</div>}<p>{idee[0] ? tr('I’d try {0}: {1} {2}', chiamalo(idee[0].c), MOSSE[idee[0].mossa][0], idee[0].colpi === 1 ? tr('should be enough on its own.') : tr('knocks it out in {0} hits.', idee[0].colpi)) : tr('Against {0} you need patience: look at its weak spots.', d.n)}</p>
    <div className="dritte">{teme.length > 0 && <div><small>{tr('Fears')}</small><span className="tipi">{teme.slice(0, 5).map(x => <Tipo key={x.i} t={x.i} />)}</span></div>}
      {idee.slice(1).map(x => <div key={x.c.pid}><small>{tr('Or ')}{chiamalo(x.c)}</small><b>{MOSSE[x.mossa][0]}</b><em>{x.colpi === 1 ? tr('one hit') : tr('{0} hits', x.colpi)}</em></div>)}
      {ball && <div className={ball.preso ? '' : 'manca'}><small>{ball.preso ? tr('You already have it') : tr('You don’t have it yet!')}</small>{b ? <><b><Palla id={b.id} />{OGGETTI[b.id]}</b><em>{Math.max(1, Math.round(b.p * 100))}%</em></> : <b>{tr('No Balls')}</b>}</div>}</div>
    <div className="scelte"><button onClick={() => setChiesto(false)}>{tr('Thanks, I’ve got this')}</button><button onClick={() => { useRegia.setState({ consigli: true }); useVista.getState().vai({ vivo: null, sez: 'diretta' }) }}>{tr('All the advice')}</button></div></div></div>
}
/** Tra l'erba: chi può sbucare qui, adesso, e chi ti manca ancora. */
function NellErba({ loc }: { loc: string }) {
  const m = useM2(), { stagione } = useTempo(), presi = useStato(s => s.presi), vai = useVista(v => v.vai), gente = luogo(loc).m <= m ? chiSbuca(loc, m, stagione) : [], tot = gente.reduce((a, x) => a + x.peso, 0), manca = gente.filter(x => !presi[x.id]).length
  return <>{gente.length > 0 ? <><p>{manca ? tr('Here {0}. As soon as someone appears on the 3DS, you’ll see it here.', manca === 1 ? tr('you’re missing one') : tr('you’re missing {0}', manca)) : tr('You’ve already caught them all here. As soon as a battle starts on the 3DS, you’ll see it here.')}</p><ul className="chi-vive">{[...gente].sort((a, b) => +!!presi[a.id] - +!!presi[b.id] || b.peso - a.peso).slice(0, 9).map(x => <li key={x.id} className={presi[x.id] ? 'preso' : ''} title={specie(x.id).n}><Ritratto id={x.id} modo="vivo" /><small>{Math.max(1, Math.round((x.peso / tot) * 100))}%</small></li>)}</ul></> : <p>{tr('As soon as a battle starts on the 3DS, you’ll see it here.')}</p>}
    <div className="scelte"><button onClick={() => { suona.tic(); vai({ vivo: null }) }}>{tr('Back to the map')}</button></div></>
}
/** L'evoluzione, come merita: luce bianca, un attimo di silenzio, e un Pokémon nuovo. */
function Evolve({ t, da, id, nome }: { t: Teatro; da: number; id: number; nome: string }) {
  const rete = useStato(s => s.immagini), vai = useVista(v => v.vai), [fatto, setFatto] = useState(false), d = specie(id), p = specie(da), chi = nome && nome !== p.n ? nome : p.n
  useEffect(() => { let via = false; t.via(); setFatto(false); const str = innerWidth / innerHeight < 0.8, alto = t.altezza(id) + (d.t.includes(2) ? 0.45 : 0); t.radura(1.7, 1); t.inquadra({ d: Math.max(str ? 8 : 6.4, alto * 3.1), h: 1.5, my: alto * (str ? 0.28 : 0.46), x: 0, mx: 0 }); t.gira(0)
    void (async () => {
      void import('../world/pupazzi').then(x => x.prendiFoglio(id, rete)); const a = await t.entra(da, { rete, modo: 'subito' }); if (via) { t.togli(a); return } verso(da); await t.attendi(1.5); if (via) return
      suona.dentro(); await new Promise<void>(ok => t.fai(3.1, k => { a.p.bianco = Math.min(1, k * 1.5); a.p.g.scale.setScalar(1 + Math.sin(k * k * 58) * 0.09 * k); if (Math.random() < 0.3) t.scoppia((Math.random() - 0.5) * 2.4, 0.1, (Math.random() - 0.5) * 1.4, ['#ffffff', '#ffe48a'], 2, 3.4) }, ok)); if (via) return
      const b = await t.entra(id, { rete, modo: 'subito' }); if (via) { t.togli(b); return } b.p.bianco = 1; t.togli(a); suona.fermata(); t.scoppia(0, alto * 0.5, 0.2, ['#ffffff', '#ffd34d', TINTE[d.t[0]], TINTE[d.t[1] ?? d.t[0]]], 130, 7); setFatto(true); verso(id)
      t.fai(1.2, k => { b.p.bianco = 1 - k; b.p.g.scale.setScalar(0.5 + 0.5 * (1 - Math.pow(1 - k, 3)) + Math.sin(k * Math.PI) * 0.12) }, () => { b.p.bianco = 0; b.p.g.scale.setScalar(1) })
      await t.attendi(9); if (!via && useVista.getState().vivo?.modo === 'evolve') vai({ vivo: null })
    })(); return () => { via = true; t.via() } }, [t, da, id, rete]) // eslint-disable-line react-hooks/exhaustive-deps
  const su = d.s.map((x, i) => x - p.s[i])
  return <div className="regia" aria-live="polite">{fatto ? <><div className="nome-vivo"><h2>{d.n}</h2><div className="tipi">{d.t.map(x => <Tipo key={x} t={x} />)}</div></div><p>{chi}{tr(' evolved into ')}{d.n}!{su.some(x => x > 0) ? tr(' Now it {0} than before.', su.indexOf(Math.max(...su)) === 5 ? tr('is much faster') : su.indexOf(Math.max(...su)) === 0 || su.indexOf(Math.max(...su)) === 2 || su.indexOf(Math.max(...su)) === 4 ? tr('is much tougher') : tr('hits much harder')) : ''}</p><div className="scelte"><button className="primario" onClick={() => vai({ vivo: null, sez: 'pokedex', pkmn: id })}>{tr('Open its page')}</button><button onClick={() => vai({ vivo: { modo: 'vero', id } })}>{tr('How big is it?')}</button><button onClick={() => vai({ vivo: null })}>{tr('Continue')}</button></div></> : <p className="voce">{tr('What’s happening? ')}{chi}{tr(' is evolving…')}</p>}</div>
}
const useM2 = () => useStato(s => (s.libero ? FERMATE.length - 1 : s.m))

function Vero({ t, id }: { t: Teatro; id: number }) {
  const d = specie(id), immagini = useStato(s => s.immagini), [tav, setTav] = useState(false), metri = d.ht / 10, tipo = useRef<Foglio['tipo']>('sigillo')
  useEffect(() => { let via = false; t.via(); const L = innerWidth / innerHeight
    void t.entra(id, { rete: immagini, alto: metri, posa: tav ? 'tavola' : 'davanti', modo: 'cala', x: 0.35 }).then(a => { if (via) { t.togli(a); return } tipo.current = a.p.f.tipo; const w = metri * a.p.f.asp, H = Math.max(1.75, metri + a.base + 0.15), sag = -(0.75 + w * 0.5); t.righello(metri, sag); t.radura(0.6 + w * 0.6, 1); const larg = w / 2 + 0.6 - sag + 0.9, k = L < 0.8 ? 0.93 : 0.611, dist = Math.max(4.6, (H * 1.5) / k, (larg * 1.15) / (k * L)); t.inquadra({ d: dist, h: Math.max(1, H * 0.42), my: H * (L < 0.8 ? 0.2 : 0.4), mx: (w / 2 + 0.6 + sag - 0.8) / 2, x: (w / 2 + sag) / 2 }); verso(id) })
    return () => { via = true; t.via() } }, [t, id, tav, immagini, metri])
  const conf = metri < 0.5 ? tr('It would fit in your arms.') : metri < 1 ? tr('It comes up to about your waist.') : metri < 1.4 ? tr('Almost as tall as you.') : metri < 1.8 ? tr('It looks you in the eye.') : metri < 3 ? tr('You have to look up.') : tr('It’s {0} times your height.', num(metri / 1.5, { minimumFractionDigits: 1, maximumFractionDigits: 1 }))
  return <div className="regia"><div className="nome-vivo"><h2>{d.n}</h2><div className="tipi">{d.t.map(x => <Tipo key={x} t={x} />)}</div><span>{num(metri)} m</span><span>{num(d.w / 10)}{tr(' kg')}</span></div><p>{conf}{tr(' The black outline is you, a meter and a half tall.')}</p>{immagini && <div className="segmenti"><button className={tav ? '' : 'si'} aria-pressed={!tav} onClick={() => setTav(false)}>{tr('Animated pixels')}</button><button className={tav ? 'si' : ''} aria-pressed={tav} onClick={() => setTav(true)}>{tr('Illustration')}</button></div>}</div>
}

function Gruppo({ t }: { t: Teatro }) {
  const sq = useStato(s => s.squadra), rete = useStato(s => s.immagini), k = sq.map(x => x.id).join()
  useEffect(() => { let via = false; t.via(); const stretto = innerWidth / innerHeight < 0.8, ids = k ? k.split(',').map(Number) : [], alti = [...ids].sort((a, b) => t.altezza(b) - t.altezza(a)), meta = Math.floor(ids.length / 2), dietro = alti.slice(0, meta), avanti = alti.slice(meta), fila = ids.map((_, i) => (i % 2 ? dietro[(i - 1) / 2] : avanti[i / 2]))
    void (async () => { for (const [i, id] of fila.entries()) { const x = (i - (fila.length - 1) / 2) * (stretto ? 0.82 : 1.36), a = await t.entra(id, { rete, x: x * (i % 2 ? 1.12 : 1), z: i % 2 ? -1.7 : 0.6, alto: t.altezza(id) * (i % 2 ? 0.9 : 0.74), modo: 'cala', specchio: x > 0.1 }); if (via) { t.togli(a); return } suona.tic(); await t.attendi(0.14); if (via) return } })()
    t.radura(3.4, 0.8); t.inquadra({ d: stretto ? 11.5 : 9.2, h: 1.7, my: stretto ? 0.7 : 1.15, x: 0, mx: 0 })
    return () => { via = true; t.via() } }, [t, k, rete])
  return <div className="regia"><p>{sq.length ? tr('Everyone strike a pose. The camera at the top saves the photo.') : tr('Your party is still empty.')}</p></div>
}

function Lotta({ t, sfida }: { t: Teatro; sfida: Sfida['id'] }) {
  const s = useStato(), sf = SFIDE.find(x => x.id === sfida)!, [psM, setPsM] = useState(100), [psS, setPsS] = useState(100), [im, setIm] = useState(-1), [is, setIs] = useState(-1), [testo, setTesto] = useState(''), [fine, setFine] = useState<Evento | null>(null), [n, setN] = useState(0), svelto = useRef(false)
  const mia: Combattente[] = s.squadra.map(x => ({ id: x.id, liv: x.liv, mosse: x.mosse })), sua: Combattente[] = squadraDi(sfida).map(([id, liv, mosse]) => ({ id, liv, mosse, iv: 25 })), nome = (mio: boolean, i: number) => specie((mio ? mia : sua)[i].id).n
  useEffect(() => { let via = false; t.via(); t.radura(4.6, 0.7); const str = innerWidth / innerHeight < 0.8, X = str ? 1.2 : 1.95; t.inquadra({ d: str ? 12 : 9.6, h: 2.1, my: str ? 0.6 : 1.15, x: 0, mx: 0 }); setFine(null); setIm(-1); setIs(-1); setPsM(100); setPsS(100); setTesto(''); const vivi: (Attore | null)[] = [null, null], salute = mia.map(() => 100), pausa = (x: number) => t.attendi(svelto.current ? x * 0.25 : x)
    void (async () => { for (const e of simula(mia, sua)) { if (via) return
      if (e.k === 'entra') { const v = e.mio ? 0 : 1, c = (e.mio ? mia : sua)[e.i]; if (vivi[v]) t.togli(vivi[v]!); if (e.mio) { setIm(e.i); setPsM(salute[e.i]) } else { setIs(e.i); setPsS(100) } setTesto(e.mio ? tr('Go, {0}!', nome(true, e.i)) : tr('{0} sends out {1}.', sf.nome, nome(false, e.i))); suona.lancia(); const a = await t.entra(c.id, { rete: s.immagini, posa: e.mio ? 'dietro' : 'davanti', x: e.mio ? -X : X, z: e.mio ? 1.1 : -1.6, alto: t.altezza(c.id) * (e.mio ? 0.82 : 1), modo: 'cala' }); if (via) { t.togli(a); return } vivi[v] = a; verso(c.id); await pausa(1.15) }
      if (e.k === 'colpo') { const a = vivi[e.mio ? 0 : 1]!, b = vivi[e.mio ? 1 : 0]!, tipo = e.mossa ? MOSSE[e.mossa][1] : specie((e.mio ? mia : sua)[e.i].id).t[0]; setTesto(tr('{0} uses {1}.', nome(e.mio, e.i), e.mossa ? MOSSE[e.mossa][0] : tr('its best hit')) + (e.eff > 1 ? tr(' It’s super effective!') : e.eff < 1 ? tr(' It’s not very effective…') : '')); const fatto = t.attacca(a, b, tipo, Math.min(1, e.d / 100)); await t.attendi(0.3); if (via) return; suona.colpo(); if (e.mio) setPsS(e.ps); else { salute[e.j] = e.ps; setPsM(e.ps) } await fatto; await pausa(1.05) }
      if (e.k === 'ko') { const v = e.mio ? 0 : 1; setTesto(tr('{0} can’t go on.', nome(e.mio, e.i))); suona.no(); if (vivi[v]) await t.esausto(vivi[v]!); vivi[v] = null; await pausa(0.7) }
      if (e.k === 'fine') { setFine(e); setTesto(''); if (e.vince) { suona.fermata(); t.scoppia(-X, 2.6, 1, ['#ffd34d', '#ffffff', '#ff8fb0', '#8fd0ff'], 110, 6) } } } })()
    return () => { via = true; t.via() } }, [t, sfida, n]) // eslint-disable-line react-hooks/exhaustive-deps
  const Ps = (mio: boolean, i: number, v: number) => i < 0 ? null : <div key={(mio ? 'm' : 's') + i} className={'targa stato ' + (mio ? 'mia' : 'sua')}><b>{nome(mio, i)}</b><small>{tr('Lv. ')}{(mio ? mia : sua)[i].liv}</small><div className="ps"><i style={{ transform: `scaleX(${v / 100})` }} className={v < 25 ? 'poco' : v < 50 ? 'meta' : ''} /></div><span className="palline" aria-hidden>{(mio ? mia : sua).map((_, k) => <i key={k} className={k === i ? 'su' : ''} />)}</span></div>
  if (!mia.length) return <div className="regia"><p>{tr('You need a team to try the challenge.')}</p></div>
  return <>{Ps(false, is, psS)}{Ps(true, im, psM)}<div className="regia" aria-live="polite">{fine?.k === 'fine' ? <><h2>{fine.vince ? tr('You can do it') : fine.vince === null ? tr('Nobody comes out on top') : tr('For now the winner is ') + sf.nome}</h2><p>{fine.vince ? (fine.restano === 1 ? tr('Only one is left standing: bring a few Potions.') : tr('{0} are left standing.', fine.restano)) : fine.vince === null ? tr('Your moves aren’t enough to finish the battle. Change a few moves.') : tr('Train your team or try a different type: you’ll find advice on the challenge’s page.')}{tr(' It’s an estimate with average damage, without items or status moves.')}</p><div className="scelte"><button className="primario" onClick={() => setN(n + 1)}>{tr('Try again')}</button></div></> : <><p className="voce">{testo || tr('The battle is about to begin…')}</p><div className="scelte"><button onClick={() => { svelto.current = !svelto.current; setTesto(x => x + ' ') }} aria-pressed={svelto.current}>{svelto.current ? tr('Normal pace') : tr('Faster')}</button></div></>}</div></>
}
