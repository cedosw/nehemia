'use client'

import type { PersonalLinkModel } from '@repo/api-client'
import { QRCodeSVG } from 'qrcode.react'
import { useRef, useState } from 'react'
import { ConfirmDialog } from '@repo/ui/components/ConfirmDialog'
import { Notice } from '@repo/ui/components/Notice'
import { Button } from '@repo/ui/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/components/ui/card'
import { Checkbox } from '@repo/ui/components/ui/checkbox'
import { Input } from '@repo/ui/components/ui/input'
import { createPersonalLinkAction, revokePersonalLinkAction, sendPersonalLinkAction } from './actions'
import { useAction } from './useAction'

export function Linkabschnitt({ personId, hasEmailAddress, initialLink }: { personId: string; hasEmailAddress: boolean; initialLink: PersonalLinkModel | undefined }) {
    const [link, setLink] = useState(initialLink)
    const [showsQrCode, setShowsQrCode] = useState(false)
    const [notice, setNotice] = useState<string>()
    const { errorMessage, setErrorMessage, isPending, run } = useAction()

    const [signsOutDevices, setSignsOutDevices] = useState(false)
    const section = useRef<HTMLDivElement>(null)

    const createLink = (signOutDevices: boolean) =>
        run(
            () => createPersonalLinkAction(personId, signOutDevices),
            (created) => {
                setLink(created)
                setNotice(undefined)
            }
        )

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(link?.url ?? '')
            setErrorMessage(undefined)
            setNotice('Link kopiert.')
        } catch {
            setNotice(undefined)
            setErrorMessage('Der Link ließ sich nicht kopieren. Bitte von Hand markieren.')
        }
    }

    return (
        <Card ref={section} tabIndex={-1} role="region" aria-labelledby="link-titel" aria-busy={isPending}>
            <CardHeader>
                <CardTitle id="link-titel">Persönlicher Link</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {errorMessage && (
                    <Notice variant="fehler">{errorMessage}</Notice>
                )}
                {notice && (
                    <Notice role="status">{notice}</Notice>
                )}
                {link === undefined ? (
                    <Button variant="outline" onClick={() => createLink(false)}>Link erzeugen</Button>
                ) : (
                    <div className="space-y-3">
                        <Input aria-label="Persönlicher Link" readOnly value={link.url} />
                        <div className="flex flex-wrap items-center gap-2">
                            <Button variant="outline" onClick={copy}>
                                Kopieren
                            </Button>
                            <Button variant="outline" aria-expanded={showsQrCode} onClick={() => setShowsQrCode((current) => !current)}>
                                QR-Code
                            </Button>
                            <Button
                                variant="outline"
                                disabled={!hasEmailAddress}
                                title={hasEmailAddress ? undefined : 'Die Person hat keine E-Mail-Adresse.'}
                                onClick={() =>
                                    run(
                                        () => sendPersonalLinkAction(personId),
                                        () => setNotice('Link per E-Mail geschickt.')
                                    )
                                }
                            >
                                Per E-Mail schicken
                            </Button>
                            <ConfirmDialog
                                triggerLabel="Neuer Link"
                                title="Neuen Link erzeugen?"
                                description={
                                    <span className="block space-y-3">
                                        <span className="block">Der alte Link wird ungültig.</span>
                                        <span className="flex items-center gap-2">
                                            <Checkbox id="alle-geraete-abmelden" checked={signsOutDevices} onCheckedChange={(isChecked) => setSignsOutDevices(isChecked === true)} />
                                            <label htmlFor="alle-geraete-abmelden">Auch alle Geräte abmelden</label>
                                        </span>
                                    </span>
                                }
                                confirmLabel="Neuer Link"
                                onOpenChange={() => setSignsOutDevices(false)}
                                onConfirm={() => createLink(signsOutDevices)}
                            />
                            <ConfirmDialog
                                triggerLabel="Widerrufen"
                                title="Link widerrufen?"
                                description="Der Link wird ungültig. Die Person kann damit nichts mehr aufrufen."
                                confirmLabel="Widerrufen"
                                destructive
                                focusAfterConfirm={section}
                                onConfirm={() =>
                                    run(
                                        () => revokePersonalLinkAction(personId),
                                        () => {
                                            setLink(undefined)
                                            setShowsQrCode(false)
                                            setNotice(undefined)
                                        }
                                    )
                                }
                            />
                        </div>
                        {showsQrCode && (
                            <div className="inline-block rounded-lg bg-background p-4 text-foreground dark:bg-foreground dark:text-background">
                                <QRCodeSVG value={link.url} size={320} className="h-auto max-w-full" fgColor="currentColor" bgColor="transparent" role="img" aria-label="QR-Code des persönlichen Links" />
                            </div>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
