import type { NextRequest, NextResponse } from 'next/server'
import { safeRedirectTarget } from './redirectTarget'
import { requestOrigin } from './requestOrigin'
import { withHeaders } from './withHeaders'

export const retrySignInPath = '/anmeldung-wiederholen'

export const signInFailedPath = '/anmeldung-fehlgeschlagen'

export const signInRetriedCookie = 'nehemia.anmeldung-wiederholt'

const signInRetriedSeconds = 5 * 60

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

export function rememberSignInRetry(response: NextResponse, { secure }: { secure: boolean }) {
    response.cookies.set(signInRetriedCookie, '1', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: signInRetriedSeconds, secure })
}

export function forgetSignInRetry(request: NextRequest, response: Response) {
    const isSignedIn = response.headers.getSetCookie().some((cookie) => newSessionCookie.test(cookie))
    if (!isSignedIn || !request.cookies.has(signInRetriedCookie)) {
        return response
    }
    const headers = new Headers(response.headers)
    headers.append('set-cookie', `${signInRetriedCookie}=; Path=/; Max-Age=0`)
    return withHeaders(response, headers)
}
