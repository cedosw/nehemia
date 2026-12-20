import { NextRequest } from 'next/server'

export function requestOrigin(headers: Headers, boundUrl: URL) {
    const host = headers.get('x-forwarded-host') ?? headers.get('host')
    if (!host) {
        return boundUrl.origin
    }
    const protocol = headers.get('x-forwarded-proto') ?? boundUrl.protocol.replace(':', '')
    return `${protocol}://${host}`
}

export function urlOnRequestHost(request: { headers: Headers; nextUrl: URL }, path: string) {
    return new URL(path, requestOrigin(request.headers, request.nextUrl))
}

export function withRequestHost(request: NextRequest) {
    const url = urlOnRequestHost(request, request.nextUrl.pathname + request.nextUrl.search)
    return new NextRequest(url, request)
}
