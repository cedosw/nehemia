'use client'

import type { EventModel } from '@repo/api-client'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { createEventAction, deleteEventAction, updateEventAction } from './actions'
import { defaultEventType, eventTypeSuggestions, toInputValue, type EventFormValues } from './eventInput'
import { LoeschenMitRueckfrage } from './LoeschenMitRueckfrage'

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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <label className="block space-y-1 text-sm font-medium">
            <span>{label}</span>
            {children}
        </label>
    )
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
                <Field label="Ende">
                    <Input type="datetime-local" value={values.endTime} onChange={change('endTime')} required />
                </Field>
            </div>
            <Field label="Ort">
                <Input value={values.location} onChange={change('location')} />
            </Field>
            <Field label="Beschreibung">
                <Textarea value={values.description} onChange={change('description')} />
            </Field>
            <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" disabled={isPending}>
                    Veranstaltung speichern
                </Button>
                <Button type="button" variant="ghost" onClick={() => router.push('/veranstaltungen')}>
                    Abbrechen
                </Button>
                {event && <LoeschenMitRueckfrage subject="Veranstaltung" onConfirm={() => remove(event.id)} />}
            </div>
        </form>
    )
}
