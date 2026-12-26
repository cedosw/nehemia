import { ErrorState } from '@/components/ErrorState'
import type { SaveStatus } from '@/availability/useAutosave'

export function SaveNotice({ status }: { status: SaveStatus | undefined }) {
    if (status?.state !== 'failed') return null
    return <ErrorState onRetry={status.canRetry ? status.retry : undefined}>{`Nicht gespeichert: ${status.message}`}</ErrorState>
}
