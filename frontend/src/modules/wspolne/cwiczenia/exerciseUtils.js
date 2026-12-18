export function nestedPayload(fields) {
    const result = {}
    for (const [path, value] of Object.entries(fields)) {
        const parts = path.split('.')
        let current = result
        for (const part of parts.slice(0, -1)) current = current[part] ??= {}
        current[parts.at(-1)] = value
    }
    return result
}

