export function safeRedirectTarget(callbackUrl: string | null) {
    const isPathOnThisSite = callbackUrl !== null && callbackUrl.startsWith('/') && !callbackUrl.startsWith('//') && !callbackUrl.startsWith('/\\')
    return isPathOnThisSite ? callbackUrl : '/'
}
