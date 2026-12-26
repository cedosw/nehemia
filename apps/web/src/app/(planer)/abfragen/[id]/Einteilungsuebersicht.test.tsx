import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { baseUrl, event } from '@/test/apiFixtures'
import { server } from '@/test/server'
import { Einteilungsuebersicht } from './Einteilungsuebersicht'
import type { Planning, PlanningPerson } from './planungsansicht'

vi.mock('@/auth', () => ({ auth: async () => ({ accessToken: 'token' }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
vi.stubEnv('API_URL', 'http://api.test')

const timestamps = { createdAt: '2026-01-01T00:00:00', updatedAt: '2026-01-01T00:00:00' }
const lead = { id: 'r-lead', ministryId: 'm1', name: 'Leitung', mandatory: true, ...timestamps }
const piano = { id: 'r-piano', ministryId: 'm1', name: 'Piano', mandatory: false, ...timestamps }
const roles = [piano, lead]
const ownRoleIdsByPerson = { anna: ['r-lead', 'r-piano'], ben: ['r-lead', 'r-piano'], clara: ['r-piano'] }

function person(id: string, firstName: string, overrides: Partial<PlanningPerson> = {}): PlanningPerson {
    return { id, firstName, lastName: 'Test', roles: [], availabilities: [], assignmentCount: 0, responseStatus: 'COMPLETE', channel: 'EMAIL', ...overrides }
}

const sunday = event('e1', '2026-03-15T10:00:00', { name: 'Gottesdienst' })

function planningOf(overrides: Partial<Planning> = {}): Planning {
    return {
        request: { id: 'req', ministryId: 'm1', title: 'Musik März', deadline: '2026-03-01T18:00:00', createdAt: '2026-02-01T10:00:00', eventIds: ['e1'] },
        events: [sunday],
        persons: [
            person('anna', 'Anna', { availabilities: [{ eventId: 'e1', answer: 'YES' }], assignmentCount: 3 }),
            person('ben', 'Ben', { availabilities: [{ eventId: 'e1', answer: 'NO', comment: 'Urlaub' }], responseStatus: 'INCOMPLETE', assignmentCount: 1 }),
            person('clara', 'Clara', { responseStatus: 'NONE', channel: 'MANUAL' }),
        ],
        assignments: [],
        warnings: [{ type: 'MANDATORY_ROLE_UNFILLED', eventId: 'e1', roleId: 'r-lead' }],
        ...overrides,
    }
}

function renderView(planning: Planning, ownRoles: Record<string, string[]> = ownRoleIdsByPerson) {
    render(<Einteilungsuebersicht initialPlanning={planning} roles={roles} ownRoleIdsByPerson={ownRoles} />)
}

const assigned = planningOf({
    assignments: [{ eventId: 'e1', personId: 'anna', roleId: 'r-lead' }],
    warnings: [],
    persons: planningOf().persons.map((candidate) => (candidate.id === 'anna' ? { ...candidate, assignmentCount: 4 } : candidate)),
})

describe('Einteilungsübersicht', () => {
    it('teilt per Klick auf die Zelle mit Rolle ein und der Spaltenkopf wechselt auf besetzt', async () => {
        server.use(
            http.post(`${baseUrl}/events/e1/assignments`, () => HttpResponse.json({ eventId: 'e1', personId: 'anna', roleId: 'r-lead' })),
            http.get(`${baseUrl}/availability-requests/req/planning`, () => HttpResponse.json(assigned))
        )
        renderView(planningOf())
        expect(screen.getByRole('button', { name: /ohne Leitung/ })).toBeTruthy()

        fireEvent.click(screen.getByRole('button', { name: /Anna Test, .*: Ja/ }))
        fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Leitung' }))

        await waitFor(() => expect(screen.getByRole('button', { name: /besetzt/ })).toBeTruthy())
        expect(screen.queryByText(/ohne Leitung/)).toBeNull()
    })

    it('nimmt eine Einteilung mit dem X in der Zelle heraus, ohne die Rollen-Auswahl zu öffnen', async () => {
        let removedRoleId: string | undefined
        server.use(
            http.delete(`${baseUrl}/events/e1/assignments/anna/:roleId`, ({ params }) => {
                removedRoleId = String(params.roleId)
                return new HttpResponse(null, { status: 204 })
            }),
            http.get(`${baseUrl}/availability-requests/req/planning`, () => HttpResponse.json(planningOf()))
        )
        renderView(assigned)

        fireEvent.click(screen.getByRole('button', { name: 'Einteilung Anna Test als Leitung entfernen' }))

        await waitFor(() => expect(screen.queryByRole('button', { name: 'Einteilung Anna Test als Leitung entfernen' })).toBeNull())
        expect(removedRoleId).toBe('r-lead')
        expect(screen.queryByRole('dialog')).toBeNull()
    })

    it('teilt eine Person mit genau einer eigenen Rolle per Klick auf die Zelle direkt ein, ohne Dialog', async () => {
        let body: unknown
        server.use(
            http.post(`${baseUrl}/events/e1/assignments`, async ({ request }) => {
                body = await request.json()
                return HttpResponse.json({ eventId: 'e1', personId: 'anna', roleId: 'r-lead' })
            }),
            http.get(`${baseUrl}/availability-requests/req/planning`, () => HttpResponse.json(assigned))
        )
        renderView(planningOf(), { ...ownRoleIdsByPerson, anna: ['r-lead'] })

        fireEvent.click(screen.getByRole('button', { name: /Anna Test, .*: Ja\. Als Leitung einteilen/ }))

        await waitFor(() => expect(screen.getByRole('button', { name: 'Einteilung Anna Test als Leitung entfernen' })).toBeTruthy())
        expect(body).toEqual({ personId: 'anna', roleId: 'r-lead' })
        expect(screen.queryByRole('dialog')).toBeNull()
    })

    it('teilt eine Person mit einer eigenen Rolle auch bei nein direkt ein und zeigt die Warnung als Icon', async () => {
        const warned = planningOf({
            assignments: [{ eventId: 'e1', personId: 'ben', roleId: 'r-piano' }],
            warnings: [{ type: 'ASSIGNED_DESPITE_UNAVAILABLE', eventId: 'e1', roleId: 'r-piano', personId: 'ben' }],
        })
        server.use(
            http.post(`${baseUrl}/events/e1/assignments`, () => HttpResponse.json({ eventId: 'e1', personId: 'ben', roleId: 'r-piano' })),
            http.get(`${baseUrl}/availability-requests/req/planning`, () => HttpResponse.json(warned))
        )
        renderView(planningOf(), { ...ownRoleIdsByPerson, ben: ['r-piano'] })

        fireEvent.click(screen.getByRole('button', { name: /Ben Test, .*: Nein\. Als Piano einteilen/ }))

        expect(await screen.findByRole('button', { name: /Ben Test, .*: Nein\. Warnung: Piano: eingeteilt trotz „nein“/ })).toBeTruthy()
        expect(screen.queryByRole('dialog')).toBeNull()
    })

    it('öffnet bei einer Person mit mehreren eigenen Rollen den Dialog', () => {
        renderView(planningOf())

        fireEvent.click(screen.getByRole('button', { name: /Anna Test, .*: Ja$/ }))

        expect(screen.getByRole('dialog')).toBeTruthy()
    })

    it('öffnet bei einer schon eingeteilten Person mit einer eigenen Rolle den Dialog', () => {
        renderView(assigned, { ...ownRoleIdsByPerson, anna: ['r-lead'] })

        fireEvent.click(screen.getByRole('button', { name: /Anna Test, .*: Ja$/ }))

        expect(screen.getByRole('dialog')).toBeTruthy()
    })

    it('sperrt die Zelle mit direkter Einteilung, solange die Aktion läuft', async () => {
        let calls = 0
        server.use(
            http.post(`${baseUrl}/events/e1/assignments`, async () => {
                calls += 1
                await new Promise((resolve) => setTimeout(resolve, 50))
                return HttpResponse.json({ eventId: 'e1', personId: 'anna', roleId: 'r-lead' })
            }),
            http.get(`${baseUrl}/availability-requests/req/planning`, () => HttpResponse.json(assigned))
        )
        renderView(planningOf(), { ...ownRoleIdsByPerson, anna: ['r-lead'] })

        const cell = screen.getByRole('button', { name: /Anna Test, .*: Ja\. Als Leitung einteilen/ })
        fireEvent.click(cell)
        fireEvent.click(cell)

        await waitFor(() => expect(screen.getByRole('button', { name: 'Einteilung Anna Test als Leitung entfernen' })).toBeTruthy())
        expect(calls).toBe(1)
    })

    it('zeigt eine Fehlermeldung, wenn die direkte Einteilung scheitert', async () => {
        server.use(http.post(`${baseUrl}/events/e1/assignments`, () => HttpResponse.json({ status: 409, code: 'DIENSTEINTEILUNG_EXISTIERT_BEREITS' }, { status: 409 })))
        renderView(planningOf(), { ...ownRoleIdsByPerson, anna: ['r-lead'] })

        fireEvent.click(screen.getByRole('button', { name: /Anna Test, .*: Ja\. Als Leitung einteilen/ }))

        expect(await screen.findByText('Die Person ist für diese Rolle bei der Veranstaltung schon eingeteilt.')).toBeTruthy()
    })

    it('hat keine Spalte vorher', () => {
        renderView(planningOf())

        expect(screen.queryByRole('columnheader', { name: /vorher/ })).toBeNull()
    })

    it('zeigt die Warnung beim Einteilen trotz nein', async () => {
        const warned = planningOf({
            assignments: [{ eventId: 'e1', personId: 'ben', roleId: 'r-lead' }],
            warnings: [
                { type: 'ASSIGNED_DESPITE_UNAVAILABLE', eventId: 'e1', roleId: 'r-lead', personId: 'ben' },
                { type: 'ASSIGNED_WITHOUT_MATCHING_ROLE', eventId: 'e1', roleId: 'r-lead', personId: 'ben' },
            ],
        })
        server.use(
            http.post(`${baseUrl}/events/e1/assignments`, () => HttpResponse.json({ eventId: 'e1', personId: 'ben', roleId: 'r-lead' })),
            http.get(`${baseUrl}/availability-requests/req/planning`, () => HttpResponse.json(warned))
        )
        renderView(planningOf())

        fireEvent.click(screen.getByRole('button', { name: /Ben Test, .*: Nein/ }))
        fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Leitung' }))

        expect(await screen.findByText(/Leitung: eingeteilt trotz „nein“/)).toBeTruthy()
        expect(screen.getByText(/Leitung: ohne passende Rolle/)).toBeTruthy()
    })

    it('zeigt eine Warnung als Icon mit Text für Screenreader in der Zelle, ohne eigenen Warnungsblock', () => {
        const warned = planningOf({
            assignments: [{ eventId: 'e1', personId: 'ben', roleId: 'r-lead' }],
            warnings: [{ type: 'ASSIGNED_DESPITE_UNAVAILABLE', eventId: 'e1', roleId: 'r-lead', personId: 'ben' }],
        })
        renderView(warned)

        const cell = screen.getByRole('button', { name: /Ben Test, .*: Nein\. Warnung: Leitung: eingeteilt trotz „nein“/ })
        expect(within(cell).getByText('Leitung: eingeteilt trotz „nein“').className).toContain('sr-only')
        expect(cell.querySelector('[title="Leitung: eingeteilt trotz „nein“"]')).toBeTruthy()
        expect(document.querySelectorAll('p.bg-warnung')).toHaveLength(0)
    })

    it('zeigt die Warnung in der Fokus-Leiste an der Person', () => {
        const warned = planningOf({
            assignments: [{ eventId: 'e1', personId: 'ben', roleId: 'r-lead' }],
            warnings: [{ type: 'ASSIGNED_DESPITE_UNAVAILABLE', eventId: 'e1', roleId: 'r-lead', personId: 'ben' }],
        })
        renderView(warned)

        fireEvent.click(screen.getByRole('button', { name: /besetzt|ohne Leitung/ }))

        expect(within(screen.getByRole('region', { name: /Fokus/ })).getByText('Leitung: eingeteilt trotz „nein“')).toBeTruthy()
    })

    it('gibt jeder Zelle dieselbe Größe und kürzt viele Rollen auf einen Zähler', () => {
        const manyRoles = ['r-lead', 'r-piano', 'r-drums', 'r-bass'].map((roleId) => ({ eventId: 'e1', personId: 'anna', roleId }))
        const extraRoles = ['r-drums', 'r-bass'].map((id) => ({ ...piano, id, name: id.slice(2) }))
        render(
            <Einteilungsuebersicht
                initialPlanning={planningOf({ assignments: manyRoles, warnings: [] })}
                roles={[...roles, ...extraRoles]}
                ownRoleIdsByPerson={ownRoleIdsByPerson}
            />
        )

        const sizeOf = (buttonName: RegExp) =>
            screen
                .getByRole('button', { name: buttonName })
                .parentElement?.className.split(' ')
                .filter((className) => /^(h|w)-/.test(className))
        expect(sizeOf(/Anna Test, .*: Ja/)).toEqual(sizeOf(/Clara Test, .*: Offen/))
        expect(screen.getAllByRole('button', { name: /Einteilung Anna Test als .* entfernen/ })).toHaveLength(2)
        expect(screen.getByText('+2')).toBeTruthy()
    })

    it('sortiert die Fokus-Leiste innerhalb von ja nach Einsatzzahl', () => {
        const planning = planningOf({
            persons: [
                person('anna', 'Anna', { availabilities: [{ eventId: 'e1', answer: 'YES' }], assignmentCount: 5 }),
                person('ben', 'Ben', { availabilities: [{ eventId: 'e1', answer: 'YES' }], assignmentCount: 1 }),
                person('clara', 'Clara', { availabilities: [{ eventId: 'e1', answer: 'YES' }], assignmentCount: 3 }),
            ],
        })
        renderView(planning)

        fireEvent.click(screen.getByRole('button', { name: /ohne Leitung/ }))

        const focus = screen.getByRole('region', { name: /Fokus/ })
        const names = within(focus)
            .getAllByRole('listitem')
            .map((item) => item.textContent?.slice(0, 5))
        expect(names).toEqual(['Ben T', 'Clara', 'Anna '])
    })

    it('teilt aus der Fokus-Leiste mit einem Knopf je Rolle ein', async () => {
        let body: unknown
        server.use(
            http.post(`${baseUrl}/events/e1/assignments`, async ({ request }) => {
                body = await request.json()
                return HttpResponse.json({ eventId: 'e1', personId: 'anna', roleId: 'r-lead' })
            }),
            http.get(`${baseUrl}/availability-requests/req/planning`, () => HttpResponse.json(assigned))
        )
        renderView(planningOf())

        fireEvent.click(screen.getByRole('button', { name: /ohne Leitung/ }))
        fireEvent.click(screen.getByRole('button', { name: 'Anna Test als Leitung einteilen' }))

        await waitFor(() => expect(screen.getByRole('button', { name: 'Einteilung von Anna Test als Leitung entfernen' })).toBeTruthy())
        expect(body).toEqual({ personId: 'anna', roleId: 'r-lead' })
    })

    it('zeigt mit dem Filter nur Mitarbeiter mit fehlenden Antworten', () => {
        renderView(planningOf())

        fireEvent.click(screen.getByRole('checkbox', { name: 'nur Mitarbeiter mit fehlenden Antworten' }))

        expect(screen.queryByText('Anna Test')).toBeNull()
        expect(screen.getByText('Ben Test')).toBeTruthy()
        expect(screen.getByText('Clara Test')).toBeTruthy()
    })

    it('markiert eine pausierte Person und lässt sie einteilen', async () => {
        const planning = planningOf({
            persons: [person('anna', 'Anna', { pause: { until: '2026-04-01' }, responseStatus: 'NONE' })],
        })
        server.use(
            http.post(`${baseUrl}/events/e1/assignments`, () => HttpResponse.json({ eventId: 'e1', personId: 'anna', roleId: 'r-lead' })),
            http.get(`${baseUrl}/availability-requests/req/planning`, () => HttpResponse.json(assigned))
        )
        renderView(planning)

        expect(screen.getByText(/pausiert bis .*1\. April 2026/)).toBeTruthy()
        expect(screen.getByRole('button', { name: /Jetzt erinnern \(0 offen\)/ })).toBeTruthy()
        fireEvent.click(screen.getByRole('button', { name: /Anna Test, .*: Offen/ }))
        fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Leitung' }))

        await waitFor(() => expect(screen.getByRole('button', { name: /besetzt/ })).toBeTruthy())
    })

    it('zählt Pausierte weder im Rücklauf noch im Filter für fehlende Antworten', () => {
        const planning = planningOf({
            persons: [person('anna', 'Anna'), person('ben', 'Ben', { pause: {}, responseStatus: 'NONE' })],
        })
        renderView(planning)

        expect(screen.getByText('1 von 1 vollständig')).toBeTruthy()
        fireEvent.click(screen.getByRole('checkbox', { name: 'nur Mitarbeiter mit fehlenden Antworten' }))
        expect(screen.queryByText('Ben Test')).toBeNull()
    })

    it('schließt die Fokus-Leiste wieder', () => {
        renderView(planningOf())

        fireEvent.click(screen.getByRole('button', { name: /ohne Leitung/ }))
        fireEvent.click(within(screen.getByRole('region', { name: /Fokus/ })).getByRole('button', { name: 'Schließen' }))

        expect(screen.queryByRole('region', { name: /Fokus/ })).toBeNull()
    })

    it('zeigt das Ergebnis des Erinnerns je Kanal', async () => {
        server.use(http.post(`${baseUrl}/availability-requests/req/remind`, () => HttpResponse.json({ pushCount: 2, emailCount: 1, manualCount: 1 })))
        renderView(planningOf())

        fireEvent.click(screen.getByRole('button', { name: /Jetzt erinnern \(2 offen\)/ }))

        expect(await screen.findByText('Erinnerung an 3 gesendet (2 Push, 1 E-Mail), 1 ohne Kanal: selbst Bescheid geben')).toBeTruthy()
    })

    it('fragt beim Abschließen nach, danach fehlen Erinnern und Abschließen und Einteilen geht weiter', async () => {
        const closed = { ...assigned, request: { ...assigned.request, closedAt: '2026-03-02T10:00:00' } }
        server.use(
            http.post(`${baseUrl}/availability-requests/req/close`, () => HttpResponse.json(closed.request)),
            http.get(`${baseUrl}/availability-requests/req/planning`, () => HttpResponse.json(closed))
        )
        renderView(planningOf())

        fireEvent.click(screen.getByRole('button', { name: 'Abfrage abschließen' }))
        const dialog = await screen.findByRole('alertdialog')
        expect(within(dialog).getByText('Abfrage abschließen?')).toBeTruthy()
        fireEvent.click(within(dialog).getByRole('button', { name: 'Abfrage abschließen' }))

        expect(await screen.findByText(/Abgeschlossen\. Verfügbarkeiten sind eingefroren/)).toBeTruthy()
        expect(screen.queryByRole('button', { name: /Jetzt erinnern/ })).toBeNull()
        expect(screen.queryByRole('button', { name: 'Abfrage abschließen' })).toBeNull()
        expect(screen.getByRole('button', { name: /Anna Test, .*: Ja/ })).toBeTruthy()
    })

    it('zeigt eine Fehlermeldung, wenn das Einteilen scheitert', async () => {
        server.use(http.post(`${baseUrl}/events/e1/assignments`, () => HttpResponse.json({ status: 409, code: 'DIENSTEINTEILUNG_EXISTIERT_BEREITS' }, { status: 409 })))
        renderView(planningOf())

        fireEvent.click(screen.getByRole('button', { name: /Anna Test, .*: Ja/ }))
        fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Leitung' }))

        expect(await screen.findByText('Die Person ist für diese Rolle bei der Veranstaltung schon eingeteilt.')).toBeTruthy()
    })

    it('nennt einen Kommentar zur Verfügbarkeit im Namen der Zelle', () => {
        renderView(planningOf())

        expect(screen.getByRole('button', { name: /Ben Test, .*: Nein\. Mit Kommentar$/ })).toBeTruthy()
        expect(screen.getByRole('button', { name: /Anna Test, .*: Ja$/ })).toBeTruthy()
    })

    it('benennt die Tabelle für Screenreader', () => {
        renderView(planningOf())

        expect(screen.getByRole('table', { name: 'Einteilung' })).toBeTruthy()
    })

    it('nennt offene Verfügbarkeit, Warnung und fehlende Pflichtrolle als Text', () => {
        renderView(
            planningOf({
                assignments: [{ eventId: 'e1', personId: 'clara', roleId: 'r-piano' }],
                warnings: [
                    { type: 'MANDATORY_ROLE_UNFILLED', eventId: 'e1', roleId: 'r-lead' },
                    { type: 'ASSIGNED_WITHOUT_MATCHING_ROLE', eventId: 'e1', roleId: 'r-piano', personId: 'clara' },
                ],
            })
        )

        expect(screen.getByRole('columnheader', { name: /ohne Leitung/ })).toBeTruthy()
        const cell = screen.getByRole('button', { name: /Clara Test, .*: Offen\. Warnung: Piano: ohne passende Rolle/ })
        expect(within(cell).getByText('Offen')).toBeTruthy()
        expect(within(cell).getByText('Piano: ohne passende Rolle')).toBeTruthy()
    })
})

describe('Einteilungsübersicht, Tastaturfokus', () => {
    it('geht nach dem Abschließen auf die Seitenüberschrift, weil der Knopf verschwindet', async () => {
        const closed = planningOf({ request: { ...planningOf().request, closedAt: '2026-03-02T10:00:00' } })
        server.use(
            http.post(`${baseUrl}/availability-requests/req/close`, () => HttpResponse.json(closed.request)),
            http.get(`${baseUrl}/availability-requests/req/planning`, () => HttpResponse.json(closed))
        )
        renderView(planningOf())

        fireEvent.click(screen.getByRole('button', { name: 'Abfrage abschließen' }))
        fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Abfrage abschließen' }))

        await screen.findByText(/Abgeschlossen\. Verfügbarkeiten sind eingefroren/)
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 })))
    })
})
