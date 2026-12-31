// Two languages, one source. The English text is written in the code and doubles as the key;
// Italian lives in `it.json` and is loaded before the app starts, so `tr` also works at module level.
// Changing language reloads the page: every table is built once, in one language.

export type Lang = 'en' | 'it'
export const LANG_KEY = 'taccuino-di-unima-lingua'
let dict: Record<string, string> | null = null
export let lang: Lang = 'en'

/** The saved choice; otherwise Italian for journeys that began before English existed, or for Italian browsers. The answer is then remembered. */
export function chosenLang(): Lang {
  let l: Lang = typeof navigator !== 'undefined' && /^it\b/i.test(navigator.language ?? '') ? 'it' : 'en'
  try {
    const v = localStorage.getItem(LANG_KEY); if (v === 'en' || v === 'it') return v
    if (/"iniziato":true/.test(localStorage.getItem('taccuino-di-unima') ?? '')) l = 'it'
    localStorage.setItem(LANG_KEY, l)
  } catch { /* storage blocked: go by the browser */ }
  return l
}
export async function loadLang(l: Lang) { 
  if (l === 'it') { const [a, b] = await Promise.all([import('../data/gen/names.it.json'), import('./it.json')]); dict = { ...(a.default as Record<string, string>), ...(b.default as Record<string, string>) } } else dict = null
  lang = l
}
export function changeLang(l: Lang) { try { localStorage.setItem(LANG_KEY, l) } catch { /* it lasts until the page closes */ } location.reload() }

/**
 * Translates a text. `{0}`, `{1}`… are filled in with the arguments.
 * `Grass@@egg` is "Grass" with a note for the translator: same English word, different Italian one.
 */
export function tr(en: string, ...args: (string | number | null | undefined)[]): string {
  const s = dict?.[en] ?? (en.includes('@@') ? en.slice(0, en.indexOf('@@')) : en)
  return args.length ? s.replace(/\{(\d)\}/g, (_, i: string) => String(args[+i] ?? '')) : s
}
/** Numbers, dates and times. English times use the 24-hour clock, like the game does. */
const LOCALE = { en: ['en-US', 'en-GB'], it: ['it-IT', 'it-IT'] } as const
export const num = (n: number, o?: Intl.NumberFormatOptions) => n.toLocaleString(LOCALE[lang][0], o)
export const date = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString(LOCALE[lang][0], o)
export const time = (d: Date) => d.toLocaleTimeString(LOCALE[lang][1], { hour: '2-digit', minute: '2-digit' })
/** Pokédollars: "₽1,200" or "1.200 ₽". */
export const money = (n: number) => (lang === 'it' ? num(n) + ' ₽' : (n < 0 ? '−' : '') + '₽' + num(Math.abs(n)))
/** A name in the middle of a sentence: Italian lowers the capital, English keeps it for proper names. */
export const midSentence = (s: string) => (lang === 'it' ? s.toLowerCase() : s)
