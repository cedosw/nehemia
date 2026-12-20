function storeLinks() {
    return [
        { label: 'App Store', url: process.env.APP_STORE_URL },
        { label: 'Google Play', url: process.env.PLAY_STORE_URL },
    ].filter((link): link is { label: string; url: string } => Boolean(link.url))
}

export function AppHinweis() {
    const links = storeLinks()
    if (links.length === 0) {
        return null
    }
    return (
        <p className="mt-8 text-sm text-muted-foreground">
            Mit der Nehemia-App bekommst du Bescheid, sobald es eine neue Abfrage gibt. Danach diesen Link einmal in der App öffnen.{' '}
            {links.map((link, index) => (
                <span key={link.label}>
                    {index > 0 && ' · '}
                    <a href={link.url} className="text-primary underline-offset-4 hover:underline">
                        {link.label}
                    </a>
                </span>
            ))}
        </p>
    )
}
