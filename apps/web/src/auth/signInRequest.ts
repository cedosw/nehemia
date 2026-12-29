import { accountActionFrom, accountPagePath, actionParam } from './accountActions'
import { safeRedirectTarget } from './redirectTarget'

export function signInRequestFrom(searchParams: URLSearchParams) {
    const action = accountActionFrom(searchParams.get(actionParam))
    const redirectTo = action
        ? `${accountPagePath}?${new URLSearchParams({ [actionParam]: action.name })}`
        : safeRedirectTarget(searchParams.get('callbackUrl'))
    const isRetryAfterRejectedToken = searchParams.get('erneut') === '1'
    const authorizationParams: Record<string, string> = {
        ...(isRetryAfterRejectedToken && { prompt: 'login' }),
        ...(action && { kc_action: action.keycloakAction }),
    }
    return { redirectTo, authorizationParams }
}
