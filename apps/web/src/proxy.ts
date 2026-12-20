import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { callbackUrlHeader } from '@/auth/callbackUrlHeader'

export default auth((request) => {
    const callbackUrl = request.nextUrl.pathname + request.nextUrl.search
    const isSignedIn = request.auth !== null && request.auth.error === undefined
    if (isSignedIn) {
        const requestHeaders = new Headers(request.headers)
        requestHeaders.set(callbackUrlHeader, callbackUrl)
        return NextResponse.next({ request: { headers: requestHeaders } })
    }
    const signInUrl = new URL('/anmelden', request.nextUrl)
    signInUrl.searchParams.set('callbackUrl', callbackUrl)
    return NextResponse.redirect(signInUrl)
})

export const config = {
    matcher: ['/((?!api/auth/|anmelden$|l/|\\.well-known/|_next/static/|_next/image|favicon.ico).*)'],
}
