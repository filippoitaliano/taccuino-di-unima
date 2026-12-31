// Dentro gli edifici: chi gioca entra con la sua squadra, e succede quello che sta succedendo sul 3DS.
import { tr } from '../i18n'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { LEZIONI, SCENETTE, TECHE } from '../data/scenette'
import { capoPalestra, SFIDE, squadraDi, type Sfida } from '../data/sfide'
import { luogo } from '../data/luoghi'
import { chiamalo } from '../lib/consigli'
import { specie } from '../lib/dati'
import { useDiretta } from '../lib/diretta'
import { impara, NOMI_POSTO, SCUOLA, type Dove, type Posto } from '../lib/edifici'
import type { Creatura } from '../lib/gen5'
import { urlVerso } from '../lib/immagini'
import { migliore, mosseConsigliate } from '../lib/lotta'
import { useStato, useVista } from '../lib/stato'
import { suona } from '../lib/suoni'
import type { Attore, Vivo as Teatro } from '../world/vivo'
import { Ritratto, Tipo } from './base'
import { useRegia } from './regista'
import { ChiediAralia } from './Chiedi'
import { Percorso, vintaQui } from './Percorso'

/** Chi comanda nella palestra di quella città. */
export const capoDi = (loc: string, starter: string): Sfida | null => SFIDE.find(x => x.luogo === loc && capoPalestra(x) && (!x.starter || x.starter === starter)) ?? null
const verso = (id: number) => { const s = useStato.getState(); if (s.immagini && s.audio) { const a = new Audio(urlVerso(id)); a.volume = 0.3; a.play().catch(() => {}) } }
const LARGHI = [[0.3, 1.55], [1.65, 1.15], [2.95, 0.6], [-2.6, 1.05], [-3.75, 0.35], [4.1, -0.1]], STRETTI = [[0.3, 1.3], [1.25, 0.8], [-1.75, 0.3], [0.85, 2.1], [-0.35, 2.25], [-1.35, 2.1]]
const PALCO = [[0, 0.1], [-1.5, -0.3], [1.5, -0.3], [-2.8, 0.2], [2.8, 0.2]], QUANTI: Partial<Record<Posto, number>> = { centro: 6, palestra: 3, musical: 5 }
let vista = 0 // l'ultima cura già guardata

export function Quale({ mappa, loc, dubbio, fatto }: { mappa: number; loc: string; dubbio?: boolean; fatto?: () => void }) {
  const l: (Posto | 'fuori')[] = ['centro', ...(loc === SCUOLA ? ['scuola' as const] : []), 'casa', 'negozio', 'ufficio', 'fuori']; return <div className="quale" role="group" aria-label={tr('What place is this?@@door')}>{l.map(k => <button key={k} onClick={() => { suona.tic(); impara(mappa, k); fatto?.() }}>{k === 'fuori' ? (dubbio ? tr('A road') : tr('Outdoors')) : NOMI_POSTO[k]}</button>)}</div>
}
export function Interno({ t, dove }: { t: Teatro; dove: Dove | null }) {
  const p = useDiretta(d => d.partita), s = useStato(), rete = s.immagini, cura = useRegia(r => r.cura), tipo = dove?.tipo ?? null, posto: Posto = tipo ?? 'casa', citta = dove ? luogo(dove.loc).n : '', stretto = innerWidth / innerHeight < 0.8
  // chi non ha la partita collegata entra con la squadra del taccuino
  const squadra = useMemo<{ pid: number; id: number; nome: string; ps: number; psMax: number; vero?: Creatura }[]>(() => (p ? p.squadra.filter(c => !c.uovo).map(c => ({ pid: c.pid, id: c.id, nome: chiamalo(c), ps: c.ps, psMax: c.psMax, vero: c })) : s.squadra.map((c, i) => ({ pid: i, id: c.id, nome: specie(c.id).n, ps: 1, psMax: 1 }))), [p, s.squadra])
  const chi = squadra.map(c => c.pid + ':' + c.id).join(), attori = useRef<Attore[]>([]), sq = useRef(squadra); sq.current = squadra
  const [voce, setVoce] = useState(''), [barre, setBarre] = useState<Record<number, number> | null>(null), [cambia, setCambia] = useState(false), [teca, setTeca] = useState(0), [lezione, setLezione] = useState(0), [numero, setNumero] = useState(0), occupato = useRef(false)
  const nome = useCallback((i: number) => sq.current[i % Math.max(1, sq.current.length)]?.nome ?? tr('A partner'), [])

  // l'ingresso: chi gioca dalla porta, poi i compagni uno alla volta
  useEffect(() => {
    let via = false; t.via(); t.radura(0, 0); attori.current = []; const punti = posto === 'musical' ? PALCO.map(([x, z]) => [x * (stretto ? 0.5 : 1), z]) : stretto ? STRETTI : LARGHI
    t.suTocco = a => { t.festa(a); verso(a.id); suona.tic() }
    void (async () => {
      await new Promise(ok => setTimeout(ok, 40)); if (via) return // la stanza si monta subito dopo
      const v = t.arredo?.vista ?? { d: 9.6, h: 2.5, my: 1.5 }, [X, Z] = t.arredo?.posto ?? [-1.3 * (stretto ? 0.6 : 1), 1.5]; t.inquadra({ d: v.d * (stretto ? 1.16 : 1) + 1.6, h: v.h + 0.5, my: v.my, x: 0, mx: 0 }, true); t.inquadra({ d: v.d * (stretto ? 1.16 : 1), h: v.h })
      const io = t.ospite(s.eroe ?? 'm', X + 0.9, 5.2, Math.PI), qui = sq.current.slice(0, QUANTI[posto] ?? 3), arriva = t.passeggia(io, X, Z, posto === 'musical' ? 1 : 0.45)
      await t.attendi(0.7); for (const [i, c] of qui.entries()) { if (via) return; const a = await t.entra(c.id, { rete, x: punti[i][0], z: punti[i][1], alto: t.altezzaDentro(c.id) * (stretto ? 0.86 : 1), modo: 'balzo' }); if (via) { t.togli(a); return } attori.current.push(a); await t.attendi(0.14) }
      await arriva; if (via) return; io.saluto = 1.5; t.abitanti[0] && (t.abitanti[0].saluto = 1.8)
    })(); return () => { via = true; t.via(); t.suTocco = null; attori.current = [] }
  }, [t, chi, rete, posto, s.eroe]) // eslint-disable-line react-hooks/exhaustive-deps

  // le cure, quando succedono davvero
  useEffect(() => {
    if (!cura || cura.n <= vista || Date.now() - cura.t > 9000 || posto !== 'centro') return; vista = cura.n; let via = false; setBarre(cura.prima); occupato.current = true; useRegia.setState({ guarisce: true }); setVoce(cura.scoperto ? tr('Of course: it’s {0}’s Pokémon Center! I’ll make a note.', citta) : tr('The nurse is on it…'))
    const fine = () => { occupato.current = false; useRegia.setState({ guarisce: false }) }
    void (async () => { for (let i = 0; i < 24 && !via && attori.current.length < Math.min(6, sq.current.length); i++) await new Promise(ok => setTimeout(ok, 250)); if (via) return
      await t.curaTutti(attori.current, { posa: i => suona.posa(i), lavora: () => { suona.cura(); if (!via) { setVoce(tr('Just a moment more…')); setBarre(null) } }, fine: suona.guariti, fuori: i => { if (i < 2) verso(sq.current[i]?.id) } }); if (via) return; setVoce(tr('Here they are, in top shape!')); fine() })()
    return () => { via = true; fine() }
  }, [cura, t, posto]) // eslint-disable-line react-hooks/exhaustive-deps

  // ogni tanto succede una sciocchezza
  useEffect(() => {
    let i = Math.floor(Math.random() * 6); const g = setInterval(() => { if (document.hidden || occupato.current || !sq.current.length) return; const l = SCENETTE[posto], a = i % sq.current.length, b = (a + 1) % sq.current.length, giuste = sq.current.length > 1 ? l : l.filter(x => !x.includes('{b}')); setVoce(giuste[i % giuste.length].replaceAll('{a}', nome(a)).replaceAll('{b}', nome(b))); const x = attori.current[a]; if (x) t.festa(x, ['#ffffff', '#ffe9a8'], 8); const q = t.abitanti[i % Math.max(1, t.abitanti.length)]; if (q) q.saluto = 1.4; i++ }, 9000); return () => clearInterval(g)
  }, [t, posto, nome])
  // il palco balla, il treno va e viene, la visita guidata si sposta
  useEffect(() => { if (posto !== 'musical' || s.calmo) return; let n = 0; const g = setInterval(() => { if (document.hidden) return; attori.current.forEach((a, i) => { const f = (n + i) % 2; t.fai(0.42, k => { a.p.alza = a.base + Math.sin(k * Math.PI) * (f ? 0.34 : 0.1); a.p.piega = Math.sin(k * Math.PI) * (f ? 0.16 : -0.16) }, () => { a.p.piega = 0 }) }); if (n++ % 8 === 7) attori.current.forEach(a => { a.p.specchio *= -1 }) }, 460); return () => clearInterval(g) }, [t, posto, s.calmo])
  useEffect(() => { if (!numero) return; if (posto === 'musical') { suona.fermata(); attori.current.forEach((a, i) => t.fai(0.8, k => { a.p.specchio = Math.cos(k * Math.PI * 4 + i * 0.3) || 0.01; a.p.alza = a.base + Math.sin(k * Math.PI) * 0.9 }, () => { a.p.specchio = 1; t.festa(a, ['#ffd34d', '#ff8fb0', '#8fd0ff'], 22) })) }
    if (posto === 'metro') { const m = t.arredo?.treno; if (!m) return; suona.treno(); t.fai(2, k => m(1 + k * k), () => { m(0); setTimeout(() => suona.treno(), 300); t.fai(3, k => m(1 - (1 - k) ** 3)) }) } }, [numero]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const m = t.arredo?.mostra?.[teca]; if (posto === 'museo' && m) t.inquadra({ x: m.x * (stretto ? 0.9 : 1), mx: m.mx, my: m.my, d: m.d * (stretto ? 1.15 : 1), h: m.h }) }, [teca]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { t.arredo?.lavagna?.(lezione) }, [lezione, t, posto])

  if (!dove) return null
  const malconci = squadra.filter(c => c.ps < c.psMax).length, primaVoce = !tipo ? tr('A new door, in {0}.', citta) : posto === 'centro' ? (malconci ? tr('{0} healing. Talk to the nurse: we’ll watch from here.', malconci === 1 ? tr('One of yours needs') : malconci + tr(' of yours need')) : tr('They’re all perfectly fine. You can also just rest.')) : posto === 'palestra' ? '' : posto === 'museo' ? '' : nome(0) + tr(' looks around.')
  return <div className="regia dentro" aria-live="polite">
    {posto === 'palestra' ? <Palestra loc={dove.loc} squadra={squadra} voce={voce} /> : posto === 'museo' ? <><h2>{TECHE[teca].n}</h2><p>{TECHE[teca].t}</p>{voce && <p className="sottovoce">{voce}</p>}</> : posto === 'scuola' ? <><h2>{tr('Today’s lesson: ')}{LEZIONI[lezione].n}</h2><p>{LEZIONI[lezione].t}</p>{voce && <p className="sottovoce">{voce}</p>}</> : <p className="voce">{voce || primaVoce}</p>}
    {posto === 'centro' && squadra.length > 0 && <ul className="in-cura">{squadra.map(c => { const v = barre?.[c.pid] ?? (c.psMax ? c.ps / c.psMax : 1); return <li key={c.pid}><Ritratto id={c.id} modo="vivo" cromatico={c.vero?.cromatico} /><span><b>{c.nome}</b><span className="ps"><i style={{ transform: `scaleX(${v})` }} className={v < 0.2 ? 'poco' : v < 0.5 ? 'meta' : ''} /></span></span></li> })}</ul>}
    {(!tipo || cambia) && <><p>{tipo ? tr('What place is it, then?') : tr('I don’t know what place this is yet. If you tell me, I’ll remember. I recognize Pokémon Centers by myself, the first time your team gets healed.')}</p><Quale mappa={dove.mappa} loc={dove.loc} dubbio={dove.dubbio} fatto={() => setCambia(false)} /></>}
    {posto === 'museo' && <div className="scelte">{TECHE.map((x, i) => <button key={x.n} className={i === teca ? 'primario' : ''} aria-pressed={i === teca} onClick={() => { suona.tic(); setTeca(i) }}>{x.n}</button>)}</div>}
    {posto === 'scuola' && <div className="scelte">{LEZIONI.map((x, i) => <button key={x.n} className={i === lezione ? 'primario' : ''} aria-pressed={i === lezione} onClick={() => { suona.tic(); setLezione(i); const q = t.abitanti[0]; if (q) q.saluto = 1.2 }}>{x.n}</button>)}</div>}
    {posto === 'musical' && <div className="scelte"><button className="primario" onClick={() => setNumero(numero + 1)}>{tr('Grand finale!')}</button></div>}
    {posto === 'metro' && <div className="scelte"><button className="primario" onClick={() => setNumero(numero + 1)}>{tr('Wait for the next train')}</button></div>}
    {tipo && !dove.certo && !cambia && <button className="testo correggi" onClick={() => setCambia(true)}>{tr('It isn’t ')}{tipo === 'palestra' ? tr('the Gym') : tipo === 'casa' ? tr('a house') : tipo === 'scuola' ? tr('the school') : tipo === 'negozio' ? tr('a shop') : tipo === 'ufficio' ? tr('an office') : tr('the Pokémon Center')}?</button>}
  </div>
}

/** Prima della sfida: chi c'è, com'è la sala, e chi dei tuoi se la cava meglio. */
function Palestra({ loc, squadra, voce }: { loc: string; squadra: { pid: number; id: number; nome: string; vero?: Creatura }[]; voce: string }) {
  const s = useStato(), sf = capoDi(loc, s.starter), vai = useVista(v => v.vai), noto = !!sf && s.m >= sf.m, vinta = vintaQui(sf, s.m, s.vinte)
  const pronti = useMemo(() => { if (!sf || !noto || vinta) return []; const lui = squadraDi(sf.id).map(([id, liv, mosse]) => ({ id, liv, mosse })); return squadra.map(c => { const liv = c.vero?.liv ?? s.squadra.find(x => x.id === c.id)?.liv ?? 20, io = { id: c.id, liv, mosse: c.vero?.mosse.length ? c.vero.mosse : mosseConsigliate(c.id, liv), st: c.vero?.st }; return { c, v: lui.reduce((q, n) => q + Math.min(120, migliore(io, n).d) - 0.7 * Math.min(120, migliore(n, io).d), 0) / lui.length } }).sort((a, b) => b.v - a.v).slice(0, 3) }, [sf, noto, vinta, squadra, s.squadra])
  const [chiesto, setChiesto] = useState(false), [indizio, setIndizio] = useState(false); if (!sf || !noto) return <><Percorso loc={loc} sf={sf} noto={false} /><p className="voce">{voce || tr('The stands are full. You’ll find out the rest by stepping onto the field.')}</p></>
  return <><div className="nome-vivo"><h2>{sf.nome}</h2><Tipo t={sf.tipo} /><span>{sf.ruolo.split(' · ')[0]}</span></div><Percorso loc={loc} sf={sf} noto />
    {vinta ? <p>{tr('You’ve already won the ')}{sf.premio!.split(' e ')[0]}{tr(' here. The crowd remembers!')}</p> : <>{sf.sala && indizio && <p>{sf.sala}</p>}<div className="scelte">{sf.sala && !indizio && <ChiediAralia fai={() => setIndizio(true)} testo={tr('Ask for a hint about the puzzle')} />}{pronti.length > 0 && !chiesto && <ChiediAralia fai={() => setChiesto(true)} testo={tr('Ask Juniper who to bring')} />}</div>{pronti.length > 0 && chiesto && <div className="pronti"><span>{tr('I’d bring:')}</span>{pronti.map(({ c }) => <span key={c.pid}><Ritratto id={c.id} modo="vivo" cromatico={c.vero?.cromatico} />{c.nome}</span>)}</div>}</>}
    {voce && <p className="sottovoce">{voce}</p>}
    {!vinta && <div className="scelte"><button className="primario" onClick={() => vai({ vivo: { modo: 'lotta', sfida: sf.id } })}>{tr('Try the battle')}</button><button onClick={() => vai({ vivo: null, sez: 'sfide', sfida: sf.id })}>{tr('How to prepare')}</button></div>}</>
}
