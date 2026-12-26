'use client'

import type { EventModel } from '@repo/api-client'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { Field } from '@repo/ui/components/Field'
import { DeleteWithConfirm } from '@repo/ui/components/DeleteWithConfirm'
import { Notice } from '@repo/ui/components/Notice'
import { Button } from '@repo/ui/components/ui/button'
import { Input } from '@repo/ui/components/ui/input'
import { Textarea } from '@repo/ui/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/components/ui/card'
import { toInputValue } from '@/lib/localDateTime'
import { createEventAction, deleteEventAction, updateEventAction } from './actions'
import { defaultEventType, eventTypeSuggestions, type EventFormValues } from './eventInput'
import { eventSubject } from './eventSubject'

function initialValues(event: EventModel | undefined): EventFormValues {
    return {
        name: event?.name ?? '',
        type: event?.type ?? defaultEventType,
        startTime: event ? toInputValue(event.startTime) : '',
        endTime: event ? toInputValue(event.endTime) : '',
        location: event?.location ?? '',
        description: event?.description ?? '',
    }
}

export function Veranstaltungsformular({ event }: { event?: EventModel }) {
    const router = useRouter()
    const [values, setValues] = useState(() => initialValues(event))
    const [errorMessage, setErrorMessage] = useState<string>()
    const [endError, setEndError] = useState<string>()
    const [isPending, startTransition] = useTransition()

    const change = (field: keyof EventFormValues) => (changeEvent: { target: { value: string } }) => setValues((current) => ({ ...current, [field]: changeEvent.target.value }))

    const finish = (message: string | undefined) => {
        if (message === undefined) {
            router.push('/veranstaltungen')
        } else {
            setErrorMessage(message)
        }
    }

    const save = () => {
        if (values.endTime <= values.startTime) {
            setErrorMessage(undefined)
            setEndError('Das Ende muss nach dem Beginn liegen.')
            return
        }
        setEndError(undefined)
        startTransition(async () => {
            const result = event ? await updateEventAction(event, values) : await createEventAction(values)
            finish(result.ok ? undefined : result.message)
        })
    }

    const remove = (id: string) =>
        startTransition(async () => {
            const result = await deleteEventAction(id)
            finish(result.ok ? undefined : result.message)
        })

    return (
        <form
            className="max-w-2xl space-y-6"
            aria-busy={isPending}
            onSubmit={(submitEvent) => {
                submitEvent.preventDefault()
                save()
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
                    <Field label="Titel">
                        <Input value={values.name} onChange={change('name')} placeholder="z. B. Christi Himmelfahrt" />
                    </Field>
                    <Field label="Art">
                        <Input value={values.type} onChange={change('type')} list="veranstaltungsarten" required />
                        <datalist id="veranstaltungsarten">
                            {eventTypeSuggestions.map((suggestion) => (
                                <option key={suggestion} value={suggestion} />
                            ))}
                        </datalist>
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Beginn">
                            <Input type="datetime-local" value={values.startTime} onChange={change('startTime')} required />
                        </Field>
                        <Field label="Ende" error={endError && <span role="alert">{endError}</span>}>
                            <Input type="datetime-local" value={values.endTime} onChange={change('endTime')} required />
                        </Field>
                    </div>
                    <Field label="Ort">
                        <Input value={values.location} onChange={change('location')} />
                    </Field>
                    <Field label="Beschreibung">
                        <Textarea value={values.description} onChange={change('description')} />
                    </Field>
                </CardContent>
            </Card>
            <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" disabled={isPending}>
                    Veranstaltung speichern
                </Button>
                <Button type="button" variant="ghost" onClick={() => router.push('/veranstaltungen')}>
                    Abbrechen
                </Button>
                {event && <DeleteWithConfirm subject={eventSubject(event)} onConfirm={() => remove(event.id)} />}
            </div>
        </form>
    )
}
