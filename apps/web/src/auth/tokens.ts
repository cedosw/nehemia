const secondsBeforeExpiryToRenew = 30

export type TokenSet = {
    accessToken: string
    refreshToken: string
    idToken?: string
    expiresAt: number
}

export type StoredTokens = Partial<TokenSet> & { error?: 'RefreshTokenError' }

type KeycloakTokenResponse = {
    access_token: string
    refresh_token: string
    id_token?: string
    expires_in: number
}

export function tokenEndpoint(issuer: string) {
    return `${issuer}/protocol/openid-connect/token`
}

export function logoutEndpoint(issuer: string) {
    return `${issuer}/protocol/openid-connect/logout`
}

export async function refreshTokenSet(issuer: string, clientId: string, refreshToken: string, now: Date): Promise<TokenSet> {
    const response = await fetch(tokenEndpoint(issuer), {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'refresh_token', client_id: clientId, refresh_token: refreshToken }),
    })
    if (!response.ok) {
        throw new Error(`Token konnte nicht erneuert werden (${response.status})`)
    }
    const body: KeycloakTokenResponse = await response.json()
    return {
        accessToken: body.access_token,
        refreshToken: body.refresh_token,
        idToken: body.id_token,
        expiresAt: Math.floor(now.getTime() / 1000) + body.expires_in,
    }
}

export async function renewIfExpired(
    stored: StoredTokens,
    renew: (refreshToken: string) => Promise<TokenSet>,
    now: Date,
): Promise<StoredTokens> {
    if (stored.error || stored.expiresAt === undefined || stored.refreshToken === undefined) {
        return stored
    }
    const secondsNow = now.getTime() / 1000
    if (secondsNow < stored.expiresAt - secondsBeforeExpiryToRenew) {
        return stored
    }
    try {
        const renewed = await renew(stored.refreshToken)
        return { ...renewed, idToken: renewed.idToken ?? stored.idToken }
    } catch {
        return { ...stored, error: 'RefreshTokenError' }
    }
}

export async function endKeycloakSession(issuer: string, clientId: string, idToken: string | undefined) {
    if (idToken === undefined) {
        return
    }
    const url = new URL(logoutEndpoint(issuer))
    url.searchParams.set('id_token_hint', idToken)
    url.searchParams.set('client_id', clientId)
    try {
        const response = await fetch(url)
        if (!response.ok) {
            console.error(`Keycloak-Sitzung konnte nicht beendet werden (${response.status})`)
        }
    } catch (error) {
        console.error('Keycloak-Sitzung konnte nicht beendet werden, Keycloak nicht erreichbar', error)
    }
}
