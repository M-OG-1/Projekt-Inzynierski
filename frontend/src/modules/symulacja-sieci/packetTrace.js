/**
 * Geometry only: visualises a synthetic IPv4 packet's decision.
 * It does NOT calculate routing, switches, NAT, sessions or packet travel time.
 * The route via the central firewall is an educational illustration.
 */
const round = value => Math.round(value * 10) / 10
const point = (rect, origin) => ({
    x: round(rect.left + rect.width / 2 - origin.left),
    y: round(rect.top + rect.height / 2 - origin.top),
})
const at = value => `${value.x} ${value.y}`

export function buildPacketTrace(container, source, firewall, destination, action) {
    if (![container, source, firewall, destination].every(Boolean)) return null
    if (!['ALLOW', 'DENY'].includes(action)) return null
    const from = point(source, container)
    const gate = point(firewall, container)
    const to = point(destination, container)
    const entering = `M ${at(from)} L ${at(gate)}`
    const exiting = `M ${at(gate)} L ${at(to)}`
    return {
        width: Math.max(1, round(container.width)),
        height: Math.max(1, round(container.height)),
        entering,
        exiting,
        travel: action === 'ALLOW' ? `${entering} L ${at(to)}` : entering,
        gate,
        from,
        to,
        allowed: action === 'ALLOW',
    }
}
