import { listPersons, type PersonModel } from '@repo/api-client'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '@/test/server'

const baseUrl = 'http://api.test'

const maria: PersonModel = {
    id: '6f1f2c3e-8f55-4c1a-9a43-2f6a0a6f0d11',
    status: 'ACTIVE',
    isMember: true,
    gender: 'FEMALE',
    firstName: 'Maria',
    lastName: 'Muster',
    emailAddresses: ['maria@example.org'],
    phoneNumbers: [],
    attributes: {},
    roles: [],
    createdAt: '2026-01-01T10:00:00',
    updatedAt: '2026-01-01T10:00:00',
    address: {
        id: 'a2d4f7a0-0d1c-4b7e-8c35-4a5f1d3b9e22',
        street: 'Hauptstraße',
        streetNo: '1',
        zipCode: '66111',
        city: 'Saarbrücken',
        countryCode: 'DE',
    },
}

describe('API-Client', () => {
    it('lädt die Personen über den Endpunkt der API', async () => {
        server.use(http.get(`${baseUrl}/api/v1/persons`, () => HttpResponse.json([maria])))

        const result = await listPersons({ baseUrl })

        expect(result.data).toEqual([maria])
    })

    it('sendet das Token des Planers als Bearer-Token', async () => {
        let authorization: string | null = null
        server.use(
            http.get(`${baseUrl}/api/v1/persons`, ({ request }) => {
                authorization = request.headers.get('Authorization')
                return HttpResponse.json([])
            }),
        )

        await listPersons({ baseUrl, auth: 'planer-token' })

        expect(authorization).toBe('Bearer planer-token')
    })

    it('verwirft Antworten, die nicht zum Vertrag der API passen', async () => {
        server.use(http.get(`${baseUrl}/api/v1/persons`, () => HttpResponse.json([{ id: maria.id }])))

        await expect(listPersons({ baseUrl, throwOnError: true })).rejects.toThrow()
    })
})
