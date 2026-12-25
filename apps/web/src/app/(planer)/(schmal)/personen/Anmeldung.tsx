'use client'

import type { AccountAccessPasswordModel } from '@repo/api-client'
import { useState } from 'react'
import { Rueckfrage } from '@/components/Rueckfrage'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { createAccountAccessAction, replaceTemporaryPasswordAction } from './actions'
import { useAction } from './useAction'

export function Anmeldung({
    personId,
    name,
    credentials,
    onCredentials,
    offersSetup,
    offersNewPassword,
    hasUnsavedPermissions,
}: {
    personId: string
    name: string
    credentials: AccountAccessPasswordModel | undefined
    onCredentials: (credentials: AccountAccessPasswordModel | undefined) => void
    offersSetup: boolean
    offersNewPassword: boolean
    hasUnsavedPermissions: boolean
}) {
    const [notice, setNotice] = useState<string>()
    const [asksForNewPassword, setAsksForNewPassword] = useState(false)
    const { errorMessage, setErrorMessage, isPending, run } = useAction()

    const show = (request: () => ReturnType<typeof createAccountAccessAction>) => {
        setNotice(undefined)
        run(request, onCredentials)
    }

    const copy = async ({ signInEmail, temporaryPassword }: AccountAccessPasswordModel) => {
        try {
            await navigator.clipboard.writeText(`Anmelde-Adresse: ${signInEmail}\nVorläufiges Passwort: ${temporaryPassword}`)
            setErrorMessage(undefined)
            setNotice('Zugangsdaten kopiert.')
        } catch {
            setNotice(undefined)
            setErrorMessage('Die Zugangsdaten ließen sich nicht kopieren. Bitte von Hand markieren.')
        }
    }

    return (
        <div className="space-y-3" aria-busy={isPending}>
            {errorMessage && (
                <Alert variant="destructive">
                    <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
            )}
            {notice && (
                <Alert>
                    <AlertDescription>{notice}</AlertDescription>
                </Alert>
            )}
            {offersSetup && (
                <>
                    <Button variant="outline" onClick={() => show(() => createAccountAccessAction(personId))} disabled={isPending || hasUnsavedPermissions}>
                        Anmeldung einrichten
                    </Button>
                    {hasUnsavedPermissions && <p className="text-sm text-muted-foreground">Speichere zuerst die Berechtigungen.</p>}
                </>
            )}
            {offersNewPassword && (
                <>
                    <Button variant="outline" onClick={() => setAsksForNewPassword(true)} disabled={isPending}>
                        Neues vorläufiges Passwort
                    </Button>
                    <Rueckfrage
                        open={asksForNewPassword}
                        onOpenChange={setAsksForNewPassword}
                        title={`Neues vorläufiges Passwort für ${name}?`}
                        description="Das alte Passwort wird ungültig und die Person wird abgemeldet."
                        confirmLabel="Neues Passwort erzeugen"
                        onConfirm={() => {
                            setAsksForNewPassword(false)
                            show(() => replaceTemporaryPasswordAction(personId))
                        }}
                    />
                </>
            )}
            {credentials && (
                <div className="space-y-2 rounded-lg border p-4">
                    <label className="block space-y-1 text-sm">
                        Anmelde-Adresse
                        <Input readOnly value={credentials.signInEmail} />
                    </label>
                    <label className="block space-y-1 text-sm">
                        Vorläufiges Passwort
                        <Input readOnly value={credentials.temporaryPassword} className="font-mono" />
                    </label>
                    <p className="text-sm text-muted-foreground">Das Passwort ist nur jetzt sichtbar. Bei der ersten Anmeldung vergibt {name} ein eigenes.</p>
                    <Button variant="outline" onClick={() => copy(credentials)}>
                        Kopieren
                    </Button>
                </div>
            )}
        </div>
    )
}
