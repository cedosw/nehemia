import { HttpResponse } from 'msw'

export const baseUrl = 'http://api.test/api/v1'

export function event(id: string, startTime: string, overrides: Record<string, unknown> = {}) {
    return {
        id,
        name: null,
        type: { id: 't-gottesdienst', name: 'Gottesdienst', color: 'SALBEI' as const },
        startTime,
        endTime: `${startTime.slice(0, 11)}11:30:00`,
        location: null,
        description: null,
        sequence: null,
        assignedPersonCount: 0,
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
        ...overrides,
    }
}

export function eventType(id: string, name: string, overrides: Record<string, unknown> = {}) {
    return { id, name, color: 'SALBEI' as const, isDefault: false, isArchived: false, eventCount: 0, ...overrides }
}

export function problem(status: number, code: string) {
    return HttpResponse.json({ type: 'about:blank', title: 'Fehler', status, detail: 'Fehler', code }, { status, headers: { 'Content-Type': 'application/problem+json' } })
}

export function person(id: string, firstName: string, lastName: string, overrides: Record<string, unknown> = {}) {
    return {
        id,
        isMember: false,
        firstName,
        lastName,
        emailAddresses: [],
        phoneNumbers: [],
        attributes: {},
        roles: [],
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
        ...overrides,
    }
}
