// Dal vivo: la regia delle scene ad altezza d'occhi.
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Vivo as Teatro, biomaDi, type Attore, type Scenario } from '../world/vivo'
import type { Foglio } from '../world/pupazzi'
import { FERMATE } from '../data/fermate'
import { luogo } from '../data/luoghi'
import { SFIDE, squadraDi, type Sfida } from '../data/sfide'
import { MOSSE, specie, type Abitante } from '../lib/dati'
import { cattura, type Combattente } from '../lib/lotta'
import { simula, type Evento } from '../lib/duello'
import { urlVerso } from '../lib/immagini'
import { useStato, useTempo, useVista, type Vivo as Scelta } from '../lib/stato'
import { NOMI_METEO, NOMI_MOMENTO, STAGIONI, meteoDi } from '../lib/tempo'
import { suona } from '../lib/suoni'
import { useDiretta } from '../lib/diretta'
import { Ritratto, Tipo, TINTE } from './base'
import { Palla } from './palla'
import { capoDi, Interno } from './Interno'
import { doveE, NOMI_POSTO, useEdifici } from '../lib/edifici'
import { Busto } from './Aralia'
import { ChiediAralia } from './Chiedi'
import { aspettoDi } from '../data/sfidanti'
import type { Figura } from '../world/gente'
import { catturato, chiudi, svela, useRegia } from './regista'
import { chiSbuca } from './sbuca'
import { ballPer, chiamalo, colpiMigliori } from '../lib/consigli'
import { efficacia } from '../lib/lotta'
import { OGGETTI } from '../lib/borsa'
import { TIPI } from '../lib/dati'

const verso = (id: number) => { const s = useStato.getState(); if (s.immagini && s.audio) { const a = new Audio(urlVerso(id)); a.volume = 0.35; a.play().catch(() => {}) } }
export default function Vivo({ scelta }: { scelta: Scelta }) {
  const tela = useRef<HTMLCanvasElement>(null), [t, setT] = useState<Teatro | null>(null), [senza, setSenza] = useState(false), vai = useVista(v => v.vai), calmo = useStato(s => s.calmo), effetti = useStato(s => s.effetti), tempo = useTempo()
  const imparati = useEdifici(e => e.imparati), dentro = scelta.modo === 'interno' ? doveE(scelta.mappa, imparati) : null
  const quaggiu = useDiretta(d => d.luogo), loc = dentro ? dentro.loc : scelta.modo === 'incontro' || scelta.modo === 'gruppo' ? scelta.loc : scelta.modo === 'lotta' ? SFIDE.find(x => x.id === scelta.sfida)!.luogo : (scelta.modo === 'diretta' || scelta.modo === 'evolve') && quaggiu ? quaggiu : FERMATE[useStato.getState().m].luogo, l = luogo(loc)
  const manuale = useStato(s => s.meteo), meteo = manuale ?? meteoDi(loc, tempo.stagione, tempo.ora)
  useEffect(() => { let w: Teatro; try { w = new Teatro(tela.current!, calmo, effetti) } catch { setSenza(true); return } w.misura(); w.suTuono = suona.tuono; const ro = new ResizeObserver(() => w.misura()); ro.observe(tela.current!.parentElement!); if (import.meta.env.DEV) Object.assign(window, { __vivo: w }); setT(w); return () => { ro.disconnect(); w.chiudi(); setT(null) } }, [calmo, effetti])
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') vai({ vivo: null }) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [vai])
  const rivale = useRegia(r => r.rivale), sf = scelta.modo === 'lotta' ? SFIDE.find(x => x.id === scelta.sfida)! : scelta.modo === 'diretta' ? rivale : null
  const sp = dentro?.tipo === 'palestra' ? capoDi(loc, useStato.getState().starter) : null, arena = !!sp || (!!sf && !!sf.premio?.startsWith('Medaglia')) // i rivali sfidano dove si trovano, non in palestra
  const scen: Scenario = { bioma: arena ? 'palestra' : biomaDi(l), loc, posto: dentro ? dentro.tipo ?? 'casa' : undefined, tipo: (sp ?? sf)?.tipo, stagione: tempo.stagione, momento: tempo.momento, meteo, seme: [...loc].reduce((a, c) => a + c.charCodeAt(0), 0) }
  const chiave = [scen.bioma, scen.tipo, scen.stagione, scen.momento, scen.meteo, scen.seme, scen.posto].join()
  useEffect(() => { t?.prepara(scen) }, [t, chiave]) // eslint-disable-line react-hooks/exhaustive-deps
  const casa = useRef<HTMLDivElement>(null); useEffect(() => { if (!t || !casa.current) return; const ro = new ResizeObserver(() => { const h = casa.current?.querySelector<HTMLElement>('.regia')?.offsetHeight ?? 0; t.margine = h; casa.current?.style.setProperty('--regia', h + 'px') }), mo = new MutationObserver(() => { const e = casa.current?.querySelector('.regia'); if (e) ro.observe(e) }); mo.observe(casa.current, { childList: true, subtree: true }); const e = casa.current.querySelector('.regia'); if (e) ro.observe(e); return () => { ro.disconnect(); mo.disconnect() } }, [t])
  const scatta = async () => { const b = await t!.foto(); if (!b) return; suona.foglio(); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `unima-${loc}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000) }
  return <div className="dalvivo" ref={casa} role="dialog" aria-modal="true" aria-label={'Dal vivo: ' + l.n}><div className="palco"><canvas ref={tela} aria-hidden /></div>
    <header><div className="targa insegna"><b>{sf ? sf.nome : dentro ? (dentro.tipo ? NOMI_POSTO[dentro.tipo] : 'Un posto nuovo') : l.n}</b><span>{dentro ? l.n + ' · ' : ''}{STAGIONI[tempo.stagione]}, {NOMI_MOMENTO[tempo.momento].toLowerCase()}, {NOMI_METEO[meteo].toLowerCase()}</span></div><div className="comandi"><button onClick={scatta} disabled={!t} aria-label="Scatta una foto"><svg viewBox="0 0 20 20" aria-hidden><path d="M2 6h4l1.5-2h5L14 6h4v10H2z" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="10" cy="11" r="3" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg></button><button autoFocus onClick={() => vai({ vivo: null })} aria-label="Esci dalla scena">✕</button></div></header>
    {scelta.modo === 'diretta' && scelta.sola && !calmo && <i className="lampo" aria-hidden />}{senza && <div className="regia"><p>Questo dispositivo non riesce a mostrare le scene in 3D.</p></div>}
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
  if (!gente.length) return <div className="regia"><p>Qui non ci sono Pokémon selvatici da incontrare, per ora.</p></div>
  const d = chi && specie(chi.id), p = d ? cattura(d.c, ps, 1, 1) : 0
  const lancia = async () => { const a = att.current; if (!a || !d) return; const g = giro.current; setFase('lancio'); setDetto('Vai…'); const q = Math.pow(p, 1 / 3); let n = 0; while (n < 3 && Math.random() < q) n++; const ok = n === 3
    await t.lancia(a, ok ? 3 : n, ok, k => suona[k]()); if (g !== giro.current) return; if (ok) { setFase('preso'); setDetto('') } else { setFase('ecco'); setDetto(['Si è liberato subito!', 'Un’oscillazione e via!', 'Per un soffio!'][n]) } }
  const colpisci = async () => { const a = att.current; if (!a) return; setPs(x => Math.max(0.08, x * 0.5)); suona.colpo(); t.scoppia(0, a.p.alto * 0.5, 0.2, ['#ffffff', '#ffd34d'], 26, 4); t.fai(0.4, k => { a.p.g.position.x = Math.sin(k * 40) * 0.12 * (1 - k); a.p.bianco = Math.max(0, 0.9 - k * 3) }, () => { a.p.g.position.x = 0; a.p.bianco = 0 }) }
  return <div className="regia" aria-live="polite">{!chi || !d ? <p className="voce">{mare ? 'Qualcosa increspa l’acqua…' : ['grotta', 'cristalli', 'rovina', 'torre'].includes(biomaDi(luogo(loc))) ? 'Un’ombra si muove…' : 'Qualcosa si muove nell’erba…'}</p> : fase === 'preso' ? <><h2>{d.n}, preso!</h2><p>Qui è solo per gioco. Se l’hai catturato anche sulla cartuccia, segnalo.</p><div className="scelte">{!s.presi[chi.id] && <button className="primario" onClick={() => { suona.apri(); s.scambia('presi', chi.id) }}>Segna come preso</button>}<button onClick={() => void cerca()}>Cerca ancora</button></div></> : <>
    <div className="nome-vivo"><h2>{d.n}</h2><div className="tipi">{d.t.map(x => <Tipo key={x} t={x} />)}</div><span>Lv. {chi.liv}</span><span>{Math.max(1, Math.round((chi.peso / tot) * 100))}% degli incontri qui</span>{s.presi[chi.id] && <span>Già preso</span>}</div>
    <div className="ps" role="meter" aria-label="Punti salute" aria-valuenow={Math.round(ps * 100)}><i style={{ transform: `scaleX(${ps})` }} className={ps < 0.25 ? 'poco' : ps < 0.5 ? 'meta' : ''} /></div>
    <p>{detto || `Con una Ball normale hai il ${Math.max(1, Math.round(p * 100))}% di probabilità.`}</p>
    <div className="scelte"><button className="primario" disabled={fase !== 'ecco'} onClick={() => void lancia()}>Lancia</button><button disabled={fase !== 'ecco' || ps <= 0.1} onClick={() => void colpisci()}>Indebolisci</button><button disabled={fase === 'lancio'} onClick={() => void cerca()}>Cerca ancora</button><button disabled={fase === 'lancio'} onClick={() => vai({ vivo: null, sez: 'pokedex', pkmn: chi.id })}>Apri la scheda</button></div></>}</div>
}
const Targa = ({ n, mia, nome }: { n: { id: number; ps: number; psMax: number; liv: number }; mia: boolean; nome: string }) => { const v = n.psMax ? n.ps / n.psMax : 0; return <div className={'targa stato ' + (mia ? 'mia' : 'sua')} style={{ borderColor: TINTE[specie(n.id).t[0]] }}><b>{nome}</b><small>Lv. {n.liv}</small><div className="ps"><i style={{ transform: `scaleX(${v})` }} className={v < 0.2 ? 'poco' : v < 0.5 ? 'meta' : ''} /></div>{mia && <span className="numeri">{n.ps}/{n.psMax}</span>}</div> }
/** La lotta vera, mentre succede sul 3DS. Quando non si lotta, il primo della squadra passeggia nel posto in cui sei. */
function Diretta({ t }: { t: Teatro }) {
  const p = useDiretta(d => d.partita), vera = useDiretta(d => d.lotta), qui = useDiretta(d => d.luogo), stato = useDiretta(d => d.stato), rete = useStato(s => s.immagini), eroe = useStato(s => s.eroe), str = innerWidth / innerHeight < 0.8, X = str ? 1.2 : 1.95
  const selvatico = useRegia(r => r.selvatico), rivale = useRegia(r => r.rivale), svelato = useRegia(r => r.svelato), posto = useRegia(r => r.posto)
  // la lotta resta in scena un momento anche dopo la fine, per raccontare com'è andata
  const [L, setL] = useState(vera), [accesa, setAccesa] = useState(!!vera), [giro, setGiro] = useState(0); if (vera && vera !== L) setL(vera); if (!!vera !== accesa) { setAccesa(!!vera); if (vera) setGiro(giro + 1) }
  const primo = p?.squadra.find(c => !c.uovo && c.ps > 0), io = L ? (svelato ? L.mio[0] ?? null : null) : primo ? { id: primo.id, ps: primo.ps, psMax: primo.psMax, liv: primo.liv } : null, lui = L && svelato ? L.suo[0] ?? null : null, persona = !!L && !selvatico
  const mio = useRef<{ k: string; a: Attore } | null>(null), suo = useRef<{ k: string; a: Attore } | null>(null), psM = useRef(0), psS = useRef(0), livello = useRef(''), chi = useRef<{ lui: Figura; io: Figura } | null>(null), [voce, setVoce] = useState(''), nomeMio = io && ((p?.squadra.find(c => c.id === io.id && c.psMax === io.psMax) ?? p?.squadra.find(c => c.id === io.id))?.nome || specie(io.id).n)
  const kM = io ? [io.id, !!L, giro, L?.gemelli?.[0] ?? 0].join() : '', kS = lui ? [lui.id, lui.psMax, lui.liv, giro, L?.gemelli?.[1] ?? 0].join() : ''
  useEffect(() => { t.via(); t.radura(L ? 4.6 : 1.2, L ? 0.7 : 1); t.inquadra(L ? { d: str ? 12 : 9.6, h: 2.1, my: str ? 0.6 : 1.15, x: 0, mx: 0 } : { d: str ? 8 : 6.6, h: 1.4, my: str ? 0.4 : 0.9, x: 0, mx: 0 }); return () => { t.via(); mio.current = suo.current = chi.current = null } }, [t, !L]) // eslint-disable-line react-hooks/exhaustive-deps
  // chi sfida arriva di persona; quando manda in campo qualcuno fa un passo indietro
  const LUI = str ? [2.3, -3.3] : [3.75, -3.2], IO = str ? [-1.75, 0.2] : [-3.7, 0.5]
  useEffect(() => { if (!persona || !L) return; const n = L.suo[0], gia = useRegia.getState().svelato, a = gia ? LUI : [str ? 0.75 : 1.25, -1.5], b = gia ? IO : [str ? -0.85 : -1.6, 1], f = t.ospite(aspettoDi(rivale?.id ?? null, (n?.id ?? 0) + (n?.liv ?? 0) * 3), gia ? a[0] : a[0] + 2.4, gia ? a[1] : a[1] - 1.6, -0.45), g = t.ospite(eroe ?? 'm', gia ? b[0] : b[0] - 1.8, gia ? b[1] : b[1] + 1.4, Math.PI - 0.5); f.g.scale.setScalar(str ? 0.95 : 1.12); g.g.scale.setScalar(str ? 0.85 : 1); chi.current = { lui: f, io: g }
    if (!gia) { suona.apri(); void t.passeggia(f, a[0], a[1], -0.35).then(() => { f.saluto = 1.6 }); void t.passeggia(g, b[0], b[1], Math.PI - 0.55); t.inquadra({ d: str ? 9.5 : 7.6, h: 1.7, my: str ? 0.5 : 1.05 }) }
    return () => { f.butta(); g.butta(); chi.current = null } }, [t, persona, giro, rivale?.id, eroe]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const c = chi.current; if (!L || !svelato || !c) return; t.inquadra({ d: str ? 12 : 9.6, h: 2.1, my: str ? 0.6 : 1.15 }); c.lui.saluto = 0.7; void t.passeggia(c.lui, LUI[0], LUI[1], -0.6, 3.4); void t.passeggia(c.io, IO[0], IO[1], Math.PI - 0.9, 3.4) }, [svelato, giro]) // eslint-disable-line react-hooks/exhaustive-deps
  const entra = (r: typeof mio, k: string, id: number, x: number, z: number, o: { posa?: 'dietro'; alto: number; modo?: 'balzo' | 'cala' }) => { let via = false; if (r.current) { t.togli(r.current.a); r.current = null } if (!k) return () => {}; suona.lancia(); void t.entra(id, { rete, x, z, modo: 'cala', ...o }).then(a => { if (via) { t.togli(a); return } r.current = { k, a }; verso(id) }); return () => { via = true } }
  useEffect(() => { if (!io) return; psM.current = io.ps; livello.current = io.id + ':' + io.liv; return entra(mio, kM, io.id, L ? -X : 0, L ? 1.1 : 0, L ? { posa: 'dietro', alto: t.altezza(io.id) * 0.82 } : { alto: t.altezza(io.id) }) }, [t, kM, rete]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!io || !L) return; const [id, liv] = livello.current.split(':').map(Number); livello.current = io.id + ':' + io.liv; if (id !== io.id || io.liv !== liv + 1) return; setVoce(`${nomeMio} sale al livello ${io.liv}!`); suona.fermata(); if (mio.current) t.festa(mio.current.a, ['#ffd34d', '#ffffff', '#8fd0ff'], 40) }, [io?.liv]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!lui) { if (suo.current) { t.togli(suo.current.a); suo.current = null } return } psS.current = lui.ps; setVoce(selvatico ? `Un ${specie(lui.id).n} selvatico!` : rivale ? `${rivale.nome} manda in campo ${specie(lui.id).n}!` : `Ecco ${specie(lui.id).n}!`); if (selvatico) suona.fruscio(); if (chi.current) chi.current.lui.saluto = 0.6; return entra(suo, kS, lui.id, X, -1.6, { alto: t.altezza(lui.id), modo: selvatico ? 'balzo' : 'cala' }) }, [t, kS, rete]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const q = psS.current - (lui?.ps ?? 0); if (!lui || !io) return; psS.current = lui.ps; const a = mio.current?.a, b = suo.current?.a; if (q <= 0 || !b) return; setVoce(`${nomeMio} colpisce: ${Math.round((q / lui.psMax) * 100)}% in meno.`); const ko = lui.ps === 0, fine = async () => { suona.colpo(); if (a) await t.attacca(a, b, specie(io.id).t[0], Math.min(1, q / lui.psMax)); if (ko && suo.current?.a === b) { suo.current = null; await t.esausto(b); setVoce(`${specie(lui.id).n} è esausto!`) } }; void fine() }, [lui?.ps]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const q = psM.current - (io?.ps ?? 0); if (!io || !lui) return; psM.current = io.ps; const a = suo.current?.a, b = mio.current?.a; if (q <= 0 || !b) return; setVoce(`${specie(lui.id).n} colpisce ${nomeMio}.`); const ko = io.ps === 0; void (async () => { suona.colpo(); if (a) await t.attacca(a, b, specie(lui.id).t[0], Math.min(1, q / io.psMax)); if (ko && mio.current?.a === b) { mio.current = null; await t.esausto(b) } })() }, [io?.ps]) // eslint-disable-line react-hooks/exhaustive-deps
  // com'è finita: preso, sconfitto o scappato. Poi la scena si congeda da sola, e il riepilogo arriva sulla mappa
  useEffect(() => {
    useRegia.setState({ occupata: !!L }); if (vera || !L) return
    let via = false; const n = L.suo[0], resto = (ms: number) => new Promise<void>(ok => setTimeout(ok, ms)), nome = n ? specie(n.id).n : '', ko = !!p && p.squadra.some(c => !c.uovo) && p.squadra.every(c => c.uovo || !c.ps)
    void (async () => {
      if (ko) { setVoce('La squadra non ce la fa più. Al Centro Pokémon torneranno in forze.'); await resto(2600) }
      else if (n && n.ps > 0) {
        for (let i = 0; i < 6 && !via && !catturato(n.id); i++) await resto(400) // il Pokédex e la squadra arrivano un attimo dopo
        if (via) return; const a = suo.current?.a
        if (catturato(n.id)) { setVoce('Lanci la Ball…'); if (a) { suo.current = null; await Promise.race([t.lancia(a, 3, true, k => suona[k]()), resto(9000)]) } if (via) return; setVoce(`Preso! ${nome} viaggia con te.`); await resto(1300) }
        else { setVoce(selvatico ? `${nome} torna tra l’erba.` : 'La lotta è finita.'); if (a && selvatico) { suo.current = null; suona.fruscio(); t.fai(0.7, k => { a.p.g.position.x = a.x + k * k * 5; a.p.opaco(1 - k) }, () => t.togli(a)) } await resto(1500) }
      } else { const b = mio.current?.a; setVoce(rivale ? `Hai vinto contro ${rivale.nome}!` : 'Hai vinto!'); suona.apri(); if (chi.current) chi.current.io.saluto = 2; if (b) { t.festa(b); t.scoppia(b.x, 2, b.z, ['#ffd34d', '#ffffff', '#8fd0ff'], 60, 5) } await resto(2300) }
      if (via) return; useRegia.setState({ occupata: false }); chiudi(); setL(null) // se la scena l'aveva aperta chi gioca, resta aperta
    })(); return () => { via = true }
  }, [vera, !L]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { useRegia.setState({ occupata: false }) }, [])
  // nell'erba si aspetta: ogni tanto qualcosa si muove
  useEffect(() => { if (L) return; const g = setInterval(() => { if (document.hidden) return; const x = (Math.random() < 0.5 ? -1 : 1) * (1.6 + Math.random() * 1.8), z = -1 + Math.random() * 1.6; suona.fruscio(); t.fai(0.9, k => t.fruscio(x, z, Math.sin(k * Math.PI))) }, 5200); return () => clearInterval(g) }, [t, !L]) // eslint-disable-line react-hooks/exhaustive-deps
  const presenta = persona && !svelato && !!vera
  return <>{presenta && <div className="presenta" key={giro} style={{ '--sfida': rivale ? TINTE[rivale.tipo] : '#d8432c' } as CSSProperties}><div><h2>{rivale ? rivale.nome : posto?.tipo === 'palestra' ? 'Sfida in palestra' : 'Una sfida!'}</h2><p>{rivale ? rivale.ruolo.split(' · ')[0] : 'Qualcuno ti ha incrociato lo sguardo.'}</p></div></div>}
    {L && lui && <Targa n={lui} mia={false} nome={specie(lui.id).n} />}{L && io && <Targa n={io} mia nome={nomeMio!} />}<div className="regia" aria-live="polite"><p className="voce">{stato !== 'gioco' ? 'Il 3DS non risponde. Riprendo appena torna.' : presenta ? 'Chi manderà in campo?' : L ? (svelato && voce) || (selvatico ? 'Qualcosa si muove…' : 'La lotta è cominciata sul tuo 3DS.') : io ? `${nomeMio} cammina con te.` : 'Aspetto la tua squadra.'}</p>
    {presenta && <div className="scelte"><button onClick={() => { suona.tic(); svela() }}>È già in campo</button></div>}
    {L ? vera && lui && lui.ps > 0 && p && <Suggerimenti n={lui} p={p} loc={qui} key={kS} /> : qui && stato === 'gioco' && <NellErba loc={qui} />}</div></>
}
/** In lotta non si suggerisce niente, come sul 3DS. Se però lo si chiede ad Aralia, racconta punti deboli, colpi e Ball. */
function Suggerimenti({ n, p, loc }: { n: { id: number; ps: number; psMax: number; liv: number }; p: NonNullable<ReturnType<typeof useDiretta.getState>['partita']>; loc: string | null }) {
  const { momento } = useTempo(), [chiesto, setChiesto] = useState(false), selvatico = useRegia(r => r.selvatico); if (!chiesto) return <ChiediAralia fai={() => setChiesto(true)} />
  const d = specie(n.id), teme = TIPI.map((_, i) => ({ i, x: efficacia(i, d.t) })).filter(x => x.x > 1).sort((a, b) => b.x - a.x), idee = colpiMigliori(n, p.squadra, 2), ball = selvatico && loc ? ballPer(n, p, loc, momento) : null, b = ball?.v[0]
  return <div className="lezione"><span className="tondo"><Busto u="felice" /></span><div><p>{idee[0] ? `Io proverei con ${chiamalo(idee[0].c)}: ${MOSSE[idee[0].mossa][0]} ${idee[0].colpi === 1 ? 'dovrebbe bastare da sola.' : `lo mette a terra in ${idee[0].colpi} colpi.`}` : `Contro ${d.n} serve pazienza: guarda i suoi punti deboli.`}</p>
    <div className="dritte">{teme.length > 0 && <div><small>Teme</small><span className="tipi">{teme.slice(0, 5).map(x => <Tipo key={x.i} t={x.i} />)}</span></div>}
      {idee.slice(1).map(x => <div key={x.c.pid}><small>Oppure {chiamalo(x.c)}</small><b>{MOSSE[x.mossa][0]}</b><em>{x.colpi === 1 ? 'un colpo' : x.colpi + ' colpi'}</em></div>)}
      {ball && <div className={ball.preso ? '' : 'manca'}><small>{ball.preso ? 'Ce l’hai già' : 'Non ce l’hai ancora!'}</small>{b ? <><b><Palla id={b.id} />{OGGETTI[b.id]}</b><em>{Math.max(1, Math.round(b.p * 100))}%</em></> : <b>Nessuna Ball</b>}</div>}</div>
    <div className="scelte"><button onClick={() => setChiesto(false)}>Grazie, faccio io</button><button onClick={() => { useRegia.setState({ consigli: true }); useVista.getState().vai({ vivo: null, sez: 'diretta' }) }}>Tutti i consigli</button></div></div></div>
}
/** Tra l'erba: chi può sbucare qui, adesso, e chi ti manca ancora. */
function NellErba({ loc }: { loc: string }) {
  const m = useM2(), { stagione } = useTempo(), presi = useStato(s => s.presi), vai = useVista(v => v.vai), gente = luogo(loc).m <= m ? chiSbuca(loc, m, stagione) : [], tot = gente.reduce((a, x) => a + x.peso, 0), manca = gente.filter(x => !presi[x.id]).length
  return <>{gente.length > 0 ? <><p>{manca ? `Qui ${manca === 1 ? 'te ne manca uno' : `te ne mancano ${manca}`}. Appena sbuca qualcuno sul 3DS, lo vedi qui.` : 'Qui li hai già presi tutti. Appena comincia una lotta sul 3DS, la vedi qui.'}</p><ul className="chi-vive">{[...gente].sort((a, b) => +!!presi[a.id] - +!!presi[b.id] || b.peso - a.peso).slice(0, 9).map(x => <li key={x.id} className={presi[x.id] ? 'preso' : ''} title={specie(x.id).n}><Ritratto id={x.id} modo="vivo" /><small>{Math.max(1, Math.round((x.peso / tot) * 100))}%</small></li>)}</ul></> : <p>Appena comincia una lotta sul 3DS, la vedi qui.</p>}
    <div className="scelte"><button onClick={() => { suona.tic(); vai({ vivo: null }) }}>Torna alla mappa</button></div></>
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
  return <div className="regia" aria-live="polite">{fatto ? <><div className="nome-vivo"><h2>{d.n}</h2><div className="tipi">{d.t.map(x => <Tipo key={x} t={x} />)}</div></div><p>{chi} si è evoluto in {d.n}!{su.some(x => x > 0) ? ` Adesso ${su.indexOf(Math.max(...su)) === 5 ? 'corre' : su.indexOf(Math.max(...su)) === 0 || su.indexOf(Math.max(...su)) === 2 || su.indexOf(Math.max(...su)) === 4 ? 'resiste' : 'colpisce'} molto di più.` : ''}</p><div className="scelte"><button className="primario" onClick={() => vai({ vivo: null, sez: 'pokedex', pkmn: id })}>Apri la sua scheda</button><button onClick={() => vai({ vivo: { modo: 'vero', id } })}>Quanto è grande?</button><button onClick={() => vai({ vivo: null })}>Continua</button></div></> : <p className="voce">Che succede? {chi} si sta evolvendo…</p>}</div>
}
const useM2 = () => useStato(s => (s.libero ? FERMATE.length - 1 : s.m))

function Vero({ t, id }: { t: Teatro; id: number }) {
  const d = specie(id), immagini = useStato(s => s.immagini), [tav, setTav] = useState(false), metri = d.ht / 10, tipo = useRef<Foglio['tipo']>('sigillo')
  useEffect(() => { let via = false; t.via(); const L = innerWidth / innerHeight
    void t.entra(id, { rete: immagini, alto: metri, posa: tav ? 'tavola' : 'davanti', modo: 'cala', x: 0.35 }).then(a => { if (via) { t.togli(a); return } tipo.current = a.p.f.tipo; const w = metri * a.p.f.asp, H = Math.max(1.75, metri + a.base + 0.15), sag = -(0.75 + w * 0.5); t.righello(metri, sag); t.radura(0.6 + w * 0.6, 1); const larg = w / 2 + 0.6 - sag + 0.9, k = L < 0.8 ? 0.93 : 0.611, dist = Math.max(4.6, (H * 1.5) / k, (larg * 1.15) / (k * L)); t.inquadra({ d: dist, h: Math.max(1, H * 0.42), my: H * (L < 0.8 ? 0.2 : 0.4), mx: (w / 2 + 0.6 + sag - 0.8) / 2, x: (w / 2 + sag) / 2 }); verso(id) })
    return () => { via = true; t.via() } }, [t, id, tav, immagini, metri])
  const conf = metri < 0.5 ? 'Ti starebbe in braccio.' : metri < 1 ? 'Ti arriva più o meno alla vita.' : metri < 1.4 ? 'Quasi alla tua altezza.' : metri < 1.8 ? 'Ti guarda negli occhi.' : metri < 3 ? 'Devi alzare lo sguardo.' : `È ${(metri / 1.5).toFixed(1).replace('.', ',')} volte te.`
  return <div className="regia"><div className="nome-vivo"><h2>{d.n}</h2><div className="tipi">{d.t.map(x => <Tipo key={x} t={x} />)}</div><span>{String(metri).replace('.', ',')} m</span><span>{String(d.w / 10).replace('.', ',')} kg</span></div><p>{conf} La sagoma nera sei tu, alta un metro e mezzo.</p>{immagini && <div className="segmenti"><button className={tav ? '' : 'si'} aria-pressed={!tav} onClick={() => setTav(false)}>Pixel animati</button><button className={tav ? 'si' : ''} aria-pressed={tav} onClick={() => setTav(true)}>Illustrazione</button></div>}</div>
}

function Gruppo({ t }: { t: Teatro }) {
  const sq = useStato(s => s.squadra), rete = useStato(s => s.immagini), k = sq.map(x => x.id).join()
  useEffect(() => { let via = false; t.via(); const stretto = innerWidth / innerHeight < 0.8, ids = k ? k.split(',').map(Number) : [], alti = [...ids].sort((a, b) => t.altezza(b) - t.altezza(a)), meta = Math.floor(ids.length / 2), dietro = alti.slice(0, meta), avanti = alti.slice(meta), fila = ids.map((_, i) => (i % 2 ? dietro[(i - 1) / 2] : avanti[i / 2]))
    void (async () => { for (const [i, id] of fila.entries()) { const x = (i - (fila.length - 1) / 2) * (stretto ? 0.82 : 1.36), a = await t.entra(id, { rete, x: x * (i % 2 ? 1.12 : 1), z: i % 2 ? -1.7 : 0.6, alto: t.altezza(id) * (i % 2 ? 0.9 : 0.74), modo: 'cala', specchio: x > 0.1 }); if (via) { t.togli(a); return } suona.tic(); await t.attendi(0.14); if (via) return } })()
    t.radura(3.4, 0.8); t.inquadra({ d: stretto ? 11.5 : 9.2, h: 1.7, my: stretto ? 0.7 : 1.15, x: 0, mx: 0 })
    return () => { via = true; t.via() } }, [t, k, rete])
  return <div className="regia"><p>{sq.length ? 'Tutti in posa. La macchina fotografica in alto salva la foto.' : 'La squadra è ancora vuota.'}</p></div>
}

function Lotta({ t, sfida }: { t: Teatro; sfida: Sfida['id'] }) {
  const s = useStato(), sf = SFIDE.find(x => x.id === sfida)!, [psM, setPsM] = useState(100), [psS, setPsS] = useState(100), [im, setIm] = useState(-1), [is, setIs] = useState(-1), [testo, setTesto] = useState(''), [fine, setFine] = useState<Evento | null>(null), [n, setN] = useState(0), svelto = useRef(false)
  const mia: Combattente[] = s.squadra.map(x => ({ id: x.id, liv: x.liv, mosse: x.mosse })), sua: Combattente[] = squadraDi(sfida).map(([id, liv, mosse]) => ({ id, liv, mosse, iv: 25 })), nome = (mio: boolean, i: number) => specie((mio ? mia : sua)[i].id).n
  useEffect(() => { let via = false; t.via(); t.radura(4.6, 0.7); const str = innerWidth / innerHeight < 0.8, X = str ? 1.2 : 1.95; t.inquadra({ d: str ? 12 : 9.6, h: 2.1, my: str ? 0.6 : 1.15, x: 0, mx: 0 }); setFine(null); setIm(-1); setIs(-1); setPsM(100); setPsS(100); setTesto(''); const vivi: (Attore | null)[] = [null, null], salute = mia.map(() => 100), pausa = (x: number) => t.attendi(svelto.current ? x * 0.25 : x)
    void (async () => { for (const e of simula(mia, sua)) { if (via) return
      if (e.k === 'entra') { const v = e.mio ? 0 : 1, c = (e.mio ? mia : sua)[e.i]; if (vivi[v]) t.togli(vivi[v]!); if (e.mio) { setIm(e.i); setPsM(salute[e.i]) } else { setIs(e.i); setPsS(100) } setTesto(e.mio ? `Vai, ${nome(true, e.i)}!` : `${sf.nome} manda in campo ${nome(false, e.i)}.`); suona.lancia(); const a = await t.entra(c.id, { rete: s.immagini, posa: e.mio ? 'dietro' : 'davanti', x: e.mio ? -X : X, z: e.mio ? 1.1 : -1.6, alto: t.altezza(c.id) * (e.mio ? 0.82 : 1), modo: 'cala' }); if (via) { t.togli(a); return } vivi[v] = a; verso(c.id); await pausa(1.15) }
      if (e.k === 'colpo') { const a = vivi[e.mio ? 0 : 1]!, b = vivi[e.mio ? 1 : 0]!, tipo = e.mossa ? MOSSE[e.mossa][1] : specie((e.mio ? mia : sua)[e.i].id).t[0]; setTesto(`${nome(e.mio, e.i)} usa ${e.mossa ? MOSSE[e.mossa][0] : 'il suo colpo migliore'}.` + (e.eff > 1 ? ' È superefficace!' : e.eff < 1 ? ' Non è molto efficace…' : '')); const fatto = t.attacca(a, b, tipo, Math.min(1, e.d / 100)); await t.attendi(0.3); if (via) return; suona.colpo(); if (e.mio) setPsS(e.ps); else { salute[e.j] = e.ps; setPsM(e.ps) } await fatto; await pausa(1.05) }
      if (e.k === 'ko') { const v = e.mio ? 0 : 1; setTesto(`${nome(e.mio, e.i)} non ce la fa più.`); suona.no(); if (vivi[v]) await t.esausto(vivi[v]!); vivi[v] = null; await pausa(0.7) }
      if (e.k === 'fine') { setFine(e); setTesto(''); if (e.vince) { suona.fermata(); t.scoppia(-X, 2.6, 1, ['#ffd34d', '#ffffff', '#ff8fb0', '#8fd0ff'], 110, 6) } } } })()
    return () => { via = true; t.via() } }, [t, sfida, n]) // eslint-disable-line react-hooks/exhaustive-deps
  const Ps = (mio: boolean, i: number, v: number) => i < 0 ? null : <div key={(mio ? 'm' : 's') + i} className={'targa stato ' + (mio ? 'mia' : 'sua')}><b>{nome(mio, i)}</b><small>Lv. {(mio ? mia : sua)[i].liv}</small><div className="ps"><i style={{ transform: `scaleX(${v / 100})` }} className={v < 25 ? 'poco' : v < 50 ? 'meta' : ''} /></div><span className="palline" aria-hidden>{(mio ? mia : sua).map((_, k) => <i key={k} className={k === i ? 'su' : ''} />)}</span></div>
  if (!mia.length) return <div className="regia"><p>Per provare la sfida serve una squadra.</p></div>
  return <>{Ps(false, is, psS)}{Ps(true, im, psM)}<div className="regia" aria-live="polite">{fine?.k === 'fine' ? <><h2>{fine.vince ? 'Ce la puoi fare' : fine.vince === null ? 'Nessuno la spunta' : 'Per ora vince ' + sf.nome}</h2><p>{fine.vince ? (fine.restano === 1 ? 'Ne resta in piedi solo uno: porta qualche Pozione.' : `Ne restano in piedi ${fine.restano}.`) : fine.vince === null ? 'Le tue mosse non bastano a finire la lotta. Cambia qualche mossa.' : 'Allena la squadra o prova un tipo diverso: nella scheda della sfida trovi i consigli.'} È una stima con danni medi, senza strumenti né mosse di stato.</p><div className="scelte"><button className="primario" onClick={() => setN(n + 1)}>Riprova</button></div></> : <><p className="voce">{testo || 'La lotta sta per cominciare…'}</p><div className="scelte"><button onClick={() => { svelto.current = !svelto.current; setTesto(x => x + ' ') }} aria-pressed={svelto.current}>{svelto.current ? 'Ritmo normale' : 'Più veloce'}</button></div></>}</div></>
}
