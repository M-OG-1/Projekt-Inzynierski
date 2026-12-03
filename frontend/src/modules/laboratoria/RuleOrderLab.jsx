import { useState } from 'react'

const rules = [
    {text: 'Zezwól na HTTPS z sieci firmowej', decision: 'Zezwolono'},
    {text: 'Zablokuj HTTPS z hosta testowego', decision: 'Zablokowano'},
]

export default function RuleOrder() {
    const [reversed, setReversed] = useState(false)
    const ordered = reversed ? [rules[1], rules[0]] : rules

    return (
        <section className="addressing-lab lesson-lab">
            <h3>Która reguła zadecyduje?</h3>
            <p>Host testowy należy do sieci firmowej i próbuje połączyć się przez HTTPS. Pasuje do obu reguł.</p>
            <ol className="lesson-lab-rules">
                {ordered.map((rule, index) => (
                    <li key={rule.text}>
                        {rule.text}
                        <button type="button" onClick={() => setReversed(value => !value)}>
                            {index === 0 ? 'Przenieś niżej' : 'Przenieś wyżej'}
                        </button>
                    </li>
                ))}
            </ol>
            <p role="status"><strong>{ordered[0].decision}</strong> · pierwsza pasująca reguła to „{ordered[0].text}”.</p>
        </section>
    )
}
