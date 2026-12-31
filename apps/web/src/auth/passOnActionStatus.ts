import { accountPagePath, actionStatusParam, isActionStatus } from './accountActions'
import { withHeaders } from './withHeaders'

const callbackPath = '/api/auth/callback/keycloak'

/** Auth.js verwirft den Status, den Keycloak an die Callback-Adresse hängt. */
export function passOnActionStatus(requestUrl: URL, response: Response) {
    const status = requestUrl.searchParams.get(actionStatusParam)
    const location = response.headers.get('location')
    if (requestUrl.pathname !== callbackPath || !isActionStatus(status) || !location) {
        return response
    }
    const target = new URL(location, requestUrl)
    if (target.origin !== requestUrl.origin || target.pathname !== accountPagePath) {
        return response
    }
    target.searchParams.set(actionStatusParam, status)
    const headers = new Headers(response.headers)
    headers.set('location', target.toString())
    return withHeaders(response, headers)
}
