import type { ApiFailure } from '@/api/callApi'
import { errorMessageFor, forbiddenCode } from '@/api/errorMessages'
import { Alert, AlertDescription } from '@repo/ui/components/ui/alert'
import { KeineBerechtigung } from '@/components/KeineBerechtigung'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'
import { type BackLink, backLinkTo } from '@/components/backLinkTo'

export function ApiFehler({ failure, backLink }: { failure: ApiFailure; backLink?: BackLink }) {
    if (failure.status === 403 && failure.code === forbiddenCode) {
        return <KeineBerechtigung backLink={backLink} />
    }
    return (
        <>
            <PageHeader title="Seite nicht geladen" backLink={backLink && backLinkTo(backLink)} />
            <PageContent>
                <Alert variant="destructive">
                    <AlertDescription>{errorMessageFor(failure.code)}</AlertDescription>
                </Alert>
            </PageContent>
        </>
    )
}
