import type { RoleModel } from '@repo/api-client'
import { MessageSquare } from 'lucide-react'
import { AssignmentPill, AssignmentRemoveButton } from '@repo/ui/components/AssignmentPill'
import { AvailabilityTile, WarningSign } from '@repo/ui/components/AvailabilityTile'
import { formatDateWithWeekday } from '@/lib/formatDate'
import { answerOption, personName, type Answer, type PlanningEvent, type PlanningPerson } from './planningView'

const maxVisibleRoles = 2

type Props = {
    person: PlanningPerson
    event: PlanningEvent
    answer: Answer
    hasComment: boolean
    warnings: string[]
    assignedRoles: { role: RoleModel; abbreviation: string }[]
    directRole?: RoleModel
    disabled: boolean
    onOpen: () => void
    onRemove: (role: RoleModel) => void
}

export function AssignmentCell({ person, event, answer, hasComment, warnings, assignedRoles, directRole, disabled, onOpen, onRemove }: Props) {
    const option = answerOption(answer)
    const visibleRoles = assignedRoles.slice(0, maxVisibleRoles)
    const hiddenRoles = assignedRoles.slice(maxVisibleRoles)
    const warningText = warnings.join('; ')
    const accessibleName = `${personName(person)}, ${formatDateWithWeekday(event.startTime)}: ${option.label}${warnings.length > 0 ? `. Warnung: ${warningText}` : ''}${directRole ? `. Als ${directRole.name} einteilen` : ''}${hasComment ? '. Mit Kommentar' : ''}`
    return (
        <AvailabilityTile tone={option.tone}>
            <button
                type="button"
                className="flex min-h-0 flex-1 items-start gap-1 text-left text-xs font-medium focus-visible:outline-hidden"
                aria-label={accessibleName}
                disabled={Boolean(directRole) && disabled}
                onClick={onOpen}
            >
                <span className="px-1">{option.label}</span>
                {hasComment && <MessageSquare className="mt-0.5 size-3 shrink-0" aria-hidden="true" />}
                {warnings.length > 0 && <WarningSign text={warningText} className="ml-auto" />}
            </button>
            <ul className="flex h-6 flex-nowrap items-center gap-1 overflow-hidden px-0.5">
                {visibleRoles.map(({ role, abbreviation }) => (
                    <AssignmentPill
                        key={role.id}
                        removeButton={<AssignmentRemoveButton aria-label={`Einteilung ${personName(person)} als ${role.name} entfernen`} disabled={disabled} onClick={() => onRemove(role)} />}
                    >
                        {abbreviation}
                    </AssignmentPill>
                ))}
                {hiddenRoles.length > 0 && <AssignmentPill title={hiddenRoles.map(({ role }) => role.name).join(', ')}>+{hiddenRoles.length}</AssignmentPill>}
            </ul>
        </AvailabilityTile>
    )
}
