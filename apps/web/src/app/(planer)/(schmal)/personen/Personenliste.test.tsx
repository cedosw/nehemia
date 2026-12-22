import type { PersonModel } from '@repo/api-client'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { person } from '@/test/apiFixtures'
import { Personenliste } from './Personenliste'

const musik = { id: 'm1', name: 'Musik' }
const anna = person('p1', 'Anna', 'Muster', {
    emailAddresses: ['anna@example.org'],
    roles: [
        { id: 'r1', name: 'Piano', ministry: musik },
        { id: 'r2', name: 'Gesang', ministry: musik },
    ],
}) as unknown as PersonModel
const ben = person('p2', 'Ben', 'Beispiel', { pause: { until: '2026-12-24' } }) as unknown as PersonModel
const clara = person('p3', 'Clara', 'Probe', { pause: { until: null } }) as unknown as PersonModel

describe('Personenliste', () => {
    it('zeigt Name, E-Mail, Rollen nach Bereich und den Status des Links', () => {
        render(<Personenliste persons={[anna, ben]} linkStatuses={{ p1: 'gueltig', p2: 'keiner' }} channels={{}} />)

        const annaRow = screen.getByRole('link', { name: 'Anna Muster' }).closest('li') as HTMLElement
        expect(within(annaRow).getByText('anna@example.org')).toBeTruthy()
        expect(within(annaRow).getByText('Musik: Piano, Gesang')).toBeTruthy()
        expect(within(annaRow).getByText('Link gültig')).toBeTruthy()
        const benRow = screen.getByRole('link', { name: 'Ben Beispiel' }).closest('li') as HTMLElement
        expect(within(benRow).getByText('Kein Link')).toBeTruthy()
    })

    it('markiert pausierte Personen mit Datum und ohne', () => {
        render(<Personenliste persons={[ben, clara]} linkStatuses={{}} channels={{}} />)

        expect(screen.getByText('pausiert bis 24.12.2026')).toBeTruthy()
        expect(screen.getByText('pausiert')).toBeTruthy()
    })

    it('sucht nach Name', () => {
        render(<Personenliste persons={[anna, ben]} linkStatuses={{}} channels={{}} />)

        fireEvent.change(screen.getByLabelText('Nach Name suchen'), { target: { value: 'bei' } })

        expect(screen.queryByRole('link', { name: 'Anna Muster' })).toBeNull()
        expect(screen.getByRole('link', { name: 'Ben Beispiel' })).toBeTruthy()
    })

    it('zeigt den Kanal je Person: App, E-Mail oder manuell', () => {
        render(<Personenliste persons={[anna, ben, clara]} linkStatuses={{ p1: 'gueltig', p2: 'gueltig', p3: 'gueltig' }} channels={{ p1: 'email', p2: 'app', p3: 'manuell' }} />)

        const channelOf = (name: string) => within(screen.getByRole('link', { name }).closest('li') as HTMLElement).getByRole('img').getAttribute('aria-label')
        expect(channelOf('Anna Muster')).toBe('Kanal: E-Mail')
        expect(channelOf('Ben Beispiel')).toBe('Kanal: App')
        expect(channelOf('Clara Probe')).toBe('Kanal: manuell')
    })
})
