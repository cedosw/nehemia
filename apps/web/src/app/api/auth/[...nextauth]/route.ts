import type { NextRequest } from 'next/server'
import { handlers } from '@/auth'
import { passOnActionStatus } from '@/auth/passOnActionStatus'
import { withRequestHost } from '@/auth/requestOrigin'

export function POST(request: NextRequest) {
    return handlers.POST(withRequestHost(request))
}

export async function GET(request: NextRequest) {
    const isSessionEndpoint = request.nextUrl.pathname === '/api/auth/session'
    if (isSessionEndpoint) {
        return new Response(null, { status: 404 })
    }
    const requestOnHost = withRequestHost(request)
    return passOnActionStatus(requestOnHost.nextUrl, await handlers.GET(requestOnHost))
}
