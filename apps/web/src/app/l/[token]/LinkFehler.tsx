import Link from 'next/link'
import type { ApiFailure } from '@/api/callApi'
import { errorMessageFor } from '@/api/errorMessages'
import { Alert, AlertDescription } from '@repo/ui/components/ui/alert'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'

const codesRejectingTheLink = ['LINK_UNGUELTIG', 'NUTZER_GESPERRT']

export function LinkFehler({ failure, homeHref }: { failure: ApiFailure; homeHref?: string }) {
    const isLinkRejected = codesRejectingTheLink.includes(failure.code ?? '')
    return (
        <>
            <PageHeader variant="compact" title="Deine Verfügbarkeit" homeLink={!isLinkRejected && homeHref ? <Link href={homeHref} /> : undefined} />
            <PageContent>
                <Alert variant="destructive">
                    <AlertDescription>{errorMessageFor(failure.code)}</AlertDescription>
                </Alert>
            </PageContent>
        </>
    )
}
