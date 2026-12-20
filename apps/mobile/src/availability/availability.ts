import type { MyAvailabilityEventModel } from '@repo/api-client'

export type AvailabilityAnswer = NonNullable<MyAvailabilityEventModel['answer']>

export const answerOptions: { answer: AvailabilityAnswer; label: string; selectedClassName: string; textClassName: string }[] = [
    { answer: 'YES', label: 'Ja', selectedClassName: 'border-verfuegbar-ja-foreground bg-verfuegbar-ja', textClassName: 'text-verfuegbar-ja-foreground' },
    {
        answer: 'IF_NEEDED',
        label: 'Wenn nötig',
        selectedClassName: 'border-verfuegbar-wenn-noetig-foreground bg-verfuegbar-wenn-noetig',
        textClassName: 'text-verfuegbar-wenn-noetig-foreground',
    },
    { answer: 'NO', label: 'Nein', selectedClassName: 'border-verfuegbar-nein-foreground bg-verfuegbar-nein', textClassName: 'text-verfuegbar-nein-foreground' },
]

export function countOpenEvents(answers: (AvailabilityAnswer | null)[]) {
    return answers.filter((answer) => answer === null).length
}

export function commentOrNull(comment: string) {
    const trimmed = comment.trim()
    return trimmed === '' ? null : trimmed
}

export function eventTitle(event: Pick<MyAvailabilityEventModel, 'name' | 'type'>) {
    return event.name ?? event.type
}

export function openEventsText(openCount: number) {
    if (openCount === 0) return 'Fertig, alles beantwortet ✓'
    return `Noch ${openCount} ${openCount === 1 ? 'Termin' : 'Termine'} offen`
}
