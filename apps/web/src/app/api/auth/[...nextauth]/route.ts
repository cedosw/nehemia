import type { NextRequest } from 'next/server'
import { handlers } from '@/auth'
import { passOnActionStatus } from '@/auth/passOnActionStatus'
import { withRequestHost } from '@/auth/requestOrigin'
import { forgetSignInRetry } from '@/auth/signInRetry'

export function POST(request: NextRequest) {
    return handlers.POST(withRequestHost(request))
}

export async function GET(request: NextRequest) {
    const isSessionEndpoint = request.nextUrl.pathname === '/api/auth/session'
    if (isSessionEndpoint) {
        return new Response(null, { status: 404 })
    }
    const requestOnHost = withRequestHost(request)
    const response = await handlers.GET(requestOnHost)
    return forgetSignInRetry(requestOnHost, passOnActionStatus(requestOnHost.nextUrl, response))
}
