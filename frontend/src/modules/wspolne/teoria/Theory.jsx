import {WrapUp} from './LessonGuide.jsx'
import '../../03-podstawy-bezpieczenstwa/SecurityGuide.css'
import AccessLesson from '../../03-podstawy-bezpieczenstwa/lekcje/03-uprawnienia/AccessLesson.jsx'
import RiskLesson from '../../03-podstawy-bezpieczenstwa/lekcje/02-ryzyko/RiskLesson.jsx'
import CiaLesson from '../../03-podstawy-bezpieczenstwa/lekcje/01-triada-cia/CiaLesson.jsx'
import {securityTheory} from '../../03-podstawy-bezpieczenstwa/teoria.js'
import './Theory.css'

const securityViews = {
    'security-cia': CiaLesson,
    'security-risk': RiskLesson,
    'security-access': AccessLesson
}

export default function SecurityTheory({id}) {
    const lesson=securityTheory[id]
    const SecurityView=securityViews[id]
    if(!lesson || !SecurityView) return null
    return <div className="nt sg3">
        <SecurityView lesson={lesson}/>
        <WrapUp lesson={lesson}/>
    </div>
}
