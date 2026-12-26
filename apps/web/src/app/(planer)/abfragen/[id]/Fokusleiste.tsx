import type { RoleModel } from '@repo/api-client'
import { TriangleAlert } from 'lucide-react'
import { formatDateWithWeekday } from '@/lib/formatDate'
import { AvailabilityTag } from '@repo/ui/components/AvailabilityTile'
import { Chip } from '@repo/ui/components/Chip'
import { Button } from '@repo/ui/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@repo/ui/components/ui/card'
import { RollenKnoepfe } from './RollenKnoepfe'
import {
    answerOption,
    eventTitle,
    assignedRoleIds,
    groupedByAnswer,
    isAssigned,
    ownRoleIdsOf,
    personName,
    roleNamesById,
    warningTextsForCell,
    type Planning,
    type PlanningEvent,
} from './planungsansicht'
import { pauseText } from '@/lib/pauseText'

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
        <section aria-label={`Fokus ${eventTitle(event)}`}>
            <Card>
                <CardHeader>
                    <CardTitle>
                        {formatDateWithWeekday(event.startTime)}, {eventTitle(event)}
                    </CardTitle>
                    <CardAction>
                        <Button type="button" variant="ghost" size="sm" onClick={onClose}>
                            Schließen
                        </Button>
                    </CardAction>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p>
                        <span className="font-medium">Team:</span>{' '}
                        {assignedHere.length === 0
                            ? 'noch niemand eingeteilt'
                            : assignedHere.map((assignment) => `${nameOf(assignment.personId)} (${roleNames.get(assignment.roleId)})`).join(', ')}
                    </p>
                    {groupedByAnswer(planning, event.id).map(({ answer, persons }) => (
                        <div key={answer} className="space-y-1">
                            <h3 className="font-medium">
                                <AvailabilityTag tone={answerOption(answer).tone}>
                                    {answerOption(answer).label} ({persons.length})
                                </AvailabilityTag>
                            </h3>
                            <ul className="divide-y divide-border">
                                {persons.map((person) => {
                                    const ownRoleIds = ownRoleIdsOf(ownRoleIdsByPerson, person.id)
                                    const pause = person.pause && pauseText(person.pause)
                                    return (
                                        <li key={person.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                                            <span className="flex min-w-40 flex-col items-start gap-1 wrap-anywhere md:w-56 md:shrink-0">
                                                <span className="font-medium">{personName(person)}</span>
                                                {pause && <span className="text-xs text-muted-foreground">{pause}</span>}
                                                {warningTextsForCell(planning, event.id, person.id, roleNames).map((warning) => (
                                                    <Chip key={warning} variant="warnung" size="sm">
                                                        <TriangleAlert aria-hidden="true" />
                                                        {warning}
                                                    </Chip>
                                                ))}
                                            </span>
                                            <span className="min-w-24 text-xs text-muted-foreground">{person.assignmentCount} Einsätze</span>
                                            <div className="md:min-w-0 md:flex-1">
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
                                            </div>
                                        </li>
                                    )
                                })}
                            </ul>
                        </div>
                    ))}
                </CardContent>
            </Card>
        </section>
    )
}
