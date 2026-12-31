// Le frasi originali del Pokédex. Non sono nel progetto: se le immagini sono accese, il browser le chiede a PokeAPI una specie alla volta.
import { useEffect, useState } from 'react'
import { lang } from '../i18n'
import { useStato } from './stato'

const memo = new Map<number, string[]>()
/** Le frasi di Bianco e Nero, nella lingua scelta, ripulite dagli a capo dello schermo del DS e senza doppioni. */
export function estrai(x: unknown): string[] {
  const l = (x as { flavor_text_entries?: { flavor_text: string; language: { name: string }; version: { name: string } }[] })?.flavor_text_entries; if (!Array.isArray(l)) return []
  const di = (v: string) => l.find(e => e?.language?.name === lang && e?.version?.name === v)?.flavor_text, out = [di('white'), di('black')].filter((t): t is string => typeof t === 'string').map(t => t.replace(/\u00ad\s*/g, '').replace(/\s+/g, ' ').trim()); return [...new Set(out)]
}
export function useVoce(id: number): string[] | null {
  const rete = useStato(s => s.immagini), [v, setV] = useState<string[] | null>(memo.get(id) ?? null)
  useEffect(() => {
    if (!rete) { setV(null); return } if (memo.has(id)) { setV(memo.get(id)!); return }
    const a = new AbortController(); setV(null); fetch(`https://raw.githubusercontent.com/PokeAPI/api-data/master/data/api/v2/pokemon-species/${id}/index.json`, { signal: a.signal }).then(r => (r.ok ? r.json() : null)).then(j => { const t = estrai(j); memo.set(id, t); setV(t) }).catch(() => {}); return () => a.abort()
  }, [id, rete])
  return v
}
