import { bindDevice, getMe, signOutDevice } from '@repo/api-client'
import { apiBaseUrl } from '@/config'

export type ApiFailure = { status: number; code: string | undefined }
export type ApiOutcome<T> = { ok: true; data: T } | { ok: false; failure: ApiFailure }

type ClientResult<T> = { data?: T; error?: unknown; response?: Response }

function codeOf(error: unknown) {
    if (typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string') {
        return error.code
    }
    return undefined
}

async function callApi<T>(request: PromiseLike<ClientResult<T>>): Promise<ApiOutcome<T>> {
    let result: ClientResult<T>
    try {
        result = await request
    } catch {
        return { ok: false, failure: { status: 0, code: undefined } }
    }
    const status = result.response?.status ?? 0
    if (result.error !== undefined || result.response?.ok === false) {
        return { ok: false, failure: { status, code: codeOf(result.error) } }
    }
    return { ok: true, data: result.data as T }
}

// Die Endpunkte unter /me deklarieren ihr Sicherheitsschema nicht in openapi.json, der Client setzt `auth` dort nicht.
function bearer(token: string) {
    return { Authorization: `Bearer ${token}` }
}

export type Employee = { firstName: string; lastName: string }

export function fetchEmployee(bearerToken: string) {
    return callApi(getMe({ baseUrl: apiBaseUrl, headers: bearer(bearerToken) }))
}

export function bindThisDevice(linkToken: string, deviceName: string) {
    return callApi(bindDevice({ baseUrl: apiBaseUrl, headers: bearer(linkToken), body: { name: deviceName } }))
}

export function signOutThisDevice(deviceToken: string) {
    return callApi(signOutDevice({ baseUrl: apiBaseUrl, headers: bearer(deviceToken) }))
}

export function isDeviceRevoked(failure: ApiFailure) {
    return failure.code === 'GERAET_UNGUELTIG'
}
