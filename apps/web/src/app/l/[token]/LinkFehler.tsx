import type { ApiFailure } from '@/api/callApi'
import { errorMessageFor } from '@/api/errorMessages'
import { Alert, AlertDescription } from '@/components/ui/alert'

export function LinkFehler({ failure }: { failure: ApiFailure }) {
    return (
        <Alert variant="destructive">
            <AlertDescription>{errorMessageFor(failure.code)}</AlertDescription>
        </Alert>
    )
}
