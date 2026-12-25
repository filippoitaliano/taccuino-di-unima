import { readFileSync, readdirSync } from 'node:fs'
import { expect, it } from 'vitest'

// I fogli di stile valgono per tutta l'app: due parti che danno lo stesso nome a cose diverse si rovinano a vicenda.
const VOLUTI = ['.eroe', '.pannello'] // cielo.css li ritocca apposta
it('nessun nome di stile è definito in due fogli diversi', () => {
  const dove = new Map<string, Set<string>>()
  for (const f of ['index.html', ...readdirSync('src').filter(f => f.endsWith('.css')).map(f => 'src/' + f)]) {
    const s = readFileSync(f, 'utf8').replace(/\/\*[^]*?\*\//g, '')
    for (const [, scelte] of (f.endsWith('.html') ? (s.match(/<style>([^]*?)<\/style>/)?.[1] ?? '') : s).matchAll(/([^{}]+)\{[^{}]*\}/g))
      for (const c of scelte.split(/,(?![^(]*\))/).map(x => x.trim())) if (/^\.[\w-]+$/.test(c)) dove.set(c, (dove.get(c) ?? new Set()).add(f))
  }
  expect(dove.size).toBeGreaterThan(100)
  expect([...dove].filter(([c, f]) => f.size > 1 && !VOLUTI.includes(c)).map(([c, f]) => `${c}: ${[...f].join(', ')}`)).toEqual([])
})
it('nessuna animazione è definita due volte', () => {
  const dove = new Map<string, string[]>()
  for (const f of readdirSync('src').filter(f => f.endsWith('.css'))) for (const [, n] of readFileSync('src/' + f, 'utf8').matchAll(/@keyframes ([\w-]+)/g)) dove.set(n, [...(dove.get(n) ?? []), f])
  expect([...dove].filter(([, f]) => new Set(f).size > 1).map(([n, f]) => `${n}: ${f.join(', ')}`)).toEqual([])
})
