import { readFileSync, readdirSync } from 'node:fs'
import { expect, it } from 'vitest'
import { LUOGHI } from '../data/luoghi'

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
it('i fogli delle lotte non riusano un nome che altrove ha già un significato', () => {
  const nomi = (s: string) => new Set([...s.replace(/\/\*[^]*?\*\//g, '').matchAll(/([^{}]+)\{/g)].flatMap(([, x]) => [...x.matchAll(/\.([a-z][\w-]*)/g)].map(y => y[1])))
  const soli = new Set<string>(); for (const f of readdirSync('src').filter(f => f.endsWith('.css') && f !== 'anime.css')) for (const [, x] of readFileSync('src/' + f, 'utf8').replace(/\/\*[^]*?\*\//g, '').matchAll(/([^{}]+)\{[^{}]*\}/g)) for (const c of x.split(',')) { const m = /^\.([\w-]+)$/.exec(c.trim()); if (m) soli.add(m[1]) }
  const APPOSTA = ['dalvivo', 'presenta', 'stato', 'ritratto', 'sigillo', 'sr', 'calmo'] // quelli che si vestono in modo diverso proprio nelle lotte
  expect([...nomi(readFileSync('src/anime.css', 'utf8'))].filter(n => soli.has(n) && !APPOSTA.includes(n))).toEqual([])
})
it('nessuna animazione è definita due volte', () => {
  const dove = new Map<string, string[]>()
  for (const f of readdirSync('src').filter(f => f.endsWith('.css'))) for (const [, n] of readFileSync('src/' + f, 'utf8').matchAll(/@keyframes ([\w-]+)/g)) dove.set(n, [...(dove.get(n) ?? []), f])
  expect([...dove].filter(([, f]) => new Set(f).size > 1).map(([n, f]) => `${n}: ${f.join(', ')}`)).toEqual([])
})
it('i tipi di luogo, che diventano classi delle etichette sulla mappa, non sono nomi di altri riquadri', () => {
  const tipi = new Set(LUOGHI.map(l => l.k as string)), soli: string[] = []
  for (const f of readdirSync('src').filter(f => f.endsWith('.css'))) for (const [, x] of readFileSync('src/' + f, 'utf8').replace(/\/\*[^]*?\*\//g, '').matchAll(/([^{}]+)\{[^{}]*\}/g)) for (const c of x.split(',')) { const m = /^\.([\w-]+)$/.exec(c.trim()); if (m && tipi.has(m[1])) soli.push(`${f}: .${m[1]}`) }
  expect(soli).toEqual([])
})
