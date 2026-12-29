import { NextResponse, type NextRequest } from 'next/server'
import { urlOnRequestHost } from '@/auth/requestOrigin'
import { originalTarget, signInFailedPath, signInRetriedCookie, signInRetriedSeconds } from '@/auth/signInRetry'

export function GET(request: NextRequest) {
    if (request.cookies.has(signInRetriedCookie)) {
        return NextResponse.redirect(urlOnRequestHost(request, signInFailedPath))
    }
    const signInUrl = urlOnRequestHost(request, '/anmelden')
    signInUrl.searchParams.set('callbackUrl', originalTarget(request))
    const response = NextResponse.redirect(signInUrl)
    response.cookies.set(signInRetriedCookie, '1', {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: signInRetriedSeconds,
        secure: signInUrl.protocol === 'https:',
    })
    return response
}
