'use client'

import type { PersonModel } from '@repo/api-client'
import { useState } from 'react'
import { Chip } from '@repo/ui/components/Chip'
import { Field } from '@repo/ui/components/Field'
import { Notice } from '@repo/ui/components/Notice'
import { Button } from '@repo/ui/components/ui/button'
import { Input } from '@repo/ui/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/components/ui/card'
import { formatDateWithWeekday } from '@/lib/formatDate'
import { pausePersonAction, resumePersonAction } from './actions'
import { useAction } from './useAction'

export function Pausenabschnitt({ person: initialPerson }: { person: PersonModel }) {
    const [person, setPerson] = useState(initialPerson)
    const [until, setUntil] = useState('')
    const { errorMessage, isPending, run } = useAction()

    return (
        <Card role="region" aria-labelledby="pause-titel" aria-busy={isPending}>
            <CardHeader>
                <CardTitle id="pause-titel">Mitarbeit</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {errorMessage && (
                    <Notice variant="fehler">{errorMessage}</Notice>
                )}
                {person.pause ? (
                    <div className="flex flex-wrap items-center gap-3">
                        <Chip variant="warnung">{person.pause.until ? `Pausiert bis ${formatDateWithWeekday(`${person.pause.until}T00:00`)}` : 'Pausiert'}</Chip>
                        <Button variant="outline" onClick={() => run(() => resumePersonAction(person.id), setPerson)}>
                            Pause beenden
                        </Button>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <Field label="Pausiert bis (optional)">
                            <Input type="date" value={until} onChange={(event) => setUntil(event.target.value)} />
                        </Field>
                        <Button variant="outline" onClick={() => run(() => pausePersonAction(person.id, until), setPerson)}>
                            Pausieren
                        </Button>
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
