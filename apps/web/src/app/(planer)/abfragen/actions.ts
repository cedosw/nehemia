'use server'

import { createAvailabilityRequest, deleteAvailabilityRequest, updateAvailabilityRequest, type AvailabilityRequestModel } from '@repo/api-client'
import { toActionResult, withoutData, type ActionResult } from '@/api/actionResult'
import { apiOptions } from '@/api/apiOptions'
import { toLocalDateTime } from '../veranstaltungen/eventInput'

export type RequestFormValues = {
    title: string
    deadline: string
    eventIds: string[]
}

export async function startRequestAction(ministryId: string, values: RequestFormValues): Promise<ActionResult<AvailabilityRequestModel>> {
    return toActionResult(
        createAvailabilityRequest({
            ...(await apiOptions()),
            body: { ministryId, title: values.title.trim(), deadline: toLocalDateTime(values.deadline), eventIds: values.eventIds },
        })
    )
}

export async function updateRequestAction(id: string, values: RequestFormValues): Promise<ActionResult<AvailabilityRequestModel>> {
    return toActionResult(
        updateAvailabilityRequest({
            ...(await apiOptions()),
            path: { id },
            body: { title: values.title.trim(), deadline: toLocalDateTime(values.deadline), eventIds: values.eventIds },
        })
    )
}

export async function deleteRequestAction(id: string): Promise<ActionResult> {
    return withoutData(await toActionResult(deleteAvailabilityRequest({ ...(await apiOptions()), path: { id } })))
}
