/** So lange bleibt die Anmeldeseite von Keycloak offen („Login timeout“, `accessCodeLifespanLogin`). */
const loginTimeoutSeconds = 30 * 60

const validForTheLoginTimeout = { options: { maxAge: loginTimeoutSeconds } }

export const checkCookieOptions = {
    pkceCodeVerifier: validForTheLoginTimeout,
    state: validForTheLoginTimeout,
    nonce: validForTheLoginTimeout,
}
