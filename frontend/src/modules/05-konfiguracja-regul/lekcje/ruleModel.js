import {parseIPv4, getIPv4Subnet} from '../../02-adresacja-ip/wspolne/ipv4.js'

export const initialRule = {
    source: '10.10.10.0/24', target: '10.10.100.10/32', protocol: 'TCP', port: '443', action: 'ALLOW'
}

const employee = {name: 'Pracownik', source: '10.10.10.25', target: '10.10.100.10', protocol: 'TCP', port: 443}
export const examples = [
    employee,
    {...employee, name: 'Gość', source: '10.10.30.25'},
    {...employee, name: 'SSH', port: 22},
    {...employee, name: 'UDP/53', protocol: 'UDP', port: 53},
    {...employee, name: 'ICMP', protocol: 'ICMP', port: null}
]

function parseRange(input) {
    const [address, bits = '32', ...extra] = input.trim().split('/')
    const ip = parseIPv4(address)
    if (!ip || address !== address.trim()) return {error: 'Podaj IPv4, np. 10.10.10.25.'}
    if (extra.length || !/^(0|[1-9]\d?)$/.test(bits) || Number(bits) > 32) {
        return {error: 'Podaj prefiks od /0 do /32.'}
    }
    const prefix = Number(bits)
    const {network} = getIPv4Subnet(ip, prefix)
    const cidr = network + '/' + prefix
    if (address !== network) return {error: 'Adres sieci to ' + cidr + '.'}
    return {
        cidr,
        hint: prefix === 32 ? 'Jeden host' : prefix === 0 ? 'Dowolny adres IPv4' : 'Sieć IPv4',
        contains: value => getIPv4Subnet(parseIPv4(value), prefix).network === network
    }
}

export function inspectRule(rule, packet) {
    const {protocol, action} = rule
    const source = parseRange(rule.source)
    const target = parseRange(rule.target)
    const hasPort = protocol === 'TCP' || protocol === 'UDP'
    const port = hasPort ? rule.port.trim() : ''
    const errors = {
        source: source.error,
        target: target.error,
        port: port && (!/^[1-9]\d{0,4}$/.test(port) || Number(port) > 65535)
            ? 'Wpisz 1–65535 lub zostaw puste.' : null
    }
    const from = {'10.10.10.0/24': 'pracownicy', '10.10.30.0/24': 'goście', '0.0.0.0/0': 'dowolny nadawca'}[source.cidr]
    const portal = target.cidr === initialRule.target
    const service = {'TCP/443': 'HTTPS', 'TCP/22': 'SSH', 'TCP/80': 'HTTP', 'UDP/53': 'DNS', 'TCP/53': 'DNS'}[protocol + '/' + port]
    const hints = {
        source: from ? {pracownicy: 'Sieć pracowników', goście: 'Sieć gości'}[from] ?? 'Dowolny adres IPv4' : source.hint,
        target: portal ? 'Serwer portalu' : target.hint,
        port: hasPort ? service || (port ? 'Port ' + protocol : 'Dowolny port') : 'Bez warunku portu'
    }
    if (Object.values(errors).some(Boolean)) return {errors, hints, hasPort}
    const sender = from === 'pracownicy' ? 'pracownikom' : from === 'goście' ? 'gościom' :
        from ? 'wszystkim nadawcom' : 'nadawcom z ' + source.cidr
    const destination = portal ? 'portalu' : target.cidr
    const traffic = protocol === 'ANY' ? 'dowolny ruch' : 'ruch ' + protocol
    const summary = (action === 'ALLOW' ? 'Zezwól ' + sender + ' na ' : 'Zablokuj ' + sender + ' ') +
        traffic + ' do ' + destination + (port ? ' na porcie ' + port : hasPort ? ' na wszystkich portach' : '') + '.'
    const rows = [
        ['Źródło', source.cidr, packet.source, source.contains(packet.source)],
        ['Cel', target.cidr, packet.target, target.contains(packet.target)],
        ['Protokół', protocol, packet.protocol, protocol === 'ANY' || packet.protocol === protocol],
        ['Port docelowy', hasPort ? port || 'Dowolny' : 'Bez warunku', packet.port ?? '—', !port || Number(port) === packet.port]
    ]
    const misses = rows.filter(row => !row[3]).map(row => row[0].toLowerCase())
    const matched = misses.length === 0
    const allow = matched && action === 'ALLOW'
    const reason = matched
        ? 'Pakiet spełnia wszystkie warunki. Zapora stosuje akcję ' + action + ' z reguły.'
        : (misses.length === 1 && misses[0] === 'źródło' && packet.name === 'Gość' && source.cidr === initialRule.source
            ? 'Adres gościa jest poza siecią pracowników.'
            : 'Niezgodne pola (' + misses.join(', ') + ') wykluczają dopasowanie.') +
          ' Zapora pomija regułę i stosuje domyślną blokadę.'
    return {errors, hints, hasPort, summary, rows, matched, allow, reason}
}
