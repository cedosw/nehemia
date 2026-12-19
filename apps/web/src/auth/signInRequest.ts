import { safeRedirectTarget } from './redirectTarget'

export function signInRequestFrom(searchParams: URLSearchParams) {
    const redirectTo = safeRedirectTarget(searchParams.get('callbackUrl'))
    const isRetryAfterRejectedToken = searchParams.get('erneut') === '1'
    const authorizationParams: Record<string, string> = isRetryAfterRejectedToken ? { prompt: 'login' } : {}
    return { redirectTo, authorizationParams }
}
