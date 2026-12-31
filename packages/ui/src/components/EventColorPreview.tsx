import { CalendarBar } from '@repo/ui/components/CalendarBar'
import { CalendarBlock } from '@repo/ui/components/CalendarBlock'
import type { CalendarEvent } from '@repo/ui/lib/calendarEvent'

/** `multiDayEvent` erscheint als Balken, der schon vor dem gezeigten Tag begonnen hat. Die Vorschau ist nicht bedienbar. */
export function EventColorPreview({ event, multiDayEvent }: { event: CalendarEvent; multiDayEvent: CalendarEvent }) {
    const bar = { column: 0, span: 1, continuesAfter: false }
    return (
        <div data-slot="event-color-preview" inert className="flex flex-wrap items-start gap-3 rounded-xl bg-background p-3">
            <div className="grid w-44 grid-cols-1 gap-y-1">
                <CalendarBar bar={{ ...bar, event, lane: 0, continuesBefore: false }} />
                <CalendarBar bar={{ ...bar, event: multiDayEvent, lane: 1, continuesBefore: true }} />
            </div>
            <CalendarBlock event={event} minutes={90} className="h-18 w-40" />
        </div>
    )
}
