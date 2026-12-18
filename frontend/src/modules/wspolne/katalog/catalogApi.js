export const apiPath = '/api/modules/firewall'

export async function requestJson(path, options = {}) {
    const response = await fetch(path, {
        credentials: 'same-origin',
        cache: 'no-store',
        ...options,
        headers: { Accept: 'application/json', ...options.headers },
    })

    if (response.redirected) {
        throw new Error('Zaloguj się ponownie.')
    }

    const body = await response.json().catch(() => null)
    if (!response.ok || body?.api_status !== 'OK') {
        throw new Error(body?.message ?? body?.data?.message ?? `Nie udało się pobrać danych (${response.status}).`)
    }

    return body.data
}
