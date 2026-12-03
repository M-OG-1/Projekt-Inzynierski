import { ArrowRight } from 'lucide-react'

export function Choices({ label, options, value, onChange }) {
    return (
        <fieldset className="lesson-lab-choices">
            <legend>{label}</legend>
            <div>
                {options.map(option => (
                    <button
                        key={option}
                        type="button"
                        aria-pressed={option === value}
                        onClick={() => onChange(option)}
                    >
                        {option}
                    </button>
                ))}
            </div>
        </fieldset>
    )
}

export function Flow({ from, to }) {
    return (
        <div className="lesson-lab-flow">
            <span>{from}</span>
            <ArrowRight size={18} aria-hidden="true" />
            <span>{to}</span>
        </div>
    )
}
