import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, vi } from 'vitest'
import { baseUrl, event } from '@/test/apiFixtures'
import { server } from '@/test/server'
import { stubApi, useWindowWidth } from './kalenderTestHelfer'
import { stubLayout } from './zieheTestHelfer'

export const service = event('e1', '2027-01-17T10:00:00', { name: 'Familiengottesdienst', location: 'Gemeindesaal', assignedPersonCount: 4 })
export const serviceButton = () => screen.getByRole('button', { name: /^Familiengottesdienst/ })
export const serviceName = () => serviceButton().getAttribute('aria-label')

// dnd-kit schluckt Klicks noch 50 ms nach dem Ziehen.
export const untilClicksArriveAgain = () => new Promise((resolve) => setTimeout(resolve, 60))

/** Ein breites Fenster mit genau einer gespeicherten Veranstaltung, die sich per `PUT` ändern lässt. */
export function setUpDragScenario() {
    const backend = { stored: service, savedBodies: [] as unknown[] }

    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(new Date('2027-01-10T12:00:00Z'))
        window.localStorage.clear()
        useWindowWidth('breit')
        stubLayout()
        backend.stored = service
        backend.savedBodies = []
        stubApi()
        server.use(
            http.get(`${baseUrl}/events`, () => HttpResponse.json([backend.stored])),
            http.put(`${baseUrl}/events/e1`, async ({ request }) => {
                const body = (await request.json()) as { startTime: string; endTime: string }
                backend.savedBodies.push(body)
                backend.stored = { ...backend.stored, startTime: body.startTime, endTime: body.endTime }
                return HttpResponse.json(backend.stored)
            })
        )
    })

    afterEach(async () => {
        await untilClicksArriveAgain()
        vi.useRealTimers()
        vi.unstubAllGlobals()
        vi.restoreAllMocks()
    })

    return backend
}
