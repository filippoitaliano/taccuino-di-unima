import { describe, expect, it } from 'vitest'
import { contrasto, tavolozza } from '../lib/atmosfera'
import { NOMI_METEO, meteoDi, momentoDi, stagioneDi, type Meteo, type Momento } from '../lib/tempo'
import { simula } from '../lib/duello'
import { SFIDE, squadraDi } from '../data/sfide'
import { mosseConsigliate } from '../lib/lotta'
import { ZONE_INCONTRO, abitanti } from '../lib/dati'
import { LUOGHI } from '../data/luoghi'

const ORE: Momento[] = ['mattino', 'giorno', 'sera', 'notte'], TEMPI = Object.keys(NOMI_METEO) as Meteo[]
describe('atmosfera', () => {
  it('in tutti i 112 cieli, e con le pagine forzate, ogni testo si legge', () => {
    const visti = new Set<string>()
    for (let s = 0; s < 4; s++) for (const o of ORE) for (const w of TEMPI) for (const t of ['auto', 'chiaro', 'scuro'] as const) {
      const { css: c } = tavolozza(s, o, w, t), dove = [s, o, w, t].join(' '); if (t === 'auto') visti.add(c['--carta'] + c['--azione'])
      for (const [k, f, min] of [['--inchiostro', '--carta', 7], ['--inchiostro', '--carta2', 7], ['--tenue', '--carta', 4.5], ['--tenue', '--carta2', 4.5], ['--azione', '--carta', 4.5], ['--azione', '--carta2', 4.5], ['--su-azione', '--azione', 4.5], ['--bene-t', '--bene', 4.5], ['--male-t', '--male', 4.5], ['--filo', '--carta', 3]] as const) expect(contrasto(c[k], c[f]), `${dove}: ${k} su ${f}`).toBeGreaterThanOrEqual(min)
      for (const f of ['--insegna', '--stagione']) expect(contrasto('#ffffff', c[f]), `${dove}: bianco su ${f}`).toBeGreaterThanOrEqual(4.5)
    }
    expect(visti.size).toBeGreaterThan(105) // cieli davvero diversi, non due temi travestiti
  })
  it('il tempo è stabile nelle tre ore e nevica solo d’inverno', () => {
    for (const l of LUOGHI) for (let mese = 0; mese < 12; mese++) for (let h = 0; h < 24; h += 3) {
      const a = new Date(2026, mese, 9, h, 5), b = new Date(2026, mese, 9, h + 2, 50), s = stagioneDi(a), w = meteoDi(l.id, s, a)
      expect(meteoDi(l.id, s, b)).toBe(w); if (w === 'neve') expect(s).toBe(3); if (w === 'sabbia') expect(['route-4', 'desert-resort']).toContain(l.id); expect(ORE).toContain(momentoDi(a))
    }
  })
})
describe('prova di lotta', () => {
  it('finisce sempre, rispetta i PS e l’ordine, contro ogni avversario', () => {
    for (const sf of SFIDE) for (const mia of [[495], [500, 521, 531], [530, 612, 637, 609, 598, 581]]) {
      const liv = squadraDi(sf.id)[0][1] + 2, io = mia.map(id => ({ id, liv, mosse: mosseConsigliate(id, liv) })), sua = squadraDi(sf.id).map(([id, l, mosse]) => ({ id, liv: l, mosse, iv: 25 })), ev = simula(io, sua)
      expect(ev.at(-1)?.k, sf.id).toBe('fine'); expect(ev.filter(e => e.k === 'fine')).toHaveLength(1)
      const giu = new Set<string>(); for (const e of ev) { if (e.k === 'colpo') { expect(e.ps).toBeGreaterThanOrEqual(0); expect(giu.has((e.mio ? 'm' : 's') + e.i)).toBe(false) } if (e.k === 'ko') giu.add((e.mio ? 'm' : 's') + e.i) }
      const f = ev.at(-1)!; if (f.k === 'fine' && f.vince) expect(giu.has('s' + (sua.length - 1))).toBe(true)
    }
  })
  it('una squadra di livello 100 vince contro Aloe, una di livello 2 no', () => {
    const sua = squadraDi('aloe').map(([id, liv, mosse]) => ({ id, liv, mosse })), con = (liv: number) => simula([500, 534].map(id => ({ id, liv, mosse: mosseConsigliate(id, liv) })), sua).at(-1)
    expect(con(100)).toMatchObject({ vince: true }); expect(con(2)).not.toMatchObject({ vince: true })
  })
})
it('la fauna del plastico e gli incontri dal vivo mostrano solo zone già aperte', () => {
  for (const l of LUOGHI) for (let m = 0; m <= 30; m += 3) for (let s = 0; s < 4; s++) for (const a of abitanti(l.id, m, s)) expect(ZONE_INCONTRO.some(z => z.loc === l.id && z.m <= m && z.righe.some(r => r.p === a.id && r.r[s] > 0))).toBe(true)
})
