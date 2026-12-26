import { accountActionFrom, accountPagePath } from './accountActions'
import { safeRedirectTarget } from './redirectTarget'

export function signInRequestFrom(searchParams: URLSearchParams) {
    const action = accountActionFrom(searchParams.get('aktion'))
    const redirectTo = action
        ? `${accountPagePath}?${new URLSearchParams({ aktion: action.name })}`
        : safeRedirectTarget(searchParams.get('callbackUrl'))
    const isRetryAfterRejectedToken = searchParams.get('erneut') === '1'
    const authorizationParams: Record<string, string> = {
        ...(isRetryAfterRejectedToken && { prompt: 'login' }),
        ...(action && { kc_action: action.keycloakAction }),
    }
    return { redirectTo, authorizationParams }
}
