import { employeeErrorMessage } from '@repo/availability'
import Link from 'next/link'
import type { ApiFailure } from '@/api/callApi'
import { ErrorState } from '@repo/ui/components/ErrorState'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'

const codesRejectingTheLink = ['LINK_UNGUELTIG', 'NUTZER_GESPERRT']

export function LinkFailure({ failure, homeHref }: { failure: ApiFailure; homeHref?: string }) {
    const isLinkRejected = codesRejectingTheLink.includes(failure.code ?? '')
    const wayBack = isLinkRejected ? undefined : homeHref
    return (
        <>
            <PageHeader
                variant="compact"
                title="Deine Verfügbarkeit"
                homeLink={wayBack ? <Link href={wayBack} /> : undefined}
                backLink={wayBack ? <Link href={wayBack}>Zurück</Link> : undefined}
            />
            <PageContent>
                <ErrorState>{employeeErrorMessage(failure.code)}</ErrorState>
            </PageContent>
        </>
    )
}
