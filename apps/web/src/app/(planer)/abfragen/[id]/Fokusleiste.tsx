import type { RoleModel } from '@repo/api-client'
import { TriangleAlert } from 'lucide-react'
import { formatDateWithWeekday } from '@/lib/formatDate'
import { Button } from '@/components/ui/button'
import { RollenKnoepfe } from './RollenKnoepfe'
import {
    answerOption,
    eventTitle,
    assignedRoleIds,
    groupedByAnswer,
    isAssigned,
    ownRoleIdsOf,
    pauseText,
    personName,
    roleNamesById,
    warningTextsForCell,
    type Planning,
    type PlanningEvent,
} from './planungsansicht'

type Props = {
    planning: Planning
    event: PlanningEvent
    roles: RoleModel[]
    ownRoleIdsByPerson: Record<string, string[]>
    onToggle: (personId: string, role: RoleModel, isAssigned: boolean) => void
    disabled: boolean
    onClose: () => void
}

export function Fokusleiste({ planning, event, roles, ownRoleIdsByPerson, onToggle, disabled, onClose }: Props) {
    const roleNames = roleNamesById(roles)
    const assignedHere = planning.assignments.filter((assignment) => assignment.eventId === event.id)
    const nameOf = (personId: string) => {
        const person = planning.persons.find((candidate) => candidate.id === personId)
        return person ? personName(person) : ''
    }
    return (
        <section className="space-y-3 rounded-lg border border-border bg-card p-4" aria-label={`Fokus ${eventTitle(event)}`}>
            <div className="flex items-center justify-between gap-2">
                <h2 className="font-heading text-xl">
                    {formatDateWithWeekday(event.startTime)}, {eventTitle(event)}
                </h2>
                <Button type="button" variant="ghost" size="sm" onClick={onClose}>
                    Schließen
                </Button>
            </div>
            <p className="text-sm">
                <span className="font-medium">Team:</span>{' '}
                {assignedHere.length === 0
                    ? 'noch niemand eingeteilt'
                    : assignedHere.map((assignment) => `${nameOf(assignment.personId)} (${roleNames.get(assignment.roleId)})`).join(', ')}
            </p>
            {groupedByAnswer(planning, event.id).map(({ answer, persons }) => (
                <div key={answer} className="space-y-1">
                    <h3 className="text-sm font-medium">
                        {answerOption(answer).label} ({persons.length})
                    </h3>
                    <ul className="divide-y divide-border">
                        {persons.map((person) => {
                            const ownRoleIds = ownRoleIdsOf(ownRoleIdsByPerson, person.id)
                            const pause = pauseText(person)
                            return (
                                <li key={person.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5">
                                    <span className="min-w-40 text-sm">
                                        {personName(person)}
                                        {pause && <span className="block text-xs text-muted-foreground">{pause}</span>}
                                        {warningTextsForCell(planning, event.id, person.id, roleNames).map((warning) => (
                                            <span key={warning} className="flex items-center gap-1 text-xs text-warnung-foreground">
                                                <TriangleAlert className="size-3 shrink-0" aria-hidden="true" />
                                                {warning}
                                            </span>
                                        ))}
                                    </span>
                                    <span className="min-w-24 text-xs text-muted-foreground">{person.assignmentCount} Einsätze</span>
                                    <RollenKnoepfe
                                        roles={roles}
                                        ownRoleIds={ownRoleIds}
                                        assignedRoleIds={assignedRoleIds(planning, event.id, person.id)}
                                        labelFor={(role) =>
                                            isAssigned(planning, event.id, person.id, role.id)
                                                ? `Einteilung von ${personName(person)} als ${role.name} entfernen`
                                                : `${personName(person)} als ${role.name} einteilen`
                                        }
                                        onToggle={(role, assigned) => onToggle(person.id, role, assigned)}
                                        disabled={disabled}
                                    />
                                </li>
                            )
                        })}
                    </ul>
                </div>
            ))}
        </section>
    )
}
