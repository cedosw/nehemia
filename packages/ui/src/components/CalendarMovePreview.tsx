import type { ReactNode } from 'react'

const outlineClass = 'outline-2 -outline-offset-2 outline-dashed outline-ring'

/** Die neue Lage während des Ziehens, nicht bedienbar. `children` zeichnet Balken oder Block mit der übergebenen Klasse. */
export function CalendarMovePreview({ children }: { children: (className: string) => ReactNode }) {
    return (
        <div data-slot="calendar-move-preview" aria-hidden="true" inert className="contents">
            {children(outlineClass)}
        </div>
    )
}
