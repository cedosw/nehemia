import type { CalendarColor } from '@repo/ui/lib/calendarEvent'

export const calendarSurfaceClass: Record<CalendarColor, string> = {
    SALBEI: 'bg-veranstaltungsart-salbei text-veranstaltungsart-salbei-foreground',
    HIMMEL: 'bg-veranstaltungsart-himmel text-veranstaltungsart-himmel-foreground',
    TON: 'bg-veranstaltungsart-ton text-veranstaltungsart-ton-foreground',
    HONIG: 'bg-veranstaltungsart-honig text-veranstaltungsart-honig-foreground',
    FLIEDER: 'bg-veranstaltungsart-flieder text-veranstaltungsart-flieder-foreground',
    ROSE: 'bg-veranstaltungsart-rose text-veranstaltungsart-rose-foreground',
    LAGUNE: 'bg-veranstaltungsart-lagune text-veranstaltungsart-lagune-foreground',
    STEIN: 'bg-veranstaltungsart-stein text-veranstaltungsart-stein-foreground',
}

export const calendarDotClass: Record<CalendarColor, string> = {
    SALBEI: 'bg-veranstaltungsart-salbei-punkt',
    HIMMEL: 'bg-veranstaltungsart-himmel-punkt',
    TON: 'bg-veranstaltungsart-ton-punkt',
    HONIG: 'bg-veranstaltungsart-honig-punkt',
    FLIEDER: 'bg-veranstaltungsart-flieder-punkt',
    ROSE: 'bg-veranstaltungsart-rose-punkt',
    LAGUNE: 'bg-veranstaltungsart-lagune-punkt',
    STEIN: 'bg-veranstaltungsart-stein-punkt',
}

export const calendarCheckboxClass: Record<CalendarColor, string> = {
    SALBEI: 'data-checked:border-veranstaltungsart-salbei-punkt data-checked:bg-veranstaltungsart-salbei-punkt',
    HIMMEL: 'data-checked:border-veranstaltungsart-himmel-punkt data-checked:bg-veranstaltungsart-himmel-punkt',
    TON: 'data-checked:border-veranstaltungsart-ton-punkt data-checked:bg-veranstaltungsart-ton-punkt',
    HONIG: 'data-checked:border-veranstaltungsart-honig-punkt data-checked:bg-veranstaltungsart-honig-punkt',
    FLIEDER: 'data-checked:border-veranstaltungsart-flieder-punkt data-checked:bg-veranstaltungsart-flieder-punkt',
    ROSE: 'data-checked:border-veranstaltungsart-rose-punkt data-checked:bg-veranstaltungsart-rose-punkt',
    LAGUNE: 'data-checked:border-veranstaltungsart-lagune-punkt data-checked:bg-veranstaltungsart-lagune-punkt',
    STEIN: 'data-checked:border-veranstaltungsart-stein-punkt data-checked:bg-veranstaltungsart-stein-punkt',
}

export const calendarChipVariant = {
    SALBEI: 'salbei',
    HIMMEL: 'himmel',
    TON: 'ton',
    HONIG: 'honig',
    FLIEDER: 'flieder',
    ROSE: 'rose',
    LAGUNE: 'lagune',
    STEIN: 'stein',
} as const satisfies Record<CalendarColor, string>

export const calendarFocusClass = 'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring'
/** Auf einer Fläche in `primary` wäre ein Rahmen innen nicht zu sehen. */
export const filledFocusClass = 'focus-visible:outline-offset-2'

export const draggableClass = 'cursor-grab select-none'
export const draggedClass = 'opacity-40'
export const previewClass = 'outline-2 -outline-offset-2 outline-dashed outline-ring'
