export type EventFormValues = {
    name: string
    typeId: string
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
    typeId: string
    name: string
    location: string
}

export function blankToNull(text: string) {
    const trimmed = text.trim()
    return trimmed === '' ? null : trimmed
}
