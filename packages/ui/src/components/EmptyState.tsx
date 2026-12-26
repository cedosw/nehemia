import type { ReactNode } from 'react'

export function EmptyState({ children, action }: { children: ReactNode; action?: ReactNode }) {
    return (
        <div data-slot="empty-state" className="flex flex-col items-center gap-4 px-4 py-10 text-center">
            <p className="text-muted-foreground">{children}</p>
            {action}
        </div>
    )
}
