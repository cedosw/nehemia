import type { EventModel } from '@repo/api-client'
import { useLayoutEffect, useRef, useState } from 'react'
import { dayOf, shortDate, timeOf } from '@repo/ui/lib/calendarTime'
import type { CalendarPeriod } from '@repo/ui/lib/calendarMove'
import { errorMessageFor } from '@/api/errorMessages'
import { updateEventAction } from './actions'
import { formStateOf, toFormValues } from './formularwerte'

export type CalendarNotice = { text?: string; error?: string; undo?: () => void }

type Times = Pick<EventModel, 'startTime' | 'endTime'>

/**
 * `moved` wird gezeigt, `saved` hat der Server bestätigt. Solange nichts mehr unterwegs ist, gilt `moved` nur,
 * bis der Server einen neueren Stand als `replaces` liefert.
 */
type Move = { moved: EventModel; saved: EventModel; replaces: EventModel; pending: number }

const applies = (move: Move | undefined, loaded: EventModel): move is Move => Boolean(move && (move.pending > 0 || move.replaces === loaded))

function movedMessage({ startTime, assignedPersonCount }: EventModel) {
    const moved = `Verschoben auf ${shortDate(dayOf(startTime))}, ${timeOf(startTime)} Uhr`
    return assignedPersonCount > 0 ? `${moved} · ${assignedPersonCount} Mitarbeiter eingeteilt` : moved
}

export function useVerschieben(events: EventModel[], setNotice: (update: (current: CalendarNotice | undefined) => CalendarNotice | undefined) => void) {
    const [moves, setMoves] = useState<Record<string, Move>>({})
    const latest = useRef({ events, moves })
    const requestCount = useRef(0)

    useLayoutEffect(() => {
        latest.current = { events, moves }
    })

    const shownEvents = events.map((event) => {
        const move = moves[event.id]
        return applies(move, event) ? move.moved : event
    })

    /** `known` dient als Stand, wenn die Veranstaltung nicht mehr zum geladenen Zeitraum gehört. */
    async function save(known: EventModel, times: Times, onSaved: (from: EventModel, to: EventModel) => CalendarNotice, refresh: () => void) {
        const { id } = known
        const loaded = () => latest.current.events.find((event) => event.id === id) ?? known
        const earlier = latest.current.moves[id]
        const from = applies(earlier, loaded()) ? earlier.moved : loaded()
        const to = { ...from, ...times }
        const request = ++requestCount.current
        setMoves((current) => {
            const previous = current[id]
            const running = applies(previous, loaded())
            return {
                ...current,
                [id]: { moved: to, saved: running ? previous.saved : loaded(), replaces: loaded(), pending: (running ? previous.pending : 0) + 1 },
            }
        })
        setNotice(() => undefined)

        const result = await updateEventAction(to, toFormValues(formStateOf(to))).catch(() => ({ ok: false as const, message: errorMessageFor(undefined) }))

        setMoves((current) => {
            const move = current[id]
            const saved = result.ok ? to : move.saved
            const moved = !result.ok && move.moved === to ? saved : move.moved
            return { ...current, [id]: { moved, saved, replaces: loaded(), pending: move.pending - 1 } }
        })
        if (!result.ok) {
            setNotice((current) => ({ ...current, error: result.message }))
            return
        }
        // Die Meldung über ein gescheitertes früheres Verschieben darf der Erfolg nicht verdrängen.
        if (request === requestCount.current) setNotice((current) => ({ ...onSaved(from, to), error: current?.error }))
        refresh()
    }

    return {
        shownEvents,
        moveEvent(id: string, { start, end }: CalendarPeriod, refresh: () => void) {
            const event = shownEvents.find((candidate) => candidate.id === id)
            if (!event) return
            void save(
                event,
                { startTime: `${start}:00`, endTime: `${end}:00` },
                (from, to) => ({
                    text: movedMessage(to),
                    undo: () => void save(to, { startTime: from.startTime, endTime: from.endTime }, () => ({ text: 'Verschieben rückgängig gemacht' }), refresh),
                }),
                refresh
            )
        },
    }
}
