'use server'

import { createEvent, createEventSeries, deleteEvent, updateEvent, type EventModel, type EventSeriesModel } from '@repo/api-client'
import { toActionResult, withoutData, type ActionResult } from '@/api/actionResult'
import { apiOptions } from '@/api/apiOptions'
import { toLocalDateTime } from '@/lib/localDateTime'
import { blankToNull, type EventFormValues, type SeriesFormValues } from './eventInput'

function toEventBody(values: EventFormValues) {
    return {
        name: blankToNull(values.name),
        type: values.type.trim(),
        startTime: toLocalDateTime(values.startTime),
        endTime: toLocalDateTime(values.endTime),
        location: blankToNull(values.location),
        description: blankToNull(values.description),
    }
}

export async function createEventAction(values: EventFormValues): Promise<ActionResult<EventModel>> {
    return toActionResult(createEvent({ ...(await apiOptions()), body: toEventBody(values) }))
}

export async function updateEventAction(event: EventModel, values: EventFormValues): Promise<ActionResult<EventModel>> {
    return toActionResult(updateEvent({ ...(await apiOptions()), path: { id: event.id }, body: { ...toEventBody(values), sequence: event.sequence } }))
}

export async function deleteEventAction(id: string): Promise<ActionResult> {
    return withoutData(await toActionResult(deleteEvent({ ...(await apiOptions()), path: { id } })))
}

export async function createSundaysAction(values: SeriesFormValues): Promise<ActionResult<EventSeriesModel>> {
    return toActionResult(
        createEventSeries({
            ...(await apiOptions()),
            body: {
                from: values.from,
                to: values.to,
                weekday: 'SUNDAY',
                startTime: values.startTime,
                durationMinutes: values.durationMinutes,
                type: values.type.trim(),
                name: blankToNull(values.name),
                location: blankToNull(values.location),
            },
        })
    )
}
