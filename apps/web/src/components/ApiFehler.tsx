import type { ApiFailure } from '@/api/callApi'
import { errorMessageFor, forbiddenCode } from '@/api/errorMessages'
import { KeineBerechtigung } from '@/components/KeineBerechtigung'

export function ApiFehler({ failure }: { failure: ApiFailure }) {
    if (failure.status === 403 && failure.code === forbiddenCode) {
        return <KeineBerechtigung />
    }
    return (
        <p role="alert" className="m-6 rounded-lg border border-destructive/40 bg-card p-4 text-destructive">
            {errorMessageFor(failure.code)}
        </p>
    )
}
