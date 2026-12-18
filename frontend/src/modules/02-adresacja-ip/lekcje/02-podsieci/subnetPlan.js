import {getIPv4Subnet} from '../../wspolne/ipv4.js'

const requests = [
    {id: 'it', label: 'Dział IT', hosts: 50},
    {id: 'lab', label: 'Pracownia', hosts: 25},
    {id: 'office', label: 'Sekretariat', hosts: 10},
    {id: 'wan', label: 'Łącze WAN R1–R2', hosts: 2},
]

export const addressAt = offset => `192.168.1.${offset}`
export const poolSize = 256

function createPlan(equalBlocks) {
    let start = 0
    const largestRequest = Math.max(...requests.map(request => request.hosts))
    // Descending block sizes keep each allocation aligned inside this /24 pool.
    const allocations = [...requests].sort((a, b) => b.hosts - a.hosts).map(request => {
        const hostBits = Math.ceil(Math.log2((equalBlocks ? largestRequest : request.hosts) + 2))
        const size = 2 ** hostBits
        const prefix = 32 - hostBits
        const allocation = {
            ...request, start, size, prefix, capacity: size - 2,
            ...getIPv4Subnet([192, 168, 1, start], prefix),
        }
        start += size
        return allocation
    })
    const free = poolSize - start
    const spareHosts = allocations.reduce((total, block) => total + block.capacity - block.hosts, 0)
    const segments = free > 0
        ? [...allocations, {id: 'free', label: 'Wolna pula', start, size: free}]
        : allocations
    return {allocations, segments, free, spareHosts}
}

export const plans = {VLSM: createPlan(false), FLSM: createPlan(true)}
