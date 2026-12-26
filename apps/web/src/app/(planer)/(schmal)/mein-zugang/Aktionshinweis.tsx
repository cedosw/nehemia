import { Notice } from '@repo/ui/components/Notice'
import { type AccountActionName, type ActionStatus, deleteCredential } from '@/auth/accountActions'

const messages: Record<AccountActionName, Record<Exclude<ActionStatus, 'cancelled'>, string>> = {
    UPDATE_PASSWORD: { success: 'Dein Passwort wurde geändert.', error: 'Dein Passwort konnte nicht geändert werden.' },
    CONFIGURE_TOTP: { success: 'Der zweite Faktor ist eingerichtet.', error: 'Der zweite Faktor konnte nicht eingerichtet werden.' },
    [deleteCredential]: { success: 'Die Authenticator-App wurde entfernt.', error: 'Die Authenticator-App konnte nicht entfernt werden.' },
}

export function Aktionshinweis({ action, status }: { action: string | string[] | undefined; status: string | string[] | undefined }) {
    if (typeof action !== 'string' || !Object.hasOwn(messages, action) || (status !== 'success' && status !== 'error')) {
        return null
    }
    const message = messages[action as AccountActionName][status]
    return status === 'error' ? <Notice variant="fehler">{message}</Notice> : <Notice role="status">{message}</Notice>
}
