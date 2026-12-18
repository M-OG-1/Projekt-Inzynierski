import {useLayoutEffect, useState} from 'react'
import {buildPacketTrace} from './packetTrace.js'

/**
 * Rysuje dydaktyczny przebieg przez wirtualny punkt egzekwowania polityki.
 * Nie modeluje fizycznej trasy ani routingu: filtr logiczny obowiązuje również
 * dla hostów w jednej podsieci. O decyzji decyduje WYŁĄCZNIE API Python.
 */
export default function PacketFlowOverlay({sceneRef, scenario, decision, replay}) {
    const [trace, setTrace] = useState(null)

    useLayoutEffect(() => {
        const scene = sceneRef.current
        if (!scene || !scenario || !decision) return undefined
        const source = [...scene.querySelectorAll('[data-nsl-device]')]
            .find(element => element.dataset.nslDevice === scenario.source)
        const destination = [...scene.querySelectorAll('[data-nsl-device]')]
            .find(element => element.dataset.nslDevice === scenario.destination)
        const firewall = scene.querySelector('[data-nsl-firewall]')
        if (!source || !destination || !firewall) return undefined

        const measure = () => setTrace(buildPacketTrace(
            scene.getBoundingClientRect(),
            source.getBoundingClientRect(),
            firewall.getBoundingClientRect(),
            destination.getBoundingClientRect(),
            decision,
        ))
        measure()
        const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
        for (const element of [scene, source, destination, firewall]) observer?.observe(element)
        window.addEventListener('resize', measure)
        return () => {
            observer?.disconnect()
            window.removeEventListener('resize', measure)
        }
    }, [sceneRef, scenario, decision])

    if (!trace || !scenario || !decision) return null

    return (
        <svg key={`${scenario.id}-${decision}-${replay}`} className="nsl-trace-overlay"
            viewBox={`0 0 ${trace.width} ${trace.height}`}
            preserveAspectRatio="none" aria-hidden="true">
            <path d={trace.entering} className="nsl-trace-guide"/>
            <path d={trace.exiting} className={trace.allowed ? 'nsl-trace-guide' : 'nsl-trace-blocked'}/>
            <path d={trace.travel} className={trace.allowed ? 'nsl-trace-path nsl-trace-path--allowed' : 'nsl-trace-path nsl-trace-path--denied'}/>
            <circle cx={trace.from.x} cy={trace.from.y} r="6" className="nsl-trace-start"/>
            {trace.allowed && <circle cx={trace.to.x} cy={trace.to.y} r="7" className="nsl-trace-target"/>}
            {!trace.allowed && <>
                <circle cx={trace.gate.x} cy={trace.gate.y} r="15" className="nsl-trace-stop"/>
                <path d={`M ${trace.gate.x - 6} ${trace.gate.y - 6} l 12 12 M ${trace.gate.x + 6} ${trace.gate.y - 6} l -12 12`}
                    className="nsl-trace-cross"/>
            </>}
            <circle r="6" className={trace.allowed ? 'nsl-trace-packet nsl-trace-packet--allowed' : 'nsl-trace-packet nsl-trace-packet--denied'}>
                <animateMotion dur="2.6s" begin="0s" fill="freeze" repeatCount="1" path={trace.travel}/>
            </circle>
        </svg>
    )
}
