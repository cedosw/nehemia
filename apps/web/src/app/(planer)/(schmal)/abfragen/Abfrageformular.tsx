'use client'

import type { AvailabilityRequestModel, EventModel, MinistryModel, PersonModel } from '@repo/api-client'
import { useRouter } from 'next/navigation'
import { useRef, useState, useTransition } from 'react'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@repo/ui/components/ui/alert-dialog'
import { Field } from '@repo/ui/components/Field'
import { DeleteWithConfirm } from '@repo/ui/components/DeleteWithConfirm'
import { EmptyState } from '@repo/ui/components/EmptyState'
import { Notice } from '@repo/ui/components/Notice'
import { Button } from '@repo/ui/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/components/ui/card'
import { Checkbox } from '@repo/ui/components/ui/checkbox'
import { Input } from '@repo/ui/components/ui/input'
import { useFocusAfterConfirm } from '@repo/ui/hooks/useFocusAfterConfirm'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/components/ui/select'
import { formatDateWithWeekday, formatTime } from '@/lib/formatDate'
import { toInputValue } from '@/lib/localDateTime'
import { deleteRequestAction, startRequestAction, updateRequestAction } from './actions'
import { countRecipients, eventIdsInPeriod, recipientsQuestion, upcomingEvents } from './abfrageInput'

type Props = {
    events: EventModel[]
    today: string
    request?: AvailabilityRequestModel
    ministries?: MinistryModel[]
    persons?: PersonModel[]
}

export function Abfrageformular({ events, today, request, ministries = [], persons = [] }: Props) {
    const router = useRouter()
    const [ministryId, setMinistryId] = useState(ministries.length === 1 ? ministries[0].id : '')
    const [title, setTitle] = useState(request?.title ?? '')
    const [deadline, setDeadline] = useState(request ? toInputValue(request.deadline) : '')
    const [from, setFrom] = useState('')
    const [to, setTo] = useState('')
    const [selectedIds, setSelectedIds] = useState<string[]>(request?.eventIds ?? [])
    const [errorMessage, setErrorMessage] = useState<string>()
    const [isPending, startTransition] = useTransition()
    const form = useRef<HTMLFormElement>(null)
    const { markConfirmed, focusProps } = useFocusAfterConfirm(form)

    const ministryNames = Object.fromEntries(ministries.map((ministry) => [ministry.id, ministry.name]))
    const shownEvents = upcomingEvents(events, today, request?.eventIds)
    const isComplete = title.trim() !== '' && deadline !== '' && selectedIds.length > 0 && (request !== undefined || ministryId !== '')

    const changePeriod = (nextFrom: string, nextTo: string) => {
        setFrom(nextFrom)
        setTo(nextTo)
        setSelectedIds(eventIdsInPeriod(shownEvents, nextFrom, nextTo))
    }

    const toggle = (id: string, isChecked: boolean) => setSelectedIds((current) => (isChecked ? [...current, id] : current.filter((selectedId) => selectedId !== id)))

    const handleResult = (message: string | undefined) => {
        if (message === undefined) {
            router.push('/abfragen')
        } else {
            setErrorMessage(message)
        }
    }

    const values = { title, deadline, eventIds: selectedIds }

    const save = () =>
        startTransition(async () => {
            const result = request ? await updateRequestAction(request.id, values) : await startRequestAction(ministryId, values)
            handleResult(result.ok ? undefined : result.message)
        })

    const remove = (id: string) =>
        startTransition(async () => {
            const result = await deleteRequestAction(id)
            handleResult(result.ok ? undefined : result.message)
        })

    return (
        <form
            ref={form}
            tabIndex={-1}
            aria-label="Abfrage"
            className="max-w-2xl space-y-6"
            aria-busy={isPending}
            onSubmit={(submitEvent) => {
                submitEvent.preventDefault()
                if (request && isComplete) save()
            }}
        >
            {errorMessage && (
                <Notice variant="fehler">{errorMessage}</Notice>
            )}
            <Card role="region" aria-labelledby="angaben-titel">
                <CardHeader>
                    <CardTitle id="angaben-titel">Angaben</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {!request && (
                        <Field label="Bereich">
                            <Select items={ministryNames} value={ministryId} onValueChange={(value) => setMinistryId(value ?? '')}>
                                <SelectTrigger className="w-full" aria-label="Bereich">
                                    <SelectValue placeholder="Bereich wählen" />
                                </SelectTrigger>
                                <SelectContent>
                                    {ministries.map((ministry) => (
                                        <SelectItem key={ministry.id} value={ministry.id}>
                                            {ministry.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </Field>
                    )}
                    <Field label="Titel">
                        <Input value={title} onChange={(changeEvent) => setTitle(changeEvent.target.value)} placeholder="z. B. Musik April bis Mai" required />
                    </Field>
                    <Field label="Frist">
                        <Input type="datetime-local" value={deadline} onChange={(changeEvent) => setDeadline(changeEvent.target.value)} required />
                    </Field>
                </CardContent>
            </Card>
            <Card role="group" aria-labelledby="veranstaltungen-titel">
                <CardHeader>
                    <CardTitle id="veranstaltungen-titel">Veranstaltungen</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Zeitraum von">
                            <Input type="date" value={from} onChange={(changeEvent) => changePeriod(changeEvent.target.value, to)} />
                        </Field>
                        <Field label="Zeitraum bis">
                            <Input type="date" value={to} onChange={(changeEvent) => changePeriod(from, changeEvent.target.value)} />
                        </Field>
                    </div>
                    {shownEvents.length === 0 ? (
                        <EmptyState>Keine kommenden Veranstaltungen.</EmptyState>
                    ) : (
                        <ul className="divide-y divide-border" aria-label="Veranstaltungen zur Auswahl">
                            {shownEvents.map((event) => {
                                const label = `${formatDateWithWeekday(event.startTime)}, ${formatTime(event.startTime)}, ${event.name ?? event.type}`
                                return (
                                    <li key={event.id}>
                                        <label className="flex min-h-11 items-center gap-3 py-2">
                                            <Checkbox checked={selectedIds.includes(event.id)} onCheckedChange={(isChecked) => toggle(event.id, isChecked)} aria-label={label} />
                                            <span>{label}</span>
                                        </label>
                                    </li>
                                )
                            })}
                        </ul>
                    )}
                </CardContent>
            </Card>
            <div className="flex flex-wrap items-center gap-2">
                {request ? (
                    <Button type="submit" disabled={isPending || !isComplete}>
                        Änderungen speichern
                    </Button>
                ) : (
                    <AlertDialog>
                        <AlertDialogTrigger render={<Button type="button" disabled={isPending || !isComplete} />}>Abfrage starten</AlertDialogTrigger>
                        <AlertDialogContent {...focusProps}>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Abfrage starten?</AlertDialogTitle>
                                <AlertDialogDescription>{recipientsQuestion(countRecipients(persons, ministryId))}</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Abbrechen</AlertDialogCancel>
                                <AlertDialogAction
                                    onClick={() => {
                                        markConfirmed()
                                        save()
                                    }}
                                >
                                    Abfrage starten
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                )}
                <Button type="button" variant="ghost" onClick={() => router.push('/abfragen')}>
                    Abbrechen
                </Button>
                {request && <DeleteWithConfirm subject={`Abfrage ${request.title}`} onConfirm={() => remove(request.id)} />}
            </div>
            {!isComplete && !request && <p className="text-sm text-muted-foreground">Zum Starten fehlen Bereich, Titel, Frist oder mindestens eine Veranstaltung.</p>}
        </form>
    )
}
