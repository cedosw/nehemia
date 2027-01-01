import type { EventModel, EventTypeModel } from '@repo/api-client'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useLayoutEffect, useRef, useState, useTransition } from 'react'
import type { CalendarEvent, CalendarSlot } from '@repo/ui/lib/calendarEvent'
import type { SetCalendarNotice } from './calendarNotice'
import { formStateOf, newFormState, type FormState } from './formValues'
import { calendarUrl, parseDate, type CalendarView } from './calendarView'
import { useCalendarHistory } from './useCalendarHistory'

type Panel = { kind: 'form'; eventId?: string; values: FormState; key: string } | { kind: 'more'; day: string }

type Props = {
    view: CalendarView | undefined
    date: string
    today: string
    events: EventModel[]
    eventTypes: EventTypeModel[]
    isNarrow: boolean | undefined
    setNotice: SetCalendarNotice
}

export function useCalendarPanel({ view, date, today, events, eventTypes, isNarrow, setNotice }: Props) {
    const router = useRouter()
    const searchParams = useSearchParams()
    const [panel, setPanel] = useState<Panel>()
    const [dismissedId, setDismissedId] = useState<string>()
    const [isPending, startTransition] = useTransition()
    const [shownPeriod, setShownPeriod] = useState(`${view} ${date}`)
    const anchorElement = useRef<HTMLElement | null>(null)
    const calendarArea = useRef<HTMLDivElement>(null)
    const pageHeading = useRef<HTMLHeadingElement>(null)
    const panelHistory = useCalendarHistory(() => setPanel(undefined))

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

    const shownId = selectedId === dismissedId ? undefined : (selectedId ?? undefined)
    const panelId = panel?.kind === 'form' ? panel.key : panel ? `more ${panel.day}` : shownId
    // Speichern und Löschen antworten erst später, bis dahin kann längst etwas anderes offen sein.
    const latest = useRef({ panelId, selectedId, closedUrl: '' })

    const navigate = (target: { view?: CalendarView; date?: string }) => {
        setPanel(undefined)
        setNotice(undefined)
        panelHistory.whenSettled(() => {
            const url = calendarUrl(target)
            const replacesPanelEntry = panelHistory.ownsEntry()
            panelHistory.forgetEntry()
            startTransition(() => (replacesPanelEntry ? router.replace(url) : router.push(url)))
        })
    }

    // Das Öffnen schreibt auch heute als Datum in die Adresse, ohne offene Veranstaltung soll wieder „heute“ gelten.
    const closedUrl = () => calendarUrl({ view, date: explicitDate === today ? undefined : explicitDate })

    const open = (next: Panel | undefined, eventId?: string) =>
        panelHistory.whenSettled(() => {
            setDismissedId(undefined)
            setNotice(undefined)
            setPanel(next)
            // Ein geteilter Link hat keinen Eintrag davor, zu dem „Zurück“ die Veranstaltung schließen könnte.
            if (selectedId && !panelHistory.ownsEntry()) panelHistory.replaceUrl(closedUrl())
            panelHistory.showEntry(eventId ? calendarUrl({ view, date, eventId }) : closedUrl())
        })

    useLayoutEffect(() => {
        latest.current = { panelId, selectedId, closedUrl: closedUrl() }
    })

    const openEvent = (eventId: string) => open(undefined, eventId)

    const close = () => {
        setPanel(undefined)
        if (panelHistory.ownsEntry()) {
            setDismissedId(selectedId ?? undefined)
            panelHistory.goBack()
        } else if (selectedId) {
            panelHistory.replaceUrl(closedUrl())
        }
    }

    const openForm = (values: FormState, element: HTMLElement, key: string) => {
        anchorElement.current = element
        open({ kind: 'form', values, key })
    }

    const finishChange = (message: string) => {
        const now = latest.current
        setNotice({ text: message })
        if (now.panelId === panelId) {
            setPanel(undefined)
            // Die Adresse ändert sich erst später, so lange bliebe die Veranstaltung sonst offen.
            setDismissedId(now.selectedId ?? undefined)
            if (panelHistory.ownsEntry()) {
                panelHistory.goBack()
            } else if (now.selectedId) {
                // Ein `replaceState` vor `refresh` stellt den alten Stand der Seite wieder her, deshalb lädt hier eine Navigation neu.
                router.replace(now.closedUrl, { scroll: false })
            }
        }
        panelHistory.whenSettled(() => router.refresh())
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
        isPending,
        explicitDate,
        calendarArea,
        pageHeading,
        triggerElement,
        navigate,
        close,
        finishChange,
        openEvent,
        refresh: () => panelHistory.whenSettled(() => router.refresh()),
        selectEvent(event: CalendarEvent, element: HTMLElement) {
            anchorElement.current = element
            openEvent(event.id)
        },
        createAt({ day, time }: CalendarSlot, element: HTMLElement) {
            openForm(newFormState(eventTypes, day, time), element, `new ${day} ${time}`)
        },
        create(element: HTMLElement) {
            openForm(newFormState(eventTypes, explicitDate ?? today), element, 'new')
        },
        showMore(day: string, element: HTMLElement) {
            anchorElement.current = element
            open({ kind: 'more', day })
        },
        edit(event: EventModel) {
            open({ kind: 'form', values: formStateOf(event), key: event.id, eventId: event.id }, event.id)
        },
        changeValues(values: FormState) {
            setPanel((current) => (current?.kind === 'form' ? { ...current, values } : current))
        },
        finishDeletion() {
            if (latest.current.panelId === panelId) anchorElement.current = pageHeading.current
            finishChange('Veranstaltung gelöscht')
        },
    }
}
