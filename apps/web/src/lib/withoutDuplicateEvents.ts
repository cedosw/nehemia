import type { EventModel } from '@repo/api-client'

export function withoutDuplicateEvents(events: EventModel[]) {
    return [...new Map(events.map((event) => [event.id, event])).values()]
}
