// keycloak.v2 setzt nur aria-invalid, Screenreader läsen die Meldung zum Feld sonst nicht vor.
document.addEventListener('DOMContentLoaded', () => {
    const felderZurMeldung = { username: ['username', 'password'] }

    document.querySelectorAll('[id^="input-error-"]:not([id^="input-error-container-"])').forEach((meldung) => {
        const feldname = meldung.id.slice('input-error-'.length)

        for (const id of felderZurMeldung[feldname] ?? [feldname]) {
            const feld = document.getElementById(id)
            if (!feld) continue
            feld.setAttribute('aria-describedby', meldung.id)
            feld.setAttribute('aria-invalid', 'true')
        }
    })
})
