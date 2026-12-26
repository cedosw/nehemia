import type { RoleModel } from '@repo/api-client'
import { RoleToggle } from '@repo/ui/components/RoleToggle'

type Props = {
    roles: RoleModel[]
    ownRoleIds: Set<string>
    assignedRoleIds: string[]
    onToggle: (role: RoleModel, isAssigned: boolean) => void
    labelFor?: (role: RoleModel) => string
    disabled: boolean
}

export function RollenKnoepfe({ roles, ownRoleIds, assignedRoleIds, onToggle, labelFor, disabled }: Props) {
    const rolesOwnFirst = [...roles].sort((first, second) => Number(ownRoleIds.has(second.id)) - Number(ownRoleIds.has(first.id)))
    return (
        <div className="flex flex-wrap gap-2">
            {rolesOwnFirst.map((role) => {
                const isAssigned = assignedRoleIds.includes(role.id)
                return (
                    <RoleToggle
                        key={role.id}
                        pressed={isAssigned}
                        subdued={!ownRoleIds.has(role.id)}
                        aria-label={labelFor?.(role)}
                        disabled={disabled}
                        title={ownRoleIds.has(role.id) ? undefined : 'Die Person hat diese Rolle nicht'}
                        onClick={() => onToggle(role, isAssigned)}
                    >
                        {role.name}
                    </RoleToggle>
                )
            })}
        </div>
    )
}
