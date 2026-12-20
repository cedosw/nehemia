import type { RoleModel } from '@repo/api-client'
import { formatDateWithWeekday } from '@/lib/formatDate'
import { RollenKnoepfe } from './RollenKnoepfe'
import { answerLabels, pauseText, assignedRoleIds, groupedByAnswer, isAssigned, personName, rolesOwnFirst, type Planning, type PlanningEvent } from './planungsansicht'

type Props = {
    planning: Planning
    event: PlanningEvent
    roles: RoleModel[]
    ownRoleIdsByPerson: Record<string, string[]>
    onToggle: (personId: string, role: RoleModel, isAssigned: boolean) => void
    disabled: boolean
}

export function Fokusleiste({ planning, event, roles, ownRoleIdsByPerson, onToggle, disabled }: Props) {
    const ownRoleIdsOf = (personId: string) => new Set(ownRoleIdsByPerson[personId] ?? [])
    const roleNames = new Map(roles.map((role) => [role.id, role.name]))
    const assignedHere = planning.assignments.filter((assignment) => assignment.eventId === event.id)
    const nameOf = (personId: string) => {
        const person = planning.persons.find((candidate) => candidate.id === personId)
        return person ? personName(person) : ''
    }
    return (
        <section className="space-y-3 rounded-lg border border-border bg-card p-4" aria-label={`Fokus ${event.name ?? event.type}`}>
            <h2 className="font-heading text-xl">
                {formatDateWithWeekday(event.startTime)}, {event.name ?? event.type}
            </h2>
            <p className="text-sm">
                <span className="font-medium">Besetzung:</span>{' '}
                {assignedHere.length === 0 ? 'noch niemand eingeteilt' : assignedHere.map((assignment) => `${nameOf(assignment.personId)} (${roleNames.get(assignment.roleId)})`).join(', ')}
            </p>
            {groupedByAnswer(planning, event.id).map(({ answer, persons }) => (
                <div key={answer} className="space-y-1">
                    <h3 className="text-sm font-medium">
                        {answerLabels[answer]} ({persons.length})
                    </h3>
                    <ul className="divide-y divide-border">
                        {persons.map((person) => (
                            <li key={person.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5">
                                <span className="min-w-40 text-sm">
                                    {personName(person)}
                                    {pauseText(person) && <span className="block text-xs text-muted-foreground">{pauseText(person)}</span>}
                                </span>
                                <span className="min-w-24 text-xs text-muted-foreground">{person.assignmentCount} Einsätze</span>
                                <RollenKnoepfe
                                    roles={rolesOwnFirst(roles, ownRoleIdsOf(person.id))}
                                    ownRoleIds={ownRoleIdsOf(person.id)}
                                    assignedRoleIds={assignedRoleIds(planning, event.id, person.id)}
                                    labelFor={(role) =>
                                        isAssigned(planning, event.id, person.id, role.id) ? `Einteilung von ${personName(person)} als ${role.name} entfernen` : `${personName(person)} als ${role.name} einteilen`
                                    }
                                    onToggle={(role, assigned) => onToggle(person.id, role, assigned)}
                                    disabled={disabled}
                                />
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
        </section>
    )
}
