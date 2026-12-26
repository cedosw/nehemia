'use client'

import type { BoundDeviceModel } from '@repo/api-client'
import { useState } from 'react'
import { ConfirmDialog } from '@repo/ui/components/ConfirmDialog'
import { Alert, AlertDescription } from '@repo/ui/components/ui/alert'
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

    const revoke = (device: BoundDeviceModel) =>
        run(
            () => revokePersonDeviceAction(personId, device.id),
            () => setDevices((current) => current.filter((candidate) => candidate.id !== device.id))
        )

    return (
        <section className="max-w-xl space-y-3" aria-labelledby="geraete-titel" aria-busy={isPending}>
            <h2 id="geraete-titel" className="text-xl">
                Geräte
            </h2>
            {errorMessage && (
                <Alert variant="destructive">
                    <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
            )}
            {devices.length === 0 ? (
                <p className="text-muted-foreground">Noch keine App verbunden.</p>
            ) : (
                <ul className="divide-y divide-border rounded-lg border border-border bg-card px-4" aria-label="Geräte">
                    {devices.map((device) => (
                        <li key={device.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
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
                            />
                        </li>
                    ))}
                </ul>
            )}
        </section>
    )
}
