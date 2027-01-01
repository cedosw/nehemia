'use client'

import type { CalendarSubscriptionModel } from '@repo/api-client'
import { ErrorState } from '@repo/ui/components/ErrorState'
import { Field } from '@repo/ui/components/Field'
import { Notice } from '@repo/ui/components/Notice'
import { Button } from '@repo/ui/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/components/ui/card'
import { Input } from '@repo/ui/components/ui/input'
import { Copy, RefreshCw } from 'lucide-react'
import { useRef, useState, useTransition } from 'react'
import type { ApiOutcome } from '@/api/callApi'
import { errorMessageFor } from '@/api/errorMessages'
import { createCalendarSubscriptionAction } from './actions'

type CalendarSubscriptionSectionProps = { outcome: ApiOutcome<CalendarSubscriptionModel> }

export function CalendarSubscriptionSection({ outcome }: CalendarSubscriptionSectionProps) {
    const hasLoadingFailed = !outcome.ok && outcome.failure.status !== 404
    const [url, setUrl] = useState(outcome.ok ? outcome.data.url : undefined)
    const [isAsking, setIsAsking] = useState(false)
    const [notice, setNotice] = useState<string>()
    const [errorMessage, setErrorMessage] = useState<string>()
    const [isPending, startTransition] = useTransition()
    const section = useRef<HTMLDivElement>(null)

    const createLink = (successNotice?: string) => {
        section.current?.focus()
        startTransition(async () => {
            const result = await createCalendarSubscriptionAction()
            setIsAsking(false)
            setNotice(result.ok ? successNotice : undefined)
            setErrorMessage(result.ok ? undefined : result.message)
            if (result.ok) {
                setUrl(result.data.url)
            }
        })
    }

    const copy = async (link: string) => {
        try {
            await navigator.clipboard.writeText(link)
            setErrorMessage(undefined)
            setNotice('Link kopiert')
        } catch {
            setNotice(undefined)
            setErrorMessage('Der Link ließ sich nicht kopieren. Bitte von Hand markieren.')
        }
    }

    const closeQuestion = () => {
        section.current?.focus()
        setIsAsking(false)
    }

    return (
        <Card ref={section} tabIndex={-1} role="region" aria-labelledby="calendar-subscription-title" aria-busy={isPending}>
            <CardHeader>
                <CardTitle id="calendar-subscription-title">Kalender abonnieren</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <p>Mit einem Link zeigt dein Kalenderprogramm, z. B. Google Kalender, alle Veranstaltungen aus Nehemia an. Ändern kannst du sie dort nicht, das geht nur hier.</p>
                {hasLoadingFailed ? (
                    <ErrorState>{errorMessageFor(outcome.failure.code)}</ErrorState>
                ) : (
                    <>
                        {errorMessage && <Notice variant="fehler">{errorMessage}</Notice>}
                        {notice && <Notice role="status">{notice}</Notice>}
                        {url === undefined ? (
                            <Button disabled={isPending} onClick={() => createLink()}>
                                Link erzeugen
                            </Button>
                        ) : (
                            <>
                                <div className="flex flex-wrap items-end gap-2">
                                    <div className="min-w-0 flex-[1_1_18rem]">
                                        <Field label="Dein Link">
                                            <Input readOnly value={url} onFocus={(event) => event.target.select()} />
                                        </Field>
                                    </div>
                                    <Button onClick={() => copy(url)}>
                                        <Copy aria-hidden="true" />
                                        Link kopieren
                                    </Button>
                                </div>
                                <Notice variant="warnung">Gib den Link nicht weiter: Wer ihn kennt, sieht alle Veranstaltungen.</Notice>
                                <details className="border-t border-border pt-2">
                                    <summary className="min-h-11 cursor-pointer content-center font-semibold">So abonnierst du den Kalender in Google Kalender</summary>
                                    <ol className="list-decimal space-y-1 pl-6">
                                        <li>Kopiere deinen Link.</li>
                                        <li>Öffne Google Kalender im Browser am Computer.</li>
                                        <li>Klicke links neben „Weitere Kalender“ auf das Plus und wähle „Per URL“.</li>
                                        <li>Füge den Link ein und klicke auf „Kalender hinzufügen“.</li>
                                    </ol>
                                    <p className="mt-2 text-sm text-muted-foreground">
                                        Google ruft abonnierte Kalender nur alle paar Stunden ab. Neue oder geänderte Veranstaltungen erscheinen dort deshalb mit Verzögerung.
                                    </p>
                                </details>
                                <div className="border-t border-border pt-4">
                                    {isAsking ? (
                                        <div role="group" aria-labelledby="new-link-question" aria-describedby="new-link-consequence" className="space-y-3">
                                            <p id="new-link-question" className="font-semibold">
                                                Neuen Link erzeugen?
                                            </p>
                                            <p id="new-link-consequence">
                                                Der bisherige Link funktioniert danach nicht mehr. Kalender, die ihn abonniert haben, bekommen nichts Neues, bis du dort den neuen Link einträgst.
                                            </p>
                                            <div className="flex flex-wrap gap-2">
                                                <Button variant="destructive" disabled={isPending} onClick={() => createLink('Neuer Link erzeugt. Der bisherige funktioniert nicht mehr.')}>
                                                    Neuen Link erzeugen
                                                </Button>
                                                <Button variant="ghost" autoFocus disabled={isPending} onClick={closeQuestion}>
                                                    Abbrechen
                                                </Button>
                                            </div>
                                        </div>
                                    ) : (
                                        <Button
                                            variant="outline"
                                            onClick={() => {
                                                setNotice(undefined)
                                                setIsAsking(true)
                                            }}
                                        >
                                            <RefreshCw aria-hidden="true" />
                                            Neuen Link erzeugen
                                        </Button>
                                    )}
                                </div>
                            </>
                        )}
                    </>
                )}
            </CardContent>
        </Card>
    )
}
