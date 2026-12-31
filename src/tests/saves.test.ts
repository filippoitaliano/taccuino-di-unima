import { beforeEach, describe, expect, it } from 'vitest'
// a fake localStorage, with an adjustable limit on room
let space = Infinity
const mem = new Map<string, string>()
Object.assign(globalThis, { localStorage: { getItem: (k: string) => mem.get(k) ?? null, removeItem: (k: string) => void mem.delete(k), setItem: (k: string, v: string) => { if (k.endsWith('-salvataggi') && v.length > space) throw Object.assign(Error('full'), { name: 'QuotaExceededError' }); mem.set(k, v) } } })
const { useJournal, EMPTY, exportCode, currentData } = await import('../lib/state')
const S = await import('../lib/saves')
const st = () => useJournal.getState(), list = () => S.useSaves.getState().list
const playing = (x = {}) => useJournal.setState({ ...structuredClone(EMPTY), journey: 'p1', started: true, name: 'Zoè', starter: 'fire', m: 3, caught: { 498: 1 }, seen: { 498: 1, 504: 1 }, team: [{ id: 498, level: 14, moves: [] }], ...x })
beforeEach(() => { space = Infinity; mem.clear(); S.reread(); playing() })

describe('saves', () => {
  it('saves, moves on, goes back and undoes', () => {
    const s = S.snap('hand', '  Prima di Aloé  ')!; expect(s.name).toBe('Prima di Aloé')
    st().set({ m: 9, name: 'Altro', caught: {}, team: [], audio: true, season: 2 })
    const undo = S.load(s); expect([st().m, st().name, st().caught[498], st().team[0].level]).toEqual([3, 'Zoè', 1, 14])
    expect([st().audio, st().season]).toEqual([true, 2]) // preferences do not go back
    expect(list().filter(x => x.kind === 'before')).toHaveLength(1)
    undo(); expect([st().m, st().name]).toEqual([9, 'Altro']); expect(list().filter(x => x.kind === 'before')).toHaveLength(0)
  })
  it('a stop reached leaves a save, one already passed does not', () => {
    const s = S.advance(4)!; expect([s.kind, s.data.m, st().m]).toEqual(['stage', 4, 4]); expect(S.advance(4)).toBeNull(); expect(S.advance(2)).toBeNull(); expect(S.advance(99)).toBeNull(); expect(list()).toHaveLength(1)
  })
  it('the whole line fits in the list, one entry per stop', () => { playing({ m: 0 }); for (let m = 1; m <= 30; m++) S.advance(m); expect(new Set(list().map(x => x.data.m)).size).toBe(30); S.reread(); expect(list()).toHaveLength(30) })
  it('saving the same moment twice makes no duplicates', () => { S.snap('hand'); S.snap('hand'); expect(list()).toHaveLength(1); st().set({ m: 5 }); S.snap('hand'); expect(list()).toHaveLength(2) })
  it('a save is a copy: playing on does not change it', () => { const s = S.snap('hand')!; st().toggle('caught', 504); expect(s.data.caught[504]).toBeUndefined(); S.load(s); st().toggle('caught', 505); expect(list().find(x => x.id === s.id)!.data.caught[505]).toBeUndefined() })
  it('if room runs out it sacrifices the old automatic ones, never those made by hand', () => {
    const a = S.snap('hand', 'mine')!; for (let m = 4; m < 12; m++) S.advance(m); space = mem.get(S.SLOT)!.length
    expect(S.advance(12)).not.toBeNull(); expect(list().some(x => x.id === a.id)).toBe(true); expect(list()[0].data.m).toBe(12); expect(list().some(x => x.data.m === 4)).toBe(false)
    space = 10; const n = list().length; st().set({ m: 20 }); expect(S.snap('hand', 'no')).toBeNull(); expect(list()).toHaveLength(n)
  })
  it('an unreadable list is set aside, not deleted', () => { mem.set(S.SLOT, '{rotto'); S.reread(); expect(list()).toEqual([]); expect(mem.get(S.SLOT + '-rotto')).toBe('{rotto') })
  it('delete and put back', () => { const s = S.snap('hand')!; S.remove(s.id); expect(list()).toHaveLength(0); S.putBack(s); expect(list()[0].id).toBe(s.id); S.rename(s.id, 'Nuovo'); expect(S.titleOf(list()[0])).toBe('Nuovo') })
})
describe('files and codes', () => {
  it('there and back on another device', () => {
    S.snap('hand', 'A'); S.advance(4); const f = S.pack(list(), { 'p-498': 'data:image/png;base64,AAAA' }), before = list().map(x => [x.id, x.name, x.data])
    mem.clear(); S.reread(); useJournal.setState(structuredClone(EMPTY)); const p = S.unpack(f), r = S.welcome(p.shots)
    expect([r.arrivals.length, r.already, r.ok]).toEqual([2, 0, true]); expect(list().map(x => [x.id, x.name, x.data])).toEqual(before); expect(S.welcome(S.unpack(f).shots)).toMatchObject({ arrivals: [], already: 2 })
    S.load(list().find(x => x.name === 'A')!); expect([st().started, st().name, st().m]).toEqual([true, 'Zoè', 3])
  })
  it('importing does not touch the current game and does not reveal stops further on', () => {
    playing({ m: 24 }); S.snap('hand'); const f = S.pack(list()); mem.clear(); S.reread(); playing({ m: 3 }); const before = currentData()
    S.welcome(S.unpack(f).shots); expect(currentData()).toEqual(before); expect(S.hiddenPart(list()[0], 3, true)).toBe(true); expect(S.hiddenPart(list()[0], 24, true)).toBe(false); S.reread(); expect(S.hiddenPart(list()[0], 3, true)).toBe(true)
  })
  it('still reads the codes of the first version', () => { const { journey: _, ...v } = currentData(); void _; const c = btoa(unescape(encodeURIComponent(JSON.stringify(v)))); expect(S.unpack(c.slice(0, 30) + '\n ' + c.slice(30)).shots[0].data).toMatchObject({ name: 'Zoè', m: 3, journey: '' }); expect(S.unpack(exportCode()).shots[0].data.journey).toBe('p1') })
  it('refuses with a sentence what is not its own', () => {
    for (const t of ['', 'ciao', '{', '{}', '[]', 'null', '{"app":"altro","salvataggi":[]}', '{"app":"taccuino-di-unima","salvataggi":[]}', '{"app":"taccuino-di-unima","salvataggi":[null,3,{"dati":{"nome":"x"}}]}', '{"app":"taccuino-di-unima","formato":2,"salvataggi":[]}']) expect(() => S.unpack(t), t).toThrow(/[a-zà-ù]\.$/)
  })
  it('cleans up impossible values', () => {
    const villain = { app: 'taccuino-di-unima', salvataggi: [{ id: '<x>', quando: 'ieri', nome: 7, cielo: { stagione: 9, momento: 'constructor', meteo: 'x' }, dati: { m: 1e9, starter: 'boh', nome: '<b>' + 'a'.repeat(99), presi: { 498: 1, 9999: 1, __proto__x: 1 }, squadra: [{ id: 498, liv: 5000, mosse: [1, 1, 'x', 99999] }, { id: 9999 }, null, 3], trovati: ['no', 3], vinte: 'x', meteo: 'toString', stagione: 12, tema: 'rosa' } }], immagini: { 'p-498': 'javascript:alert(1)', '../x': 'data:image/png;base64,AA' } }
    const { shots: [s], images } = S.unpack(JSON.stringify(villain)); expect(images).toEqual({}); expect(s.id).toMatch(/^[a-z0-9]+$/); expect(Object.keys(s.data).sort()).toEqual(Object.keys(EMPTY).sort())
    expect(s.data).toMatchObject({ m: 30, starter: 'grass', caught: { 498: 1 }, seen: { 498: 1 }, team: [{ id: 498, level: 100, moves: [1] }], found: [], wins: [], weather: null, season: 3, theme: 'auto' }); expect(s.data.name).toHaveLength(14); expect(s.sky.season).toBeLessThan(4)
  })
  it('the file name is clean', () => { const s = S.snap('hand', 'Perché no? / Città')!; expect(S.fileName([s])).toMatch(/^taccuino-unima-perche-no-citta-\d{4}-\d\d-\d\d\.json$/) })
})
