import type { AvailabilityPlanningModel, RoleModel } from '@repo/api-client'
import { formatDateWithWeekday } from '@/lib/formatDate'

export type Planning = AvailabilityPlanningModel
export type PlanningPerson = Planning['persons'][number]
export type PlanningEvent = Planning['events'][number]
export type Answer = 'YES' | 'IF_NEEDED' | 'NO' | 'OPEN'

export const answerLabels: Record<Answer, string> = { YES: 'Ja', IF_NEEDED: 'Wenn nötig', OPEN: 'Offen', NO: 'Nein' }
export const answerOrder: Answer[] = ['YES', 'IF_NEEDED', 'OPEN', 'NO']

export function answerOf(person: PlanningPerson, eventId: string): Answer {
    return person.availabilities.find((availability) => availability.eventId === eventId)?.answer ?? 'OPEN'
}

export function commentOf(person: PlanningPerson, eventId: string) {
    return person.availabilities.find((availability) => availability.eventId === eventId)?.comment ?? null
}

export function personName(person: PlanningPerson) {
    return `${person.firstName} ${person.lastName}`
}

export function pauseText(person: PlanningPerson) {
    if (!person.pause) {
        return null
    }
    return person.pause.until ? `pausiert bis ${formatDateWithWeekday(`${person.pause.until}T00:00`)}` : 'pausiert'
}

export function eventsByStart(planning: Planning) {
    return [...planning.events].sort((first, second) => first.startTime.localeCompare(second.startTime))
}

export function personsByName(planning: Planning) {
    return [...planning.persons].sort((first, second) => personName(first).localeCompare(personName(second), 'de'))
}

export function personsToRemind(planning: Planning) {
    return planning.persons.filter((person) => person.responseStatus !== 'COMPLETE' && !person.pause)
}

export function completeCount(planning: Planning) {
    return planning.persons.filter((person) => person.responseStatus === 'COMPLETE').length
}

export function roleAbbreviations(roles: RoleModel[]): Map<string, string> {
    const abbreviations = new Map<string, string>()
    for (const role of roles) {
        let length = Math.min(2, role.name.length)
        const isTaken = (candidate: string) => roles.some((other) => other.id !== role.id && other.name.toLowerCase().startsWith(candidate.toLowerCase()))
        while (length < role.name.length && isTaken(role.name.slice(0, length))) {
            length += 1
        }
        abbreviations.set(role.id, role.name.slice(0, length))
    }
    return abbreviations
}

export function rolesOwnFirst(roles: RoleModel[], ownRoleIds: Set<string>) {
    return [...roles].sort((first, second) => Number(ownRoleIds.has(second.id)) - Number(ownRoleIds.has(first.id)))
}

export function isAssigned(planning: Planning, eventId: string, personId: string, roleId: string) {
    return planning.assignments.some((assignment) => assignment.eventId === eventId && assignment.personId === personId && assignment.roleId === roleId)
}

export function assignedRoleIds(planning: Planning, eventId: string, personId: string) {
    return planning.assignments.filter((assignment) => assignment.eventId === eventId && assignment.personId === personId).map((assignment) => assignment.roleId)
}

export function unfilledMandatoryRoleIds(planning: Planning, eventId: string) {
    return planning.warnings.filter((warning) => warning.type === 'MANDATORY_ROLE_UNFILLED' && warning.eventId === eventId).map((warning) => warning.roleId)
}

export function warningTextsForCell(planning: Planning, eventId: string, personId: string, roleNames: Map<string, string>) {
    return planning.warnings
        .filter((warning) => warning.eventId === eventId && warning.personId === personId)
        .map((warning) => {
            const roleName = roleNames.get(warning.roleId) ?? 'Rolle'
            return warning.type === 'ASSIGNED_DESPITE_UNAVAILABLE' ? `${roleName}: eingeteilt trotz „nein“` : `${roleName}: ohne passende Rolle`
        })
}

export function groupedByAnswer(planning: Planning, eventId: string): { answer: Answer; persons: PlanningPerson[] }[] {
    return answerOrder.map((answer) => ({
        answer,
        persons: planning.persons
            .filter((person) => answerOf(person, eventId) === answer)
            .sort((first, second) => first.assignmentCount - second.assignmentCount || personName(first).localeCompare(personName(second), 'de')),
    }))
}

export function reminderResultText(result: { emailCount: number; manualCount: number }) {
    return `Erinnerung an ${result.emailCount} gesendet (${result.emailCount} E-Mail), ${result.manualCount} ohne Kanal: selbst Bescheid geben`
}

export const channelSigns = {
    EMAIL: { sign: '✉', explanation: 'E-Mail: bekommt Abfrage und Erinnerung per E-Mail' },
    MANUAL: { sign: '✋', explanation: 'Manuell: du gibst den persönlichen Link selbst weiter' },
} as const

export const responseStatusLabels = { COMPLETE: 'vollständig', INCOMPLETE: 'unvollständig', NONE: 'keine Antwort' } as const
