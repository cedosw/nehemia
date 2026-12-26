import type { RoleModel } from '@repo/api-client'
import { Button } from '@repo/ui/components/ui/button'
import { cn } from '@repo/ui/lib/utils'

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
                    <Button
                        key={role.id}
                        type="button"
                        size="sm"
                        variant="outline"
                        className={cn('h-auto min-h-7 max-w-full rounded-lg whitespace-normal', isAssigned ? 'bg-accent text-accent-foreground' : !ownRoleIds.has(role.id) && 'text-muted-foreground')}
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
