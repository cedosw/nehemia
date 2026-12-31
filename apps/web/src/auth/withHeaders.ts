export function withHeaders(response: Response, headers: Headers) {
    return new Response(response.body, { status: response.status, headers })
}
