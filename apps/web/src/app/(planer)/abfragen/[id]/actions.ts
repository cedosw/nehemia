'use server'

import { closeAvailabilityRequest, createEventAssignment, deleteEventAssignment, getAvailabilityPlanning, remindAvailabilityRequest, type ReminderModel } from '@repo/api-client'
import { toActionResult, type ActionResult } from '@/api/actionResult'
import { apiOptions } from '@/api/apiOptions'
import type { Planning } from './planungsansicht'

async function loadPlanning(requestId: string): Promise<ActionResult<Planning>> {
    return toActionResult(getAvailabilityPlanning({ ...(await apiOptions()), path: { id: requestId } }))
}

export async function assignAction(requestId: string, eventId: string, personId: string, roleId: string): Promise<ActionResult<Planning>> {
    const created = await toActionResult(createEventAssignment({ ...(await apiOptions()), path: { id: eventId }, body: { personId, roleId } }))
    return created.ok ? loadPlanning(requestId) : created
}

export async function unassignAction(requestId: string, eventId: string, personId: string, roleId: string): Promise<ActionResult<Planning>> {
    const deleted = await toActionResult(deleteEventAssignment({ ...(await apiOptions()), path: { id: eventId, personId, roleId } }))
    return deleted.ok ? loadPlanning(requestId) : deleted
}

export async function remindAction(requestId: string): Promise<ActionResult<ReminderModel>> {
    return toActionResult(remindAvailabilityRequest({ ...(await apiOptions()), path: { id: requestId } }))
}

export async function closeRequestAction(requestId: string): Promise<ActionResult<Planning>> {
    const closed = await toActionResult(closeAvailabilityRequest({ ...(await apiOptions()), path: { id: requestId } }))
    return closed.ok ? loadPlanning(requestId) : closed
}
