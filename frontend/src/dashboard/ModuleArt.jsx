import {Flame, Layers, Activity} from 'lucide-react'

function Host({x, y}) {
    return <g transform={`translate(${x} ${y})`}>
        <rect x="-10" y="-7" width="20" height="14" rx="2"/>
        <path d="M-9 3H9 M0 7v4m-6 0H6"/>
    </g>
}

function Diagram({id}) {
    switch (id) {
        case 'podstawy-sieci':
            return <>
                <path d="M34 28 29 9m33 19 5-19M48 42v23M17 65V53h62v12" />
                <rect x="25" y="28" width="46" height="14" rx="4"/>
                <path d="M31 35h12m11 0h1m5 0h1m5 0h1" strokeWidth="2.8"/>
                {[17,48,79].map(x => <Host key={x} x={x} y={73}/>)}
            </>
        case 's02':
            return <>
                <rect x="20" y="9" width="56" height="18" rx="3"/>
                <rect x="20" y="32" width="56" height="18" rx="3"/>
                <text x="48" y="21">IPv4</text><text x="48" y="44">/24</text>
                <path d="M48 50v16M17 66v-9h62v9"/>
                {[17,48,79].map(x => <Host key={x} x={x} y={74}/>)}
            </>
        case 's03':
            return <>
                <path d="M46 16q10 9 21 9v20q0 20-21 32Q25 65 25 45V25q11 0 21-9Z"/>
                <path d="M46 23q7 6 16 7v15q0 16-16 25Q30 61 30 45V30q9-1 16-7Z"/>
                <Flame x="34" y="33" width="24" height="24" strokeWidth="1.6"/>
                <path d="M5 32h14M11 40h8M3 48h16M8 56h11M13 64h7M67 34h7l9-10M67 45h15M65 56h9l9 11"/>
                {[21,45,70].map(y=><circle key={y} cx="85" cy={y} r="3"/>)}
            </>
        case 's04':
            return <>
                <path d="M31 16H16v67h58V68m0-16V16H55M43 32h21M43 37h13M43 49h17M43 66h11"/>
                <rect x="30" y="11" width="26" height="10" rx="2"/>
                {[34,50,66].map(y=><circle key={y} cx="29" cy={y} r="4"/>)}
                <path d="M51 57h37l-5-5m5 5-5 5M51 74h37l-5-5m5 5-5 5"/>
            </>
        case 's05':
            return <>
                <path strokeDasharray="3 4" d="M20 24v24h56V24M20 72V48m56 24V48"/>
                {['DNS','LAN','WAN','VLAN','DMZ'].map((label,i)=>
                    <g key={label} transform={`translate(${[20,76,20,76,48][i]} ${[16,16,80,80,48][i]})`}>
                        <rect x="-16" y="-9" width="32" height="18" rx="3" fill="var(--surface)"/>
                        <text y="3.5">{label}</text>
                    </g>)}
            </>
        case 's06':
            return <>
                <path d="M7 16h10m12 0h12m-5-5 5 5-5 5M12 30h5m12 0h9M6 44h22M8 81V57h24m-24 24h36V70M15 75v-6m7 6V64m7 11v-8m7 8v-4"/>
                <rect x="18" y="12" width="10" height="8" rx="1"/><rect x="18" y="26" width="10" height="8" rx="1"/>
                <path d="M49 29V11h38v27H73M54 23h6l4-7 6 15 5-8h7"/>
                <circle cx="55" cy="52" r="19"/><circle cx="55" cy="52" r="15"/>
                <Activity x="44" y="41" width="22" height="22"/>
                <path d="m71 63 17 17-5 5-17-17Z"/>
            </>
        case 'security-basics':
            return <>
                <path d="M48 9 83 73H13Z" strokeDasharray="4 5"/>
                <circle cx="48" cy="10" r="6"/><circle cx="13" cy="74" r="6"/><circle cx="83" cy="74" r="6"/>
                <path d="M48 27Q56 34 66 34V46Q66 60 48 68Q30 60 30 46V34Q40 34 48 27Z"/>
                <path d="m40 46 6 6 11-12" strokeWidth="3"/>
            </>
        case 'secure-communication':
            return <>
                <Host x={13} y={49}/><Host x={83} y={49}/>
                <path d="M23 49h10m30 0h10M39 39v-7a9 9 0 0 1 18 0v7"/>
                <rect x="33" y="39" width="30" height="24" rx="4"/>
                <circle cx="48" cy="49" r="3"/><path d="M48 52v4"/>
                <path d="M11 33Q48-9 85 33M11 67Q48 101 85 67" strokeDasharray="4 5"/>
            </>
        case 'incident-response':
            return <>
                <path d="M19 66h58v10H19zM26 66V46a22 22 0 0 1 44 0v20M48 6v10M14 18l8 8m52 0 8-8M5 45h11m64 0h11"/>
                <path d="m30 50 10 0 5-11 7 20 5-9h9" strokeWidth="2.5"/>
                <path d="M37 82h22"/>
            </>
        default: return <Layers x="18" y="18" width="60" height="60"/>
    }
}

export default function ModuleArt({id}) {
    return <div className="dash-art" aria-hidden="true">
        <svg viewBox="0 0 96 96" stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <Diagram id={id}/>
        </svg>
    </div>
}