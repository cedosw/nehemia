'use client'

import type { EventTypeModel } from '@repo/api-client'
import { Plus, X } from 'lucide-react'
import { useRef, useState, useTransition, type ReactNode, type RefObject } from 'react'
import { Chip } from '@repo/ui/components/Chip'
import { calendarChipVariant } from '@repo/ui/lib/calendarColors'
import { DeleteWithConfirm } from '@repo/ui/components/DeleteWithConfirm'
import { EmptyState } from '@repo/ui/components/EmptyState'
import { Notice } from '@repo/ui/components/Notice'
import { PageContent } from '@repo/ui/components/PageContent'
import { PageHeader } from '@repo/ui/components/PageHeader'
import { Button } from '@repo/ui/components/ui/button'
import { Card } from '@repo/ui/components/ui/card'
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle } from '@repo/ui/components/ui/dialog'
import { backLinkTo } from '@/components/backLinkTo'
import { deleteEventTypeAction, updateEventTypeAction } from './actions'
import { Veranstaltungsartformular } from './Veranstaltungsartformular'
import { calendarPage } from './calendarPage'

function byName(first: EventTypeModel, second: EventTypeModel) {
    return first.name.localeCompare(second.name, 'de')
}

function eventCountText(count: number) {
    return count === 1 ? '1 Veranstaltung' : `${count} Veranstaltungen`
}

function EventTypeRow({ eventType, children }: { eventType: EventTypeModel; children: ReactNode }) {
    return (
        <li className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2">
            <Chip variant={calendarChipVariant[eventType.color]}>{eventType.name}</Chip>
            {eventType.isDefault && <span className="text-sm font-semibold text-primary">Standard für neue Veranstaltungen</span>}
            <span className="text-sm text-muted-foreground">{eventCountText(eventType.eventCount)}</span>
            <div className="ml-auto flex flex-wrap gap-1">{children}</div>
        </li>
    )
}

function EventTypeList({ label, listRef, children }: { label: string; listRef?: RefObject<HTMLUListElement | null>; children: ReactNode }) {
    return (
        <Card className="py-0">
            <ul ref={listRef} tabIndex={-1} aria-label={label} className="divide-y divide-border">
                {children}
            </ul>
        </Card>
    )
}

export function Veranstaltungsartenverwaltung({ initialEventTypes }: { initialEventTypes: EventTypeModel[] }) {
    const [eventTypes, setEventTypes] = useState(initialEventTypes)
    const [editing, setEditing] = useState<EventTypeModel | 'new'>()
    const [justArchived, setJustArchived] = useState<EventTypeModel>()
    const [errorMessage, setErrorMessage] = useState<string>()
    const [isPending, startTransition] = useTransition()
    const activeList = useRef<HTMLUListElement>(null)

    const active = eventTypes.filter((type) => !type.isArchived).sort(byName)
    const inactive = eventTypes.filter((type) => type.isArchived).sort(byName)

    const keep = (saved: EventTypeModel) =>
        setEventTypes((current) => [
            ...current.filter((type) => type.id !== saved.id).map((type) => (saved.isDefault ? { ...type, isDefault: false } : type)),
            saved,
        ])

    const setArchivedState = (eventType: EventTypeModel, isArchived: boolean) =>
        startTransition(async () => {
            const { id, name, color, isDefault } = eventType
            const result = await updateEventTypeAction(id, { name, color, isDefault, isArchived })
            if (result.ok) {
                setErrorMessage(undefined)
                setJustArchived(isArchived ? result.data : undefined)
                keep(result.data)
                if (!isArchived) activeList.current?.focus()
            } else {
                setErrorMessage(result.message)
            }
        })

    const remove = (id: string) =>
        startTransition(async () => {
            const result = await deleteEventTypeAction(id)
            if (result.ok) {
                setErrorMessage(undefined)
                setJustArchived((current) => (current?.id === id ? undefined : current))
                setEventTypes((current) => current.filter((type) => type.id !== id))
            } else {
                setErrorMessage(result.message)
            }
        })

    const deleteButton = (eventType: EventTypeModel) =>
        eventType.eventCount === 0 && !eventType.isDefault && <DeleteWithConfirm subject={eventType.name} focusAfterConfirm={activeList} onConfirm={() => remove(eventType.id)} />

    return (
        <>
            <PageHeader
                title="Veranstaltungsarten"
                backLink={backLinkTo(calendarPage)}
                subtitle={<p>Die Veranstaltungsart ordnet jede Veranstaltung ein und gibt ihr im Kalender ihre Farbe.</p>}
                actions={
                    <Button onClick={() => setEditing('new')}>
                        <Plus aria-hidden="true" data-icon="inline-start" />
                        Veranstaltungsart anlegen
                    </Button>
                }
            />
            <PageContent className="space-y-4" aria-busy={isPending}>
                {errorMessage && <Notice variant="fehler">{errorMessage}</Notice>}
                {justArchived && (
                    <Notice key={justArchived.id} role="status">
                        <p>„{justArchived.name}“ ist archiviert.</p>
                        <Button variant="outline" autoFocus onClick={() => setArchivedState(justArchived, false)}>
                            Rückgängig
                        </Button>
                    </Notice>
                )}
                {active.length === 0 ? (
                    <EmptyState>Keine Veranstaltungsarten.</EmptyState>
                ) : (
                    <EventTypeList label="Aktive Veranstaltungsarten" listRef={activeList}>
                        {active.map((eventType) => (
                            <EventTypeRow key={eventType.id} eventType={eventType}>
                                <Button variant="ghost" aria-label={`${eventType.name} bearbeiten`} onClick={() => setEditing(eventType)}>
                                    Bearbeiten
                                </Button>
                                {!eventType.isDefault && (
                                    <Button variant="ghost" aria-label={`${eventType.name} archivieren`} disabled={isPending} onClick={() => setArchivedState(eventType, true)}>
                                        Archivieren
                                    </Button>
                                )}
                                {deleteButton(eventType)}
                            </EventTypeRow>
                        ))}
                    </EventTypeList>
                )}
                <p className="text-sm text-muted-foreground">
                    Löschen lässt sich eine Veranstaltungsart nur, solange keine Veranstaltung sie hat. Sonst archivierst du sie: Dann ist sie für neue Veranstaltungen nicht mehr wählbar, bestehende
                    behalten sie.
                </p>
                {inactive.length > 0 && (
                    <details className="space-y-3">
                        <summary className="min-h-11 cursor-pointer content-center">
                            <h2 className="inline text-xl">Archiviert ({inactive.length})</h2>
                        </summary>
                        <EventTypeList label="Archivierte Veranstaltungsarten">
                            {inactive.map((eventType) => (
                                <EventTypeRow key={eventType.id} eventType={eventType}>
                                    <Button variant="ghost" aria-label={`${eventType.name} wiederherstellen`} disabled={isPending} onClick={() => setArchivedState(eventType, false)}>
                                        Wiederherstellen
                                    </Button>
                                    {deleteButton(eventType)}
                                </EventTypeRow>
                            ))}
                        </EventTypeList>
                    </details>
                )}
            </PageContent>
            <Dialog open={editing !== undefined} onOpenChange={(open) => !open && setEditing(undefined)}>
                <DialogContent showCloseButton={false} className="sm:max-w-lg">
                    <DialogHeader className="flex-row items-center justify-between">
                        <DialogTitle>{editing === 'new' ? 'Neue Veranstaltungsart' : 'Veranstaltungsart bearbeiten'}</DialogTitle>
                        <DialogClose render={<Button variant="ghost" size="icon" aria-label="Schließen" />}>
                            <X aria-hidden="true" />
                        </DialogClose>
                    </DialogHeader>
                    {editing !== undefined && (
                        <Veranstaltungsartformular
                            eventType={editing === 'new' ? undefined : editing}
                            onSaved={(saved) => {
                                keep(saved)
                                setJustArchived(undefined)
                                setEditing(undefined)
                            }}
                        />
                    )}
                </DialogContent>
            </Dialog>
        </>
    )
}
