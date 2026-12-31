import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { expect, vi } from 'vitest'
import { baseUrl, eventType } from '@/test/apiFixtures'
import { setServerSideRender } from '@/test/fakeNavigation'
import { server } from '@/test/server'
import VeranstaltungenPage from './page'

export const eventTypes = [
    eventType('t-gottesdienst', 'Gottesdienst', { isDefault: true }),
    eventType('t-konzert', 'Konzert', { color: 'TON' }),
    eventType('t-alt', 'Freizeit', { isArchived: true }),
    eventType('t-gebet', 'Gebet', { isArchived: true }),
]

export const loadedPeriods: string[] = []

export function stubApi({ events = [], mayManageUsers = false }: { events?: unknown[]; mayManageUsers?: boolean } = {}) {
    loadedPeriods.length = 0
    server.use(
        http.get(`${baseUrl}/event-types`, () => HttpResponse.json(eventTypes)),
        http.get(`${baseUrl}/users/current`, () => HttpResponse.json({ mayManageUsers })),
        http.get(`${baseUrl}/events`, ({ request }) => {
            const query = new URL(request.url).searchParams
            loadedPeriods.push(`${query.get('from')} ${query.get('to')}`)
            return HttpResponse.json(events)
        })
    )
}

export function useWindowWidth(width: 'breit' | 'schmal') {
    vi.stubGlobal('matchMedia', () => ({ matches: width === 'schmal', addEventListener: () => {}, removeEventListener: () => {} }))
}

function renderPage() {
    const searchParams = Object.fromEntries(new URLSearchParams(window.location.search))
    return VeranstaltungenPage({ params: Promise.resolve({}), searchParams: Promise.resolve(searchParams) } as PageProps<'/veranstaltungen'>)
}

export async function openCalendar(url = '/veranstaltungen') {
    window.history.replaceState(null, '', url)
    const view = render(await renderPage())
    setServerSideRender(async () => view.rerender(await renderPage()))
    return view
}

export const address = () => `${window.location.pathname}${window.location.search}`

export const title = () => screen.getByRole('heading', { level: 1 }).textContent

export const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))

export const fillIn = (label: string, text: string) => fireEvent.change(screen.getByLabelText(label), { target: { value: text } })

export const waitForTitle = (text: string) => waitFor(() => expect(title()).toBe(text))
