import type { EventModel, EventTypeModel } from '@repo/api-client'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import type { CalendarEvent, CalendarSlot } from '@repo/ui/lib/calendarEvent'
import { formStateOf, newFormState, type FormState } from './formularwerte'
import { calendarUrl, parseDate, type CalendarView } from './kalenderZeit'
import { useKalenderVerlauf } from './useKalenderVerlauf'

export type Panel = { kind: 'formular'; eventId?: string; values: FormState; key: string } | { kind: 'mehr'; day: string }

type Props = {
    view: CalendarView | undefined
    date: string
    today: string
    events: EventModel[]
    eventTypes: EventTypeModel[]
    isNarrow: boolean | undefined
}

export function useKalenderPanel({ view, date, today, events, eventTypes, isNarrow }: Props) {
    const router = useRouter()
    const searchParams = useSearchParams()
    const [panel, setPanel] = useState<Panel>()
    const [dismissedId, setDismissedId] = useState<string>()
    const [notice, setNotice] = useState<string>()
    const [isPending, startTransition] = useTransition()
    const [shownPeriod, setShownPeriod] = useState(`${view} ${date}`)
    const anchorElement = useRef<HTMLElement | null>(null)
    const calendarArea = useRef<HTMLDivElement>(null)
    const pageHeading = useRef<HTMLHeadingElement>(null)
    const history = useKalenderVerlauf(() => setPanel(undefined))

    if (shownPeriod !== `${view} ${date}`) {
        setShownPeriod(`${view} ${date}`)
        setPanel(undefined)
    }

    const explicitDate = parseDate(searchParams.get('datum'))
    const selectedId = searchParams.get('veranstaltung')
    if (dismissedId && selectedId !== dismissedId) {
        setDismissedId(undefined)
    }
    const selectedEvent = panel || selectedId === dismissedId ? undefined : events.find((event) => event.id === selectedId)

    const navigate = (target: { view?: CalendarView; date?: string }) => {
        setPanel(undefined)
        setNotice(undefined)
        history.whenSettled(() => {
            const url = calendarUrl(target)
            const replacesPanelEntry = history.ownsEntry()
            history.forgetEntry()
            startTransition(() => (replacesPanelEntry ? router.replace(url) : router.push(url)))
        })
    }

    // Das Öffnen schreibt auch heute als Datum in die Adresse, ohne offene Veranstaltung soll wieder „heute“ gelten.
    const closedUrl = () => calendarUrl({ view, date: explicitDate === today ? undefined : explicitDate })
    const dismissSelected = () => setDismissedId(selectedId ?? undefined)

    const open = (next: Panel | undefined, eventId?: string) =>
        history.whenSettled(() => {
            setDismissedId(undefined)
            setNotice(undefined)
            setPanel(next)
            // Ein geteilter Link hat keinen Eintrag davor, zu dem „Zurück“ die Veranstaltung schließen könnte.
            if (selectedId && !history.ownsEntry()) window.history.replaceState(null, '', closedUrl())
            history.showEntry(eventId ? calendarUrl({ view, date, eventId }) : closedUrl())
        })

    const openEvent = (eventId: string) => open(undefined, eventId)

    const close = () => {
        setPanel(undefined)
        if (history.ownsEntry()) {
            dismissSelected()
            history.goBack()
        } else if (selectedId) {
            window.history.replaceState(null, '', closedUrl())
        }
    }

    const openForm = (values: FormState, element: HTMLElement, key: string) => {
        anchorElement.current = element
        open({ kind: 'formular', values, key })
    }

    const finishChange = (message: string) => {
        setPanel(undefined)
        setNotice(message)
        // Die Adresse ändert sich erst später, so lange bliebe die Veranstaltung sonst offen.
        dismissSelected()
        if (history.ownsEntry()) {
            history.goBack()
        } else if (selectedId) {
            // Ein `replaceState` vor `refresh` stellt den alten Stand der Seite wieder her, deshalb lädt hier eine Navigation neu.
            router.replace(closedUrl(), { scroll: false })
        }
        history.whenSettled(() => router.refresh())
    }

    const elementOfSelectedEvent = () => {
        const elements = calendarArea.current?.querySelectorAll<HTMLElement>('[data-event-id]') ?? []
        return [...elements].find((element) => element.dataset.eventId === selectedEvent?.id) ?? null
    }
    const triggerElement = () => (anchorElement.current?.isConnected ? anchorElement.current : elementOfSelectedEvent())

    // Ein geteilter Link kann eine Veranstaltung außerhalb des sichtbaren Teils vom Zeitraster öffnen.
    useEffect(() => {
        // Erst im nächsten Bild, sonst setzt das Zeitraster seine Anfangsposition danach.
        const frame = requestAnimationFrame(() => {
            if (!anchorElement.current) elementOfSelectedEvent()?.scrollIntoView?.({ block: 'nearest' })
        })
        return () => cancelAnimationFrame(frame)
        // eslint-disable-next-line react-hooks/exhaustive-deps -- nur beim ersten Anzeigen der Ansicht
    }, [isNarrow])

    return {
        panel,
        selectedEvent,
        notice,
        isPending,
        explicitDate,
        calendarArea,
        pageHeading,
        triggerElement,
        navigate,
        close,
        finishChange,
        openEvent,
        selectEvent(event: CalendarEvent, element: HTMLElement) {
            anchorElement.current = element
            openEvent(event.id)
        },
        createAt({ day, time }: CalendarSlot, element: HTMLElement) {
            openForm(newFormState(eventTypes, day, time), element, `neu ${day} ${time}`)
        },
        create(element: HTMLElement) {
            openForm(newFormState(eventTypes, explicitDate ?? today), element, 'neu')
        },
        showMore(day: string, element: HTMLElement) {
            anchorElement.current = element
            open({ kind: 'mehr', day })
        },
        edit(event: EventModel) {
            setPanel({ kind: 'formular', values: formStateOf(event), key: event.id, eventId: event.id })
        },
        changeValues(values: FormState) {
            setPanel((current) => (current?.kind === 'formular' ? { ...current, values } : current))
        },
        finishDeletion() {
            anchorElement.current = pageHeading.current
            finishChange('Veranstaltung gelöscht')
        },
    }
}
