'use client'

import type { EventModel } from '@repo/api-client'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { Feld } from '@/components/Feld'
import { LoeschenMitRueckfrage } from '@/components/LoeschenMitRueckfrage'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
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
            setErrorMessage('Das Ende muss nach dem Beginn liegen.')
            return
        }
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
            className="max-w-xl space-y-4"
            aria-busy={isPending}
            onSubmit={(submitEvent) => {
                submitEvent.preventDefault()
                save()
            }}
        >
            {errorMessage && (
                <Alert variant="destructive">
                    <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
            )}
            <Feld label="Titel">
                <Input value={values.name} onChange={change('name')} placeholder="z. B. Christi Himmelfahrt" />
            </Feld>
            <Feld label="Art">
                <Input value={values.type} onChange={change('type')} list="veranstaltungsarten" required />
                <datalist id="veranstaltungsarten">
                    {eventTypeSuggestions.map((suggestion) => (
                        <option key={suggestion} value={suggestion} />
                    ))}
                </datalist>
            </Feld>
            <div className="grid gap-4 sm:grid-cols-2">
                <Feld label="Beginn">
                    <Input type="datetime-local" value={values.startTime} onChange={change('startTime')} required />
                </Feld>
                <Feld label="Ende">
                    <Input type="datetime-local" value={values.endTime} onChange={change('endTime')} required />
                </Feld>
            </div>
            <Feld label="Ort">
                <Input value={values.location} onChange={change('location')} />
            </Feld>
            <Feld label="Beschreibung">
                <Textarea value={values.description} onChange={change('description')} />
            </Feld>
            <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" disabled={isPending}>
                    Veranstaltung speichern
                </Button>
                <Button type="button" variant="ghost" onClick={() => router.push('/veranstaltungen')}>
                    Abbrechen
                </Button>
                {event && <LoeschenMitRueckfrage subject={eventSubject(event)} onConfirm={() => remove(event.id)} />}
            </div>
        </form>
    )
}
