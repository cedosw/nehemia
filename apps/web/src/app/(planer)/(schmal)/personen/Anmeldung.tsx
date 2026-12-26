'use client'

import type { AccountAccessPasswordModel } from '@repo/api-client'
import { useState } from 'react'
import { ConfirmDialog } from '@repo/ui/components/ConfirmDialog'
import { Alert, AlertDescription } from '@repo/ui/components/ui/alert'
import { Button } from '@repo/ui/components/ui/button'
import { Input } from '@repo/ui/components/ui/input'
import { createAccountAccessAction, replaceTemporaryPasswordAction } from './actions'
import { useAction } from './useAction'

export function Anmeldung({
    personId,
    name,
    credentials,
    onCredentials,
    onAccountMissing,
    offersSetup,
    offersNewPassword,
    hasUnsavedPermissions,
}: {
    personId: string
    name: string
    credentials: AccountAccessPasswordModel | undefined
    onCredentials: (credentials: AccountAccessPasswordModel | undefined) => void
    onAccountMissing: () => void
    offersSetup: boolean
    offersNewPassword: boolean
    hasUnsavedPermissions: boolean
}) {
    const [notice, setNotice] = useState<string>()
    const [asksForNewPassword, setAsksForNewPassword] = useState(false)
    const { errorMessage, setErrorMessage, isPending, run } = useAction()

    // Ein schon angezeigtes Passwort kann durch den neuen Aufruf ungültig werden, auch wenn dieser scheitert.
    const requestCredentials = (request: () => ReturnType<typeof createAccountAccessAction>) => {
        setNotice(undefined)
        onCredentials(undefined)
        run(request, onCredentials, (code) => {
            if (code === 'KONTOZUGANG_FEHLT') {
                onAccountMissing()
            }
        })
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
                    <Button variant="outline" onClick={() => requestCredentials(() => createAccountAccessAction(personId))} disabled={isPending || hasUnsavedPermissions}>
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
                    <ConfirmDialog
                        open={asksForNewPassword}
                        onOpenChange={setAsksForNewPassword}
                        title={`Neues vorläufiges Passwort für ${name}?`}
                        description="Das alte Passwort wird ungültig und die Person wird abgemeldet."
                        confirmLabel="Neues Passwort erzeugen"
                        onConfirm={() => {
                            setAsksForNewPassword(false)
                            requestCredentials(() => replaceTemporaryPasswordAction(personId))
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
