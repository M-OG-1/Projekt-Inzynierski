import {sourceKey} from './sourceKey.js'
import {useState} from 'react'
import {ArrowRight, BookOpen, ScanLine, ShieldCheck} from 'lucide-react'
import {Introduction, LessonClosing, Example} from './LessonGuide.jsx'
import {Cards, Choices, TextBlock} from '../../04-zasady-zapory/lekcje/FirewallParts.jsx'
import './Learning.css'

const icons=[BookOpen,ScanLine,ShieldCheck]

function SplitView({block, panel}) {
    const compact = !block.example && !block.note && (panel?.type === Inspect || panel?.type === Sequence)
    return <div className={compact ? 'learn-part learn-split' : 'learn-part'}>
        <TextBlock block={block}/>
        {panel}
    </div>
}

export function Chapter({lesson,item,topics,panels}){
    const local=Boolean(lesson.parts)
    const blocks=local?lesson.parts.map(([heading,...paragraphs])=>({heading,paragraphs})):lesson.blocks
    const roles=(topics??lesson.cards).map(([title,tag,body],i)=>[icons[i],title,body,tag])
    const refs=lesson.refs??lesson.references.map(sourceKey).filter(Boolean)
    const extra=lesson.references?.filter(text=>!sourceKey(text))
    return <article className="fi41 learn">
        <Introduction lesson={item ?? lesson}/>
        <Cards roles={roles}/>
        {blocks.map((block, i) => <SplitView key={block.heading} block={block} panel={panels[i]}/>)}
        {local && <Example className="fi-note" title={lesson.example[0]} steps={lesson.example.slice(1)}/>}
        <div className="ng ng-end">
            <LessonClosing summary={local?[lesson.takeaway]:lesson.summary} refs={refs}/>
            {extra?.map(text=><p key={text}>{text}</p>)}
        </div>
    </article>
}

export function Panel({title,lead,children}){
    return <section className="fi-box"><h3>{title}</h3>{lead&&<p>{lead}</p>}{children}</section>
}

export function Select({label,items,value,set}){
    return <Choices title={label} items={items} value={value} onChange={set}/>
}

export function Route({nodes,active=-1}){
    return <div className="learn-route">{nodes.map((label,i)=><div key={i}>
        {i>0&&<ArrowRight size={17} aria-hidden="true"/>}
        <span aria-current={active===i?'step':undefined}>{label}</span>
    </div>)}</div>
}

export function Finding({title,children,ok}){
    return <div className="learn-result" data-ok={ok} role="status"><strong>{title}</strong>{children&&<p>{children}</p>}</div>
}

export function Inspect({title,lead,label='Wariant',options,initial=0}){
    const [i,set]=useState(initial)
    const [,headline,why,nodes]=options[i]
    return <Panel title={title} lead={lead}>
        <Select label={label} items={options.map(o=>o[0])} value={i} set={set}/>
        {nodes&&<Route nodes={nodes}/>}
        <Finding title={headline}>{why}</Finding>
    </Panel>
}

export function Sequence({title,lead,steps}){
    const [i,set]=useState(0)
    return <Panel title={title} lead={lead}>
        <div className="learn-steps">{steps.map(([name],j)=><button type="button" key={name}
            aria-pressed={i===j} onClick={()=>set(j)}><b>{j+1}</b>{name}</button>)}</div>
        <Finding title={steps[i][1]}>{steps[i][2]}</Finding>
        <div className="fi-tools">
            <button type="button" disabled={!i} onClick={()=>set(i-1)}>Wstecz</button>
            <span>{i+1} z {steps.length}</span>
            <button type="button" onClick={()=>set((i+1)%steps.length)}>{i===steps.length-1?'Od początku':'Następny krok'}<ArrowRight size={15}/></button>
        </div>
    </Panel>
}

export function Ledger({headers,rows,marked=[],caption}){
    return <div className="learn-table" tabIndex={0} role="region" aria-label={caption}>
        <table><caption>{caption}</caption><thead><tr>{headers.map(h=><th key={h} scope="col">{h}</th>)}</tr></thead>
            <tbody>{rows.map((row,i)=><tr key={i} data-mark={marked.includes(i)}>{row.map((v,j)=>j===0?
                <th scope="row" key={j}>{v}</th>:<td key={j}>{v}</td>)}</tr>)}</tbody>
        </table>
    </div>
}
