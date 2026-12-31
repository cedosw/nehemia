import type { EventModel } from '@repo/api-client'
import { useLayoutEffect, useRef, useState } from 'react'
import { dayOf, shortDate, timeOf } from '@repo/ui/lib/calendarTime'
import type { CalendarPeriod } from '@repo/ui/lib/calendarMove'
import { errorMessageFor } from '@/api/errorMessages'
import { moveEventAction } from './actions'

export type CalendarNotice = { text: string; isError?: boolean; undo?: () => void }

/** Gilt nur, solange der Server noch den Stand liefert, den `replaces` hatte. */
type Move = { replaces: EventModel; moved: EventModel }

function movedMessage({ startTime, assignedPersonCount }: EventModel) {
    const moved = `Verschoben auf ${shortDate(dayOf(startTime))}, ${timeOf(startTime)} Uhr`
    return assignedPersonCount > 0 ? `${moved} · ${assignedPersonCount} Mitarbeiter eingeteilt` : moved
}

export function useVerschieben(events: EventModel[], setNotice: (notice: CalendarNotice | undefined) => void) {
    const [moves, setMoves] = useState<Record<string, Move>>({})
    const latest = useRef({ events, moves })
    const requestCount = useRef(0)

    useLayoutEffect(() => {
        latest.current = { events, moves }
    })

    const shown = (event: EventModel, pending: Record<string, Move>) => (pending[event.id]?.replaces === event ? pending[event.id].moved : event)
    const shownEvents = events.map((event) => shown(event, moves))

    async function save(id: string, times: Pick<EventModel, 'startTime' | 'endTime'>, onSaved: (from: EventModel, to: EventModel) => CalendarNotice, refresh: () => void) {
        const replaces = latest.current.events.find((event) => event.id === id)
        if (!replaces) return
        const from = shown(replaces, latest.current.moves)
        const to = { ...from, ...times }
        const request = ++requestCount.current
        setMoves((current) => ({ ...current, [id]: { replaces, moved: to } }))
        setNotice(undefined)

        const result = await moveEventAction(to).catch(() => ({ ok: false as const, message: errorMessageFor(undefined) }))

        if (!result.ok) {
            setMoves((current) => (current[id]?.moved === to ? { ...current, [id]: { replaces, moved: from } } : current))
            setNotice({ text: result.message, isError: true })
            return
        }
        if (request === requestCount.current) setNotice(onSaved(from, to))
        refresh()
    }

    return {
        shownEvents,
        moveEvent(id: string, { start, end }: CalendarPeriod, refresh: () => void) {
            void save(
                id,
                { startTime: `${start}:00`, endTime: `${end}:00` },
                (from, to) => ({
                    text: movedMessage(to),
                    undo: () => void save(id, { startTime: from.startTime, endTime: from.endTime }, () => ({ text: 'Verschieben rückgängig gemacht' }), refresh),
                }),
                refresh
            )
        },
    }
}
