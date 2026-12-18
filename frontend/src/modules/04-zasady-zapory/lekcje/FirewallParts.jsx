import {sourceKey} from '../../wspolne/teoria/sourceKey.js'
import {Introduction, LessonClosing, Example} from '../../wspolne/teoria/LessonGuide.jsx'
import {Fragment} from 'react'
import './FirewallIntro.css'

export function Choices({title,items,value,onChange}) {
    return <div className="fi-options" role="group" aria-label={title}>
        <strong>{title}</strong>
        {items.map((label,i)=><button type="button" key={label} aria-pressed={i===value} onClick={()=>onChange(i)}>{label}</button>)}
    </div>
}

export function TextBlock({block}) {
    return <section className="fi-reading">
        <div className="fi-reading-copy">
            <h3>{block.heading}</h3>
            {block.paragraphs.map(p => <p key={p}>{p}</p>)}
        </div>
        {(block.example || block.note) && <div className="fi-reading-extra">
            {block.example && <Example className="fi-note" title={block.example.title} steps={block.example.steps}/>}
            {block.note && <aside>{block.note}</aside>}
        </div>}
    </section>
}

export function Endpoint({icon:Icon,label,detail}) {
    return <div className="fi-end"><Icon size={34} aria-hidden="true"/><strong>{label}</strong><code>{detail}</code></div>
}

export function Cards({roles}) {
    return <div className="fi-cards">{roles.map(([Icon,title,desc,tag])=><section key={title}>
            <h4><Icon size={26}/>{title}</h4><p>{desc}</p><small>{tag}</small>
        </section>)}</div>
}

export function Closing({lesson}) {
    const refs = lesson.references.map(sourceKey).filter(Boolean)
    return <div className="ng ng-end" style={{'--nt-color':'var(--coral)'}}>
        <LessonClosing summary={lesson.summary} refs={refs}/>
        {lesson.references.filter(text=>!sourceKey(text)).map(text=><p key={text}>{text}</p>)}
    </div>
}

export function Decision({allow}) {
    return <span className="fw-decision" data-allow={allow}>{allow ? 'ALLOW' : 'DENY'}</span>
}

export function Verdict({allow,children}) {
    return <div className="fi-result" role="status" data-allow={allow}>
        <strong>{allow?'ALLOW':'DENY'}</strong> {children}
    </div>
}

export function Lesson({lesson,roles,children}) {
    return <article className="fi41">
        <Introduction lesson={lesson}/>
        <Cards roles={roles}/>
        {lesson.blocks.map((block,i)=><Fragment key={block.heading}>
            <TextBlock block={block}/>
            {children[i]}
        </Fragment>)}
        <Closing lesson={lesson}/>
    </article>
}
