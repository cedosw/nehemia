import { Notice } from '@repo/ui/components/Notice'
import { type AccountActionName, type ActionStatus, deleteCredentialActionName, isActionStatus } from '@/auth/accountActions'

const messages: Record<AccountActionName, Record<Exclude<ActionStatus, 'cancelled'>, string>> = {
    UPDATE_PASSWORD: { success: 'Dein Passwort wurde geändert.', error: 'Dein Passwort konnte nicht geändert werden.' },
    CONFIGURE_TOTP: { success: 'Der zweite Faktor ist eingerichtet.', error: 'Der zweite Faktor konnte nicht eingerichtet werden.' },
    [deleteCredentialActionName]: { success: 'Die Authenticator-App wurde entfernt.', error: 'Die Authenticator-App konnte nicht entfernt werden.' },
}

function isAccountActionName(action: string | string[] | undefined): action is AccountActionName {
    return typeof action === 'string' && Object.hasOwn(messages, action)
}

export function AccountActionNotice({ action, status }: { action: string | string[] | undefined; status: string | string[] | undefined }) {
    if (!isAccountActionName(action) || !isActionStatus(status) || status === 'cancelled') {
        return null
    }
    const message = messages[action][status]
    return status === 'error' ? <Notice variant="fehler">{message}</Notice> : <Notice role="status">{message}</Notice>
}
