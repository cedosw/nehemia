import type { MyAvailabilityEventModel } from '@repo/api-client'

export type AvailabilityAnswer = NonNullable<MyAvailabilityEventModel['answer']>

export const answerOptions: { answer: AvailabilityAnswer; label: string }[] = [
    { answer: 'YES', label: 'Ja' },
    { answer: 'IF_NEEDED', label: 'Wenn nötig' },
    { answer: 'NO', label: 'Nein' },
]

export function commentOrNull(comment: string) {
    const trimmed = comment.trim()
    return trimmed === '' ? null : trimmed
}

export function eventTitle(event: Pick<MyAvailabilityEventModel, 'name' | 'type'>) {
    return event.name ?? event.type
}
