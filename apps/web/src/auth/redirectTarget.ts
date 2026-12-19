export function safeRedirectTarget(callbackUrl: string | null) {
    const hasCharactersBrowsersStrip = callbackUrl !== null && /[\t\r\n]/.test(callbackUrl)
    const isPathOnThisSite =
        callbackUrl !== null &&
        !hasCharactersBrowsersStrip &&
        callbackUrl.startsWith('/') &&
        !callbackUrl.startsWith('//') &&
        !callbackUrl.startsWith('/\\')
    return isPathOnThisSite ? callbackUrl : '/'
}
