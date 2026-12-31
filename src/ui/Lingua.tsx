import { changeLang, lang, type Lang } from '../i18n'
import { suona } from '../lib/suoni'

const LANGS: [Lang, string][] = [['it', 'Italiano'], ['en', 'English']]
/** Italian or English: each name is written in its own language, so nobody gets lost. */
export const ScegliLingua = () => <div className="segmenti lingua" role="group" aria-label="Lingua / Language">{LANGS.map(([l, n]) => <button key={l} type="button" lang={l} className={l === lang ? 'si' : ''} aria-pressed={l === lang} onClick={() => { suona.tic(); if (l !== lang) changeLang(l) }}>{n}</button>)}</div>
