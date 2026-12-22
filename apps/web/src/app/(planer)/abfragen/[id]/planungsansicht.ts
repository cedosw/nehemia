import type { AvailabilityPlanningModel, RoleModel } from '@repo/api-client'
import { Hand, Mail, Smartphone } from 'lucide-react'
import { formatDateWithWeekday } from '@/lib/formatDate'

export type Planning = AvailabilityPlanningModel
export type PlanningPerson = Planning['persons'][number]
export type PlanningEvent = Planning['events'][number]
export type Answer = 'YES' | 'IF_NEEDED' | 'NO' | 'OPEN'

export const answerOptions: { answer: Answer; label: string; className: string }[] = [
    { answer: 'YES', label: 'Ja', className: 'bg-verfuegbar-ja text-verfuegbar-ja-foreground' },
    { answer: 'IF_NEEDED', label: 'Wenn nötig', className: 'bg-verfuegbar-wenn-noetig text-verfuegbar-wenn-noetig-foreground' },
    { answer: 'OPEN', label: 'Offen', className: 'bg-muted text-muted-foreground' },
    { answer: 'NO', label: 'Nein', className: 'bg-verfuegbar-nein text-verfuegbar-nein-foreground' },
]

export function answerOption(answer: Answer) {
    return answerOptions.find((option) => option.answer === answer)!
}

export function answerOf(person: PlanningPerson, eventId: string): Answer {
    return person.availabilities.find((availability) => availability.eventId === eventId)?.answer ?? 'OPEN'
}

export function commentOf(person: PlanningPerson, eventId: string) {
    return person.availabilities.find((availability) => availability.eventId === eventId)?.comment ?? null
}

export function eventTitle(event: PlanningEvent) {
    return event.name ?? event.type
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

export function isMissingAnswer(person: PlanningPerson) {
    return !person.pause && person.responseStatus !== 'COMPLETE'
}

export function personsToRemind(planning: Planning) {
    return planning.persons.filter(isMissingAnswer)
}

export function personsAsked(planning: Planning) {
    return planning.persons.filter((person) => !person.pause)
}

export function completeCount(planning: Planning) {
    return personsAsked(planning).filter((person) => person.responseStatus === 'COMPLETE').length
}

export function ownRoleIdsOf(ownRoleIdsByPerson: Record<string, string[]>, personId: string) {
    return new Set(ownRoleIdsByPerson[personId] ?? [])
}

export function roleNamesById(roles: RoleModel[]) {
    return new Map(roles.map((role) => [role.id, role.name]))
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
    return answerOptions.map(({ answer }) => ({
        answer,
        persons: planning.persons
            .filter((person) => answerOf(person, eventId) === answer)
            .sort((first, second) => first.assignmentCount - second.assignmentCount || personName(first).localeCompare(personName(second), 'de')),
    }))
}

export function reminderResultText(result: { pushCount: number; emailCount: number; manualCount: number }) {
    const sentCount = result.pushCount + result.emailCount
    return `Erinnerung an ${sentCount} gesendet (${result.pushCount} Push, ${result.emailCount} E-Mail), ${result.manualCount} ohne Kanal: selbst Bescheid geben`
}

export const channelSigns = {
    PUSH: { Icon: Smartphone, explanation: 'Push: bekommt Abfrage und Erinnerung als Push in der App' },
    EMAIL: { Icon: Mail, explanation: 'E-Mail: bekommt Abfrage und Erinnerung per E-Mail' },
    MANUAL: { Icon: Hand, explanation: 'Manuell: du gibst den persönlichen Link selbst weiter' },
} as const

export const responseStatusLabels = { COMPLETE: 'vollständig', INCOMPLETE: 'unvollständig', NONE: 'keine Antwort' } as const
