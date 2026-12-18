export function parseIPv4(input) {
    const parts = input.trim().split('.')
    if (parts.length !== 4 || parts.some(part => !/^(0|[1-9][0-9]{0,2})$/.test(part) || Number(part) > 255)) {
        return null
    }
    return parts.map(Number)
}

function formatIPv4(value) {
    return [24, 16, 8, 0].map(shift => (value >>> shift) & 255).join('.')
}


export function getIPv4Subnet(octets, prefix) {
    // Dla /31 zakładamy łącze punkt–punkt, a dla /32 pojedynczy host.
    const size = 2 ** (32 - prefix)
    const mask = formatIPv4(2 ** 32 - size)
    if (!octets) return {mask}

    const address = octets.reduce((value, octet) => value * 256 + octet, 0)
    const network = Math.floor(address / size) * size
    const broadcast = network + size - 1
    return {
        mask,
        network: formatIPv4(network),
        firstHost: formatIPv4(prefix >= 31 ? network : network + 1),
        lastHost: formatIPv4(prefix >= 31 ? broadcast : broadcast - 1),
        broadcast: prefix >= 31 ? null : formatIPv4(broadcast),
    }
}
