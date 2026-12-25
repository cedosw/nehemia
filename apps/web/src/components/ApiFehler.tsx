import type { ApiFailure } from '@/api/callApi'
import { errorMessageFor, forbiddenCode } from '@/api/errorMessages'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { KeineBerechtigung } from '@/components/KeineBerechtigung'
import { Seiteninhalt } from '@/components/Seiteninhalt'
import { type BackLink, Seitenkopf } from '@/components/Seitenkopf'

export function ApiFehler({ failure, backLink }: { failure: ApiFailure; backLink?: BackLink }) {
    if (failure.status === 403 && failure.code === forbiddenCode) {
        return <KeineBerechtigung backLink={backLink} />
    }
    return (
        <>
            <Seitenkopf title="Seite nicht geladen" backLink={backLink} />
            <Seiteninhalt>
                <Alert variant="destructive">
                    <AlertDescription>{errorMessageFor(failure.code)}</AlertDescription>
                </Alert>
            </Seiteninhalt>
        </>
    )
}
