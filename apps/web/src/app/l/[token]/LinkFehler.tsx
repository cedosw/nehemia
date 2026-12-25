import type { ApiFailure } from '@/api/callApi'
import { errorMessageFor } from '@/api/errorMessages'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Seiteninhalt } from '@/components/Seiteninhalt'
import { LinkSeitenkopf } from '@/components/Seitenkopf'

export function LinkFehler({ failure }: { failure: ApiFailure }) {
    return (
        <>
            <LinkSeitenkopf title="Deine Verfügbarkeit" />
            <Seiteninhalt>
                <Alert variant="destructive">
                    <AlertDescription>{errorMessageFor(failure.code)}</AlertDescription>
                </Alert>
            </Seiteninhalt>
        </>
    )
}
