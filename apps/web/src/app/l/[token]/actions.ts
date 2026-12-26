'use server'

import { employeeErrorMessage } from '@repo/availability'
import { setMyAvailability, setMyAvailabilityRequestComment, type MyAvailabilityEventModel, type MyAvailabilityRequestModel } from '@repo/api-client'
import { callApiWithoutSignIn } from '@/api/callApi'
import { linkOptions } from './linkOptions'

export type AvailabilityAnswer = NonNullable<MyAvailabilityEventModel['answer']>

export type SaveResult<T> = { ok: true; data: T } | { ok: false; message: string }

async function toSaveResult<T>(request: Parameters<typeof callApiWithoutSignIn<T>>[0]): Promise<SaveResult<T>> {
    const outcome = await callApiWithoutSignIn(request)
    return outcome.ok ? { ok: true, data: outcome.data } : { ok: false, message: employeeErrorMessage(outcome.failure.code) }
}

export async function saveAvailabilityAction(token: string, eventId: string, answer: AvailabilityAnswer, comment: string | null): Promise<SaveResult<MyAvailabilityEventModel>> {
    return toSaveResult(setMyAvailability({ ...linkOptions(token), path: { eventId }, body: { answer, comment } }))
}

export async function saveGeneralCommentAction(token: string, requestId: string, comment: string | null): Promise<SaveResult<MyAvailabilityRequestModel>> {
    return toSaveResult(setMyAvailabilityRequestComment({ ...linkOptions(token), path: { id: requestId }, body: { comment } }))
}
