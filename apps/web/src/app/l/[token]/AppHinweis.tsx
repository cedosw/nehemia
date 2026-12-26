import { Notice } from '@repo/ui/components/Notice'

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
        <Notice variant="info">
            <p>Mit der Nehemia-App bekommst du Bescheid, sobald es eine neue Abfrage gibt. Danach diesen Link einmal in der App öffnen.</p>
            <p className="flex flex-wrap gap-x-5">
                {links.map((link) => (
                    <a key={link.label} href={link.url} className="inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4">
                        {link.label}
                    </a>
                ))}
            </p>
        </Notice>
    )
}
