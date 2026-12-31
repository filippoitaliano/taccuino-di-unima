import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import testi from '../i18n/it.json'
import nomi from '../data/gen/names.it.json'

// Every English text in the code must have its Italian, and the other way round: otherwise half a page would change language.
const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap(f => f.isDirectory() ? (f.name === 'prove' || f.name === 'i18n' ? [] : files(join(d, f.name))) : /\.tsx?$/.test(f.name) ? [join(d, f.name)] : [])
const source = files('src').map(f => [f, readFileSync(f, 'utf8')] as const), IT: Record<string, string> = { ...nomi, ...testi }
const keys = source.flatMap(([f, s]) => [...s.matchAll(/\btr\(\s*('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")/g)].map(m => [f, (0, eval)(m[1]) as string] as const))
const holes = (s: string) => [...new Set(s.match(/\{\d\}/g) ?? [])].sort().join()

describe('the two languages', () => {
  it('every text in the code has an Italian version', () => { expect(keys.length).toBeGreaterThan(3000); expect(keys.filter(([, k]) => IT[k] === undefined).map(([f, k]) => f + ': ' + k)).toEqual([]) })
  it('no Italian text is left without its English', () => { const all = source.map(x => x[1]).join('\n') + readFileSync('src/data/gen/incontri.json', 'utf8') + readFileSync('src/data/gen/dex.json', 'utf8'), used = new Set(keys.map(x => x[1])); expect(Object.keys(testi).filter(k => !used.has(k) && !all.includes(JSON.stringify(k).slice(1, -1)))).toEqual([]) })
  it('the placeholders match', () => expect(Object.entries(IT).filter(([k, v]) => holes(v).split(',').some(h => h && !k.includes(h))).map(x => x[0])).toEqual([]))
  it('neither language is empty', () => expect(Object.entries(IT).filter(([k, v]) => !k.trim() || !v.trim()).map(x => x[0])).toEqual([]))
})
