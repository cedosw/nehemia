import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server'
import type { NextAuthRequest } from 'next-auth'
import { auth } from '@/auth'
import { callbackUrlHeader } from '@/auth/callbackUrlHeader'
import { urlOnRequestHost } from '@/auth/requestOrigin'

const requireSignIn: (request: NextAuthRequest, event: NextFetchEvent) => Response = (request) => {
    const callbackUrl = request.nextUrl.pathname + request.nextUrl.search
    const isSignedIn = request.auth !== null && request.auth.error === undefined
    if (isSignedIn) {
        const requestHeaders = new Headers(request.headers)
        requestHeaders.set(callbackUrlHeader, callbackUrl)
        return NextResponse.next({ request: { headers: requestHeaders } })
    }
    const signInUrl = urlOnRequestHost(request, '/anmelden')
    signInUrl.searchParams.set('callbackUrl', callbackUrl)
    return NextResponse.redirect(signInUrl)
}

const handlerAfterInit = auth(requireSignIn)

export async function proxy(request: NextRequest, event: NextFetchEvent) {
    return (await handlerAfterInit)(request, event)
}

export const config = {
    matcher: ['/((?!api/auth/|anmelden$|anmeldung-wiederholen$|anmeldung-fehlgeschlagen$|l/|\\.well-known/|_next/static/|_next/image|favicon.ico|icon\\.svg$).*)'],
}
