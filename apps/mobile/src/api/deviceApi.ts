import { bindDevice, getMe, reportDevicePush, signOutDevice } from '@repo/api-client'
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

export async function callApi<T>(request: PromiseLike<ClientResult<T>>): Promise<ApiOutcome<T>> {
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

export function fetchMe(bearerToken: string) {
    return callApi(getMe({ baseUrl: apiBaseUrl, auth: bearerToken }))
}

export function bindThisDevice(linkToken: string, deviceName: string) {
    return callApi(bindDevice({ baseUrl: apiBaseUrl, auth: linkToken, body: { name: deviceName } }))
}

export function reportThisDevicePush(deviceToken: string, expoPushToken: string | null, isPushAllowed: boolean) {
    return callApi(reportDevicePush({ baseUrl: apiBaseUrl, auth: deviceToken, body: { expoPushToken, isPushAllowed } }))
}

export function signOutThisDevice(deviceToken: string) {
    return callApi(signOutDevice({ baseUrl: apiBaseUrl, auth: deviceToken }))
}

export function isDeviceRevoked(failure: ApiFailure) {
    return failure.code === 'GERAET_UNGUELTIG'
}
