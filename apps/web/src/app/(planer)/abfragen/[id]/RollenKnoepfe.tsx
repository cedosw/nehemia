import type { RoleModel } from '@repo/api-client'
import { Button } from '@/components/ui/button'

type Props = {
    roles: RoleModel[]
    ownRoleIds: Set<string>
    assignedRoleIds: string[]
    onToggle: (role: RoleModel, isAssigned: boolean) => void
    labelFor?: (role: RoleModel) => string
    disabled: boolean
}

export function RollenKnoepfe({ roles, ownRoleIds, assignedRoleIds, onToggle, labelFor, disabled }: Props) {
    return (
        <div className="flex flex-wrap gap-2">
            {roles.map((role) => {
                const isAssigned = assignedRoleIds.includes(role.id)
                return (
                    <Button
                        key={role.id}
                        type="button"
                        size="sm"
                        variant={isAssigned ? 'default' : 'outline'}
                        className={ownRoleIds.has(role.id) || isAssigned ? undefined : 'text-muted-foreground'}
                        aria-pressed={isAssigned}
                        aria-label={labelFor?.(role)}
                        disabled={disabled}
                        title={ownRoleIds.has(role.id) ? undefined : 'Die Person hat diese Rolle nicht'}
                        onClick={() => onToggle(role, isAssigned)}
                    >
                        {role.name}
                    </Button>
                )
            })}
        </div>
    )
}
