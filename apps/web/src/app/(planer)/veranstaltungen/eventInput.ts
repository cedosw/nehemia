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

export function toLocalDateTime(inputValue: string) {
    return inputValue.length === 16 ? `${inputValue}:00` : inputValue
}

export function toInputValue(localDateTime: string) {
    return localDateTime.slice(0, 16)
}
