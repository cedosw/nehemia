import { fireEvent, render, screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { baseUrl, problem } from '@/test/apiFixtures'
import { server } from '@/test/server'
import { Geraeteabschnitt } from './Geraeteabschnitt'

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/auth', () => ({ auth: async () => ({ accessToken: 'token' }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))

vi.stubEnv('API_URL', 'http://api.test')

const pixel = { id: 'd1', name: 'Pixel 9', createdAt: '2026-03-01T10:00:00Z', lastSeenAt: '2026-03-05T18:30:00Z', isPushAllowed: true }
const iphone = { id: 'd2', name: 'iPhone', createdAt: '2026-02-01T10:00:00Z', lastSeenAt: '2026-02-02T08:00:00Z', isPushAllowed: false }

describe('Geraeteabschnitt', () => {
    it('zeigt Geräte mit zuletzt gesehen und Push-Erlaubnis', () => {
        render(<Geraeteabschnitt personId="p1" initialDevices={[pixel, iphone]} />)

        const pixelRow = screen.getByText('Pixel 9').closest('li') as HTMLElement
        expect(within(pixelRow).getByText('Zuletzt gesehen: Do., 5. März 2026, 19:30 Uhr')).toBeTruthy()
        expect(within(pixelRow).getByText('Angelegt: So., 1. März 2026, 11:00 Uhr')).toBeTruthy()
        expect(within(pixelRow).getByText('Push erlaubt: ja')).toBeTruthy()
        expect(within(screen.getByText('iPhone').closest('li') as HTMLElement).getByText('Push erlaubt: nein')).toBeTruthy()
    })

    it('sagt, dass noch keine App verbunden ist', () => {
        render(<Geraeteabschnitt personId="p1" initialDevices={[]} />)

        expect(screen.getByText('Noch keine App verbunden.')).toBeTruthy()
    })

    it('fragt vor „Widerrufen“ nach und entfernt das Gerät danach', async () => {
        const revoked: string[] = []
        server.use(
            http.delete(`${baseUrl}/persons/p1/devices/:deviceId`, ({ params }) => {
                revoked.push(String(params.deviceId))
                return HttpResponse.json({ isRevoked: true })
            })
        )
        render(<Geraeteabschnitt personId="p1" initialDevices={[pixel, iphone]} />)

        fireEvent.click(within(screen.getByText('Pixel 9').closest('li') as HTMLElement).getByRole('button', { name: 'Widerrufen' }))
        expect(revoked).toEqual([])
        fireEvent.click(screen.getAllByRole('button', { name: 'Widerrufen' }).at(-1) as HTMLElement)

        await vi.waitFor(() => expect(screen.queryByText('Pixel 9')).toBeNull())
        expect(revoked).toEqual(['d1'])
        expect(screen.getByText('iPhone')).toBeTruthy()
    })

    it('behält das Gerät und zeigt den Fehler, wenn der Widerruf scheitert', async () => {
        server.use(http.delete(`${baseUrl}/persons/p1/devices/d1`, () => problem(404, 'NICHT_GEFUNDEN')))
        render(<Geraeteabschnitt personId="p1" initialDevices={[pixel]} />)

        fireEvent.click(screen.getByRole('button', { name: 'Widerrufen' }))
        fireEvent.click(screen.getAllByRole('button', { name: 'Widerrufen' }).at(-1) as HTMLElement)

        expect(await screen.findByText('Der Eintrag wurde nicht gefunden.')).toBeTruthy()
        expect(screen.getByText('Pixel 9')).toBeTruthy()
    })
})

describe('Geraeteabschnitt, Tastaturfokus', () => {
    it('geht nach dem Widerrufen auf den Abschnitt „Geräte“, weil der Knopf verschwindet', async () => {
        server.use(http.delete(`${baseUrl}/persons/p1/devices/d1`, () => HttpResponse.json({ isRevoked: true })))
        render(<Geraeteabschnitt personId="p1" initialDevices={[pixel]} />)

        fireEvent.click(screen.getByRole('button', { name: 'Widerrufen' }))
        fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Widerrufen' }))

        await vi.waitFor(() => expect(screen.queryByText('Pixel 9')).toBeNull())
        await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Geräte' })))
    })

    it('geht nach dem Abbrechen zurück auf den Knopf', async () => {
        render(<Geraeteabschnitt personId="p1" initialDevices={[pixel]} />)
        const trigger = screen.getByRole('button', { name: 'Widerrufen' })
        trigger.focus()

        fireEvent.click(trigger)
        fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Abbrechen' }))

        await vi.waitFor(() => expect(document.activeElement).toBe(trigger))
    })
})
