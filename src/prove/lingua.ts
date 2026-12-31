// The tests read the Italian edition, the one the notebook was born in, unless LINGUA=en.
import { loadLang } from '../i18n'
await loadLang(process.env.LINGUA === 'en' ? 'en' : 'it')
