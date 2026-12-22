import type { RoleModel } from '@repo/api-client'
import { MessageSquare, TriangleAlert, X } from 'lucide-react'
import { formatDateWithWeekday } from '@/lib/formatDate'
import { answerOption, personName, type Answer, type PlanningEvent, type PlanningPerson } from './planungsansicht'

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

export function Zelle({ person, event, answer, hasComment, warnings, assignedRoles, directRole, disabled, onOpen, onRemove }: Props) {
    const option = answerOption(answer)
    const visibleRoles = assignedRoles.slice(0, maxVisibleRoles)
    const hiddenRoles = assignedRoles.slice(maxVisibleRoles)
    const warningText = warnings.join('; ')
    const accessibleName = `${personName(person)}, ${formatDateWithWeekday(event.startTime)}: ${option.label}${warnings.length > 0 ? `. Warnung: ${warningText}` : ''}${directRole ? `. Als ${directRole.name} einteilen` : ''}`
    return (
        <div className={`flex h-18 w-36 flex-col justify-between overflow-hidden rounded-md p-1 ${option.className}`}>
            <button
                type="button"
                className="flex min-h-0 flex-1 items-start gap-1 text-left text-xs"
                aria-label={accessibleName}
                disabled={Boolean(directRole) && disabled}
                onClick={onOpen}
            >
                <span className="px-0.5">{option.label}</span>
                {hasComment && <MessageSquare className="mt-0.5 size-3 shrink-0" aria-label="Kommentar" />}
                {warnings.length > 0 && (
                    <span className="ml-auto flex shrink-0 rounded-sm bg-warnung p-0.5 text-warnung-foreground" title={warningText}>
                        <TriangleAlert className="size-3" aria-hidden="true" />
                        <span className="sr-only">{warningText}</span>
                    </span>
                )}
            </button>
            <ul className="flex h-6 flex-nowrap items-center gap-1 overflow-hidden">
                {visibleRoles.map(({ role, abbreviation }) => (
                    <li key={role.id} className="group/assignment flex shrink-0 items-center rounded-sm bg-card pl-1.5 text-xs font-medium text-card-foreground">
                        {abbreviation}
                        <button
                            type="button"
                            className="flex size-5 items-center justify-center opacity-0 transition-opacity group-hover/assignment:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 disabled:pointer-events-none"
                            aria-label={`Einteilung ${personName(person)} als ${role.name} entfernen`}
                            disabled={disabled}
                            onClick={() => onRemove(role)}
                        >
                            <X className="size-3" aria-hidden="true" />
                        </button>
                    </li>
                ))}
                {hiddenRoles.length > 0 && (
                    <li className="shrink-0 rounded-sm bg-card px-1.5 text-xs font-medium text-card-foreground" title={hiddenRoles.map(({ role }) => role.name).join(', ')}>
                        +{hiddenRoles.length}
                    </li>
                )}
            </ul>
        </div>
    )
}
