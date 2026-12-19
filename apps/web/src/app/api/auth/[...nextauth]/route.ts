import type { NextRequest } from 'next/server'
import { handlers } from '@/auth'

export const { POST } = handlers

export function GET(request: NextRequest) {
    const isSessionEndpoint = request.nextUrl.pathname === '/api/auth/session'
    if (isSessionEndpoint) {
        return new Response(null, { status: 404 })
    }
    return handlers.GET(request)
}
