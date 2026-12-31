// The tests read the Italian edition, the one the notebook was born in, unless LANGUAGE=en.
import { loadLang } from '../i18n'
await loadLang(process.env.LANGUAGE === 'en' ? 'en' : 'it')
