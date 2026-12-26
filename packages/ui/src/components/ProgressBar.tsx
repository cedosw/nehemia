import { cn } from '@repo/ui/lib/utils'

export function ProgressBar({ value, max, label, className }: { value: number; max: number; label: string; className?: string }) {
    const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0
    return (
        <div data-slot="progress-bar" className={cn('space-y-1', className)}>
            <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-saarwasser">
                <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
            </div>
            <p className="text-sm">{label}</p>
        </div>
    )
}
