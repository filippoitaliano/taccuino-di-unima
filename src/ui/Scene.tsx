import { tr } from '../i18n'
import { useEffect, useRef, useState } from 'react'
import type { World } from '../world/world'
import { PLACES } from '../data/places'
import { STOPS } from '../data/stops'
import { useM, useJournal, useSky, useView } from '../lib/state'
import { atmosphere, play } from '../lib/sounds'
import { useLivePlace } from '../sections/From3ds'
import { useDirector } from './director'

let world: World | null = null
export const theWorld = () => world
const RANK: Record<string, number> = { city: 0, building: 1, ruin: 1, forest: 2, cave: 2, bridge: 3, water: 3, route: 4 }
const THRESHOLD = [170, 92, 76, 62, 52]

export function Scene({ rightSide, below }: { rightSide: number; below: number }) {
  const canvas = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), [ready, setReady] = useState(false), [without, setWithout] = useState(false)
  const m = useM(), realOne = useJournal(s => s.m), found = useJournal(s => s.found), spoilersOk = useJournal(s => s.spoilersOk), calm = useJournal(s => s.calm), hero = useJournal(s => s.hero) ?? 'm', started = useJournal(s => s.started), network = useJournal(s => s.images), effects = useJournal(s => s.effects), companion = useJournal(s => s.team[0]?.id ?? { grass: 495, fire: 498, water: 501 }[s.starter]), liveScene = useView(v => v.liveScene)
  const { season, daytime, weather } = useSky(), sel = useView(v => v.place), planetarium = useView(v => v.planetarium), cinema = useView(v => v.cinema), before = useRef(true), appeared = useRef(false), where = useLivePlace(), spot = useDirector(r => r.spot)
  useEffect(() => {
    let gone = false, ro: ResizeObserver | undefined
    void import('../world/world').then(({ World }) => {
      if (gone || !canvas.current) return
      try { world = new World(canvas.current, useJournal.getState().calm) } catch { setWithout(true); return }
      const w = world; w.measure(); ro = new ResizeObserver(() => w.measure()); ro.observe(canvas.current.parentElement!)
      const el = new Map<string, HTMLButtonElement>(); box.current!.querySelectorAll('button').forEach(b => el.set(b.dataset.id!, b))
      const widths = new Map<string, number>(), order = PLACES.map((l, i) => i).sort((a, b) => RANK[PLACES[a].k] - RANK[PLACES[b].k])
      let fullOnes: number[][] = [], measured = 0
      w.onLabels = p => {
        // the plates never end up under the controls, the bar, the card or the sign
        const t = performance.now(); if (t - measured > 300) { measured = t; fullOnes = [...document.querySelectorAll<HTMLElement>('.screen>.signboard,.screen>.strip,.screen>.open-sky,.screen>.controlBar,.app>nav,.with-card>.panelBox,.app>.signpost')].map(x => [x.offsetLeft, x.offsetTop, x.offsetLeft + x.offsetWidth, x.offsetTop + x.offsetHeight]) }
        const caught = [...fullOnes], already = new Set<string>(), chosen = useView.getState().place, cinemaOn = !!useView.getState().cinema
        for (const i of chosen ? [PLACES.findIndex(l => l.id === chosen), ...order] : order) {
          const q = p[i]; if (!q) continue
          if (already.has(q.id)) continue; already.add(q.id)
          const b = el.get(q.id)!
          let v = q.v && !cinemaOn && (q.id === chosen || q.nearbyStars < THRESHOLD[RANK[PLACES[i].k]])
          if (v) { let L = widths.get(q.id); if (!L) { b.style.visibility = 'visible'; L = b.offsetWidth; widths.set(q.id, L) } const r = [q.x - L / 2, q.y - 30, q.x + L / 2, q.y]; if (caught.some(o => r[0] < o[2] + 5 && r[2] > o[0] - 5 && r[1] < o[3] + 3 && r[3] > o[1] - 3)) v = false; else caught.push(r); b.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,-100%)` }
          b.classList.toggle('up', v); b.tabIndex = v ? 0 : -1
        }
      }
      w.onSheet = id => { play.sheet(); const s = useJournal.getState(); if (!s.found.includes(id)) s.set({ found: [...s.found, id] }); useView.getState().goTo({ cinema: { type: 'sheet', id } }) }
      w.onLightning = () => { play.thunder(); const d = document.documentElement; d.classList.remove('lightning'); void d.offsetWidth; d.classList.add('lightning') }
      w.onPokemon = id => { play.open(); useView.getState().goTo({ section: 'pokedex', pkmn: id }) }
      if (import.meta.env.DEV) Object.assign(window, { __world: w, __view: useView })
      setReady(true)
    }).catch(() => setWithout(true))
    return () => { gone = true; ro?.disconnect(); world?.close(); world = null }
  }, [])
  useEffect(() => { if (ready) { world!.refresh({ m: realOne, season, daytime, weather, found, everything: spoilersOk, network, companion: started ? companion : null, where, hero }, before.current); before.current = false } }, [ready, realOne, season, daytime, weather, found, spoilersOk, network, companion, started, where, hero])
  useEffect(() => { if (ready) world!.inside(spot) }, [ready, spot])
  useEffect(() => { if (ready) world!.effects = effects }, [ready, effects])
  useEffect(() => { if (ready) world!.pause = !!liveScene || planetarium }, [ready, liveScene, planetarium])
  useEffect(() => { if (ready) world!.calm = calm }, [ready, calm])
  useEffect(() => { if (ready) world!.margins(rightSide, below) }, [ready, rightSide, below])
  useEffect(() => atmosphere(season, daytime, weather), [season, daytime, weather])
  useEffect(() => { if (ready) { world!.title = !started; if (!started) world!.goTo('nuvema-town', { gap: 58, polar: 1.16, az: -0.5, instantly: true }); else if (!appeared.current) { const here = where ?? STOPS[useJournal.getState().m].place; world!.goTo(here, { gap: 74, instantly: true }); if (!useView.getState().cinema) world!.visit(sel ?? here) } appeared.current = true } }, [ready, started])
  useEffect(() => { if (ready && sel) world!.visit(sel) }, [ready, sel])
  return (
    <div className={'scene' + (cinema ? ' cinema' : '')}>
      <canvas ref={canvas} aria-label={tr('Three-dimensional map of Unova. Drag to move, use the wheel or two fingers to zoom. The full list is in the Places section.')} />
      <div className="labels" ref={box}>{PLACES.map(l => <button key={l.id} data-id={l.id} tabIndex={-1} className={'plate ' + l.k + (sel === l.id ? ' choice' : '')} onClick={() => { play.tick(); useView.getState().goTo({ place: l.id, section: 'places', pkmn: null }) }}>{l.m <= m ? l.n : ''}</button>)}</div>
      <div className="slow" aria-hidden />
      {without && <p className="notice">{tr('This device can’t show the 3D map. Everything else works: you’ll find the places in the list.')}</p>}
    </div>
  )
}
