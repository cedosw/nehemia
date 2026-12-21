export type EventFormValues = {
    name: string
    type: string
    startTime: string
    endTime: string
    location: string
    description: string
}

export type SeriesFormValues = {
    from: string
    to: string
    startTime: string
    durationMinutes: number
    type: string
    name: string
    location: string
}

export const defaultEventType = 'Gottesdienst'

export const eventTypeSuggestions = [defaultEventType, 'Konzert', 'Feiertag', 'Gemeindefest', 'Sondergottesdienst']

export function blankToNull(text: string) {
    const trimmed = text.trim()
    return trimmed === '' ? null : trimmed
}
