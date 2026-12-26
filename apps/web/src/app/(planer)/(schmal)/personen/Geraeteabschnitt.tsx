'use client'

import type { BoundDeviceModel } from '@repo/api-client'
import { useRef, useState } from 'react'
import { ConfirmDialog } from '@repo/ui/components/ConfirmDialog'
import { EmptyState } from '@repo/ui/components/EmptyState'
import { Notice } from '@repo/ui/components/Notice'
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/components/ui/card'
import { berlinLocalDateTime } from '@/lib/berlinLocalDateTime'
import { formatDateWithWeekday, formatTime } from '@/lib/formatDate'
import { revokePersonDeviceAction } from './actions'
import { useAction } from './useAction'

function formatInstant(instant: string) {
    const localDateTime = berlinLocalDateTime(instant)
    return `${formatDateWithWeekday(localDateTime)}, ${formatTime(localDateTime)}`
}

export function Geraeteabschnitt({ personId, initialDevices }: { personId: string; initialDevices: BoundDeviceModel[] }) {
    const [devices, setDevices] = useState(initialDevices)
    const { errorMessage, isPending, run } = useAction()
    const section = useRef<HTMLDivElement>(null)

    const revoke = (device: BoundDeviceModel) =>
        run(
            () => revokePersonDeviceAction(personId, device.id),
            () => setDevices((current) => current.filter((candidate) => candidate.id !== device.id))
        )

    return (
        <Card ref={section} tabIndex={-1} role="region" aria-labelledby="geraete-titel" aria-busy={isPending}>
            <CardHeader>
                <CardTitle id="geraete-titel">Geräte</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {errorMessage && (
                    <Notice variant="fehler">{errorMessage}</Notice>
                )}
                {devices.length === 0 ? (
                    <EmptyState>Noch keine App verbunden.</EmptyState>
                ) : (
                    <ul className="divide-y divide-border" aria-label="Geräte">
                        {devices.map((device) => (
                            <li key={device.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
                                <div className="min-w-44 flex-1 space-y-0.5">
                                    <p className="font-medium">{device.name}</p>
                                    <p className="text-sm text-muted-foreground">Angelegt: {formatInstant(device.createdAt)}</p>
                                    <p className="text-sm text-muted-foreground">Zuletzt gesehen: {formatInstant(device.lastSeenAt)}</p>
                                    <p className="text-sm text-muted-foreground">Push erlaubt: {device.isPushAllowed ? 'ja' : 'nein'}</p>
                                </div>
                                <ConfirmDialog
                                    triggerLabel="Widerrufen"
                                    title="Gerät widerrufen?"
                                    description={`„${device.name}“ ist danach abgemeldet und muss den Link erneut öffnen.`}
                                    confirmLabel="Widerrufen"
                                    destructive
                                    onConfirm={() => revoke(device)}
                                    focusAfterConfirm={section}
                                />
                            </li>
                        ))}
                    </ul>
                )}
            </CardContent>
        </Card>
    )
}
