import type { NextRequest } from 'next/server'
import { handlers } from '@/auth'
import { withRequestHost } from '@/auth/requestOrigin'

export function POST(request: NextRequest) {
    return handlers.POST(withRequestHost(request))
}

export function GET(request: NextRequest) {
    const isSessionEndpoint = request.nextUrl.pathname === '/api/auth/session'
    if (isSessionEndpoint) {
        return new Response(null, { status: 404 })
    }
    return handlers.GET(withRequestHost(request))
}
