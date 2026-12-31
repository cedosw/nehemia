import type { EventModel } from '@repo/api-client'
import { useLayoutEffect, useRef, useState } from 'react'
import { dayOf, shortDate, timeOf } from '@repo/ui/lib/calendarTime'
import type { CalendarPeriod } from '@repo/ui/lib/calendarMove'
import { errorMessageFor } from '@/api/errorMessages'
import { updateEventAction } from './actions'
import type { CalendarNotice, SetCalendarNotice } from './calendarNotice'
import { formStateOf, toFormValues } from './formularwerte'

type Times = Pick<EventModel, 'startTime' | 'endTime'>

type Move = { shown: EventModel; confirmed: EventModel; loadedWhenMoved: EventModel; unansweredSaves: number }

const isStillShown = (move: Move | undefined, loaded: EventModel): move is Move =>
    Boolean(move && (move.unansweredSaves > 0 || move.loadedWhenMoved === loaded))

function movedMessage({ startTime, assignedPersonCount }: EventModel) {
    const moved = `Verschoben auf ${shortDate(dayOf(startTime))}, ${timeOf(startTime)} Uhr`
    return assignedPersonCount > 0 ? `${moved} · ${assignedPersonCount} Mitarbeiter eingeteilt` : moved
}

export function useVerschieben(events: EventModel[], setNotice: SetCalendarNotice) {
    const [moves, setMoves] = useState<Record<string, Move>>({})
    const latest = useRef({ events, moves })
    const requestCount = useRef(0)

    useLayoutEffect(() => {
        latest.current = { events, moves }
    })

    const shownEvents = events.map((event) => {
        const move = moves[event.id]
        return isStillShown(move, event) ? move.shown : event
    })

    async function save(fallbackIfUnloaded: EventModel, times: Times, onSaved: (from: EventModel, to: EventModel) => CalendarNotice, refresh: () => void) {
        const { id } = fallbackIfUnloaded
        const loaded = () => latest.current.events.find((event) => event.id === id) ?? fallbackIfUnloaded
        const earlier = latest.current.moves[id]
        const from = isStillShown(earlier, loaded()) ? earlier.shown : loaded()
        const to = { ...from, ...times }
        const request = ++requestCount.current
        setMoves((current) => {
            const previous = current[id]
            const running = isStillShown(previous, loaded())
            return {
                ...current,
                [id]: {
                    shown: to,
                    confirmed: running ? previous.confirmed : loaded(),
                    loadedWhenMoved: loaded(),
                    unansweredSaves: (running ? previous.unansweredSaves : 0) + 1,
                },
            }
        })
        setNotice(() => undefined)

        const result = await updateEventAction(to, toFormValues(formStateOf(to))).catch(() => ({ ok: false as const, message: errorMessageFor(undefined) }))

        setMoves((current) => {
            const move = current[id]
            const confirmed = result.ok ? to : move.confirmed
            const shown = !result.ok && move.shown === to ? confirmed : move.shown
            return { ...current, [id]: { shown, confirmed, loadedWhenMoved: loaded(), unansweredSaves: move.unansweredSaves - 1 } }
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
