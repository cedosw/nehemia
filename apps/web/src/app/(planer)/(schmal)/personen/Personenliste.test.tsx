import type { PersonModel } from '@repo/api-client'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { person } from '@/test/apiFixtures'
import { Personenliste } from './Personenliste'
import type { LinkStatus, Personenkanal } from './personenkanal'

const musik = { id: 'm1', name: 'Musik' }
const kaffee = { id: 'm2', name: 'Kaffee' }
const anna = person('p1', 'Anna', 'Muster', {
    emailAddresses: ['anna@example.org'],
    roles: [
        { id: 'r1', name: 'Piano', ministry: musik },
        { id: 'r3', name: 'Theke', ministry: kaffee },
        { id: 'r2', name: 'Gesang', ministry: musik },
    ],
}) as unknown as PersonModel
const ben = person('p2', 'Ben', 'Beispiel', { pause: { until: '2026-12-24' } }) as unknown as PersonModel
const clara = person('p3', 'Clara', 'Probe', { pause: { until: null } }) as unknown as PersonModel

function renderList(persons: PersonModel[], linkStatuses: Record<string, LinkStatus> = {}, channels: Record<string, Personenkanal> = {}) {
    render(<Personenliste persons={persons} linkStatuses={linkStatuses} channels={channels} />)
}

function cellsOf(name: string) {
    const row = screen.getByRole('rowheader', { name: new RegExp(name) }).closest('tr') as HTMLElement
    const [roles, channel, link] = within(row).getAllByRole('cell')
    return { nameCell: within(row).getByRole('rowheader'), roles, channel, link }
}

describe('Personenliste', () => {
    it('ist eine Tabelle mit den Spalten Name, Bereiche und Rollen, Kanal und Persönlicher Link', () => {
        renderList([ben, anna])

        const table = screen.getByRole('table', { name: 'Personen' })
        expect(within(table).getAllByRole('columnheader').map((header) => header.textContent)).toEqual(['Name', 'Bereiche und Rollen', 'Kanal', 'Persönlicher Link'])
        expect(within(table).getAllByRole('rowheader').map((header) => within(header).getByRole('link').textContent)).toEqual(['Anna Muster', 'Ben Beispiel'])
        expect(within(table).getByRole('link', { name: 'Anna Muster' }).getAttribute('href')).toBe('/personen/p1')
    })

    it('zeigt eine Person mit mehreren Bereichen mit den Rollen hinter dem Bereich', () => {
        renderList([anna])

        const { nameCell, roles } = cellsOf('Anna Muster')
        expect(nameCell.textContent).toContain('anna@example.org')
        expect(roles.textContent).toBe('MusikPianoGesangKaffeeTheke')
    })

    it('nennt bei einer Person ohne E-Mail-Adresse, dass keine da ist', () => {
        renderList([ben])

        expect(cellsOf('Ben Beispiel').nameCell.textContent).toContain('keine E-Mail-Adresse')
    })

    it('zeigt die Initialen nur als Schmuck', () => {
        renderList([anna])

        expect(screen.getByText('AM').getAttribute('aria-hidden')).toBe('true')
        expect(screen.getByRole('rowheader', { name: /^Anna Muster/ })).toBeTruthy()
    })

    it('markiert pausierte Personen mit Datum und ohne', () => {
        renderList([ben, clara])

        expect(within(cellsOf('Ben Beispiel').roles).getByText('pausiert bis Do., 24. Dezember 2026')).toBeTruthy()
        expect(within(cellsOf('Clara Probe').roles).getByText('pausiert')).toBeTruthy()
    })

    it('zeigt den Status des persönlichen Links als Text', () => {
        renderList([anna, ben, clara], { p1: 'gueltig', p2: 'keiner', p3: 'unbekannt' })

        expect(within(cellsOf('Anna Muster').link).getByText('Gültig')).toBeTruthy()
        expect(within(cellsOf('Ben Beispiel').link).getByText('Kein Link')).toBeTruthy()
        expect(within(cellsOf('Clara Probe').link).getByText('Unbekannt')).toBeTruthy()
    })

    it('zeigt den Kanal je Person als Text: App, E-Mail, manuell oder unbekannt', () => {
        const dora = person('p4', 'Dora', 'Test') as unknown as PersonModel
        renderList([anna, ben, clara, dora], {}, { p1: 'email', p2: 'app', p3: 'manuell' })

        expect(within(cellsOf('Anna Muster').channel).getByText('E-Mail')).toBeTruthy()
        expect(within(cellsOf('Ben Beispiel').channel).getByText('App')).toBeTruthy()
        expect(within(cellsOf('Clara Probe').channel).getByText('manuell')).toBeTruthy()
        expect(within(cellsOf('Dora Test').channel).getByText('Unbekannt')).toBeTruthy()
    })

    it('sucht nach Name und zeigt ohne Treffer den leeren Zustand', () => {
        renderList([anna, ben])

        fireEvent.change(screen.getByLabelText('Nach Name suchen'), { target: { value: 'bei' } })

        expect(screen.queryByRole('link', { name: 'Anna Muster' })).toBeNull()
        expect(screen.getByRole('link', { name: 'Ben Beispiel' })).toBeTruthy()

        fireEvent.change(screen.getByLabelText('Nach Name suchen'), { target: { value: 'xyz' } })

        expect(screen.queryByRole('table')).toBeNull()
        expect(screen.getByText('Keine Personen gefunden.')).toBeTruthy()
    })

    it('meldet beim Suchen die Zahl der Treffer als Status', () => {
        renderList([anna, ben])
        const status = screen.getByRole('status')
        expect(status.textContent).toBe('')

        for (const [search, message] of [
            ['bei', '1 Treffer'],
            ['e', '2 Treffer'],
            ['xyz', '0 Treffer'],
            ['', ''],
        ]) {
            fireEvent.change(screen.getByLabelText('Nach Name suchen'), { target: { value: search } })
            expect(status.textContent).toBe(message)
        }
    })

    it('zeigt ohne Personen den leeren Zustand', () => {
        renderList([])

        expect(screen.getByText('Noch keine Personen.')).toBeTruthy()
    })
})
