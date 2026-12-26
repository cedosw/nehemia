import type { ReactNode } from 'react'
import { Button } from '@repo/ui/components/ui/button'
import { Notice } from './Notice'

export function ErrorState({ children, onRetry }: { children: ReactNode; onRetry?: () => void }) {
    return (
        <Notice variant="fehler">
            <p>{children}</p>
            {onRetry && (
                <Button type="button" variant="outline" className="text-foreground" onClick={onRetry}>
                    Erneut versuchen
                </Button>
            )}
        </Notice>
    )
}
