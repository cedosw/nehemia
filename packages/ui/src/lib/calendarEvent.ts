export type CalendarColor = 'SALBEI' | 'HIMMEL' | 'TON' | 'HONIG' | 'FLIEDER' | 'ROSE' | 'LAGUNE' | 'STEIN'

/** `start` und `end` sind Ortszeit als `YYYY-MM-DDTHH:mm`. */
export type CalendarEvent = {
    id: string
    title: string
    start: string
    end: string
    location?: string
    color: CalendarColor
    typeName?: string
    isDraft?: boolean
}

export type CalendarSlot = { day: string; time?: string }

export type SelectEvent = (event: CalendarEvent, element: HTMLElement) => void
export type SelectEmpty = (slot: CalendarSlot, element: HTMLElement) => void
export type OpenDay = (day: string) => void
