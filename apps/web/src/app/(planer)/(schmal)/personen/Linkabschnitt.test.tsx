import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QRCodeSVG } from 'qrcode.react'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { baseUrl, problem } from '@/test/apiFixtures'
import { server } from '@/test/server'
import { Linkabschnitt } from './Linkabschnitt'

const notification = { id: 'n1', personId: 'p1', kind: 'PERSONAL_LINK', channel: 'EMAIL', result: 'SENT', createdAt: '2026-01-01T00:00:00Z' }

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/auth', () => ({ auth: async () => ({ accessToken: 'token' }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))

vi.stubEnv('API_URL', 'http://api.test')

const url = 'https://nehemia.test/l/abc'
const link = { url, createdAt: '2026-01-01T00:00:00Z' }

describe('Linkabschnitt', () => {
    afterEach(() => vi.unstubAllGlobals())

    it('erzeugt den Link und zeigt ihn', async () => {
        server.use(http.post(`${baseUrl}/persons/p1/personal-link`, () => HttpResponse.json(link)))
        render(<Linkabschnitt personId="p1" hasEmailAddress initialLink={undefined} />)

        fireEvent.click(screen.getByRole('button', { name: 'Link erzeugen' }))

        expect(((await screen.findByRole('textbox', { name: 'Persönlicher Link' })) as HTMLInputElement).value).toBe(url)
    })

    it('legt den Link beim Kopieren in die Zwischenablage', async () => {
        const writeText = vi.fn().mockResolvedValue(undefined)
        vi.stubGlobal('navigator', { clipboard: { writeText } })
        render(<Linkabschnitt personId="p1" hasEmailAddress initialLink={link} />)

        fireEvent.click(screen.getByRole('button', { name: 'Kopieren' }))

        await waitFor(() => expect(writeText).toHaveBeenCalledWith(url))
        expect(await screen.findByText('Link kopiert.')).toBeTruthy()
    })

    it('zeigt einen QR-Code mit genau dem Link', () => {
        const expected = render(<QRCodeSVG value={url} size={320} fgColor="currentColor" bgColor="transparent" />).container.innerHTML
        render(<Linkabschnitt personId="p1" hasEmailAddress initialLink={link} />)

        fireEvent.click(screen.getByRole('button', { name: 'QR-Code' }))

        const shown = screen.getByRole('img', { name: 'QR-Code des persönlichen Links' })
        expect(shown.innerHTML).toBe(new DOMParser().parseFromString(expected, 'text/html').querySelector('svg')?.innerHTML)
    })

    it('fragt vor „Neuer Link“ nach und ersetzt den Link erst nach der Bestätigung', async () => {
        let created = 0
        server.use(
            http.post(`${baseUrl}/persons/p1/personal-link`, () => {
                created += 1
                return HttpResponse.json({ ...link, url: 'https://nehemia.test/l/neu' })
            })
        )
        render(<Linkabschnitt personId="p1" hasEmailAddress initialLink={link} />)

        fireEvent.click(screen.getByRole('button', { name: 'Neuer Link' }))
        expect(screen.getByText('Der alte Link wird ungültig.')).toBeTruthy()
        expect(created).toBe(0)
        fireEvent.click(screen.getAllByRole('button', { name: 'Neuer Link' }).at(-1) as HTMLElement)

        expect(await screen.findByDisplayValue('https://nehemia.test/l/neu')).toBeTruthy()
    })

    it('sendet signOutDevices=true, wenn „Auch alle Geräte abmelden“ angehakt ist', async () => {
        const queries: string[] = []
        server.use(
            http.post(`${baseUrl}/persons/p1/personal-link`, ({ request }) => {
                queries.push(new URL(request.url).search)
                return HttpResponse.json(link)
            })
        )
        render(<Linkabschnitt personId="p1" hasEmailAddress initialLink={link} />)

        fireEvent.click(screen.getByRole('button', { name: 'Neuer Link' }))
        fireEvent.click(screen.getByRole('checkbox', { name: 'Auch alle Geräte abmelden' }))
        fireEvent.click(screen.getAllByRole('button', { name: 'Neuer Link' }).at(-1) as HTMLElement)

        await waitFor(() => expect(queries).toEqual(['?signOutDevices=true']))
    })

    it('setzt das Häkchen nach „Abbrechen“ zurück', async () => {
        const queries: string[] = []
        server.use(
            http.post(`${baseUrl}/persons/p1/personal-link`, ({ request }) => {
                queries.push(new URL(request.url).search)
                return HttpResponse.json(link)
            })
        )
        render(<Linkabschnitt personId="p1" hasEmailAddress initialLink={link} />)

        fireEvent.click(screen.getByRole('button', { name: 'Neuer Link' }))
        fireEvent.click(screen.getByRole('checkbox', { name: 'Auch alle Geräte abmelden' }))
        fireEvent.click(screen.getByRole('button', { name: 'Abbrechen' }))
        await waitFor(() => expect(screen.queryByRole('checkbox')).toBeNull())
        fireEvent.click(screen.getByRole('button', { name: 'Neuer Link' }))
        fireEvent.click(screen.getAllByRole('button', { name: 'Neuer Link' }).at(-1) as HTMLElement)

        await waitFor(() => expect(queries).toEqual(['']))
    })

    it('sendet ohne Häkchen kein signOutDevices', async () => {
        const queries: string[] = []
        server.use(
            http.post(`${baseUrl}/persons/p1/personal-link`, ({ request }) => {
                queries.push(new URL(request.url).search)
                return HttpResponse.json(link)
            })
        )
        render(<Linkabschnitt personId="p1" hasEmailAddress initialLink={link} />)

        fireEvent.click(screen.getByRole('button', { name: 'Neuer Link' }))
        fireEvent.click(screen.getAllByRole('button', { name: 'Neuer Link' }).at(-1) as HTMLElement)

        await waitFor(() => expect(queries).toEqual(['']))
    })

    it('fragt vor „Widerrufen“ nach und zeigt danach „Link erzeugen“', async () => {
        let revoked = 0
        server.use(
            http.delete(`${baseUrl}/persons/p1/personal-link`, () => {
                revoked += 1
                return HttpResponse.json({ isRevoked: true })
            })
        )
        render(<Linkabschnitt personId="p1" hasEmailAddress initialLink={link} />)

        fireEvent.click(screen.getByRole('button', { name: 'Widerrufen' }))
        expect(revoked).toBe(0)
        fireEvent.click(screen.getAllByRole('button', { name: 'Widerrufen' }).at(-1) as HTMLElement)

        expect(await screen.findByRole('button', { name: 'Link erzeugen' })).toBeTruthy()
        expect(revoked).toBe(1)
    })

    it('bietet „Per E-Mail schicken“ ohne E-Mail-Adresse nicht an', () => {
        render(<Linkabschnitt personId="p1" hasEmailAddress={false} initialLink={link} />)

        expect((screen.getByRole('button', { name: 'Per E-Mail schicken' }) as HTMLButtonElement).disabled).toBe(true)
    })

    it('schickt den Link per E-Mail', async () => {
        server.use(http.post(`${baseUrl}/persons/p1/personal-link/send`, () => HttpResponse.json(notification)))
        render(<Linkabschnitt personId="p1" hasEmailAddress initialLink={link} />)

        fireEvent.click(screen.getByRole('button', { name: 'Per E-Mail schicken' }))

        expect(await screen.findByText('Link per E-Mail geschickt.')).toBeTruthy()
    })

    it('meldet, wenn der Versand fehlschlägt', async () => {
        server.use(http.post(`${baseUrl}/persons/p1/personal-link/send`, () => HttpResponse.json({ ...notification, result: 'FAILED', error: 'SMTP' })))
        render(<Linkabschnitt personId="p1" hasEmailAddress initialLink={link} />)

        fireEvent.click(screen.getByRole('button', { name: 'Per E-Mail schicken' }))

        expect((await screen.findByRole('alert')).textContent).toBe('Die E-Mail ließ sich nicht verschicken.')
    })

    it('zeigt Fehler der API', async () => {
        server.use(http.post(`${baseUrl}/persons/p1/personal-link`, () => problem(404, 'NICHT_GEFUNDEN')))
        render(<Linkabschnitt personId="p1" hasEmailAddress initialLink={undefined} />)

        fireEvent.click(screen.getByRole('button', { name: 'Link erzeugen' }))

        expect((await screen.findByRole('alert')).textContent).toBe('Der Eintrag wurde nicht gefunden.')
    })
})

describe('Linkabschnitt, Tastaturfokus', () => {
    it('geht nach dem Widerrufen auf den Abschnitt, weil der Knopf verschwindet', async () => {
        server.use(http.delete(`${baseUrl}/persons/p1/personal-link`, () => HttpResponse.json({ isRevoked: true })))
        render(<Linkabschnitt personId="p1" hasEmailAddress initialLink={link} />)

        fireEvent.click(screen.getByRole('button', { name: 'Widerrufen' }))
        fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Widerrufen' }))

        await screen.findByRole('button', { name: 'Link erzeugen' })
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Persönlicher Link' })))
    })

    it('bleibt nach „Neuer Link“ beim Knopf', async () => {
        server.use(http.post(`${baseUrl}/persons/p1/personal-link`, () => HttpResponse.json({ ...link, url: 'https://nehemia.test/l/neu' })))
        render(<Linkabschnitt personId="p1" hasEmailAddress initialLink={link} />)
        const trigger = screen.getByRole('button', { name: 'Neuer Link' })
        trigger.focus()

        fireEvent.click(trigger)
        fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Neuer Link' }))

        await screen.findByDisplayValue('https://nehemia.test/l/neu')
        await waitFor(() => expect(document.activeElement).toBe(trigger))
    })
})
