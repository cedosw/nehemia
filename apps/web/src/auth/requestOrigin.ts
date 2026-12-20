import { NextRequest } from 'next/server'

export function requestOrigin(headers: Headers, devServerUrl: URL) {
    const host = headers.get('x-forwarded-host') ?? headers.get('host')
    if (!host) {
        return devServerUrl.origin
    }
    const protocol = headers.get('x-forwarded-proto') ?? devServerUrl.protocol.replace(':', '')
    return `${protocol}://${host}`
}

export function urlOnRequestHost(request: { headers: Headers; nextUrl: URL }, path: string) {
    return new URL(path, requestOrigin(request.headers, request.nextUrl))
}

export function withRequestHost(request: NextRequest) {
    const url = urlOnRequestHost(request, request.nextUrl.pathname + request.nextUrl.search)
    return new NextRequest(url, request)
}
