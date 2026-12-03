import { useState } from 'react'
import { Choices } from './LabControls.jsx'

const packets = ['HTTPS do serwera WWW', 'DNS do serwera WWW']

export default function FirewallDecision() {
    const [packet, setPacket] = useState(packets[0])
    const allowed = packet === packets[0]

    return (
        <section className="addressing-lab lesson-lab">
            <h3>Skąd bierze się decyzja zapory?</h3>
            <p>Reguła zezwala na HTTPS do serwera WWW. Polityka domyślna blokuje pozostały ruch.</p>
            <Choices label="Przykładowy pakiet" options={packets} value={packet} onChange={setPacket} />
            <p role="status">
                <strong>{allowed ? 'Zezwolono' : 'Zablokowano'}</strong>
                {' · '}{allowed ? 'pasuje reguła HTTPS' : 'brak pasującej reguły, zadziałała polityka domyślna'}.
            </p>
        </section>
    )
}
