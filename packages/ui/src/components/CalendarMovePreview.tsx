import type { ReactNode } from 'react'

const outlineClass = 'outline-2 -outline-offset-2 outline-dashed outline-ring'

export function CalendarMovePreview({ children }: { children: (className: string) => ReactNode }) {
    return (
        <div data-slot="calendar-move-preview" aria-hidden="true" inert className="contents">
            {children(outlineClass)}
        </div>
    )
}
