import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'
import { type BackLink, backLinkTo } from './backLinkTo'

export function KeineBerechtigung({ backLink }: { backLink?: BackLink }) {
    return (
        <>
            <PageHeader title="Keine Berechtigung" backLink={backLink && backLinkTo(backLink)} />
            <PageContent>
                <p className="text-muted-foreground">Für diese Seite fehlt die Berechtigung. Bitte an einen Admin wenden.</p>
            </PageContent>
        </>
    )
}
