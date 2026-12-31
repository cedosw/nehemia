import type { PointerEvent, Ref } from 'react'
import type { ResizeEdge } from '@repo/ui/lib/calendarMove'
import { cn } from '@repo/ui/lib/utils'

/** Liegt in einem Element mit `group` und `position`, dessen Kante sich damit ziehen lässt. */
export function CalendarResizeHandle({
    edge,
    ref,
    onPointerDown,
}: {
    edge: ResizeEdge
    ref?: Ref<HTMLSpanElement>
    onPointerDown?: (event: PointerEvent) => void
}) {
    return (
        <span
            ref={ref}
            onPointerDown={onPointerDown}
            aria-hidden="true"
            data-slot="calendar-resize-handle"
            data-edge={edge}
            className={cn(
                // `group-hover` gilt nur, wenn der Hauptzeiger schweben kann, am Tablet also nie für den Stift.
                'absolute inset-x-0 hidden h-1.5 cursor-ns-resize touch-none justify-center opacity-0 group-[:hover]:opacity-100 any-pointer-fine:flex',
                edge === 'start' ? 'top-0 items-start' : 'bottom-0 items-end',
            )}
        >
            <span className="h-0.5 w-6 rounded-full bg-current" />
        </span>
    )
}
