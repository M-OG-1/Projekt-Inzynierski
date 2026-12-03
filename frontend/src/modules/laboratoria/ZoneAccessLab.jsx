import { useState } from 'react'
import { Choices, Flow } from './LabControls.jsx'

const sources = ['Goście', 'Pracownicy', 'Administracja']
const destinations = ['Serwer WWW', 'Serwer wewnętrzny']
const services = ['HTTPS', 'SSH']

export default function ZoneAccess() {
    const [source, setSource] = useState(sources[0])
    const [destination, setDestination] = useState(destinations[0])
    const [service, setService] = useState(services[0])
    const rule = service === 'HTTPS' && destination === 'Serwer WWW'
        ? 'HTTPS do publicznego serwera WWW jest dostępne z każdej strefy.'
        : service === 'HTTPS' && source !== 'Goście'
            ? 'HTTPS do serwera wewnętrznego jest dostępne dla pracowników i administracji.'
            : service === 'SSH' && source === 'Administracja'
                ? 'SSH do serwerów jest dostępne ze strefy administracji.'
                : null

    return (
        <section className="addressing-lab lesson-lab">
            <h3>Mapa dostępu między strefami</h3>
            <Choices label="Źródło" options={sources} value={source} onChange={setSource} />
            <Choices label="Cel" options={destinations} value={destination} onChange={setDestination} />
            <Choices label="Usługa" options={services} value={service} onChange={setService} />
            <Flow from={source} to={destination} />
            <p role="status"><strong>{rule ? 'Zezwolono' : 'Zablokowano'}</strong> · {rule ?? 'W przykładowej polityce brak zezwolenia dla tej kombinacji.'}</p>
        </section>
    )
}
