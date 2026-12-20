type RecordedRequest = { method: string; path: string; bearerToken: string | undefined; body: unknown }
type Reply = { status: number; body?: unknown }
type Handler = (request: RecordedRequest) => Reply

const handlers = new Map<string, Handler>()
export const requests: RecordedRequest[] = []

export function respondTo(method: string, path: string, handler: Handler | Reply) {
    handlers.set(`${method} ${path}`, typeof handler === 'function' ? handler : () => handler)
}

export function problem(status: number, code: string): Reply {
    return {
        status,
        body: { type: 'about:blank', title: code, status, detail: code, code },
    }
}

export function resetFakeApi() {
    handlers.clear()
    requests.length = 0
}

async function fakeFetch(input: RequestInfo | URL, init?: RequestInit) {
    const request = new Request(input, init)
    const method = request.method
    const path = new URL(request.url).pathname
    const text = await request.text()
    const recorded: RecordedRequest = {
        method,
        path,
        bearerToken: request.headers.get('authorization')?.replace(/^Bearer /, ''),
        body: text === '' ? undefined : JSON.parse(text),
    }
    requests.push(recorded)
    const handler = handlers.get(`${method} ${path}`)
    if (!handler) {
        throw new Error(`Keine Antwort der Test-API für ${method} ${path}`)
    }
    const reply = handler(recorded)
    const contentType = reply.status < 400 ? 'application/json' : 'application/problem+json'
    return new Response(reply.body === undefined ? null : JSON.stringify(reply.body), {
        status: reply.status,
        headers: { 'content-type': contentType },
    })
}

export function installFakeApi() {
    globalThis.fetch = fakeFetch as typeof fetch
}
