import { beforeEach, describe, expect, it } from 'vitest'
// un localStorage finto, con un limite di spazio regolabile
let spazio = Infinity
const mem = new Map<string, string>()
Object.assign(globalThis, { localStorage: { getItem: (k: string) => mem.get(k) ?? null, removeItem: (k: string) => void mem.delete(k), setItem: (k: string, v: string) => { if (v.length > spazio) throw Object.assign(Error('pieno'), { name: 'QuotaExceededError' }); mem.set(k, v) } } })
const { useStato, VUOTO, esporta, datiOra } = await import('../lib/stato')
const S = await import('../lib/salvataggi')
const st = () => useStato.getState(), lista = () => S.useSalva.getState().lista
const gioca = (x = {}) => useStato.setState({ ...structuredClone(VUOTO), partita: 'p1', iniziato: true, nome: 'Zoè', starter: 'fuoco', m: 3, presi: { 498: 1 }, visti: { 498: 1, 504: 1 }, squadra: [{ id: 498, liv: 14, mosse: [] }], ...x })
beforeEach(() => { spazio = Infinity; mem.clear(); S.rileggi(); gioca() })

describe('salvataggi', () => {
  it('salva, va avanti, torna indietro e annulla', () => {
    const s = S.scatta('mano', '  Prima di Aloé  ')!; expect(s.nome).toBe('Prima di Aloé')
    st().set({ m: 9, nome: 'Altro', presi: {}, squadra: [], audio: true, stagione: 2 })
    const annulla = S.carica(s); expect([st().m, st().nome, st().presi[498], st().squadra[0].liv]).toEqual([3, 'Zoè', 1, 14])
    expect([st().audio, st().stagione]).toEqual([true, 2]) // le preferenze non tornano indietro
    expect(lista().filter(x => x.genere === 'prima')).toHaveLength(1)
    annulla(); expect([st().m, st().nome]).toEqual([9, 'Altro']); expect(lista().filter(x => x.genere === 'prima')).toHaveLength(0)
  })
  it('una fermata raggiunta lascia un salvataggio, una già passata no', () => {
    const s = S.avanza(4)!; expect([s.genere, s.dati.m, st().m]).toEqual(['tappa', 4, 4]); expect(S.avanza(4)).toBeNull(); expect(S.avanza(2)).toBeNull(); expect(S.avanza(99)).toBeNull(); expect(lista()).toHaveLength(1)
  })
  it('tutta la linea sta nell’elenco, una tappa per fermata', () => { gioca({ m: 0 }); for (let m = 1; m <= 30; m++) S.avanza(m); expect(new Set(lista().map(x => x.dati.m)).size).toBe(30); S.rileggi(); expect(lista()).toHaveLength(30) })
  it('salvare due volte lo stesso momento non fa doppioni', () => { S.scatta('mano'); S.scatta('mano'); expect(lista()).toHaveLength(1); st().set({ m: 5 }); S.scatta('mano'); expect(lista()).toHaveLength(2) })
  it('un salvataggio è una copia: giocare dopo non lo cambia', () => { const s = S.scatta('mano')!; st().scambia('presi', 504); expect(s.dati.presi[504]).toBeUndefined(); S.carica(s); st().scambia('presi', 505); expect(lista().find(x => x.id === s.id)!.dati.presi[505]).toBeUndefined() })
  it('se lo spazio finisce sacrifica gli automatici vecchi, mai quelli a mano', () => {
    const a = S.scatta('mano', 'mio')!; for (let m = 4; m < 12; m++) S.avanza(m); spazio = mem.get(S.POSTO)!.length
    expect(S.avanza(12)).not.toBeNull(); expect(lista().some(x => x.id === a.id)).toBe(true); expect(lista()[0].dati.m).toBe(12); expect(lista().some(x => x.dati.m === 4)).toBe(false)
    spazio = 10; const n = lista().length; st().set({ m: 20 }); expect(S.scatta('mano', 'no')).toBeNull(); expect(lista()).toHaveLength(n)
  })
  it('un elenco illeggibile viene messo da parte, non cancellato', () => { mem.set(S.POSTO, '{rotto'); S.rileggi(); expect(lista()).toEqual([]); expect(mem.get(S.POSTO + '-rotto')).toBe('{rotto') })
  it('elimina e rimetti', () => { const s = S.scatta('mano')!; S.togli(s.id); expect(lista()).toHaveLength(0); S.rimetti(s); expect(lista()[0].id).toBe(s.id); S.rinomina(s.id, 'Nuovo'); expect(S.titoloDi(lista()[0])).toBe('Nuovo') })
})
describe('file e codici', () => {
  it('andata e ritorno su un altro dispositivo', () => {
    S.scatta('mano', 'A'); S.avanza(4); const f = S.impacchetta(lista(), { 'p-498': 'data:image/png;base64,AAAA' }), prima = lista().map(x => [x.id, x.nome, x.dati])
    mem.clear(); S.rileggi(); useStato.setState(structuredClone(VUOTO)); const p = S.spacchetta(f), r = S.accogli(p.scatti)
    expect([r.nuovi.length, r.gia, r.ok]).toEqual([2, 0, true]); expect(lista().map(x => [x.id, x.nome, x.dati])).toEqual(prima); expect(S.accogli(S.spacchetta(f).scatti)).toMatchObject({ nuovi: [], gia: 2 })
    S.carica(lista().find(x => x.nome === 'A')!); expect([st().iniziato, st().nome, st().m]).toEqual([true, 'Zoè', 3])
  })
  it('importare non tocca la partita in corso e non svela fermate più avanti', () => {
    gioca({ m: 24 }); S.scatta('mano'); const f = S.impacchetta(lista()); mem.clear(); S.rileggi(); gioca({ m: 3 }); const prima = datiOra()
    S.accogli(S.spacchetta(f).scatti); expect(datiOra()).toEqual(prima); expect(S.coperto(lista()[0], 3, true)).toBe(true); expect(S.coperto(lista()[0], 24, true)).toBe(false); S.rileggi(); expect(S.coperto(lista()[0], 3, true)).toBe(true)
  })
  it('legge ancora i codici della prima versione', () => { const { partita: _, ...v } = datiOra(); void _; const c = btoa(unescape(encodeURIComponent(JSON.stringify(v)))); expect(S.spacchetta(c.slice(0, 30) + '\n ' + c.slice(30)).scatti[0].dati).toMatchObject({ nome: 'Zoè', m: 3, partita: '' }); expect(S.spacchetta(esporta()).scatti[0].dati.partita).toBe('p1') })
  it('rifiuta con una frase ciò che non è suo', () => {
    for (const t of ['', 'ciao', '{', '{}', '[]', 'null', '{"app":"altro","salvataggi":[]}', '{"app":"taccuino-di-unima","salvataggi":[]}', '{"app":"taccuino-di-unima","salvataggi":[null,3,{"dati":{"nome":"x"}}]}', '{"app":"taccuino-di-unima","formato":2,"salvataggi":[]}']) expect(() => S.spacchetta(t), t).toThrow(/[a-zà-ù]\.$/)
  })
  it('ripulisce i valori impossibili', () => {
    const cattivo = { app: 'taccuino-di-unima', salvataggi: [{ id: '<x>', quando: 'ieri', nome: 7, cielo: { stagione: 9, momento: 'constructor', meteo: 'x' }, dati: { m: 1e9, starter: 'boh', nome: '<b>' + 'a'.repeat(99), presi: { 498: 1, 9999: 1, __proto__x: 1 }, squadra: [{ id: 498, liv: 5000, mosse: [1, 1, 'x', 99999] }, { id: 9999 }, null, 3], trovati: ['no', 3], vinte: 'x', meteo: 'toString', stagione: 12, tema: 'rosa' } }], immagini: { 'p-498': 'javascript:alert(1)', '../x': 'data:image/png;base64,AA' } }
    const { scatti: [s], immagini } = S.spacchetta(JSON.stringify(cattivo)); expect(immagini).toEqual({}); expect(s.id).toMatch(/^[a-z0-9]+$/); expect(Object.keys(s.dati).sort()).toEqual(Object.keys(VUOTO).sort())
    expect(s.dati).toMatchObject({ m: 30, starter: 'erba', presi: { 498: 1 }, visti: { 498: 1 }, squadra: [{ id: 498, liv: 100, mosse: [1] }], trovati: [], vinte: [], meteo: null, stagione: 3, tema: 'auto' }); expect(s.dati.nome).toHaveLength(14); expect(s.cielo.stagione).toBeLessThan(4)
  })
  it('il nome del file è pulito', () => { const s = S.scatta('mano', 'Perché no? / Città')!; expect(S.nomeFile([s])).toMatch(/^taccuino-unima-perche-no-citta-\d{4}-\d\d-\d\d\.json$/) })
})
