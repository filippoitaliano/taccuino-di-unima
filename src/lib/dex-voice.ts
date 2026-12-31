// The original Pokédex sentences. They are not in the project: if images are on, the browser asks PokeAPI for them one species at a time.
import { useEffect, useState } from 'react'
import { lang } from '../i18n'
import { useJournal } from './state'

const memo = new Map<number, string[]>()
/** The Black and White sentences in the chosen language, without the line breaks of the DS screen and without duplicates. */
export function extract(x: unknown): string[] {
  const l = (x as { flavor_text_entries?: { flavor_text: string; language: { name: string }; version: { name: string } }[] })?.flavor_text_entries; if (!Array.isArray(l)) return []
  const say = (v: string) => l.find(e => e?.language?.name === lang && e?.version?.name === v)?.flavor_text, out = [say('white'), say('black')].filter((t): t is string => typeof t === 'string').map(t => t.replace(/\u00ad\s*/g, '').replace(/\s+/g, ' ').trim()); return [...new Set(out)]
}
export function useVoice(id: number): string[] | null {
  const network = useJournal(s => s.images), [v, setV] = useState<string[] | null>(memo.get(id) ?? null)
  useEffect(() => {
    if (!network) { setV(null); return } if (memo.has(id)) { setV(memo.get(id)!); return }
    const a = new AbortController(); setV(null); fetch(`https://raw.githubusercontent.com/PokeAPI/api-data/master/data/api/v2/pokemon-species/${id}/index.json`, { signal: a.signal }).then(r => (r.ok ? r.json() : null)).then(j => { const t = extract(j); memo.set(id, t); setV(t) }).catch(() => {}); return () => a.abort()
  }, [id, network])
  return v
}
