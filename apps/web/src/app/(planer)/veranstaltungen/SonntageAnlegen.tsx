'use client'

import type { EventTypeModel } from '@repo/api-client'
import { CalendarDays } from 'lucide-react'
import { useState, useTransition } from 'react'
import { Notice } from '@repo/ui/components/Notice'
import { Button } from '@repo/ui/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@repo/ui/components/ui/dialog'
import { Input } from '@repo/ui/components/ui/input'
import { createSundaysAction } from './actions'
import { Veranstaltungsartauswahl, defaultTypeId } from './Veranstaltungsartauswahl'
import { type SeriesFormValues } from './eventInput'
import { DEFAULT_DURATION_MINUTES, DEFAULT_START_TIME } from './formularwerte'
import { Field } from '@repo/ui/components/Field'

const defaultValues: Omit<SeriesFormValues, 'typeId'> = {
    from: '',
    to: '',
    startTime: DEFAULT_START_TIME,
    durationMinutes: DEFAULT_DURATION_MINUTES,
    name: '',
    location: '',
}

export function SonntageAnlegen({ eventTypes, onCreated, className }: { eventTypes: EventTypeModel[]; onCreated: (message: string) => void; className?: string }) {
    const [isOpen, setIsOpen] = useState(false)
    const [values, setValues] = useState<SeriesFormValues>(() => ({ ...defaultValues, typeId: defaultTypeId(eventTypes) }))
    const [errorMessage, setErrorMessage] = useState<string>()
    const [isPending, startTransition] = useTransition()

    const change = (field: keyof SeriesFormValues) => (event: { target: { value: string } }) => setValues((current) => ({ ...current, [field]: event.target.value }))

    return (
        <Dialog
            open={isOpen}
            onOpenChange={(open) => {
                setIsOpen(open)
                setErrorMessage(undefined)
            }}
        >
            <DialogTrigger render={<Button variant="outline" className={className} />}>
                <CalendarDays aria-hidden="true" data-icon="inline-start" />
                Sonntage anlegen
            </DialogTrigger>
            <DialogContent showCloseButton={false}>
                <DialogHeader>
                    <DialogTitle>Sonntage anlegen</DialogTitle>
                </DialogHeader>
                <form
                    className="space-y-4"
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
                            onCreated(`${created.length} angelegt, ${skipped.length} übersprungen`)
                            setIsOpen(false)
                        })
                    }}
                >
                    {errorMessage && (
                        <Notice variant="fehler">{errorMessage}</Notice>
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
                            <Input
                                type="number"
                                min={1}
                                value={values.durationMinutes}
                                onChange={(event) => setValues((current) => ({ ...current, durationMinutes: Number(event.target.value) }))}
                                required
                            />
                        </Field>
                    </div>
                    <Veranstaltungsartauswahl eventTypes={eventTypes} value={values.typeId} onChange={(typeId) => setValues((current) => ({ ...current, typeId }))} />
                    <Field label="Titel">
                        <Input value={values.name} onChange={change('name')} />
                    </Field>
                    <Field label="Ort">
                        <Input value={values.location} onChange={change('location')} />
                    </Field>
                    <DialogFooter>
                        <DialogClose render={<Button type="button" variant="ghost" />}>Abbrechen</DialogClose>
                        <Button type="submit" disabled={isPending}>
                            Sonntage anlegen
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
