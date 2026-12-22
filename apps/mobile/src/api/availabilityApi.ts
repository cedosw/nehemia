import { getMyAvailabilityRequest, listMyAvailabilityRequests, setMyAvailability, setMyAvailabilityRequestComment } from '@repo/api-client'
import { apiBaseUrl } from '@/config'
import { callApi } from '@/api/deviceApi'
import type { AvailabilityAnswer } from '@/availability/availability'

function options(deviceToken: string) {
    return { baseUrl: apiBaseUrl, auth: deviceToken }
}

export function fetchAvailabilityRequests(deviceToken: string) {
    return callApi(listMyAvailabilityRequests(options(deviceToken)))
}

export function fetchAvailabilityRequest(deviceToken: string, requestId: string) {
    return callApi(getMyAvailabilityRequest({ ...options(deviceToken), path: { id: requestId } }))
}

export function saveAvailability(deviceToken: string, eventId: string, answer: AvailabilityAnswer, comment: string | null) {
    return callApi(setMyAvailability({ ...options(deviceToken), path: { eventId }, body: { answer, comment } }))
}

export function saveGeneralComment(deviceToken: string, requestId: string, comment: string | null) {
    return callApi(setMyAvailabilityRequestComment({ ...options(deviceToken), path: { id: requestId }, body: { comment } }))
}
