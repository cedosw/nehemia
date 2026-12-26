import type { ApiFailure } from '@/api/callApi'
import { errorMessageFor, forbiddenCode } from '@/api/errorMessages'
import { ErrorState } from '@repo/ui/components/ErrorState'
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
                <ErrorState>{errorMessageFor(failure.code)}</ErrorState>
            </PageContent>
        </>
    )
}
