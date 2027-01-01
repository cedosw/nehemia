import type { PersonModel } from '@repo/api-client'
import { Hand, Mail, Smartphone, type LucideIcon } from 'lucide-react'

export type LinkStatus = 'valid' | 'none' | 'unknown'

export type PersonChannel = 'app' | 'email' | 'manual'

export const personChannelDisplay: Record<PersonChannel, { Icon: LucideIcon; label: string }> = {
    app: { Icon: Smartphone, label: 'App' },
    email: { Icon: Mail, label: 'E-Mail' },
    manual: { Icon: Hand, label: 'manuell' },
}

// Übergang bis #49: Dann bekommt NotificationChannel den Wert PUSH und die API leitet den Kanal ab.
export function personChannel(person: PersonModel, linkStatus: LinkStatus, hasDeviceWithPushAllowed: boolean): PersonChannel {
    if (hasDeviceWithPushAllowed) {
        return 'app'
    }
    return person.emailAddresses.length > 0 && linkStatus === 'valid' ? 'email' : 'manual'
}
