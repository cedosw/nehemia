export function LoadingState({ label = 'Wird geladen …' }: { label?: string }) {
    return (
        <div data-slot="loading-state" role="status" className="min-h-44">
            <span className="sr-only">{label}</span>
        </div>
    )
}
