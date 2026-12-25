import type { ApiFailure } from '@/api/callApi'
import { errorMessageFor, forbiddenCode } from '@/api/errorMessages'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { KeineBerechtigung } from '@/components/KeineBerechtigung'
import { Seiteninhalt } from '@/components/Seiteninhalt'
import { Seitenkopf } from '@/components/Seitenkopf'

export function ApiFehler({ failure }: { failure: ApiFailure }) {
    if (failure.status === 403 && failure.code === forbiddenCode) {
        return <KeineBerechtigung />
    }
    return (
        <>
            <Seitenkopf title="Seite nicht geladen" />
            <Seiteninhalt>
                <Alert variant="destructive">
                    <AlertDescription>{errorMessageFor(failure.code)}</AlertDescription>
                </Alert>
            </Seiteninhalt>
        </>
    )
}
