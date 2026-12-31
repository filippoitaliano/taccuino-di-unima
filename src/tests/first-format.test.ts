// The first saves were written with Italian field names. They must open for good, and what we write today must be the same, letter for letter.
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
const F = JSON.parse(readFileSync(new URL('./samples/first-format.json', import.meta.url), 'utf8')) as { storage: Record<string, { state: unknown }>; file: { salvataggi: unknown[]; immagini: unknown }; code: string; finished: Record<string, unknown> }
const NAME = 'taccuino-di-unima', box = new Map<string, string>()
beforeEach(() => { vi.resetModules(); box.clear(); for (const [k, v] of Object.entries(F.storage)) box.set(k, JSON.stringify(v)); vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k) }) })
const kept = (k: string) => JSON.parse(box.get(NAME + k)!) as { state: unknown }

describe('the first save format', () => {
  it('every store reads it and writes back exactly the same', async () => {
    const st = await import('../lib/state'), ca = await import('../lib/cartridge'), di = await import('../lib/diary'), gy = await import('../lib/gym'), bu = await import('../lib/buildings'), ju = await import('../lib/juniper'), li = await import('../lib/live'), au = await import('../lib/auto')
    expect(st.useJournal.getState()).toMatchObject({ started: true, name: 'Zoè', hero: 'f', starter: 'grass', theme: 'dark', weather: 'rain', calm: true, m: 14, images: true, readLegends: ['nero', 'ascolta'] }); expect(st.useJournal.getState().team[0]).toEqual({ id: 499, level: 31, moves: [52, 488, 33, 111], holds: 249 })
    expect(ca.useCartridge.getState().c!.team.map(c => c.state)).toEqual(['sleep', 'poison', 'burn', 'frost', 'paralysis', 'badPoison'].slice(0, ca.useCartridge.getState().c!.team.length)); expect(ca.useCartridge.getState().c!.box!.names[0]).toBe('Amici')
    expect(new Set(di.useDiary.getState().d!.done.map(f => f.k))).toEqual(new Set(['beginning', 'place', 'companion', 'levelUp', 'evolve', 'ko', 'badge', 'shiny', 'dex'])); expect(gy.useGyms.getState().byGym['x:nacrene-city']).toEqual({ winsCount: 2, leader: true, beaten: true })
    expect(bu.useBuildings.getState().learned).toEqual({ 12: 'center', 13: 'gym', 14: 'museum', 15: 'lab', 16: 'school', 17: 'shop', 18: 'office', 19: 'house', 20: 'outside' }); expect(ju.useMemory.getState().said.abc123.slice(0, 3)).toEqual(['k:caughtFirst', 'k:shiny', 'k:bornAt']); expect(ju.useMemory.getState().said.aralia).toEqual(['s:1'])
    expect(li.useBond.getState()).toMatchObject({ bond: { name: 'Zoè', journey: 'abc123' }, follow: true }); expect(li.usePaired.getState().key).toBe('ab12'); expect(au.useAuto.getState()).toMatchObject({ on: true, announcements: false, juniper: true })
    const all: [string, { setState: (f: (s: never) => object) => void }][] = [['', st.useJournal], ['-cartuccia', ca.useCartridge], ['-diario', di.useDiary], ['-palestre', gy.useGyms], ['-edifici', bu.useBuildings], ['-aralia', ju.useMemory], ['-3ds', li.useBond], ['-abbinato', li.usePaired], ['-auto', au.useAuto]]
    for (const [k, s] of all) { box.delete(NAME + k); s.setState(() => ({})); expect(kept(k), k).toEqual(F.storage[NAME + k]) }
    expect(Object.keys(F.storage).sort()).toEqual([...all.map(x => NAME + x[0]), NAME + '-salvataggi'].sort())
  })
  it('the list of saves, the file and the code are the same as ever', async () => {
    const sa = await import('../lib/saves'), st = await import('../lib/state'); expect(sa.useSaves.getState().list.map(s => s.kind)).toEqual(['before', 'stage', 'hand']); const l = sa.useSaves.getState().list
    expect(sa.putBack(l[0])).toBe(true); expect(kept('-salvataggi')).toEqual(F.storage[NAME + '-salvataggi'])
    const { shots, images } = sa.unpack(JSON.stringify(F.file)); expect(shots).toEqual(l); expect(images).toEqual(F.file.immagini); const again = JSON.parse(sa.pack(shots, images)); expect(again).toEqual({ ...F.file, creato: again.creato })
    const inside = (c: string) => JSON.parse(decodeURIComponent(escape(atob(c)))) as object; expect(inside(st.toCode(st.fromCode(F.code)))).toEqual(inside(F.code)); expect(sa.unpack(F.code).shots[0].data.starter).toBe('grass')
  })
  it('a cartridge fills in the same things as before', async () => {
    const { whatsNew } = await import('../lib/live'), { useJournal } = await import('../lib/state'), { openSav, readGame } = await import('../lib/gen5'), { toStored } = await import('../lib/stored')
    expect(JSON.parse(JSON.stringify(toStored(whatsNew(useJournal.getState(), readGame(openSav(new Uint8Array(gunzipSync(readFileSync(new URL('./samples/finished.sav.gz', import.meta.url))))))))))).toEqual(F.finished)
  })
})
