import { changeLang, lang, type Lang } from '../i18n'
import { play } from '../lib/sounds'

const LANGS: [Lang, string][] = [['it', 'Italiano'], ['en', 'English']]
/** Italian or English: each name is written in its own language, so nobody gets lost. */
export const ChooseLanguage = () => <div className="segments language" role="group" aria-label="Lingua / Language">{LANGS.map(([l, n]) => <button key={l} type="button" lang={l} className={l === lang ? 'yes' : ''} aria-pressed={l === lang} onClick={() => { play.tick(); if (l !== lang) changeLang(l) }}>{n}</button>)}</div>
