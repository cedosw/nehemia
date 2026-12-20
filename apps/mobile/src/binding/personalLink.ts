const personalLinkPattern = /(?:^|\/)l\/([A-Za-z0-9_-]+)\/?(?:[?#].*)?$/

export function personalLinkToken(text: string): string | undefined {
    return personalLinkPattern.exec(text.trim())?.[1]
}
