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
    'delete-credential.ftl',
    'update-email.ftl',
    'login-verify-email.ftl',
    'terms.ftl',
]

describe('Rahmen', () => {
    it.each(ownPages)('%s steht mit Wortmarke im Tor und heißt „%s“', async (pageId, title) => {
        const { container } = await show(pageId)

        expect(heading()).toBe(title)
        expect(container.querySelector('[data-slot="gate-frame"]')).not.toBeNull()
        expect(screen.getByRole('img', { name: 'nehemia' })).toBeDefined()
        expect(screen.getByText('FeG Saarbrücken')).toBeDefined()
    })

    it.each(pagesFromKeycloakify)('%s steht ohne Aussehen von Keycloak im selben Rahmen', async (pageId) => {
        const { container } = await show(pageId)

        expect(container.querySelector('[data-slot="gate-frame"]')).not.toBeNull()
        expect(document.querySelector('link[rel="stylesheet"]')).toBeNull()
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

        const data = new FormData(container.querySelector('form')!)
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
