import { Notice } from '@/components/Notice'
import { Button } from '@/components/ui/button'
import { Text } from '@/components/ui/text'

export function ErrorState({ children, onRetry }: { children: string; onRetry?: () => void }) {
    return (
        <Notice variant="fehler">
            <Text>{children}</Text>
            {onRetry && (
                <Button variant="outline" onPress={onRetry}>
                    <Text>Erneut versuchen</Text>
                </Button>
            )}
        </Notice>
    )
}
