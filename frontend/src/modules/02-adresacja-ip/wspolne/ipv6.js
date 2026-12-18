function parseGroupList(part) {
    return part === '' ? [] : part.split(':')
}

export function expandIPv6(input) {
    const parts = input.trim().toLowerCase().split('::')
    if (parts.length > 2) return null

    const [left, right = []] = parts.map(parseGroupList)
    const groups = [...left, ...right]
    if (groups.some(group => !/^[0-9a-f]{1,4}$/.test(group))) return null

    const missing = 8 - groups.length
    const compressed = parts.length === 2
    if (compressed ? missing < 1 : missing !== 0) return null

    const expanded = compressed ? [...left, ...Array(missing).fill('0'), ...right] : groups
    return expanded.map(group => group.padStart(4, '0'))
}

export function getIPv6Steps(groups) {
    const shortened = groups.map(group => group.replace(/^0+(?=[0-9a-f])/, ''))
    let bestStart = -1
    let bestLength = 1
    let runStart = 0
    let runLength = 0
    for (const [index, group] of shortened.entries()) {
        if (group !== '0') {
            runLength = 0
            continue
        }
        if (runLength === 0) runStart = index
        runLength++
        if (runLength > bestLength) {
            bestStart = runStart
            bestLength = runLength
        }
    }

    const plain = shortened.join(':')
    const compressed = bestStart === -1
        ? plain
        : shortened.slice(0, bestStart).join(':') + '::' + shortened.slice(bestStart + bestLength).join(':')
    return {shortened, bestStart, bestLength, values: [groups.join(':'), plain, compressed]}
}
