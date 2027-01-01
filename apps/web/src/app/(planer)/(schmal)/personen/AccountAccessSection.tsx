'use client'

import type { AccountAccessPasswordModel } from '@repo/api-client'
import { useRef, useState } from 'react'
import { ConfirmDialog } from '@repo/ui/components/ConfirmDialog'
import { Field } from '@repo/ui/components/Field'
import { Notice } from '@repo/ui/components/Notice'
import { Button } from '@repo/ui/components/ui/button'
import { Input } from '@repo/ui/components/ui/input'
import { createAccountAccessAction, replaceTemporaryPasswordAction } from './actions'
import { useAction } from './useAction'

export function AccountAccessSection({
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
    const section = useRef<HTMLDivElement>(null)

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
        <div ref={section} tabIndex={-1} role="group" aria-label="Anmeldung" className="space-y-3" aria-busy={isPending}>
            {errorMessage && (
                <Notice variant="fehler">{errorMessage}</Notice>
            )}
            {notice && (
                <Notice role="status">{notice}</Notice>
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
                        focusAfterConfirm={section}
                        onConfirm={() => requestCredentials(() => replaceTemporaryPasswordAction(personId))}
                    />
                </>
            )}
            {credentials && (
                <div className="space-y-4">
                    <Field label="Anmelde-Adresse">
                        <Input readOnly value={credentials.signInEmail} />
                    </Field>
                    <Field label="Vorläufiges Passwort">
                        <Input readOnly value={credentials.temporaryPassword} className="font-mono" />
                    </Field>
                    <Notice>Das Passwort ist nur jetzt sichtbar. Bei der ersten Anmeldung vergibt {name} ein eigenes.</Notice>
                    <Button variant="outline" onClick={() => copy(credentials)}>
                        Kopieren
                    </Button>
                </div>
            )}
        </div>
    )
}
