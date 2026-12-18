import {useState} from 'react'
import {BriefcaseBusiness, Lightbulb, BookOpen} from 'lucide-react'
import {SourceLinks} from './SourceLinks.jsx'
import './LessonGuide.css'

export function Introduction({lesson}) {
    return <div className="ng intro"><p>{lesson.intro ?? lesson.introduction ?? lesson.overview}</p></div>
}

function Comparison({children}) {
    return <div className="ng ng-reading" data-columns={children.length}>{children}</div>
}

export function Example({title, steps, className = 'ng-example'}) {
    return <section className={className}>
        <h3>{title}</h3>
        <ol>{steps.map(step => <li key={step}>{step}</li>)}</ol>
    </section>
}

export function Reading({lesson,parts=[],context=false}) {
    const texts=parts.map(index=>lesson.parts[index])
    if(context) texts.push(lesson.context)
    return <Comparison>
        {texts.map(([title,...body])=><section key={title}>
            <h3>{title}</h3>
            {body.map(p=><p key={p}>{p}</p>)}
        </section>)}
    </Comparison>
}

export function Guide({children}) {
    return <div className="ng ng-guide" aria-live="polite">
        <Lightbulb size={19}/><p><strong>Co widać w modelu?</strong> {children}</p>
    </div>
}

export function WrapUp({lesson}) {
    const [active,select]=useState(0)
    const [example,...steps]=lesson.example ?? []
    const [,symptom,explanation]=lesson.cases?.[active] ?? []
    return <div className="ng ng-end">
        {example && <Example title={example} steps={steps}/>}
        {!!lesson.cases?.length && <div className="ng-case">
            <h3><BriefcaseBusiness/>{lesson.caseTitle}</h3>
            <p>{lesson.caseLead}</p>
            <div className="ng-switch" role="group" aria-label="Wybierz obserwację">
                {lesson.cases.map(([label],i)=><button type="button" key={label} aria-pressed={i===active}
                    onClick={()=>select(i)}>{label}</button>)}
            </div>
            <div className="ng-result" aria-live="polite">
                <div><strong>Obserwacja</strong><p>{symptom}</p></div>
                <div><strong>Jak to zinterpretować?</strong><p>{explanation}</p></div>
            </div>
        </div>}
        <LessonClosing summary={[lesson.takeaway,...lesson.summary]} refs={lesson.refs}/>
    </div>
}

export function LessonClosing({summary,refs}) {
    return <div className="ng-final">
            <div><h3><Lightbulb/>Zapamiętaj</h3>
                <ul>{summary.map(line=><li key={line}>{line}</li>)}</ul>
            </div>
            <div><h3><BookOpen/>Materiały źródłowe</h3><SourceLinks refs={refs}/></div>
        </div>
}
