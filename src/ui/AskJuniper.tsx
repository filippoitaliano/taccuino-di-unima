// In battle the notebook suggests nothing by itself: whoever wants a hand asks the Professor.
import { tr } from '../i18n'
import { play } from '../lib/sounds'
import { Bust } from './Juniper'

export const AskJuniper = ({ act, text = tr('Ask Juniper') }: { act: () => void; text?: string }) => <button className="ask-ar" onClick={() => { play.open(); act() }}><span className="roundOne"><Bust u="happy" /></span>{text}</button>
