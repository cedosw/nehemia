import type { PersonModel, PersonPermissionsModel, UserModel } from '@repo/api-client'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { baseUrl, person, problem } from '@/test/apiFixtures'
import { server } from '@/test/server'
import { Zugangsabschnitt } from './Zugangsabschnitt'

vi.mock('@/auth', () => ({ auth: async () => ({ accessToken: 'token' }) }))
const revalidatePath = vi.hoisted(() => vi.fn())
vi.mock('next/cache', () => ({ revalidatePath }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))

vi.stubEnv('API_URL', 'http://api.test')

const user = { id: 'u1', personId: 'p1', email: 'anna@example.org', status: 'ACTIVE', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' } as UserModel
const boundUser = { ...user, keycloakId: 'k1' }
const withEmail = person('p1', 'Anna', 'Muster', { emailAddresses: ['anna@example.org'] }) as unknown as PersonModel
const withRoles = person('p1', 'Anna', 'Muster', {
    emailAddresses: ['anna@example.org'],
    roles: [
        { id: 'r1', name: 'Piano', ministry: { id: 'm1', name: 'Musik' } },
        { id: 'r2', name: 'Gesang', ministry: { id: 'm1', name: 'Musik' } },
        { id: 'r3', name: 'Ton', ministry: { id: 'm2', name: 'Technik' } },
    ],
}) as unknown as PersonModel
const withoutEmail = person('p1', 'Anna', 'Muster') as unknown as PersonModel
const ministries = [
    { id: 'm1', name: 'Musik' },
    { id: 'm2', name: 'Technik' },
]
const accountHint = 'Anna Muster hat noch keine Anmeldung. Anmelde-Adresse wird anna@example.org.'
const outdatedEmailHint = /Erneutes Speichern übernimmt sie/
const emailHint = 'Trage zuerst eine E-Mail-Adresse ein, um Berechtigungen zu vergeben.'

function permissions(overrides: Partial<PersonPermissionsModel> = {}): PersonPermissionsModel {
    return { managesNehemia: false, plannableMinistryIds: [], isAdminBySetup: false, isOwnUser: false, user: null, ...overrides }
}

function renderSection(overrides: Partial<PersonPermissionsModel> = {}, shownPerson = withEmail) {
    render(<Zugangsabschnitt person={shownPerson} ministries={ministries} initialPermissions={permissions(overrides)} />)
}

function answerPermissionChanges() {
    const requests: unknown[] = []
    server.use(
        http.put(`${baseUrl}/persons/p1/permissions`, async ({ request }) => {
            const body = (await request.json()) as { managesNehemia: boolean; plannableMinistryIds: string[] }
            requests.push(body)
            return HttpResponse.json(permissions({ ...body, user: { ...user, status: 'INVITED' } }))
        })
    )
    return requests
}

function answerStatusChanges() {
    const requests: unknown[] = []
    server.use(
        http.put(`${baseUrl}/users/u1`, async ({ request }) => {
            const body = (await request.json()) as { status: string }
            requests.push(body)
            return HttpResponse.json({ ...user, status: body.status })
        })
    )
    return requests
}

function checkbox(name: string) {
    return screen.getByRole('checkbox', { name })
}

function isChecked(name: string) {
    return (checkbox(name) as HTMLInputElement).checked
}

function isDisabled(name: string) {
    return (checkbox(name) as HTMLInputElement).disabled
}

const save = () => fireEvent.click(screen.getByRole('button', { name: 'Berechtigungen speichern' }))

describe('Zugangsabschnitt', () => {
    it('vergibt Berechtigungen an eine Person ohne Nutzer und weist auf das Konto hin', async () => {
        const requests = answerPermissionChanges()
        renderSection()
        expect(screen.queryByText(/^Status:/)).toBeNull()
        expect(screen.queryByText(accountHint)).toBeNull()

        fireEvent.click(checkbox('Musik planen'))
        save()

        expect(await screen.findByText('Berechtigungen gespeichert.')).toBeTruthy()
        expect(screen.getByText('Eingeladen')).toBeTruthy()
        expect(screen.getByText(accountHint)).toBeTruthy()
        expect(requests).toEqual([{ managesNehemia: false, plannableMinistryIds: ['m1'] }])
    })

    it('nennt Screenreadern vor dem Status, was er bedeutet', () => {
        renderSection({ user: boundUser })

        expect(screen.getByText('Aktiv').closest('p')?.textContent).toBe('Status: Aktiv')
    })

    it('entzieht Berechtigungen', async () => {
        const requests = answerPermissionChanges()
        renderSection({ managesNehemia: true, plannableMinistryIds: ['m1', 'm2'], user: boundUser })
        expect(screen.queryByText(accountHint)).toBeNull()

        fireEvent.click(checkbox('Nehemia verwalten'))
        fireEvent.click(checkbox('Musik planen'))
        save()

        expect(await screen.findByText('Berechtigungen gespeichert.')).toBeTruthy()
        expect(requests).toEqual([{ managesNehemia: false, plannableMinistryIds: ['m2'] }])
    })

    it('fragt vor dem Einschalten von „Nehemia verwalten“ nach', async () => {
        const requests = answerPermissionChanges()
        renderSection()

        fireEvent.click(checkbox('Nehemia verwalten'))
        expect(screen.getByRole('alertdialog').textContent).toContain('Die Person darf dann alles, auch Berechtigungen vergeben.')
        fireEvent.click(screen.getByRole('button', { name: 'Abbrechen' }))
        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
        expect(isChecked('Nehemia verwalten')).toBe(false)

        fireEvent.click(checkbox('Nehemia verwalten'))
        fireEvent.click(screen.getByRole('button', { name: 'Einschalten' }))
        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
        expect(isChecked('Nehemia verwalten')).toBe(true)
        save()

        expect(await screen.findByText('Berechtigungen gespeichert.')).toBeTruthy()
        expect(requests).toEqual([{ managesNehemia: true, plannableMinistryIds: [] }])
    })

    it('sperrt „Nehemia verwalten“ beim Admin aus der Einrichtung eingeschaltet', async () => {
        const requests = answerPermissionChanges()
        renderSection({ isAdminBySetup: true, user: boundUser })

        expect(isChecked('Nehemia verwalten')).toBe(true)
        expect(isDisabled('Nehemia verwalten')).toBe(true)
        expect(screen.getByText('Bei der Einrichtung von Nehemia als Admin festgelegt, hier nicht änderbar.')).toBeTruthy()
        save()

        expect(await screen.findByText('Berechtigungen gespeichert.')).toBeTruthy()
        expect(requests).toEqual([{ managesNehemia: false, plannableMinistryIds: [] }])
    })

    it('lässt den eigenen Nutzer „Nehemia verwalten“ nicht ausschalten und sich nicht sperren', () => {
        renderSection({ managesNehemia: true, isOwnUser: true, user: boundUser })

        expect(isDisabled('Nehemia verwalten')).toBe(true)
        expect(screen.getByText('Dir selbst kannst du „Nehemia verwalten“ nicht entziehen.')).toBeTruthy()
        expect(screen.queryByRole('button', { name: 'Sperren' })).toBeNull()
        expect(screen.queryByRole('button', { name: 'Archivieren' })).toBeNull()
    })

    it('lässt ohne E-Mail-Adresse nichts wählen', () => {
        renderSection({}, withoutEmail)

        expect(isDisabled('Nehemia verwalten')).toBe(true)
        expect(isDisabled('Musik planen')).toBe(true)
        expect(screen.getByText(emailHint)).toBeTruthy()
        expect((screen.getByRole('button', { name: 'Berechtigungen speichern' }) as HTMLButtonElement).disabled).toBe(true)
    })

    it('lässt ohne E-Mail-Adresse Vorhandenes entziehen', () => {
        renderSection({ plannableMinistryIds: ['m1'], user }, withoutEmail)

        expect(isDisabled('Musik planen')).toBe(false)
        expect(isDisabled('Technik planen')).toBe(true)
    })

    it('lässt ohne E-Mail-Adresse mit gebundenem Konto wählen', () => {
        renderSection({ user: boundUser }, withoutEmail)

        expect(isDisabled('Musik planen')).toBe(false)
        expect(screen.queryByText(emailHint)).toBeNull()
    })

    it('nennt die Anmelde-Adresse und wie eine geänderte übernommen wird', () => {
        renderSection({ plannableMinistryIds: ['m1'], user: { ...user, email: 'alt@example.org' } })

        expect(screen.getByText(/Anmelde-Adresse wird alt@example\.org\./).textContent).toContain(
            'Die Person hat inzwischen die Adresse anna@example.org. Erneutes Speichern übernimmt sie, sofern sie frei ist.'
        )
    })

    it('sagt bei abweichender Groß- und Kleinschreibung nichts zu einer geänderten Adresse', () => {
        renderSection({ plannableMinistryIds: ['m1'], user: { ...user, email: 'Anna@Example.org' } })

        expect(screen.queryByText(outdatedEmailHint)).toBeNull()
    })

    it('zeigt nach dem Archivieren keine Berechtigungen mehr', async () => {
        answerStatusChanges()
        renderSection({ managesNehemia: true, plannableMinistryIds: ['m1'], user })

        fireEvent.click(screen.getByRole('button', { name: 'Archivieren' }))
        fireEvent.click(screen.getAllByRole('button', { name: 'Archivieren' }).at(-1) as HTMLElement)

        expect(await screen.findByText('Archiviert')).toBeTruthy()
        expect(isChecked('Nehemia verwalten')).toBe(false)
        expect(isChecked('Musik planen')).toBe(false)
        expect(screen.queryByText(/noch keine Anmeldung/)).toBeNull()
    })

    it.each([
        ['EMAIL_ADRESSE_VERGEBEN', 'Ein anderer Nutzer hat dieselbe E-Mail-Adresse. Trage bei der Person eine eigene ein.'],
        ['EMAIL_ADRESSE_FEHLT', 'Die Person hat keine E-Mail-Adresse. Trage zuerst eine ein.'],
        ['EIGENE_VERWALTUNG_NICHT_ENTZIEHBAR', 'Dir selbst kannst du „Nehemia verwalten“ nicht entziehen.'],
    ])('zeigt die Meldung zu %s', async (code, message) => {
        server.use(http.put(`${baseUrl}/persons/p1/permissions`, () => problem(409, code)))
        renderSection()

        fireEvent.click(checkbox('Musik planen'))
        save()

        expect(await screen.findByText(message)).toBeTruthy()
    })

    it('sperrt und entsperrt', async () => {
        const requests = answerStatusChanges()
        renderSection({ user })

        fireEvent.click(screen.getByRole('button', { name: 'Sperren' }))
        expect(await screen.findByText('Gesperrt')).toBeTruthy()
        fireEvent.click(screen.getByRole('button', { name: 'Entsperren' }))

        expect(await screen.findByText('Aktiv')).toBeTruthy()
        expect(requests).toEqual([
            { personId: 'p1', email: 'anna@example.org', status: 'LOCKED' },
            { personId: 'p1', email: 'anna@example.org', status: 'ACTIVE' },
        ])
    })

    it('nennt beim Archivieren die Rollen und den Widerruf der Zugänge', async () => {
        const requests = answerStatusChanges()
        renderSection({ user }, withRoles)

        fireEvent.click(screen.getByRole('button', { name: 'Archivieren' }))

        const dialog = screen.getByRole('alertdialog')
        expect(dialog.textContent).toContain('Alle Zugänge werden widerrufen und alle Berechtigungen entzogen.')
        expect(dialog.textContent).toContain('Anna Muster hat noch Rollen in Musik, Technik. Mitarbeit beenden?')
        expect(requests).toEqual([])
        fireEvent.click(screen.getAllByRole('button', { name: 'Archivieren' }).at(-1) as HTMLElement)
        expect(await screen.findByText('Archiviert')).toBeTruthy()
        expect(requests).toEqual([{ personId: 'p1', email: 'anna@example.org', status: 'ARCHIVED' }])
        expect(revalidatePath).toHaveBeenCalledWith('/personen/p1')
    })

    it('nennt ohne Rollen nur den Widerruf der Zugänge und holt zurück', async () => {
        answerStatusChanges()
        renderSection({ user: { ...user, status: 'ARCHIVED' } })

        expect(screen.queryByRole('button', { name: 'Archivieren' })).toBeNull()
        fireEvent.click(screen.getByRole('button', { name: 'Zurückholen' }))

        expect(await screen.findByText('Aktiv')).toBeTruthy()
    })
})

const credentials = { signInEmail: 'anna@example.org', temporaryPassword: 'abcdefgh23456789jkmn' }
const setupButton = () => screen.queryByRole('button', { name: 'Anmeldung einrichten' })
const newPasswordButton = () => screen.queryByRole('button', { name: 'Neues vorläufiges Passwort' })
const shownPassword = () => screen.queryByDisplayValue(credentials.temporaryPassword)

function answerAccountAccess(path: '' | '/temporary-password', answer = () => HttpResponse.json(credentials)) {
    server.use(http.post(`${baseUrl}/persons/p1/account-access${path}`, answer))
}

describe('Anmeldung im Zugangsabschnitt', () => {
    it.each([
        ['ohne Nutzer', {}],
        ['ohne Berechtigung', { user }],
        ['gesperrt', { managesNehemia: true, user: { ...user, status: 'LOCKED' as const } }],
        ['archiviert', { managesNehemia: true, user: { ...user, status: 'ARCHIVED' as const } }],
    ])('bietet %s keinen der beiden Knöpfe', (_, overrides) => {
        renderSection(overrides)

        expect(setupButton()).toBeNull()
        expect(newPasswordButton()).toBeNull()
    })

    it('bietet für den eigenen Nutzer kein neues Passwort', () => {
        renderSection({ managesNehemia: true, isOwnUser: true, user: boundUser })

        expect(setupButton()).toBeNull()
        expect(newPasswordButton()).toBeNull()
    })

    it('sperrt das Einrichten, solange Berechtigungen nicht gespeichert sind', () => {
        renderSection({ plannableMinistryIds: ['m1'], user })
        expect((setupButton() as HTMLButtonElement).disabled).toBe(false)

        fireEvent.click(checkbox('Technik planen'))

        expect((setupButton() as HTMLButtonElement).disabled).toBe(true)
        expect(screen.getByText('Speichere zuerst die Berechtigungen.')).toBeTruthy()
    })

    it('richtet die Anmeldung ein und zeigt Adresse und Passwort zum Kopieren', async () => {
        const writeText = vi.fn().mockResolvedValue(undefined)
        vi.stubGlobal('navigator', { clipboard: { writeText } })
        answerAccountAccess('')
        renderSection({ plannableMinistryIds: ['m1'], user })
        expect(shownPassword()).toBeNull()

        fireEvent.click(setupButton() as HTMLElement)

        expect(await screen.findByDisplayValue(credentials.temporaryPassword)).toBeTruthy()
        expect(screen.getByDisplayValue('anna@example.org')).toBeTruthy()
        expect(screen.getByText(/Das Passwort ist nur jetzt sichtbar\./)).toBeTruthy()
        expect(setupButton()).toBeNull()
        expect(newPasswordButton()).toBeTruthy()
        expect(screen.queryByText(accountHint)).toBeNull()
        fireEvent.click(screen.getByRole('button', { name: 'Kopieren' }))
        expect(await screen.findByText('Zugangsdaten kopiert.')).toBeTruthy()
        expect(writeText).toHaveBeenCalledWith('Anmelde-Adresse: anna@example.org\nVorläufiges Passwort: abcdefgh23456789jkmn')
        expect(window.location.href).not.toContain(credentials.temporaryPassword)
        expect(JSON.stringify([localStorage, sessionStorage])).not.toContain(credentials.temporaryPassword)
        vi.unstubAllGlobals()
        vi.stubEnv('API_URL', 'http://api.test')
    })

    it('fragt vor einem neuen Passwort nach', async () => {
        let requests = 0
        answerAccountAccess('/temporary-password', () => {
            requests += 1
            return HttpResponse.json(credentials)
        })
        renderSection({ managesNehemia: true, user: boundUser })

        fireEvent.click(newPasswordButton() as HTMLElement)
        expect(screen.getByRole('alertdialog').textContent).toContain('Das alte Passwort wird ungültig')
        fireEvent.click(screen.getByRole('button', { name: 'Abbrechen' }))
        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
        expect(requests).toBe(0)

        fireEvent.click(newPasswordButton() as HTMLElement)
        fireEvent.click(screen.getByRole('button', { name: 'Neues Passwort erzeugen' }))

        expect(await screen.findByDisplayValue(credentials.temporaryPassword)).toBeTruthy()
        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
        expect(requests).toBe(1)
    })

    it('zeigt das Passwort nach erneutem Laden nicht mehr', async () => {
        answerAccountAccess('')
        renderSection({ plannableMinistryIds: ['m1'], user })
        fireEvent.click(setupButton() as HTMLElement)
        await screen.findByDisplayValue(credentials.temporaryPassword)

        cleanup()
        renderSection({ plannableMinistryIds: ['m1'], user: { ...boundUser } })

        expect(shownPassword()).toBeNull()
        expect(newPasswordButton()).toBeTruthy()
    })

    it('blendet das angezeigte Passwort aus, sobald ein neues angefordert wird, auch wenn das scheitert', async () => {
        answerAccountAccess('')
        server.use(http.post(`${baseUrl}/persons/p1/account-access/temporary-password`, () => problem(503, 'ANMELDEDIENST_NICHT_ERREICHBAR')))
        renderSection({ plannableMinistryIds: ['m1'], user })
        fireEvent.click(setupButton() as HTMLElement)
        await screen.findByDisplayValue(credentials.temporaryPassword)

        await waitFor(() => expect(newPasswordButton()).toHaveProperty('disabled', false))
        fireEvent.click(newPasswordButton() as HTMLElement)
        fireEvent.click(screen.getByRole('button', { name: 'Neues Passwort erzeugen' }))

        expect(await screen.findByText(/Anmeldedienst ist nicht erreichbar/)).toBeTruthy()
        expect(shownPassword()).toBeNull()
        expect(newPasswordButton()).toBeTruthy()
        expect(setupButton()).toBeNull()
    })

    it('bietet das Einrichten an, wenn es die Anmeldung in Keycloak nicht mehr gibt', async () => {
        server.use(http.post(`${baseUrl}/persons/p1/account-access/temporary-password`, () => problem(409, 'KONTOZUGANG_FEHLT')))
        answerAccountAccess('')
        renderSection({ managesNehemia: true, user: boundUser })
        expect(setupButton()).toBeNull()

        fireEvent.click(newPasswordButton() as HTMLElement)
        fireEvent.click(screen.getByRole('button', { name: 'Neues Passwort erzeugen' }))
        expect(await screen.findByText(/keine Anmeldung mehr/)).toBeTruthy()
        expect(newPasswordButton()).toBeNull()
        await waitFor(() => expect(setupButton()).toHaveProperty('disabled', false))
        fireEvent.click(setupButton() as HTMLElement)

        expect(await screen.findByDisplayValue(credentials.temporaryPassword)).toBeTruthy()
        expect(setupButton()).toBeNull()
        expect(newPasswordButton()).toBeTruthy()
    })

    it('verwirft das Passwort beim Sperren', async () => {
        answerAccountAccess('')
        server.use(http.put(`${baseUrl}/users/u1`, () => HttpResponse.json({ ...boundUser, status: 'LOCKED' })))
        renderSection({ plannableMinistryIds: ['m1'], user })
        fireEvent.click(setupButton() as HTMLElement)
        await screen.findByDisplayValue(credentials.temporaryPassword)

        fireEvent.click(screen.getByRole('button', { name: 'Sperren' }))

        expect(await screen.findByText('Gesperrt')).toBeTruthy()
        expect(shownPassword()).toBeNull()
    })

    it.each([
        [409, 'KONTOZUGANG_NICHT_MOEGLICH', /gespeicherte Berechtigung/],
        [409, 'KONTOZUGANG_VORHANDEN', /schon eingerichtet/],
        [409, 'KONTOZUGANG_ANDERWEITIG_VERGEBEN', /gehört schon einem anderen Nutzer/],
        [409, 'KONTOZUGANG_ABGELEHNT', /Keycloak lehnt die Anmeldung ab/],
        [409, 'KONTOZUGANG_DEAKTIVIERT', /in Keycloak deaktiviert/],
        [503, 'ANMELDEDIENST_NICHT_ERREICHBAR', /Anmeldedienst ist nicht erreichbar/],
    ])('zeigt beim Einrichten die Meldung zu %i %s', async (status, code, message) => {
        server.use(http.post(`${baseUrl}/persons/p1/account-access`, () => problem(status, code)))
        renderSection({ plannableMinistryIds: ['m1'], user })

        fireEvent.click(setupButton() as HTMLElement)

        expect(await screen.findByText(message)).toBeTruthy()
        expect(setupButton()).toBeTruthy()
    })

    it.each([
        ['KONTOZUGANG_FEHLT', /keine Anmeldung mehr/],
        ['KONTOZUGANG_DEAKTIVIERT', /in Keycloak deaktiviert/],
        ['EIGENES_PASSWORT_NICHT_ERSETZBAR', /Dein eigenes Passwort/],
    ])('zeigt beim neuen Passwort die Meldung zu %s', async (code, message) => {
        server.use(http.post(`${baseUrl}/persons/p1/account-access/temporary-password`, () => problem(409, code)))
        renderSection({ managesNehemia: true, user: boundUser })

        fireEvent.click(newPasswordButton() as HTMLElement)
        fireEvent.click(screen.getByRole('button', { name: 'Neues Passwort erzeugen' }))

        expect(await screen.findByText(message)).toBeTruthy()
    })
})

describe('Zugang, Tastaturfokus', () => {
    it('geht nach dem Archivieren auf den Abschnitt „Zugang“, weil der Knopf verschwindet', async () => {
        answerStatusChanges()
        renderSection({ user })

        fireEvent.click(screen.getByRole('button', { name: 'Archivieren' }))
        fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Archivieren' }))

        await screen.findByRole('button', { name: 'Zurückholen' })
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Zugang' })))
    })

    it('geht nach dem neuen vorläufigen Passwort auf die Anmeldung, weil der Knopf gesperrt ist', async () => {
        server.use(http.post(`${baseUrl}/persons/p1/account-access/temporary-password`, () => HttpResponse.json({ signInEmail: 'anna@example.org', temporaryPassword: 'geheim-123' })))
        renderSection({ user: boundUser, plannableMinistryIds: ['m1'] })

        fireEvent.click(screen.getByRole('button', { name: 'Neues vorläufiges Passwort' }))
        fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Neues Passwort erzeugen' }))

        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Anmeldung' })))
    })
})
