import type { NextRequest } from 'next/server'
import { safeRedirectTarget } from './redirectTarget'
import { requestOrigin } from './requestOrigin'

export const retrySignInPath = '/anmeldung-wiederholen'

export const signInFailedPath = '/anmeldung-fehlgeschlagen'

export const signInRetriedCookie = 'nehemia.anmeldung-wiederholt'

export const signInRetriedSeconds = 5 * 60

const authJsCallbackUrlCookies = ['__Secure-authjs.callback-url', 'authjs.callback-url']

const newSessionCookie = /^(__Secure-)?authjs\.session-token(\.\d+)?=[^;]/

export function originalTarget(request: NextRequest) {
    const stored = authJsCallbackUrlCookies.map((name) => request.cookies.get(name)?.value).find((value) => value !== undefined)
    if (stored === undefined || !URL.canParse(stored)) {
        return '/'
    }
    const target = new URL(stored)
    if (target.origin !== requestOrigin(request.headers, request.nextUrl)) {
        return '/'
    }
    return safeRedirectTarget(target.pathname + target.search + target.hash)
}

export function forgetSignInRetry(request: NextRequest, response: Response) {
    const isSignedIn = response.headers.getSetCookie().some((cookie) => newSessionCookie.test(cookie))
    if (!isSignedIn || !request.cookies.has(signInRetriedCookie)) {
        return response
    }
    const headers = new Headers(response.headers)
    headers.append('set-cookie', `${signInRetriedCookie}=; Path=/; Max-Age=0`)
    return new Response(response.body, { status: response.status, headers })
}
