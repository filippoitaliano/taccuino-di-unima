import { tr } from '../i18n'
import { useEffect, useRef, useState } from 'react'
import type { Mondo } from '../world/mondo'
import { LUOGHI } from '../data/luoghi'
import { FERMATE } from '../data/fermate'
import { useM, useStato, useTempo, useVista } from '../lib/stato'
import { atmosfera, suona } from '../lib/suoni'
import { useLuogoVivo } from '../sezioni/Dal3ds'
import { useRegia } from './regista'

let mondo: Mondo | null = null
export const ilMondo = () => mondo
const RANGO: Record<string, number> = { citta: 0, edificio: 1, rovina: 1, bosco: 2, grotta: 2, ponte: 3, acqua: 3, percorso: 4 }
const SOGLIA = [170, 92, 76, 62, 52]

export function Scena({ destra, sotto }: { destra: number; sotto: number }) {
  const tela = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), [pronto, setPronto] = useState(false), [senza, setSenza] = useState(false)
  const m = useM(), reale = useStato(s => s.m), trovati = useStato(s => s.trovati), libero = useStato(s => s.libero), calmo = useStato(s => s.calmo), eroe = useStato(s => s.eroe) ?? 'm', iniziato = useStato(s => s.iniziato), rete = useStato(s => s.immagini), effetti = useStato(s => s.effetti), compagno = useStato(s => s.squadra[0]?.id ?? { erba: 495, fuoco: 498, acqua: 501 }[s.starter]), vivo = useVista(v => v.vivo)
  const { stagione, momento, meteo } = useTempo(), sel = useVista(v => v.luogo), planetario = useVista(v => v.planetario), cinema = useVista(v => v.cinema), prima = useRef(true), apparso = useRef(false), dove = useLuogoVivo(), posto = useRegia(r => r.posto)
  useEffect(() => {
    let via = false, ro: ResizeObserver | undefined
    void import('../world/mondo').then(({ Mondo }) => {
      if (via || !tela.current) return
      try { mondo = new Mondo(tela.current, useStato.getState().calmo) } catch { setSenza(true); return }
      const w = mondo; w.misura(); ro = new ResizeObserver(() => w.misura()); ro.observe(tela.current.parentElement!)
      const el = new Map<string, HTMLButtonElement>(); box.current!.querySelectorAll('button').forEach(b => el.set(b.dataset.id!, b))
      const larg = new Map<string, number>(), ordine = LUOGHI.map((l, i) => i).sort((a, b) => RANGO[LUOGHI[a].k] - RANGO[LUOGHI[b].k])
      let pieni: number[][] = [], misurati = 0
      w.suEtichette = p => {
        // le targhe non finiscono mai sotto i comandi, la barra, la card o il cartello
        const t = performance.now(); if (t - misurati > 300) { misurati = t; pieni = [...document.querySelectorAll<HTMLElement>('.schermo>.insegna,.schermo>.striscia,.schermo>.apri-cielo,.schermo>.comandi,.app>nav,.con-card>.pannello,.app>.cartello')].map(x => [x.offsetLeft, x.offsetTop, x.offsetLeft + x.offsetWidth, x.offsetTop + x.offsetHeight]) }
        const presi = [...pieni], gia = new Set<string>(), scelto = useVista.getState().luogo, cin = !!useVista.getState().cinema
        for (const i of scelto ? [LUOGHI.findIndex(l => l.id === scelto), ...ordine] : ordine) {
          const q = p[i]; if (!q) continue
          if (gia.has(q.id)) continue; gia.add(q.id)
          const b = el.get(q.id)!
          let v = q.v && !cin && (q.id === scelto || q.vic < SOGLIA[RANGO[LUOGHI[i].k]])
          if (v) { let L = larg.get(q.id); if (!L) { b.style.visibility = 'visible'; L = b.offsetWidth; larg.set(q.id, L) } const r = [q.x - L / 2, q.y - 30, q.x + L / 2, q.y]; if (presi.some(o => r[0] < o[2] + 5 && r[2] > o[0] - 5 && r[1] < o[3] + 3 && r[3] > o[1] - 3)) v = false; else presi.push(r); b.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,-100%)` }
          b.classList.toggle('su', v); b.tabIndex = v ? 0 : -1
        }
      }
      w.suFoglio = id => { suona.foglio(); const s = useStato.getState(); if (!s.trovati.includes(id)) s.set({ trovati: [...s.trovati, id] }); useVista.getState().vai({ cinema: { tipo: 'foglio', id } }) }
      w.suFulmine = () => { suona.tuono(); const d = document.documentElement; d.classList.remove('fulmine'); void d.offsetWidth; d.classList.add('fulmine') }
      w.suPokemon = id => { suona.apri(); useVista.getState().vai({ sez: 'pokedex', pkmn: id }) }
      if (import.meta.env.DEV) Object.assign(window, { __mondo: w, __vista: useVista })
      setPronto(true)
    }).catch(() => setSenza(true))
    return () => { via = true; ro?.disconnect(); mondo?.chiudi(); mondo = null }
  }, [])
  useEffect(() => { if (pronto) { mondo!.aggiorna({ m: reale, stagione, momento, meteo, trovati, tutto: libero, rete, compagno: iniziato ? compagno : null, dove, eroe }, prima.current); prima.current = false } }, [pronto, reale, stagione, momento, meteo, trovati, libero, rete, compagno, iniziato, dove, eroe])
  useEffect(() => { if (pronto) mondo!.dentro(posto) }, [pronto, posto])
  useEffect(() => { if (pronto) mondo!.effetti = effetti }, [pronto, effetti])
  useEffect(() => { if (pronto) mondo!.pausa = !!vivo || planetario }, [pronto, vivo, planetario])
  useEffect(() => { if (pronto) mondo!.calmo = calmo }, [pronto, calmo])
  useEffect(() => { if (pronto) mondo!.margini(destra, sotto) }, [pronto, destra, sotto])
  useEffect(() => atmosfera(stagione, momento, meteo), [stagione, momento, meteo])
  useEffect(() => { if (pronto) { mondo!.titolo = !iniziato; if (!iniziato) mondo!.vai('nuvema-town', { dist: 58, pol: 1.16, az: -0.5, subito: true }); else if (!apparso.current) { const qui = dove ?? FERMATE[useStato.getState().m].luogo; mondo!.vai(qui, { dist: 74, subito: true }); if (!useVista.getState().cinema) mondo!.visita(sel ?? qui) } apparso.current = true } }, [pronto, iniziato])
  useEffect(() => { if (pronto && sel) mondo!.visita(sel) }, [pronto, sel])
  return (
    <div className={'scena' + (cinema ? ' cinema' : '')}>
      <canvas ref={tela} aria-label={tr('Three-dimensional map of Unova. Drag to move, use the wheel or two fingers to zoom. The full list is in the Places section.')} />
      <div className="etichette" ref={box}>{LUOGHI.map(l => <button key={l.id} data-id={l.id} tabIndex={-1} className={'targa ' + l.k + (sel === l.id ? ' scelta' : '')} onClick={() => { suona.tic(); useVista.getState().vai({ luogo: l.id, sez: 'luoghi', pkmn: null }) }}>{l.m <= m ? l.n : ''}</button>)}</div>
      <div className="lente" aria-hidden />
      {senza && <p className="avviso">{tr('This device can’t show the 3D map. Everything else works: you’ll find the places in the list.')}</p>}
    </div>
  )
}
