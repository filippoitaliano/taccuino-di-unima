import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { conMN, cura, evoluzioni, leMN, leggiBorsa, macchina, mtUtili, OGGETTI, palline, rotta, strada, strumentiUtili, type Borsa } from '../lib/borsa'
import { MOSSE, MT } from '../lib/dati'
import { apriSav, leggiPartita } from '../lib/gen5'
import { FERMATE } from '../data/fermate'
import { LUOGHI, luogo } from '../data/luoghi'
import { novita } from '../lib/diretta'
import { pulisci, VUOTO } from '../lib/stato'
import { stagioneDi, meteoDi } from '../lib/tempo'
import { tr } from '../i18n'

const p = leggiPartita(apriSav(new Uint8Array(gunzipSync(readFileSync(new URL('./campioni/bianco.sav.gz', import.meta.url)))))), b = p.borsa, sq = p.squadra.filter(x => !x.uovo)
describe('la borsa', () => {
  it('scarta quello che non può essere vero', () => { const d = new Uint8Array(0x9c0), m = (o: number, id: number, n: number) => { d[o] = id & 255; d[o + 1] = id >> 8; d[o + 2] = n & 255; d[o + 3] = n >> 8 }; m(0, 4, 3); m(4, 60000, 1); m(8, 17, 5000); m(12, 4, 9); m(0x4d8, 450, 1); m(0x998, 17, 1); expect(leggiBorsa(d)).toEqual([[4, 3], [450, 1]]) })
  it('ogni MT e MN ha il suo oggetto', () => { const n = Object.keys(OGGETTI).map(x => macchina(+x)).filter(x => x !== null).sort((a, z) => a - z); expect(n).toEqual([...Array.from({ length: 95 }, (_, i) => i + 1), 101, 102, 103, 104, 105, 106]); expect(n.every(x => MOSSE[MT[x]])).toBe(true); expect([OGGETTI[328], OGGETTI[420], OGGETTI[618]]).toEqual([tr('TM{0}', '01'), tr('HM0{0}', 1), tr('TM{0}', 93)]) })
  it('passa nel taccuino e resta valida nei salvataggi', () => { const n = novita(VUOTO, p); expect(n.borsa).toEqual(b); expect(novita({ ...VUOTO, ...n }, p).borsa).toBeUndefined(); expect(novita({ ...VUOTO, ...n }, { ...p, borsa: [[4, 11]] }).borsa).toEqual([[4, 11]]); expect(pulisci({ ...VUOTO, borsa: [[4, 5], [4, 2], [99999, 1], [17, 0], 'x', [17, 2000]] as never })?.borsa).toEqual([[4, 2], [17, 999]]) })
})
describe('i consigli', () => {
  it('le Ball: la Scuro di notte, la Rete sui tipi giusti, la Master mai', () => {
    const tutte: Borsa = [[1, 1], [4, 5], [3, 5], [13, 3], [6, 2]], n = (id: number, buio: boolean) => palline(tutte, { id, ps: 60, psMax: 60, liv: 20 }, { preso: false, buio }).map(x => x.id)
    expect(n(519, false)[0]).toBe(3); expect(n(519, true)[0]).toBe(13); expect(n(535, false)[0]).toBe(6); expect(n(519, true)).not.toContain(1); expect(palline(tutte, { id: 519, ps: 1, psMax: 60, liv: 20 }, { preso: false, buio: false })[0].id).toBe(4); expect(palline(tutte, { id: 570, ps: 1, psMax: 60, liv: 20 }, { preso: false, buio: true })[0].p).toBeGreaterThan(palline(tutte, { id: 570, ps: 60, psMax: 60, liv: 20 }, { preso: false, buio: true })[0].p)
  })
  it('la cura più modesta che basta', () => {
    expect(cura(b, { ps: 0, psMax: 78, stato: null })).toMatchObject({ id: 28, che: 'rianima' }); expect(cura(b, { ps: 11, psMax: 103, stato: null })).toMatchObject({ id: 26, che: 'ps', ps: 61 }); expect(cura(b, { ps: 10, psMax: 28, stato: null })).toMatchObject({ id: 17 }); expect(cura(b, { ps: 82, psMax: 82, stato: 'veleno' })).toMatchObject({ id: 18, che: 'stato' })
    expect(cura(b, { ps: 82, psMax: 82, stato: null })).toBeNull(); expect(cura([], { ps: 1, psMax: 82, stato: 'gelo' })).toBeNull()
  })
  it('MT, strumenti, evoluzioni e MN parlano della squadra vera', () => {
    const mt = mtUtili([[355, 1], [420, 1]], sq, [{ id: 523, liv: 27, mosse: [] }, { id: 587, liv: 25, mosse: [] }]); for (const x of mt) { expect(x.id).toBe(355); expect(sq[x.chi].mosse).not.toContain(x.mossa); expect(x.contro.length).toBeGreaterThan(0) }
    expect(strumentiUtili([[249, 1]], sq)).toEqual([{ id: 249, chi: 0, tipo: 9 }]); expect(strumentiUtili([[249, 1]], sq, sq.map(x => x.tiene))).toEqual([]) // chi tiene già qualcosa resta com'è
    const ev = evoluzioni([], sq, 10); expect(ev.map(x => [sq[x.chi].id, x.come, x.manca])).toEqual(expect.arrayContaining([[551, 'livello', 1]])); expect(evoluzioni([[82, 1]], [{ id: 513, liv: 10 }], 30)).toEqual([{ chi: 0, in: 514, come: 'pietra', id: 82, nota: true }])
    const mn = leMN(b, sq); expect(mn.map(x => x.ho)).toEqual([true, true, false, true, false, false]); expect(mn[1].puo.map(i => sq[i].id)).toContain(520)
  })
})
describe('la strada', () => {
  it('c’è sempre, e a piedi passa solo da luoghi già aperti', () => {
    for (let m = 1; m < FERMATE.length; m++) { const a = FERMATE[m].luogo, x = rotta(FERMATE[m - 1].luogo, a, m, false); expect(x, `${m} ${a}`).not.toBeNull(); for (const l of x!.passi) expect(luogo(l).m, l).toBeLessThanOrEqual(m) }
    expect(strada('nuvema-town', 'nuvema-town', 0)).toEqual(['nuvema-town'])
  })
  it('il volo atterra solo in città già aperte e solo se conviene', () => {
    for (let m = 0; m < FERMATE.length; m++) for (const l of LUOGHI.filter(x => x.m <= m)) { const v = rotta('nuvema-town', l.id, m, true), a = rotta('nuvema-town', l.id, m, false); if (v?.volo) { expect(luogo(v.volo).k).toBe('citta'); expect(luogo(v.volo).m).toBeLessThanOrEqual(m); if (a) expect(v.passi.length + 1).toBeLessThan(a.passi.length) } }
    expect(rotta('nuvema-town', 'castelia-city', 10, true)).toEqual({ volo: 'castelia-city', passi: ['castelia-city'] })
  })
  it('gli appunti con una MN restano dentro le fermate raggiunte', () => { for (let m = 0; m < FERMATE.length; m++) for (let n = 1; n <= 6; n++) for (const x of conMN(n, m)) { expect(x.m).toBeLessThanOrEqual(m); expect(luogo(x.l).m).toBeLessThanOrEqual(m) } expect(conMN(3, 30).length).toBeGreaterThan(0) })
})
it('nel deserto vero c’è sempre la tempesta, e le stagioni seguono il mese', () => { for (let h = 0; h < 24; h++) expect(meteoDi('desert-resort', 1, new Date(2026, 5, 3, h), true)).toBe('sabbia'); expect([0, 1, 2, 3, 11].map(x => stagioneDi(new Date(2026, x, 5)))).toEqual([0, 1, 2, 3, 3]) })
