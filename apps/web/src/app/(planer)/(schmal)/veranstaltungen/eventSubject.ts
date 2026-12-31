import type { EventModel } from '@repo/api-client'
import { formatDateWithWeekday } from '@/lib/formatDate'

export function eventSubject(event: EventModel) {
    return `Veranstaltung ${event.name ?? event.type.name} am ${formatDateWithWeekday(event.startTime)}`
}
