export const accountPagePath = '/mein-zugang'

export const actionParam = 'aktion'

export const actionStatusParam = 'kc_action_status'

const actionStatuses = ['success', 'cancelled', 'error'] as const

export type ActionStatus = (typeof actionStatuses)[number]

export function isActionStatus(status: unknown): status is ActionStatus {
    return actionStatuses.some((known) => known === status)
}

export const deleteCredentialActionName = 'delete_credential'

const fixedActions = ['UPDATE_PASSWORD', 'CONFIGURE_TOTP'] as const

type FixedAction = (typeof fixedActions)[number]

export type AccountActionName = FixedAction | typeof deleteCredentialActionName

export type KeycloakAction = FixedAction | `${typeof deleteCredentialActionName}:${string}`

const deleteCredentialPrefix = `${deleteCredentialActionName}:`

const credentialIdFormat = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function accountActionFrom(action: string | null): { name: AccountActionName; keycloakAction: KeycloakAction } | undefined {
    const fixed = fixedActions.find((candidate) => candidate === action)
    if (fixed) {
        return { name: fixed, keycloakAction: fixed }
    }
    if (!action?.startsWith(deleteCredentialPrefix)) {
        return undefined
    }
    const credentialId = action.slice(deleteCredentialPrefix.length)
    return credentialIdFormat.test(credentialId) ? { name: deleteCredentialActionName, keycloakAction: deleteCredentialAction(credentialId) } : undefined
}

export function signInForActionUrl(keycloakAction: KeycloakAction) {
    return `/anmelden?${new URLSearchParams({ [actionParam]: keycloakAction })}`
}

export function deleteCredentialAction(credentialId: string): KeycloakAction {
    return `${deleteCredentialActionName}:${credentialId}`
}
