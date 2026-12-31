import NextAuth from 'next-auth'
import Keycloak from 'next-auth/providers/keycloak'
import { checkCookieOptions } from '@/auth/checkCookieOptions'
import { keycloakConfig } from '@/auth/config'
import { retrySignInPath } from '@/auth/signInRetry'
import { endKeycloakSession, refreshTokenSet, renewIfExpired, type StoredTokens } from '@/auth/tokens'

export const { handlers, auth, signIn, signOut } = NextAuth(() => ({
    providers: [Keycloak({ ...keycloakConfig(), client: { token_endpoint_auth_method: 'none' } })],
    session: { strategy: 'jwt' },
    pages: { error: retrySignInPath },
    cookies: checkCookieOptions,
    callbacks: {
        async jwt({ token, account }) {
            if (account) {
                return {
                    ...token,
                    accessToken: account.access_token,
                    refreshToken: account.refresh_token,
                    idToken: account.id_token,
                    expiresAt: account.expires_at,
                }
            }
            const { issuer, clientId } = keycloakConfig()
            const renew = (refreshToken: string) => refreshTokenSet(issuer, clientId, refreshToken, new Date())
            return { ...token, ...(await renewIfExpired(token as StoredTokens, renew, new Date())) }
        },
        session({ session, token }) {
            const stored = token as StoredTokens
            session.accessToken = stored.accessToken
            session.error = stored.error
            return session
        },
    },
    events: {
        async signOut(message) {
            if ('token' in message) {
                const { issuer, clientId } = keycloakConfig()
                await endKeycloakSession(issuer, clientId, (message.token as StoredTokens | null)?.idToken)
            }
        },
    },
}))
