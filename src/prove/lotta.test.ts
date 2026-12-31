import { beforeEach, describe, expect, it } from 'vitest'
import { TIPI, MOSSE, specie } from '../lib/dati'
import { cattura, colpi, danno, efficacia, migliore } from '../lib/lotta'
import { esporta, importa, useStato } from '../lib/stato'
import { momentoDi, stagioneDi } from '../lib/tempo'
import { lang, tr } from '../i18n'
const t = (n: string) => TIPI.indexOf(n)

describe('lotta di quinta generazione', () => {
  it('tabella dei tipi', () => {
    expect(TIPI).not.toContain(lang === 'it' ? 'Folletto' : 'Fairy')
    expect(efficacia(t(tr('Ground')), [t(tr('Electric'))])).toBe(2)
    expect(efficacia(t(tr('Ground')), [t(tr('Electric')), t(tr('Flying'))])).toBe(0)
    expect(efficacia(t(tr('Ghost')), [t(tr('Steel'))])).toBe(0.5) // fino alla quinta resisteva
    expect(efficacia(t(tr('Dark')), [t(tr('Steel'))])).toBe(0.5)
    expect(efficacia(t(tr('Grass')), [t(tr('Water')), t(tr('Ground'))])).toBe(4)
  })
  it('valori di allora, non di oggi', () => {
    expect(specie(35).t).toEqual([t(tr('Normal'))]) // Clefairy
    expect(MOSSE[53][3]).toBe(95) // Lanciafiamme
    expect(MOSSE[57][3]).toBe(95) // Surf
  })
  it('il danno cresce col livello e rispetta le immunità', () => {
    const a = (liv: number) => danno({ id: 498, liv, mosse: [52] }, { id: 495, liv: 10, mosse: [] }, 52)
    expect(a(15)).toBeGreaterThan(a(8)); expect(a(8)).toBeGreaterThan(0)
    expect(danno({ id: 551, liv: 25, mosse: [89] }, { id: 587, liv: 25, mosse: [] }, 89)).toBe(0) // Terremoto su Emolga
    expect(colpi(0)).toBe(Infinity); expect(colpi(100)).toBe(1)
    expect(migliore({ id: 498, liv: 20, mosse: [33, 52] }, { id: 495, liv: 20, mosse: [] })).toBeTruthy()
  })
  it('la cattura resta tra 0 e 1 e migliora con sonno e pochi PS', () => {
    const p = cattura(45, 1, 1, 1), b = cattura(45, 0.1, 1.5, 2.5)
    expect(p).toBeGreaterThan(0); expect(b).toBeGreaterThan(p); expect(cattura(255, 0.01, 255, 1)).toBe(1)
  })
})
describe('orologio', () => {
  it('le stagioni girano ogni mese', () => { expect([0, 1, 2, 3, 4, 11].map(m => stagioneDi(new Date(2026, m, 10)))).toEqual([0, 1, 2, 3, 0, 3]) })
  it('di notte è notte in ogni stagione', () => { for (let s = 0; s < 4; s++) { expect(momentoDi(new Date(2026, 0, 1, 2), s)).toBe('notte'); expect(momentoDi(new Date(2026, 0, 1, 13), s)).toBe('giorno') } })
})
describe('salvataggio', () => {
  beforeEach(() => useStato.getState().azzera())
  it('va e torna, accenti compresi', () => {
    useStato.getState().set({ iniziato: true, nome: 'Zoè ✦', m: 14, starter: 'fuoco' }); useStato.getState().scambia('presi', 498)
    const c = esporta(); useStato.getState().azzera(); expect(useStato.getState().m).toBe(0)
    importa(c); const s = useStato.getState(); expect([s.nome, s.m, s.starter, s.presi[498], s.visti[498]]).toEqual(['Zoè ✦', 14, 'fuoco', 1, 1])
  })
  it('rifiuta codici rotti e rimette nei limiti quelli strani', () => {
    expect(() => importa('ciao')).toThrow(); expect(() => importa(btoa('{"nome":"x"}'))).toThrow()
    importa(btoa(JSON.stringify({ m: 999, squadra: 'boh', altro: 1 }))); expect(useStato.getState().m).toBe(30); expect(useStato.getState().squadra).toEqual([]); expect('altro' in useStato.getState()).toBe(false)
  })
  it('togliere «visto» toglie anche «preso»', () => { const s = useStato.getState(); s.scambia('presi', 501); s.scambia('visti', 501); expect(useStato.getState().presi[501]).toBeUndefined() })
})
