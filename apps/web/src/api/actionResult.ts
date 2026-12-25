import { callApi } from '@/api/callApi'
import { errorMessageFor } from '@/api/errorMessages'

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; message: string; code?: string }

type ClientResult<T> = Parameters<typeof callApi<T>>[0]

export async function toActionResult<T>(request: ClientResult<T>): Promise<ActionResult<T>> {
    const outcome = await callApi(request)
    if (outcome.ok) {
        return { ok: true, data: outcome.data }
    }
    return { ok: false, message: errorMessageFor(outcome.failure.code), code: outcome.failure.code }
}

export function withoutData(result: ActionResult<unknown>): ActionResult {
    return result.ok ? { ok: true, data: undefined } : result
}
