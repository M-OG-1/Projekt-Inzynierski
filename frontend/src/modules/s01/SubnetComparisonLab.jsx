import { useState } from 'react'
import { getSubnet, parseIPv4 } from './IPv4Lab.jsx'
import { Choices } from '../laboratoria/LabControls.jsx'

export default function CompareSubnets() {
    const [prefix, setPrefix] = useState('/24')
    const [target, setTarget] = useState('192.168.10.70')
    const source = parseIPv4('192.168.10.25')
    const destination = parseIPv4(target)
    const prefixLength = Number(prefix.slice(1))
    const subnet = getSubnet(source, prefixLength)
    const targetSubnet = destination === null ? null : getSubnet(destination, prefixLength)
    const usable = targetSubnet && destination !== targetSubnet.network && destination !== targetSubnet.broadcast
    const isLocal = usable && targetSubnet.network === subnet.network

    return (
        <section className="addressing-lab lesson-lab">
            <h3>Czy oba hosty są w tej samej podsieci?</h3>
            <p>Host A ma adres <code>192.168.10.25</code>. Zmień prefiks albo adres hosta B.</p>
            <label className="lesson-lab-field">
                Adres hosta B
                <input value={target} onChange={event => setTarget(event.target.value)} />
            </label>
            <Choices label="Prefiks obu hostów" options={['/24', '/26']} value={prefix} onChange={setPrefix} />
            <p role="status">
                {destination === null ? 'Wpisz poprawny adres IPv4.' :
                    destination === source ? 'Oba pola wskazują ten sam host.' :
                    !usable ? 'Wpisany adres jest adresem sieci albo rozgłoszeniowym.' :
                    isLocal ? 'Ta sama podsieć. Host A wysyła pakiet bezpośrednio do hosta B.' :
                    'Różne podsieci. Host A przekazuje pakiet do bramy domyślnej, jeśli ma ją skonfigurowaną.'}
            </p>
        </section>
    )
}
