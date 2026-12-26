import type { PersonModel } from '@repo/api-client'
import { Hand, Mail, Smartphone, type LucideIcon } from 'lucide-react'

export type LinkStatus = 'gueltig' | 'keiner' | 'unbekannt'

export type Personenkanal = 'app' | 'email' | 'manuell'

export const personenkanalAnzeige: Record<Personenkanal, { Icon: LucideIcon; label: string }> = {
    app: { Icon: Smartphone, label: 'App' },
    email: { Icon: Mail, label: 'E-Mail' },
    manuell: { Icon: Hand, label: 'manuell' },
}

// Übergang bis #49: Dann bekommt NotificationChannel den Wert PUSH und die API leitet den Kanal ab.
export function personenkanal(person: PersonModel, linkStatus: LinkStatus, hasDeviceWithPushAllowed: boolean): Personenkanal {
    if (hasDeviceWithPushAllowed) {
        return 'app'
    }
    return person.emailAddresses.length > 0 && linkStatus === 'gueltig' ? 'email' : 'manuell'
}
