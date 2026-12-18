import { useEffect, useState } from 'react'
import {apiPath, requestJson} from './catalogApi.js'
import './ModuleCatalog.css'

function LessonLoadingStatus() {
    const [visible, setVisible] = useState(false)
    useEffect(() => {
        const timer = setTimeout(() => setVisible(true), 200)
        return () => clearTimeout(timer)
    }, [])
    return visible ? <p role="status">Ładowanie lekcji…</p> : null
}

export function FullLesson({ lessonId, autoLoad = false, view: View, onReady }) {
    const [content, setContent] = useState(null)
    const [error, setError] = useState('')

    const [requested, setRequested] = useState(false)
    const shouldLoad = autoLoad || requested

    useEffect(() => {
        if (!shouldLoad || content || error) return

        const controller = new AbortController()

        async function load() {
            try {
                const lesson = await requestJson(`${apiPath}/lessons/${encodeURIComponent(lessonId)}`, {
                    signal: controller.signal,
                })
                if (!lesson || !Array.isArray(lesson.blocks) || !lesson.blocks.length) {
                    throw new Error('Lekcja nie zawiera materiału.')
                }
                if (!controller.signal.aborted) setContent(lesson)
            } catch (reason) {
                if (!controller.signal.aborted) setError(reason.message)
            }
        }

        load()
        return () => controller.abort()
    }, [content, error, lessonId, shouldLoad])

    useEffect(() => {
        if (autoLoad && content) onReady?.(lessonId)
    }, [autoLoad, content, lessonId, onReady])

    function requestLesson() {
        setError('')
        setRequested(true)
    }

    if (!content) {
        return (
            <div className="firewall-preview-action">
                {shouldLoad && !error ? (
                    <LessonLoadingStatus/>
                ) : (
                    <button type="button" onClick={requestLesson}>
                        {error ? 'Spróbuj ponownie' : 'Czytaj pełną lekcję'}
                    </button>
                )}
                {error && <p role="alert" className="firewall-error">{error}</p>}
            </div>
        )
    }

    if (View) return <View lesson={content}/>
    return (
        <article className="firewall-full-lesson">
            <p>{content.introduction}</p>

            {content.blocks.map((block, index) => (
                <section key={index}>
                    <h6>{block.heading}</h6>
                    {block.paragraphs.map((paragraph, paragraphIndex) => (
                        <p key={paragraphIndex}>{paragraph}</p>
                    ))}
                    {block.example && (
                        <div className="firewall-example">
                            <strong>{block.example.title}</strong>
                            <ol>
                                {block.example.steps.map((step, stepIndex) => <li key={stepIndex}>{step}</li>)}
                            </ol>
                        </div>
                    )}
                    {block.note && <p className="firewall-learning-note">Ważne: {block.note}</p>}
                </section>
            ))}

            <h6>Podsumowanie</h6>
            <ul>{content.summary.map((text, index) => <li key={index}>{text}</li>)}</ul>
            <h6>Materiały referencyjne</h6>
            <ul>{content.references.map((text, index) => <li key={index}>{
                lessonId.startsWith('s04-') && /^RFC [0-9]+/.test(text)
                    ? <a href={'https://www.rfc-editor.org/rfc/rfc' + text.match(/[0-9]+/)[0] + '.html'} target="_blank" rel="noreferrer">{text}</a>
                    : text
            }</li>)}</ul>
        </article>
    )
}
