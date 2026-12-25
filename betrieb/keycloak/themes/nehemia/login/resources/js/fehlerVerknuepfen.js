// keycloak.v2 setzt nur aria-invalid, Screenreader läsen die Meldung zum Feld sonst nicht vor.
document.addEventListener('DOMContentLoaded', () => {
    // Wo die Kennung der Meldung nicht zu der des Felds passt oder eine Meldung für mehrere Felder gilt.
    const fieldIdsByErrorName = { username: ['username', 'password'], 'otp-code': ['totp'], 'otp-label': ['userLabel'] }

    document.querySelectorAll('[id^="input-error-"]:not([id^="input-error-container-"])').forEach((message) => {
        const errorName = message.id.slice('input-error-'.length)

        for (const fieldId of fieldIdsByErrorName[errorName] ?? [errorName]) {
            const field = document.getElementById(fieldId)
            if (!field) continue
            field.setAttribute('aria-describedby', message.id)
            field.setAttribute('aria-invalid', 'true')
        }
    })
})
