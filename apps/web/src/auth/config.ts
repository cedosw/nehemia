function required(name: string) {
    const value = process.env[name]
    if (!value) {
        throw new Error(`Umgebungsvariable ${name} fehlt`)
    }
    return value
}

export function keycloakConfig() {
    return { issuer: required('KEYCLOAK_ISSUER'), clientId: required('KEYCLOAK_CLIENT_ID') }
}

export function apiBaseUrl() {
    return required('API_URL')
}
