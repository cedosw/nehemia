'use client'

import type { EventModel } from '@repo/api-client'
import { useState, useTransition } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { createSundaysAction } from './actions'
import { defaultEventType, eventTypeSuggestions, type SeriesFormValues } from './eventInput'

const defaultValues: SeriesFormValues = {
    from: '',
    to: '',
    startTime: '10:00',
    durationMinutes: 90,
    type: defaultEventType,
    name: '',
    location: '',
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <label className="block space-y-1 text-sm font-medium">
            <span>{label}</span>
            {children}
        </label>
    )
}

export function SonntageAnlegen({ onCreated }: { onCreated: (created: EventModel[]) => void }) {
    const [isOpen, setIsOpen] = useState(false)
    const [values, setValues] = useState(defaultValues)
    const [errorMessage, setErrorMessage] = useState<string>()
    const [resultMessage, setResultMessage] = useState<string>()
    const [isPending, startTransition] = useTransition()

    const change = (field: keyof SeriesFormValues) => (event: { target: { value: string } }) => setValues((current) => ({ ...current, [field]: event.target.value }))

    if (!isOpen) {
        return (
            <div className="space-y-2">
                {resultMessage && (
                    <Alert role="status">
                        <AlertDescription>{resultMessage}</AlertDescription>
                    </Alert>
                )}
                <Button variant="outline" onClick={() => setIsOpen(true)}>
                    Sonntage anlegen
                </Button>
            </div>
        )
    }

    return (
        <form
            className="max-w-xl space-y-4 rounded-lg border border-border bg-card p-4"
            aria-label="Sonntage anlegen"
            aria-busy={isPending}
            onSubmit={(event) => {
                event.preventDefault()
                startTransition(async () => {
                    const result = await createSundaysAction(values)
                    if (!result.ok) {
                        setErrorMessage(result.message)
                        return
                    }
                    const { created, skipped } = result.data
                    setErrorMessage(undefined)
                    setResultMessage(`${created.length} angelegt, ${skipped.length} übersprungen`)
                    onCreated(created)
                    setIsOpen(false)
                })
            }}
        >
            <h2 className="text-lg font-semibold">Sonntage anlegen</h2>
            {errorMessage && (
                <Alert variant="destructive">
                    <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Von">
                    <Input type="date" value={values.from} onChange={change('from')} required />
                </Field>
                <Field label="Bis">
                    <Input type="date" value={values.to} onChange={change('to')} required />
                </Field>
                <Field label="Uhrzeit">
                    <Input type="time" value={values.startTime} onChange={change('startTime')} required />
                </Field>
                <Field label="Dauer in Minuten">
                    <Input type="number" min={1} value={values.durationMinutes} onChange={(event) => setValues((current) => ({ ...current, durationMinutes: Number(event.target.value) }))} required />
                </Field>
            </div>
            <Field label="Art">
                <Input value={values.type} onChange={change('type')} list="serienarten" required />
                <datalist id="serienarten">
                    {eventTypeSuggestions.map((suggestion) => (
                        <option key={suggestion} value={suggestion} />
                    ))}
                </datalist>
            </Field>
            <Field label="Titel">
                <Input value={values.name} onChange={change('name')} />
            </Field>
            <Field label="Ort">
                <Input value={values.location} onChange={change('location')} />
            </Field>
            <div className="flex gap-2">
                <Button type="submit" disabled={isPending}>
                    Sonntage anlegen
                </Button>
                <Button type="button" variant="ghost" onClick={() => setIsOpen(false)}>
                    Abbrechen
                </Button>
            </div>
        </form>
    )
}
