import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { LUOGHI, STRADE } from '../data/luoghi'
import { creaTerreno, H, PONTI, quota, strada, W } from '../world/terreno'
import { creaPezzi, SITI } from '../world/paese'
import { MODELLI } from '../world/case'
import { Allenatore, cammino } from '../world/allenatore'
import { VUOTO, pulisci } from '../lib/stato'
import { fondi, novita } from '../lib/diretta'
import type { Partita5 } from '../lib/gen5'
const su = () => true
describe('le strade', () => {
  it('partono e arrivano dove devono, senza salti', () => { for (const [a, b] of STRADE) { const p = strada(a, b), A = LUOGHI.find(l => l.id === a)!, B = LUOGHI.find(l => l.id === b)!; if (!PONTI[a]) expect(Math.hypot(p[0].x - A.x, p[0].y - A.y), a).toBeLessThan(0.1); if (!PONTI[b]) expect(Math.hypot(p.at(-1)!.x - B.x, p.at(-1)!.y - B.y), b).toBeLessThan(0.1); for (let i = 1; i < p.length; i++) expect(Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y), `${a} ${b}`).toBeLessThan(2.4) } })
  it('nessuna casa in mezzo alla strada, e tutto poggia per terra', () => { const z = creaPezzi(), v = new THREE.Vector3(), vie = STRADE.flatMap(([a, b]) => strada(a, b)); for (const p of [...z.case_, ...z.centri, ...z.palestre, ...z.abeti, ...z.frondosi]) { v.setFromMatrixPosition(p.m); const x = v.x + W / 2, y = v.z + H / 2; expect(vie.every(q => Math.hypot(q.x - x, q.y - y) > 0.6)).toBe(true); expect(quota(x, y)).toBeGreaterThan(0) } })
  it('ogni città ha i suoi edifici', () => { const z = creaPezzi(), ha = (l: typeof z.centri) => l.map(p => LUOGHI[p.loc].id); expect(ha(z.centri)).toHaveLength(11); expect(ha(z.palestre)).toHaveLength(8); expect(ha(z.case_).filter(x => x === 'nuvema-town').length).toBeGreaterThan(3) })
  it('la superficie disegnata e l’altezza calcolata coincidono', () => { const p = creaTerreno().attributes.position; for (let i = 0; i < p.count; i += 97) { const q = quota(p.getX(i) + W / 2, p.getZ(i) + H / 2); if (q > 0.1) expect(Math.abs(q - p.getY(i))).toBeLessThan(0.02) } })
})
describe('gli edifici', () => {
  const z = creaPezzi(), tutti = [...z.case_, ...z.centri, ...z.palestre]
  it('non si incastrano fra loro, né coi monumenti', () => { const v = [...tutti.map(p => ({ ...p, n: p.tipo })), ...Object.entries(SITI).map(([n, s]) => ({ ...s, n }))]; v.forEach((a, i) => v.slice(i + 1).forEach(b => expect(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.d + b.d) / 2, `${a.n} ${b.n} ${a.x.toFixed(1)},${a.y.toFixed(1)}`).toBe(true))) })
  it('gli alberi stanno fuori dai muri', () => { const v = new THREE.Vector3(); for (const p of [...z.abeti, ...z.frondosi]) { v.setFromMatrixPosition(p.m); expect(z.libero(v.x + W / 2, v.z + H / 2, 0.3)).toBe(true) } })
  it('ogni modellino sta nel suo ingombro ed è fatto bene', () => { for (const [n, m] of Object.entries(MODELLI)) { const g = m.geo(); g.computeBoundingBox(); const b = g.boundingBox!; expect(b.max.x - b.min.x, n).toBeLessThan(m.w + 0.16); expect(b.max.z, n).toBeLessThan(m.d / 2 + 0.3); expect(Math.abs(b.max.y - m.h), n).toBeLessThan(0.35); expect([...g.attributes.position.array, ...g.attributes.normal.array].every(Number.isFinite), n).toBe(true) } })
  it('gli edifici speciali ci sono, uno per posto', () => { const dove = (t: string) => tutti.filter(p => p.tipo === t).map(p => LUOGHI[p.loc].id); expect(dove('scuola')).toEqual(['striaton-city']); expect(dove('museo')).toEqual(['nacrene-city']); expect(dove('emporio')).toEqual(['route-9']); expect(dove('laboratorio')).toContain('nuvema-town') })
})
describe('chi cammina', () => {
  const corri = (a: Allenatore, s: number, ogni = () => {}) => { for (let i = 0; i < s * 20; i++) { a.passo(0.05, i / 20, 20, false); ogni() } }
  it('va a piedi nel posto accanto, senza mai sprofondare', () => { for (const [da, id] of STRADE) { const a = new Allenatore(); a.vai(da, su, true); a.vai(id, su, false); expect(cammino(da, id, su)).not.toBeNull(); let px = a.x, py = a.y, passi = 0; corri(a, 11, () => { expect(Math.hypot(a.x - px, a.y - py)).toBeLessThan(0.5); px = a.x; py = a.y; if (a.cammina) passi++; expect(a.h, `${da} ${id}`).toBeGreaterThan(quota(a.x, a.y) - 0.3) }); expect(passi).toBeGreaterThan(10); const m = strada(da, id).at(-1)!; expect(Math.hypot(a.x - m.x, a.y - m.y), id).toBeLessThan(4.5) } }, 20000)
  it('se è lontano arriva con un balzo', () => { const a = new Allenatore(); a.vai('nuvema-town', su, true); a.vai('opelucid-city', su, false); corri(a, 1.5); const l = LUOGHI.find(x => x.id === 'opelucid-city')!; expect(Math.hypot(a.x - l.x, a.y - l.y)).toBeLessThan(0.2) })
  it('non passa per posti ancora coperti', () => { expect(cammino('route-3', 'pinwheel-forest', id => id !== 'nacrene-city')).toBeNull() })
  it('se cambi zona più volte di fila finisce nell’ultima', () => { const a = new Allenatore(); a.vai('nuvema-town', su, true); for (const x of ['route-1', 'accumula-town', 'route-1', 'nuvema-town', 'route-1']) { a.vai(x, su, false); corri(a, 0.6) } corri(a, 14); const l = LUOGHI.find(x => x.id === 'route-1')!; expect(Math.hypot(a.x - l.x, a.y - l.y)).toBeLessThan(4.5) })
})
describe('allenatore o allenatrice', () => {
  const p = (eroe: 'm' | 'f' | null) => ({ eroe, nome: 'Zoè', tid: 1, medaglie: 0, squadra: [], borsa: [], visti: [], presi: [], mappa: 0, eventi: new Uint8Array(0x3ec), album: [], intera: true, finito: false }) as unknown as Partita5
  it('lo dice la cartuccia, ma chi l’ha scelto a mano ha ragione', () => { expect(fondi(VUOTO, p('f')).eroe).toBe('f'); expect(fondi({ ...VUOTO, eroe: 'm' }, p('f')).eroe).toBe('m'); expect(novita({ ...VUOTO, iniziato: true }, p('f')).eroe).toBe('f'); expect(novita({ ...VUOTO, eroe: 'f' }, p('f'))).not.toHaveProperty('eroe') })
  it('un file strano non rompe niente', () => { expect(pulisci({ ...VUOTO, eroe: 'x' }).eroe).toBeNull(); expect(pulisci({ ...VUOTO, eroe: 'f' }).eroe).toBe('f') })
})
