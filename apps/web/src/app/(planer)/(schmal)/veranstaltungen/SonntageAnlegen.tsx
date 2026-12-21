'use client'

import type { EventModel } from '@repo/api-client'
import { useState, useTransition } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { createSundaysAction } from './actions'
import { defaultEventType, eventTypeSuggestions, type SeriesFormValues } from './eventInput'
import { Feld } from '@/components/Feld'

const defaultValues: SeriesFormValues = {
    from: '',
    to: '',
    startTime: '10:00',
    durationMinutes: 90,
    type: defaultEventType,
    name: '',
    location: '',
}

export function SonntageAnlegen({ onCreated }: { onCreated: (created: EventModel[]) => void }) {
    const [isOpen, setIsOpen] = useState(false)
    const [values, setValues] = useState(defaultValues)
    const [errorMessage, setErrorMessage] = useState<string>()
    const [resultMessage, setResultMessage] = useState<string>()
    const [isPending, startTransition] = useTransition()

    const change = (field: keyof SeriesFormValues) => (event: { target: { value: string } }) => setValues((current) => ({ ...current, [field]: event.target.value }))

    return (
        <div className="space-y-2">
            {resultMessage && (
                <Alert role="status">
                    <AlertDescription>{resultMessage}</AlertDescription>
                </Alert>
            )}
            <Dialog
                open={isOpen}
                onOpenChange={(open) => {
                    setIsOpen(open)
                    setErrorMessage(undefined)
                }}
            >
                <DialogTrigger render={<Button variant="outline" />}>Sonntage anlegen</DialogTrigger>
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
                                setResultMessage(`${created.length} angelegt, ${skipped.length} übersprungen`)
                                onCreated(created)
                                setIsOpen(false)
                            })
                        }}
                    >
                        {errorMessage && (
                            <Alert variant="destructive">
                                <AlertDescription>{errorMessage}</AlertDescription>
                            </Alert>
                        )}
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Feld label="Von">
                                <Input type="date" value={values.from} onChange={change('from')} required />
                            </Feld>
                            <Feld label="Bis">
                                <Input type="date" value={values.to} onChange={change('to')} required />
                            </Feld>
                            <Feld label="Uhrzeit">
                                <Input type="time" value={values.startTime} onChange={change('startTime')} required />
                            </Feld>
                            <Feld label="Dauer in Minuten">
                                <Input
                                    type="number"
                                    min={1}
                                    value={values.durationMinutes}
                                    onChange={(event) => setValues((current) => ({ ...current, durationMinutes: Number(event.target.value) }))}
                                    required
                                />
                            </Feld>
                        </div>
                        <Feld label="Art">
                            <Input value={values.type} onChange={change('type')} list="serienarten" required />
                            <datalist id="serienarten">
                                {eventTypeSuggestions.map((suggestion) => (
                                    <option key={suggestion} value={suggestion} />
                                ))}
                            </datalist>
                        </Feld>
                        <Feld label="Titel">
                            <Input value={values.name} onChange={change('name')} />
                        </Feld>
                        <Feld label="Ort">
                            <Input value={values.location} onChange={change('location')} />
                        </Feld>
                        <DialogFooter>
                            <DialogClose render={<Button type="button" variant="ghost" />}>Abbrechen</DialogClose>
                            <Button type="submit" disabled={isPending}>
                                Sonntage anlegen
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    )
}
