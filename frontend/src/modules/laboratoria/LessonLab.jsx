import CompareSubnets from '../s01/SubnetComparisonLab.jsx'
import ServiceFlow from './ServiceFlowLab.jsx'
import FirewallDecision from './FirewallDecisionLab.jsx'
import RuleOrder from './RuleOrderLab.jsx'
import ZoneAccess from './ZoneAccessLab.jsx'
import LogInspector from './LogInspectorLab.jsx'
import './LessonLab.css'

const examples = {
    's01-l02': [CompareSubnets, 's01-e02'],
    's02-l02': [ServiceFlow, 's02-e01'],
    's03-l02': [FirewallDecision, 's03-e01'],
    's04-l02': [RuleOrder, 's04-e02'],
    's05-l03': [ZoneAccess, 's05-e01'],
    's06-l01': [LogInspector, 's06-e02'],
}

export default function LessonLab({ lessonId, items, onSelect }) {
    const example = examples[lessonId]
    if (!example) return null

    const [Example, exerciseId] = example
    const exerciseIndex = items.findIndex(item =>
        item.id === exerciseId && item.implementation_status === 'ready'
    )

    return (
        <div className="lesson-lab-slot">
            <Example />
            {exerciseIndex >= 0 && (
                <button type="button" className="lesson-lab-next" onClick={() => onSelect(exerciseIndex)}>
                    Przećwicz: {items[exerciseIndex].title}
                </button>
            )}
        </div>
    )
}
