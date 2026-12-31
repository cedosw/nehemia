'use client'

import type { EventTypeModel, EventTypeRequest } from '@repo/api-client'
import { useState, useTransition } from 'react'
import { ChoicePill } from '@repo/ui/components/ChoicePill'
import { ColorChoice } from '@repo/ui/components/ColorChoice'
import { EventColorPreview } from '@repo/ui/components/EventColorPreview'
import { Field } from '@repo/ui/components/Field'
import { Notice } from '@repo/ui/components/Notice'
import { Button } from '@repo/ui/components/ui/button'
import { DialogClose } from '@repo/ui/components/ui/dialog'
import { Input } from '@repo/ui/components/ui/input'
import { eventTypeColorLabels, maxEventTypeNameLength } from '@/lib/eventTypeColors'
import { createEventTypeAction, updateEventTypeAction } from './actions'

const colorOptions = Object.entries(eventTypeColorLabels).map(([value, label]) => ({ value: value as EventTypeModel['color'], label }))

function previewEvents(name: string, color: EventTypeModel['color']) {
    return {
        event: { id: 'preview', title: name, color, start: '2026-01-04T10:00', end: '2026-01-04T11:30', location: 'Gemeindesaal' },
        multiDayEvent: { id: 'preview-multi-day', title: name, color, start: '2026-01-03T10:00', end: '2026-01-04T14:00' },
    }
}

export function Veranstaltungsartformular({ eventType, onSaved }: { eventType?: EventTypeModel; onSaved: (saved: EventTypeModel) => void }) {
    const [values, setValues] = useState<EventTypeRequest>({
        name: eventType?.name ?? '',
        color: eventType?.color ?? 'SALBEI',
        isDefault: eventType?.isDefault ?? false,
        isArchived: eventType?.isArchived ?? false,
    })
    const [errorMessage, setErrorMessage] = useState<string>()
    const [isPending, startTransition] = useTransition()
    const isCurrentDefault = eventType?.isDefault ?? false

    return (
        <form
            className="space-y-4"
            aria-busy={isPending}
            onSubmit={(event) => {
                event.preventDefault()
                startTransition(async () => {
                    const request = { ...values, name: values.name.trim() }
                    const result = eventType ? await updateEventTypeAction(eventType.id, request) : await createEventTypeAction(request)
                    if (result.ok) {
                        onSaved(result.data)
                    } else {
                        setErrorMessage(result.message)
                    }
                })
            }}
        >
            {errorMessage && <Notice variant="fehler">{errorMessage}</Notice>}
            <Field label="Name">
                <Input value={values.name} onChange={(event) => setValues((current) => ({ ...current, name: event.target.value }))} maxLength={maxEventTypeNameLength} required />
            </Field>
            <ColorChoice legend="Farbe" name="color" options={colorOptions} value={values.color} onChange={(color) => setValues((current) => ({ ...current, color }))} />
            <div className="space-y-1">
                <p className="text-sm font-medium">Vorschau</p>
                <EventColorPreview {...previewEvents(values.name.trim() || 'Veranstaltungsart', values.color)} />
            </div>
            <div className="space-y-1">
                <ChoicePill type="checkbox" checked={values.isDefault} disabled={isCurrentDefault} onChange={(event) => setValues((current) => ({ ...current, isDefault: event.target.checked }))}>
                    Standard für neue Veranstaltungen
                </ChoicePill>
                {isCurrentDefault && <p className="text-sm text-muted-foreground">Den Standard wechselst du, indem du eine andere Art zum Standard machst.</p>}
            </div>
            <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={isPending}>
                    Veranstaltungsart speichern
                </Button>
                <DialogClose render={<Button type="button" variant="ghost" />}>Abbrechen</DialogClose>
            </div>
        </form>
    )
}
