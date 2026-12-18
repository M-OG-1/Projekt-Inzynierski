import {Mail, Monitor, Network} from 'lucide-react'
import '../../lekcje/02-topologie/TopologyLesson.css'

import './RingLinks.css'

function RingLinks({topology, activeLink, brokenLink, frameFrom}) {
    return (
        <svg className="ring-links" viewBox="0 0 200 118" aria-hidden="true">
            {topology.links.map(([from, to], index) => {
                const [x, y] = topology.nodes[from]
                const [endX, endY] = topology.nodes[to]
                const radius = Math.hypot(x - 100, y - 59)
                const broken = index === brokenLink
                const active = !broken && index === activeLink
                const color = broken ? 'broken' : active ? 'live' : 'wire'
                return (
                    <g key={from}>
                        <path d={`M${x} ${y} A${radius} ${radius} 0 0 1 ${endX} ${endY}`}
                              fill="none" stroke={`var(--topology-${color})`}
                              strokeWidth={active ? 3 : 2} strokeDasharray={broken ? '5 4' : undefined}/>
                        {active && <g transform="translate(100 59)">
                            <g className="ring-mail" key={frameFrom}
                               style={{'--angle': Math.atan2(y - 59, x - 100) + 'rad', '--radius': radius + 'px'}}>
                                <rect x="-9" y="-9" width="18" height="18" rx="4" fill="var(--topology-primary)"/>
                                <Mail x="-6" y="-6" size={12} color="var(--topology-primary-ink)"/>
                            </g>
                        </g>}
                    </g>
                )
            })}
        </svg>
    )
}

export default function TopologyDiagram({topology, activeLink, brokenLink, currentNode, frameFrom, ariaLabel, showLabels = false}) {
    return (
        <div className="topology-diagram" role={ariaLabel ? "img" : undefined} aria-label={ariaLabel} aria-hidden={!ariaLabel}>
            {topology.id === 'ring' ? (
                <RingLinks topology={topology} activeLink={activeLink} brokenLink={brokenLink} frameFrom={frameFrom}/>
            ) : topology.links.map(([from, to], index) => {
                const [x, y] = topology.nodes[from]
                const [endX, endY] = topology.nodes[to]
                const dx = endX - x
                const dy = endY - y
                return (
                    <span
                        key={from + '-' + to}
                        className="topology-link"
                        data-active={index === activeLink}
                        data-broken={index === brokenLink}
                        style={{
                            left: x / 2 + '%', top: y / 118 * 100 + '%', width: Math.hypot(dx, dy) / 2 + '%',
                            transform: 'rotate(' + Math.atan2(dy, dx) + 'rad)',
                        }}
                    >
                        {index === activeLink && (
                            <span
                                key={frameFrom}
                                className="topology-frame"
                                data-reverse={frameFrom !== from}
                                style={{'--frame-counter-angle': -Math.atan2(dy, dx) + 'rad'}}
                            >
                                <Mail size={12}/>
                            </span>
                        )}
                    </span>
                )
            })}
            {Object.entries(topology.nodes).map(([id, [x, y]]) => {
                const tap = id.startsWith('M')
                const device = id === topology.device || id.startsWith('S')
                const Icon = device ? Network : Monitor
                return (
                    <span key={id} className="topology-node" data-current={currentNode === id}
                        data-ring-side={topology.id === 'ring' ? (x < 100 ? 'left' : 'right') : undefined}
                        data-tap={tap} style={{left: x / 2 + '%', top: y / 118 * 100 + '%'}}>
                        {!tap && <Icon size={20}/>}
                        {showLabels && !tap && <span className="topology-node-label">{id}</span>}
                    </span>
                )
            })}
        </div>
    )
}
