'use server'

import { createEventType, deleteEventType, updateEventType, type EventTypeModel, type EventTypeRequest } from '@repo/api-client'
import { toActionResult, withoutData, type ActionResult } from '@/api/actionResult'
import { apiOptions } from '@/api/apiOptions'

export async function createEventTypeAction(body: EventTypeRequest): Promise<ActionResult<EventTypeModel>> {
    return toActionResult(createEventType({ ...(await apiOptions()), body }))
}

export async function updateEventTypeAction(id: string, body: EventTypeRequest): Promise<ActionResult<EventTypeModel>> {
    return toActionResult(updateEventType({ ...(await apiOptions()), path: { id }, body }))
}

export async function deleteEventTypeAction(id: string): Promise<ActionResult> {
    return withoutData(await toActionResult(deleteEventType({ ...(await apiOptions()), path: { id } })))
}
