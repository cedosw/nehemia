import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import KcPage from '../src/login/KcPage'
import { fieldErrors, mockContext, type PageId } from '../stories/mocks'

async function show(pageId: PageId, overrides: object = {}) {
    const view = render(<KcPage kcContext={mockContext(pageId, overrides)} />)
    await screen.findByRole('heading', { level: 1 })
    return view
}

const heading = () => screen.getByRole('heading', { level: 1 }).textContent

function describedText(element: HTMLElement) {
    return element
        .getAttribute('aria-describedby')!
        .split(' ')
        .map((id) => document.getElementById(id)!.textContent)
        .join(' ')
}

const ownPages: [PageId, string][] = [
    ['login.ftl', 'Anmelden'],
    ['login-reset-password.ftl', 'Passwort vergessen?'],
    ['login-update-password.ftl', 'Neues Passwort vergeben'],
    ['login-page-expired.ftl', 'Sitzung abgelaufen'],
    ['logout-confirm.ftl', 'Möchtest du dich abmelden?'],
    ['error.ftl', 'Das hat nicht geklappt'],
    ['login-otp.ftl', 'Anmelden'],
    ['login-config-totp.ftl', 'Zweiten Faktor einrichten'],
    ['delete-credential.ftl', '„myCredential“ entfernen?'],
]

const pagesFromKeycloakify: PageId[] = [
    'login-username.ftl',
    'login-password.ftl',
    'select-authenticator.ftl',
    'webauthn-authenticate.ftl',
    'webauthn-register.ftl',
    'login-recovery-authn-code-input.ftl',
    'login-recovery-authn-code-config.ftl',
    'login-update-profile.ftl',
    'update-email.ftl',
    'login-verify-email.ftl',
    'terms.ftl',
]

const frameOf = (container: HTMLElement) => container.querySelector('[data-slot$="-frame"]')?.getAttribute('data-slot')

const pagesInGate: [PageId, object][] = [
    ['login.ftl', {}],
    ['login.ftl', { messagesPerField: fieldErrors({ username: 'E-Mail-Adresse oder Passwort ist falsch.' }) }],
    ['login.ftl', { enableWebAuthnConditionalUI: true, authenticators: { authenticators: [] } }],
    ['login-otp.ftl', {}],
]

const pagesInBox = ownPages.map(([pageId]) => pageId).filter((pageId) => !pagesInGate.some(([inGate]) => inGate === pageId))

describe('Rahmen', () => {
    it.each(ownPages)('%s steht mit Wortmarke im Rahmen und heißt „%s“', async (pageId, title) => {
        await show(pageId)

        expect(heading()).toBe(title)
        expect(screen.getByRole('img', { name: 'nehemia' })).toBeDefined()
    })

    it.each(pagesInGate)('%s steht beim Hineingehen im Tor (%j)', async (pageId, overrides) => {
        const { container } = await show(pageId, overrides)

        expect(frameOf(container)).toBe('gate-frame')
    })

    it.each(pagesInBox)('%s steht in der Box auf der Mauer', async (pageId) => {
        const { container } = await show(pageId)

        expect(frameOf(container)).toBe('box-frame')
    })

    it.each(pagesFromKeycloakify)('%s steht ohne Aussehen von Keycloak in derselben Box', async (pageId) => {
        const { container } = await show(pageId)

        expect(frameOf(container)).toBe('box-frame')
        expect(document.querySelector('link[rel="stylesheet"]')).toBeNull()
    })
})

describe('Name der Gemeinde', () => {
    const headerTexts = () => Array.from(document.querySelectorAll('header p'), (line) => line.textContent)

    it.each(ownPages)('%s zeigt den Anzeigenamen des Realms zentriert unter der Wortmarke', async (pageId) => {
        await show(pageId)

        const name = screen.getByText('Gemeinde Musterstadt')
        expect(name.previousElementSibling).toBe(screen.getByRole('img', { name: 'nehemia' }))
        expect(name.parentElement!.className).toContain('items-center')
        expect(name.parentElement!.className).toContain('text-center')
    })

    it('nennt den Anzeigenamen auch im Tab-Titel', async () => {
        await show('login.ftl')

        expect(document.title).toBe('Anmelden bei Gemeinde Musterstadt')
    })

    it.each<[string, string | undefined]>([
        ['ohne Anzeigenamen', undefined],
        ['bei leerem Anzeigenamen', ''],
        ['beim Realm-Namen, den Keycloak statt eines leeren Anzeigenamens liefert', 'nehemia'],
    ])('entfällt die Zeile %s, der Tab-Titel nennt Nehemia', async (_, displayName) => {
        await show('login.ftl', { realm: { displayName } })

        expect(headerTexts()).toEqual([])
        expect(document.title).toBe('Anmelden bei Nehemia')
    })
})

describe('Anmelden', () => {
    it('zeigt unter dem Formular den Hinweis zum persönlichen Link', async () => {
        await show('login.ftl')

        expect(screen.getByLabelText('E-Mail-Adresse')).toBeDefined()
        expect(screen.getByRole('button', { name: 'Anmelden' }).getAttribute('type')).toBe('submit')
        expect(screen.getByRole('link', { name: 'Passwort vergessen?' })).toBeDefined()
        expect(screen.getByText(/öffne einfach deinen persönlichen Link/)).toBeDefined()
    })

    it('verknüpft die Meldung zum falschen Passwort mit beiden Feldern', async () => {
        await show('login.ftl', { messagesPerField: fieldErrors({ username: 'E-Mail-Adresse oder Passwort ist falsch.' }) })

        for (const label of ['E-Mail-Adresse', 'Passwort']) {
            const field = screen.getByLabelText(label)
            expect(field.getAttribute('aria-invalid')).toBe('true')
            expect(describedText(field)).toContain('E-Mail-Adresse oder Passwort ist falsch.')
        }
    })

    it('sendet Adresse und Passwort an Keycloak', async () => {
        const { container } = await show('login.ftl')

        await userEvent.type(screen.getByLabelText('E-Mail-Adresse'), 'planer@nehemia.local')
        await userEvent.type(screen.getByLabelText('Passwort'), 'geheim')

        const form = container.querySelector('form')!
        expect(form.getAttribute('method')).toBe('post')
        expect(form.getAttribute('action')).toBe(mockContext('login.ftl').url.loginAction)
        const data = new FormData(form)
        expect(data.get('username')).toBe('planer@nehemia.local')
        expect(data.get('password')).toBe('geheim')
    })
})

describe('Fehlermeldungen', () => {
    it.each<[PageId, string, string]>([
        ['login-reset-password.ftl', 'username', 'E-Mail-Adresse'],
        ['login-update-password.ftl', 'password', 'Neues Passwort'],
        ['login-update-password.ftl', 'password-confirm', 'Passwort bestätigen'],
        ['login-otp.ftl', 'totp', 'Einmalcode'],
        ['login-config-totp.ftl', 'totp', 'Einmalcode'],
        ['login-config-totp.ftl', 'userLabel', 'Gerätename'],
    ])('%s verknüpft die Meldung zu %s mit dem Feld', async (pageId, field, label) => {
        await show(pageId, { messagesPerField: fieldErrors({ [field]: 'Stimmt nicht.' }) })

        const input = screen.getByLabelText(label)
        await waitFor(() => expect(describedText(input)).toContain('Stimmt nicht.'))
        expect(input.getAttribute('aria-invalid')).toBe('true')
    })
})

describe('Fokus', () => {
    it.each<[PageId, string[], string]>([
        ['login-update-password.ftl', [], 'Neues Passwort'],
        ['login-update-password.ftl', ['password'], 'Neues Passwort'],
        ['login-update-password.ftl', ['password-confirm'], 'Passwort bestätigen'],
        ['login-update-password.ftl', ['password', 'password-confirm'], 'Neues Passwort'],
        ['login-config-totp.ftl', ['totp'], 'Einmalcode'],
        ['login-config-totp.ftl', ['userLabel'], 'Gerätename'],
        ['login-config-totp.ftl', ['totp', 'userLabel'], 'Einmalcode'],
    ])('%s setzt bei Fehlern an %j den Fokus auf „%s“', async (pageId, fields, label) => {
        const errors = Object.fromEntries(fields.map((field) => [field, 'Stimmt nicht.']))

        await show(pageId, { messagesPerField: fieldErrors(errors) })

        expect(document.activeElement).toBe(screen.getByLabelText(label))
    })

    it('lässt ihn beim Einrichten des zweiten Faktors ohne Fehler oben bei der Anleitung', async () => {
        await show('login-config-totp.ftl', { messagesPerField: fieldErrors({}) })

        expect(document.activeElement).toBe(document.body)
    })
})

describe('Passwort vergessen', () => {
    it('sagt am Button, dass eine E-Mail angefordert wird', async () => {
        await show('login-reset-password.ftl')

        expect(screen.getByRole('button', { name: 'E-Mail anfordern' }).getAttribute('type')).toBe('submit')
    })
})

describe('Anderes Verfahren', () => {
    it('schickt die Wahl an Keycloak', async () => {
        await show('login-otp.ftl', { auth: { showTryAnotherWayLink: true } })

        const button = screen.getByRole('button', { name: 'Einen anderen Weg versuchen' })
        expect(button.getAttribute('type')).toBe('submit')
        expect(button.getAttribute('name')).toBe('tryAnotherWay')
    })
})

describe('Neues Passwort', () => {
    it('bietet nur beim Absprung aus Nehemia den Rückweg „Abbrechen“', async () => {
        await show('login-update-password.ftl', { isAppInitiatedAction: true })

        expect(screen.getByRole('button', { name: 'Abbrechen' }).getAttribute('name')).toBe('cancel-aia')
        expect(screen.getByRole('button', { name: 'Passwort speichern' })).toBeDefined()
    })

    it('hat ohne Absprung nur den Button zum Speichern', async () => {
        await show('login-update-password.ftl', { isAppInitiatedAction: false })

        expect(screen.queryByRole('button', { name: 'Abbrechen' })).toBeNull()
    })
})

describe('Hinweis', () => {
    it('führt zurück zu Nehemia', async () => {
        await show('info.ftl', {
            message: { type: 'success', summary: 'Dein Passwort wurde geändert.' },
            messageHeader: undefined,
            requiredActions: undefined,
            skipLink: false,
            pageRedirectUri: 'https://nehemia.internal/',
        })

        expect(heading()).toBe('Dein Passwort wurde geändert.')
        expect(screen.getByRole('link', { name: 'Zurück zu Nehemia' }).getAttribute('href')).toBe('https://nehemia.internal/')
    })
})

describe('Zweiten Faktor entfernen', () => {
    it('fragt mit „du“ und lässt sich abbrechen', async () => {
        const { container } = await show('delete-credential.ftl', { credentialLabel: 'Mein Handy' })

        expect(heading()).toBe('„Mein Handy“ entfernen?')
        expect(screen.getByText('Danach kannst du dich mit „Mein Handy“ nicht mehr anmelden.')).toBeDefined()
        expect(screen.getByRole('button', { name: 'Entfernen' }).getAttribute('type')).toBe('submit')
        const cancel = screen.getByRole('button', { name: 'Abbrechen' })
        expect(cancel.getAttribute('type')).toBe('submit')
        expect(cancel.getAttribute('name')).toBe('cancel-aia')
        expect(container.querySelector('form')!.getAttribute('action')).toBe(mockContext('delete-credential.ftl').url.loginAction)
    })

    it('nennt eine App ohne Bezeichnung „Authenticator-App“', async () => {
        await show('delete-credential.ftl', { credentialLabel: 'otp' })

        expect(heading()).toBe('„Authenticator-App“ entfernen?')
    })
})
