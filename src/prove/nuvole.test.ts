import { describe, expect, it } from 'vitest'
import { LUOGHI, STRADE } from '../data/luoghi'
import { nuvoletta, pienezza, semina, VICINO } from '../world/nuvole'
import { campoPiazze, daDipingere } from '../world/terreno'
import { MODELLI } from '../world/case'
describe('le zone da scoprire', () => {
  it('sul terreno si dipingono solo i sentieri e le piazze che si conoscono', () => { for (const m of [0, 2, 8, 16, 27]) { const noto = (id: string) => LUOGHI.find(l => l.id === id)!.m <= m, { vie, piazze } = daDipingere(noto); expect(vie.every(([a, b]) => noto(a) && noto(b))).toBe(true); expect(piazze.every(l => l.m <= m)).toBe(true); if (m < 8) expect(vie.length).toBeLessThan(STRADE.length) } expect(daDipingere(() => true).vie).toHaveLength(STRADE.length) })
  it('nessuna nuvola addosso ai posti già scoperti', () => { for (const m of [0, 2, 8, 16]) { const noti = LUOGHI.filter(l => l.m <= m); for (const p of semina()) if (noti.some(l => Math.hypot(l.x - p.x, l.y - p.y) <= VICINO)) expect(pienezza(p.x, p.y, noti)).toBe(0) } })
  it('sono poche e leggere, e a mappa scoperta spariscono', () => { const n = semina(); expect(n.length).toBeGreaterThan(40); expect(n.length * nuvoletta().attributes.position.count / 3).toBeLessThan(260000); expect(n.filter(p => pienezza(p.x, p.y, LUOGHI) > 0.7)).toHaveLength(0) })
})
it('ogni vetro ha un numero solo: niente sfarfallio di notte', () => { for (const [n, m] of Object.entries(MODELLI)) { const q = m.geo().attributes.parte; for (let i = 0; i < q.count; i += 3) expect(q.getX(i) === q.getX(i + 1) && q.getX(i) === q.getX(i + 2), n).toBe(true) } })
it('si lastrica solo dove si è arrivati', () => { const n = (m: number) => { const d = campoPiazze([], id => LUOGHI.find(l => l.id === id)!.m <= m).image.data as Uint8Array; let t = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 127) t++; return t }; expect(n(-1)).toBe(0); expect(n(0)).toBeGreaterThan(0); expect(n(27)).toBeGreaterThan(n(5)) })
