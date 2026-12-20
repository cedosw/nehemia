import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { callbackUrlHeader } from '@/auth/callbackUrlHeader'

export type ApiFailure = {
    status: number
    code: string | undefined
}

export type ApiOutcome<T> = { ok: true; data: T } | { ok: false; failure: ApiFailure }

type ClientResult<T> = { data?: T; error?: unknown; response?: Response }

function codeOf(error: unknown) {
    if (typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string') {
        return error.code
    }
    return undefined
}

async function signInAgainUrl() {
    const callbackUrl = (await headers()).get(callbackUrlHeader) ?? '/'
    return `/anmelden?${new URLSearchParams({ erneut: '1', callbackUrl })}`
}

export async function callApiWithoutSignIn<T>(request: PromiseLike<ClientResult<T>>): Promise<ApiOutcome<T>> {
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

export async function callApi<T>(request: PromiseLike<ClientResult<T>>): Promise<ApiOutcome<T>> {
    const outcome = await callApiWithoutSignIn(request)
    if (!outcome.ok && outcome.failure.status === 401) {
        redirect(await signInAgainUrl())
    }
    return outcome
}
