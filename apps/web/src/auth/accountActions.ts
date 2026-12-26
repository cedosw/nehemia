export const accountPagePath = '/mein-zugang'

const fixedActions = ['UPDATE_PASSWORD', 'CONFIGURE_TOTP'] as const

export type AccountActionName = (typeof fixedActions)[number] | 'delete_credential'

const deleteCredentialPrefix = 'delete_credential:'

const credentialIdFormat = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function accountActionFrom(action: string | null): { name: AccountActionName; keycloakAction: string } | undefined {
    const fixed = fixedActions.find((candidate) => candidate === action)
    if (fixed) {
        return { name: fixed, keycloakAction: fixed }
    }
    if (action?.startsWith(deleteCredentialPrefix) && credentialIdFormat.test(action.slice(deleteCredentialPrefix.length))) {
        return { name: 'delete_credential', keycloakAction: action }
    }
    return undefined
}

export const actionStatusParam = 'kc_action_status'

export const actionStatuses = ['success', 'cancelled', 'error']

export function signInForActionUrl(keycloakAction: string) {
    return `/anmelden?${new URLSearchParams({ aktion: keycloakAction })}`
}

export function deleteCredentialAction(credentialId: string) {
    return `${deleteCredentialPrefix}${credentialId}`
}
