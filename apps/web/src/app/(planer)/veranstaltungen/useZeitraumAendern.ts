import type { EventModel } from '@repo/api-client'
import { useLayoutEffect, useRef, useState } from 'react'
import { dayOf, shortDate, timeOf } from '@repo/ui/lib/calendarTime'
import type { CalendarPeriod } from '@repo/ui/lib/calendarMove'
import { errorMessageFor } from '@/api/errorMessages'
import { updateEventAction } from './actions'
import type { CalendarNotice, SetCalendarNotice } from './calendarNotice'
import { formStateOf, toFormValues } from './formularwerte'

type Times = Pick<EventModel, 'startTime' | 'endTime'>

type Change = { shown: EventModel; confirmed: EventModel; loadedWhenChanged: EventModel; unansweredSaves: number }

const isStillShown = (change: Change | undefined, loaded: EventModel): change is Change =>
    Boolean(change && (change.unansweredSaves > 0 || change.loadedWhenChanged === loaded))

type Wording = { saved: (event: EventModel) => string; undone: string }

const movedWording: Wording = {
    saved: ({ startTime }) => `Verschoben auf ${shortDate(dayOf(startTime))}, ${timeOf(startTime)} Uhr`,
    undone: 'Verschieben rückgängig gemacht',
}

const resizedWording: Wording = {
    saved: ({ startTime, endTime }) => `Geändert auf ${timeOf(startTime)} bis ${timeOf(endTime)} Uhr`,
    undone: 'Änderung rückgängig gemacht',
}

const withAssigned = (message: string, { assignedPersonCount }: EventModel) =>
    assignedPersonCount > 0 ? `${message} · ${assignedPersonCount} Mitarbeiter eingeteilt` : message

export function useZeitraumAendern(events: EventModel[], setNotice: SetCalendarNotice) {
    const [changes, setChanges] = useState<Record<string, Change>>({})
    const latest = useRef({ events, changes })
    const requestCount = useRef(0)

    useLayoutEffect(() => {
        latest.current = { events, changes }
    })

    const shownEvents = events.map((event) => {
        const change = changes[event.id]
        return isStillShown(change, event) ? change.shown : event
    })

    async function save(fallbackIfUnloaded: EventModel, times: Times, onSaved: (from: EventModel, to: EventModel) => CalendarNotice, refresh: () => void) {
        const { id } = fallbackIfUnloaded
        const loaded = () => latest.current.events.find((event) => event.id === id) ?? fallbackIfUnloaded
        const earlier = latest.current.changes[id]
        const from = isStillShown(earlier, loaded()) ? earlier.shown : loaded()
        const to = { ...from, ...times }
        const request = ++requestCount.current
        setChanges((current) => {
            const previous = current[id]
            const running = isStillShown(previous, loaded())
            return {
                ...current,
                [id]: {
                    shown: to,
                    confirmed: running ? previous.confirmed : loaded(),
                    loadedWhenChanged: loaded(),
                    unansweredSaves: (running ? previous.unansweredSaves : 0) + 1,
                },
            }
        })
        setNotice(() => undefined)

        const result = await updateEventAction(to, toFormValues(formStateOf(to))).catch(() => ({ ok: false as const, message: errorMessageFor(undefined) }))

        setChanges((current) => {
            const change = current[id]
            const confirmed = result.ok ? to : change.confirmed
            const shown = !result.ok && change.shown === to ? confirmed : change.shown
            return { ...current, [id]: { shown, confirmed, loadedWhenChanged: loaded(), unansweredSaves: change.unansweredSaves - 1 } }
        })
        if (!result.ok) {
            setNotice((current) => ({ ...current, error: result.message }))
            return
        }
        // Die Meldung über eine gescheiterte frühere Änderung darf der Erfolg nicht verdrängen.
        if (request === requestCount.current) setNotice((current) => ({ ...onSaved(from, to), error: current?.error }))
        refresh()
    }

    function changePeriod(wording: Wording, id: string, { start, end }: CalendarPeriod, refresh: () => void) {
        const event = shownEvents.find((candidate) => candidate.id === id)
        if (!event) return
        void save(
            event,
            { startTime: `${start}:00`, endTime: `${end}:00` },
            (from, to) => ({
                text: withAssigned(wording.saved(to), to),
                undo: () => void save(to, { startTime: from.startTime, endTime: from.endTime }, () => ({ text: wording.undone }), refresh),
            }),
            refresh
        )
    }

    return {
        shownEvents,
        moveEvent: (id: string, period: CalendarPeriod, refresh: () => void) => changePeriod(movedWording, id, period, refresh),
        resizeEvent: (id: string, period: CalendarPeriod, refresh: () => void) => changePeriod(resizedWording, id, period, refresh),
    }
}
