import { NextResponse } from 'next/server'
import { auth } from '@/auth'

export default auth((request) => {
    const isSignedIn = request.auth !== null && request.auth.error === undefined
    if (isSignedIn) {
        return NextResponse.next()
    }
    const signInUrl = new URL('/anmelden', request.nextUrl)
    signInUrl.searchParams.set('callbackUrl', request.nextUrl.pathname + request.nextUrl.search)
    return NextResponse.redirect(signInUrl)
})

export const config = {
    matcher: ['/((?!api/auth/|anmelden$|l/|_next/static/|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
}
