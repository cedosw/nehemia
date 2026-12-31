'use client'

import type { EventModel, EventTypeModel } from '@repo/api-client'
import { AlignLeft, X } from 'lucide-react'
import { useState, useTransition } from 'react'
import { Field } from '@repo/ui/components/Field'
import { Notice } from '@repo/ui/components/Notice'
import { Button } from '@repo/ui/components/ui/button'
import { Input } from '@repo/ui/components/ui/input'
import { Textarea } from '@repo/ui/components/ui/textarea'
import { createEventAction, updateEventAction } from './actions'
import { endOf, startOf, toFormValues, withNewStart, type FormState } from './formularwerte'
import { Veranstaltungsartauswahl } from './Veranstaltungsartauswahl'

export function Veranstaltungsformular({
    event,
    eventTypes,
    values,
    onChange,
    onSaved,
    onCancel,
}: {
    event?: EventModel
    eventTypes: EventTypeModel[]
    values: FormState
    onChange: (values: FormState) => void
    onSaved: () => void
    onCancel: () => void
}) {
    const [showsDescription, setShowsDescription] = useState(values.description !== '')
    const [errorMessage, setErrorMessage] = useState<string>()
    const [isPending, startTransition] = useTransition()
    const title = event ? 'Veranstaltung bearbeiten' : 'Neue Veranstaltung'

    const change = (field: keyof FormState) => (changeEvent: { target: { value: string } }) => onChange({ ...values, [field]: changeEvent.target.value })

    const save = () => {
        if (endOf(values) <= startOf(values)) {
            setErrorMessage('Das Ende muss nach dem Beginn liegen.')
            return
        }
        setErrorMessage(undefined)
        startTransition(async () => {
            const result = event ? await updateEventAction(event, toFormValues(values)) : await createEventAction(toFormValues(values))
            if (result.ok) {
                onSaved()
            } else {
                setErrorMessage(result.message)
            }
        })
    }

    return (
        <form
            aria-label={title}
            aria-busy={isPending}
            className="space-y-4"
            onSubmit={(submitEvent) => {
                submitEvent.preventDefault()
                save()
            }}
        >
            <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl">{title}</h2>
                <Button type="button" variant="ghost" size="icon" aria-label="Schließen" onClick={onCancel}>
                    <X aria-hidden="true" />
                </Button>
            </div>
            {errorMessage && <Notice variant="fehler">{errorMessage}</Notice>}
            <Field label="Titel">
                <Input autoFocus value={values.name} onChange={change('name')} placeholder="Titel hinzufügen" />
            </Field>
            <fieldset className="space-y-1">
                <legend className="text-sm font-medium">Beginn</legend>
                <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-2">
                    <Input type="date" aria-label="Beginn Datum" value={values.startDate} onChange={(changeEvent) => onChange(withNewStart(values, { startDate: changeEvent.target.value }))} required />
                    <Input type="time" aria-label="Beginn Uhrzeit" value={values.startTime} onChange={(changeEvent) => onChange(withNewStart(values, { startTime: changeEvent.target.value }))} required />
                </div>
            </fieldset>
            <fieldset className="space-y-1">
                <legend className="text-sm font-medium">Ende</legend>
                <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-2">
                    <Input type="date" aria-label="Ende Datum" value={values.endDate} onChange={change('endDate')} required />
                    <Input type="time" aria-label="Ende Uhrzeit" value={values.endTime} onChange={change('endTime')} required />
                </div>
            </fieldset>
            <div className="grid grid-cols-2 gap-2">
                <Veranstaltungsartauswahl eventTypes={eventTypes} currentTypeId={event?.type.id} value={values.typeId} onChange={(typeId) => onChange({ ...values, typeId })} />
                <Field label="Ort">
                    <Input value={values.location} onChange={change('location')} />
                </Field>
            </div>
            {showsDescription ? (
                <Field label="Beschreibung">
                    <Textarea value={values.description} onChange={change('description')} />
                </Field>
            ) : (
                <Button type="button" variant="link" className="px-0" onClick={() => setShowsDescription(true)}>
                    <AlignLeft aria-hidden="true" data-icon="inline-start" />
                    Beschreibung hinzufügen
                </Button>
            )}
            <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={isPending}>
                    Veranstaltung speichern
                </Button>
                <Button type="button" variant="ghost" onClick={onCancel}>
                    Abbrechen
                </Button>
            </div>
        </form>
    )
}
