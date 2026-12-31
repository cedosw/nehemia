import type { EventModel, EventTypeModel } from '@repo/api-client'
import type { CalendarEvent } from '@repo/ui/lib/calendarEvent'
import { minutesBetween } from '@repo/ui/lib/calendarTime'
import type { EventFormValues } from './eventInput'
import { addMinutes } from './kalenderZeit'
import { defaultTypeId } from './Veranstaltungsartauswahl'

export const DEFAULT_START_TIME = '10:00'
export const DEFAULT_DURATION_MINUTES = 90

export const draftEventId = 'entwurf'

export type FormState = {
    name: string
    typeId: string
    startDate: string
    startTime: string
    endDate: string
    endTime: string
    location: string
    description: string
}

const combined = (date: string, time: string) => (date && time ? `${date}T${time}` : '')

export const startOf = (state: FormState) => combined(state.startDate, state.startTime)
export const endOf = (state: FormState) => combined(state.endDate, state.endTime)

export function newFormState(eventTypes: EventTypeModel[], day: string, time = DEFAULT_START_TIME): FormState {
    const end = addMinutes(`${day}T${time}`, DEFAULT_DURATION_MINUTES)
    return { name: '', typeId: defaultTypeId(eventTypes), startDate: day, startTime: time, endDate: end.slice(0, 10), endTime: end.slice(11), location: '', description: '' }
}

export function formStateOf(event: EventModel): FormState {
    return {
        name: event.name ?? '',
        typeId: event.type.id,
        startDate: event.startTime.slice(0, 10),
        startTime: event.startTime.slice(11, 16),
        endDate: event.endTime.slice(0, 10),
        endTime: event.endTime.slice(11, 16),
        location: event.location ?? '',
        description: event.description ?? '',
    }
}

export function withNewStart(state: FormState, change: Partial<Pick<FormState, 'startDate' | 'startTime'>>): FormState {
    const next = { ...state, ...change }
    if (!startOf(state) || !endOf(state) || !startOf(next)) return next
    const end = addMinutes(startOf(next), minutesBetween(startOf(state), endOf(state)))
    return { ...next, endDate: end.slice(0, 10), endTime: end.slice(11) }
}

export function toFormValues(state: FormState): EventFormValues {
    const { name, typeId, location, description } = state
    return { name, typeId, location, description, startTime: startOf(state), endTime: endOf(state) }
}

export function draftEvent(state: FormState, id: string, eventTypes: EventTypeModel[]): CalendarEvent | undefined {
    const start = startOf(state)
    const type = eventTypes.find((candidate) => candidate.id === state.typeId)
    if (!start || !type) return undefined
    const end = endOf(state) > start ? endOf(state) : addMinutes(start, DEFAULT_DURATION_MINUTES)
    return { id, isDraft: true, title: state.name.trim() || '(Ohne Titel)', start, end, location: state.location.trim() || undefined, color: type.color, typeName: type.name }
}
