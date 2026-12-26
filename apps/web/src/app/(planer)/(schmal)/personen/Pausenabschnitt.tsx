'use client'

import type { PersonModel } from '@repo/api-client'
import { useState } from 'react'
import { Field } from '@repo/ui/components/Field'
import { Notice } from '@repo/ui/components/Notice'
import { Button } from '@repo/ui/components/ui/button'
import { Input } from '@repo/ui/components/ui/input'
import { pausePersonAction, resumePersonAction } from './actions'
import { formatGermanDate } from './formatGermanDate'
import { useAction } from './useAction'

export function Pausenabschnitt({ person: initialPerson }: { person: PersonModel }) {
    const [person, setPerson] = useState(initialPerson)
    const [until, setUntil] = useState('')
    const { errorMessage, isPending, run } = useAction()

    return (
        <section className="max-w-xl space-y-3" aria-labelledby="pause-titel" aria-busy={isPending}>
            <h2 id="pause-titel" className="text-xl">
                Mitarbeit
            </h2>
            {errorMessage && (
                <Notice variant="fehler">{errorMessage}</Notice>
            )}
            {person.pause ? (
                <div className="flex flex-wrap items-center gap-3">
                    <p>{person.pause.until ? `Pausiert bis ${formatGermanDate(person.pause.until)}` : 'Pausiert'}</p>
                    <Button variant="outline" onClick={() => run(() => resumePersonAction(person.id), setPerson)}>
                        Pause beenden
                    </Button>
                </div>
            ) : (
                <div className="flex flex-wrap items-end gap-3">
                    <div className="w-full sm:w-auto">
                        <Field label="Pausiert bis (optional)">
                            <Input type="date" value={until} onChange={(event) => setUntil(event.target.value)} />
                        </Field>
                    </div>
                    <Button variant="outline" onClick={() => run(() => pausePersonAction(person.id, until), setPerson)}>
                        Pausieren
                    </Button>
                </div>
            )}
        </section>
    )
}
