import { type EventColor, eventColorSurfaceClasses } from '@repo/ui/lib/eventColor'
import { cn } from '@repo/ui/lib/utils'

export function EventColorPreview({ color, name }: { color: EventColor; name: string }) {
    const surface = eventColorSurfaceClasses[color]
    return (
        <div data-slot="event-color-preview" className="flex flex-wrap items-start gap-3 rounded-xl bg-background p-3 text-sm">
            <div className="w-44 space-y-1">
                <p className={cn('truncate rounded-lg px-2 py-0.5', surface)}>
                    10:00 <strong>{name}</strong>
                </p>
                <p className={cn('flex justify-between gap-2 rounded-lg px-2 py-0.5', surface)}>
                    <strong className="truncate">{name}</strong>
                    <span className="shrink-0">bis 14:00</span>
                </p>
            </div>
            <div className={cn('w-40 rounded-lg px-2 py-1', surface)}>
                <p className="truncate font-semibold">{name}</p>
                <p>10:00 bis 11:30</p>
                <p>Gemeindesaal</p>
            </div>
        </div>
    )
}
