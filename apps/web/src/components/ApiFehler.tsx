import type { ApiFailure } from '@/api/callApi'
import { errorMessageFor, forbiddenCode } from '@/api/errorMessages'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { KeineBerechtigung } from '@/components/KeineBerechtigung'

export function ApiFehler({ failure }: { failure: ApiFailure }) {
    if (failure.status === 403 && failure.code === forbiddenCode) {
        return <KeineBerechtigung />
    }
    return (
        <Alert variant="destructive" className="m-6 w-auto">
            <AlertDescription className="text-destructive">{errorMessageFor(failure.code)}</AlertDescription>
        </Alert>
    )
}
