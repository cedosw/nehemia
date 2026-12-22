'use client'

import type { PersonModel, UserModel } from '@repo/api-client'
import { useState } from 'react'
import { Rueckfrage } from '@/components/Rueckfrage'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { changeUserStatusAction } from './actions'
import { fullName } from './personInput'
import { useAction } from './useAction'

const statusLabels: Record<UserModel['status'], string> = { INVITED: 'Eingeladen', ACTIVE: 'Aktiv', LOCKED: 'Gesperrt', ARCHIVED: 'Archiviert' }

function ministryNamesOf(person: PersonModel) {
    return [...new Set(person.roles.map((role) => role.ministry.name))].join(', ')
}

export function Zugangsabschnitt({ person, initialUser }: { person: PersonModel; initialUser: UserModel }) {
    const [user, setUser] = useState(initialUser)
    const { errorMessage, isPending, run } = useAction()
    const changeStatus = (status: UserModel['status']) => run(() => changeUserStatusAction(user, status), setUser)

    const archiveDescription = (
        <>
            Alle Zugänge werden widerrufen.
            {person.roles.length > 0 && (
                <>
                    {' '}
                    {fullName(person)} hat noch Rollen in {ministryNamesOf(person)}. Mitarbeit beenden?{' '}
                    <a href="#rollen" className="text-primary underline">
                        Zu den Rollen
                    </a>
                </>
            )}
        </>
    )

    return (
        <section className="max-w-xl space-y-3" aria-labelledby="zugang-titel" aria-busy={isPending}>
            <h2 id="zugang-titel" className="font-heading text-xl">
                Zugang
            </h2>
            {errorMessage && (
                <Alert variant="destructive">
                    <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
            )}
            <p>Status: {statusLabels[user.status]}</p>
            <div className="flex flex-wrap items-center gap-2">
                {user.status === 'LOCKED' && (
                    <Button variant="outline" onClick={() => changeStatus('ACTIVE')}>
                        Entsperren
                    </Button>
                )}
                {(user.status === 'ACTIVE' || user.status === 'INVITED') && (
                    <Button variant="outline" onClick={() => changeStatus('LOCKED')}>
                        Sperren
                    </Button>
                )}
                {user.status === 'ARCHIVED' ? (
                    <Button variant="outline" onClick={() => changeStatus('ACTIVE')}>
                        Zurückholen
                    </Button>
                ) : (
                    <Rueckfrage
                        triggerLabel="Archivieren"
                        title={`${fullName(person)} archivieren?`}
                        description={archiveDescription}
                        confirmLabel="Archivieren"
                        destructive
                        onConfirm={() => changeStatus('ARCHIVED')}
                    />
                )}
            </div>
        </section>
    )
}
