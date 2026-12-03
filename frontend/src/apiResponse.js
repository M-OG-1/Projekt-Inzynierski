export function decodeApiBody(body) {
    if (body && typeof body === 'object' && Object.hasOwn(body, 'api_status')) {
        return {
            success: body.api_status === 'OK',
            data: body.data,
            message: body.message ?? body.data?.message,
        }
    }

    return {success: null, data: body}
}

export async function readApiResponse(response) {
    return decodeApiBody(await response.json().catch(() => null))
}
