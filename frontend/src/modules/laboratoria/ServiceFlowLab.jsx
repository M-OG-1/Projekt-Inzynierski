import { useState } from 'react'
import { Choices, Flow } from './LabControls.jsx'

const services = {
    HTTP: ['80/TCP', 'serwer WWW'],
    HTTPS: ['443/TCP', 'serwer WWW'],
    DNS: ['53/UDP', 'serwer DNS'],
    SSH: ['22/TCP', 'serwer SSH'],
}

export default function ServiceFlow() {
    const [service, setService] = useState('HTTPS')
    const [direction, setDirection] = useState('Żądanie')
    const [port, server] = services[service]
    const client = 'Klient · port 51524'
    const endpoint = `${server} · ${port}`
    const request = direction === 'Żądanie'

    return (
        <section className="addressing-lab lesson-lab">
            <h3>Port klienta i port usługi</h3>
            <Choices label="Usługa" options={Object.keys(services)} value={service} onChange={setService} />
            <Choices label="Kierunek" options={['Żądanie', 'Odpowiedź']} value={direction} onChange={setDirection} />
            <div aria-live="polite">
                <Flow from={request ? client : endpoint} to={request ? endpoint : client} />
                <p>{request
                    ? `Klient używa tymczasowego portu 51524 i wysyła żądanie na ${port}.`
                    : `Serwer odpowiada z portu ${port} na port klienta 51524.`}</p>
                {service === 'DNS' && <p>Przykład pokazuje zapytanie UDP. DNS korzysta również z TCP.</p>}
            </div>
        </section>
    )
}
