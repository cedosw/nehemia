import { accountPagePath, actionStatuses, actionStatusParam } from './accountActions'

const callbackPath = '/api/auth/callback/keycloak'

/** Auth.js verwirft den Status, den Keycloak an die Callback-Adresse hängt. */
export function passOnActionStatus(requestUrl: URL, response: Response) {
    const status = requestUrl.searchParams.get(actionStatusParam)
    const location = response.headers.get('location')
    if (requestUrl.pathname !== callbackPath || !status || !actionStatuses.some((known) => known === status) || !location) {
        return response
    }
    const target = new URL(location, requestUrl)
    if (target.origin !== requestUrl.origin || target.pathname !== accountPagePath) {
        return response
    }
    target.searchParams.set(actionStatusParam, status)
    const headers = new Headers(response.headers)
    headers.set('location', target.toString())
    return new Response(response.body, { status: response.status, headers })
}
