import type { PersonModel } from '@repo/api-client'

export type LinkStatus = 'gueltig' | 'keiner' | 'unbekannt'

export type Personenkanal = 'app' | 'email' | 'manuell'

export const personenkanalAnzeige: Record<Personenkanal, { symbol: string; label: string }> = {
    app: { symbol: '📱', label: 'Kanal: App' },
    email: { symbol: '✉', label: 'Kanal: E-Mail' },
    manuell: { symbol: '✋', label: 'Kanal: manuell' },
}

// Übergang bis #49: Dann bekommt NotificationChannel den Wert PUSH und die API leitet den Kanal ab.
export function personenkanal(person: PersonModel, linkStatus: LinkStatus, hasDeviceWithPushAllowed: boolean): Personenkanal {
    if (hasDeviceWithPushAllowed) {
        return 'app'
    }
    return person.emailAddresses.length > 0 && linkStatus === 'gueltig' ? 'email' : 'manuell'
}
