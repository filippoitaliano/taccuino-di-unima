import { readFileSync, readdirSync } from 'node:fs'
import { expect, it } from 'vitest'
import { PLACES } from '../data/places'

// Style sheets hold for the whole app: two parts giving the same name to different things spoil each other.
const WANTED = ['.hero', '.panelBox'] // sky.css touches them up on purpose
it('no style name is defined in two different sheets', () => {
  const where = new Map<string, Set<string>>()
  for (const f of ['index.html', ...readdirSync('src').filter(f => f.endsWith('.css')).map(f => 'src/' + f)]) {
    const s = readFileSync(f, 'utf8').replace(/\/\*[^]*?\*\//g, '')
    for (const [, choices] of (f.endsWith('.html') ? (s.match(/<style>([^]*?)<\/style>/)?.[1] ?? '') : s).matchAll(/([^{}]+)\{[^{}]*\}/g))
      for (const c of choices.split(/,(?![^(]*\))/).map(x => x.trim())) if (/^\.[\w-]+$/.test(c)) where.set(c, (where.get(c) ?? new Set()).add(f))
  }
  expect(where.size).toBeGreaterThan(100)
  expect([...where].filter(([c, f]) => f.size > 1 && !WANTED.includes(c)).map(([c, f]) => `${c}: ${[...f].join(', ')}`)).toEqual([])
})
it('i fogli delle lotte non riusano un nome che altrove ha già un significato', () => {
  const names = (s: string) => new Set([...s.replace(/\/\*[^]*?\*\//g, '').matchAll(/([^{}]+)\{/g)].flatMap(([, x]) => [...x.matchAll(/\.([a-z][\w-]*)/g)].map(y => y[1])))
  const loners = new Set<string>(); for (const f of readdirSync('src').filter(f => f.endsWith('.css') && f !== 'anime.css')) for (const [, x] of readFileSync('src/' + f, 'utf8').replace(/\/\*[^]*?\*\//g, '').matchAll(/([^{}]+)\{[^{}]*\}/g)) for (const c of x.split(',')) { const m = /^\.([\w-]+)$/.exec(c.trim()); if (m) loners.add(m[1]) }
  const ON_PURPOSE = ['liveStage', 'introduce', 'state', 'portrait', 'seal', 'srOnly', 'calm'] // quelli che si vestono in modo diverso proprio nelle lotte
  expect([...names(readFileSync('src/anime.css', 'utf8'))].filter(n => loners.has(n) && !ON_PURPOSE.includes(n))).toEqual([])
})
it('nessuna animazione è definita due volte', () => {
  const where = new Map<string, string[]>()
  for (const f of readdirSync('src').filter(f => f.endsWith('.css'))) for (const [, n] of readFileSync('src/' + f, 'utf8').matchAll(/@keyframes ([\w-]+)/g)) where.set(n, [...(where.get(n) ?? []), f])
  expect([...where].filter(([, f]) => new Set(f).size > 1).map(([n, f]) => `${n}: ${f.join(', ')}`)).toEqual([])
})
it('i tipi di luogo, che diventano classi delle etichette sulla mappa, non sono nomi di altri riquadri', () => {
  const types = new Set(PLACES.map(l => l.k as string)), loners: string[] = []
  for (const f of readdirSync('src').filter(f => f.endsWith('.css'))) for (const [, x] of readFileSync('src/' + f, 'utf8').replace(/\/\*[^]*?\*\//g, '').matchAll(/([^{}]+)\{[^{}]*\}/g)) for (const c of x.split(',')) { const m = /^\.([\w-]+)$/.exec(c.trim()); if (m && types.has(m[1])) loners.push(`${f}: .${m[1]}`) }
  expect(loners).toEqual([])
})
