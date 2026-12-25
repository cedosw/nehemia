import type { MyAvailabilityEventModel } from '@repo/api-client'

export type AvailabilityAnswer = NonNullable<MyAvailabilityEventModel['answer']>

export const answerOptions: { answer: AvailabilityAnswer; label: string; selectedClassName: string; textClassName: string; checkClassName: string; widthClassName: string }[] = [
    {
        answer: 'YES',
        label: 'Ja',
        selectedClassName: 'border-verfuegbar-ja-foreground bg-verfuegbar-ja',
        textClassName: 'text-verfuegbar-ja-foreground',
        checkClassName: 'stroke-verfuegbar-ja-foreground',
        widthClassName: 'flex-1',
    },
    {
        answer: 'IF_NEEDED',
        label: 'Wenn nötig',
        selectedClassName: 'border-verfuegbar-wenn-noetig-foreground bg-verfuegbar-wenn-noetig',
        textClassName: 'text-verfuegbar-wenn-noetig-foreground',
        checkClassName: 'stroke-verfuegbar-wenn-noetig-foreground',
        widthClassName: 'flex-[1.35]',
    },
    {
        answer: 'NO',
        label: 'Nein',
        selectedClassName: 'border-verfuegbar-nein-foreground bg-verfuegbar-nein',
        textClassName: 'text-verfuegbar-nein-foreground',
        checkClassName: 'stroke-verfuegbar-nein-foreground',
        widthClassName: 'flex-1',
    },
]

export function commentOrNull(comment: string) {
    const trimmed = comment.trim()
    return trimmed === '' ? null : trimmed
}

export function eventTitle(event: Pick<MyAvailabilityEventModel, 'name' | 'type'>) {
    return event.name ?? event.type
}
