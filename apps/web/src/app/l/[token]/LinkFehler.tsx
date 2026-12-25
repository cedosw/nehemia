import type { ApiFailure } from '@/api/callApi'
import { errorMessageFor } from '@/api/errorMessages'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Seiteninhalt } from '@/components/Seiteninhalt'
import { LinkSeitenkopf } from '@/components/Seitenkopf'

const codesRejectingTheLink = ['LINK_UNGUELTIG', 'NUTZER_GESPERRT']

export function LinkFehler({ failure, homeHref }: { failure: ApiFailure; homeHref?: string }) {
    const isLinkRejected = codesRejectingTheLink.includes(failure.code ?? '')
    return (
        <>
            <LinkSeitenkopf title="Deine Verfügbarkeit" homeHref={isLinkRejected ? undefined : homeHref} />
            <Seiteninhalt>
                <Alert variant="destructive">
                    <AlertDescription>{errorMessageFor(failure.code)}</AlertDescription>
                </Alert>
            </Seiteninhalt>
        </>
    )
}
